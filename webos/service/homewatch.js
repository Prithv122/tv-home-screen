/*
 * tv-clean Home helper for LG webOS (no root, Developer Mode).
 * Watches which app is on screen through LG's remote-control API on the TV itself (SSAP, 127.0.0.1) and, when LG's
 * Home comes up, opens Free My TV instead. Press Home again within 5 s of being sent back to stay in LG Home.
 *
 * Files (next to this script): ssap.key (the paired client key, from the PC), homewatch.log, homewatch.pid,
 * homewatch.off (exists = paused: the watcher keeps logging but sends nothing).
 * Plain Node (16 on webOS 10), no packages.
 */
'use strict';
var net = require('net');
var tls = require('tls');
var fs = require('fs');
var path = require('path');
var crypto = require('crypto');

var DIR = process.argv[2] || '/media/developer/temp/tvhome';   // the paired key, log and pid; the app's service passes its own folder
var TARGET = 'io.freemytv';
// LG Home's app id(s). Unknown ids are logged so the list can be checked against what the TV really reports.
var HOME_IDS = ['com.webos.app.home', 'com.webos.app.homeboard', 'com.webos.app.launcher'];
var ESCAPE_MS = 5000;
var PERMS = ['LAUNCH', 'LAUNCH_WEBAPP', 'APP_TO_APP', 'CLOSE', 'READ_RUNNING_APPS', 'READ_INSTALLED_APPS',
  'READ_SETTINGS', 'WRITE_SETTINGS', 'READ_POWER_STATE', 'CONTROL_INPUT_JOYSTICK', 'READ_INPUT_DEVICE_LIST'];

function log(text) {
  var file = path.join(DIR, 'homewatch.log');
  try {
    if (fs.existsSync(file) && fs.statSync(file).size > 200000) fs.renameSync(file, file + '.1');
    fs.appendFileSync(file, new Date().toISOString() + ' ' + text + '\n');
  } catch (e) {}
}

// One copy only: a live pid in the pid file means another watcher runs.
var PID = path.join(DIR, 'homewatch.pid');
try {
  var old = parseInt(fs.readFileSync(PID, 'utf8'), 10);
  if (old && old !== process.pid) { process.kill(old, 0); process.exit(0); }
} catch (e) {}
fs.writeFileSync(PID, String(process.pid));
process.on('exit', function () { try { if (fs.readFileSync(PID, 'utf8') === String(process.pid)) fs.unlinkSync(PID); } catch (e) {} });
process.on('SIGTERM', function () { log('stopped (SIGTERM)'); process.exit(0); });

var KEY = fs.readFileSync(process.argv[3] || path.join(DIR, 'ssap.key'), 'utf8').trim();   // the service passes the packaged key
var lastRedirect = 0, current = '', retry = 1000;

// a TV switched on. Asleep, this process is frozen, so its 5-second tick comes late; a gap over a minute
// means the TV just woke. Free My TV is then opened with {tvhomePowerOn: true}, which starts it at Recently watched.
var woke = 0, tickAt = Date.now();
setInterval(function () {
  var now = Date.now();
  if (now - tickAt > 60000) { woke = now; log('woke after ' + Math.round((now - tickAt) / 1000) + ' s asleep'); }
  tickAt = now;
}, 5000);
function justWoke() { return woke && Date.now() - woke < 180000; }

/** A tiny WebSocket client over a net or tls socket. onMessage(obj); returns send(obj). */
function connect(onOpen, onMessage, onClose) {
  var secure = connect.port === 3001;
  var sock = secure ? tls.connect({host: '127.0.0.1', port: 3001, rejectUnauthorized: false})
    : net.connect(3000, '127.0.0.1');
  var buf = Buffer.alloc(0), open = false, text = '';
  function send(obj) {
    var data = Buffer.from(JSON.stringify(obj)), n = data.length, mask = crypto.randomBytes(4);
    for (var i = 0; i < n; i++) data[i] ^= mask[i % 4];
    var head = n < 126 ? Buffer.from([0x81, 0x80 | n]) : n < 65536 ? Buffer.from([0x81, 0xfe, n >> 8, n & 0xff]) : null;
    if (!head) return;
    sock.write(Buffer.concat([head, mask, data]));
  }
  sock.on(secure ? 'secureConnect' : 'connect', function () {
    sock.write('GET / HTTP/1.1\r\nHost: 127.0.0.1\r\nOrigin: file://\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
      'Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ' + crypto.randomBytes(16).toString('base64') + '\r\n\r\n');
  });
  sock.on('data', function (chunk) {
    buf = Buffer.concat([buf, chunk]);
    if (!open) {
      var end = buf.indexOf('\r\n\r\n');
      if (end < 0) return;
      if (!/^HTTP\/1\.1 101/.test(buf.toString('utf8', 0, 12))) { sock.destroy(); return; }
      open = true;
      buf = buf.slice(end + 4);
      onOpen(send);
    }
    while (buf.length >= 2) {
      var fin = buf[0] & 0x80, op = buf[0] & 0x0f, n = buf[1] & 0x7f, off = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); off = 4; }
      else if (n === 127) { if (buf.length < 10) return; n = buf.readUInt32BE(6); off = 10; }
      if (buf.length < off + n) return;
      var data = buf.slice(off, off + n);
      buf = buf.slice(off + n);
      if (op === 8) { sock.destroy(); return; }
      if (op === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, 0x80 | data.length]), Buffer.alloc(4), data])); continue; }
      if (op !== 1 && op !== 0) continue;
      text += data.toString('utf8');
      if (!fin) continue;
      var m = null;
      try { m = JSON.parse(text); } catch (e) {}
      text = '';
      if (m) onMessage(m, send);
    }
  });
  sock.on('error', function (e) { log('socket error ' + e.message); });
  sock.on('close', function () { onClose(open); });
}
connect.port = 3000;

function start() {
  connect(function (send) {
    send({type: 'register', id: 'register', payload: {forcePairing: false, pairingType: 'PROMPT', 'client-key': KEY,
      manifest: {manifestVersion: 1, appVersion: '1.0', permissions: PERMS}}});
  }, function (m, send) {
    if (m.type === 'registered') {
      retry = 1000;
      log('connected on ' + connect.port);
      send({type: 'subscribe', id: 'fg', uri: 'ssap://com.webos.applicationManager/getForegroundAppInfo', payload: {}});
      return;
    }
    if (m.id === 'register' && m.type === 'error') { log('pairing refused: ' + JSON.stringify(m)); return; }
    if (m.id !== 'fg' || !m.payload) return;
    var app = m.payload.appId || '';
    if (app === current) return;
    var was = current;
    current = app;
    log('foreground ' + (app || '(none)') + ' (was ' + (was || '(none)') + ')');
    if (app === TARGET && justWoke()) {   // the TV woke straight into Free My TV: tell it so
      woke = 0;
      send({type: 'request', id: 'launch', uri: 'ssap://system.launcher/launch', payload: {id: TARGET, params: {tvhomePowerOn: true}}});
      log('woke into ' + TARGET + ': power-on start');
      return;
    }
    if (HOME_IDS.indexOf(app) < 0) return;
    if (fs.existsSync(path.join(DIR, 'homewatch.off'))) { log('paused: LG Home left alone'); return; }
    if (Date.now() - lastRedirect < ESCAPE_MS) { log('Home again within 5 s: staying in LG Home'); lastRedirect = 0; return; }
    lastRedirect = Date.now();
    var fresh = justWoke();
    if (fresh) woke = 0;
    send({type: 'request', id: 'launch', uri: 'ssap://system.launcher/launch',
      payload: fresh ? {id: TARGET, params: {tvhomePowerOn: true}} : {id: TARGET}});
    log('LG Home -> ' + TARGET + (fresh ? ' (power-on start)' : ''));
  }, function (wasOpen) {
    if (!wasOpen && connect.port === 3000) connect.port = 3001;   // newer sets close plain connections: TLS next
    current = '';
    setTimeout(start, retry);
    retry = Math.min(retry * 2, 30000);
  });
}

log('starting, pid ' + process.pid);
start();
