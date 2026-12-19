(function () {
  'use strict';
  var MAXG = 400, MAXV = 150;
  function key(n) { return String(n || '').split(' // ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function nameOf(e) { return e && e.card ? e.card.name : e && e.asked; }
  function listMap(d) {
    var m = {};
    ((d && d.cards) || []).forEach(function (e) {
      if (!e || (e.section !== 'main' && e.section !== 'cmdr') || !(e.qty > 0)) return;
      var n = nameOf(e); if (!n) return;
      var k = key(n) + (e.section === 'cmdr' ? '|c' : '');
      var o = m[k] || (m[k] = { n: String(n).split(' // ')[0], q: 0, c: e.section === 'cmdr' });
      o.q += e.qty;
    });
    return m;
  }
  function hash(d) {
    var m = listMap(d), s = Object.keys(m).sort().map(function (k) { return k + ':' + m[k].q; }).join(';'), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + '.' + Object.keys(m).length;
  }
  function gamesOn(d, v) { var n = 0; (d.games || []).forEach(function (g) { if (g.v === v) n++; }); return n; }
  function bump(map, n, q) { map[n] = (map[n] || 0) + q; if (map[n] <= 0) delete map[n]; }
  function fold(ver, a, b) {
    ver.add = ver.add || {}; ver.rem = ver.rem || {};
    var ks = {}; Object.keys(a).forEach(function (k) { ks[k] = 1; }); Object.keys(b).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) {
      var x = a[k] ? a[k].q : 0, y = b[k] ? b[k].q : 0, dq = y - x, n = (b[k] || a[k]).n;
      if (!dq) return;
      if (dq > 0) { var r = Math.min(dq, ver.rem[n] || 0); if (r) bump(ver.rem, n, -r); if (dq - r) bump(ver.add, n, dq - r); }
      else { var q = -dq, ad = Math.min(q, ver.add[n] || 0); if (ad) bump(ver.add, n, -ad); if (q - ad) bump(ver.rem, n, q - ad); }
    });
  }
  function merge(old, d) {
    if (!old) return;
    var have = {}; (d.games || []).forEach(function (g) { have[g.id] = 1; });
    var extra = (old.games || []).filter(function (g) { return g && g.id && !have[g.id]; });
    if (extra.length) d.games = (d.games || []).concat(extra).sort(function (a, b) { return a.t - b.t; }).slice(-MAXG);
    var vt = {}; (d.vers || []).forEach(function (v) { vt[v.t] = 1; });
    var vx = (old.vers || []).filter(function (v) { return v && !vt[v.t]; });
    if (vx.length) d.vers = (d.vers || []).concat(vx).sort(function (a, b) { return a.t - b.t; }).slice(-MAXV);
  }
  function track(old, d) {
    if (!d) return;
    merge(old, d);
    var h = hash(d), V = Array.isArray(d.vers) ? d.vers : (d.vers = []), last = V[V.length - 1], now = Date.now();
    if (!last) { V.push({ t: old ? now : (d.created || now), at: now, h: h, add: {}, rem: {}, base: 1 }); return; }
    if (last.h === h) return;
    var a = old ? listMap(old) : {}, b = listMap(d);
    if (!gamesOn(d, last.t)) {
      fold(last, a, b); last.h = h; last.at = now;
      var prev = V[V.length - 2];
      if (prev && prev.h === h && !Object.keys(last.add).length && !Object.keys(last.rem).length) V.pop();
      return;
    }
    var nv = { t: now, at: now, h: h, add: {}, rem: {} }; fold(nv, a, b); V.push(nv);
    if (V.length > MAXV) d.vers = V.slice(-MAXV);
  }
  function current(d) {
    var h = hash(d), V = Array.isArray(d.vers) ? d.vers : (d.vers = []), last = V[V.length - 1], now = Date.now();
    if (last && last.h === h) return last.t;
    var nv = { t: now, at: now, h: h, add: {}, rem: {}, base: last ? 0 : 1, off: last ? 1 : 0 };
    V.push(nv); return nv.t;
  }
  function record(id, g) {
    if (!window.TTDecks || !id) return false;
    var all = TTDecks.list(), i = -1;
    for (var k = 0; k < all.length; k++) if (all[k].id === id) { i = k; break; }
    if (i < 0) return false;
    var d = all[i], now = Date.now();
    if (g.id && (d.games || []).some(function (x) { return x.id === g.id; })) return false;
    var game = { id: g.id || ('g' + now.toString(36) + Math.random().toString(36).slice(2, 6)), t: now, r: g.r, m: g.m || 'ai', lvl: g.lvl || '', opp: String(g.opp || '').slice(0, 120), tn: +g.tn || 0, f: g.f ? 1 : 0, v: g.v && (d.vers || []).some(function (x) { return x.t === g.v; }) ? g.v : current(d) };
    d.games = (Array.isArray(d.games) ? d.games : []).concat([game]).slice(-MAXG);
    d.lt = now;
    all[i] = d;
    return TTDecks.save(all);
  }
  function summary(d, pick) {
    var V = (d.vers || []).slice(), G = (d.games || []).filter(function (g) { return !pick || pick(g); }), by = {};
    V.forEach(function (v) { by[v.t] = { v: v, games: [] }; });
    G.forEach(function (g) { if (by[g.v]) by[g.v].games.push(g); });
    return V.map(function (v) {
      var x = by[v.t], gs = x.games, w = 0, l = 0, dr = 0, tw = 0, nw = 0, tn = 0, nt = 0;
      gs.forEach(function (g) { if (g.r === 'w') { w++; if (g.tn) { tw += g.tn; nw++; } } else if (g.r === 'l') l++; else dr++; if (g.tn) { tn += g.tn; nt++; } });
      return { t: v.t, at: v.at || v.t, h: v.h, add: v.add || {}, rem: v.rem || {}, base: !!v.base, off: !!v.off, games: gs, n: gs.length, w: w, l: l, d: dr, rate: gs.length ? w / gs.length : null, turns: nt ? tn / nt : null, winTurn: nw ? tw / nw : null };
    });
  }
  window.TTGames = { key: key, hash: hash, track: track, merge: merge, current: current, record: record, summary: summary };
})();
