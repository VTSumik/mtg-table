(function () {
  'use strict';

  var API = 'https://tabletop-api.noctem.workers.dev';
  var CLIENT_ID = '49206504301-kmhmhrc24dbt4tb22ah6lk3v2vg59bo7.apps.googleusercontent.com';
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '');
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
          if (!r.ok) { var e = new Error(j.error || (j.conflict ? 'Changed on another device' : 'Server said ' + r.status)); e.status = r.status; e.body = j; throw e; }
          return j;
        });
      });
  }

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
      (j.fresh ? welcomeHandle() : Promise.resolve()).then(function () {
        document.dispatchEvent(new CustomEvent('tt-account', { detail: user() }));
      });
    }).catch(function (e) { toast('Sign-in failed: ' + e.message); });
  }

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
      if (u.handle) links.push({ href: '/u/' + encodeURIComponent(u.handle), icon: 'me', label: 'Your page', sub: '@' + u.handle });
      links.push({ href: '/profile-edit', icon: 'brush', label: 'Customize profile' });
      links.push({ href: '/decks', icon: 'decks', label: 'Your decks', sub: 'Synced to your account' });
      var fo = window.TTFriends || {}, fsub = [fo.online ? fo.online + ' online' : '', fo.requests ? fo.requests + ' request' + (fo.requests > 1 ? 's' : '') : ''].filter(Boolean).join(' · ');
      links.push({ action: function () { if (window.TTSocial) TTSocial.friends(); else location.href = '/online'; }, icon: 'friends', label: 'Friends', sub: fsub || 'Add friends, see who\u2019s online' });
      links.push({ sep: true });
      links.push({ action: changePhoto, icon: 'camera', label: 'Change photo' });
      if (u.avatar) links.push({ action: googlePhoto, icon: 'reset', label: 'Use my Google photo' });
      links.push({ action: changeName, icon: 'name', label: 'Change display name' });
      if (window.TTCursor && matchMedia('(any-pointer: fine)').matches) links.push({ action: function () { TTCursor.cycle(); }, icon: 'cursor', label: 'Cursor', sub: TTCursor.name() + ' \u00b7 tap to switch' });
      if (u.studio && Array.isArray(u.links) && u.links.length) links = links.concat([{ sep: true }], u.links);
      NoctemAccount.mount({ user: { name: u.display || u.handle || u.name || 'Player', email: u.handle ? '@' + u.handle : 'Pick a handle when you publish', photo: u.avatar || u.picture }, links: links, slot: slotEl,
        foot: 'Noctem Tabletop · unofficial Magic fan content', onSignOut: signOut });
    } else {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-gbtn btn btn-line';
      b.style.cssText = 'height:40px;padding:0 18px;font-size:13px;cursor:pointer';
      b.textContent = 'Sign in'; b.onclick = panel;
      slotEl.appendChild(b);
    }
  }

  var PCSS = '.tt-sg{position:fixed;inset:0;z-index:600;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,3,8,.72);backdrop-filter:blur(8px);animation:ttsgF .2s ease both}' +
    '.tt-sg-card{position:relative;width:min(400px,100%);padding:34px 30px 22px;border-radius:22px;background:rgba(14,13,20,.98);border:1px solid rgba(237,232,220,.1);color:#ede8dc;font-family:Inter,system-ui,sans-serif;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px rgba(112,0,255,.16);animation:ttsgU .3s cubic-bezier(.22,1,.36,1) both}' +
    '.tt-sg-card .ey{font:700 11px/1 Inter,sans-serif;letter-spacing:.28em;color:#b4a3ff}' +
    '.tt-sg-card h2{margin:12px 0 8px;font:800 26px/1.15 Montserrat,Inter,sans-serif}' +
    '.tt-sg-card p{margin:0 0 22px;font-size:13.5px;line-height:1.55;color:#a39cb2}' +
    '.tt-sg-g{display:flex;justify-content:center;min-height:44px}' +
    '.tt-sg-x{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:none;color:#8a8798;font-size:20px;cursor:pointer}.tt-sg-x:hover{color:#ede8dc;background:rgba(255,255,255,.05)}' +
    '.tt-sg-foot{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:22px;padding-top:14px;border-top:1px solid rgba(237,232,220,.08);font-size:11.5px;color:#6d6a7c}' +
    '.tt-sg-foot svg{width:14px;height:14px;flex:none}' +
    '.tt-sg-in{width:100%;box-sizing:border-box;padding:11px 13px;border-radius:11px;border:1px solid rgba(237,232,220,.12);background:#0b0a10;color:#ede8dc;font:14px Inter,sans-serif;outline:none}.tt-sg-in:focus{border-color:#8f6bff}' +
    '.tt-sg-b{height:38px;padding:0 16px;border-radius:11px;border:1px solid transparent;background:linear-gradient(180deg,#8a2bff,#7000ff);color:#fff;font:600 13px Inter,sans-serif;cursor:pointer}.tt-sg-b.ghost{background:none;border-color:rgba(237,232,220,.14);color:#ede8dc}' +
    '@media (max-width:640px){.tt-sg{align-items:flex-end;padding:0}.tt-sg-card{width:100%;border-radius:22px 22px 0 0;border-bottom:0;padding:30px 20px calc(20px + env(safe-area-inset-bottom,0px))}.tt-sg-in{font-size:16px;padding:13px}.tt-sg-b{height:46px;flex:1}.tt-sg-x{width:42px;height:42px;top:8px;right:8px}}' +
    '@keyframes ttsgF{from{opacity:0}}@keyframes ttsgU{from{opacity:0;transform:translateY(10px) scale(.98)}}';
  function panel() {
    if (document.querySelector('.tt-sg')) return;
    css();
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

  function prompt(o) {
    return new Promise(function (res) {
      css();
      var w = document.createElement('div'); w.className = 'tt-sg';
      w.innerHTML = '<div class="tt-sg-card" role="dialog" style="text-align:left">' + (o.locked ? '' : '<button class="tt-sg-x" aria-label="Close">×</button>') +
        '<h2 style="font-size:20px;margin:0 0 6px">' + esc(o.title) + '</h2>' + (o.body ? '<p style="margin-bottom:16px">' + esc(o.body) + '</p>' : '') +
        '<input class="tt-sg-in" maxlength="' + (o.max || 32) + '" placeholder="' + esc(o.placeholder || '') + '">' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">' + (o.locked ? '' : '<button class="tt-sg-b ghost" data-x>Cancel</button>') + '<button class="tt-sg-b" data-ok>' + esc(o.ok || 'Save') + '</button></div></div>';
      document.body.appendChild(w);
      var inp = w.querySelector('input'); inp.value = o.value || ''; inp.focus(); inp.select();
      function done(v) { w.remove(); res(v); }
      if (!o.locked) w.querySelector('.tt-sg-x').onclick = w.querySelector('[data-x]').onclick = function () { done(null); };
      w.querySelector('[data-ok]').onclick = function () { done(inp.value); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape' && !o.locked) done(null); });
      if (!o.locked) w.addEventListener('pointerdown', function (e) { if (e.target === w) done(null); });
    });
  }
  function changeName() {
    var u = user();
    prompt({ title: 'Display name', body: 'What other players see next to your games and decks. Your @handle stays the same.', value: u.display || '', placeholder: u.handle || 'Your name', max: 32 })
      .then(function (v) {
        if (v == null) return;
        api('PUT', '/account', { display: v }).then(function () { sess.user.display = v.trim().slice(0, 32); save(sess); remount(); toast('Display name saved'); })
          .catch(function (e) { toast('Couldn’t save: ' + e.message); });
      });
  }

  function cropper() {
    if (window.NECrop) return Promise.resolve(window.NECrop);
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = BASE + 'profile-studio.js';
      s.onload = function () { window.NECrop ? res(window.NECrop) : rej(new Error('the photo editor didn’t load')); };
      s.onerror = function () { rej(new Error('the photo editor didn’t load')); };
      document.head.appendChild(s);
    });
  }
  function fileToDataUrl(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', .9));
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('that isn’t an image')); };
      img.src = url;
    });
  }
  function dataUrlBlob(u) { var b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/jpeg' }); }
  function changePhoto() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      Promise.all([fileToDataUrl(f), cropper()]).then(function (r) {
        return r[1].open(r[0], { ratio: 1, round: true, size: 400, title: 'Adjust your photo' });
      }).then(function (res) {
        if (!res) return;
        if (!res.dataUrl) throw new Error(res.error || 'couldn’t adjust it');
        toast('Uploading…');
        return api('POST', '/photo', dataUrlBlob(res.dataUrl), true)
          .then(function (j) { return api('PUT', '/account', { avatar: j.url }).then(function () { sess.user.avatar = j.url; save(sess); remount(); toast('Photo updated'); }); });
      }).catch(function (e) { toast('Couldn’t change photo: ' + e.message); });
    };
    inp.click();
  }
  function googlePhoto() {
    api('PUT', '/account', { avatar: '' }).then(function () { sess.user.avatar = ''; save(sess); remount(); toast('Using your Google photo'); })
      .catch(function (e) { toast('Couldn’t change photo: ' + e.message); });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css() { if (!document.getElementById('tt-sg-css')) { var st = document.createElement('style'); st.id = 'tt-sg-css'; st.textContent = PCSS; document.head.appendChild(st); } }

  function signOut() {
    save(null);
    try { google.accounts.id.disableAutoSelect(); } catch (e) { }
    remount();
    document.dispatchEvent(new CustomEvent('tt-account', { detail: null }));
  }

  function dataUrlToBlob(u) {
    var m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(u); if (!m) return null;
    var bin = atob(m[2]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: m[1] });
  }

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
  function welcomeHandle(msg) {
    var u = user();
    return prompt({ locked: true, title: 'Pick your handle', body: (msg ? msg + ' ' : '') + 'This is your public name on Noctem: friends find you by it, and it shows on the ladder and your profile. 3–20 letters, numbers or _. You can change it later.', value: u.handle || '', placeholder: 'sumiku', ok: 'That’s me', max: 20 })
      .then(function (v) {
        var h = String(v || '').trim().toLowerCase();
        if (!h || h === u.handle) return u.handle;
        return api('PUT', '/handle', { handle: h }).then(function (j) {
          sess.user.handle = j.handle; save(sess); remount(); return j.handle;
        }).catch(function (e) { return welcomeHandle(e.message + '.'); });
      });
  }
  function ensureHandle(ask) {
    var u = user();
    if (u.handle) return Promise.resolve(u.handle);
    return ask({ title: 'Pick your handle', body: 'Your public profile lives at table.noctem.cc/u/handle. 3–20 letters, numbers or _.', label: 'Handle', placeholder: 'sumiku', ok: 'Claim it' })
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
    t.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + var(--tt-tabs-h,0px));transform:translateX(-50%);z-index:700;max-width:min(440px,calc(100vw - 32px));padding:11px 16px;border-radius:12px;background:#151226;border:1px solid rgba(209,188,255,.28);color:#ede8dc;font:13px Inter,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.5)';
    t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4000);
  }

  var FRT = null, frBusy = false, frShown = {}, frCounts = '';
  function activity() {
    if (window.TT_ACTIVITY) return window.TT_ACTIVITY;
    var p = /^\/u\//.test(location.pathname) ? 'profile' : (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
    if (p === 'table') {
      var st = window.MP_STATE || {};
      if (st.ranked && st.ranked.ladder) return { at: 'game-ranked', f: st.ranked.ladder };
      var ef = st.match && st.match.format, f = ef && window.TTF && TTF.fromEngine ? TTF.fromEngine(ef) : '';
      return { at: st.match && st.match.started ? 'game-online' : 'room', f: f || '' };
    }
    var map = { index: 'home', '': 'home', decks: 'decks', explore: 'explore', ranked: 'ranked', rankings: 'rankings', friends: 'friends', online: 'friends',
      play: 'play', game: 'game-ai', playtest: 'playtest', community: 'community', profile: 'profile', 'profile-edit': 'profile', help: 'help' };
    return { at: map[p] || 'home' };
  }
  var ICSS = '.tt-inv{position:fixed;right:16px;bottom:calc(16px + var(--tt-tabs-h,0px));z-index:9999;display:flex;flex-direction:column;gap:10px;max-width:min(360px,calc(100vw - 32px))}' +
    '.tt-inv .c{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;border:1px solid rgba(209,188,255,.35);background:rgba(14,12,26,.96);box-shadow:0 18px 40px -18px rgba(0,0,0,.9);color:#ece8f6;font:500 13.5px Inter,system-ui,sans-serif;animation:ttInv .25s ease-out}' +
    '.tt-inv .av{width:36px;height:36px;border-radius:50%;flex:none;background:#2a2340 center/cover;display:grid;place-items:center;font:700 12px Montserrat,sans-serif}' +
    '.tt-inv .t{flex:1;min-width:0}.tt-inv .t b{display:block;font:700 13.5px Montserrat,sans-serif}.tt-inv .t small{color:#a39cb2}' +
    '.tt-inv a.j{height:32px;padding:0 14px;border-radius:999px;background:linear-gradient(180deg,#8a2bff,#7000ff);color:#fff;font:600 13px Inter,sans-serif;display:inline-flex;align-items:center;text-decoration:none}' +
    '.tt-inv button{background:none;border:0;color:#a39cb2;font-size:18px;cursor:pointer;padding:4px}' +
    '@media (max-width:640px){.tt-inv{left:16px;max-width:none}.tt-inv a.j{height:40px;padding:0 18px}.tt-inv button{width:40px;height:40px;font-size:22px;padding:0}}' +
    '@keyframes ttInv{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}';
  function showInvites(list) {
    var page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    if (page === 'table') return;
    list.forEach(function (v) {
      if (frShown[v.id]) return; frShown[v.id] = 1;
      if (!document.getElementById('tt-inv-css')) { var s = document.createElement('style'); s.id = 'tt-inv-css'; s.textContent = ICSS; document.head.appendChild(s); }
      var b = document.querySelector('.tt-inv'); if (!b) { b = document.createElement('div'); b.className = 'tt-inv'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
      var c = document.createElement('div'); c.className = 'c';
      var av = v.avatar ? '<span class="av" style="background-image:url(\'' + esc(v.avatar) + '\')"></span>' : '<span class="av">' + esc((v.name || v.handle).slice(0, 2).toUpperCase()) + '</span>';
      c.innerHTML = av + '<div class="t"><b>' + esc(v.name) + '</b><small>invited you to a room</small></div><a class="j" href="/table?room=' + encodeURIComponent(v.code) + '">Join</a><button type="button" aria-label="Dismiss">×</button>';
      var dismiss = function () { api('POST', '/friends/dismiss', { id: v.id }).catch(function () { }); };
      c.querySelector('button').onclick = function () { c.remove(); dismiss(); };
      c.querySelector('a').addEventListener('click', function () { dismiss(); if (page === 'online') setTimeout(function () { location.reload(); }, 50); });
      b.appendChild(c);
    });
  }
  function friendsPoll() {
    if (frBusy || document.hidden || !user()) return;
    frBusy = true;
    var a = activity(), q = '?at=' + encodeURIComponent(a.at || '') + (a.f ? '&f=' + encodeURIComponent(String(a.f).toLowerCase()) : '');
    api('GET', '/friends' + q).then(function (j) {
      var bl = window.TTSocial ? TTSocial.blocked() : [], isB = function (x) { return x && bl.indexOf(String(x.handle || '').toLowerCase()) >= 0; };
      if (bl.length) {
        (j.incoming || []).filter(isB).forEach(function (x) { api('POST', '/friends/remove', { handle: x.handle }).catch(function () { }); });
        (j.invites || []).filter(isB).forEach(function (x) { api('POST', '/friends/dismiss', { id: x.id }).catch(function () { }); });
        j.incoming = (j.incoming || []).filter(function (x) { return !isB(x); }); j.invites = (j.invites || []).filter(function (x) { return !isB(x); });
      }
      window.TTFriends.data = j;
      try { window.dispatchEvent(new CustomEvent('tt-friends', { detail: j })); } catch (e) { }
      showInvites(j.invites || []);
      var on = (j.friends || []).filter(function (f) { return f.online; }).length, req = (j.incoming || []).length, k = on + '/' + req;
      if (k !== frCounts) { frCounts = k; window.TTFriends.online = on; window.TTFriends.requests = req; remount(); }
    }).catch(function () { }).then(function () { frBusy = false; });
  }
  window.TTFriends = { data: null, online: 0, requests: 0, refresh: friendsPoll };
  function friendsStart() { if (FRT) return; setTimeout(friendsPoll, 800); FRT = setInterval(friendsPoll, 60000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) friendsPoll(); });
  var ready = sess ? api('GET', '/me').then(function (j) {
    sess.user.handle = j.handle; sess.user.studio = !!j.studio; sess.user.links = j.links || []; sess.user.display = j.display || ''; sess.user.avatar = j.avatar || ''; sess.user.badges = j.badges || []; save(sess); remount(); return user();
  }).catch(function () { return user(); }) : Promise.resolve(null);

  ready.then(function (u) { if (u) friendsStart(); });
  document.addEventListener('tt-account', function () { if (user()) friendsStart(); });
  (function () { if (window.TTSocial || document.getElementById('tts-js')) return; var s = document.createElement('script'); s.id = 'tts-js'; s.src = BASE.replace(/account\/$/, '') + 'shared/tt-social.js'; document.head.appendChild(s); })();
  window.TTAccount = { API: API, ready: ready, user: user, api: api, mount: mount, signIn: panel, signOut: signOut, publish: publish };
})();
