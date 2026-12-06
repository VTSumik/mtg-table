/* Noctem Tabletop sign-in. Google says who you are, our Worker gives back a session, and this file
   keeps that session on this device. Pages use it through window.TTAccount:
     TTAccount.ready        promise, resolves when the page knows whether you're signed in
     TTAccount.user()       { id, handle, name, picture, studio } or null
     TTAccount.api(method, path, body)   calls the Worker with your session
     TTAccount.mount(slot)  puts the account pill (or a Google button) into the page header
     TTAccount.publish(data, decks)  uploads photos, then publishes the profile online
   Nothing here ever stores an email address. */
(function () {
  'use strict';
  // ↓↓ The two settings. Change API to your Worker's address once it's deployed.
  var API = 'https://tabletop-api.noctem.workers.dev';
  var CLIENT_ID = '49206504301-kmhmhrc24dbt4tb22ah6lk3v2vg59bo7.apps.googleusercontent.com';
  // Shown only to studio members (the Worker decides who that is).
  var STUDIO_LINKS = [
    { href: 'https://noctemstudios.com/', icon: 'pen', label: 'Writing room', sub: 'Noctem Studios' },
    { href: 'https://noctemstudios.com/', icon: 'server', label: 'Server panel', sub: 'Noctem Studios' }
  ];

  var KEY = 'tt.session', sess = null;
  try { sess = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
  function save(s) { sess = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) { } }
  function user() { return sess && sess.user || null; }

  function api(method, path, body, raw) {
    var h = {};
    if (sess && sess.token) h.Authorization = 'Bearer ' + sess.token;
    if (body != null && !raw) h['Content-Type'] = 'application/json';
    if (raw) h['Content-Type'] = body.type;
    return fetch(API + path, { method: method, headers: h, body: body == null ? undefined : raw ? body : (typeof body === 'string' ? body : JSON.stringify(body)) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401 && sess) { save(null); remount(); }
          if (!r.ok) { var e = new Error(j.error || ('Server said ' + r.status)); e.status = r.status; throw e; }
          return j;
        });
      });
  }

  /* ---- Google button ---- */
  var gsi = null;
  function loadGsi() {
    if (gsi) return gsi;
    gsi = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () {
        google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onGoogle, auto_select: false, cancel_on_tap_outside: true, use_fedcm_for_prompt: true });
        res();
      };
      s.onerror = function () { rej(new Error('Couldn’t reach Google')); };
      document.head.appendChild(s);
    });
    return gsi;
  }
  function onGoogle(resp) {
    api('POST', '/auth/google', { credential: resp.credential }).then(function (j) {
      save({ token: j.token, user: j.user });
      remount();
      document.dispatchEvent(new CustomEvent('tt-account', { detail: j.user }));
    }).catch(function (e) { toast('Sign-in failed: ' + e.message); });
  }

  /* ---- header pill ---- */
  var slotEl = null;
  function mount(slot) {
    slotEl = typeof slot === 'string' ? document.querySelector(slot) : slot;
    remount();
  }
  function remount() {
    if (!slotEl) return;
    if (window.NoctemAccount) NoctemAccount.unmount();
    var old = slotEl.querySelector('.tt-gbtn'); if (old) old.remove();
    var u = user();
    if (u) {
      var links = [];
      if (u.handle) links.push({ href: 'profile.html?u=' + encodeURIComponent(u.handle), icon: 'me', label: 'My profile', sub: '@' + u.handle, go: true });
      links.push({ href: 'profile-edit.html', icon: 'brush', label: 'Profile studio' });
      links.push({ href: 'decks.html', icon: 'decks', label: 'My decks' });
      if (u.studio) links = links.concat(STUDIO_LINKS);
      NoctemAccount.mount({ user: { name: u.name || u.handle || 'Player', photo: u.picture }, links: links, slot: slotEl,
        foot: 'Noctem Tabletop · unofficial Magic fan content', onSignOut: signOut });
    } else {
      var b = document.createElement('div'); b.className = 'tt-gbtn'; b.style.minHeight = '40px';
      slotEl.appendChild(b);
      loadGsi().then(function () {
        google.accounts.id.renderButton(b, { type: 'standard', theme: 'filled_black', shape: 'pill', size: 'large', text: 'signin', logo_alignment: 'left' });
      }).catch(function () { b.textContent = ''; });
    }
  }
  function signOut() {
    save(null);
    try { google.accounts.id.disableAutoSelect(); } catch (e) { }
    remount();
    document.dispatchEvent(new CustomEvent('tt-account', { detail: null }));
  }

  /* ---- publishing a profile ---- */
  function dataUrlToBlob(u) {
    var m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(u); if (!m) return null;
    var bin = atob(m[2]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: m[1] });
  }
  // Every photo still on this device (a data: URL) is uploaded and swapped for its online address.
  function uploadPhotos(obj) {
    var jobs = [];
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === 'string' && /^data:image\//.test(v)) {
          var blob = dataUrlToBlob(v);
          if (!blob) { o[k] = ''; return; }
          jobs.push(api('POST', '/photo', blob, true).then(function (j) { o[k] = j.url; }));
        } else if (v && typeof v === 'object') walk(v);
      });
    })(obj);
    return Promise.all(jobs);
  }
  function ensureHandle(ask) {
    var u = user();
    if (u.handle) return Promise.resolve(u.handle);
    return ask({ title: 'Pick your handle', body: 'Your public profile lives at …/profile.html?u=handle. 3–20 letters, numbers or _.', label: 'Handle', placeholder: 'sumiku', ok: 'Claim it' })
      .then(function (h) {
        if (h == null) throw new Error('cancelled');
        return api('PUT', '/handle', { handle: h }).then(function (j) {
          sess.user.handle = j.handle; save(sess); remount(); return j.handle;
        }).catch(function (e) {
          if (e.status === 409 || e.status === 400) { toast(e.message); return ensureHandle(ask); }
          throw e;
        });
      });
  }
  function publish(data, decks, ask) {
    return ensureHandle(ask).then(function (handle) {
      return uploadPhotos(data).then(function () {
        var copy = JSON.parse(JSON.stringify(data));
        copy.decks = (decks || []).map(function (d) { var x = Object.assign({}, d); delete x.href; return x; });
        return api('PUT', '/profile', copy).then(function () { return handle; });
      });
    });
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:500;max-width:min(440px,calc(100vw - 32px));padding:11px 16px;border-radius:12px;background:#151217;border:1px solid #241f28;color:#ece7e2;font:13px Inter,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.5)';
    t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4000);
  }

  // Refresh what we know (handle, studio) once per page; a dead session signs you out quietly.
  var ready = sess ? api('GET', '/me').then(function (j) {
    sess.user.handle = j.handle; sess.user.studio = !!j.studio; save(sess); remount(); return user();
  }).catch(function () { return user(); }) : Promise.resolve(null);

  window.TTAccount = { API: API, ready: ready, user: user, api: api, mount: mount, signOut: signOut, publish: publish };
})();
