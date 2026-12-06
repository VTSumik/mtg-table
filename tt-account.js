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
      if (u.studio && Array.isArray(u.links)) links = links.concat(u.links);
      NoctemAccount.mount({ user: { name: u.handle || u.name || 'Player', email: u.handle ? 'Noctem Tabletop player' : '', photo: u.picture }, links: links, slot: slotEl,
        foot: 'Noctem Tabletop · unofficial Magic fan content', onSignOut: signOut });
    } else {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-gbtn btn btn-line';
      b.style.cssText = 'height:40px;padding:0 18px;font-size:13px;cursor:pointer';
      b.textContent = 'Sign in'; b.onclick = panel;
      slotEl.appendChild(b);
    }
  }
  /* the sign-in panel: plain Noctem look, Google's button inside it */
  var PCSS = '.tt-sg{position:fixed;inset:0;z-index:600;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,3,8,.72);backdrop-filter:blur(8px);animation:ttsgF .2s ease both}' +
    '.tt-sg-card{position:relative;width:min(400px,100%);padding:34px 30px 22px;border-radius:22px;background:rgba(14,13,20,.98);border:1px solid rgba(237,232,220,.1);color:#ede8dc;font-family:Inter,system-ui,sans-serif;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px rgba(112,0,255,.16);animation:ttsgU .3s cubic-bezier(.22,1,.36,1) both}' +
    '.tt-sg-card .ey{font:700 11px/1 Inter,sans-serif;letter-spacing:.28em;color:#b4a3ff}' +
    '.tt-sg-card h2{margin:12px 0 8px;font:800 26px/1.15 Montserrat,Inter,sans-serif}' +
    '.tt-sg-card p{margin:0 0 22px;font-size:13.5px;line-height:1.55;color:#a39cb2}' +
    '.tt-sg-g{display:flex;justify-content:center;min-height:44px}' +
    '.tt-sg-x{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:none;color:#8a8798;font-size:20px;cursor:pointer}.tt-sg-x:hover{color:#ede8dc;background:rgba(255,255,255,.05)}' +
    '.tt-sg-foot{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:22px;padding-top:14px;border-top:1px solid rgba(237,232,220,.08);font-size:11.5px;color:#6d6a7c}' +
    '.tt-sg-foot svg{width:14px;height:14px;flex:none}' +
    '@keyframes ttsgF{from{opacity:0}}@keyframes ttsgU{from{opacity:0;transform:translateY(10px) scale(.98)}}';
  function panel() {
    if (document.querySelector('.tt-sg')) return;
    if (!document.getElementById('tt-sg-css')) { var st = document.createElement('style'); st.id = 'tt-sg-css'; st.textContent = PCSS; document.head.appendChild(st); }
    var w = document.createElement('div'); w.className = 'tt-sg';
    w.innerHTML = '<div class="tt-sg-card" role="dialog" aria-label="Sign in"><button class="tt-sg-x" aria-label="Close">×</button>' +
      '<div class="ey">NOCTEM TABLETOP</div><h2>Sign in</h2>' +
      '<p>Save your profile online and share it with a link. Free, and we never see your password.</p>' +
      '<div class="tt-sg-g">Loading…</div>' +
      '<div class="tt-sg-foot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>' +
      '<span>Sign-in by Google · secured by Cloudflare</span></div></div>';
    document.body.appendChild(w);
    function close() { w.remove(); document.removeEventListener('keydown', esc); document.removeEventListener('tt-account', close); }
    function esc(e) { if (e.key === 'Escape') close(); }
    w.querySelector('.tt-sg-x').onclick = close;
    w.addEventListener('pointerdown', function (e) { if (e.target === w) close(); });
    document.addEventListener('keydown', esc);
    document.addEventListener('tt-account', close);
    var g = w.querySelector('.tt-sg-g');
    loadGsi().then(function () {
      g.textContent = '';
      google.accounts.id.renderButton(g, { type: 'standard', theme: 'filled_black', shape: 'pill', size: 'large', text: 'continue_with', width: 280 });
    }).catch(function () { g.textContent = 'Couldn’t reach Google. Check your connection and try again.'; });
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
    sess.user.handle = j.handle; sess.user.studio = !!j.studio; sess.user.links = j.links || []; save(sess); remount(); return user();
  }).catch(function () { return user(); }) : Promise.resolve(null);

  window.TTAccount = { API: API, ready: ready, user: user, api: api, mount: mount, signIn: panel, signOut: signOut, publish: publish };
})();
