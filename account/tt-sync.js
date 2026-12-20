(function () {
  'use strict';
  var META = 'tt.decksync';
  var ls = window.localStorage, rawSet = ls.setItem.bind(ls), rawGet = ls.getItem.bind(ls);
  var D = window.TTDecks;
  var CACHES = ['tt.sfc.v1', 'tt.imgc', 'tt.tokimg2', 'tt.tokimg3', 'tt.sets2', 'tt-artmap', 'tt-tokart', 'tt.rkart'];
  function put(k, v) {
    try { rawSet(k, v); return true; } catch (e) { }
    CACHES.forEach(function (c) { try { ls.removeItem(c); } catch (x) { } });
    try { rawSet(k, v); return true; } catch (e) { return false; }
  }
  var DEV = (function () { var v = ''; try { v = rawGet('tt.dev') || ''; } catch (e) { } if (!/^[a-z0-9]{8,20}$/.test(v)) { v = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4); put('tt.dev', v); } return v; })();

  var memo = null, stuck = false;
  function fill(m) { m = m || {}; m.sent = m.sent || {}; m.base = m.base || {}; m.tomb = m.tomb || {}; return m; }
  function meta() {
    if (stuck && memo) return fill(JSON.parse(memo));
    var m = null; try { m = JSON.parse(rawGet(META) || 'null'); } catch (e) { } return fill(m);
  }
  function saveMeta(m) { memo = JSON.stringify(m); stuck = !put(META, memo); }
  function upd(fn) { var m = meta(); fn(m); saveMeta(m); return m; }
  function lock(fn) { try { if (navigator.locks && navigator.locks.request) return navigator.locks.request('tt-decksync', fn); } catch (e) { } return Promise.resolve().then(fn); }
  function cur(id) { var d = null; decks().forEach(function (x) { if (x && x.id === id) d = x; }); return d; }
  function decks() { return D ? D.list() : []; }
  function at(d) { return Math.max(+(d && d.at) || 1, +(d && d.lt) || 0); }
  function okId(id) { return /^[A-Za-z0-9_-]{1,64}$/.test(id || ''); }
  function writeLocal(arr) { if (D) D.save(arr, { quiet: true }); }

  if (D) D.onChange(function (kind, info) {
    if (kind !== 'saved' || !info) return;
    var ids = {}, m = meta();
    (info.now || []).forEach(function (d) { if (d && d.id) { ids[d.id] = 1; delete m.tomb[d.id]; } });
    (info.prev || []).forEach(function (d) { if (d && d.id && !ids[d.id] && (m.base[d.id] || m.sent[d.id])) m.tomb[d.id] = Date.now(); });
    saveMeta(m); soon();
  });

  function signedIn() { return window.TTAccount && TTAccount.user(); }
  var timer = 0, busy = false, again = false, dirtyPage = false;
  function soon() { clearTimeout(timer); timer = setTimeout(push, 1500); }

  function push() {
    if (!signedIn()) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); }
    busy = true;
    return lock(function () {
      var m0 = meta(), jobs = [];
      decks().forEach(function (d) {
        if (!d || !okId(d.id) || (m0.sent[d.id] || 0) >= at(d)) return;
        var id = d.id;
        jobs.push(function () {
          var m = meta(), d1 = cur(id);
          if (!d1 || (m.sent[id] || 0) >= at(d1)) return;
          var t = at(d1);
          return TTAccount.api('PUT', '/decks/' + id, { at: +d1.at || t, base: m.base[id] || 0, data: Object.assign({}, D ? D.forServer(d1) : d1, { _dev: DEV }) })
            .then(function (j) { upd(function (x) { x.sent[id] = t; x.base[id] = j.ver; }); })
            .catch(function (e) { return trouble(e, id, d1); });
        });
      });
      Object.keys(m0.tomb).forEach(function (id) {
        if (!okId(id)) { upd(function (x) { delete x.tomb[id]; }); return; }
        jobs.push(function () {
          var m = meta();
          if (!m.tomb[id]) return;
          return TTAccount.api('DELETE', '/decks/' + id + '?at=' + m.tomb[id] + '&base=' + (m.base[id] || 0))
            .then(function (j) { upd(function (x) { delete x.tomb[id]; x.base[id] = j.ver; }); })
            .catch(function (e) { return trouble(e, id, null); });
        });
      });
      return jobs.reduce(function (p, f) { return p.then(f); }, Promise.resolve());
    }).then(function () {
      busy = false; finish();
      if (again) { again = false; return push(); }
    }, function () { busy = false; });
  }
  function trouble(e, id, mine) {
    if (e.status === 409 && e.body && e.body.conflict) return conflict(id, mine, e.body.server);
    if (e.status === 413 || e.status === 409) { upd(function (x) { x.sent[id] = mine ? at(mine) : 0; delete x.tomb[id]; }); note(e.message); }
  }

  function pull() {
    if (!signedIn()) return Promise.resolve();
    return lock(function () { return TTAccount.api('GET', '/decks?list=1').then(function (j) {
      var rows = j.decks || [];
      if (!j.list) return rows;
      var m0 = meta(), have = {}; decks().forEach(function (d) { if (d && d.id) have[d.id] = 1; });
      var gone = function (r) { return !r.deleted && !have[r.id] && !m0.tomb[r.id]; };
      var need = rows.filter(function (r) { return !r.deleted && (r.ver !== m0.base[r.id] || gone(r)); }).map(function (r) { return r.id; }), got = {}, chain = Promise.resolve();
      for (var i = 0; i < need.length; i += 25) (function (ids) {
        chain = chain.then(function () { return TTAccount.api('GET', '/decks?ids=' + ids.join(',')); }).then(function (k) { (k.decks || []).forEach(function (r) { got[r.id] = r; }); }, function () { });
      })(need.slice(i, i + 25));
      return chain.then(function () { return rows.map(function (r) { return r.deleted || (r.ver === m0.base[r.id] && !gone(r)) ? r : got[r.id] || null; }).filter(Boolean); });
    }).then(function (rows) {
      var j = { decks: rows }, m = meta(), byId = {}, asks = [];
      decks().forEach(function (d) { if (d && d.id) byId[d.id] = d; });
      (j.decks || []).forEach(function (r) {
        if (r.ver === m.base[r.id] && (byId[r.id] || r.deleted || m.tomb[r.id] || !r.data)) return;
        var mine = byId[r.id], changedHere = mine ? at(mine) > (m.sent[r.id] || 0) : !!m.tomb[r.id];
        if (!mine && !m.tomb[r.id]) { if (!r.deleted) { byId[r.id] = r.data; dirtyPage = true; m.sent[r.id] = at(r.data); } m.base[r.id] = r.ver; return; }
        if (!changedHere) {
          if (r.deleted) { delete byId[r.id]; dirtyPage = true; } else { byId[r.id] = r.data; dirtyPage = true; m.sent[r.id] = at(r.data); }
          m.base[r.id] = r.ver; return;
        }
        if (r.deleted && !mine) { delete m.tomb[r.id]; m.base[r.id] = r.ver; return; }
        asks.push([r.id, mine || null, r]);
      });
      writeLocal(Object.keys(byId).map(function (k) { return byId[k]; }));
      saveMeta(m);
      return asks.reduce(function (p, a) { return p.then(function () { return conflict(a[0], cur(a[0]) || a[1], a[2]); }); }, Promise.resolve());
    }); }).then(push).catch(function () { });
  }

  var UI = { _dev: 1, at: 1, view: 1, sort: 1, group: 1, showTags: 1, showPrice: 1, sLegal: 1, priceAt: 1, autoTags: 1, mull: 1 };
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function slim(e) { var c = (e && e.card) || {}; return [c.name || (e && (e.asked || e.name)) || '', +(e && (e.qty || e.q)) || 1, (e && e.section) || '', !!(e && e.foil), c.set || '', c.collector_number || '']; }
  function core(d) { var o = {}; Object.keys(d || {}).forEach(function (k) { if (!UI[k]) o[k] = k === 'cards' ? (d.cards || []).map(slim) : d[k]; }); return canon(o); }
  function count(d) { var n = 0; (d && d.cards || []).forEach(function (e) { n += slim(e)[1]; }); return n; }
  function ago(t) { var s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; }

  var tries = {};
  function conflict(id, mine, server) {
    var t = tries[id] = tries[id] || [];
    t.push(Date.now()); while (t.length && t[0] < Date.now() - 60000) t.shift();
    if (t.length > 3) { note('“' + ((mine && mine.name) || 'A deck') + '” could not sync. Reload the page to try again.'); return Promise.resolve(); }
    if (mine) mine = cur(id) || mine;
    if (mine && server && !server.deleted && server.data && (server.data._dev === DEV || core(mine) === core(server.data))) {
      var arr0 = decks().filter(function (d) { return d && d.id !== id; }), useMine = at(mine) >= at(server.data);
      if (useMine) arr0.push(mine); else { arr0.push(server.data); dirtyPage = true; }
      writeLocal(arr0);
      upd(function (x) { x.base[id] = server.ver; x.sent[id] = useMine ? 0 : at(server.data); });
      again = true; return Promise.resolve();
    }
    var name = (mine && mine.name) || (server && server.data && server.data.name) || 'A deck';
    var body = !mine ? 'You deleted it here, but it was edited on another device.'
      : server.deleted || !server.data ? 'You edited it here, but it was deleted on another device.'
      : 'It was edited here and on another device, and the two versions differ. Here: ' + count(mine) + ' cards, edited ' + ago(at(mine)) + '. Other device: ' + count(server.data) + ' cards, edited ' + ago(at(server.data)) + '.';
    var other = server.deleted || !server.data ? 'Delete it' : 'Use the other version';
    var keep = mine ? 'Keep this one' : 'Delete it anyway';
    return ask('“' + name + '” changed in two places', body, other, keep).then(function (keepMine) {
      var arr = decks().filter(function (d) { return d && d.id !== id; }), now = mine ? cur(id) || mine : null;
      if (keepMine) { if (now) arr.push(now); }
      else { if (server.data && !server.deleted) arr.push(server.data); dirtyPage = true; }
      writeLocal(arr);
      upd(function (x) {
        x.base[id] = server.ver;
        if (keepMine) { if (now) x.sent[id] = 0; else x.tomb[id] = Date.now(); }
        else { delete x.tomb[id]; if (server.data && !server.deleted) x.sent[id] = at(server.data); }
      });
      again = true;
    });
  }

  function finish() {
    if (!dirtyPage) return; dirtyPage = false;
    document.dispatchEvent(new CustomEvent('tt-decks-synced'));
    if (/\/decks(\.html)?$/.test(location.pathname) && !document.querySelector('.tt-sy')) location.reload();
  }

  var CSS = '.tt-sy{position:fixed;inset:0;z-index:650;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,3,8,.72);backdrop-filter:blur(8px)}' +
    '.tt-sy-c{width:min(420px,100%);padding:26px 24px 20px;border-radius:20px;background:#0e0d14;border:1px solid rgba(237,232,220,.1);color:#ede8dc;font-family:Inter,system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.6)}' +
    '.tt-sy-c h3{margin:0 0 8px;font:800 19px/1.25 Montserrat,Inter,sans-serif}.tt-sy-c p{margin:0 0 20px;font-size:13.5px;line-height:1.55;color:#a39cb2}' +
    '.tt-sy-r{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.tt-sy-r button{height:40px;padding:0 16px;border-radius:11px;border:1px solid rgba(237,232,220,.14);background:none;color:#ede8dc;font:600 13px Inter,sans-serif;cursor:pointer}' +
    '.tt-sy-r button.main{background:linear-gradient(180deg,#8a2bff,#7000ff);border-color:transparent;color:#fff}' +
    '@media (max-width:640px){.tt-sy{align-items:flex-end;padding:0}.tt-sy-c{width:100%;border-radius:20px 20px 0 0;border-bottom:0;padding:24px 20px calc(20px + env(safe-area-inset-bottom,0px))}.tt-sy-r button{height:46px;flex:1 1 auto}}';
  function ask(title, body, a, b) {
    return new Promise(function (res) {
      if (!document.getElementById('tt-sy-css')) { var s = document.createElement('style'); s.id = 'tt-sy-css'; s.textContent = CSS; document.head.appendChild(s); }
      var w = document.createElement('div'); w.className = 'tt-sy';
      w.innerHTML = '<div class="tt-sy-c" role="alertdialog"><h3></h3><p></p><div class="tt-sy-r"><button data-a></button><button class="main" data-b></button></div></div>';
      w.querySelector('h3').textContent = title; w.querySelector('p').textContent = body;
      w.querySelector('[data-a]').textContent = a; w.querySelector('[data-b]').textContent = b;
      w.querySelector('[data-a]').onclick = function () { w.remove(); res(false); };
      w.querySelector('[data-b]').onclick = function () { w.remove(); res(true); };
      (document.body || document.documentElement).appendChild(w);
    });
  }
  var shown = false;
  function note(msg) {
    if (shown) return; shown = true;
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + var(--tt-tabs-h,0px));transform:translateX(-50%);z-index:700;max-width:min(440px,calc(100vw - 32px));padding:11px 16px;border-radius:12px;background:#151226;border:1px solid rgba(209,188,255,.28);color:#ede8dc;font:13px Inter,sans-serif';
    t.textContent = 'Deck sync: ' + msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }

  var LP = 'tt.libprefs', lpTimer = null;
  function lpGet() { var o = null; try { o = JSON.parse(rawGet(LP) || 'null'); } catch (e) { } o = o || {}; o.value = o.value && typeof o.value === 'object' ? o.value : {}; o.at = +o.at || 0; o.sent = +o.sent || 0; return o; }
  function lpSave(o) { put(LP, JSON.stringify(o)); }
  function lpEmit() { try { document.dispatchEvent(new CustomEvent('tt-libprefs')); } catch (e) { } }
  function lpTake(j) { var o = lpGet(); if (j && j.value && +j.at > o.at) { o.value = j.value; o.at = +j.at; o.sent = +j.at; lpSave(o); lpEmit(); return true; } return false; }
  function lpPush() {
    if (!signedIn()) return Promise.resolve();
    var o = lpGet(); if (!o.at || o.sent >= o.at) return Promise.resolve();
    var t = o.at;
    return TTAccount.api('PUT', '/prefs/library', { at: t, value: o.value }).then(function (j) { if (!lpTake(j)) { var n = lpGet(); n.sent = Math.max(n.sent, t); lpSave(n); } }, function () { });
  }
  function lpPull() {
    if (!signedIn()) return Promise.resolve();
    return TTAccount.api('GET', '/prefs/library').then(function (j) { if (!lpTake(j)) return lpPush(); }, function () { });
  }
  window.TTLibPrefs = {
    get: function () { return lpGet().value; },
    set: function (v) { var o = lpGet(); o.value = v || {}; o.at = Math.max(Date.now(), o.at + 1); lpSave(o); clearTimeout(lpTimer); lpTimer = setTimeout(lpPush, 1500); }
  };

  function start() {

    var h = document.querySelector('header.top, header.tt-top, body > header');
    if (h && window.TTAccount && !h.querySelector('.acct,.nx-acct,.tt-gbtn')) {
      var slot = document.createElement('span'); slot.className = 'acct'; slot.style.cssText = 'margin-left:auto;display:flex;align-items:center';
      h.appendChild(slot); TTAccount.mount(slot);
    }
    var go = function () { return (D ? D.ready : Promise.resolve()).then(pull).then(lpPull); };
    if (window.TTAccount) TTAccount.ready.then(go);
    document.addEventListener('tt-account', function (e) { if (e.detail) go(); });
    addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); push(); } if (lpTimer) { clearTimeout(lpTimer); lpPush(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.TTSync = { pull: pull, push: push };
})();
