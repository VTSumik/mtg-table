/* Noctem Tabletop deck sync. Load it in <head> after tt-account.js, before the page's own scripts.
   The page keeps saving decks to this device exactly as before ('tt.decks'); this file watches those
   saves and copies them to your account, and on load pulls in decks edited on your other devices.
   Rules: the newest edit of a deck wins. Deleting a deck leaves a marker so other devices delete it
   too, instead of uploading it again. Signed out, nothing leaves this device. */
(function () {
  'use strict';
  var KEY = 'tt.decks', META = 'tt.decksync';
  var ls = window.localStorage, rawSet = ls.setItem.bind(ls), rawGet = ls.getItem.bind(ls);
  function meta() { try { var m = JSON.parse(rawGet(META) || 'null'); if (m && m.sent && m.tomb) return m; } catch (e) { } return { sent: {}, tomb: {} }; }
  function saveMeta(m) { try { rawSet(META, JSON.stringify(m)); } catch (e) { } }
  function list(v) { try { var a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function at(d) { return +(d && d.at) || 1; }

  // Watch every save the page makes. Decks that vanished were deleted here: remember when.
  var last = list(rawGet(KEY));
  Storage.prototype.setItem = (function (orig) {
    return function (k, v) {
      var r = orig.apply(this, arguments);
      if (this === ls && k === KEY) {
        var now = list(v), ids = {}, m = meta();
        now.forEach(function (d) { if (d && d.id) { ids[d.id] = 1; delete m.tomb[d.id]; } });
        last.forEach(function (d) { if (d && d.id && !ids[d.id]) m.tomb[d.id] = Date.now(); });
        saveMeta(m); last = now; soon();
      }
      return r;
    };
  })(Storage.prototype.setItem);

  function signedIn() { return window.TTAccount && TTAccount.user(); }
  var timer = 0, busy = false, again = false;
  function soon() { clearTimeout(timer); timer = setTimeout(push, 1500); }

  // Send anything newer than what the server last got from this device.
  function push() {
    if (!signedIn()) return;
    if (busy) { again = true; return; }
    busy = true;
    var m = meta(), jobs = [];
    list(rawGet(KEY)).forEach(function (d) {
      if (!d || !d.id || !/^[A-Za-z0-9_-]{1,64}$/.test(d.id)) return;
      var t = at(d); if (m.sent[d.id] >= t) return;
      jobs.push(TTAccount.api('PUT', '/decks/' + d.id, { at: t, data: d }).then(function () { m.sent[d.id] = t; })
        .catch(function (e) { if (e.status === 413 || e.status === 409) { m.sent[d.id] = t; note(e.message); } }));
    });
    Object.keys(m.tomb).forEach(function (id) {
      var t = m.tomb[id];
      jobs.push(TTAccount.api('DELETE', '/decks/' + encodeURIComponent(id) + '?at=' + t).then(function () { delete m.tomb[id]; delete m.sent[id]; }).catch(function () { }));
    });
    Promise.all(jobs).then(function () { saveMeta(m); busy = false; if (again) { again = false; push(); } });
  }

  // Bring in what changed elsewhere, then upload what only this device has.
  function pull() {
    if (!signedIn()) return Promise.resolve();
    return TTAccount.api('GET', '/decks').then(function (j) {
      var local = list(rawGet(KEY)), byId = {}, m = meta(), changed = false;
      local.forEach(function (d) { if (d && d.id) byId[d.id] = d; });
      (j.decks || []).forEach(function (r) {
        var mine = byId[r.id];
        if (r.deleted) {
          if (mine && at(mine) <= r.at) { delete byId[r.id]; changed = true; }
          delete m.tomb[r.id]; m.sent[r.id] = r.at;
        } else if (!m.tomb[r.id] || m.tomb[r.id] < r.at) {
          if (!mine || at(mine) < r.at) { byId[r.id] = r.data; changed = true; delete m.tomb[r.id]; }
          if (!mine || at(mine) <= r.at) m.sent[r.id] = r.at;
        }
      });
      saveMeta(m);
      if (changed) {
        var merged = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return at(b) - at(a); });
        rawSet(KEY, JSON.stringify(merged)); last = merged;
        document.dispatchEvent(new CustomEvent('tt-decks-synced'));
        // The deck page reads decks once when it opens, so show the new ones (once per visit).
        if (/decks\.html$|\/$/.test(location.pathname) && !sessionStorage.getItem('tt.syncreload')) {
          try { sessionStorage.setItem('tt.syncreload', '1'); } catch (e) { }
          location.reload(); return;
        }
      }
      else { try { sessionStorage.removeItem('tt.syncreload'); } catch (e) { } }
      push();
    }).catch(function () { });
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
    document.addEventListener('tt-account', function (e) { if (e.detail) { try { sessionStorage.removeItem('tt.syncreload'); } catch (x) { } pull(); } });
    addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); push(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.TTSync = { pull: pull, push: push };
})();
