/*
 * What the home screen shows, kept in localStorage so it opens with numbers:
 *  - the picks: what's trending this week and recent releases, only from the streaming apps on this TV (TMDB, with
 *    the person's own free key from config.properties), 3 per hour (up to 6 in Home Settings);
 *  - weather, sunrise and sunset (Open-Meteo, every 30 min) and optional crypto prices (Binance, every 5 min).
 * Settings changed on the TV (Prefs) win over config.properties, as on Android. Built without a city (--generic), the
 * TV's time zone gives the city, and its country the currency and the region (zones.js).
 */
var CONFIG = window.CONFIG || {};

/**
 * Weekday and month names for formatDate on TVs without Intl (strings.js), here where translate.py finds them.
 * "months" is the form next to a day ("28 октября"), as the catalogues' patterns use it.
 */
I18N.dateNames = function (kind) {
  if (kind === 'months') {
    return [tr('monthday|January'), tr('monthday|February'), tr('monthday|March'), tr('monthday|April'),
      tr('monthday|May'), tr('monthday|June'), tr('monthday|July'), tr('monthday|August'), tr('monthday|September'),
      tr('monthday|October'), tr('monthday|November'), tr('monthday|December')];
  }
  if (kind === 'shortMonths') {
    return [tr('month|Jan'), tr('month|Feb'), tr('month|Mar'), tr('month|Apr'), tr('month|May'), tr('month|Jun'),
      tr('month|Jul'), tr('month|Aug'), tr('month|Sep'), tr('month|Oct'), tr('month|Nov'), tr('month|Dec')];
  }
  if (kind === 'weekdays') {
    return [tr('weekday|Sunday'), tr('weekday|Monday'), tr('weekday|Tuesday'), tr('weekday|Wednesday'),
      tr('weekday|Thursday'), tr('weekday|Friday'), tr('weekday|Saturday')];
  }
  return [tr('weekday|Sun'), tr('weekday|Mon'), tr('weekday|Tue'), tr('weekday|Wed'), tr('weekday|Thu'),
    tr('weekday|Fri'), tr('weekday|Sat')];
};

var Place = (function () {
  'use strict';
  var EURO = /^(AT|BE|BG|CY|DE|EE|ES|FI|FR|GR|HR|IE|IT|LT|LU|LV|MT|NL|PT|SI|SK)$/;

  /** A time zone's main city: {country, lat, lon, name}, or null. */
  function zone(name) {
    var all = window.ZONES || {}, v = all[name], hops = 0;
    while (v && v.charAt(0) === '=' && hops++ < 3) { name = v.slice(1); v = all[name]; }
    if (!v) return null;
    var p = v.split(',');
    return {country: p[0], lat: p[1], lon: p[2], name: p[3] || name.slice(name.lastIndexOf('/') + 1).replace(/_/g, ' ')};
  }

  var tz = zone(TV.zone()), set = CONFIG.latitude !== '' && CONFIG.latitude !== undefined;
  var country = (CONFIG.tmdbRegion || (tz ? tz.country : '') || 'US').toUpperCase();
  return {
    lat: set ? CONFIG.latitude : tz ? tz.lat : '40.7128',
    lon: set ? CONFIG.longitude : tz ? tz.lon : '-74.0060',
    city: CONFIG.city || (!set && tz ? tz.name : ''),
    country: country,
    currency: (CONFIG.currency || (country === 'BR' ? 'BRL' : EURO.test(country) ? 'EUR' : 'USD')).toUpperCase(),
    /** Fahrenheit for TVs in the US (by their time zone, or their language when it doesn't tell). */
    fahrenheit: tz ? tz.country === 'US' : /-US$/i.test(navigator.language || '')
  };
})();

var Prefs = (function () {
  'use strict';
  var KEY = 'fmtv.prefs';
  var v = {};
  try { v = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function pick(name, fallback) { return v[name] === undefined ? fallback : v[name]; }
  return {
    version: 0,
    language: function () { return pick('language', CONFIG.language || 'auto'); },
    temperature: function () { return pick('temperature', CONFIG.temperature || 'auto'); },
    theme: function () { return pick('theme', CONFIG.theme || 'auto'); },
    weather: function () { return pick('weather', true); },
    /** OK on the screensaver opens the title it shows, in its app; any other key only closes it (off by default). */
    saverWatch: function () { return pick('saverWatch', false) === true; },
    /** What the screensaver shows: 'photos' (the picks' photos, as it always has) or 'clock' (a clock and the weather). */
    saver: function () { return pick('saver', 'photos') === 'clock' ? 'clock' : 'photos'; },
    /** Dimming over the picture, for a dark room: 'off', 'low', 'medium', 'high' or 'auto' (medium at night). */
    dim: function () { return pick('dim', 'off'); },
    /** The weather card's forecast: 'hours' (the next 6 hours) or 'days' (the next 5 days). */
    forecast: function () { return pick('forecast', 'hours') === 'days' ? 'days' : 'hours'; },
    quotes: function () { return pick('quotes', CONFIG.showCrypto !== false); },
    coin: function (i) { var c = pick('coins', null); return c ? c[i] !== false : true; },
    /** Picks per tab: 3 (as it was) up to 6. */
    cards: function () { var n = pick('cards10', 10); return n < 3 ? 3 : n > 10 ? 10 : n; },   // up to 10, 10 by default
    /** Cartoons and anime out of the picks (Home Settings), or config.properties' hide_animation. */
    hideAnimation: function () { return pick('hideAnimation', CONFIG.hideAnimation === true) === true; },
    shelf: function () { return pick('shelf', null); },
    /** apps in the bottom bar, 1 to 8 (All Apps comes after them). */
    shelfCount: function () { var n = pick('shelfCount', 4); return n < 1 ? 1 : n > 8 ? 8 : n; },
    /** The shelf_apps of the build that last set the shelf, so a new one wins once over the TV's choice. */
    shelfConfig: function () { return pick('shelfConfig', ''); },
    /** every app's place in All Apps, as ids (reordered on the TV); and the apps_order it started from. */
    appsOrder: function () { return pick('appsOrder2', null); },
    appsOrderConfig: function () { return pick('appsOrderConfig', ''); },
    /** The weather's city, picked on the TV (Home Settings → City), or config.properties' (or the time zone's). */
    city: function () { return pick('city', Place.city); },
    latitude: function () { return pick('latitude', Place.lat); },
    longitude: function () { return pick('longitude', Place.lon); },
    /** The TMDB key typed on the TV (Home Settings → TMDB key), or config.properties' ('' for none). */
    tmdbKey: function () { return String(pick('tmdbKey', CONFIG.tmdbKey || '')).trim(); },
    /** True when the key in use was typed on the TV (Remove takes it back to config.properties'). */
    tmdbKeyOnTV: function () { return v.tmdbKey !== undefined; },
    setCity: function (name, lat, lon) { v.city = name; v.latitude = lat; v.longitude = lon; save(); this.version++; },
    /** Streaming services (keys like "netflix") whose titles are left out of the picks: hide_services until switched on the TV. */
    serviceOff: function (key) { return pick('servicesOff', CONFIG.hideServices || []).indexOf(key) >= 0; },
    setServiceOff: function (key, off) { var m = {}; m[key] = off; this.setServicesOff(m); },
    /** {key: off, ...} in one write (the OTT sheet switches up to 11 at once). */
    setServicesOff: function (map) {
      var list = pick('servicesOff', CONFIG.hideServices || []).filter(function (k) { return !map.hasOwnProperty(k); });
      for (var k in map) if (map.hasOwnProperty(k) && map[k]) list.push(k);
      this.set('servicesOff', list);
    },
    openPicks: function () { return pick('openPicks', CONFIG.openPicksIn === 'nuvio' ? 'nuvio' : 'apps'); },
    /** The input the first top button opens, picked on the TV (Home Settings > Live TV button): 'live' (Live TV)
     * or 'hdmi1'..'hdmi4'. */
    boxInput: function () {
      var k = String(pick('boxInput', 'live')).toLowerCase();
      return /^hdmi[1-4]$/.test(k) ? k : 'live';
    },
    /** The Live TV tile in the drawer's inputs, on until turned off on a TV with no antenna; the first top button
     * still opens it. Home Settings > Inputs carries the choice over: this says it only until that's used. */
    liveInput: function () { return pick('liveInput', true) !== false; },
    /** The drawer's inputs in the person's order (Home Settings > Inputs): the shown ones' keys, an input the TV
     * no longer lists keeping its place. Null until the editor is used: the TV's own order then. */
    inputsOrder: function () { var a = pick('inputsOrder', null); return a instanceof Array ? a : null; },
    /** The inputs hidden in Home Settings > Inputs; until that's used, the Live TV switch above is this list. */
    inputsHidden: function () {
      var a = pick('inputsHidden', null);
      return a instanceof Array ? a : (this.liveInput() ? [] : ['live']);
    },
    /** Samsung: Home pressed in an app opened from here brings Free My TV back (a build with samsung_home_button, until
     * turned off on the TV; otherwise Smart Hub's Home). */
    homeReturns: function () { return pick('homeReturns', CONFIG.homeButton === true) === true; },
    /** Home Settings > Clock: '24' or '12', or 'auto' for the language's own; config.properties' clock_format until
     * it's picked on the TV. */
    clockFormat: function () {
      var c = String(pick('clockFormat', CONFIG.clockFormat));
      return c === '24' || c === '12' ? c : 'auto';
    },
    set: function (name, value) { v[name] = value; save(); this.version++; },
    get: function (name) { return pick(name, ''); },
    setCoin: function (i, on) {
      var c = (pick('coins', null) || [true, true, true, true]).slice();
      c[i] = on;
      this.set('coins', c);
    }
  };
})();

var Data = (function () {
  'use strict';

  function store(key, value) { try { localStorage.setItem('fmtv.' + key, JSON.stringify(value)); } catch (e) {} }
  function stored(key) { try { return JSON.parse(localStorage.getItem('fmtv.' + key)); } catch (e) { return null; } }

  /** GET a JSON document; done(error, json). */
  function get(url, headers, done) {
    var x = new XMLHttpRequest();
    var over = false;
    x.open('GET', url, true);
    x.timeout = 10000;
    for (var h in headers) if (headers.hasOwnProperty(h)) x.setRequestHeader(h, headers[h]);
    x.onreadystatechange = function () {
      if (x.readyState !== 4 || over) return;
      over = true;
      if (x.status !== 200) { done(new Error(x.status === 401 ? 'TMDB rejected the key' : 'HTTP ' + x.status)); return; }
      var json;
      try { json = JSON.parse(x.responseText); } catch (e) { done(e); return; }
      done(null, json);
    };
    x.ontimeout = x.onerror = function () { if (!over) { over = true; done(new Error('no connection')); } };
    x.send();
  }

  /**
   * Open-Meteo, over plain http where https fails: its certificate chains to Let's Encrypt's ISRG root, which 2015 and
   * 2016 TVs (Tizen 2.3 and 2.4) don't trust. Only the city's coordinates and the forecast go in the clear. Each call
   * tries https first, so a newer TV whose request once timed out doesn't stay on http.
   */
  function getMeteo(path, done) {
    get('https://' + path, {}, function (err, body) {
      // A certificate the TV doesn't trust ends as a network error: status 0, or onerror.
      if (err && /^(no connection|HTTP 0)$/.test(err.message)) {
        get('http://' + path, {}, done);
        return;
      }
      done(err, body);
    });
  }

  var listeners = [];
  function changed() { for (var i = 0; i < listeners.length; i++) listeners[i](); }

  // MARK: - Weather

  function place() { return Prefs.latitude() + ',' + Prefs.longitude(); }
  // Both forecasts in one answer, the next 48 hours and today plus 5 days: Home Settings → Forecast switches without
  // asking again, and offline too. 14 steps of 15 minutes tell the card whether rain comes in the next two hours, even
  // from a forecast 30 minutes old (where the time zone is off by half an hour, they start up to 45 minutes back).
  var QUERY = '&current=temperature_2m,weather_code,is_day'
      + '&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,weather_code,uv_index_max'
      + '&minutely_15=precipitation,precipitation_probability&forecast_minutely_15=14'
      + '&hourly=temperature_2m,weather_code,is_day&timezone=auto&forecast_days=6&forecast_hours=48';
  var weather = null, weatherAt = 0, fetchingWeather = false;
  (function () {
    var w = stored('weather');
    // Fetched with another query (an older version): shown, and fetched again now.
    if (w && w.place === place()) { weather = parseWeather(w.body); weatherAt = w.query === QUERY ? w.at : 0; }
  })();

  /** "2026-10-20T18:31" at the location (Open-Meteo's local time) → epoch ms. */
  function localTime(iso, offsetSeconds) {
    var m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(iso || '');
    if (!m) return 0;
    return Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - offsetSeconds * 1000;
  }

  function parseWeather(o) {
    if (!o || !o.current) return null;
    var off = o.utc_offset_seconds || 0, dl = o.daily, now = Date.now();
    var w = {
      temp: o.current.temperature_2m, code: o.current.weather_code, isDay: o.current.is_day !== 0,
      max: dl.temperature_2m_max[0], min: dl.temperature_2m_min[0],
      uv: dl.uv_index_max ? dl.uv_index_max[0] : null,
      sunrise: localTime(dl.sunrise[0], off), sunset: localTime(dl.sunset[0], off), hours: [], days: []
    };
    // The 15-minute steps, [start, rain]: a step counts as rain from a 50% chance or 0.2 mm of it. rainIn reads them at
    // the moment the card is drawn, not when the forecast came.
    var mr = o.minutely_15;
    if (mr && mr.time) {
      w.steps = [];
      for (var k = 0; k < mr.time.length; k++) {
        var pr = mr.precipitation_probability ? mr.precipitation_probability[k] || 0 : 0;
        var mm = mr.precipitation ? mr.precipitation[k] || 0 : 0;
        w.steps.push([localTime(mr.time[k], off), pr >= 50 || mm >= 0.2]);
      }
    }
    var hr = o.hourly;
    for (var i = 0; hr && i < hr.time.length && w.hours.length < 6; i++) {
      var at = localTime(hr.time[i], off);
      if (at <= now) continue;
      w.hours.push({at: at, temp: hr.temperature_2m[i], code: hr.weather_code[i], day: !hr.is_day || hr.is_day[i] !== 0});
    }
    // The next 5 days, from tomorrow (none in a forecast cached before the days). Only days that haven't started at
    // the city: today, and past days in a forecast cached offline, are left out.
    for (var j = 0; dl.weather_code && j < dl.time.length && w.days.length < 5; j++) {
      if (localTime(dl.time[j] + 'T12:00', off) - 12 * 3600000 <= now) continue;
      var p = dl.time[j].split('-');   // named by its noon on the TV's clock, right even with the city far away
      w.days.push({at: new Date(+p[0], p[1] - 1, +p[2], 12).getTime(), max: dl.temperature_2m_max[j],
        min: dl.temperature_2m_min[j], code: dl.weather_code[j]});
    }
    return w;
  }

  /**
   * Rain in the next two hours at `now`: the minutes until it starts, 0 while the step we're in has it, -1 if no step up
   * to two hours from now has any, null when the steps don't reach that far (an older forecast, offline).
   */
  function rainIn(now) {
    var s = weather && weather.steps, STEP = 15 * 60000, end = now + 2 * 3600000;
    if (!s || !s.length) return null;
    for (var i = 0; i < s.length && s[i][0] < end; i++) {
      if (s[i][0] + STEP <= now) continue;   // already over
      if (s[i][1]) return Math.max(0, Math.round((s[i][0] - now) / 60000));
    }
    return s[s.length - 1][0] + STEP >= end ? -1 : null;
  }

  function refreshWeather() {
    var now = Date.now();
    if (fetchingWeather || (now - weatherAt < 30 * 60000 && now >= weatherAt)) return;
    fetchingWeather = true;
    var at = place();
    getMeteo('api.open-meteo.com/v1/forecast?latitude=' + Prefs.latitude() + '&longitude=' + Prefs.longitude() + QUERY, function (err, body) {
      fetchingWeather = false;
      if (at !== place()) { refreshWeather(); return; }   // another city was picked meanwhile
      if (err) return;
      weather = parseWeather(body);
      weatherAt = Date.now();
      store('weather', {place: at, body: body, at: weatherAt, query: QUERY});
      changed();
    });
  }

  // MARK: - Air quality

  /**
   * Open-Meteo's air-quality endpoint, apart from the forecast: its numbers change slowly, so it has its own half-hour
   * cache and its own key, and a TV that can't reach it still shows the weather.
   */
  var AIR_QUERY = 'current=us_aqi,pm2_5&timezone=auto';
  var air = null, airAt = 0, airTried = 0, fetchingAir = false;
  (function () {
    var a = stored('air');
    if (a && a.place === place() && a.query === AIR_QUERY) { air = a.body; airAt = a.at; }
  })();

  function refreshAir() {
    var now = Date.now();
    // Only for the weather card; a host that didn't answer is asked again 5 minutes later, not at every 30-second tick.
    if (!Prefs.weather() || fetchingAir || (now - airAt < 30 * 60000 && now >= airAt) || (now - airTried < 5 * 60000 && now >= airTried)) return;
    airTried = now;
    fetchingAir = true;
    var at = place();
    getMeteo('air-quality-api.open-meteo.com/v1/air-quality?latitude=' + Prefs.latitude() + '&longitude='
        + Prefs.longitude() + '&' + AIR_QUERY, function (err, body) {
      fetchingAir = false;
      if (at !== place()) { refreshAir(); return; }   // another city was picked meanwhile
      if (err || !body || !body.current) return;
      air = {aqi: body.current.us_aqi, pm25: body.current.pm2_5, at: Date.now()};
      airAt = air.at;
      store('air', {place: at, body: air, at: airAt, query: AIR_QUERY});
      changed();
    });
  }

  /** Places with this name (Open-Meteo, in the app's language): done(error, [{label, city, lat, lon}]). */
  function findCity(name, done) {
    var lang = I18N.lang.replace(/-.*/, '');   // Open-Meteo takes the language without the country
    getMeteo('geocoding-api.open-meteo.com/v1/search?count=10&format=json&language=' + lang + '&name='
        + encodeURIComponent(name.trim()), function (err, body) {
      if (err) { done(err); return; }
      var results = (body && body.results) || [], out = [], seen = {};
      for (var i = 0; i < results.length; i++) {
        var r = results[i], city = r.name || '';
        if (!city || typeof r.latitude !== 'number' || typeof r.longitude !== 'number') continue;
        var label = city, parts = [r.admin1, r.country];
        for (var j = 0; j < parts.length; j++) if (parts[j] && parts[j] !== city) label += ', ' + parts[j];
        if (seen['#' + label]) continue;   // places with the same name, state and country read the same
        seen['#' + label] = true;
        out.push({label: label, city: city, lat: r.latitude.toFixed(4), lon: r.longitude.toFixed(4)});
      }
      done(null, out);
    });
  }

  // MARK: - Prices

  var COINS = ['BTC', 'ETH', 'SOL', 'USDT'];
  var CURRENCY = Place.currency;
  /** A currency Binance lists no pairs in (COP, MXN...): the coins come in USDT and convert with USDT<currency>. */
  var FX = 'USDT' + CURRENCY, inFx = false;
  var QUOTE = CURRENCY === 'USD' ? 'USDT' : CURRENCY;
  /** Binance refuses the whole request when it has no pairs in the currency (INR...): the prices go in dollars then. */
  function inDollars() {
    store('dollarsFor', CURRENCY);
    CURRENCY = 'USD';
    QUOTE = 'USDT';
    inFx = false;   // dollars, not USDT converted: no USDT<currency> in the request any more
  }
  /** No direct pairs: USDT first, dollars only when Binance lists no USDT<currency> pair either. */
  function fromUsdt() {
    inFx = true;
    QUOTE = 'USDT';
  }
  /** A pair with no trade for a day: Binance halted it and keeps answering with the frozen last price (AUD since 2026-10-06). */
  function halted(list) {
    for (var i = 0; list && i < list.length; i++) if (list[i].closeTime > 0 && Date.now() - list[i].closeTime > 864e5) return true;
    return false;
  }
  if (stored('dollarsFor') === CURRENCY && CURRENCY !== 'USD') {
    CURRENCY = 'USD';
    QUOTE = 'USDT';
  } else if (stored('fxFor') === CURRENCY && CURRENCY !== 'USD') {
    fromUsdt();
  }
  var prices = [NaN, NaN, NaN, NaN], changes = [NaN, NaN, NaN, NaN], pricesAt = 0, fetchingPrices = false;

  /** The dollar card shows the USDT rate when there is one to show (reais, or a currency converted from USDT). */
  function dollarRow() {
    return CURRENCY !== 'USD' && (CURRENCY === 'BRL' || inFx);
  }

  /** Indexes in COINS of the coins that are on (and the dollar where there's a rate for it). */
  function activeCoins() {
    var out = [];
    if (!Prefs.quotes()) return out;
    for (var i = 0; i < COINS.length; i++) if (Prefs.coin(i) && (i < 3 || dollarRow())) out.push(i);
    return out;
  }

  function parsePrices(list) {
    var found = 0, fx = NaN, fxOpen = NaN, got = [false, false, false, false];
    for (var i = 0; list && i < list.length; i++) {
      if (inFx && list[i].symbol === FX) {
        fx = parseFloat(list[i].lastPrice);
        fxOpen = parseFloat(list[i].openPrice);
        continue;
      }
      for (var k = 0; k < COINS.length; k++) {
        if (list[i].symbol !== COINS[k] + QUOTE) continue;
        found++;
        var last = parseFloat(list[i].lastPrice), open = parseFloat(list[i].openPrice);
        prices[k] = last;
        changes[k] = open > 0 ? (last - open) / open * 100 : NaN;
        got[k] = true;
      }
    }
    if (inFx) {
      if (!(fx > 0)) return 0;   // no rate in the answer: as for any answer without prices
      for (var c = 0; c < 3; c++) if (got[c]) prices[c] *= fx;
      prices[3] = fx;
      changes[3] = fxOpen > 0 ? (fx - fxOpen) / fxOpen * 100 : NaN;
      return found + 1;
    }
    return found;
  }

  (function () {
    var p = stored('prices');
    if (p && p.quote === (inFx ? FX : QUOTE) && parsePrices(p.body)) pricesAt = p.at;
  })();

  function refreshPrices() {
    var coins = activeCoins(), now = Date.now(), symbols = [];
    if (!coins.length || fetchingPrices || (now - pricesAt < 5 * 60000 && now >= pricesAt)) return;
    fetchingPrices = true;
    for (var i = 0; i < coins.length; i++) if (!(inFx && coins[i] === 3)) symbols.push('%22' + COINS[coins[i]] + QUOTE + '%22');
    if (inFx) symbols.push('%22' + FX + '%22');
    var path = '/api/v3/ticker/24hr?type=MINI&symbols=%5B' + symbols.join(',') + '%5D';
    // Binance.com refuses the US (HTTP 451); Binance.US answers the same call in dollars. data-api.binance.vision is
    // Binance's own address for public market data, with Binance.com's pairs on another domain and certificate chain:
    // it answers where a network blocks or intercepts api.binance.com (#375). A refusal skips it.
    var hosts = ['https://api.binance.com', 'https://data-api.binance.vision', 'https://api.binance.us'];
    (function next(h, refused) {
      get(hosts[h] + path, {}, function (err, body) {
        // A pair Binance doesn't list (HTTP 400): direct pairs, then USDT converted, then dollars, and no further: a
        // 400 in dollars stops here. Binance.US has only dollar pairs: its 400 counts only where Binance.com refuses
        // the US (HTTP 451), not after a timeout or a 5xx there.
        if (err && err.message === 'HTTP 400' && (inFx || QUOTE !== 'USDT') && (h < 2 || refused)) {
          fetchingPrices = false;
          if (inFx) inDollars(); else fromUsdt();
          refreshPrices();
          return;
        }
        // Halted: dollars for this run, not saved like the 400's (the market may open again).
        if (!err && !inFx && QUOTE !== 'USDT' && halted(body)) { fetchingPrices = false; CURRENCY = 'USD'; QUOTE = 'USDT'; refreshPrices(); return; }
        if (err || !parsePrices(body)) {
          var refusal = !!err && err.message === 'HTTP 451';
          if (h + 1 < hosts.length && !(err && err.message === 'HTTP 400')) next(refusal ? 2 : h + 1, refused || refusal);
          else fetchingPrices = false;
          return;
        }
        fetchingPrices = false;
        pricesAt = Date.now();
        store('prices', {quote: inFx ? FX : QUOTE, body: body, at: pricesAt});
        if (inFx) store('fxFor', CURRENCY);
        changed();
      });
    })(0);
  }

  // MARK: - Picks (TMDB)

  var KEY = Prefs.tmdbKey();
  var REGION = Place.country;
  var API = 'https://api.tmdb.org/3';   // TMDB's own mirror of api.themoviedb.org: some ISPs block the other name (#327)

  /** Service name on TMDB (part of it, lowercase) → our key, how to find its app on the TV (id, name), its name. */
  var SERVICES = [
    ['netflix', 'netflix', /^netflix$/, /netflix/i, 'Netflix'],
    ['prime video', 'prime', /^amazon$/, /prime video|amazon/i, 'Prime Video'],
    ['disney', 'disney', /disney/, /disney/i, 'Disney+'],
    ['hulu', 'hulu', /^hulu/, /hulu/i, 'Hulu'],
    ['paramount', 'paramount', /paramount|cbs/, /paramount/i, 'Paramount+'],
    ['peacock', 'peacock', /peacock/, /peacock/i, 'Peacock'],
    ['globoplay', 'globoplay', /globoplay/, /globoplay/i, 'Globoplay'],
    ['max', 'max', /hbo|wbd|\.max/, /^(hbo )?max$|hbo max/i, 'Max'],
    ['apple tv', 'appletv', /appletv|apple\.tv/, /apple tv/i, 'Apple TV'],
    ['hotstar', 'hotstar', /hotstar/, /hotstar/i, 'JioHotstar'],
    ['xstream', 'xstream', /xstream/, /xstream/i, 'Xstream Play'],   // Airtel Xstream Play
    ['crunchyroll', 'crunchyroll', /crunchyroll/, /crunchyroll/i, 'Crunchyroll'],
    ['now tv', 'now', /nowtv|now\.tv/, /^now( tv)?$/i, 'NOW']
  ];

  var installed = [];   // the TV's apps, from TV.apps()

  /** A service whose app is on the TV and that the person hasn't switched off in Home Settings (Picks from). */
  function usable(key) { return !!appFor(key) && !Prefs.serviceOff(key); }

  /** The streaming services whose app is on this TV, as {key, name}, for Home Settings. */
  function services() {
    var out = [];
    for (var s = 0; s < SERVICES.length; s++) if (OWN[SERVICES[s][1]] && appFor(SERVICES[s][1])) out.push({key: SERVICES[s][1], name: SERVICES[s][4]});
    return out;
  }

  /** The installed app for a service key, or null. */
  function appFor(key) {
    for (var s = 0; s < SERVICES.length; s++) {
      if (SERVICES[s][1] !== key) continue;
      for (var i = 0; i < installed.length; i++) {
        if (SERVICES[s][2].test(installed[i].id) || SERVICES[s][3].test(installed[i].title)) return installed[i];
      }
    }
    return null;
  }

  /** "… Amazon Channel" is sold inside another app; Apple TV is only the streaming service (350; 2 is the store). */
  function service(providerName, providerId) {
    var n = (providerName || '').toLowerCase();
    if (n.indexOf(' channel') >= 0) return null;
    for (var i = 0; i < SERVICES.length; i++) {
      var s = SERVICES[i];
      if (s[1] === 'appletv' && providerId !== 350) continue;
      if (s[0] === 'max' ? /\bmax\b/.test(n) : n.indexOf(s[0]) >= 0) return s;
    }
    return null;
  }

  // MARK: - Xstream Play (India): the home for its partner services
  // JioHotstar and Prime Video have their own subscriptions and open in their own apps. Airtel Xstream Play bundles the
  // rest (Netflix, Sony Liv, Zee5, Sun Nxt, aha, Lionsgate Play...), but TMDB/JustWatch don't list it as a provider in
  // India, so a title on any other subscription service opens in Xstream Play, labelled with that service.
  // own_services in config.properties: the services whose titles open in their own app (empty: every service).
  var OWN = {};
  (CONFIG.ownServices && CONFIG.ownServices.length ? CONFIG.ownServices : SERVICES.map(function (s) { return s[1]; }))
    .forEach(function (k) { if (k !== 'xstream') OWN[k] = true; });
  // own subscriptions (Apple TV+ added )

  /** the Xstream Play partners : [key, name, TMDB provider name test]. Netflix is not one. */
  var XS = [['zee5', 'ZEE5', /zee ?5/i], ['sonyliv', 'Sony LIV', /sony ?liv/i], ['lionsgate', 'Lionsgate Play', /lionsgate/i],
    ['hoichoi', 'Hoichoi', /hoichoi/i], ['etvwin', 'ETV Win', /etv ?win/i], ['aha', 'aha', /^aha$/i], ['sunnxt', 'Sun NXT', /sun ?nxt/i],
    ['hungama', 'Hungama', /hungama/i], ['eros', 'Eros Now', /eros/i], ['manorama', 'Manorama Max', /manorama/i]];

  function xstreamOn() { return usable('xstream'); }

  /** The Xstream partner a TMDB provider is, when it's switched on in Picks from > Xstream Play, or null. */
  function partner(name, any) {   // any: installed is enough (search), whatever is ticked
    if (!(any ? appFor('xstream') : xstreamOn()) || resold(name)) return null;
    for (var i = 0; i < XS.length; i++) if (XS[i][2].test(name || '') && (any || !Prefs.serviceOff('xs:' + XS[i][0]))) return XS[i];
    return null;
  }

  function resold(name) { return / channel/i.test(name || ''); }   // an Amazon or Apple TV channel, not a service of its own

  /** {app, name} for a title's subscription providers: JioHotstar or Prime Video first, then Xstream Play, or null. */
  function pickApp(flat, any) {
    var i, s;
    for (i = 0; flat && i < flat.length; i++) {
      s = service(flat[i].provider_name, flat[i].provider_id);
      if (s && OWN[s[1]] && (any ? appFor(s[1]) : usable(s[1]))) return {app: s[1], name: s[4]};
    }
    for (i = 0; flat && i < flat.length; i++) {
      var x = partner(flat[i].provider_name, any);
      if (x) return {app: 'xstream', name: 'Xstream Play (' + x[1] + ')', partner: x[0]};
    }
    return null;   // only JioHotstar, Prime Video and the Xstream partners
  }

  /** The TMDB provider ids picks may come from, out of the region's provider list. */
  function pickIds(results) {
    var ids = [];
    for (var i = 0; results && i < results.length; i++) {
      var r = results[i], s = service(r.provider_name, r.provider_id);
      if ((s && OWN[s[1]] && usable(s[1])) || partner(r.provider_name)) ids.push(r.provider_id);
    }
    return ids;
  }

  function tmdb(path, done, key) {
    key = key || KEY;
    var bearer = key.indexOf('eyJ') === 0;   // read access token (v4) or API key (v3)
    var url = API + path + (bearer ? '' : (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + encodeURIComponent(key));
    get(url, bearer ? {Authorization: 'Bearer ' + key, Accept: 'application/json'} : {Accept: 'application/json'}, done);
  }

  // MARK: - Watchmode: the title's own page in its app (watchmode_key), as on Android (Recs.findLink)

  var WATCHMODE = 'https://api.watchmode.com/v1', wmRefused = false, wmRetryAt = 0;
  var WM_KEPT = 400;   // links remembered (about 60 KB of the storage the settings and the picks share), the newest ones

  /**
   * The pick's page in its app: done(web address or ''), within 4 s. Looked up when a pick is opened, not as it's shown:
   * the web app has no background job, and this keeps the free plan's 2,500 requests a month for what's watched (2
   * requests a title, then remembered, '' too). Without a key, after a refused key or a failed lookup (10 min), ''.
   */
  function titleLink(p, done) {
    if (!p || !p.app || !(p.id > 0)) { done(''); return; }
    var key = String(CONFIG.watchmodeKey || '').trim();
    var links = stored('wm') || {}, id = p.kind + ':' + p.id + ':' + p.app;
    if (links[id]) { done(links[id]); return; }
    var answered = false;
    function answer(link) { if (!answered) { answered = true; done(link); } }
    setTimeout(function () { answer(''); }, 6000);   // a slow answer opens the app at home; what comes later is kept
    function keep(link) {
      links = stored('wm') || {};
      links[id] = link;
      var ids = Object.keys(links);   // in the order they were looked up: the oldest go
      for (var d = 0; d < ids.length - WM_KEPT; d++) delete links[ids[d]];
      store('wm', links);
    }
    // Watchmode has no page for some titles (The Family Man, The Rana Daggubati Show): JustWatch is asked
    // then, through the TV's service. A title neither knows is asked again after 3 days, not at every opening.
    function second() {
      var misses = stored('jwmiss') || {};
      if (!window.TV || !TV.offers || Date.now() - (misses[id] || 0) < 3 * 86400000) { answer(''); return; }
      TV.offers({title: p.title, tmdbId: p.id, kind: p.kind, country: REGION}, function (offers, failed) {
        var link = offerLink(offers, p.app);
        if (link) {
          keep(link);
        } else if (!failed) {   // a real "not there", not a network slip
          var now = Date.now(), old = stored('jwmiss') || {};
          misses = {};
          for (var mk in old) if (now - old[mk] < 3 * 86400000) misses[mk] = old[mk];
          misses[id] = now;
          store('jwmiss', misses);
        }
        if (window.TV && TV.note) TV.note({justwatch: p.title, app: p.app, link: link});
        answer(link);
      });
    }
    function failed(e) {
      if (e && /rejected/.test(e.message)) wmRefused = true;   // get() calls any 401 "rejected the key"
      else wmRetryAt = Date.now() + 10 * 60000;   // quota or network: not again right away
      second();
    }
    if (!key || wmRefused || Date.now() < wmRetryAt || links[id] === '') { second(); return; }
    var k = '&apiKey=' + encodeURIComponent(key);
    get(WATCHMODE + '/search/?search_field=tmdb_' + p.kind + '_id&search_value=' + p.id + k, {}, function (e, r) {
      if (e) { failed(e); return; }
      var found = r && r.title_results && r.title_results[0];
      if (!found) { keep(''); second(); return; }
      get(WATCHMODE + '/title/' + found.id + '/sources/?regions=' + REGION + k, {}, function (e2, sources) {
        if (e2) { failed(e2); return; }
        var link = sourceLink(sources || [], p.app);
        keep(link);
        if (link) answer(link); else second();
      });
    });
  }

  /** The app's own page among JustWatch's offers (subscription, ads or free; not a channel resold in another app). */
  var OFFER_HOST = {netflix: /^https?:\/\/www\.netflix\.com\/title\//, hotstar: /^https:\/\/www\.hotstar\.com\//, prime: /^https:\/\/app\.primevideo\.com\//, appletv: /^https:\/\/tv\.apple\.com\//};
  function offerLink(offers, app) {
    var host = OFFER_HOST[app];
    for (var i = 0; host && offers && i < offers.length; i++) {
      var o = offers[i], name = String(o.name || '').toLowerCase();
      if (/channel|store|\(via/.test(name) || !/^(FLATRATE|ADS|FREE)$/.test(o.type || '')) continue;
      if (host.test(o.url || '')) return o.url;
    }
    return '';
  }

  /** The subscription's https page among Watchmode's sources for the service with this key ("netflix"), or ''. */
  function sourceLink(sources, app) {
    var want = '';
    for (var s = 0; s < SERVICES.length; s++) if (SERVICES[s][1] === app) want = SERVICES[s][0].replace(/ /g, '');
    if (!want) return '';
    for (var i = 0; i < sources.length; i++) {
      var words = String(sources[i].name || '').toLowerCase(), name = words.replace(/ /g, '');
      // Not a channel sold inside another app ("AppleTV+ Amazon Channel", "Paramount+ (Via Amazon Prime)"): that page
      // opens Amazon's or Apple's app, not the one the pick is for.
      var resold = name.indexOf('channel') >= 0 || name.indexOf('(via') >= 0;
      // Max as a word, as for TMDB's providers: Watchmode calls it "HBO Max" again, and Cinemax isn't it.
      var same = !resold && (want === 'max' ? /\bmax\b/.test(words) : name.indexOf(want) >= 0);
      var url = String(sources[i].web_url || '');
      if (same && sources[i].type === 'sub' && url.indexOf('https://') === 0) return url;
    }
    return '';
  }

  /** Asks TMDB whether a key works before it's saved: done(error), with error.rejected when TMDB said no. */
  function checkKey(key, done) {
    tmdb('/configuration', function (err) {
      if (err && /rejected/.test(err.message)) err.rejected = true;
      done(err || null);
    }, key);
  }

  var cache = stored('recs') || {};
  var picks = cache.picks || [], listAt = cache.listAt || 0, listLang = cache.lang || '', stamp = cache.stamp || '';
  var fetchingRecs = false, failedAt = 0, recsError = '';

  function saveRecs() { store('recs', {picks: picks, listAt: listAt, lang: listLang, stamp: stamp}); }

  function sourceStamp() {
    var s = 'xs6:' + XS.map(function (x) { return Prefs.serviceOff('xs:' + x[0]) ? '0' : '1'; }).join('') + Object.keys(OWN).concat('xstream').map(function (o) { return Prefs.serviceOff(o) ? '0' : '1'; }).join('') + ':' + KEY.length + ':' + KEY.slice(-6) + ':' + REGION + (Prefs.hideAnimation() ? ':no-animation' : '');
    for (var i = 0; i < SERVICES.length; i++) s += usable(SERVICES[i][1]) ? '1' : '0';
    return s;
  }

  function franchise(title) {
    var t = (title || '').toLowerCase(), cut = t.indexOf(':');
    if (cut < 0) cut = t.indexOf(' - ');
    return (cut > 0 ? t.slice(0, cut) : t).replace(/^\s+|\s+$/g, '');
  }

  /** This hour's picks (Prefs.cards()): movies ("movie"), shows ("tv") or both (null). */
  function now(kind, limit) {
    var list = [];
    if (!KEY) return list;
    for (var i = 0; i < picks.length; i++) {
      var p = picks[i];
      if (kind === null && p.local) continue;   // Explore keeps the plain trending mix; the lead language is for Movies/Shows
      if ((kind === null || kind === p.kind) && (!p.detailed || (p.app && (p.app === 'xstream' ? xstreamOn() : usable(p.app))))) list.push(p);
    }
    if (!list.length) return list;
    var hour = Math.floor(Date.now() / (4 * 3600000)), out = [], seen = {}, n = Prefs.cards();   // Explore turns every 4 h
    if (kind !== null) {
      for (var l = 0; l < list.length && out.length < 5; l++) {
        var lp = list[l], lf = franchise(lp.title);
        if (lp.local && !seen[lf]) { seen[lf] = true; out.push(lp); }
      }
      list = list.filter(function (x) { return !x.local; });
      if (!list.length) return out;
      n = limit || 15;   // 15 at first (5 + TMDB's top 10), 30 once the row reaches its 12th card
    }
    for (var j = 0; j < list.length && out.length < n; j++) {
      var q = kind !== null ? list[j] : list[(hour * n + j) % list.length], f = franchise(q.title);   // tabs: TMDB's order
      if (!seen[f]) { seen[f] = true; out.push(q); }
    }
    return out;
  }

  /** TMDB's language, as on Android: Latin American Spanish unless the TV is in Spain, and Germany's German. */
  function lang() {
    if (I18N.lang === 'es') return /-ES\b/i.test(navigator.language || '') ? 'es-ES' : 'es-MX';
    if (I18N.lang === 'de') return 'de-DE';   // TMDB's de-AT and de-CH have few translations of their own
    return I18N.locale().replace(/-u-.*$/, '');   // language-COUNTRY, as TMDB takes it: not Arabic's calendar and digits
  }

  function day(offset) {
    var d = new Date(Date.now() + offset * 86400000);
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }

  /** TMDB's genres that it leaves in English in some languages. */
  function genre(name) {
    switch (name) {
      case 'Action & Adventure': return tr('genre|Action & Adventure');
      case 'Sci-Fi & Fantasy': return tr('genre|Sci-Fi & Fantasy');
      case 'War & Politics': return tr('genre|War & Politics');
      case 'Kids': return tr('genre|Kids');
      case 'News': return tr('genre|News');
      case 'Soap': return tr('genre|Soap');
      case 'Talk': return tr('genre|Talk');
      default: return name;
    }
  }

  /** The best backdrop: no text over it, the largest, then the best rated. */
  function bestBackdrop(images) {
    var list = images && images.backdrops, best = null, score = -1;
    for (var i = 0; list && i < list.length; i++) {
      var b = list[i];
      if (!b.file_path) continue;
      var s = (b.iso_639_1 === null ? 1e7 : 0) + Math.min(b.width || 0, 3840) * 100 + (b.vote_average || 0);
      if (s > score) { score = s; best = b.file_path; }
    }
    return best;
  }

  /** Genre, runtime or seasons, and the service it's on among the TV's apps. */
  function details(p, done) {
    tmdb('/' + p.kind + '/' + p.id + '?language=' + lang() + '&append_to_response=watch/providers,images&include_image_language=null,'
        + I18N.base + ',en', function (err, o) {
      if (err) { done(err); return; }
      var best = bestBackdrop(o.images);
      if (best) p.backdrop = best;
      if (o.poster_path) p.poster = o.poster_path;
      var parts = [];   // no "Series": the seasons say it
      if (p.kind === 'tv' && !(o.number_of_seasons > 0)) parts.push(tr('Series'));
      if (o.genres && o.genres.length) {
        parts.push(genre(o.genres[0].name));
      }
      if (p.kind === 'movie' && o.runtime > 0) {
        var h = Math.floor(o.runtime / 60), m = o.runtime % 60;
        parts.push(h ? trf('{h}h {m}m', {h: h, m: m}) : trf('{m}m', {m: m}));
      } else if (p.kind === 'tv' && o.number_of_seasons > 0) {
        parts.push(plural('plural|one:{n} season|other:{n} seasons', o.number_of_seasons));
      }
      var wp = o['watch/providers'], here = wp && wp.results && wp.results[REGION], flat = here && here.flatrate;
      if (!p.keepApp) {   // a title from an app's row or a search stays with the app it was listed under
        p.app = null;
        var got = pickApp(flat);
        if (got) { p.app = got.app; p.service = got.name; p.partner = got.partner || ''; }
      }
      if (p.service && p.app) parts.push(I18N.name(p.service));
      var rated = o.vote_average > 0 && o.vote_count >= 5;
      if (rated) parts.push('★ ' + o.vote_average.toFixed(1));   // TMDB's rating
      p.meta = parts.join(' · ');
      title(p, o, function () {
        // TMDB has too few votes for many regional titles (Brinda, Modern Love Hyderabad): IMDb's score
        // from JustWatch then, through the TV's service. It comes a moment later and the line is redrawn.
        if (!rated && window.TV && TV.offers) {
          TV.offers({title: p.title, tmdbId: p.id, kind: p.kind, country: REGION}, function (offers, failed, imdb) {
            if (imdb > 0 && p.meta.indexOf('★') < 0) { p.meta = (p.meta ? p.meta + ' · ' : '') + '★ ' + imdb.toFixed(1); if (p.onMeta) p.onMeta(); changed(); }
          });
        }
        p.detailed = true;
        p.full = 2;   // the whole line (2: with the rating from 5 votes; lines made under the older rule are made again)
        // the whole line (genre, length or seasons, app, rating), not a row's short one
        done(null);
      });
    });
  }

  /**
   * Without a title in the TV's language TMDB answers with the original one, so a Korean series on a German TV reads
   * "닥터X: 하얀 마피아의 시대". Then the English title, when TMDB has one (one more request, only for those).
   */
  function title(p, o, done) {
    var field = p.kind === 'movie' ? 'title' : 'name', own = o[field] || p.title;
    p.title = own;
    if (I18N.lang === 'en' || !own || own !== o['original_' + field] || o.original_language === I18N.base
        || o.original_language === 'en') { done(); return; }
    tmdb('/' + p.kind + '/' + p.id + '?language=en-US', function (err, en) {
      if (!err && en && en[field]) p.title = en[field];
      done();
    });
  }

  /** TMDB's Animation genre (movies and shows: cartoons and anime), left out with Cartoons and anime off. */
  var ANIMATION = 16;

  function animated(o) {
    for (var i = 0; o.genre_ids && i < o.genre_ids.length; i++) if (o.genre_ids[i] === ANIMATION) return true;
    return false;
  }

  function addPick(list, o, kind) {
    if (!o.backdrop_path) return;
    if (Prefs.hideAnimation() && animated(o)) return;
    list.push({id: o.id, kind: kind, title: kind === 'movie' ? o.title : o.name, backdrop: o.backdrop_path, poster: o.poster_path || '', meta: '', app: null, detailed: false});
  }

  function keyOf(p) { return p.kind + ':' + p.id; }

  function alternate(out, seen, a, b, max) {
    for (var i = 0; i < Math.max(a.length, b.length) && out.length < max; i++) {
      if (i < a.length && !seen[keyOf(a[i])]) { seen[keyOf(a[i])] = true; out.push(a[i]); }
      if (i < b.length && out.length < max && !seen[keyOf(b[i])]) { seen[keyOf(b[i])] = true; out.push(b[i]); }
    }
  }

  /** Runs fn on each item one after the other (the TV's network is shared with what's playing). */
  function each(items, fn, done) {
    var i = 0;
    (function next() {
      if (i >= items.length) { done(); return; }
      fn(items[i++], next);
    })();
  }

  var LEAD = CONFIG.leadLanguage || '';
  function leadQuery(path, done) { if (LEAD) tmdb(path, done); else done(null, {results: []}); }

  function fetchList(done) {
    tmdb('/watch/providers/movie?language=' + lang() + '&watch_region=' + REGION, function (err, res) {
      if (err) { done(err); return; }
      var ids = pickIds(res.results);
      if (!ids.length) { done(new Error("none of the TV's streaming apps are on TMDB (or switched on in Picks from)")); return; }
      var common = '&language=' + lang() + '&watch_region=' + REGION + '&with_watch_monetization_types=flatrate&include_adult=false'
          + '&sort_by=popularity.desc&with_watch_providers=' + encodeURIComponent(ids.join('|'))
          + (Prefs.hideAnimation() ? '&without_genres=' + ANIMATION : '');
      var hot = {movie: [], tv: []}, fresh = {movie: [], tv: []};
      each(['movie', 'tv'], function (kind, next) {
        tmdb('/trending/' + kind + '/week?language=' + lang(), function (e, r) {
          var candidates = [];
          for (var j = 0; !e && j < r.results.length && j < 24; j++) addPick(candidates, r.results[j], kind);   // 24 (was 16)
          // Trending is only kept when it's on one of the TV's apps: the details say where.
          each(candidates, function (p, n) {
            details(p, function (de) { if (!de && p.app) hot[kind].push(p); n(); });
          }, next);
        });
      }, function () {
        tmdb('/discover/movie?vote_count.gte=30&primary_release_date.gte=' + day(-365) + '&primary_release_date.lte=' + day(0) + common, function (e1, r1) {
          for (var j = 0; !e1 && j < r1.results.length; j++) addPick(fresh.movie, r1.results[j], 'movie');
          tmdb('/discover/tv?vote_count.gte=20&air_date.gte=' + day(-90) + '&air_date.lte=' + day(0) + common, function (e2, r2) {
            for (var k = 0; !e2 && k < r2.results.length; k++) addPick(fresh.tv, r2.results[k], 'tv');
            // lead_language in config.properties: that language's most popular titles on the TV's apps lead the tabs.
            var local = {movie: [], tv: []};
            leadQuery('/discover/movie?with_original_language=' + LEAD + '&vote_count.gte=10&primary_release_date.gte=' + day(-730) + common, function (e3, r3) {
              for (var a = 0; !e3 && a < r3.results.length; a++) addPick(local.movie, r3.results[a], 'movie');
              leadQuery('/discover/tv?with_original_language=' + LEAD + '&vote_count.gte=5' + common, function (e4, r4) {
                for (var b = 0; !e4 && b < r4.results.length; b++) addPick(local.tv, r4.results[b], 'tv');
                var list = [], seen = {};
                [local.movie, local.tv].forEach(function (l) {
                  l.forEach(function (x) { if (!seen[keyOf(x)]) { seen[keyOf(x)] = true; x.local = true; list.push(x); } });
                });
                alternate(list, seen, hot.movie, hot.tv, list.length + 48);
                alternate(list, seen, fresh.movie, fresh.tv, list.length + 40);
                if (!list.length) { done(new Error('TMDB returned no recommendations')); return; }
                picks = list;
                done(null);
              });
            });
          });
        });
      });
    });
  }

  /** Fetches the list when stale (4 h, language, key or apps), then this hour's details. */
  function refreshRecs() {
    if (!KEY || fetchingRecs || !installed.length) return;
    var t = Date.now(), st = sourceStamp();
    if (st === stamp && failedAt && t - failedAt < 25000 && t >= failedAt) return;   // a failed list: again in 30 s (was 10 min)
    // once every 4 hours (no longer at each new period of the day), so a list is still there after a film.
    var stale = st !== stamp || t - listAt > 4 * 3600000 || t < listAt || !picks.length || listLang !== I18N.lang;
    var wanted = all(), missing = false;
    for (var i = 0; i < wanted.length; i++) missing = missing || !wanted[i].detailed;
    if (!stale && !missing) return;
    fetchingRecs = true;
    stamp = st;
    function finish(err) {
      fetchingRecs = false;
      if (err) { recsError = err.message; failedAt = Date.now(); setTimeout(refreshRecs, 30000); } else { recsError = ''; failedAt = 0; }
      saveRecs();
      changed();
      if (!err && sourceStamp() !== stamp) setTimeout(refreshRecs, 0);   // the apps changed meanwhile
    }
    function detailWanted() {
      var todo = all().filter(function (x) { return !x.detailed; });
      each(todo, function (x, next) { details(x, function () { next(); }); }, function () { finish(null); });
    }
    if (stale) {
      fetchList(function (err) {
        if (err) { finish(err); return; }
        listAt = Date.now();
        listLang = I18N.lang;
        detailWanted();
      });
    } else {
      detailWanted();
    }
  }

  /** This hour's picks for the three tabs, without repeats (the screensaver shows them too). */
  function all() {
    var out = [], seen = {}, kinds = [null, 'movie', 'tv'];
    for (var k = 0; k < kinds.length; k++) {
      var list = now(kinds[k], 30);
      for (var i = 0; i < list.length; i++) if (!seen[keyOf(list[i])]) { seen[keyOf(list[i])] = true; out.push(list[i]); }
    }
    return out;
  }

  // MARK: - Formatting

  function fmt(v, digits) {
    // Old WebKit (Tizen 2) has no Intl: toLocaleString ignores its options and prints every digit, without failing.
    // English separators there; a per-language table if someone asks.
    if (typeof Intl === 'undefined') return I18N.digits(v.toFixed(digits).replace(/\B(?=(\d{3})+(?!\d))/g, ','));
    try { return v.toLocaleString(I18N.locale(), {minimumFractionDigits: digits, maximumFractionDigits: digits}); } catch (e) { return I18N.digits(v.toFixed(digits)); }
  }

  var SYMBOLS = {USD: '$', BRL: 'R$ ', EUR: '€', GBP: '£', JPY: '¥'};

  // MARK: - Mood search : a mood, then that genre's top titles on each of the TV's streaming apps

  /** [label, movie genre or 0, show genre or 0, color]: TMDB's genre ids (shows have their own list). */
  var MOODS = [
    ['Comedy', 35, 35, '#F5A524'], ['Edge of my seat', 53, 9648, '#7A3BE0'], ['Action', 28, 10759, '#E5484D'],
    ['Romance', 10749, 0, '#E0457B'], ['Scary', 27, 0, '#3B3B45'], ['Mind-bending', 878, 10765, '#2E6BE6'],
    ['Crime', 80, 80, '#8A6A3B'], ['Drama', 18, 18, '#3E8E7E'], ['Family time', 10751, 10751, '#36A852'],
    ['Animation', 16, 16, '#FF7A9E'], ['True stories', 99, 99, '#5B7083'], ['Reality', 0, 10764, '#C2410C']
  ];

  var providerMap = null;   // our service key -> [TMDB provider ids] in this region

  var providerWaiters = null;   // the callers waiting on the one request in flight

  function providerIds(done) {
    if (providerMap) { done(null, providerMap); return; }
    if (providerWaiters) { providerWaiters.push(done); return; }
    providerWaiters = [];
    var first = done;
    done = function (err, map) {
      var all = [first].concat(providerWaiters);
      providerWaiters = null;
      for (var w = 0; w < all.length; w++) all[w](err, map);
    };
    tmdb('/watch/providers/movie?watch_region=' + REGION, function (err, o) {
      if (err) { done(err); return; }
      var map = {__all: (o && o.results) || []};
      for (var i = 0; o && o.results && i < o.results.length; i++) {
        var s = service(o.results[i].provider_name, o.results[i].provider_id);
        if (s) (map[s[1]] = map[s[1]] || []).push(o.results[i].provider_id);
      }
      providerMap = map;
      done(null, map);
    });
  }

  function usableIds(map) { return pickIds(map.__all); }

  // MARK: - Recently watched : titles opened from Free My TV, newest first, 15 kept

  function remember(p) {
    if (!p || !(p.id > 0) || !p.kind) return;
    var key = p.kind + ':' + p.id, list = (stored('recent') || []).filter(function (x) { return x.kind + ':' + x.id !== key; });
    list.unshift({id: p.id, kind: p.kind, title: p.title, backdrop: p.backdrop || p.poster || '', poster: p.poster || '',
      meta: p.meta || '', app: p.app || null, service: p.service || '', partner: p.partner || '', detailed: true,
      full: p.full === 2 ? 2 : 0, filledAt: p.full === 2 ? Date.now() : 0, at: Date.now()});
    store('recent', list.slice(0, 15));
    changed();
    fillRecent();
  }

  var filling = {};

  /** the whole line for remembered titles that came with a short one (app rows, search, moods). */
  function fillRecent() {
    if (!KEY) return;
    (stored('recent') || []).forEach(function (x) {
      var key = x.kind + ':' + x.id;
      if ((x.full === 2 && Date.now() - (x.filledAt || 0) < 3 * 86400000) || filling[key] > Date.now()) return;   // re-read every 3 days: ratings move
      filling[key] = Infinity;
      var q = {id: x.id, kind: x.kind, title: x.title, backdrop: x.backdrop, poster: x.poster, app: x.app, service: x.service,
        partner: x.partner, keepApp: !!x.app};
      function put() {
        var list = stored('recent') || [];
        for (var i = 0; i < list.length; i++) {
          if (list[i].kind + ':' + list[i].id !== key) continue;
          list[i].meta = q.meta;
          list[i].full = 2;
          list[i].filledAt = Date.now();
          if (!list[i].app && q.app) { list[i].app = q.app; list[i].service = q.service || ''; list[i].partner = q.partner || ''; }
        }
        store('recent', list);
      }
      q.onMeta = put;   // IMDb's score can come a moment after the rest
      details(q, function (err) {
        if (err) { filling[key] = Date.now() + 600000; return; }   // asked again in 10 minutes
        put();
        changed();
      });
    });
  }

  function recent() {
    fillRecent();
    return (stored('recent') || []).filter(function (x) {
      if (!(x.backdrop || x.poster)) return false;
      if (x.app === 'xstream') return xstreamOn() && (!x.partner || !Prefs.serviceOff('xs:' + x.partner));
      return !x.app || usable(x.app);   // the same Picks from switches as the other tabs
    });
  }

  // MARK: - Languages : a tab can show one language's most popular titles on the TV's apps

  /** [ISO 639-1 code, name]: the languages from config.properties (languages) first, then the rest. */
  var ALL_LANGS = [['en', 'English'], ['hi', 'Hindi'], ['te', 'Telugu'], ['ta', 'Tamil'], ['ml', 'Malayalam'], ['kn', 'Kannada'],
    ['bn', 'Bengali'], ['mr', 'Marathi'], ['ko', 'Korean'], ['ja', 'Japanese'], ['es', 'Spanish'], ['fr', 'French'], ['de', 'German'],
    ['it', 'Italian'], ['pt', 'Portuguese'], ['zh', 'Chinese'], ['tr', 'Turkish'], ['ar', 'Arabic']];
  var FIRST_LANGS = CONFIG.languages && CONFIG.languages.length ? CONFIG.languages : ['en'];
  var LANGS = ALL_LANGS.filter(function (l) { return FIRST_LANGS.indexOf(l[0]) >= 0; })
    .sort(function (a, b) { return FIRST_LANGS.indexOf(a[0]) - FIRST_LANGS.indexOf(b[0]); })
    .concat(ALL_LANGS.filter(function (l) { return FIRST_LANGS.indexOf(l[0]) < 0; }));
  // the language lists are kept on the TV too (the TV closes the app in the background, and a language tab
  // then showed only the clock until the lists came again). An old list shows at once while a new one loads.
  var langCache = stored('langs') || {}, langTimer = 0;
  function keepLangs() {   // a few seconds after the last change: only finished lists, none older than 2 days
    clearTimeout(langTimer);
    langTimer = setTimeout(function () {
      var keep = {}, now = Date.now();
      for (var k in langCache) if (!langCache[k].busy && now - langCache[k].at < 2 * 86400000) keep[k] = langCache[k];
      store('langs', keep);
    }, 3000);
  }

  /** A list that could not be fetched (no network yet, often right after the TV wakes or leaves Live TV) is asked
   *  again in 8 seconds, and the screen asks for it then. Was a minute, with the tabs showing only the clock. */
  var RETRY = 8000;
  function retryAt() { setTimeout(changed, RETRY + 200); return Date.now() - 4 * 3600000 + RETRY; }

  /** The 15 most popular titles in that language on the TV's apps, detailed; [] while they load (changed() then). */
  function langPicks(kind, code, limit) {
    limit = limit || 15;
    if (kind === null) {   // Explore: the language's movies and shows, taking turns
      var out = [], seen = {};
      alternate(out, seen, langPicks('movie', code, limit), langPicks('tv', code, limit), limit);
      return out;
    }
    var k = kind + ':' + code, c = langCache[k];
    function ready(list) { return list.filter(function (p) { return p.detailed && p.app && (p.app === 'xstream' ? xstreamOn() : usable(p.app)); }).slice(0, limit); }
    if (c && (c.busy || Date.now() - c.at < 4 * 3600000)) return ready(c.list);
    if (!KEY) return [];
    langCache[k] = {at: Date.now(), list: c ? c.list : [], busy: true};
    providerIds(function (err, map) {
      var ids = err ? [] : usableIds(map);
      if (!ids.length) { langCache[k] = {at: err ? retryAt() : Date.now(), list: c ? c.list : [], busy: false}; changed(); return; }
      var q = '/discover/' + kind + '?with_original_language=' + code + '&language=' + lang() + '&watch_region=' + REGION
          + '&with_watch_monetization_types=flatrate&include_adult=false&sort_by=popularity.desc&with_watch_providers='
          + encodeURIComponent(ids.join('|')) + '&vote_count.gte=' + (kind === 'movie' ? 10 : 3)
          + (Prefs.hideAnimation() ? '&without_genres=' + ANIMATION : '');
      tmdb(q + '&page=1', function (e, r) { tmdb(q + '&page=2', function (e2, r2) {   // two pages, for 30
        var cand = [];
        for (var j = 0; !e && r && r.results && j < r.results.length; j++) addPick(cand, r.results[j], kind);
        for (var j2 = 0; !e2 && r2 && r2.results && j2 < r2.results.length; j2++) addPick(cand, r2.results[j2], kind);
        cand = cand.slice(0, 36);
        if (e && e2) { langCache[k] = {at: retryAt(), list: c ? c.list : [], busy: false}; changed(); return; }   // no network: the last list stays
        // the first 6 get their details first and show at once; the rest follow in the background.
        // An old list keeps showing until the first 6 of the new one are ready.
        langCache[k] = {at: Date.now(), list: c && c.list.length ? c.list : cand, busy: true};
        each(cand.slice(0, 6), function (p, n) { details(p, function () { n(); }); }, function () {
          langCache[k] = {at: Date.now(), list: cand, busy: true};
          changed();
          each(cand.slice(6), function (p, n) { details(p, function () { n(); }); }, function () {
            langCache[k] = {at: Date.now(), list: cand, busy: false};
            keepLangs();
            changed();
          });
        });
      }); });
    });
    return ready(c ? c.list : []);
  }

  // MARK: - Rows per app under the shelf : Now Streaming (new arrivals) and Popular on <app>

  // row_services in config.properties: the apps with drawer rows, in this order (empty: the own services, then Xstream Play).
  var ROW_ORDER = CONFIG.rowServices && CONFIG.rowServices.length ? CONFIG.rowServices : Object.keys(OWN).concat('xstream');
  // the rows are kept on the TV, so they are there at once when the app opens again (and refreshed after
  // 4 hours as before).
  var rowCache = stored('rows') || {}, ROW_TTL = 4 * 3600000, ROW_MODES = ['new', 'popular'], keepTimer = 0;
  var rowListeners = [];

  function rowKey(key, mode, code) { return key + ':' + mode + ':' + (code || ''); }
  function rowFresh(c) { return !!c && Date.now() - c.at < ROW_TTL; }

  /** Saved a few seconds after the last row finishes (one write, not one per row): only finished rows, none older
   *  than 2 days (an old one still shows while it refreshes). */
  function keepRows() {
    clearTimeout(keepTimer);
    keepTimer = setTimeout(function () {
      var keep = {}, now = Date.now();
      for (var k in rowCache) if (!rowCache[k].busy && now - rowCache[k].at < 2 * 86400000) keep[k] = rowCache[k];
      store('rows', keep);
    }, 3000);
  }

  /** Every row the drawer can show, in its order (Now Streaming first, then Popular; apps in ROW_ORDER), until fn says
   *  stop by returning true. */
  function eachRow(code, fn) {
    var apps = rowServices();
    for (var m = 0; m < ROW_MODES.length; m++) {
      for (var a = 0; a < apps.length; a++) if (fn(apps[a].key, ROW_MODES[m], rowCache[rowKey(apps[a].key, ROW_MODES[m], code)])) return;
    }
  }

  /**
   * every app's Now Streaming and Popular rows fetched ahead, one row at a time (so the home titles and
   * a weak network are never crowded). A row that finishes calls the row listeners, which start the next.
   */
  function warmRows(code) {
    if (!KEY || fetchingRecs || !picks.length) return;   // the home titles come first
    for (var k in rowCache) if (rowCache[k].busy) return;   // one at a time
    for (var l in langCache) if (langCache[l].busy) return;   // the tabs' language lists first
    eachRow(code, function (key, mode, c) {
      if (rowFresh(c)) return false;
      serviceRow(key, mode, code, true);
      return true;
    });
  }

  /** The finished rows, in the drawer's order (for warming their pictures). */
  function readyRows(code) {
    var out = [];
    eachRow(code, function (key, mode, c) { if (rowFresh(c) && !c.busy) out.push(c.list); });
    return out;
  }

  /** The apps that get rows: the own services on the TV and switched on, and Xstream Play. */
  function rowServices() {
    var out = [];
    ROW_ORDER.forEach(function (key) {
      if (key === 'xstream') { if (xstreamOn()) out.push({key: 'xstream', name: 'Xstream Play'}); return; }
      for (var s = 0; s < SERVICES.length; s++) {
        if (SERVICES[s][1] === key && usable(key)) out.push({key: key, name: SERVICES[s][4]});
      }
    });
    return out;
  }

  /**
   * An app's row: 'popular' (most popular on it now) or 'new' (released or aired in the last 60 days), movies and shows
   * taking turns, 12 at most, in the overall language when one is set. Kept 4 hours; [] while it loads (changed() then).
   */
  function serviceRow(key, mode, code, background) {
    var k = rowKey(key, mode, code), c = rowCache[k];
    if (c && (c.busy || rowFresh(c))) return c.list;
    // a row fetched ahead tells only the drawer (the rest of the home screen has nothing new to draw)
    var done = background ? function () { for (var i = 0; i < rowListeners.length; i++) rowListeners[i](); } : changed;
    if (!KEY) return [];
    rowCache[k] = {at: Date.now(), list: c ? c.list : [], busy: true};
    var name = key === 'xstream' ? 'Xstream Play' : '';
    for (var s = 0; s < SERVICES.length; s++) if (SERVICES[s][1] === key) name = SERVICES[s][4];
    providerIds(function (err, map) {
      var ids = [];
      if (!err && key === 'xstream') {
        (map.__all || []).forEach(function (r) { if (partner(r.provider_name)) ids.push(r.provider_id); });
      } else if (!err) {
        ids = map[key] || [];
      }
      if (!ids.length) { rowCache[k] = {at: Date.now(), list: [], busy: false}; done(); return; }
      // subscription AND free-with-ads titles (much of JioHotstar is listed as ads), 90 days for
      // "new", and a short row in the chosen language topped up with the same app's titles in any language.
      function query(withLang) {
        var common = '&watch_region=' + REGION + '&with_watch_monetization_types=' + encodeURIComponent('flatrate|ads|free')
          + '&include_adult=false&language=' + lang() + '&with_watch_providers=' + encodeURIComponent(ids.join('|'))
          + (withLang && code ? '&with_original_language=' + code : '')
          + (Prefs.hideAnimation() ? '&without_genres=' + ANIMATION : '') + '&sort_by=popularity.desc';
        return {
          movie: '/discover/movie?' + common + (mode === 'new'
            ? '&primary_release_date.gte=' + day(-90) + '&primary_release_date.lte=' + day(0) : '&vote_count.gte=30'),
          tv: '/discover/tv?' + common + (mode === 'new' ? '&air_date.gte=' + day(-90) + '&air_date.lte=' + day(0) : '&vote_count.gte=10')
        };
      }
      var q1 = query(true);
      tmdb(q1.movie, function (e1, r1) {
        tmdb(q1.tv, function (e2, r2) {
          function items(r, kind) {
            var out = [];
            for (var i = 0; r && r.results && i < r.results.length; i++) {
              var o = r.results[i];
              if (!o.backdrop_path) continue;
              var year = String(o.release_date || o.first_air_date || '').slice(0, 4);
              out.push({id: o.id, kind: kind, title: kind === 'movie' ? o.title : o.name, poster: o.poster_path || '',
                backdrop: o.backdrop_path, app: key, service: name, detailed: true,
                meta: [kind === 'tv' ? tr('Series') : '', year, o.vote_average ? '★ ' + o.vote_average.toFixed(1) : ''].filter(String).join(' · ')});
            }
            return out;
          }
          if (e1 && e2) { rowCache[k] = {at: retryAt(), list: c ? c.list : [], busy: false}; done(); return; }   // no network: the last row stays
          var list = [], seen = {}, cap = 20;   // up to 20 titles per app in each section
          alternate(list, seen, items(!e1 && r1, 'movie'), items(!e2 && r2, 'tv'), cap);
          if (!code || list.length >= cap - 2) {
            rowCache[k] = {at: Date.now(), list: list, busy: false};
            if (window.TV && TV.note) TV.note({row: k, count: list.length});
            keepRows();
            done();
            return;
          }
          var q2 = query(false);   // too few in that language: the same app's titles in any language after them
          tmdb(q2.movie, function (e3, r3) {
            tmdb(q2.tv, function (e4, r4) {
              alternate(list, seen, items(!e3 && r3, 'movie'), items(!e4 && r4, 'tv'), cap);
              rowCache[k] = {at: Date.now(), list: list, busy: false};
              if (window.TV && TV.note) TV.note({row: k, count: list.length, toppedUp: true});
              keepRows();
              done();
            });
          });
        });
      });
    });
    return c ? c.list : [];
  }

  /** One cover per mood: that genre's most popular title on the TV's apps (any service when none match), a day kept. */
  function moodCovers(done) {
    var today = day(0), kept = stored('moodcovers4');
    if (kept && kept.day === today && kept.covers) { done(kept.covers); return; }
    providerIds(function (err, map) {
      var ids = err ? [] : usableIds(map), covers = [], options = [], left = MOODS.length;
      MOODS.forEach(function (m, i) {
        var kind = m[1] ? 'movie' : 'tv', g = m[1] || m[2];
        tmdb('/discover/' + kind + '?with_genres=' + g + '&watch_region=' + REGION + (ids.length ? '&with_watch_providers=' + ids.join('|') : '')
            + '&sort_by=popularity.desc&vote_count.gte=100&language=' + lang(), function (e, o) {
          options[i] = [];
          for (var k = 0; o && o.results && k < o.results.length; k++) if (o.results[k].backdrop_path) options[i].push(o.results[k].backdrop_path);
          if (--left > 0) return;
          // no two moods share a cover (Comedy and Family time often top the same film).
          var used = {};
          for (var c = 0; c < MOODS.length; c++) {
            var pick = (options[c] || []).filter(function (b) { return !used[b]; })[0];
            if (pick) { covers[c] = pick; used[pick] = true; }
          }
          store('moodcovers4', {day: today, covers: covers});
          done(covers);
        });
      });
    });
  }

  /** done(error, [pick]): movies and shows matching the words that an app on this TV streams, each with that app.
   *  TMDB's search covers every film and show there is, so a title no installed app streams in this
   *  country is dropped. An app counts when it is installed, ticked in the OTT tab or not. */
  function search(q, done) {
    if (!KEY) { done(new Error('no key'), []); return; }
    tmdb('/search/multi?query=' + encodeURIComponent(q) + '&include_adult=false&language=' + lang(), function (err, o) {
      if (err) { done(err, []); return; }
      var list = ((o && o.results) || []).filter(function (r) { return (r.media_type === 'movie' || r.media_type === 'tv') && r.poster_path; }).slice(0, 14);   // 14 lookups at most
      if (!list.length) { done(null, []); return; }
      var out = [], left = list.length;
      list.forEach(function (r, i) {
        tmdb('/' + r.media_type + '/' + r.id + '/watch/providers', function (e, w) {
          var here = (w && w.results && w.results[REGION]) || {};
          var flat = (here.flatrate || []).concat(here.free || [], here.ads || []);   // with a subscription, free, or free with ads
          var got = pickApp(flat, true), app = got ? got.app : null, name = got ? got.name : '';
          var year = String(r.release_date || r.first_air_date || '').slice(0, 4);
          out[i] = {id: r.id, kind: r.media_type, title: r.media_type === 'movie' ? r.title : r.name, poster: r.poster_path,
            backdrop: r.backdrop_path || '', app: app, service: name, detailed: true,
            meta: [r.media_type === 'tv' ? tr('Series') : '', year, name ? trf('On {app}', {app: name}) : ''].filter(String).join(' · ')};
          if (--left === 0) done(null, out.filter(function (x) { return x && x.app; }));
        });
      });
    });
  }

  /** done(error, [{key, name, items: [pick]}]): up to 12 titles per streaming app on the TV, most popular first. */
  function discover(moodIndex, done, only) {   // only: {lang: 'te', kind: 'movie'} (the genre's buttons)
    var mood = MOODS[moodIndex];
    only = only || {};
    if (!KEY) { done(new Error('no key'), []); return; }
    providerIds(function (err, map) {
      if (err) { done(err, []); return; }
      var groups = [];
      for (var s = 0; s < SERVICES.length; s++) {
        var key = SERVICES[s][1];
        if (OWN[key] && usable(key) && map[key]) groups.push({key: key, name: SERVICES[s][4], ids: map[key], items: []});
      }
      if (xstreamOn()) {
        var own = [], rest = [];
        groups.forEach(function (g) { own = own.concat(g.ids); });
        pickIds(map.__all).forEach(function (id) { if (own.indexOf(id) < 0) rest.push(id); });
        if (rest.length) groups.push({key: 'xstream', name: 'Xstream Play', ids: rest, items: []});
      }
      if (!groups.length) { done(null, []); return; }
      var left = 0, failed = null;
      function finish() {
        // each app's row starts with its 4 most popular recent titles (out in the last 6 months), then
        // the most popular of all; 24 in all , no title twice.
        groups.forEach(function (g) {
          var byPop = function (a, b) { return b.pop - a.pop; }, seen = {}, row = [];
          function add(p) { var k = p.kind + ':' + p.id; if (!seen[k] && row.length < 24) { seen[k] = true; row.push(p); } }
          var fresh = g.items.filter(function (p) { return p.fresh; }).sort(byPop);
          fresh.slice(0, 4).forEach(add);
          g.items.filter(function (p) { return !p.fresh; }).sort(byPop).forEach(add);
          fresh.forEach(add);   // too few popular ones: more recent ones
          g.items = row;
        });
        var out = groups.filter(function (g) { return g.items.length; });
        done(out.length ? null : failed, out);
      }
      groups.forEach(function (g) {
        // for each kind, the most popular of all and the most popular out in the last 6 months (fresh)
        [['movie', mood[1], false], ['tv', mood[2], false], ['movie', mood[1], true], ['tv', mood[2], true]].forEach(function (k) {
          if (!k[1] || (only.kind && only.kind !== k[0])) return;
          left++;
          // a language has fewer votes per title (a regional one), and so has a new title: lower bars then
          var votes = only.lang || k[2] ? (k[0] === 'movie' ? 10 : 3) : (k[0] === 'movie' ? 50 : 15);
          var field = k[0] === 'movie' ? 'primary_release_date' : 'first_air_date';
          var since = k[2] ? '&' + field + '.gte=' + new Date(Date.now() - 182 * 86400000).toISOString().slice(0, 10)
              + '&' + field + '.lte=' + new Date().toISOString().slice(0, 10) : '';
          tmdb('/discover/' + k[0] + '?with_genres=' + k[1] + '&watch_region=' + REGION + '&with_watch_providers=' + g.ids.join('|')
              + '&with_watch_monetization_types=flatrate&sort_by=popularity.desc&vote_count.gte=' + votes + since
              + (only.lang ? '&with_original_language=' + only.lang : '') + '&language=' + lang(), function (e, o) {
            if (e) failed = e;
            for (var i = 0; o && o.results && i < o.results.length; i++) {
              var r = o.results[i];
              if (!r.poster_path) continue;
              var year = String(r.release_date || r.first_air_date || '').slice(0, 4);
              g.items.push({id: r.id, kind: k[0], title: k[0] === 'movie' ? r.title : r.name, poster: r.poster_path,
                backdrop: r.backdrop_path || '', app: g.key, service: g.name, pop: r.popularity || 0, fresh: k[2],
                meta: [k[0] === 'tv' ? tr('Series') : '', year, (r.vote_average ? r.vote_average.toFixed(1) + '★' : '')].filter(String).join(' · '),
                detailed: true});
            }
            if (--left === 0) finish();
          });
        });
      });
    });
  }

  return {
    COINS: COINS,
    MOODS: MOODS,
    discover: discover,
    search: search,
    moodCovers: moodCovers,
    LANGS: LANGS,
    langPicks: langPicks,
    rowServices: rowServices,
    warmRows: warmRows,
    readyRows: readyRows,
    onRows: function (fn) { rowListeners.push(fn); },
    serviceRow: serviceRow,
    remember: remember,
    XS: XS,
    xstreamOn: xstreamOn,   // which app a title's providers open in (for checks)
    recent: recent,
    get city() { return Prefs.city(); },
    currency: CURRENCY,
    onChange: function (fn) { listeners.push(fn); },
    setApps: function (apps) { installed = apps; },
    appFor: appFor,
    titleLink: titleLink,
    usable: usable,
    services: services,
    refresh: function () { refreshWeather(); refreshAir(); refreshPrices(); refreshRecs(); },
    settingsChanged: function () { pricesAt = 0; langCache = {}; rowCache = {}; keepRows(); keepLangs(); refreshPrices(); changed(); },   // the language and app rows follow a new choice of apps at once
    findCity: findCity,
    /** Another city picked: its weather now (none shown until it comes). */
    cityChanged: function () { weather = null; weatherAt = 0; air = null; airAt = 0; airTried = 0; refreshWeather(); refreshAir(); changed(); },
    get weather() { return weather; },
    get air() { return air; },
    rainIn: rainIn,
    get weatherAt() { return weatherAt; },
    prices: prices,
    changes: changes,
    get pricesAt() { return pricesAt; },
    activeCoins: activeCoins,
    hasKey: function () { return !!KEY; },
    checkKey: checkKey,
    /** A key typed (or removed) on the TV: the picks come again with it, or go. */
    keyChanged: function () { KEY = Prefs.tmdbKey(); recsError = ''; failedAt = 0; langCache = {}; rowCache = {}; keepRows(); keepLangs(); providerMap = null; refreshRecs(); changed(); },
    recsError: function () { return recsError; },
    picks: now,
    showcase: all,
    image: function (path, size) { return path ? 'https://image.tmdb.org/t/p/' + (size || 'w1280') + path : ''; },

    /** Night at the location: from sunset to sunrise (the last forecast; without one, 6:00 and 18:00). */
    isNight: function (at) {
      var theme = Prefs.theme();
      if (theme === 'dark') return true;
      if (theme === 'light') return false;
      var d = new Date(at), mins = d.getHours() * 60 + d.getMinutes();
      function hm(t, fallback) { if (!t) return fallback; var x = new Date(t); return x.getHours() * 60 + x.getMinutes(); }
      var rise = hm(weather && weather.sunrise, 360), set = hm(weather && weather.sunset, 1080);
      return mins < rise || mins >= set;
    },

    compact: function (v) {
      if (isNaN(v)) return '—';
      if (v >= 1000000) return fmt(v / 1000000, 2) + 'M';
      if (v >= 10000) return fmt(v / 1000, 1) + 'k';
      if (v >= 1000) return fmt(v / 1000, 2) + 'k';
      if (v >= 100) return fmt(v, 0);
      return fmt(v, 2);
    },
    money: function (v) {
      var s = SYMBOLS[CURRENCY] || CURRENCY + ' ';
      if (isNaN(v)) return s + '—';
      return s + (v >= 1000 ? fmt(v, 0) : fmt(v, 2));
    },
    change: function (v) { return isNaN(v) ? '' : (v >= 0 ? '+' : '−') + fmt(Math.abs(v), 1) + '%'; },
    degrees: function (v) {
      if (v === undefined || v === null || isNaN(v)) return '—';
      var unit = Prefs.temperature();
      var f = unit === 'F' || (unit === 'auto' && Place.fahrenheit);
      return I18N.digits(Math.round(f ? v * 9 / 5 + 32 : v)) + '°';
    },
    /** "3 PM", "15:00", "15 Uhr": the hourly forecast. */
    hour: function (at) { return formatDate('format|h a', at); },
    /** "Seg", "Mon", "Lun", "Mo", "Пн": the short day of the week, capitalized and without the abbreviation's dot. */
    weekday: function (at) {
      var s = formatDate('format|EEE', at).replace(/\.$/, '');
      return s.charAt(0).toUpperCase() + s.substring(1);
    },
    /** "5:21 AM", "05:21": the clock, sunrise and sunset. */
    time: function (at) { return formatDate('format|h:mm a', at); },
    /** "12 min ago" when the data is old (no internet), or empty. */
    staleness: function (at, every) {
      if (!at) return '';
      var age = Date.now() - at;
      if (age < every * 2) return '';
      var m = Math.floor(age / 60000), h = Math.floor(m / 60);
      return m < 60 ? trf('{n} min ago', {n: m}) : trf('{n} h ago', {n: h});
    },
    condition: function (code, day) {
      if (code === undefined || code === null || code < 0) return '';
      if (code === 0) return day ? tr('Clear') : tr('night|Clear');
      if (code === 1) return day ? tr('Mostly Sunny') : tr('Mostly Clear');
      if (code === 2) return tr('Partly Cloudy');
      if (code === 3) return tr('Cloudy');
      if (code === 45 || code === 48) return tr('Fog');
      if (code >= 51 && code <= 57) return tr('Drizzle');
      if (code === 65 || code === 67 || code === 82) return tr('Heavy Rain');
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) return tr('Snow');
      if (code >= 95) return tr('Thunderstorms');
      return tr('Rain');
    },
    symbol: function (code, day) {
      if (code <= 1) return day ? 'sunny' : 'clear_night';
      if (code === 2) return day ? 'partly_cloudy_day' : 'partly_cloudy_night';
      if (code === 3) return 'cloud';
      if (code === 45 || code === 48) return 'foggy';
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowflake';
      if (code >= 95) return 'thunderstorm';
      return 'rainy';
    },
    coinName: function (i) { return i === 3 ? tr('Dollar') : ['Bitcoin', 'Ethereum', 'Solana'][i]; }
  };
})();
