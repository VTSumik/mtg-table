/* Noctem Tabletop deck sync. Load it in <head> after tt-account.js, before the page's own scripts.
   The page keeps saving decks to this device exactly as before ('tt.decks'); this file watches those
   saves and copies them to your account, and on load brings in decks changed on your other devices.

   Every deck on the server has a version number. A device always says which version its edit started
   from; if the server has moved on (you edited the deck somewhere else first), nothing is overwritten:
   you're asked which version to keep. Deleting works the same way. Signed out, nothing leaves the device. */
(function () {
  'use strict';
  var KEY = 'tt.decks', META = 'tt.decksync';
  var ls = window.localStorage, rawSet = ls.setItem.bind(ls), rawGet = ls.getItem.bind(ls);
  // sent: last edit time the server has from this device · base: server version this copy came from · tomb: decks deleted here
  function meta() { var m = null; try { m = JSON.parse(rawGet(META) || 'null'); } catch (e) { } m = m || {}; m.sent = m.sent || {}; m.base = m.base || {}; m.tomb = m.tomb || {}; return m; }
  function saveMeta(m) { try { rawSet(META, JSON.stringify(m)); } catch (e) { } }
  function list(v) { try { var a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function at(d) { return +(d && d.at) || 1; }
  function okId(id) { return /^[A-Za-z0-9_-]{1,64}$/.test(id || ''); }
  function writeLocal(arr) { arr.sort(function (a, b) { return at(b) - at(a); }); rawSet(KEY, JSON.stringify(arr)); last = arr; }

  // Watch every save the page makes. Decks that vanished were deleted here: remember when.
  var last = list(rawGet(KEY));
  Storage.prototype.setItem = (function (orig) {
    return function (k, v) {
      var r = orig.apply(this, arguments);
      if (this === ls && k === KEY) {
        var now = list(v), ids = {}, m = meta();
        now.forEach(function (d) { if (d && d.id) { ids[d.id] = 1; delete m.tomb[d.id]; } });
        last.forEach(function (d) { if (d && d.id && !ids[d.id] && (m.base[d.id] || m.sent[d.id])) m.tomb[d.id] = Date.now(); });
        saveMeta(m); last = now; soon();
      }
      return r;
    };
  })(Storage.prototype.setItem);

  function signedIn() { return window.TTAccount && TTAccount.user(); }
  var timer = 0, busy = false, again = false, dirtyPage = false;
  function soon() { clearTimeout(timer); timer = setTimeout(push, 1500); }

  // Send edits the server doesn't have yet, one at a time so a question never stacks on another.
  function push() {
    if (!signedIn()) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); }
    busy = true;
    var m = meta(), jobs = [];
    list(rawGet(KEY)).forEach(function (d) {
      if (!d || !okId(d.id) || (m.sent[d.id] || 0) >= at(d)) return;
      jobs.push(function () {
        var t = at(d);
        return TTAccount.api('PUT', '/decks/' + d.id, { at: t, base: m.base[d.id] || 0, data: d })
          .then(function (j) { m.sent[d.id] = t; m.base[d.id] = j.ver; saveMeta(m); })
          .catch(function (e) { return trouble(e, d.id, d, m); });
      });
    });
    Object.keys(m.tomb).forEach(function (id) {
      if (!okId(id)) { delete m.tomb[id]; return; }
      jobs.push(function () {
        return TTAccount.api('DELETE', '/decks/' + id + '?at=' + m.tomb[id] + '&base=' + (m.base[id] || 0))
          .then(function (j) { delete m.tomb[id]; m.base[id] = j.ver; saveMeta(m); })
          .catch(function (e) { return trouble(e, id, null, m); });
      });
    });
    return jobs.reduce(function (p, f) { return p.then(f); }, Promise.resolve()).then(function () {
      saveMeta(m); busy = false; finish();
      if (again) { again = false; return push(); }
    });
  }
  function trouble(e, id, mine, m) {
    if (e.status === 409 && e.body && e.body.conflict) return conflict(id, mine, e.body.server, m);
    if (e.status === 413 || e.status === 409) { m.sent[id] = mine ? at(mine) : 0; delete m.tomb[id]; note(e.message); }
  }

  // Bring in decks changed on other devices. A deck changed both here and there gets a question.
  function pull() {
    if (!signedIn()) return Promise.resolve();
    return TTAccount.api('GET', '/decks').then(function (j) {
      var m = meta(), byId = {}, asks = [];
      list(rawGet(KEY)).forEach(function (d) { if (d && d.id) byId[d.id] = d; });
      (j.decks || []).forEach(function (r) {
        if (r.ver === m.base[r.id]) return;                      // nothing new over there
        var mine = byId[r.id], changedHere = mine ? at(mine) > (m.sent[r.id] || 0) : !!m.tomb[r.id];
        if (!mine && !m.tomb[r.id]) { if (!r.deleted) { byId[r.id] = r.data; dirtyPage = true; m.sent[r.id] = at(r.data); } m.base[r.id] = r.ver; return; }
        if (!changedHere) {
          if (r.deleted) { delete byId[r.id]; dirtyPage = true; } else { byId[r.id] = r.data; dirtyPage = true; m.sent[r.id] = at(r.data); }
          m.base[r.id] = r.ver; return;
        }
        if (r.deleted && !mine) { delete m.tomb[r.id]; m.base[r.id] = r.ver; return; }  // deleted in both places
        asks.push([r.id, mine || null, r]);
      });
      writeLocal(Object.keys(byId).map(function (k) { return byId[k]; }));
      saveMeta(m);
      return asks.reduce(function (p, a) { return p.then(function () { return conflict(a[0], a[1], a[2], meta()); }); }, Promise.resolve());
    }).then(push).catch(function () { });
  }

  function conflict(id, mine, server, m) {
    var name = (mine && mine.name) || (server && server.data && server.data.name) || 'A deck';
    var body = !mine ? 'You deleted it here, but it was edited on another device.'
      : server.deleted || !server.data ? 'You edited it here, but it was deleted on another device.'
      : 'It was edited here and on another device, and the two versions differ.';
    var other = server.deleted || !server.data ? 'Delete it' : 'Use the other version';
    var keep = mine ? 'Keep this one' : 'Delete it anyway';
    return ask('“' + name + '” changed in two places', body, other, keep).then(function (keepMine) {
      var arr = list(rawGet(KEY)).filter(function (d) { return d && d.id !== id; });
      m.base[id] = server.ver;
      if (keepMine) {
        if (mine) { m.sent[id] = 0; arr.push(mine); } else m.tomb[id] = Date.now();   // sent again on the next push
      } else {
        delete m.tomb[id];
        if (server.data && !server.deleted) { arr.push(server.data); m.sent[id] = at(server.data); }
        dirtyPage = true;
      }
      writeLocal(arr); saveMeta(m); again = true;
    });
  }

  // The deck page reads decks once when it opens; reload it once to show what arrived.
  function finish() {
    if (!dirtyPage) return; dirtyPage = false;
    document.dispatchEvent(new CustomEvent('tt-decks-synced'));
    if (/decks\.html$/.test(location.pathname) && !document.querySelector('.tt-sy')) location.reload();
  }

  /* ---- small UI ---- */
  var CSS = '.tt-sy{position:fixed;inset:0;z-index:650;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,3,8,.72);backdrop-filter:blur(8px)}' +
    '.tt-sy-c{width:min(420px,100%);padding:26px 24px 20px;border-radius:20px;background:#0e0d14;border:1px solid rgba(237,232,220,.1);color:#ede8dc;font-family:Inter,system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.6)}' +
    '.tt-sy-c h3{margin:0 0 8px;font:800 19px/1.25 Montserrat,Inter,sans-serif}.tt-sy-c p{margin:0 0 20px;font-size:13.5px;line-height:1.55;color:#a39cb2}' +
    '.tt-sy-r{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.tt-sy-r button{height:40px;padding:0 16px;border-radius:11px;border:1px solid rgba(237,232,220,.14);background:none;color:#ede8dc;font:600 13px Inter,sans-serif;cursor:pointer}' +
    '.tt-sy-r button.main{background:#7c4dff;border-color:transparent;color:#fff}';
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
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:500;max-width:min(440px,calc(100vw - 32px));padding:11px 16px;border-radius:12px;background:#151217;border:1px solid #241f28;color:#ece7e2;font:13px Inter,sans-serif';
    t.textContent = 'Deck sync: ' + msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }

  function start() {
    // Put the account pill in the page header if the page has one and nothing's there yet.
    var h = document.querySelector('header.top, header.tt-top, body > header');
    if (h && window.TTAccount && !h.querySelector('.acct,.nx-acct,.tt-gbtn')) {
      var slot = document.createElement('span'); slot.className = 'acct'; slot.style.cssText = 'margin-left:auto;display:flex;align-items:center';
      h.appendChild(slot); TTAccount.mount(slot);
    }
    if (window.TTAccount) TTAccount.ready.then(pull);
    document.addEventListener('tt-account', function (e) { if (e.detail) pull(); });
    addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); push(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.TTSync = { pull: pull, push: push };
})();
