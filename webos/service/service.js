/*
 * Free My TV's service on LG webOS: one call to the TV's remote control API (127.0.0.1:3000) for the web app.
 * Newer webOS gives each app's page its own origin (file://io.freemytv-webos), and the API closes any connection
 * that isn't from file:// ("invalid origin"); from here the handshake says file://.
 * Plain ES5 with Node's net only: older webOS ships an old Node.
 */
var net = require('net');
var Service = require('webos-service');

var service = new Service(require('./package.json').name);

function buffer(x) {   // Buffer.from is missing before Node 4.5
  return Buffer.from ? Buffer.from(x) : new Buffer(x);
}

/** A client's text frame: masked, as the protocol asks. */
function frame(text) {
  var data = buffer(text), n = data.length;
  var mask = buffer([Math.random() * 256 | 0, Math.random() * 256 | 0, Math.random() * 256 | 0, Math.random() * 256 | 0]);
  for (var i = 0; i < n; i++) data[i] ^= mask[i % 4];
  return Buffer.concat([buffer(n < 126 ? [0x81, 0x80 | n] : [0x81, 0xfe, n >> 8, n & 0xff]), mask, data]);
}

/** done({clientKey, payload}), {refused: true} when the person said no on the TV, or null. */
function call(uri, clientKey, done) {
  var socket = net.connect(3000, '127.0.0.1'), buf = buffer([]), open = false, text = '', finished = false;
  var timer = setTimeout(function () { finish(null); }, 90000);   // time to answer the TV's prompt
  function finish(result) {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    socket.destroy();
    done(result);
  }
  function send(obj) {
    socket.write(frame(JSON.stringify(obj)));
  }
  function onMessage(m) {
    if (m.type === 'registered') {
      clientKey = m.payload['client-key'];
      send({type: 'request', id: 'call', uri: 'ssap://' + uri});
    } else if (m.id === 'call') {
      finish(m.type === 'error' ? null : {clientKey: clientKey, payload: m.payload});
    } else if (m.type === 'error') {
      finish(m.id === 'register' ? {refused: true} : null);
    }
  }
  socket.on('connect', function () {
    socket.write('GET / HTTP/1.1\r\nHost: 127.0.0.1:3000\r\nOrigin: file://\r\nUpgrade: websocket\r\n' +
        'Connection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ZnJlZW15dHYtd2Vib3MtYXBp\r\n\r\n');
  });
  socket.on('data', function (chunk) {
    buf = Buffer.concat([buf, chunk]);
    if (!open) {
      var end = buf.toString('binary').indexOf('\r\n\r\n');
      if (end < 0) return;
      if (!/^HTTP\/1\.1 101/.test(buf.toString('utf8', 0, 12))) { finish(null); return; }
      open = true;
      buf = buf.slice(end + 4);
      var payload = {forcePairing: false, pairingType: 'PROMPT',
        manifest: {manifestVersion: 1, appVersion: '1.0', permissions: ['READ_INSTALLED_APPS']}};
      if (clientKey) payload['client-key'] = clientKey;
      send({type: 'register', id: 'register', payload: payload});
    }
    // The server's frames: unmasked, a message possibly in several (continuation frames until FIN).
    while (buf.length >= 2) {
      var fin = buf[0] & 0x80, op = buf[0] & 0x0f, n = buf[1] & 0x7f, off = 2;
      if (n === 126) {
        if (buf.length < 4) return;
        n = buf.readUInt16BE(2);
        off = 4;
      } else if (n === 127) {
        if (buf.length < 10) return;
        n = buf.readUInt32BE(6);
        off = 10;
      }
      if (buf.length < off + n) return;
      var data = buf.slice(off, off + n);
      buf = buf.slice(off + n);
      if (op === 8) { finish(null); return; }
      if (op !== 1 && op !== 0) continue;
      text += data.toString('utf8');
      if (!fin) continue;
      var m = null;
      try { m = JSON.parse(text); } catch (e) {}
      text = '';
      if (m) onMessage(m);
    }
  });
  socket.on('error', function () { finish(null); });
  socket.on('close', function () { finish(null); });
}

// keep the Home helper running. It lives next to this file and is started detached, so it
// outlives this service; its pid file stops a second copy.
var fs = require('fs'), cp = require('child_process'), pathMod = require('path');
var HELPER_DIR = '/var/tmp/tvhome';   // writable from this service's sandbox (probe, )
var HELPER_KEY = pathMod.join(__dirname, 'ssap.key');   // built into the package from webos-ssap.local

function helperPid() {
  try {
    var pid = parseInt(fs.readFileSync(HELPER_DIR + '/homewatch.pid', 'utf8'), 10);
    if (pid > 0) { process.kill(pid, 0); return pid; }
  } catch (e) {}
  return 0;
}

// Diagnostic (tv-clean): which folders this sandboxed service can see and write.
service.register('probe', function (message) {
  var os = require('os'), out = {uid: process.getuid ? process.getuid() : -1, gid: process.getgid ? process.getgid() : -1,
    tmp: os.tmpdir(), home: process.env.HOME || '', cwd: process.cwd(), dirname: __dirname, dirs: {}};
  ['/tmp', '/media/developer', '/media/developer/temp', '/media/cryptofs', '/var/tmp', os.tmpdir(), process.env.HOME || '/nonexistent']
    .forEach(function (d) {
      var r = {exists: false, write: false};
      try { r.exists = fs.existsSync(d); var f = d + '/.tvhome-probe'; fs.writeFileSync(f, 'x'); fs.unlinkSync(f); r.write = true; } catch (e) { r.err = e.code; }
      out.dirs[d] = r;
    });
  try { out.setsid = fs.existsSync('/usr/bin/setsid'); out.node = process.execPath; } catch (e) {}
  out.returnValue = true;
  message.respond(out);
});

service.register('homewatch', function (message) {
  var pid = helperPid(), started = false, error = '';
  if (pid && message.payload && message.payload.restart) {   // pick up a new helper after an install
    try { process.kill(pid, 'SIGTERM'); } catch (e) {}
    pid = 0;
  }
  if (!pid) {
    try {
      if (!fs.existsSync(HELPER_KEY)) throw new Error('no paired key in the package');
      if (!fs.existsSync(HELPER_DIR)) fs.mkdirSync(HELPER_DIR, 448);   // 0700
      var child = cp.spawn('/usr/bin/setsid', ['/usr/bin/node', pathMod.join(__dirname, 'homewatch.js'), HELPER_DIR, HELPER_KEY],
        {detached: true, stdio: 'ignore', cwd: HELPER_DIR});
      child.unref();
      started = true;
    } catch (e) { error = String(e && e.message || e); }
  }
  message.respond({returnValue: !error, running: !!pid, started: started, errorText: error,
    uid: process.getuid ? process.getuid() : -1});
});

service.register('note', function (message) {   // a line about an opened title, for checks from the PC
  try {
    if (!fs.existsSync(HELPER_DIR)) fs.mkdirSync(HELPER_DIR, 448);
    var file = HELPER_DIR + '/opens.log';
    if (fs.existsSync(file) && fs.statSync(file).size > 100000) fs.renameSync(file, file + '.1');
    fs.appendFileSync(file, new Date().toISOString() + ' ' + JSON.stringify(message.payload || {}) + '\n');
  } catch (e) {}
  message.respond({returnValue: true});
});

/**
 * where a title streams in a country, from JustWatch (the data behind TMDB's "where to watch"), for
 * titles Watchmode has no page for. {title, tmdbId, kind: 'movie'|'tv', country} -> {offers: [{name, type, url}]}.
 * The search is by title; only the result with the same TMDB id and kind counts. (Lookup idea: theboringtv-lgwebos.)
 */
service.register('justwatch', function (message) {
  var p = message.payload || {}, answered = false;
  var imdb = 0;
  function respond(offers, failed) { if (!answered) { answered = true; message.respond({returnValue: true, offers: offers, imdb: imdb, failed: !!failed}); } }
  try {
    var q = 'query($c:Country!,$l:Language!,$q:String!){popularTitles(country:$c,first:8,filter:{searchQuery:$q}){edges{node{... on MovieOrShow{' +
      'objectType content(country:$c,language:$l){externalIds{tmdbId} scoring{imdbScore imdbVotes}} offers(country:$c,platform:WEB){monetizationType standardWebURL package{clearName}}}}}}}';
    var body = JSON.stringify({query: q, variables: {c: String(p.country || 'IN'), l: 'en', q: String(p.title || '')}});
    var req = require('https').request({host: 'apis.justwatch.com', path: '/graphql', method: 'POST',
      headers: {'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'User-Agent': 'Mozilla/5.0'}}, function (res) {
      var out = '';
      res.setEncoding('utf8');
      res.on('data', function (c) { out += c; });
      res.on('end', function () {
        var offers = [], bad = false, matched = false;
        try {
          var edges = JSON.parse(out).data.popularTitles.edges, want = p.kind === 'tv' ? 'SHOW' : 'MOVIE';
          for (var i = 0; i < edges.length && !matched; i++) {
            var n = edges[i].node;
            if (!n || n.objectType !== want || String(n.content.externalIds.tmdbId) !== String(p.tmdbId)) continue;
            var sc = n.content.scoring;
            if (sc && sc.imdbScore > 0 && sc.imdbVotes >= 50) imdb = sc.imdbScore;
            matched = true;
            for (var o = 0; o < n.offers.length; o++) {
              offers.push({name: n.offers[o].package.clearName, type: n.offers[o].monetizationType, url: n.offers[o].standardWebURL});
            }
          }
        } catch (e) { bad = true; }
        respond(offers, bad);
      });
    });
    req.setTimeout(6000, function () { req.abort(); });
    req.on('error', function () { respond([], true); });
    req.end(body);
  } catch (e) { respond([], true); }
});

service.register('opensLog', function (message) {
  var text = '';
  try { text = fs.readFileSync(HELPER_DIR + '/opens.log', 'utf8').split('\n').slice(-15).join('\n'); } catch (e) { text = String(e.code); }
  message.respond({returnValue: true, log: text});
});

service.register('homewatchLog', function (message) {   // the helper's last lines, for checks
  var text = '';
  try { text = fs.readFileSync(HELPER_DIR + '/homewatch.log', 'utf8').split('\n').slice(-12).join('\n'); } catch (e) { text = String(e.code); }
  message.respond({returnValue: true, pid: helperPid(), log: text});
});

service.register('ssap', function (message) {
  var p = message.payload || {};
  // Only the app list, the one call the page makes: nothing else goes to the TV's API, nor gets its client key.
  if (p.uri !== 'com.webos.applicationManager/listLaunchPoints') {
    message.respond({returnValue: false, errorText: 'Only listLaunchPoints'});
    return;
  }
  call(p.uri, p.clientKey, function (result) {
    if (!result) message.respond({returnValue: false, errorText: 'No answer from the remote control API'});
    else {
      result.returnValue = true;
      message.respond(result);
    }
  });
});
