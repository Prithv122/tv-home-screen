/*
 * The home screen for web-app TVs (LG webOS, Samsung Tizen), with the Android app's design and behavior (HomeView):
 *  - top: the "For You" title and the tabs (Explore, Movies, Shows); icon-only glass buttons at the right (Live TV,
 *    HDMI Inputs, Settings) and the crypto quotes at the end of the tab row;
 *  - three picks for this hour in the selected tab; the background is the focused one's photo, blurred, almost white;
 *  - the glass shelf with the apps; ↓ opens the drawer (inputs, shortcuts, weather, prices); ↑ or Back closes it;
 *  - a night look from sunset to sunrise; a screensaver after a few idle minutes.
 * The remote's arrows, OK and Back move the focus; a pointer (LG's Magic Remote) focuses what it points at.
 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function sym(name, parent, size) {
    var s = el('span', 'sym', parent);
    s.style.webkitMaskImage = 'url(symbols/' + name + '.png)';
    s.style.maskImage = 'url(symbols/' + name + '.png)';
    if (size) { s.style.width = size + 'px'; s.style.height = size + 'px'; }
    return s;
  }

  function coin(i, parent) {
    var c = window.COINS && window.COINS[i];
    if (!c) return;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32');
    // Old WebKit (Tizen 2) draws an SVG without them at 300×150; the CSS still sets the size everywhere it's shown.
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    for (var k = 0; k < c.length; k++) {
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', c[k]);
      p.setAttribute('fill-rule', 'evenodd');
      svg.appendChild(p);
    }
    parent.appendChild(svg);
  }

  function hasClass(e, c) { return (' ' + e.className + ' ').indexOf(' ' + c + ' ') >= 0; }
  function setClass(e, c, on) {
    if (!e) return;
    if (on && !hasClass(e, c)) e.className = (e.className + ' ' + c).replace(/^\s+/, '');
    else if (!on && hasClass(e, c)) e.className = (' ' + e.className + ' ').replace(' ' + c + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }

  var stage = $('stage'), body = document.body;

  /**
   * The 1920 × 1080 stage fills the window (on the TV it already is 1920 × 1080). A TV's window only gets shorter for
   * the keyboard (Samsung's resizes it while the city or key field has focus): there the stage keeps its width and the
   * keyboard covers its bottom, as in other apps. Fitted to the short window, it shrank into the top left beside a white
   * band (#399).
   */
  function fit() {
    var s = TV.name !== 'browser' ? window.innerWidth / 1920 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.webkitTransform = stage.style.transform = s === 1 ? '' : 'scale(' + s + ')';
  }

  // MARK: - Right to left

  // In a right-to-left language (Arabic) the screen is mirrored: x is the distance from the start edge, which is the
  // left one in English and the right one in Arabic. The arrows follow it (move), and the stylesheet's .rtl rules
  // mirror what isn't placed here.
  var rtl = false;

  function direction() {
    rtl = I18N.rtl;
    setClass(body, 'rtl', rtl);
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }

  /** x pixels in from the start edge. */
  function startAt(node, x) {
    node.style.left = rtl ? 'auto' : x + 'px';
    node.style.right = rtl ? x + 'px' : 'auto';
  }

  /** x pixels in from the end edge. */
  function endAt(node, x) {
    node.style.left = rtl ? x + 'px' : 'auto';
    node.style.right = rtl ? 'auto' : x + 'px';
  }

  /** The arrow of a row that goes on (Search, Save): it points the way forward, which is left when mirrored. */
  function forward(parent) {
    var arrow = sym('chevron_right', parent);
    if (rtl) arrow.style.webkitTransform = arrow.style.transform = 'scaleX(-1)';
    return arrow;
  }

  /** A slide of x pixels toward the end edge, as a transform. */
  function slide(node, x) {
    node.style.webkitTransform = node.style.transform = 'translateX(' + (rtl ? -x : x) + 'px)';
  }

  // MARK: - Apps on the shelf

  /** Shelf apps in this order when installed, like the Android app: key, LG app id, name on the TV, brand gradient. */
  var SHELF = [
    ['netflix', /^netflix$/, /netflix/i, ['#0A0A0A', '#000000']],
    ['youtube', /youtube/, /^youtube$/i, ['#1C1C1E', '#09090A']],
    ['prime', /^amazon$/, /prime video|amazon/i, ['#2AA8FF', '#0A68D4']],
    ['disney', /disney/, /disney/i, ['#173584', '#08143F']],
    ['max', /hbo|wbd/, /^(hbo )?max$|hbo max/i, ['#5C30E8', '#221684']],
    ['appletv', /appletv|apple\.tv/, /apple tv/i, ['#1C1C1E', '#000000']],
    ['hulu', /^hulu/, /hulu/i, ['#1CE783', '#0B8F4E']],
    ['paramount', /paramount|cbs/, /paramount/i, ['#0064FF', '#002A86']],
    ['peacock', /peacock/, /peacock/i, ['#1C1C1E', '#000000']],
    ['nfl', /nfl/, /^nfl/i, ['#013369', '#00163D']],
    ['globoplay', /globoplay/, /globoplay/i, ['#FF8A1F', '#FF2D5A']],
    ['jellyfin', /jellyfin/i, /jellyfin/i, ['#AA5CC3', '#00A4DC']],
    ['spotify', /spotify/, /spotify/i, ['#1DB954', '#0F7A36']],
    // brand colors for the Indian apps
    ['hotstar', /hotstar/, /hotstar/i, ['#1B2E8F', '#0A1346']],
    ['xstream', /xstream/, /xstream/i, ['#A3121A', '#5E070C']],
    ['sonyliv', /sonyliv/, /sonyliv/i, ['#2A2A2E', '#0B0B0D']],
    ['zee5', /zee5/, /zee5/i, ['#8A2BE2', '#3E0F73']],
    ['fancode', /fancode/, /fancode/i, ['#FF5A1F', '#A82D06']]
  ];
  // Apps shown at once, as on Android: 8 (today's smallest tiles, 178 wide); the shelf scrolls for the rest. The
  // built-in list keeps 8 too.
  var SHELF_VISIBLE = 9, FEW_APPS = 8;   // 8 apps + All Apps fit at once

  function shelfKey(app) {
    for (var i = 0; i < SHELF.length; i++) if (SHELF[i][1].test(app.id) || SHELF[i][2].test(app.title)) return SHELF[i];
    return null;
  }

  function darken(hex, f) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return '#161618';
    var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + Math.round(r * f) + ',' + Math.round(g * f) + ',' + Math.round(b * f) + ')';
  }

  /** A name that fits the tile on one line (the font shrinks for long names). */
  function wordFit(title, width, max) {
    return Math.max(18, Math.min(max, Math.floor(width * 0.8 / (Math.max(4, title.length) * 0.56))));
  }

  // MARK: - Logos

  // The TV's icons are small squares with their own background (white behind Netflix, black behind Max). Like the
  // Android app does with the TV art, the logo is lifted off it once: the background goes transparent and the rest is
  // cropped to the logo, which then fills the tile on the brand's color.
  var lifted = {};   // icon url -> {src, bg: [r, g, b], ink: luminance histogram} or false (keep the icon as it is)
  var LIFT_SIZE = 240;

  // sRGB (0-255) to linear light, computed once: lift() needs it for every pixel, and old TVs are slow at Math.pow.
  var LINEAR = [];
  for (var li = 0; li < 256; li++) LINEAR[li] = li <= 10 ? li / 255 / 12.92 : Math.pow((li / 255 + 0.055) / 1.055, 2.4);

  /** Relative luminance (0-1) of an sRGB color (whole numbers, as read from the canvas). */
  function luminance(r, g, b) {
    return 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b];
  }

  function rgbOf(color) {
    var m = /^#?([0-9a-f]{6})$/i.exec(color || '');
    if (m) { var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(color || '');
    return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
  }

  /**
   * The background of an icon whose edges change smoothly instead of being one color (Disney+'s and SkyShowtime's
   * gradients, Vodafone TV's vignette, Movistar Plus+'s grey to black on a 2019 Q70R): the colors along its four edges,
   * a little inside, for a Coons patch between them (patch()). null when an edge is clear or jumps: a picture, not a
   * background.
   */
  function ramp(px, w, h, inset) {
    var N = 16, x0 = inset, x1 = w - 1 - inset, y0 = inset, y1 = h - 1 - inset;
    if (x1 - x0 < N || y1 - y0 < N) return null;
    var sum = [0, 0, 0];
    function side(xa, ya, xb, yb) {   // N + 1 colors from (xa, ya) to (xb, yb)
      var out = [], prev = null;
      for (var s = 0; s <= N; s++) {
        var i = (Math.round(ya + s / N * (yb - ya)) * w + Math.round(xa + s / N * (xb - xa))) * 4;
        if (px[i + 3] < 250) return null;
        var c = [px[i], px[i + 1], px[i + 2]];
        if (prev && Math.max(Math.abs(c[0] - prev[0]), Math.abs(c[1] - prev[1]), Math.abs(c[2] - prev[2])) > 48) return null;
        sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2];
        out.push(prev = c);
      }
      return out;
    }
    var top = side(x0, y0, x1, y0), bottom = side(x0, y1, x1, y1), left = side(x0, y0, x0, y1), right = side(x1, y0, x1, y1);
    if (!top || !bottom || !left || !right) return null;
    // Each column's top and bottom colors, each row's left and right ones, and where it sits between the edges (0-1).
    function spread(edge, n, a, b) {
      var out = [], at = [];
      for (var z = 0; z < n; z++) {
        var t = Math.max(0, Math.min(1, (z - a) / (b - a))), f = t * N, s = Math.min(N - 1, Math.floor(f)), r = f - s;
        for (var c = 0; c < 3; c++) out.push(edge[s][c] + (edge[s + 1][c] - edge[s][c]) * r);
        at.push(t);
      }
      return {rgb: out, at: at};
    }
    var cols = spread(top, w, x0, x1), colsB = spread(bottom, w, x0, x1), rows = spread(left, h, y0, y1);
    var corners = [];
    for (var c = 0; c < 3; c++) {
      corners.push((top[0][c] + left[0][c]) / 2, (top[N][c] + right[0][c]) / 2,
        (bottom[0][c] + left[N][c]) / 2, (bottom[N][c] + right[N][c]) / 2);
    }
    var n = 4 * (N + 1);
    return {t: cols.rgb, b: colsB.rgb, l: rows.rgb, r: spread(right, h, y0, y1).rgb, u: cols.at, v: rows.at,
      corners: corners, mean: [Math.round(sum[0] / n), Math.round(sum[1] / n), Math.round(sum[2] / n)]};
  }

  /** Channel c of ramp()'s background at (x, y): the edges blended in, less the corners counted twice. */
  function patch(g, x, y, c) {
    var u = g.u[x], v = g.v[y], k = c * 4;
    return (1 - v) * g.t[x * 3 + c] + v * g.b[x * 3 + c] + (1 - u) * g.l[y * 3 + c] + u * g.r[y * 3 + c] -
      ((1 - u) * (1 - v) * g.corners[k] + u * (1 - v) * g.corners[k + 1] + (1 - u) * v * g.corners[k + 2] +
        u * v * g.corners[k + 3]);
  }

  function lift(img) {
    var w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return false;
    var f = Math.min(1, LIFT_SIZE / Math.max(w, h));
    w = Math.max(1, Math.round(w * f));
    h = Math.max(1, Math.round(h * f));
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var g = canvas.getContext('2d');
    var data;
    try {
      g.drawImage(img, 0, 0, w, h);
      data = g.getImageData(0, 0, w, h);
    } catch (e) {
      return false;   // a TV that doesn't let the page read its icons
    }
    var px = data.data;
    // The background: the most common color a little inside the edges (rounded icons have transparent corners).
    var votes = {}, best = null, bestN = 0, inset = Math.round(Math.min(w, h) * 0.08);
    for (var s = 0; s < 64; s++) {
      var t = s % 16 / 16, side = s >> 4;
      var x = side < 2 ? Math.round(inset + t * (w - 2 * inset)) : side === 2 ? inset : w - 1 - inset;
      var y = side < 2 ? (side === 0 ? inset : h - 1 - inset) : Math.round(inset + t * (h - 2 * inset));
      var i = (y * w + x) * 4;
      var key = px[i + 3] < 128 ? 'clear' : (px[i] >> 4) + ',' + (px[i + 1] >> 4) + ',' + (px[i + 2] >> 4);
      votes[key] = (votes[key] || 0) + 1;
      if (votes[key] > bestN) { bestN = votes[key]; best = key === 'clear' ? null : [px[i], px[i + 1], px[i + 2]]; }
    }
    // Not one color all along the edge: a gradient or a vignette, taken away pixel by pixel when it's smooth. Against
    // its near-black end, a pixel a few levels darker isn't ink (Movistar Plus+'s last rows, HBO Max's vignette).
    var grad = bestN < 64 ? ramp(px, w, h, inset) : null, under = [0, 0, 0], dark = grad ? 64 : 1;
    if (grad) best = grad.mean;
    var minX = w, minY = h, maxX = -1, maxY = -1, ink = [0, 0, 0, 0, 0, 0, 0, 0], inkSum = 0;
    for (var p = 0; p < w * h; p++) {
      var j = p * 4, a = px[j + 3] / 255;
      if (best) {
        // color to alpha: how far each channel is from the background, as a share of how far it could go, so the
        // anti-aliased edges come out as the logo's color, partly clear, without a fringe of the background
        var k = 0, c;
        for (c = 0; c < 3; c++) {
          var v = px[j + c], o = under[c] = grad ? patch(grad, p % w, (p / w) | 0, c) : best[c];
          k = Math.max(k, v > o ? (v - o) / Math.max(1, 255 - o) : (o - v) / Math.max(dark, o));
        }
        k = Math.max(0, Math.min(1, (k - 0.1) / 0.9));   // compression noise stays clear
        // Outside the edges a gradient was read on, it keeps going (Disney+'s brightens in its last rows): background.
        if (grad && (p % w < inset || p % w >= w - inset || p < inset * w || p >= (h - inset) * w)) k = 0;
        if (k > 0 && k < 1) {
          for (c = 0; c < 3; c++) px[j + c] = Math.max(0, Math.min(255, under[c] + (px[j + c] - under[c]) / k));
        }
        a *= k;
      }
      px[j + 3] = Math.round(a * 255);
      if (a > 0.3) {
        var px0 = p % w, py0 = (p / w) | 0;
        if (px0 < minX) minX = px0;
        if (px0 > maxX) maxX = px0;
        if (py0 < minY) minY = py0;
        if (py0 > maxY) maxY = py0;
        ink[Math.min(7, Math.floor(Math.sqrt(luminance(px[j], px[j + 1], px[j + 2])) * 8))] += a;
        inkSum += a;
      }
    }
    // Nothing left, or nothing taken away (a picture rather than a logo on a background): keep the icon.
    if (maxX < 0 || (maxX - minX > w * 0.96 && maxY - minY > h * 0.96)) return false;
    var crop = document.createElement('canvas');
    crop.width = maxX - minX + 1;
    crop.height = maxY - minY + 1;
    g.putImageData(data, 0, 0);
    crop.getContext('2d').drawImage(canvas, minX, minY, crop.width, crop.height, 0, 0, crop.width, crop.height);
    for (var b = 0; b < 8; b++) ink[b] /= inkSum;
    try {
      return {src: crop.toDataURL('image/png'), bg: best, ink: ink};
    } catch (e2) {
      return false;
    }
  }

  /**
   * Share of the logo that hardly shows on a tile of this luminance (YouTube's black type on a dark tile). Each bin
   * of the histogram holds the ink whose square-root luminance falls in it.
   */
  function unseen(ink, tileLum) {
    var share = 0;
    for (var b = 0; b < 8; b++) {
      var l = Math.pow((b + 0.5) / 8, 2);
      if ((Math.max(l, tileLum) + 0.05) / (Math.min(l, tileLum) + 0.05) < 1.8) share += ink[b];
    }
    return share;
  }

  function paint(box, top, bottom) {
    box.style.background = '-webkit-linear-gradient(top, ' + top + ', ' + bottom + ')';
    box.style.background = 'linear-gradient(' + top + ', ' + bottom + ')';
  }

  /** A color that is clearly a hue (Crunchyroll's orange), not black, white or a gray. */
  function colorful(rgb) {
    return Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]) >= 96;
  }

  /**
   * The logo's box in its own proportions, as large as object-fit: contain draws it. Chrome 38 (webOS 3) ignores
   * object-fit while a tile next to it animates, and the logo stretched to its 70% x 50% box until the move ended.
   * Not laid out yet (a closed sheet): object-fit stays, and fitLogos() runs when the sheet opens.
   */
  function fitLogo(img) {
    var box = img.parentNode, bw = img.offsetWidth, bh = img.offsetHeight, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!box || !bw || !bh || !nw || !nh || img.style.width) return;
    var s = Math.min(bw / nw, bh / nh);
    // a small raster logo (the TV's are 130 px) is never blown up more than 1.5x, so it stays sharp.
    if (!/\.svg(\?|$)/i.test(img.src) && nw < 400) s = Math.min(s, 1.5);
    img.style.width = nw * s / box.offsetWidth * 100 + '%';
    img.style.height = nh * s / box.offsetHeight * 100 + '%';
  }

  function fitLogos(root) {
    var imgs = root.querySelectorAll('img.logo');
    for (var i = 0; i < imgs.length; i++) if (imgs[i].complete) fitLogo(imgs[i]);
  }

  /** own: the tile has the TV's color for the app, not one of SHELF's. */
  function showLogo(img, box, top, bottom, logo, own) {
    img.className = 'logo';
    img.onload = function () { img.onload = null; fitLogo(img); };
    img.src = logo.src;
    if (img.complete) fitLogo(img);
    var a = rgbOf(top), z = rgbOf(bottom);
    var tileLum = (luminance(a[0], a[1], a[2]) + luminance(z[0], z[1], z[2])) / 2;
    // The tile takes the icon's background when the logo only reads on it, and when that background is the brand's
    // color: LG's bgColor isn't always the icon's (Crunchyroll's is black, on an orange icon).
    if (logo.bg && ((own && colorful(logo.bg)) || unseen(logo.ink, tileLum) > 0.35)) {
      var bg = 'rgb(' + logo.bg.join(',') + ')';
      var hex = '#' + ((1 << 24) | (logo.bg[0] << 16) | (logo.bg[1] << 8) | logo.bg[2]).toString(16).slice(1);
      paint(box, bg, darken(hex, 0.93));
    }
  }

  /** An app's face: its logo on its brand color (or its name, when the icon can't be read). */
  function face(app, box, wordSize) {
    var k = shelfKey(app);
    var top = k ? k[3][0] : app.color ? darken(app.color, 0.92) : '#2A2A2E';
    var bottom = k ? k[3][1] : app.color ? darken(app.color, 0.62) : '#161618';
    paint(box, top, bottom);
    var word = el('div', 'word', box, I18N.name(app.title));
    if (wordSize) word.style.fontSize = wordSize + 'px';
    if (app.icon) {
      var img = el('img', '', box), url = app.icon;
      word.style.visibility = 'hidden';
      img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); word.style.visibility = ''; };
      // a wordmark made for this TV is already clean and wide; lifting it would shrink it to mush.
      if (/icons\/xstream\.png$/.test(url)) lifted[url] = {src: url, bg: null, ink: null};
      if (lifted[url]) { showLogo(img, box, top, bottom, lifted[url], !k); return; }
      if (lifted[url] !== false) {
        img.onload = function () {
          img.onload = null;
          if (lifted[url] === undefined) lifted[url] = lift(img);
          if (lifted[url]) showLogo(img, box, top, bottom, lifted[url], !k);
        };
      }
      img.src = url;
    }
  }

  var apps = [], shelf = [], others = [], inputs = [], knownOrder = [];
  var ALL_APPS_TILE = {id: '__allapps', title: 'All Apps', icon: '', color: '#6A6A76'};   // lighter, apart from the black tiles

  /** shelf_apps in config.properties: the shelf in that order, by id or name (part of it). */
  var WANTED = (CONFIG.shelfApps || []).map(function (s) { return s.toLowerCase(); });

  function pickShelf() {
    if (WANTED.length && Prefs.shelfConfig() !== WANTED.join(',')) {
      Prefs.set('shelf', null);
      Prefs.set('shelfConfig', WANTED.join(','));
      Prefs.set('shelfCount', Math.max(1, Math.min(8, WANTED.length)));   // a new shelf_apps sets the bar's size too
    }
    var chosen = Prefs.shelf(), out = [];
    if (chosen) {
      for (var i = 0; i < chosen.length; i++) {
        for (var j = 0; j < apps.length; j++) if (apps[j].id === chosen[i]) out.push(apps[j]);
      }
    } else if (WANTED.length) {
      for (var w = 0; w < WANTED.length; w++) {
        for (var k = 0; k < apps.length; k++) {
          var id = apps[k].id.toLowerCase(), title = apps[k].title.toLowerCase();
          if ((id.indexOf(WANTED[w]) >= 0 || title.indexOf(WANTED[w]) >= 0) && out.indexOf(apps[k]) < 0) { out.push(apps[k]); break; }
        }
      }
      if (!out.length) out = apps.slice(0, FEW_APPS);
    } else {
      for (var s = 0; s < SHELF.length && out.length < FEW_APPS; s++) {
        for (var a = 0; a < apps.length; a++) {
          if ((SHELF[s][1].test(apps[a].id) || SHELF[s][2].test(apps[a].title)) && out.indexOf(apps[a]) < 0) { out.push(apps[a]); break; }
        }
      }
      if (!out.length) out = apps.slice(0, FEW_APPS);
    }
    var ORDER = CONFIG.appsOrder || [];
    function rank(x) {
      var id = x.id.toLowerCase(), t = x.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      for (var o = 0; o < ORDER.length; o++) {
        var w = ORDER[o].replace(/[^a-z0-9.]/g, '');
        if (id === ORDER[o] || t.indexOf(w) === 0 || (t.length > w.length && t.slice(-w.length) === w)) return o;   // starts or ends with it
      }
      return ORDER.length;
    }
    function byConfig(list) {
      return list.map(function (x, i) { return [x, i]; })
        .sort(function (a, b) { return rank(a[0]) - rank(b[0]) || a[1] - b[1]; }).map(function (p) { return p[0]; });
    }
    // the All Apps order lives on the TV (Reorder in All Apps changes it). It starts from apps_order (and
    // starts again when apps_order changes); an app never seen before goes in right after FanCode. An app that is gone
    // keeps its place, so it comes back there.
    knownOrder = Prefs.appsOrder();
    if (!knownOrder || Prefs.appsOrderConfig() !== ORDER.join(',')) {
      knownOrder = byConfig(apps).map(function (x) { return x.id; });
      Prefs.set('appsOrderConfig', ORDER.join(','));
      Prefs.set('appsOrder2', knownOrder);
    } else {
      var fresh = apps.filter(function (x) { return knownOrder.indexOf(x.id) < 0; }).map(function (x) { return x.id; });
      if (fresh.length) {
        var fc = -1;
        knownOrder.forEach(function (id, i) { if (/fancode/i.test(id)) fc = i; });
        var at = fc >= 0 ? fc + 1 : knownOrder.length;
        knownOrder = knownOrder.slice(0, at).concat(fresh, knownOrder.slice(at));
        Prefs.set('appsOrder2', knownOrder);
      }
    }
    function ordered(list) {
      return list.slice().sort(function (a, b) { return knownOrder.indexOf(a.id) - knownOrder.indexOf(b.id); });
    }
    // Home Settings > Apps in bottom bar (1-8); a larger number fills from the All Apps order.
    var count = Prefs.shelfCount(), rest = ordered(apps.filter(function (x) { return out.indexOf(x) < 0; }));
    shelf = out.slice(0, count);
    for (var f = 0; shelf.length < count && f < rest.length; f++) shelf.push(rest[f]);
    others = ordered(apps.filter(function (x) { return shelf.indexOf(x) < 0; }));
    // the last tile on the shelf opens All Apps (it is not an app, so the editor and Prefs skip it).
    shelf.push(ALL_APPS_TILE);
  }

  // MARK: - Focus

  var Z = {TOP: 'top', CARDS: 'cards', SHELF: 'shelf', DRAWER: 'drawer', APPS: 'apps', SETTINGS: 'settings', EDIT: 'edit', LANG: 'lang', CITY: 'city', KEY: 'key', ABOUT: 'about', MOOD: 'mood', FOUND: 'found', SFIELD: 'sfield', TLANG: 'tlang'};
  var st = {zone: Z.SHELF, top: 0, tab: 0, card: 0, shelf: 0, drawer: 0, grid: 0, row: 0, edit: 0, lang: 0, city: 0, key: 0, mood: 0, frow: 0, fcol: 0, tlang: 0, drow: 0, dcol: 0};
  var cards = [];

  function sheetOpen() { return st.zone === Z.APPS || st.zone === Z.SETTINGS || st.zone === Z.EDIT || st.zone === Z.LANG || st.zone === Z.CITY || st.zone === Z.KEY || st.zone === Z.ABOUT || st.zone === Z.MOOD || st.zone === Z.FOUND || st.zone === Z.SFIELD || st.zone === Z.TLANG; }

  function updateFocus() {
    var i, list;
    list = $('tabs').children;
    for (i = 0; i < list.length; i++) {
      setClass(list[i], 'on', i === st.tab);
      setClass(list[i], 'focus', st.zone === Z.TOP && st.top === i);
    }
    list = $('buttons').children;
    for (i = 0; i < list.length; i++) setClass(list[i], 'focus', st.zone === Z.TOP && st.top === NT + i);
    setClass($('quotes'), 'hide', st.zone === Z.TOP && st.top >= NT);
    layoutCards();
    list = $('cards').children;
    for (i = 0; i < list.length; i++) setClass(list[i], 'focus', st.zone === Z.CARDS && st.card === i);
    list = $('tiles').children;
    for (i = 0; i < list.length; i++) setClass(list[i], 'focus', st.zone === Z.SHELF && st.shelf === i);
    revealShelf();
    list = document.querySelectorAll('#drawer .key');
    for (i = 0; i < list.length; i++) setClass(list[i], 'focus', st.zone === Z.DRAWER && drowNow().type === 'keys' && st.drawer === i);
    focusDrawerRows();
    list = document.querySelectorAll('#apps .cell');
    for (i = 0; i < list.length; i++) {
      setClass(list[i], 'focus', st.zone === Z.APPS && st.grid === i);
      setClass(list[i], 'grab', st.zone === Z.APPS && grabbed && st.grid === i);
    }
    var rows = Math.max(1, Math.ceil(gridNow.length / 5)), r = Math.floor(st.grid / 5), first = Math.max(0, Math.min(rows - 3, r - 1));
    var agrid = $('apps').querySelector('.grid');
    agrid.style.webkitTransform = agrid.style.transform = 'translateY(' + (-first * 239) + 'px)';
    focusRows($('settings'), st.row, st.zone === Z.SETTINGS);
    focusRows($('shelfedit'), st.edit, st.zone === Z.EDIT);
    focusRows($('langpick'), st.lang, st.zone === Z.LANG);
    if (langHint) langHint.textContent = I18N.digits((st.lang + 1) + ' / ' + languageChoices().length) + '  ·  ' + tr('OK picks, Back cancels.');
    focusRows($('citypick'), st.city, st.zone === Z.CITY);
    focusRows($('keypick'), st.key, st.zone === Z.KEY);
    // on the shelf the home screen lifts a little, its top line fades, and the top of the drawer peeks in
    // under the shelf, so it's clear there is more below.
    setClass(body, 'shelf-peek', st.zone === Z.SHELF && !sheetOpen());
    // behind All Apps and the settings sheets only the soft background photo stays (a frosted look; a real
    // blur is too heavy for this TV). Search keeps its own background and the top line.
    setClass(body, 'veiled', sheetOpen() && st.zone !== Z.MOOD && st.zone !== Z.FOUND && st.zone !== Z.SFIELD);
    if ($('mood').classList.contains('open')) focusMood();   // a key press only touches the sheet that is open
    if ($('tlang').classList.contains('open')) {
      var lcells = document.querySelectorAll('#tlang .lang');
      for (var li = 0; li < lcells.length; li++) setClass(lcells[li], 'focus', st.zone === Z.TLANG && st.tlang === li);
    }
    setClass(body, 'drawer-open', st.zone === Z.DRAWER);
    followSoon();
  }

  function focusRows(sheet, index, on) {
    var rows = sheet.querySelectorAll('.row');
    for (var i = 0; i < rows.length; i++) setClass(rows[i], 'focus', on && i === index);
    var holder = sheet.querySelector('.rows');
    if (!holder) return;
    var visible = 7, first = Math.max(0, Math.min(rows.length - visible, index - 3));
    holder.style.webkitTransform = holder.style.transform = 'translateY(' + (-first * 78) + 'px)';
  }

  function nearest(nodes, x) {
    var best = 0, bestD = 1e9;
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect(), d = Math.abs((r.left + r.right) / 2 - x);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function centerX(node) {
    if (!node) return 960;
    var r = node.getBoundingClientRect();
    return (r.left + r.right) / 2;
  }

  // MARK: - Top: title, tabs, buttons, quotes

  // Recently watched is the first tab, so the tabs are 0-3 and the top buttons start at NT.
  var TAB_KIND = ['recent', 'movie', 'tv', null, 'lang', 'ott'], NT = TAB_KIND.length;   // 'ott' = which apps the titles come from
  // 'lang' = the overall language
  var tabLimit = {movie: 15, tv: 15};
  var renderedTab = -1;   // the tab whose cards are on screen (the focus follows a title only within one tab)   // 15 at first, 30 once the row passes its 12th card   // Explore last; Movies opens first

  // Search first, next to the search bar, then Live TV, HDMI, Settings (the buttons keep their numbers:
  // NT Live TV, NT + 1 Search, NT + 2 HDMI, NT + 3 Settings; only their places and Left/Right follow this order).
  var BUTTON_SLOT = [1, 0, 2, 3], BUTTON_ORDER = [NT + 1, NT, NT + 2, NT + 3];

  function renderTop() {
    $('title').textContent = tr('For You');
    var tabs = $('tabs');
    tabs.innerHTML = '';
    var names = [tr('Recently watched'), tr('Movies') + langSuffix('movie'), tr('Shows') + langSuffix('tv'), tr('Explore') + langSuffix(null),
      tr('Language') + (overallLang() ? ' \u00b7 ' + langName(overallLang()) : ''), tr('OTT')];
    for (var i = 0; i < NT; i++) {
      var t = el('button', 'tab', tabs, names[i]);
      hover(t, Z.TOP, i);
    }
    var buttons = $('buttons');
    buttons.innerHTML = '';
    var own = Prefs.boxInput() !== 'live';
    var defs = [[own ? 'tv' : 'live_tv', own ? boxLabel() : tr('light|Live TV')], ['search', tr('Search')], ['hdmi', tr('HDMI Inputs')], ['settings', tr('light|Settings')]];
    for (var b = 0; b < defs.length; b++) {
      var r = el('button', 'round' + (b === defs.length - 1 ? ' last' : ''), buttons);
      startAt(r, 1508 + 88 * BUTTON_SLOT[b]);   // at the end edge of the screen (the right, or the left when mirrored)
      sym(defs[b][0], r);
      el('div', 'tip', r, defs[b][1]);
      hover(r, Z.TOP, NT + b);
    }
  }

  function renderQuotes() {
    var q = $('quotes'), coins = Data.activeCoins();
    q.innerHTML = '';
    for (var i = 0; i < coins.length; i++) {
      var item = el('span', 'q', q);
      coin(coins[i], item);
      el('span', '', item, Data.compact(Data.prices[coins[i]]));
    }
  }

  // MARK: - Picks and background

  function renderCards() {
    var kindNow = TAB_KIND[st.tab], code = tabLang(kindNow);
    var lim = tabLimit[kindNow] || 15;
    var list = kindNow === 'recent' ? Data.recent() : code ? Data.langPicks(kindNow, code, lim) : Data.picks(kindNow, lim);
    var holder = $('cards');
    setClass(body, 'no-picks', !list.length);
    setClass(body, 'no-key', !Data.hasKey());   // as on Android: no title or tabs that could never show anything
    if (!Data.hasKey() && st.zone === Z.TOP && st.top < NT) st.top = NT;
    var same = list.length === cards.length;
    for (var i = 0; same && i < list.length; i++) same = list[i].id === cards[i].id && list[i].backdrop === cards[i].backdrop && list[i].meta === cards[i].meta;
    if (same && holder.children.length === list.length) return;
    // the focus follows the title it was on when the list changes under it (picks refreshed, a title
    // moved to the front of Recently watched): the same title wherever it is now, or, gone, the same place in the row.
    var prevKey = renderedTab === st.tab && cards[st.card] ? cards[st.card].kind + ':' + cards[st.card].id : '';
    renderedTab = st.tab;
    var follow = -1;
    for (var f = 0; prevKey && f < list.length; f++) if (list[f].kind + ':' + list[f].id === prevKey) { follow = f; break; }
    if (follow >= 0) st.card = follow;
    cards = list;
    holder.innerHTML = '';
    for (var c = 0; c < list.length; c++) {
      var p = list[c], card = el('div', 'card', holder);
      var img = el('div', 'img', card);
      // Narrow: the poster (the backdrop cropped without one); the wide card fades its backdrop in over it, loaded then.
      var poster = el('div', 'layer', img);
      poster.style.backgroundImage = 'url(' + (p.poster ? Data.image(p.poster, 'w342') : Data.image(p.backdrop, 'w780')) + ')';
      el('div', 'layer back', img);
      el('div', 'name', card, I18N.name(p.title));
      if (p.meta) el('div', 'meta', card, p.meta);
      hover(card, Z.CARDS, c);
    }
    st.card = Math.min(st.card, Math.max(0, list.length - 1));
    if (!list.length && st.zone === Z.CARDS) st.zone = Z.SHELF;
    backdrop(list.length ? Data.image(list[st.card].backdrop, 'w300') : '');
    updateFocus();
  }

  /**
   * The card with focus (st.card, also while focus is elsewhere) is the wide one, the others narrow; past the third the
   * row scrolls a card at a time (the holder slides), and the cards at the edges lose their text. Only the holder's
   * transform and the backdrop's opacity animate: the widths change at once (older TVs).
   */
  function layoutCards() {
    var holder = $('cards'), nodes = holder.children, left = 80;
    // the focused card in the middle with one on each side; the first sits at the start, the last at the end.
    var last = st.card === nodes.length - 1 && nodes.length > 2;
    var scroll = Math.max(0, (st.card - (last ? 2 : 1)) * 360);
    for (var i = 0; i < nodes.length; i++) {
      var wide = i === st.card, w = wide ? 1040 : 320, n = nodes[i], at = left - scroll;
      startAt(n, left);
      n.style.width = w + 'px';
      setClass(n, 'wide', wide);
      setClass(n, 'edge', at < 0 || at > 1740);
      if (wide && !n.getAttribute('data-back') && cards[i]) {
        n.setAttribute('data-back', '1');
        n.querySelector('.back').style.backgroundImage = 'url(' + Data.image(cards[i].backdrop, 'w1280') + ')';
      }
      left += w + 40;
    }
    // a step that doesn't move the row (first to second, the last two, and back) would snap: the cards
    // change places with no slide to carry them. The row starts one step off and slides in, as every other step does.
    var step = st.card - laid.card;
    if (laid.tab === st.tab && laid.scroll === scroll && (step === 1 || step === -1) && nodes.length > 2
        && holder.style.transition !== 'none') {
      holder.style.webkitTransition = holder.style.transition = 'none';
      slide(holder, -scroll + step * 360);
      void holder.offsetWidth;
      holder.style.webkitTransition = holder.style.transition = '';
    }
    laid = {tab: st.tab, card: st.card, scroll: scroll};
    slide(holder, -scroll);
  }
  var laid = {tab: -1, card: -1, scroll: -1};

  var bgUrl = null, bgFront = 'bgA';

  /** The focused pick's photo as the background: drawn tiny and stretched, it's already as soft as a heavy blur. */
  function backdrop(url) {
    if (url === bgUrl) return;
    bgUrl = url;
    var next = bgFront === 'bgA' ? 'bgB' : 'bgA';
    if (!url) {
      setClass($('bgA'), 'on', false);
      setClass($('bgB'), 'on', false);
      return;
    }
    var img = new Image();
    img.onload = function () {
      if (bgUrl !== url) return;
      var canvas = $(next), ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setClass(canvas, 'on', true);
      setClass($(bgFront), 'on', false);
      bgFront = next;
    };
    img.src = url;
  }

  // As HomeView's bgFollow: the background follows the focused pick.
  var BG_FOLLOW_MS = 500, bgTimer = 0;

  /** The focused pick's photo as the background once the focus has rested on it: a quick run along the row fades once. */
  function followSoon() {
    clearTimeout(bgTimer);
    bgTimer = setTimeout(function () {
      if (cards.length) backdrop(Data.image(cards[Math.min(st.card, cards.length - 1)].backdrop, 'w300'));
    }, BG_FOLLOW_MS);
  }

  function renderClock() {
    var d = new Date(), c = $('clock'), mini = $('minitime');
    if (mini) mini.textContent = formatDate('format|h:mm', d.getTime()) + '  ·  ' + formatDate('format|EEE, MMM d', d.getTime());
    c.firstChild.textContent = formatDate('format|h:mm', d.getTime());
    c.lastChild.textContent = formatDate('format|EEEE, MMMM d', d.getTime());
  }

  /** On the minute, so the clock never runs late (the 30-second refresh could, by up to 30 s). */
  function tickClock() {
    if (!resting()) renderClock();
    setTimeout(tickClock, 60000 - Date.now() % 60000 + 50);
  }

  // MARK: - Shelf

  var shelfFirst = 0, tileStep = 0, tileLeft = 0;

  function renderShelf() {
    var n = Math.min(shelf.length, SHELF_VISIBLE), gap = 48, pad = 40;
    // 16:9 tiles, as on Android: never taller than 126, and the glass keeps its bottom edge.
    var tw = Math.min(126 * 16 / 9, (1760 - Math.max(0, n - 1) * gap) / Math.max(1, n)), th = tw * 9 / 16;
    var width = n * tw + Math.max(0, n - 1) * gap, left = (1920 - width) / 2;
    var platter = $('platter');
    platter.style.display = n ? '' : 'none';
    platter.style.left = (left - pad) + 'px';
    platter.style.width = (width + 2 * pad) + 'px';
    platter.style.top = (834 + 126 - th) + 'px';   // the shelf 20 px lower (room under the picks)
    platter.style.height = (th + 2 * pad) + 'px';
    endAt($('quotes'), 1920 - left - width);
    var tiles = $('tiles');
    tiles.innerHTML = '';
    tileStep = tw + gap;
    tileLeft = left;
    shelfFirst = Math.max(0, Math.min(shelfFirst, shelf.length - n));
    for (var i = 0; i < shelf.length; i++) {
      var t = el('div', 'tile', tiles);
      t.style.top = (874 + 126 - th) + 'px';
      t.style.width = tw + 'px';
      t.style.height = th + 'px';
      face(shelf[i], t, wordFit(shelf[i].title, tw, 30));
      hover(t, Z.SHELF, i);
    }
    // More apps than fit: a small arrow inside the glass's edge on each side that has more, where no tile reaches
    // even focused (inside the screen's safe area, as on Android).
    platter.innerHTML = '';
    for (var a = 0; a < 2; a++) {
      var arrow = sym('chevron_right', platter);
      arrow.className += (a === 1) === rtl ? ' more back' : ' more';   // the arrow at the start edge points out, toward it
      startAt(arrow, (a ? width + 2 * pad - 14 : 14) - 8.5);
      arrow.style.top = (pad + th / 2 - 8.5) + 'px';
    }
    var home = hotstarAt();
    if (!landed && home >= 0) { landed = true; st.shelf = home; }   // the first time its tile is there
    st.shelf = Math.min(st.shelf, Math.max(0, shelf.length - 1));
    placeTiles();
  }

  /** The row slides (a transform on #tiles, which old TVs animate), and the apps it takes past the glass fade out. */
  function placeTiles() {
    var row = $('tiles'), tiles = row.children, n = Math.min(shelf.length, SHELF_VISIBLE);
    for (var i = 0; i < shelf.length; i++) {
      var shown = i >= shelfFirst && i < shelfFirst + n;
      startAt(tiles[i], tileLeft + i * tileStep);
      tiles[i].style.opacity = shown ? '' : '0';
      tiles[i].style.pointerEvents = shown ? '' : 'none';
    }
    slide(row, -shelfFirst * tileStep);
    var arrows = $('platter').children;
    arrows[0].style.visibility = shelfFirst > 0 ? '' : 'hidden';
    arrows[1].style.visibility = shelfFirst + n < shelf.length ? '' : 'hidden';
  }

  /** Scrolls the shelf, one app at a time, so the focused app is shown. */
  function revealShelf() {
    var n = Math.min(shelf.length, SHELF_VISIBLE);
    var first = Math.max(0, Math.min(Math.max(shelfFirst, st.shelf - n + 1), Math.min(st.shelf, shelf.length - n)));
    if (first === shelfFirst || !shelf.length) return;
    shelfFirst = first;
    placeTiles();
  }

  // MARK: - Drawer

  var drawerItems = [], drawerInputs = 0;

  // the drawer is a stack that scrolls: Now Streaming (app tabs over new arrivals), Inputs & Shortcuts,
  // Popular on each app, the weather. drows lists the rows the focus moves through, top to bottom.
  var Y_STREAM = 524, Y_KEYS = 1020, drows = [], drowSig = '';

  function renderDrawer() {
    var d = $('drawer');
    d.innerHTML = '';
    var scroll = el('div', 'dscroll', d);
    scroll.id = 'dscroll';
    drawerItems = [];
    var shown = orderedInputs();
    for (var i = 0; i < shown.length; i++) {
      var x = shown[i];
      drawerItems.push({label: x.label || tr('Live TV'), symbol: x.symbol, off: !x.connected, run: launcher(x.id, x.label)});
    }
    drawerInputs = drawerItems.length;
    drawerItems.push({label: tr('All Apps'), symbol: 'apps', run: openApps});
    drawerItems.push({label: tr('Home Settings'), symbol: 'settings', run: openSettings});
    if (TV.canOpenSettings) drawerItems.push({label: tr('TV Settings'), symbol: 'tv_settings', run: tvSettings});
    var n = drawerItems.length, gap = 18, groupGap = 56, groups = drawerInputs > 0 && drawerInputs < n ? 2 : 1;
    var tw = Math.min(230, (1760 - Math.max(0, n - groups) * gap - (groups - 1) * groupGap) / Math.max(1, n));
    var xPos = 80;
    for (var k = 0; k < n; k++) {
      if (k === drawerInputs && k > 0) {
        xPos += groupGap - gap;
        var t2 = el('div', 'row-title', scroll, tr('Shortcuts'));
        startAt(t2, xPos + 4);
        t2.style.top = (Y_KEYS - 46) + 'px';
      }
      if (k === 0 && drawerInputs) { var t1 = el('div', 'row-title', scroll, tr('Inputs')); startAt(t1, 84); t1.style.top = (Y_KEYS - 46) + 'px'; }
      var item = drawerItems[k], key = el('div', 'key glass' + (item.off ? ' off' : ''), scroll);
      startAt(key, xPos);
      key.style.top = Y_KEYS + 'px';
      key.style.width = tw + 'px';
      sym(item.symbol, key);
      el('div', 'label', key, I18N.name(item.label));
      hover(key, Z.DRAWER, k);
      xPos += tw + gap;
    }
    renderDrawerRows();
    renderPanels();
    updateFocus();
  }

  /**
   * The layout: one section under the shelf: a centred toggle (Now Streaming | Popular,
   * Now Streaming first), centred app tabs under it, and one row of up to 20 titles for that mode and app.
   */
  var tabOf = {mode: 0, app: 0};

  function centredTabs(scroll, y, group, labels, gi) {
    var head = el('div', 'drow', scroll);
    head.style.top = y + 'px';
    // the mode toggle is bold capitals with no box; the app tabs fill the whole line like the rows below
    var tabs = el('div', group === 'mode' ? 'dtabs centred mode' : 'dtabs glass full', head);
    tabs.setAttribute('data-group', group);
    labels.forEach(function (label, i) {
      var t = el('div', 'dtab', tabs, label);
      if (group !== 'mode') t.style.width = Math.floor((1760 - 16) / labels.length) + 'px';
      hover(t, Z.DRAWER, 1000 + gi * 100 + i);
    });
  }

  function renderDrawerRows() {
    var scroll = $('dscroll');
    if (!scroll) return;
    var apps = Data.rowServices(), code = overallLang();
    if (apps.length) {
      tabOf.app = Math.min(tabOf.app, apps.length - 1);
      var now = Data.serviceRow(apps[tabOf.app].key, tabOf.mode ? 'popular' : 'new', code);
      var sig = [tabOf.mode, tabOf.app, code, apps.map(function (a) { return a.key; }).join(','), now.length,
        now.length ? now[0].id + '-' + now[now.length - 1].id : ''].join('|');
      if (sig === drowSig && scroll.querySelector('.drow')) return;   // the same rows: nothing to draw again
      drowSig = sig;
    } else {
      drowSig = '';
    }
    var old = scroll.querySelectorAll('.drow');
    for (var o = 0; o < old.length; o++) scroll.removeChild(old[o]);
    drows = [];
    if (apps.length) {
      centredTabs(scroll, Y_STREAM, 'mode', [tr('Now Streaming'), tr('Popular')], 0);
      drows.push({type: 'tabs', group: 'mode', count: 2, y: Y_STREAM});
      centredTabs(scroll, Y_STREAM + 96, 'app', apps.map(function (a) { return a.name; }), 1);
      drows.push({type: 'tabs', group: 'app', count: apps.length, y: Y_STREAM});
      var items = Data.serviceRow(apps[tabOf.app].key, tabOf.mode ? 'popular' : 'new', code);
      cardRow(scroll, Y_STREAM + 204, items, drows.length);
      drows.push({type: 'cards', items: items, y: Y_STREAM});
    }
    drows.push({type: 'keys', y: Y_KEYS});
    st.drow = Math.min(st.drow || 0, drows.length - 1);
    var cardsRow = drows.filter(function (r) { return r.type === 'cards'; })[0];
    st.dcol = Math.max(0, Math.min(st.dcol || 0, cardsRow ? cardsRow.items.length - 1 : 0));
  }

  function cardRow(scroll, y, items, rowIndex) {
    var row = el('div', 'drow', scroll);
    row.style.top = y + 'px';
    var strip = el('div', 'dstrip', row);
    if (!items.length) { el('div', 'dempty', strip, Data.hasKey() ? tr('Loading...') : tr('Add a TMDB key in Home Settings to see titles.')); return; }
    items.forEach(function (p, i) {
      var c = el('div', 'dcard', strip);
      startAt(c, 80 + i * 324);
      c.style.backgroundImage = 'url(' + Data.image(p.backdrop, 'w780') + ')';
      el('div', 'dname', c, I18N.name(p.title));
      hover(c, Z.DRAWER, 2000 + rowIndex * 100 + i);
    });
  }

  function drowNow() { return drows[st.drow] || {type: 'keys'}; }
  function emptyCards(r) { return !!r && r.type === 'cards' && !r.items.length; }

  /** Focus rings in the drawer rows, the strips slid to the focused card, the stack scrolled to the focused section. */
  function focusDrawerRows() {
    var scroll = $('dscroll');
    if (!scroll) return;
    var on = st.zone === Z.DRAWER, r = drowNow();
    var groups = scroll.querySelectorAll('.dtabs');
    for (var g = 0; g < groups.length; g++) {
      var group = groups[g].getAttribute('data-group'), tabs = groups[g].querySelectorAll('.dtab');
      for (var i = 0; i < tabs.length; i++) {
        setClass(tabs[i], 'on', i === tabOf[group]);
        setClass(tabs[i], 'focus', on && r.type === 'tabs' && r.group === group && i === tabOf[group]);
      }
    }
    var strips = scroll.querySelectorAll('.dstrip'), ri = 0;
    for (var d = 0; d < drows.length; d++) {
      if (drows[d].type !== 'cards') continue;
      var strip = strips[ri++];
      if (!strip) continue;
      var cardsHere = strip.querySelectorAll('.dcard'), col = d === st.drow ? st.dcol : 0;
      for (var c = 0; c < cardsHere.length; c++) setClass(cardsHere[c], 'focus', on && d === st.drow && c === st.dcol);
      var shift = Math.max(0, col - 3) * 324;
      strip.style.webkitTransform = strip.style.transform = 'translateX(' + (rtl ? shift : -shift) + 'px)';
    }
    // Now Streaming stays where it opens; Popular slides up to the same place; on the keys the weather shows too.
    var y = r.type === 'keys' ? Y_KEYS - 580 : 0;
    scroll.style.webkitTransform = scroll.style.transform = 'translateY(' + (-y) + 'px)';
    setClass(body, 'drawer-deep', on && y > 0);
  }

  function renderPanels() {
    var d = $('dscroll') || $('drawer');
    var panelTop = Y_KEYS + 170;   // the weather right under Inputs & Shortcuts
    var old = d.querySelectorAll('.panel');
    for (var o = 0; o < old.length; o++) d.removeChild(old[o]);
    var wx = Prefs.weather(), coins = Data.activeCoins(), qt = coins.length > 0;
    var split = 80 + 1760 * 0.585;
    if (wx) {
      var w = el('div', 'panel glass', d);
      w.id = 'weather';
      startAt(w, 80);
      w.style.top = panelTop + 'px';
      w.style.width = ((qt ? split - 16 : 1840) - 80) + 'px';
      renderWeather(w);
    }
    if (qt) {
      var q = el('div', 'panel glass', d);
      q.id = 'prices';
      q.style.top = panelTop + 'px';
      var left = wx ? split + 16 : 80;
      startAt(q, left);
      q.style.width = (1840 - left) + 'px';
      renderPrices(q, coins);
    }
  }

  function renderWeather(card) {
    el('div', 'head', card, Data.city || tr('Weather'));
    var w = Data.weather;
    if (!w) {
      el('div', 'cond', card, tr('No weather data right now.')).style.top = '96px';
      return;
    }
    var now = el('div', 'now', card);
    sym(Data.symbol(w.code, w.isDay), now);
    el('span', 'temp', now, Data.degrees(w.temp));
    el('div', 'cond', card, Data.condition(w.code, w.isDay));
    var parts = weatherParts(w);
    extraKey = parts.join(' · ');
    if (parts.length) extraShown = fitExtra(el('div', 'extra', card, extraKey), parts);
    else extraShown = '';
    setClass(card, 'with-extra', !!extraShown);   // the card grows the line only when it has one: otherwise, main's
    el('div', 'range', card, trf('H:{max}', {max: Data.degrees(w.max)}) + '   ' + trf('L:{min}', {min: Data.degrees(w.min)}));
    el('div', 'split', card);
    // Home Settings → Forecast: the next 6 hours or the next 5 days (the hours until a forecast has days).
    var days = Prefs.forecast() === 'days' && w.days && w.days.length > 0, list = days ? w.days : w.hours, n = days ? 5 : 6;
    var hours = el('div', 'hours', card), width = parseFloat(card.style.width) - 30 - 422, hw = width / n;
    for (var i = 0; list && i < list.length && i < n; i++) {
      var h = el('div', 'hour', hours), x = list[i];
      startAt(h, hw * i);
      h.style.width = hw + 'px';
      el('div', 't', h, days ? Data.weekday(x.at) : Data.hour(x.at));
      sym(Data.symbol(x.code, days || x.day), h);
      var t = el('div', 'd', h, Data.degrees(days ? x.max : x.temp));
      if (days) el('span', 'low', t, Data.degrees(x.min));
    }
    var sun = el('div', 'sun', card);
    if (w.sunrise) { var a = el('span', '', sun); sym('sunrise', a); a.appendChild(document.createTextNode(trf('Sunrise {time}', {time: Data.time(w.sunrise)}))); }
    if (w.sunset) { var b = el('span', '', sun); sym('sunset', b); b.appendChild(document.createTextNode(trf('Sunset {time}', {time: Data.time(w.sunset)}))); }
  }

  var extraShown = '', extraKey = '';

  /**
   * The line under the condition, part by part: rain in the next two hours, the UV index by day, the air quality from
   * moderate up. Empty when it has nothing to say (no rain coming, night, clean air): then the card is the one on main.
   */
  function weatherParts(w) {
    var parts = [], rain = Data.rainIn(Date.now());
    // 0: it rains now, which the line above says; -1: no rain in the two hours ahead; null: the forecast doesn't reach.
    if (rain > 0) parts.push(trf('Rain in ~{time}', {time: trf('{n} min', {n: Math.max(5, Math.round(rain / 5) * 5)})}));
    if (w.uv >= 3 && w.isDay) parts.push(trf('UV {n}', {n: Math.round(w.uv)}));   // the day's highest, so not at night
    var air = Data.air;
    // 51 is where the US AQI says moderate: good air is what a weather card needn't spell out.
    if (air && air.aqi !== null && air.aqi !== undefined && air.aqi >= 51) parts.push(trf('AQI {n}', {n: Math.round(air.aqi)}));
    return parts;
  }

  /** Never a cut at the edge: the line is set smaller first, and then its last part goes (the air quality, then the UV). */
  function fitExtra(line, parts) {
    var sizes = [21, 19];
    for (var i = 0; i < sizes.length; i++) {
      line.style.fontSize = sizes[i] + 'px';
      if (line.scrollWidth <= line.clientWidth + 1) return line.textContent;
    }
    while (parts.length > 1 && line.scrollWidth > line.clientWidth + 1) {
      parts.pop();
      line.textContent = parts.join(' · ');
    }
    return line.textContent;
  }

  // "Rain in ~40 min" counts down between forecasts: the card is drawn again when its line would read otherwise.
  setInterval(function () {
    if (!resting() && Prefs.weather() && Data.weather && weatherParts(Data.weather).join(' · ') !== extraKey) renderPanels();
  }, 60000);

  function renderPrices(card, coins) {
    el('div', 'head', card, tr('Crypto'));
    var stale = Data.staleness(Data.pricesAt, 5 * 60000);
    el('div', 'side', card, stale ? trf('quotes|{ago}', {ago: stale}) : tr('24h change'));
    for (var j = 0; j < coins.length; j++) {
      var i = coins[j], row = el('div', 'coin', card);
      row.style.top = (86 + 52 * j) + 'px';
      coin(i, row);
      el('span', 'n', row, Data.coinName(i));
      el('span', 'p', row, Data.money(Data.prices[i]));
      var ch = Data.changes[i];
      if (!isNaN(ch)) el('span', 'c ' + (ch >= 0 ? 'up' : 'down'), row, Data.change(ch));
    }
  }

  function openDrawer() {
    if (!drawerItems.length) return;
    var tiles = $('tiles').children;
    st.zone = Z.DRAWER;
    st.drawer = Math.min(drawerItems.length - 1, nearest(document.querySelectorAll('#drawer .key'), centerX(tiles[st.shelf])));
    st.drow = 0;   // Now Streaming first
    st.dcol = 0;
    updateFocus();
  }

  function closeDrawer() {
    var keys = document.querySelectorAll('#drawer .key');
    st.zone = Z.SHELF;
    if (shelf.length) st.shelf = nearest($('tiles').children, centerX(keys[st.drawer]));
    updateFocus();
  }

  // MARK: - All Apps

  // All Apps' cells. Developer Mode, Reorder and Edit bottom bar stay at the right end of the first screen's
  // bottom row (cells 13 to 15 of 15); the apps fill the places around them, in the order kept on the TV.
  var DEV_APP = 'com.palmdts.devmode', gridNow = [], reordering = false, grabbed = false;

  function gridCells() {
    var dev = null, list = [];
    others.forEach(function (a) { if (a.id === DEV_APP) dev = a; else list.push({app: a}); });
    var fixed = (dev ? [{app: dev, fixed: true}] : []).concat([{kind: 'reorder', fixed: true}, {kind: 'edit', fixed: true}]);
    var at = Math.min(15 - fixed.length, list.length);
    return list.slice(0, at).concat(fixed, list.slice(at));
  }

  function toolCell(grid, label, icon) {
    var cell = el('div', 'cell edit', grid), f = el('div', 'face', cell);
    paint(f, '#3A3A40', '#1E1E22');
    sym(icon, f, 56).className += ' editsym';
    el('div', 'label', cell, label);
    return cell;
  }

  function renderApps() {
    var sheet = $('apps');
    sheet.firstChild.textContent = reordering ? tr('Reorder apps') : tr('All Apps');
    var grid = sheet.querySelector('.grid');
    grid.innerHTML = '';
    gridNow = gridCells();
    gridNow.forEach(function (g, i) {
      var cell;
      if (g.kind === 'edit') cell = toolCell(grid, tr('Edit bottom bar'), 'apps');
      else if (g.kind === 'reorder') cell = toolCell(grid, reordering ? tr('Done') : tr('Reorder apps'), 'sync');
      else {
        cell = el('div', 'cell', grid);
        face(g.app, el('div', 'face', cell), wordFit(g.app.title, 300, 34));
        el('div', 'label', cell, I18N.name(g.app.title));
      }
      startAt(cell, 130 + (i % 5) * 340);
      cell.style.top = (196 + Math.floor(i / 5) * 239) + 'px';
      hover(cell, Z.APPS, i);
    });
    var hint = sheet.querySelector('.apphint') || el('div', 'apphint', sheet);
    hint.textContent = reordering ? tr('OK picks an app up, the arrows move it, OK puts it down. Back when done.') : '';
  }

  function setReorder(on) {
    reordering = on;
    grabbed = false;
    renderApps();
    fitLogos($('apps'));
  }

  /** Reorder: the app picked up moves one place (Developer Mode, Reorder and Edit keep theirs) and the order is kept. */
  function moveGrabbed(dx, dy) {
    var g = st.grid + (dx || dy * 5);
    while (g >= 0 && g < gridNow.length && gridNow[g].fixed) g += dx || (dy > 0 ? 1 : -1);
    if (g < 0 || g >= gridNow.length) return;
    var item = gridNow[st.grid].app, from = others.indexOf(item), to = others.indexOf(gridNow[g].app);
    others.splice(from, 1);
    others.splice(to, 0, item);
    // the All Apps ids take the same places in the kept order (the bottom bar's apps keep theirs)
    var ids = others.map(function (a) { return a.id; }), slots = [];
    knownOrder.forEach(function (id, i) { if (ids.indexOf(id) >= 0) slots.push(i); });
    slots.forEach(function (s, j) { knownOrder[s] = ids[j]; });
    Prefs.set('appsOrder2', knownOrder);
    renderApps();
    fitLogos($('apps'));
    for (var i = 0; i < gridNow.length; i++) if (gridNow[i].app === item) st.grid = i;
  }

  function editCell() { for (var i = 0; i < gridNow.length; i++) if (gridNow[i].kind === 'edit') return i; return 0; }

  function openApps() {
    renderApps();
    st.zone = Z.APPS;
    st.grid = 0;
    setClass($('apps'), 'open', true);
    fitLogos($('apps'));
    updateFocus();
  }

  function closeSheets() {
    editFromApps = false;
    reordering = grabbed = false;
    setClass($('apps'), 'open', false);
    setClass($('mood'), 'open', false);
    setClass(body, 'searching', false);
    setClass($('tlang'), 'open', false);   // the language picker closes with the other sheets
    closeSearchField();
    moodAsked = -1;
    setClass($('settings'), 'open', false);
    setClass($('shelfedit'), 'open', false);
    setClass($('langpick'), 'open', false);
    setClass($('about'), 'open', false);
    closeField('citypick');
    closeField('keypick');
    setClass($('citypick'), 'open', false);
    setClass($('keypick'), 'open', false);
    langHint = null;
    st.zone = Z.SHELF;
  }

  /** Back out of search, settings or any sheet lands on the first Recently watched title (the shelf's
   *  JioHotstar tile only when nothing has been watched yet). Opening the app lands on JioHotstar (reset). */
  function landOnTitle() {
    if (st.tab !== 0) selectTab(0);
    st.card = 0;
    if (cards.length) st.zone = Z.CARDS; else { st.zone = Z.SHELF; st.shelf = landTile(); }
  }

  // MARK: - Search : a search bar (the keyboard opens on arrival), the moods below it with a cover each,
  // and results in rows: apps, then titles with the app they're on. The top line stays visible above the sheet.

  var found = [], foundKind = '', moodAsked = -1, searchSeq = 0, searchTimer = 0, covers = null;

  function sheetSub(text) { $('mood').querySelector('.sub').textContent = text; }
  function searchField() { return $('sbarwrap').querySelector('input'); }
  function inSearchField() { return document.activeElement === searchField(); }

  function buildSearch() {
    if (searchField()) return;
    var bar = el('div', 'sbar', $('sbarwrap'));
    sym('search', bar, 30);
    var f = el('input', '', bar);
    f.type = 'text';
    f.placeholder = tr('Search apps, movies and shows');
    f.setAttribute('autocomplete', 'off');
    f.setAttribute('spellcheck', 'false');
    f.addEventListener('input', function () {
      clearTimeout(searchTimer);
      var q = f.value.trim();
      searchTimer = setTimeout(function () { if (q.length >= 2) runSearch(q); else if (!q) showMoods(true); }, 700);
    });
    bar.onclick = function () { st.zone = Z.SFIELD; openSearchField(); updateFocus(); };
  }

  /** Arriving on the search button: the sheet, with the focus (and the TV's keyboard) in the search bar. */
  /** Focus on the Search button: the search screen shows under the top line; the focus stays on the button. */
  function previewSearch() {
    buildSearch();
    setClass($('mood'), 'open', true);
    setClass(body, 'searching', true);
    if (foundKind !== 'text') showMoods(true);
  }

  function hideSearch() {
    closeSearchField();
    setClass($('mood'), 'open', false);
    setClass(body, 'searching', false);
  }

  function openMood(keyboard) {
    buildSearch();
    setClass($('mood'), 'open', true);
    setClass(body, 'searching', true);
    if (foundKind !== 'text') showMoods(true);
    st.zone = Z.SFIELD;
    updateFocus();
    if (keyboard) openSearchField();   // the keyboard only on OK
  }

  function openSearchField() {
    var f = searchField();
    if (!f) return;
    f.focus();
    try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {}
  }

  function closeSearchField() { if (inSearchField()) searchField().blur(); }
  function dropPendingSearch() { clearTimeout(searchTimer); }

  function leaveSearchUp() {
    dropPendingSearch();
    closeSearchField();
    st.zone = Z.TOP;
    st.top = NT + 1;   // back on the Search button; the search screen stays shown
    updateFocus();
  }

  function dropChipbar() {
    var bar = $('mood').querySelector('.chipbar');
    if (bar) bar.parentNode.removeChild(bar);
    $('mood').querySelector('.sub').style.cssText = '';
  }

  function showMoods(keepZone) {
    dropChipbar();
    var grid = $('mood').querySelector('.grid');
    sheetSub(Data.hasKey() ? tr('Or pick a mood: the top titles in it, from your apps.') : tr('Add a TMDB key in Home Settings to see titles.'));
    grid.innerHTML = '';
    grid.className = 'grid moods';
    grid.style.webkitTransform = grid.style.transform = '';
    moodAsked = -1;
    found = [];
    foundKind = '';
    for (var i = 0; i < Data.MOODS.length; i++) {
      var r = Math.floor(i / 4), c = i % 4, cell = el('div', 'mood', grid), color = Data.MOODS[i][3];
      startAt(cell, 80 + c * 448);
      cell.style.top = (80 + r * 270) + 'px';
      cell.style.backgroundColor = darken(color, 0.55);
      var cover = el('div', 'cover', cell);
      if (covers && covers[i]) cover.style.backgroundImage = 'url(' + Data.image(covers[i], 'w780') + ')';
      var shade = el('div', 'shade', cell);
      shade.style.background = 'linear-gradient(20deg, ' + color + ' 0%, ' + color + 'cc 28%, rgba(0,0,0,0) 72%)';
      el('div', 'label', cell, tr(Data.MOODS[i][0]));
      hover(cell, Z.MOOD, i);
    }
    if (!keepZone) st.zone = Z.MOOD;
    updateFocus();
    if (!covers && Data.hasKey()) {
      Data.moodCovers(function (list) {
        covers = list;
        var cells = $('mood').querySelectorAll('.mood .cover');
        for (var k = 0; k < cells.length; k++) if (covers[k]) cells[k].style.backgroundImage = 'url(' + Data.image(covers[k], 'w780') + ')';
      });
    }
  }

  // above a genre's titles, buttons for the language (the first three of `languages`) and the kind (Movies, Series).
  // Languages combine (two or three together; none on = all); the kind is one or the other (OK again: both).
  // The choice stays for the next genre.
  var moodOnly = {lang: [], kind: ''};
  function chipOn(c) { return c[0] === 'lang' ? moodOnly.lang.indexOf(c[1]) >= 0 : moodOnly.kind === c[1]; }
  // the first three of `languages` (config.properties), then the kinds
  var MOOD_CHIPS = Data.LANGS.slice(0, 3).map(function (l) { return ['lang', l[0], l[1]]; }).concat([['kind', 'movie', 'Movies'], ['kind', 'tv', 'Series']]);

  function chipRow() {
    return {chips: true, name: '', step: 236, items: MOOD_CHIPS.map(function (c) {
      return {chip: c[0], code: c[1], title: tr(c[2]), on: chipOn(c)};
    })};
  }

  function runMood(i, keepCol) {
    moodAsked = i;
    var seq = ++searchSeq;
    startResults('mood', sheetSubMood() + '  ·  ' + tr('Finding the top titles on your apps...'));
    found = [chipRow()];   // the buttons stay while the titles load
    if (keepCol !== undefined) st.fcol = keepCol;
    renderFound();
    Data.discover(i, function (err, groups) {
      if (seq !== searchSeq || foundKind !== 'mood') return;
      var rows = (groups || []).map(function (g) { return {name: trf('Top on {app}', {app: I18N.name(g.name)}), items: g.items}; });
      if (!rows.length) { sheetSub(err ? tr('Could not reach TMDB. Try again in a moment.') : tr('Nothing in this mood on your apps right now.')); return; }
      found = [chipRow()].concat(rows);
      if (keepCol === undefined) { st.frow = 1; st.fcol = 0; }   // a new genre: on its first title (the buttons are Up)
      sheetSub(sheetSubMood());
      renderFound();
    }, {lang: moodOnly.lang.join('|'), kind: moodOnly.kind});   // TMDB: '|' is 'or'
  }

  function runSearch(q) {
    var seq = ++searchSeq;
    startResults('text', trf('Searching for "{q}"...', {q: q}));
    var low = q.toLowerCase(), appHits = apps.filter(function (a) { return a.title.toLowerCase().indexOf(low) >= 0; })
      .map(function (a) { return {isApp: true, id: a.id, title: a.title, icon: a.icon, color: a.color}; });
    Data.search(q, function (err, titles) {
      if (seq !== searchSeq || foundKind !== 'text') return;
      var rows = [];
      if (appHits.length) rows.push({name: tr('Apps'), items: appHits, wide: true});
      // only titles an app on this TV streams (Data.search drops the rest: TMDB lists every film there is)
      if (titles && titles.length) rows.push({name: tr('On your apps'), items: titles});
      endResults(rows, err, trf('Nothing on your apps for "{q}".', {q: q}));
    });
  }

  function startResults(kind, text) {
    dropChipbar();
    foundKind = kind;
    found = [];
    st.frow = 0;
    st.fcol = 0;
    sheetSub(text);
    var grid = $('mood').querySelector('.grid');
    grid.innerHTML = '';
    grid.className = 'grid found';
    grid.style.webkitTransform = grid.style.transform = '';
    if (kind === 'mood') st.zone = Z.FOUND;
    updateFocus();
  }

  function endResults(rows, err, empty) {
    found = rows;
    if (!rows.length) {
      sheetSub(err && /no key/.test(err.message) ? tr('Add a TMDB key in Home Settings to see titles.')
        : err ? tr('Could not reach TMDB. Try again in a moment.') : empty);
      return;
    }
    sheetSub(foundKind === 'text' ? tr('Press Down to choose.') : sheetSubMood());
    renderFound();
  }

  function sheetSubMood() {
    if (moodAsked < 0) return '';
    var parts = [tr(Data.MOODS[moodAsked][0])];
    MOOD_CHIPS.forEach(function (c) { if (chipOn(c)) parts.push(tr(c[2])); });
    return parts.join('  ·  ');
  }

  // a genre's line. The genre (or the focused title's line) at the left, the buttons at the right edge:
  // | three languages | Movies Series. The line stays put while the rows under it scroll.
  var CHIP_W = 212, CHIP_GAP = 24, DIV_ZONE = 50, CHIP_LINE = 30;

  /** x of each button (right-aligned to 1840) and of the two dividers; where the text on the left has to end. */
  function chipPlaces(items) {
    var nLang = items.filter(function (p) { return p.chip === 'lang'; }).length, nKind = items.length - nLang;
    var kindStart = 1840 - (nKind * CHIP_W + (nKind - 1) * CHIP_GAP), mid = kindStart - DIV_ZONE / 2;
    var langStart = mid - DIV_ZONE / 2 - (nLang * CHIP_W + (nLang - 1) * CHIP_GAP), first = langStart - DIV_ZONE / 2;
    return {x: items.map(function (p, i) { return p.chip === 'lang' ? langStart + i * (CHIP_W + CHIP_GAP) : kindStart + (i - nLang) * (CHIP_W + CHIP_GAP); }),
      dividers: [first, mid], textEnd: first - DIV_ZONE / 2};
  }

  function renderFound() {
    var sheet = $('mood'), grid = sheet.querySelector('.grid'), old = sheet.querySelector('.chipbar'), sub = sheet.querySelector('.sub');
    grid.innerHTML = '';
    if (old) old.parentNode.removeChild(old);
    var chips = found[0] && found[0].chips, bar = chips ? sheet.insertBefore(document.createElement('div'), grid) : null;
    if (bar) bar.className = 'chipbar';
    sub.style.cssText = '';
    for (var r = 0, top = chips ? CHIP_LINE : 70; r < found.length; r++) {
      var row = el('div', 'frow', found[r].chips ? bar : grid), step = found[r].step || (found[r].wide ? 330 : 196);
      found[r].step = step;
      found[r].top = top;
      row.style.top = top + 'px';
      top += found[r].chips ? 110 : 330;   // the buttons' row is a short one
      if (found[r].name) el('div', 'fname', row, found[r].name);
      var strip = el('div', 'strip', row), places = found[r].chips ? chipPlaces(found[r].items) : null;
      if (places) {
        places.dividers.forEach(function (x) { startAt(el('div', 'cdiv', strip), x - 1); });
        // the line's text left of the first divider, centred in that space, level with the buttons
        sub.style.cssText = 'left: 80px; right: auto; top: ' + (top - 110 + 20) + 'px; width: ' + (places.textEnd - 80) + 'px; text-align: center; padding: 0;';   // centred in the space left of the buttons
      }
      for (var c = 0; c < found[r].items.length; c++) {
        var p = found[r].items[c], post = el('div', p.chip ? 'poster chip' : found[r].wide ? 'poster appt' : 'poster', strip);
        startAt(post, places ? places.x[c] : 80 + c * step);
        if (p.chip) { post.textContent = p.title; setClass(post, 'on', p.on); }
        else if (p.isApp) face(p, el('div', 'face', post), wordFit(p.title, 300, 30));
        else post.style.backgroundImage = 'url(' + Data.image(p.poster, 'w342') + ')';
        hover(post, Z.FOUND, r * 100 + c);
      }
    }
    fitLogos($('mood'));
    updateFocus();
  }

  function openFound() {
    var hit = found[st.frow] && found[st.frow].items[st.fcol];
    if (!hit) return;
    if (hit.chip === 'lang') moodOnly.lang = hit.on ? moodOnly.lang.filter(function (l) { return l !== hit.code; }) : moodOnly.lang.concat(hit.code);
    else if (hit.chip) moodOnly.kind = hit.on ? '' : hit.code;
    if (hit.chip) { runMood(moodAsked, st.fcol); return; }
    if (hit.isApp) launcher(hit.id, hit.title)();
    else openTarget(hit, pickTarget(hit));
  }

  function focusMood() {
    var sheet = $('mood');
    if (!sheet) return;
    var sbar = $('sbarwrap').querySelector('.sbar');
    if (sbar) setClass(sbar, 'focus', st.zone === Z.SFIELD);
    var cells = sheet.querySelectorAll('.mood'), i;
    for (i = 0; i < cells.length; i++) setClass(cells[i], 'focus', st.zone === Z.MOOD && st.mood === i);
    var rows = sheet.querySelectorAll('.frow');
    for (var r = 0; r < rows.length; r++) {
      var posters = rows[r].querySelectorAll('.poster'), step = (found[r] && found[r].step) || 196;
      var fits = Math.floor(1760 / step), shift = r === st.frow ? Math.max(0, st.fcol - fits + 1) * step : 0;
      var strip = rows[r].querySelector('.strip');
      strip.style.webkitTransform = strip.style.transform = 'translateX(' + (rtl ? shift : -shift) + 'px)';
      for (i = 0; i < posters.length; i++) setClass(posters[i], 'focus', st.zone === Z.FOUND && st.frow === r && st.fcol === i);
    }
    var grid = sheet.querySelector('.grid');
    if (rows.length) {
      var base = found[0] && found[0].chips ? 1 : 0;   // the buttons' line doesn't scroll
      var first = st.zone === Z.FOUND ? Math.max(base, Math.min(rows.length - 2, st.frow - 1)) : base;
      var topOf = function (i) { return (found[i] && found[i].top) || 70; };
      grid.style.webkitTransform = grid.style.transform = 'translateY(' + (topOf(base) - topOf(first)) + 'px)';
      var p = found[st.frow] && found[st.frow].items[st.fcol];
      if (p && st.zone === Z.FOUND) sheetSub(p.chip ? sheetSubMood() : I18N.name(p.title) + (p.isApp ? '' : p.meta ? '  ·  ' + p.meta : ''));
      setClass(sheet.querySelector('.sub'), 'genre', !!(p && p.chip && st.zone === Z.FOUND));   // the genre: larger, bolder
    } else if (cells.length) {
      var mrow = st.zone === Z.MOOD ? Math.floor(st.mood / 4) : 0;
      grid.style.webkitTransform = grid.style.transform = 'translateY(' + (-Math.max(0, mrow - 2) * 270) + 'px)';
    }
  }

  // MARK: - Languages for Movies and Shows : OK on the tab; the configured languages first, then the rest

  var langKind = 'movie', langRows = [];

  // Rules: the Language tab sets one language for Movies, Shows and Explore. Each of them can differ on its own
  // (an override: a language, or 'mixed'); picking a language under Language again clears every override. A tab's
  // name carries a language only when it differs from the overall one.
  function tabKey(kind) { return 'tlang_' + (kind === null ? 'explore' : kind); }
  function overallLang() { return Prefs.get('tlang_overall') || ''; }
  function override(kind) { return Prefs.get(tabKey(kind)) || ''; }
  /** What a tab shows: a language code, or '' for the mix. */
  function tabLang(kind) {
    if (kind === 'lang') return overallLang();
    var o = override(kind);
    return o === 'mixed' ? '' : o || overallLang();
  }
  /** Set a tab's own language ('' = the mix); the same as the overall one is no override at all. */
  function setOverride(kind, code) {
    Prefs.set(tabKey(kind), code === overallLang() ? '' : code || 'mixed');
  }
  function langName(code) {
    for (var i = 0; i < Data.LANGS.length; i++) if (Data.LANGS[i][0] === code) return tr(Data.LANGS[i][1]);
    return code;
  }
  function langSuffix(kind) {
    if (!override(kind)) return '';
    var code = tabLang(kind);
    return ' \u00b7 ' + (code ? langName(code) : tr('Mixed'));
  }

  /** The choices: [code or '' for the mix, label]; rows of 3, then 5, then 5. */
  function langChoices() {
    var L = Data.LANGS.map(function (l) { return [l[0], tr(l[1])]; });
    // Mixed and the configured languages on the first line; the rest below.
    var first = L.slice(0, 3);   // the configured languages lead (config.properties: languages)
    return [['', tr('Mixed')]].concat(first, L.slice(3));
  }

  function openLangs(kind) {
    langKind = kind;
    var sheet = $('tlang'), box = sheet.querySelector('.box'), list = langChoices(), cur = tabLang(kind);
    sheet.querySelector('h2').textContent = kind === 'movie' ? tr('Movies in...') : kind === 'tv' ? tr('Shows in...')
      : kind === 'lang' ? tr('Everything in...') : tr('Explore in...');
    box.innerHTML = '';
    langRows = [[0, 1, 2, 3]];
    var rest = [];
    for (var r = 4; r < list.length; r++) rest.push(r);
    while (rest.length) langRows.push(rest.splice(0, 5));
    st.tlang = 0;
    langRows.forEach(function (row, ri) {
      var big = ri === 0, w = big ? 380 : 300, gap = big ? 36 : 28, width = row.length * w + (row.length - 1) * gap;
      row.forEach(function (idx, ci) {
        var c = el('div', 'lang' + (big ? ' big' : ''), box, list[idx][1]);
        startAt(c, (1920 - width) / 2 + ci * (w + gap));
        c.style.top = (big ? 250 : 470 + (ri - 1) * 130) + 'px';
        c.style.width = w + 'px';
        if (list[idx][0] === cur) { setClass(c, 'on', true); st.tlang = idx; }
        hover(c, Z.TLANG, idx);
      });
    });
    if (!cur) st.tlang = 1;   // on Mixed already, the focus starts on the first language (picking Mixed again does nothing)
    setClass(sheet, 'open', true);
    st.zone = Z.TLANG;
    updateFocus();
  }

  function langMove(i, dx, dy) {
    var r = 0, c = 0;
    for (var a = 0; a < langRows.length; a++) { var at = langRows[a].indexOf(i); if (at >= 0) { r = a; c = at; } }
    if (dx) c = Math.max(0, Math.min(langRows[r].length - 1, c + dx));
    if (dy) {
      var nr = Math.max(0, Math.min(langRows.length - 1, r + dy));
      c = Math.round(c * (langRows[nr].length - 1) / Math.max(1, langRows[r].length - 1));
      r = nr;
    }
    return langRows[r][c];
  }

  // MARK: - OTT filter : which apps the home screen's titles come from

  var OTT_APPS = [['hotstar', 'JioHotstar'], ['prime', 'Prime Video'], ['appletv', 'Apple TV'], ['netflix', 'Netflix']];
  // Xstream Play plans (India, as of late 2026; check the current plans): Premium has every partner here but ZEE5; ZEE5 comes with Premium+ and above.
  var XS_EXTRA = {zee5: true};

  function xsPlan() {   // 'off', 'all', 'basic' or '' (a hand-made mix from Home Settings)
    if (Prefs.serviceOff('xstream')) return 'off';
    var all = true, basic = true;
    Data.XS.forEach(function (x) {
      var off = Prefs.serviceOff('xs:' + x[0]);
      if (off) all = false;
      if (off !== !!XS_EXTRA[x[0]]) basic = false;
    });
    return all ? 'all' : basic ? 'basic' : '';
  }

  function ottCells() {
    var plan = xsPlan();
    return OTT_APPS.map(function (a) { return {label: a[1], on: !Prefs.serviceOff(a[0]), key: a[0]}; }).concat([
      {label: tr('All apps'), on: plan === 'all', plan: 'all'}, {label: tr('Basic plan'), on: plan === 'basic', plan: 'basic'},
      {label: tr('Off'), on: plan === 'off', plan: 'off'}]).concat(
      // each Xstream Play partner on its own, under the plan line
      Data.XS.map(function (x) { return {label: x[1], on: plan !== 'off' && !Prefs.serviceOff('xs:' + x[0]), xs: x[0]}; }));
  }

  function openOtt() {
    langKind = 'ott';
    var sheet = $('tlang'), box = sheet.querySelector('.box'), cells = ottCells(), keep = st.zone === Z.TLANG ? st.tlang : 0;
    sheet.querySelector('h2').textContent = tr('Show titles from...');
    box.innerHTML = '';
    // rows: the apps (big), the three plans, then the partners in rows of five (small type: a name and its tick fit)
    var apps = OTT_APPS.length, plans = apps + 3, LOOK = [{w: 380, gap: 36, top: 250, big: true}, {w: 340, gap: 32, top: 560},
      {w: 320, gap: 20, top: 700, font: 25}];
    langRows = [range(0, apps), range(apps, plans)];
    for (var pi = plans; pi < cells.length; pi += 5) langRows.push(range(pi, Math.min(pi + 5, cells.length)));
    langRows.forEach(function (row, ri) {
      var look = LOOK[Math.min(ri, 2)], width = row.length * look.w + (row.length - 1) * look.gap;
      row.forEach(function (idx, ci) {
        var c = el('div', 'lang' + (look.big ? ' big' : ''), box, cells[idx].label);
        startAt(c, (1920 - width) / 2 + ci * (look.w + look.gap));
        c.style.top = (look.top + Math.max(0, ri - 2) * 120) + 'px';
        c.style.width = look.w + 'px';
        if (look.font) c.style.fontSize = look.font + 'px';
        setClass(c, 'on', cells[idx].on);
        hover(c, Z.TLANG, idx);
      });
    });
    var sub = el('div', 'ottsub', box, 'Xstream Play');
    sub.style.top = '480px';
    setClass(sheet, 'open', true);
    st.zone = Z.TLANG;
    st.tlang = keep;
    updateFocus();
  }

  function range(a, b) { var out = []; for (var i = a; i < b; i++) out.push(i); return out; }

  /** OK on a cell: an app is ticked or unticked; a plan sets Xstream Play's partners. The screen stays open (Back closes). */
  function pickOtt(i) {
    var c = ottCells()[i];
    if (!c) return;
    var m = {};
    if (c.key) {
      m[c.key] = c.on;
    } else if (c.xs) {
      var wasOff = Prefs.serviceOff('xstream'), left = 0;
      Data.XS.forEach(function (x) {   // Xstream Play was off: on again with this partner alone; else this one flips
        m['xs:' + x[0]] = wasOff ? x[0] !== c.xs : x[0] === c.xs ? c.on : Prefs.serviceOff('xs:' + x[0]);
        if (!m['xs:' + x[0]]) left++;
      });
      m.xstream = !left;   // no partner left: Xstream Play off, not an empty tab
    } else {
      m.xstream = c.plan === 'off';
      if (c.plan !== 'off') Data.XS.forEach(function (x) { m['xs:' + x[0]] = c.plan === 'basic' && !!XS_EXTRA[x[0]]; });
    }
    Prefs.setServicesOff(m);
    ottChanged = true;
    openOtt();
  }
  var ottChanged = false;

  function pickLang(i) {
    if (langKind === 'ott') { pickOtt(i); return; }
    var choice = langChoices()[i];
    if (!choice) return;
    if (langKind === 'lang') {   // the overall language: every tab follows it again
      Prefs.set('tlang_overall', choice[0]);
      ['movie', 'tv', null].forEach(function (k) { Prefs.set(tabKey(k), ''); });
    } else {
      setOverride(langKind, choice[0]);
    }
    closeLangs();
    if (langKind === 'lang') {   // after choosing a language, focus goes back to Explore (nothing to do on Language)
      var ex = TAB_KIND.indexOf(null);
      selectTab(ex);
      st.top = ex;
    }
    afterLang();
  }

  function afterLang() {
    st.card = 0;
    renderTop();
    cards = [];
    renderCards();
    updateFocus();
  }

  function closeLangs() {
    setClass($('tlang'), 'open', false);
    st.zone = Z.TOP;
    st.top = TAB_KIND.indexOf(langKind);
    if (langKind === 'ott') {   // back from the OTT filter: Explore, with the new choice of apps
      if (ottChanged) { ottChanged = false; Data.settingsChanged(); Data.refresh(); }
      st.top = TAB_KIND.indexOf(null);
      selectTab(st.top);
      afterLang();
      return;
    }
    updateFocus();
  }

  // MARK: - Home Settings

  function settingRows() {
    var unit = Prefs.temperature(), theme = Prefs.theme(), clock = Prefs.clockFormat();
    var auto = tr('Automatic'), picked = pickedLanguage();
    var rows = [
      {label: tr('Language'), value: picked === 'auto' ? auto : I18N.languageName(picked), opens: true, language: true,
        step: function (d) { if (d >= 0) openLanguages(); }},
      {label: tr('Temperature'), value: unit === 'C' ? '°C' : unit === 'F' ? '°F' : tr('unit|Automatic'),
        step: function (d) { cycle('temperature', ['auto', 'C', 'F'], unit, d); renderPanels(); }},
      {label: tr('Theme'), value: theme === 'light' ? tr('Light') : theme === 'dark' ? tr('Dark') : auto,
        step: function (d) { cycle('theme', ['auto', 'light', 'dark'], theme, d); checkNight(); }},
      {label: tr('Clock'), value: clock === '24' ? tr('24 hours') : clock === '12' ? tr('12 hours') : auto,
        step: function (d) {
          cycle('clockFormat', ['auto', '24', '12'], clock, d);
          I18N.setClock(Prefs.clockFormat());
          renderClock();
          renderPanels();
        }},
      {label: tr('Dim'), value: dimName(),
        step: function (d) { cycle('dim', ['off', 'low', 'medium', 'high', 'auto'], Prefs.dim(), d); applyDim(); }},
      {label: tr('Screensaver'), value: saverMode() === 'clock' ? tr('Clock') : tr('Photos'),
        step: function (d) { cycle('saver', ['photos', 'clock'], saverMode(), d); }},
      {label: tr('Picks per tab'), value: String(I18N.digits(Prefs.cards())),
        step: function (d) { Prefs.set('cards10', 3 + (Prefs.cards() - 3 + (d || 1) + 8) % 8); renderCards(); }},
      {label: tr('Cartoons and anime'), toggle: !Prefs.hideAnimation(),
        step: function () { Prefs.set('hideAnimation', !Prefs.hideAnimation()); Data.refresh(); }},
      {label: tr('Watch from the screensaver'), toggle: Prefs.saverWatch(),
        step: function () { Prefs.set('saverWatch', !Prefs.saverWatch()); }},
      {label: tr('Weather widget'), toggle: Prefs.weather(),
        step: function () { Prefs.set('weather', !Prefs.weather()); renderPanels(); }},
      {label: tr('City'), value: Prefs.city() || '—', opens: true, city: true,
        step: function (d) { if (d >= 0) openCities(); }},
      {label: tr('Forecast'), value: Prefs.forecast() === 'days' ? tr('Next days') : tr('Next hours'),
        step: function (d) { cycle('forecast', ['hours', 'days'], Prefs.forecast(), d); renderPanels(); }},
      {label: tr('Quotes widget'), toggle: Prefs.quotes(),
        step: function () { Prefs.set('quotes', !Prefs.quotes()); Data.settingsChanged(); }}
    ];
    var names = ['Bitcoin', 'Ethereum', 'Solana', tr('Dollar')];
    var count = Data.currency === 'BRL' ? 4 : 3;
    for (var i = 0; i < count; i++) {
      (function (i) {
        rows.push({label: names[i], toggle: Prefs.quotes() && Prefs.coin(i), dim: !Prefs.quotes(),
          step: function () { if (Prefs.quotes()) { Prefs.setCoin(i, !Prefs.coin(i)); Data.settingsChanged(); } }});
      })(i);
    }
    rows.push({label: tr('TMDB key'), value: Prefs.tmdbKey().length >= 4 ? '•••• ' + Prefs.tmdbKey().slice(-4) : tr('Not set'), opens: true, tmdb: true,
      step: function (d) { if (d >= 0) openKey(); }});
    var sv = Data.services();
    if (sv.length) {
      var someOff = false;   // only the services this TV has count
      for (var q = 0; q < sv.length; q++) someOff = someOff || Prefs.serviceOff(sv[q].key);
      rows.push({label: tr('Picks from'), value: someOff ? tr('services|Some') : tr('services|All'),
        step: function () { Prefs.set('servicesOff', []); Data.settingsChanged(); }});
      for (var j = 0; j < sv.length; j++) {
        (function (key, name) {
          rows.push({label: name, toggle: !Prefs.serviceOff(key),
            step: function () { Prefs.setServiceOff(key, !Prefs.serviceOff(key)); Data.refresh(); Data.settingsChanged(); }});
        })(sv[j].key, sv[j].name);
      }
      // Xstream Play opens its own list of partners, each ticked on or off.
      if (Data.xstreamOn()) {
        rows.push({label: 'Xstream Play', value: xsOpen ? tr('Close') : '', opens: true,
          step: function () { xsOpen = !xsOpen; }});
        if (xsOpen) {
          for (var x = 0; x < Data.XS.length; x++) {
            (function (key, name) {
              rows.push({label: '      ' + name, toggle: !Prefs.serviceOff(key),
                step: function () { Prefs.setServiceOff(key, !Prefs.serviceOff(key)); Data.refresh(); Data.settingsChanged(); }});
            })('xs:' + Data.XS[x][0], Data.XS[x][1]);
          }
        }
      }
    }
    if (nuvio()) {
      var open = Prefs.openPicks();
      rows.push({label: tr('Open picks in'), value: open === 'nuvio' ? 'Nuvio' : tr('Streaming apps'),
        step: function (d) { cycle('openPicks', ['apps', 'nuvio'], open, d); }});
    }
    rows.push({label: tr('Live TV button'), value: boxLabel(),
      step: function (d) { cycle('boxInput', ['live', 'hdmi1', 'hdmi2', 'hdmi3', 'hdmi4'], Prefs.boxInput(), d); renderTop(); }});
    rows.push({label: tr('Inputs'), value: '›', inputs: true, step: function (d) { if (d >= 0) openInputsEdit(); }});
    if (TV.canReturnHome) {
      rows.push({label: tr('Home button'), value: Prefs.homeReturns() ? 'Free My TV' : tr('home|TV home screen'),
        step: function () { Prefs.set('homeReturns', !Prefs.homeReturns()); TV.returnHome(Prefs.homeReturns()); }});
    }
    rows.push({label: tr('Apps in bottom bar'), value: String(I18N.digits(Prefs.shelfCount())),
      step: function (d) { Prefs.set('shelfCount', 1 + (Prefs.shelfCount() - 1 + (d || 1) + 8) % 8); pickShelf(); renderShelf(); }});
    rows.push({label: tr('Shelf'), value: '›', shelf: true, step: function (d) { if (d >= 0) openShelfEdit(); }});
    rows.push({label: tr('About this TV'), value: '›', about: true, step: function (d) { if (d >= 0) openAbout(); }});
    if (TV.canOpenSettings) rows.push({label: tr('TV Settings'), value: '›', step: function (d) { if (d >= 0) tvSettings(); }});
    return rows;
  }

  function cycle(name, values, current, d) {
    var i = values.indexOf(current);
    Prefs.set(name, values[(i + (d || 1) + values.length) % values.length]);
  }

  var rowsNow = [];

  function renderSettings() {
    var box = $('settings').firstChild;
    box.innerHTML = '';
    var title = el('div', 'title', box);
    sym('settings', title);
    title.appendChild(document.createTextNode(tr('Home Settings')));
    var list = el('div', 'list', box), holder = el('div', 'rows', list);
    rowsNow = settingRows();
    list.style.height = Math.min(rowsNow.length, 7) * 78 + 'px';
    for (var i = 0; i < rowsNow.length; i++) {
      var r = rowsNow[i], row = el('div', 'row' + (r.dim ? ' dim' : ''), holder, I18N.name(r.label));
      if (r.toggle !== undefined) setClass(el('div', 'toggle', row), 'on', r.toggle);
      else {
        var v = el('span', 'value', row);
        if (r.value === '›') v.textContent = '›';
        else if (r.opens) { v.appendChild(document.createTextNode(I18N.name(r.value))); el('span', 'chev', v, '›'); }
        else { el('span', 'chev', v, '‹'); v.appendChild(document.createTextNode(I18N.name(r.value))); el('span', 'chev', v, '›'); }
      }
      hover(row, Z.SETTINGS, i);
    }
    el('div', 'hint', box, tr('OK or the arrows change the value.'));
    updateFocus();
  }

  function openSettings() {
    st.zone = Z.SETTINGS;
    st.row = 0;
    renderSettings();
    setClass($('settings'), 'open', true);
    updateFocus();
  }

  // MARK: - Language: a list of every catalogue in its own name, as on Android (moving through it doesn't switch the app)

  var langHint = null;

  function languageChoices() {
    return ['auto'].concat(I18N.languages());
  }

  /** The language in use: "auto", or the catalogue the setting resolved to ("pt-BR" in config.properties is "pt"). */
  function pickedLanguage() {
    return Prefs.language() === 'auto' ? 'auto' : I18N.lang;
  }

  function renderLanguages() {
    var box = $('langpick').firstChild, choices = languageChoices(), current = choices.indexOf(pickedLanguage());
    box.innerHTML = '';
    el('div', 'title', box, tr('Language'));
    var list = el('div', 'list', box), holder = el('div', 'rows', list);
    list.style.height = Math.min(choices.length, 7) * 78 + 'px';
    for (var i = 0; i < choices.length; i++) {
      var row = el('div', 'row', holder, choices[i] === 'auto' ? tr('Automatic') : I18N.languageName(choices[i]));
      if (i === current) sym('check', el('span', 'value', row));
      hover(row, Z.LANG, i);
    }
    langHint = el('div', 'hint', box);
    updateFocus();
  }

  function openLanguages() {
    setClass($('settings'), 'open', false);
    st.zone = Z.LANG;
    st.lang = Math.max(0, languageChoices().indexOf(pickedLanguage()));
    renderLanguages();
    setClass($('langpick'), 'open', true);
    updateFocus();
  }

  /** OK: the language under the focus; Back: none. Either way, back to Home Settings, on the Language row. */
  function closeLanguages(pick) {
    setClass($('langpick'), 'open', false);
    langHint = null;
    var code = languageChoices()[st.lang];
    if (pick && code !== pickedLanguage()) {
      Prefs.set('language', code);
      I18N.set(Prefs.language());
      direction();
      renderAll();
      Data.refresh();   // the picks' titles and genres come in the new language
    }
    openSettings();
    for (var i = 0; i < rowsNow.length; i++) if (rowsNow[i].language) st.row = i;
    updateFocus();
  }

  // MARK: - Text fields: typed with the TV's keyboard (the city, the TMDB key)

  /** A row with a text field; on the TV, the focus in it brings up the keyboard. */
  function textField(holder, zone, value, placeholder, label) {
    var field = el('input', '', el('div', 'row field', holder));
    field.type = 'text';
    field.value = value;
    field.placeholder = placeholder;
    field.setAttribute('aria-label', label);
    field.setAttribute('autocomplete', 'off');
    field.setAttribute('spellcheck', 'false');
    hover(field.parentNode, zone, 0);
    return field;
  }

  function fieldOf(sheet) { return $(sheet).querySelector('input'); }

  function typingIn(sheet) { var f = fieldOf(sheet); return !!f && document.activeElement === f; }

  /** Into the field: the TV shows its keyboard. */
  function openField(sheet) {
    var f = fieldOf(sheet);
    if (!f) return;
    f.focus();
    try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {}
  }

  function closeField(sheet) {
    if (typingIn(sheet)) fieldOf(sheet).blur();
  }

  // MARK: - City: typed with the TV's keyboard, found by Open-Meteo, as on Android (the weather is for its coordinates)

  var cityFound = [], cityStatus = '', cityTimer = 0, citySeq = 0;

  /** The field to type in, the Search row, then the places found. */
  function cityRows() { return 2 + cityFound.length; }

  function renderCities() {
    var box = $('citypick').firstChild, old = fieldOf('citypick'), typed = old ? old.value : '', inField = typingIn('citypick');
    box.innerHTML = '';
    el('div', 'title', box, tr('City'));
    var list = el('div', 'list', box), holder = el('div', 'rows', list);
    list.style.height = Math.min(cityRows(), 7) * 78 + 'px';
    textField(holder, Z.CITY, typed, tr("Type the city's name"), tr('City'));
    var search = el('div', 'row', holder, tr('Search'));
    forward(el('span', 'value', search));
    hover(search, Z.CITY, 1);
    for (var i = 0; i < cityFound.length; i++) {
      var row = el('div', 'row', holder, cityFound[i].label);
      hover(row, Z.CITY, 2 + i);
    }
    el('div', 'hint', box, cityStatus || tr('OK picks, Back cancels.'));
    if (inField) openField('citypick');   // a message that went away while typing: the keyboard stays
    updateFocus();
  }

  function openCities() {
    setClass($('settings'), 'open', false);
    st.zone = Z.CITY;
    st.city = 0;
    cityFound = [];
    cityStatus = '';
    $('citypick').firstChild.innerHTML = '';
    renderCities();
    setClass($('citypick'), 'open', true);
    openField('citypick');
  }

  function setCityStatus(text) {
    cityStatus = text;
    clearTimeout(cityTimer);
    // Clears only the hint: a new render would rebuild the field and interrupt the TV's keyboard while someone types.
    if (text && text !== tr('Searching…')) cityTimer = setTimeout(function () {
      cityStatus = '';
      var hint = st.zone === Z.CITY && $('citypick').querySelector('.hint');
      if (hint) hint.textContent = tr('OK picks, Back cancels.');
    }, 4000);
    if (st.zone === Z.CITY) renderCities();
  }

  function searchCity() {
    var f = fieldOf('citypick'), name = f ? f.value : '';
    closeField('citypick');
    if (!name.trim()) { st.city = 0; openField('citypick'); updateFocus(); return; }
    if (cityStatus === tr('Searching…')) return;
    setCityStatus(tr('Searching…'));
    var mine = ++citySeq;   // an answer for a sheet already closed (and opened again) is dropped
    Data.findCity(name, function (err, found) {
      if (mine !== citySeq) return;
      if (st.zone !== Z.CITY) { cityStatus = ''; return; }
      cityFound = found || [];
      if (cityFound.length) st.city = 2;   // on the first place found
      setCityStatus(err ? trf("Couldn't search now: {error}", {error: err.message}) : cityFound.length ? '' : tr('No city with that name.'));
    });
  }

  /** OK on a place: the weather moves there. Back (pick false): nothing changes. Either way, back on the City row. */
  function closeCities(pick) {
    var place = pick && cityFound[st.city - 2];
    closeField('citypick');
    setClass($('citypick'), 'open', false);
    cityFound = [];
    citySeq++;
    clearTimeout(cityTimer);
    cityStatus = '';
    if (place) {
      Prefs.setCity(place.city, place.lat, place.lon);
      Data.cityChanged();
    }
    openSettings();
    for (var i = 0; i < rowsNow.length; i++) if (rowsNow[i].city) st.row = i;
    updateFocus();
  }

  function activateCity() {
    if (st.city === 0) openField('citypick');
    else if (st.city === 1) searchCity();
    else closeCities(true);
  }

  // MARK: - TMDB key: typed on the TV, so builds without one (the releases) get the picks too; TMDB checks it first

  var keyStatus = '', keyWarn = false, keyTimer = 0, keySeq = 0, keyAsking = false;

  function keyRows() { return keyAsking ? 2 : Prefs.tmdbKeyOnTV() ? 3 : 2; }

  function keySteps() {
    return tr("The key brings the picks: what's trending on your streaming apps, with their photos on the screensaver.") + '\n'
      + tr('Free, and it takes two minutes:') + '\n' + I18N.digits(1) + '. ' + tr('Create an account at themoviedb.org.')
      + '\n' + I18N.digits(2) + '. ' + tr('Open Settings → API and request a developer key.');
  }

  function renderKey() {
    var box = $('keypick').firstChild, old = fieldOf('keypick'), typed = old ? old.value : '', inField = typingIn('keypick');
    box.innerHTML = '';
    el('div', 'title', box, keyAsking ? tr('Remove the TMDB key?') : tr('TMDB key'));
    var list = el('div', 'list', box), holder = el('div', 'rows', list);
    list.style.height = keyRows() * 78 + 'px';
    if (keyAsking) {
      hover(el('div', 'row', holder, tr('Cancel')), Z.KEY, 0);
      hover(el('div', 'row', holder, tr('Remove')), Z.KEY, 1);
      updateFocus();
      return;
    }
    var keyField = textField(holder, Z.KEY, typed, tr('API Read Access Token or API Key'), tr('TMDB key'));
    // A v3 key is lowercase hex: the TV's keyboard mustn't capitalize it (the city's field wants capitals).
    keyField.setAttribute('autocapitalize', 'none');
    keyField.setAttribute('autocorrect', 'off');
    var save = el('div', 'row', holder, tr('Save'));
    forward(el('span', 'value', save));
    hover(save, Z.KEY, 1);
    if (Prefs.tmdbKeyOnTV()) hover(el('div', 'row', holder, tr('Remove the key')), Z.KEY, 2);
    if (keyStatus) setClass(el('div', 'hint', box, keyStatus), 'warn', keyWarn);
    el('div', 'hint steps', box, keySteps());
    if (inField) openField('keypick');
    updateFocus();
  }

  function openKey() {
    setClass($('settings'), 'open', false);
    st.zone = Z.KEY;
    st.key = 0;
    keyStatus = '';
    keyAsking = false;
    $('keypick').firstChild.innerHTML = '';
    renderKey();
    setClass($('keypick'), 'open', true);
    openField('keypick');
  }

  function setKeyStatus(text, warn) {
    keyStatus = text;
    keyWarn = !!warn;
    clearTimeout(keyTimer);
    if (text && text !== tr('Checking the key with TMDB…')) keyTimer = setTimeout(function () {
      keyStatus = '';
      var line = st.zone === Z.KEY && $('keypick').querySelector('.hint:not(.steps)');
      if (line) line.parentNode.removeChild(line);
    }, 6000);
    if (st.zone === Z.KEY) renderKey();
  }

  function cleanKey(typed) {
    var key = typed.replace(/\s+/g, '');
    return /^[A-Za-z0-9._-]{16,1024}$/.test(key) ? key : '';
  }

  function saveKey() {
    var f = fieldOf('keypick'), typed = f ? f.value : '', key = cleanKey(typed);
    closeField('keypick');
    if (!typed.replace(/\s+/g, '')) { st.key = 0; openField('keypick'); updateFocus(); return; }
    if (keyStatus === tr('Checking the key with TMDB…')) return;
    if (!key) { setKeyStatus(tr("That doesn't look like a TMDB key."), true); return; }
    setKeyStatus(tr('Checking the key with TMDB…'));
    var mine = ++keySeq;   // an answer for a sheet already closed is dropped
    Data.checkKey(key, function (err) {
      if (mine !== keySeq || st.zone !== Z.KEY) return;
      if (err) { setKeyStatus(err.rejected ? tr('TMDB refused this key.') : trf("Couldn't reach TMDB: {error}", {error: err.message}), true); return; }
      Prefs.set('tmdbKey', key);
      if (fieldOf('keypick')) fieldOf('keypick').value = '';
      Data.keyChanged();
      setKeyStatus(tr('Saved. The picks arrive in a moment.'));
    });
  }

  /** Back to config.properties' key (none in the releases): the picks go. */
  function removeKey() {
    Prefs.set('tmdbKey', undefined);   // left out of the saved settings
    closeKey();
    Data.keyChanged();
  }

  /** Back on the TMDB key row of Home Settings. */
  function closeKey() {
    closeField('keypick');
    setClass($('keypick'), 'open', false);
    keySeq++;
    clearTimeout(keyTimer);
    keyStatus = '';
    keyAsking = false;
    var f = fieldOf('keypick');
    if (f) f.value = '';
    openSettings();
    for (var i = 0; i < rowsNow.length; i++) if (rowsNow[i].tmdb) st.row = i;
    updateFocus();
  }

  function askRemoveKey(on) {
    keyAsking = on;
    keyStatus = '';
    clearTimeout(keyTimer);
    st.key = on ? 0 : 2;
    renderKey();
  }

  function activateKey() {
    if (keyAsking) { if (st.key === 1) removeKey(); else askRemoveKey(false); }
    else if (st.key === 0) openField('keypick');
    else if (st.key === 1) saveKey();
    else askRemoveKey(true);
  }

  // MARK: - About this TV: what to quote when reporting a problem, without LG's or Samsung's slow menus

  function renderAbout(info) {
    var box = $('about').firstChild;
    box.innerHTML = '';
    el('div', 'title', box, tr('About this TV'));
    var list = el('div', 'list', box), holder = el('div', 'rows', list);
    var rows = [
      [tr('Model'), info && info.model], [tr('Firmware'), info && info.firmware], [tr('System'), info && info.system],
      [tr('IP address'), info && info.ip], [tr('Time zone'), TV.zone()], ['Free My TV', info && info.version]
    ];
    for (var i = 0; i < rows.length; i++) {
      var row = el('div', 'row', holder), label = el('span', '', row, rows[i][0]);
      fitValue(row, label, el('span', 'value', row, info ? rows[i][1] || tr('Unavailable') : '…'));
    }
    el('div', 'hint', box, tr('Back closes.'));
  }

  /** A long value (Samsung's firmware) gets smaller instead of running over its label, and ends in "…" if even the smallest size is too wide. */
  function fitValue(row, label, value) {
    var room = row.clientWidth - label.offsetWidth - 2 * 24 - 24;   // the row's padding, and a gap after the label
    for (var size = 30; value.offsetWidth > room && size > 18; size -= 2) value.style.fontSize = size - 2 + 'px';
    if (value.offsetWidth > room) { value.style.maxWidth = room + 'px'; setClass(value, 'cut', true); }
  }

  function openAbout() {
    setClass($('settings'), 'open', false);
    st.zone = Z.ABOUT;
    renderAbout(null);
    setClass($('about'), 'open', true);
    updateFocus();
    TV.about(function (info) { if (st.zone === Z.ABOUT) renderAbout(info); });
  }

  function closeAbout() {
    setClass($('about'), 'open', false);
    openSettings();
    for (var i = 0; i < rowsNow.length; i++) if (rowsNow[i].about) st.row = i;
    updateFocus();
  }

  // MARK: - Shelf and inputs editors: which ones, in what order

  var editKind = 'shelf';   // which editor the sheet shows: 'shelf' (apps) or 'inputs'

  function editList() {
    var ids = shelf.filter(function (a) { return a !== ALL_APPS_TILE; }).map(function (a) { return a.id; });
    return {ids: ids, rows: apps.slice().sort(function (a, b) {
      var ia = ids.indexOf(a.id), ib = ids.indexOf(b.id);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return a.title.toLowerCase() < b.title.toLowerCase() ? -1 : 1;
    })};
  }

  /** The inputs editor's rows: the shown ones in their order, then the hidden ones as the TV lists them. */
  function inputsEditList() {
    var shown = orderedInputs(), hidden = Prefs.inputsHidden(), rows = shown.slice();
    for (var i = 0; i < inputs.length; i++) if (hidden.indexOf(inputs[i].key) >= 0) rows.push(inputs[i]);
    return {keys: shown.map(function (x) { return x.key; }), rows: rows};
  }

  function renderEdit() {
    var forInputs = editKind === 'inputs';
    var box = $('shelfedit').firstChild, e = forInputs ? inputsEditList() : editList();
    box.innerHTML = '';
    var title = el('div', 'title', box);
    sym(forInputs ? 'hdmi' : 'apps', title);
    title.appendChild(document.createTextNode(forInputs ? tr('Inputs') : tr('Shelf')));
    var list = el('div', 'list', box), holder = el('div', 'rows', list);
    list.style.height = Math.min(e.rows.length, 7) * 78 + 'px';
    for (var i = 0; i < e.rows.length; i++) {
      var item = e.rows[i], at = (forInputs ? e.keys : e.ids).indexOf(forInputs ? item.key : item.id);
      var row = el('div', 'row', holder, I18N.name(forInputs ? item.label || tr('Live TV') : item.title));
      var place = el('span', 'value', row, at >= 0 ? '#' + (at + 1) : tr('shelf|Off'));
      if (at >= 0) sym('check', place).style[rtl ? 'marginRight' : 'marginLeft'] = '16px';   // shown: a check, as in the pickers
      hover(row, Z.EDIT, i);
    }
    if (forInputs) el('div', 'hint', box, tr('OK shows or hides an input. ← → change the order.'));
    else el('div', 'hint', box, tr('OK adds or removes an app. ← → change the order.'));
    updateFocus();
  }

  function openEdit(kind) {
    setClass($('settings'), 'open', false);
    st.zone = Z.EDIT;
    st.edit = 0;
    editKind = kind;
    renderEdit();
    setClass($('shelfedit'), 'open', true);
    updateFocus();
  }

  function openShelfEdit() {
    openEdit('shelf');
  }

  function openInputsEdit() {
    openEdit('inputs');
  }

  function editShelf(dx) {
    var e = editList(), app = e.rows[st.edit];
    if (!app) return;
    var ids = e.ids.slice(), at = ids.indexOf(app.id);
    if (dx === 0) {
      if (at >= 0) ids.splice(at, 1);
      else ids.push(app.id);
    } else {
      if (at < 0) return;
      var to = Math.max(0, Math.min(ids.length - 1, at + dx));
      ids.splice(at, 1);
      ids.splice(to, 0, app.id);
    }
    Prefs.set('shelf', ids);
    Prefs.set('shelfCount', Math.max(1, Math.min(8, ids.length)));   // the bar shows what's chosen
    pickShelf();
    renderShelf();
    var again = editList();
    for (var i = 0; i < again.rows.length; i++) if (again.rows[i].id === app.id) st.edit = i;
    renderEdit();
  }

  function editInputs(dx) {
    var e = inputsEditList(), x = e.rows[st.edit];
    if (!x) return;
    // The first change writes today's setup down, the Live TV switch's choice with it. So does every later one, for
    // an input the TV has started listing since: it's at the end, as the drawer shows it, and can then move or go.
    var order = (Prefs.inputsOrder() || []).slice(), hidden = Prefs.inputsHidden().slice();
    for (var k = 0; k < e.keys.length; k++) if (order.indexOf(e.keys[k]) < 0) order.push(e.keys[k]);
    if (dx === 0) {
      var at = order.indexOf(x.key);
      if (at >= 0) { order.splice(at, 1); hidden.push(x.key); }
      else {
        order.push(x.key);
        var h = hidden.indexOf(x.key);
        if (h >= 0) hidden.splice(h, 1);
      }
    } else {
      var at2 = e.keys.indexOf(x.key);
      if (at2 < 0) return;   // hidden inputs don't move
      var to = Math.max(0, Math.min(e.keys.length - 1, at2 + dx));
      if (to === at2) return;
      var at3 = order.indexOf(x.key);
      if (at3 >= 0) order.splice(at3, 1);
      var ni = order.indexOf(e.keys[to]);
      // An input the order doesn't know yet joins at the end, as the drawer shows it.
      if (ni < 0) order.push(x.key);
      else order.splice(dx > 0 ? ni + 1 : ni, 0, x.key);
    }
    Prefs.set('inputsOrder', order);
    Prefs.set('inputsHidden', hidden);
    renderDrawer();
    var again = inputsEditList();
    for (var i = 0; i < again.rows.length; i++) if (again.rows[i].key === x.key) st.edit = i;
    renderEdit();
  }

  // MARK: - Opening things

  /** Nuvio, when the TV has it: picks can open on its page there (Home Settings, Open picks in). LG only for now:
   *  Samsung's launch passes no data, so Nuvio would open on its Home. */
  function nuvio() {
    if (TV.name !== 'webos') return null;
    for (var i = 0; i < apps.length; i++) if (/nuvio/i.test(apps[i].id) || /^nuvio\b/i.test(apps[i].title)) return apps[i];
    return null;
  }

  function pickTarget(p) {
    if (!p) return null;
    var via = Prefs.openPicks() === 'nuvio' ? nuvio() : null;
    var app = via || Data.appFor(p.app);
    if (!app) return null;
    // Nuvio's own link for the title, as on Android (nuvio://tmdb/movie/603); webOS apps get links as contentTarget.
    return {app: app, params: via ? {contentTarget: 'nuvio://tmdb/' + (p.kind === 'tv' ? 'series' : 'movie') + '/' + p.id} : null};
  }

  /**
   * Opens a pick's target: in Nuvio as picked, else its app, on its title where this TV's app takes one and Watchmode
   * knows it (watchmode_key; on Samsung, Prime Video: TV.takesTitle). LG opens the app as before.
   */
  function openTarget(p, target) {
    if (!target) return;
    if (target.params || !p || !TV.takesTitle(p.app)) {
      Data.remember(p);   // the Recently watched tab
      if (p) TV.note({title: p.title, app: p.app, link: 'none (app does not take titles)'});
      launcher(target.app.id, target.app.title, target.params)();
      return;
    }
    var mine = p.kind + ':' + p.id, askedAt = Date.now();
    if (lookingUp === mine) return;   // OK again while Watchmode answers (up to 6 s): one lookup, one launch
    lookingUp = mine;
    Data.remember(p);
    Data.titleLink(p, function (link) {
      TV.note({title: p.title, kind: p.kind, id: p.id, app: p.app, link: link || '', ms: Date.now() - askedAt,
        stale: lookingUp !== mine});   // what each opened title did
      if (lookingUp !== mine) return;   // something else was opened meanwhile: that one stays in front
      launcher(target.app.id, target.app.title, link ? {link: link, service: p.app} : null)();
    });
  }

  var lookingUp = '';   // the pick whose title Watchmode is being asked for, until something is opened

  function launcher(id, name, params) {
    return function () {
      lookingUp = '';
      TV.launch(id, params || null, function (ok) {
        if (!ok) toast(trf("Couldn't open {app}.", {app: I18N.name(name || id)}));
      });
    };
  }

  function tvSettings() {
    TV.settings(function (ok) {
      if (!ok) toast(tr("Couldn't open TV Settings"));
    });
  }

  function inputByKey(key) {
    for (var i = 0; i < inputs.length; i++) if (inputs[i].key === key) return inputs[i];
    return null;
  }

  function liveTV() {
    return inputByKey('live');
  }

  /** The drawer's inputs: the person's order (Home Settings > Inputs), one the order doesn't know yet at the end,
   *  the hidden ones out. An input the TV no longer lists keeps its place in the saved order and is skipped here. */
  function orderedInputs() {
    var order = Prefs.inputsOrder(), hidden = Prefs.inputsHidden(), out = [], placed = {}, i, x;
    if (order) {
      for (i = 0; i < order.length; i++) {
        x = inputByKey(order[i]);
        if (x && !placed[x.key] && hidden.indexOf(x.key) < 0) { out.push(x); placed[x.key] = true; }
      }
    }
    for (i = 0; i < inputs.length; i++) {
      x = inputs[i];
      if (!placed[x.key] && hidden.indexOf(x.key) < 0) { out.push(x); placed[x.key] = true; }
    }
    return out;
  }

  /** Where the HDMI Inputs button lands in the drawer: the first HDMI port shown, wherever Home Settings > Inputs put
   *  it; with none shown, the drawer's first tile. */
  function firstPort() {
    var shown = orderedInputs();
    for (var i = 0; i < shown.length; i++) if (shown[i].key !== 'live') return i;
    return 0;
  }

  /** The input the first top button opens, picked in Home Settings > Live TV button: Live TV or an HDMI port. */
  function boxTV() {
    var want = Prefs.boxInput();
    for (var i = 0; i < inputs.length; i++) if (inputs[i].key === want) return inputs[i];
    return liveTV();
  }

  /** Its name, for the button's tip and the settings row: the TV's own ("HDMI 2", or a name the person gave the input). */
  function boxLabel() {
    var box = boxTV();
    return box && box !== liveTV() && box.label ? box.label : tr('Live TV');
  }

  function activate() {
    switch (st.zone) {
      case Z.TOP:
        if (st.top < NT) {
          var tk = TAB_KIND[st.top];
          if (tk === 'recent') return;   // no languages for what was watched
          if (tk === 'lang') { openLangs('lang'); return; }
          if (tk === 'ott') { openOtt(); return; }
          // A tab showing a language: back to Mixed for this tab only. Showing Mixed: the picker for this tab.
          if (tabLang(tk)) { setOverride(tk, ''); afterLang(); } else openLangs(tk);
          return;
        }
        if (st.top === NT) { var box2 = boxTV(); if (box2) launcher(box2.id, boxLabel())(); }
        else if (st.top === NT + 1) openMood(true);   // OK on Search: the sheet, with the keyboard
        else if (st.top === NT + 2) { st.zone = Z.SHELF; openDrawer(); st.drow = drows.length - 1; st.drawer = firstPort(); updateFocus(); }
        else openSettings();
        return;
      case Z.CARDS:
        openTarget(cards[st.card], pickTarget(cards[st.card]));
        return;
      case Z.SHELF:
        if (shelf[st.shelf] === ALL_APPS_TILE) openApps();
        else if (shelf[st.shelf]) launcher(shelf[st.shelf].id, shelf[st.shelf].title)();
        return;
      case Z.DRAWER:
        var dr2 = drowNow();
        if (dr2.type === 'cards') { var hit2 = dr2.items[st.dcol]; if (hit2) openTarget(hit2, pickTarget(hit2)); return; }
        if (dr2.type === 'tabs') { if (!emptyCards(drows[st.drow + 1])) { st.drow = st.drow + 1; st.dcol = 0; updateFocus(); } return; }
        if (drawerItems[st.drawer]) drawerItems[st.drawer].run();
        return;
      case Z.APPS:
        var gc = gridNow[st.grid];
        if (!gc) return;
        if (gc.kind === 'edit') { reordering = grabbed = false; setClass($('apps'), 'open', false); editFromApps = true; openShelfEdit(); return; }
        if (gc.kind === 'reorder') { setReorder(!reordering); updateFocus(); return; }
        if (reordering) { if (!gc.fixed) { grabbed = !grabbed; updateFocus(); } return; }   // pick up, put down
        launcher(gc.app.id, gc.app.title)();
        return;
      case Z.SFIELD:
        openSearchField();
        return;
      case Z.TLANG:
        pickLang(st.tlang);
        return;
      case Z.MOOD:
        runMood(st.mood);
        return;
      case Z.FOUND:
        openFound();
        return;
      case Z.SETTINGS:
        if (rowsNow[st.row]) { rowsNow[st.row].step(1); if (st.zone === Z.SETTINGS) renderSettings(); }
        return;
      case Z.EDIT:
        if (editKind === 'inputs') editInputs(0);
        else editShelf(0);
        return;
      case Z.LANG:
        closeLanguages(true);
        return;
      case Z.CITY:
        activateCity();
        return;
      case Z.KEY:
        activateKey();
        return;
      case Z.ABOUT:
        closeAbout();
        return;
    }
  }

  function selectTab(i) {
    if (TAB_KIND[i] === 'lang' || TAB_KIND[i] === 'ott') return;   // these two tabs only open a picker
    if (i === st.tab) return;
    st.tab = i;
    tabLimit = {movie: 15, tv: 15};   // a tab opens with its first 15 again
    // A tab opens at its first pick, its row at the start: at once, as on Android, not sliding from the last tab's place.
    st.card = 0;
    var holder = $('cards');
    holder.style.webkitTransition = holder.style.transition = 'none';
    renderCards();
    layoutCards();   // renderCards returns early when this tab's picks are the same
    void holder.offsetWidth;   // the row is laid out where it lands before the slide comes back
    holder.style.webkitTransition = holder.style.transition = '';
  }

  function move(dx, dy) {
    var tiles = $('tiles').children, cardNodes = $('cards').children;
    // Mirrored, the screen's left is the way forward: ← goes to the next one, and in the shelf's and the inputs' editors
    // to a later place (the rows they order run from the right). Settings' values keep their arrows.
    if (rtl && (st.zone === Z.SHELF || st.zone === Z.CARDS || st.zone === Z.TOP || st.zone === Z.DRAWER || st.zone === Z.APPS || st.zone === Z.EDIT)) dx = -dx;
    switch (st.zone) {
      case Z.SHELF:
        if (dx) st.shelf = Math.max(0, Math.min(shelf.length - 1, st.shelf + dx));
        else if (dy > 0) { openDrawer(); return; }
        else if (dy < 0) {
          if (cards.length) { st.zone = Z.CARDS; st.card = nearest(cardNodes, centerX(tiles[st.shelf])); }
          else { st.zone = Z.TOP; st.top = Data.hasKey() ? st.tab : NT; }
        }
        break;
      case Z.CARDS:
        if (dx) {
          st.card = Math.max(0, Math.min(cards.length - 1, st.card + dx));
          var tk2 = TAB_KIND[st.tab];   // past the 12th card, the next 15 (30 at most)
          if (dx > 0 && (tk2 === 'movie' || tk2 === 'tv') && st.card >= 11 && tabLimit[tk2] < 30) { tabLimit[tk2] = 30; renderCards(); }
        }
        else if (dy < 0) { st.zone = Z.TOP; st.top = st.tab; }
        else if (shelf.length) { st.zone = Z.SHELF; st.shelf = st.card === 0 && st.tab === 0 ? landTile() : nearest(tiles, centerX(cardNodes[st.card])); }   // from the first title, down to JioHotstar
        break;
      case Z.TOP:
        // two lines. The buttons (search, Live TV, HDMI, Settings) are the top line, the tabs the next:
        // Left/Right stay on their line, Up from the tabs reaches the buttons, Down from the buttons the tabs.
        if (dx < 0 && st.top === NT + 1 && $('mood').classList.contains('open')) { st.zone = Z.SFIELD; break; }   // Search: Left to the bar
        if (dx) {
          if (st.top < NT) { st.top = Math.max(0, Math.min(NT - 1, st.top + dx)); selectTab(st.top); }
          else st.top = BUTTON_ORDER[Math.max(0, Math.min(3, BUTTON_ORDER.indexOf(st.top) + dx))];
          if (st.top === NT + 1) previewSearch(); else hideSearch();
        } else if (dy < 0 && st.top < NT) {
          st.top = NT + 1;   // Search, shown
          previewSearch();
        } else if (dy < 0 && st.top === NT + 1) {
          hideSearch();   // Up on Search goes back to the home screen, on Recently watched
          st.top = 0;
          selectTab(0);
        } else if (dy > 0 && st.top === NT + 1) {
          // Down on Search goes straight to the genres (Comedy first), or to the results on show;
          // Up from there reaches the search bar
          openMood(false);
          if (found.length) { st.zone = Z.FOUND; st.frow = found[0].chips && found.length > 1 ? 1 : 0; st.fcol = 0; }
          else { st.zone = Z.MOOD; st.mood = 0; }
          updateFocus();
          return;
        } else if (dy > 0) {
          if (st.top >= NT && Data.hasKey()) st.top = st.tab;
          else if (cards.length) { st.zone = Z.CARDS; st.card = Math.min(cards.length - 1, st.card); }
          else st.zone = Z.SHELF;
        }
        break;
      case Z.DRAWER:
        var dr = drowNow();
        if (dx) {
          if (dr.type === 'keys') st.drawer = Math.max(0, Math.min(drawerItems.length - 1, st.drawer + dx));
          else if (dr.type === 'tabs') { tabOf[dr.group] = Math.max(0, Math.min(dr.count - 1, tabOf[dr.group] + dx)); st.dcol = 0; renderDrawerRows(); }
          else st.dcol = Math.max(0, Math.min(Math.max(0, dr.items.length - 1), st.dcol + dx));
        } else if (dy < 0) {
          if (st.drow === 0) { closeDrawer(); return; }
          st.drow--;
          if (emptyCards(drows[st.drow]) && st.drow > 0) st.drow--;
          st.dcol = 0;
        } else if (dy > 0 && st.drow < drows.length - 1) {
          st.drow++;
          if (emptyCards(drows[st.drow]) && st.drow < drows.length - 1) st.drow++;
          st.dcol = 0;
        }
        break;
      case Z.TLANG:
        st.tlang = langMove(st.tlang, dx, dy);
        break;
      case Z.SFIELD:
        // Up or Right from the search bar: the Search button next to it; Down: the genres (Comedy first)
        // or the results
        if (dy < 0 || dx > 0) { leaveSearchUp(); return; }
        if (dy > 0) {
          closeSearchField();
          if (found.length) { st.zone = Z.FOUND; st.frow = 0; st.fcol = 0; }
          else if (!foundKind) { st.zone = Z.MOOD; st.mood = 0; }
        }
        break;
      case Z.MOOD:
        if (dy < 0 && st.mood < 4) { st.zone = Z.SFIELD; break; }
        var m = st.mood + dx + dy * 4;
        if (m >= 0 && m < Data.MOODS.length && (dx === 0 || Math.floor(m / 4) === Math.floor(st.mood / 4))) st.mood = m;
        break;
      case Z.FOUND:
        if (dy < 0 && st.frow === 0) { st.zone = Z.SFIELD; break; }
        if (dy) st.frow = Math.max(0, Math.min(found.length - 1, st.frow + dy));
        if (dx) st.fcol += dx;
        if (found[st.frow]) st.fcol = Math.max(0, Math.min(found[st.frow].items.length - 1, st.fcol));
        break;
      case Z.APPS:
        if (grabbed) { moveGrabbed(dx, dy); break; }
        var g = st.grid + dx + dy * 5;
        if (g >= 0 && g < gridNow.length && (dx === 0 || Math.floor(g / 5) === Math.floor(st.grid / 5))) st.grid = g;
        break;
      case Z.SETTINGS:
        if (dy) st.row = Math.max(0, Math.min(rowsNow.length - 1, st.row + dy));
        else if (dx && rowsNow[st.row]) {
          var r = rowsNow[st.row];
          // A row that opens a list opens toward its chevron, which points left when mirrored.
          if (r.value !== '›') { r.step(rtl && r.opens ? -dx : dx); if (st.zone === Z.SETTINGS) renderSettings(); }
        }
        break;
      case Z.EDIT:
        var editRows = editKind === 'inputs' ? inputsEditList().rows : editList().rows;
        if (dy) st.edit = Math.max(0, Math.min(editRows.length - 1, st.edit + dy));
        else if (dx) { if (editKind === 'inputs') editInputs(dx); else editShelf(dx); }
        break;
      case Z.LANG:
        if (dy) st.lang = Math.max(0, Math.min(languageChoices().length - 1, st.lang + dy));
        break;
      case Z.CITY:
        if (dy) st.city = Math.max(0, Math.min(cityRows() - 1, st.city + dy));
        break;
      case Z.KEY:
        if (dy) st.key = Math.max(0, Math.min(keyRows() - 1, st.key + dy));
        break;
    }
    updateFocus();
  }

  var editFromApps = false, xsOpen = false;

  function back() {
    if (st.zone === Z.EDIT && editFromApps && editKind === 'shelf') {
      editFromApps = false;
      setClass($('shelfedit'), 'open', false);
      openApps();
      st.grid = editCell();
      updateFocus();
      return;
    }
    if (st.zone === Z.APPS && reordering) {   // Back puts the app down, then leaves Reorder
      if (grabbed) grabbed = false; else setReorder(false);
      updateFocus();
      return;
    }
    if (st.zone === Z.EDIT) {
      setClass($('shelfedit'), 'open', false);
      openSettings();
      // Back lands on the row that opened the editor, whatever follows it.
      for (var i = 0; i < rowsNow.length; i++) if (editKind === 'inputs' ? rowsNow[i].inputs : rowsNow[i].shelf) st.row = i;
      updateFocus();
      return;
    }
    if (st.zone === Z.LANG) { closeLanguages(false); return; }
    if (st.zone === Z.CITY) { closeCities(false); return; }
    if (st.zone === Z.KEY) { if (keyAsking) askRemoveKey(false); else closeKey(); return; }
    if (st.zone === Z.ABOUT) { closeAbout(); return; }
    if (st.zone === Z.FOUND) { if (foundKind === 'text') { st.zone = Z.SFIELD; updateFocus(); } else showMoods(); return; }
    if (st.zone === Z.MOOD) { st.zone = Z.SFIELD; updateFocus(); return; }
    if (st.zone === Z.TLANG) { closeLangs(); return; }
    if (st.zone === Z.TOP && $('mood').classList.contains('open')) { hideSearch(); landOnTitle(); updateFocus(); return; }
    if (sheetOpen()) { closeSheets(); landOnTitle(); updateFocus(); return; }
    if (st.zone === Z.DRAWER) { closeDrawer(); return; }
    if (st.zone !== Z.SHELF && shelf.length) { st.zone = Z.SHELF; updateFocus(); return; }
    TV.back();
  }

  /** The pointer focuses what it's over (the Magic Remote, or a mouse when previewing). */
  function hover(node, zone, index) {
    node.onmouseover = function () {
      lastKeyAt = Date.now();   // the pointer counts as use: no background loading while it moves
      if (saverOn || (sheetOpen() !== (zone === Z.APPS || zone === Z.SETTINGS || zone === Z.EDIT || zone === Z.LANG || zone === Z.CITY || zone === Z.KEY || zone === Z.ABOUT || zone === Z.MOOD || zone === Z.FOUND || zone === Z.SFIELD || zone === Z.TLANG))) return;
      if (zone === Z.APPS && grabbed) return;   // Reorder: the pointer doesn't drop the app picked up somewhere else
      if (zone === Z.DRAWER && st.zone !== Z.DRAWER) return;
      if (zone !== Z.DRAWER && st.zone === Z.DRAWER && zone !== Z.SHELF) return;
      if (zone === Z.TOP && index < NT && !Data.hasKey()) return;   // the tabs are hidden without the picks
      if (zone === Z.SHELF && st.zone === Z.DRAWER) closeDrawer();
      st.zone = zone;
      if (zone === Z.TOP) { st.top = index; if (index < NT) selectTab(index); }
      else if (zone === Z.CARDS) st.card = index;
      else if (zone === Z.SHELF) st.shelf = index;
      else if (zone === Z.DRAWER) {
        if (index >= 2000) { st.drow = Math.floor((index - 2000) / 100); st.dcol = index % 100; }
        else if (index >= 1000) {
          var gi = Math.floor((index - 1000) / 100), ti = (index - 1000) % 100, gname = gi ? 'app' : 'mode';
          st.drow = gi;
          if (tabOf[gname] !== ti) { tabOf[gname] = ti; renderDrawerRows(); }
        }
        else { st.drawer = index; for (var kr = 0; kr < drows.length; kr++) if (drows[kr].type === 'keys') st.drow = kr; }
      }
      else if (zone === Z.APPS) st.grid = index;
      else if (zone === Z.SETTINGS) st.row = index;
      else if (zone === Z.EDIT) st.edit = index;
      else if (zone === Z.LANG) st.lang = index;
      else if (zone === Z.CITY) st.city = index;
      else if (zone === Z.KEY) st.key = index;
      else if (zone === Z.MOOD) st.mood = index;
      else if (zone === Z.TLANG) st.tlang = index;
      else if (zone === Z.FOUND) { st.frow = Math.floor(index / 100); st.fcol = index % 100; }
      updateFocus();
    };
    node.onclick = function () { node.onmouseover(); activate(); };
  }

  // MARK: - Toast

  var toastTimer = 0;
  function toast(text) {
    var t = $('toast');
    t.textContent = text;
    setClass(t, 'on', true);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { setClass(t, 'on', false); }, 6000);
  }

  // MARK: - Night, clock, screensaver

  var lastNight = null;

  function checkNight() {
    var night = Data.isNight(Date.now());
    setClass(body, 'night', night);
    if (night === lastNight) return;
    lastNight = night;
    document.documentElement.style.background = night ? '#0B0B0D' : '';
    try { localStorage.setItem('fmtv.night', night ? 'true' : 'false'); } catch (e) {}   // for index.html, next start
  }

  var saverOn = false, idleAt = Date.now(), saverIndex = 0, saverTimer = 0, saverPick = null, SAVER_AFTER = 5 * 60000;

  /** "photos" (the picks' photos, as it always was) or "clock": what the screen shows when nobody touches it. */
  function saverMode() { return Prefs.saver(); }

  /** Dim, as the person picked it: off, low, medium, high, or automatic (medium from 22:00 to 07:00). */
  function dimName() {
    var v = Prefs.dim();
    return v === 'low' ? tr('dim|Low') : v === 'medium' ? tr('dim|Medium') : v === 'high' ? tr('dim|High')
      : v === 'auto' ? tr('Automatic') : tr('Off');
  }

  function dimLevel() {
    var v = Prefs.dim();
    if (v === 'auto') { var h = new Date().getHours(); return h >= 22 || h < 7 ? 2 : 0; }
    return v === 'low' ? 1 : v === 'medium' ? 2 : v === 'high' ? 3 : 0;
  }

  /** The panel's brightness is a private API: this is a black layer over the picture instead. */
  function applyDim() {
    var level = dimLevel();
    $('dim').className = 'layer' + (level ? ' d' + level : '');
  }

  /** The screensaver's photos: picks with an app on the TV. */
  function saverPhotos() {
    return Data.showcase().filter(function (p) { return p.backdrop && Data.usable(p.app); });
  }

  function showSaver() {
    var photos = saverPhotos();
    saverOn = true;
    saverPick = null;
    var s = $('saver');
    s.innerHTML = '';
    var a = el('div', 'photo', s), b = el('div', 'photo', s);
    el('div', 'shade', s);
    var clock = el('div', 'clock', s), card = el('div', 'face', clock);   // centred, a little above the middle
    el('div', 'time', card);
    el('div', 'date', card);
    el('div', 'wx', card);
    var info = el('div', 'info', s), title = el('div', 'title', info), hint = el('div', 'hint', info);
    var front = a;
    function next() {
      if (!saverOn) return;
      var p = photos.length ? photos[saverIndex++ % photos.length] : null;
      var back = front === a ? b : a;
      if (p) {
        back.style.backgroundImage = 'url(' + Data.image(p.backdrop, 'original') + ')';
        back.style.webkitTransform = back.style.transform = 'scale(1.0)';
        title.textContent = I18N.name(p.title);
        saverPick = p;
        // With Watch from the screensaver on, OK opens this title's app (any other key only closes).
        var target = Prefs.saverWatch() ? pickTarget(p) : null;
        hint.textContent = target ? trf('Press OK to watch on {app} · any other button to close', {app: I18N.name(target.app.title)}) : '';
        setTimeout(function () {
          setClass(back, 'on', true);
          setClass(front, 'on', false);
          back.style.webkitTransform = back.style.transform = 'scale(1.08) translateX(-1.5%)';
          front = back;
        }, 60);
      }
      tickSaverClock(clock);
      saverTimer = setTimeout(next, 12000);
    }
    setClass(s, 'on', true);
    next();
  }

  function tickSaverClock(clock) {
    var d = new Date();
    clock.querySelector('.time').textContent = formatDate('format|h:mm', d.getTime());
    clock.querySelector('.date').textContent = formatDate('format|EEEE, MMMM d', d.getTime());
    weatherLine(clock.querySelector('.wx'));
  }

  /** the weather on the screensavers: its symbol, the temperature and the sky, on one line. */
  function weatherLine(box) {
    var w = Prefs.weather() ? Data.weather : null, text = w ? Data.degrees(w.temp) + '  ·  ' + Data.condition(w.code, w.isDay) : '';
    if (box.getAttribute('data-text') === text) return;   // unchanged: no redraw
    box.setAttribute('data-text', text);
    box.innerHTML = '';
    if (!w) return;
    sym(Data.symbol(w.code, w.isDay), box);
    el('span', '', box, text);
  }

  function hideSaver() {
    saverOn = false;
    clearTimeout(saverTimer);
    setClass($('saver'), 'on', false);
  }

  // MARK: - The clock screensaver: a clock, the date and the weather, drifting slowly for OLED panels

  var ambientOn = false, ambientTimer = 0;

  function showAmbient() {
    if (ambientOn) return;
    var a = $('ambient');
    a.innerHTML = '';
    var shift = el('div', 'shift', a);
    el('div', 'clock', shift);
    el('div', 'date', shift);
    el('div', 'wx', shift);
    ambientOn = true;
    setClass(a, 'on', true);
    ambientTimer = setInterval(tickAmbient, 30000);
    tickAmbient();
  }

  function tickAmbient() {
    if (!ambientOn) return;
    var a = $('ambient'), d = new Date();
    a.querySelector('.clock').textContent = formatDate('format|h:mm', d.getTime());
    a.querySelector('.date').textContent = formatDate('format|EEEE, MMMM d', d.getTime());
    // The forecast as it is now (a new one comes every 30 minutes), and only with the weather card on, as on Android.
    weatherLine(a.querySelector('.wx'));
    // A clock that never moves burns into an OLED: the drift of Android's clock without photos (40 × 26 px, 10 minutes).
    var phase = 2 * Math.PI * (d.getTime() / 1000 % 600) / 600, shift = a.querySelector('.shift');
    shift.style.webkitTransform = shift.style.transform =
      'translate(' + Math.round(40 * Math.sin(phase)) + 'px,' + Math.round(26 * Math.sin(2 * phase + 0.7)) + 'px)';
  }

  function hideAmbient() {
    ambientOn = false;
    clearInterval(ambientTimer);
    setClass($('ambient'), 'on', false);
  }

  function poke(ok) {
    idleAt = Date.now();
    if (ambientOn) { hideAmbient(); return true; }
    if (!saverOn) return false;
    var target = ok && Prefs.saverWatch() ? pickTarget(saverPick) : null, watched = saverPick;
    hideSaver();
    openTarget(watched, target);
    return true;
  }

  // MARK: - Keys

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    lastKeyAt = Date.now();
    if (poke(k === TV.keys.ok)) { e.preventDefault(); return; }   // the first press only wakes the screen (or OK watches)
    if (typing(k)) return;
    if (k === TV.keys.left) move(-1, 0);
    else if (k === TV.keys.right) move(1, 0);
    else if (k === TV.keys.up) move(0, -1);
    else if (k === TV.keys.down) move(0, 1);
    else if (k === TV.keys.ok) activate();
    else if (k === TV.keys.back || k === 27 || k === 8) back();
    else return;
    e.preventDefault();
  });
  document.addEventListener('mousemove', function () { poke(); });

  /**
   * In a text field, the keys type (← → move in the text, Delete erases). OK or the keyboard's Done searches (or saves); Back,
   * its Cancel or ↑ ↓ leave the field. Samsung's keyboard sends Done as 65376 and Cancel as 65385. True: handled here.
   */
  function typing(k) {
    if (st.zone === Z.SFIELD && inSearchField()) {
      if (k === TV.keys.ok || k === 65376) { clearTimeout(searchTimer); var q = searchField().value.trim(); if (q) runSearch(q); closeSearchField(); }
      else if (k === TV.keys.back || k === 27 || k === 65385) { closeSearchField(); }
      else if (k === TV.keys.up || k === TV.keys.down) { move(0, k === TV.keys.up ? -1 : 1); }
      return true;   // anything else types into the bar
    }
    var sheet = st.zone === Z.CITY ? 'citypick' : st.zone === Z.KEY ? 'keypick' : '';
    if (!sheet || !typingIn(sheet)) return false;
    if (k === TV.keys.ok || k === 65376) { if (st.zone === Z.CITY) searchCity(); else saveKey(); }
    else if (k === TV.keys.back || k === 27 || k === 65385) { closeField(sheet); updateFocus(); }
    else if (k === TV.keys.up || k === TV.keys.down) { closeField(sheet); move(0, k === TV.keys.up ? -1 : 1); }
    return true;   // anything else types into the field
  }

  // MARK: - Start

  setInterval(function () { TV.keepHomeHelper(); }, 5 * 60000);   // and checks every 5 minutes

  function renderAll() {
    renderTop();
    renderQuotes();
    cards = [];
    renderCards();
    renderShelf();
    renderDrawer();
    renderClock();
    checkNight();
    if (st.zone === Z.SETTINGS) renderSettings();
    updateFocus();
  }

  /** hide_apps in config.properties: left out of the shelf, All Apps and the picks, by id or name (part of it). */
  var HIDE = (CONFIG.hideApps || []).map(function (s) { return s.toLowerCase(); });
  function hidden(app) {
    var id = (app.id || '').toLowerCase(), title = (app.title || '').toLowerCase();
    for (var i = 0; i < HIDE.length; i++) if (id.indexOf(HIDE[i]) >= 0 || title.indexOf(HIDE[i]) >= 0) return true;
    return false;
  }

  function loadApps(done) {
    TV.returnHome(Prefs.homeReturns());
    TV.keepHomeHelper();   // the Home helper comes back after a power cut the first time this opens
    TV.apps(function (list) {
      apps = list.filter(function (a) { return !hidden(a); });
      Data.setApps(apps);
      pickShelf();
      TV.inputs(function (list2) {
        inputs = list2;
        if (done) done();
      });
    });
  }

  /** home_app in config.properties (a service key such as hotstar or netflix): the bottom-bar tile Down from the first
   *  title goes to, and the landing when nothing has been watched yet. Unset or not installed: the first tile. */
  var landed = false;
  var LAND_APP = CONFIG.homeApp || '';
  function hotstarAt() {
    var app = LAND_APP ? Data.appFor(LAND_APP) : null;
    for (var i = 0; app && i < shelf.length; i++) if (shelf[i].id === app.id) return i;
    return -1;
  }
  function landTile() { return Math.max(0, hotstarAt()); }

  /** Back to the home screen (the app was opened again): the shelf, everything closed, the first tab at its first pick. */
  function reset() {
    hideSaver();
    hideAmbient();
    closeSheets();
    landOnTitle();   // opening the app lands on the first Recently watched title (JioHotstar when none)
    updateFocus();
    restInDrawer();   // drawer_first: out again at once, not only after the TV lists its apps
  }

  var changeTimer = 0;
  Data.onRows(function () { renderDrawerRows(); focusDrawerRows(); prewarm(); });   // a row fetched ahead: only the drawer
  Data.onChange(function () {   // several changes in a burst (a list, then its details) draw once
    picksDirty = true;
    if (changeTimer) return;
    changeTimer = setTimeout(function () {
      changeTimer = 0;
      renderQuotes();
      renderCards();
      prewarm();   // the other tabs' lists and pictures ready as soon as the data comes
      renderDrawerRows();
      focusDrawerRows();
      renderPanels();
      checkNight();
    }, 40);
  });

  /** drawer_first: the home screen rests with the drawer open (shelf in the middle, inputs and weather below). */
  function restInDrawer() {
    if (!CONFIG.drawerFirst || !drawerItems.length || st.zone !== Z.SHELF) return;
    st.zone = Z.DRAWER;
    st.drawer = 0;
    updateFocus();
  }

  /**
   * Samsung, behind another app: a build with samsung_home_button keeps the page running there (the others are paused
   * by the TV), and nothing is fetched or drawn for a screen nobody sees; coming back catches up (visibilitychange).
   */
  function resting() { return TV.name === 'tizen' && document.hidden; }

  /**
   * Movies, Shows and Explore get ready before they're opened: their lists are asked for (a language list
   * starts its fetch) and the first 5 pictures are loaded, so a tab shows at once instead of filling in.
   */
  var warmed = {}, lastKeyAt = 0, warmTimer = 0, picksDirty = true;

  /** Starts loading a picture once; true when this call started it. */
  function warm(u) {
    if (!u || warmed[u]) return false;
    warmed[u] = true;
    new Image().src = u;
    return true;
  }

  function prewarm() {
    if (picksDirty) {   // the tabs' first pictures, once per data change
      picksDirty = false;
      ['movie', 'tv', null].forEach(function (kind) {
        var code = tabLang(kind), list = code ? Data.langPicks(kind, code, 15) : Data.picks(kind, 15);
        for (var i = 0; i < Math.min(5, list.length); i++) {
          warm(list[i].poster ? Data.image(list[i].poster, 'w342') : '');
          warm(Data.image(list[i].backdrop, i === 0 ? 'w1280' : 'w780'));
        }
      });
    }
    // then every app's Now Streaming and Popular rows, one at a time, with the pictures of the cards that
    // show first. Only while the remote rests (4 s since the last key or pointer move), and one row's pictures per
    // pass: fetching and decoding pictures during a move makes the row stutter on this TV.
    clearTimeout(warmTimer);
    var rest = 4000 - (Date.now() - lastKeyAt);
    if (rest > 0) { warmTimer = setTimeout(prewarm, rest + 50); return; }
    var code = overallLang(), rows = Data.readyRows(code);
    Data.warmRows(code);
    for (var r = 0; r < rows.length; r++) {
      var fresh = 0;
      rows[r].slice(0, 6).forEach(function (p) { if (warm(p.backdrop ? Data.image(p.backdrop, 'w780') : '')) fresh++; });
      if (fresh) { warmTimer = setTimeout(prewarm, 1500); return; }   // the next row's pictures in a moment
    }
  }

  /** the TV was switched on (or the app started): Recently watched, focus on its first title. */
  function powerOnHome() {
    hideSaver();
    hideAmbient();
    closeSheets();
    st.card = 0;
    if (st.tab !== 0) selectTab(0); else renderCards();
    landOnTitle();   // a fresh start, app or TV, lands on the first Recently watched title
    updateFocus();
  }

  function launchParams() {
    try { return JSON.parse((window.PalmSystem && window.PalmSystem.launchParams) || '{}') || {}; } catch (e) { return {}; }
  }

  function reopened(event) {
    // LG: with handlesRelaunch the app has to come to the front itself, or opening it again while it runs shows nothing.
    if (window.PalmSystem && window.PalmSystem.activate) window.PalmSystem.activate();
    // coming back keeps the place (tab, card, row); only a TV switched on starts at Recently watched.
    // The Home helper says which by launching with {tvhomePowerOn: true} after the TV slept.
    var detail = event && event.detail;
    var powerOn = !!(detail && typeof detail === 'object' ? detail.tvhomePowerOn : launchParams().tvhomePowerOn);
    hideSaver();
    hideAmbient();
    if (powerOn) powerOnHome();
    loadApps(function () { renderShelf(); renderDrawer(); if (powerOn) powerOnHome(); else updateFocus(); Data.refresh(); prewarm(); });
  }

  window.addEventListener('resize', fit);
  document.addEventListener('webOSRelaunch', reopened);   // LG: opened again while running
  window.addEventListener('appcontrol', reopened);        // Samsung: the same
  document.addEventListener('visibilitychange', function () {
    // Going behind another app or coming back, the screensaver goes: coming back (Back from Netflix, say, which is no
    // relaunch) shows the home screen, never a screensaver that started while the app was out of sight.
    hideSaver();
    hideAmbient();
    if (document.hidden) return;
    idleAt = Date.now();
    TV.noteChannel();   // back from the viewer: the antenna channel it played, for Live TV
    if (TV.name === 'tizen') { renderClock(); checkNight(); applyDim(); }   // what resting() left as it was
    loadApps(function () { renderShelf(); renderDrawer(); updateFocus(); Data.refresh(); });
  });

  I18N.set(Prefs.language());
  direction();
  I18N.setClock(Prefs.clockFormat());
  checkNight();   // now, from the last forecast: not after the TV lists its apps, with the day look until then
  // LG's screensaver waits only when ours will show: not under a sheet (ours waits there), and not without photos.
  TV.holdScreenSaver(function () { return !sheetOpen() && (saverMode() === 'clock' || saverPhotos().length > 0); });
  fit();
  renderTop();
  applyDim();
  tickClock();
  loadApps(function () {
    renderAll();
    powerOnHome();   // a fresh start is a TV that was just switched on
    prewarm();
    restInDrawer();
    Data.refresh();
  });
  setInterval(function () {
    if (resting()) return;
    checkNight();
    Data.refresh();
    applyDim();   // automatic: medium from 22:00, off again at 07:00
    // Only on screen: behind another app nobody presses our keys, so idleAt grows old and the screensaver would start
    // there, turning photos every 12 s for nothing while Netflix or YouTube plays.
    if (!document.hidden && !saverOn && !ambientOn && !sheetOpen() && Date.now() - idleAt > SAVER_AFTER) {
      if (saverMode() === 'clock') showAmbient(); else showSaver();
    }
    if (saverOn) tickSaverClock($('saver').querySelector('.clock'));
    if (ambientOn) tickAmbient();
  }, 30000);

  // For the browser preview and tests.
  window.FreeMyTV = {state: st, move: move, activate: activate, back: back, showSaver: showSaver, hideSaver: hideSaver, toast: toast,
    showAmbient: showAmbient, hideAmbient: hideAmbient, applyDim: applyDim};
})();
