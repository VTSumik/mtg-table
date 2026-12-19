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
          if (r.status === 403 && j.banned) siteCard('ban', j.error || 'Your account is suspended.');
          if (r.status === 503 && j.maintenance) siteState(true);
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
    bellMount();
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
      links.push({ action: function () { if (/^\/(table|game|playtest)(\.html)?$/.test(location.pathname)) { if (window.TTSocial) TTSocial.report(); } else location.href = '/report'; }, icon: 'flag', label: 'Report', sub: 'A player or a bug' });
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
      bellCount(); if (np) paintNotes();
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
  var BCSS = '.tt-bell{position:relative;flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(237,232,220,.12);background:rgba(12,12,20,.6);color:#ccc3da;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:border-color .2s,background .2s,box-shadow .2s,color .2s}' +
    '.tt-bell:hover,.tt-bell.open{border-color:rgba(180,163,255,.4);background:rgba(180,163,255,.08);box-shadow:0 0 18px rgba(112,0,255,.22);color:#ede8dc}.tt-bell svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.tt-bell .n{position:absolute;top:-3px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:linear-gradient(180deg,#8a2bff,#7000ff);color:#fff;font:700 10.5px/18px Inter,system-ui,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #05040a,0 0 12px rgba(112,0,255,.7);animation:ttbP .35s cubic-bezier(.22,1,.36,1)}' +
    '.tt-bell.ring svg{animation:ttbR .9s ease}@keyframes ttbP{from{transform:scale(.4)}}@keyframes ttbR{0%,100%{transform:rotate(0)}15%{transform:rotate(14deg)}30%{transform:rotate(-12deg)}45%{transform:rotate(8deg)}60%{transform:rotate(-5deg)}75%{transform:rotate(2deg)}}' +
    '.tt-np{position:fixed;z-index:400;width:360px;max-width:calc(100vw - 16px);max-height:min(560px,calc(100dvh - 90px));display:flex;flex-direction:column;border-radius:18px;background:#0e0d14;border:1px solid rgba(237,232,220,.1);box-shadow:0 24px 60px rgba(0,0,0,.6),0 0 40px rgba(112,0,255,.14);color:#ede8dc;font:14px/1.45 Inter,system-ui,sans-serif;transform-origin:top right;animation:ttbIn .22s cubic-bezier(.22,1,.36,1) both}' +
    '@keyframes ttbIn{from{opacity:0;transform:translateY(-4px) scale(.97)}}' +
    '.tt-np .hd{display:flex;align-items:center;gap:10px;padding:16px 16px 10px}.tt-np .hd b{flex:1;font:800 16px Montserrat,Inter,sans-serif}.tt-np .hd button{border:0;background:none;color:#b4a3ff;font:600 12.5px Inter,sans-serif;cursor:pointer;padding:4px 0}' +
    '.tt-np .bd{overflow-y:auto;overscroll-behavior:contain;padding:0 8px 8px}.tt-np .lb{padding:10px 8px 6px;font:700 10.5px Inter,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8d86a3}' +
    '.tt-np .it{position:relative;display:flex;align-items:flex-start;gap:11px;padding:10px 8px;border-radius:12px;color:#ede8dc;text-decoration:none}.tt-np a.it:hover{background:rgba(180,163,255,.07)}' +
    '.tt-np .it.un::before{content:"";position:absolute;left:-2px;top:22px;width:6px;height:6px;border-radius:50%;background:#a855f7;box-shadow:0 0 8px #a855f7}' +
    '.tt-np .ic{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(168,85,247,.12);border:1px solid rgba(168,85,247,.25);color:#d1bcff;background-size:cover;background-position:center;font:700 12px Montserrat,sans-serif}' +
    '.tt-np .ic svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.tt-np .ic.ok{color:#6ee7b7;border-color:rgba(110,231,183,.3);background-color:rgba(110,231,183,.08)}.tt-np .ic.st{color:#ffd27a;border-color:rgba(255,210,122,.3);background-color:rgba(255,210,122,.08)}' +
    '.tt-np .tx{flex:1;min-width:0}.tt-np .tx b{font-weight:600}.tt-np .tx p{margin:2px 0 0;color:#a39cb2;font-size:12.5px;line-height:1.45;overflow-wrap:anywhere}.tt-np .tx small{display:block;margin-top:3px;color:#8a8798;font-size:11.5px}' +
    '.tt-np .ac{display:flex;gap:6px;margin-top:8px}.tt-np .ac button,.tt-np .ac a{height:30px;padding:0 12px;border-radius:999px;border:1px solid rgba(237,232,220,.14);background:none;color:#ede8dc;font:600 12px Inter,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}.tt-np .ac .m{border-color:transparent;background:linear-gradient(180deg,#8a2bff,#7000ff);color:#fff}' +
    '.tt-np .fr-ok{animation:ttbOk .4s cubic-bezier(.22,1,.36,1)}.tt-np .fr-ok .tx{color:#ede8dc}.tt-np .ic.sm{width:26px;height:26px;margin-top:5px;background-color:rgba(110,231,183,.1)}.tt-np .ic.sm svg{width:14px;height:14px;stroke-width:2.4}.tt-np .fr-no{opacity:.6}.tt-np .fr-no .tx{color:#a39cb2}' +
    '@keyframes ttbOk{from{background:rgba(110,231,183,.14)}}' +
    '.tt-np .em{padding:30px 16px 34px;text-align:center;color:#8d86a3;font-size:13.5px}.tt-np .em svg{display:block;width:30px;height:30px;margin:0 auto 10px;fill:none;stroke:#4b4560;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
    '.tt-np .ft{display:flex;border-top:1px solid rgba(237,232,220,.08);padding:6px}.tt-np .ft button,.tt-np .ft a{flex:1;height:38px;border:0;border-radius:10px;background:none;color:#ccc3da;font:600 12.5px Inter,sans-serif;cursor:pointer;display:grid;place-items:center;text-decoration:none}.tt-np .ft button:hover,.tt-np .ft a:hover{background:rgba(180,163,255,.08);color:#ede8dc}' +
    '.tt-np-scrim{position:fixed;inset:0;z-index:399}body.tt-np-on .tt-inv{display:none}' +
    '@media (min-width:641px){.tt-in{grid-template-columns:auto minmax(0,1fr) auto}.tt-actions{gap:8px}}' +
    '@media (max-width:640px){.tt-bell{width:38px;height:38px}.tt-np{left:0!important;right:0!important;top:auto!important;bottom:0;width:auto;max-width:none;max-height:78dvh;border-radius:22px 22px 0 0;padding-bottom:env(safe-area-inset-bottom,0px);transform-origin:bottom center;animation-name:ttbUp}.tt-np-scrim{background:rgba(3,3,8,.5)}.tt-np .ac button,.tt-np .ac a{height:36px;padding:0 16px;font-size:13px}}' +
    '@keyframes ttbUp{from{opacity:0;transform:translateY(40px)}}@media (prefers-reduced-motion:reduce){.tt-bell .n,.tt-bell.ring svg,.tt-np{animation:none}}';
  var BI = {
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    bug: '<rect x="7" y="7" width="10" height="13" rx="5"/><path d="M9 7a3 3 0 0 1 6 0M12 11v9M4 12h3M17 12h3M5 7l2.5 2M19 7l-2.5 2"/>',
    report: '<path d="M12 3l8 3.5v5.5c0 4.6-3.3 8.1-8 9.5-4.7-1.4-8-4.9-8-9.5V6.5L12 3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    badge: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8L12 3z"/>',
    studio: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    door: '<path d="M8 5.5v13l11-6.5-11-6.5z"/>',
    friend: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 11l2 2 4-4.5"/>'
  };
  var bell = null, np = null, npScrim = null, notes = null, notesAt = 0, npDone = [];
  function bcss() { if (document.getElementById('ttb-css')) return; var st = document.createElement('style'); st.id = 'ttb-css'; st.textContent = BCSS; document.head.appendChild(st); }
  function bellMount() {
    var host = slotEl && slotEl.parentNode && slotEl.parentNode.classList && slotEl.parentNode.classList.contains('tt-actions') ? slotEl.parentNode : null;
    if (!host || !user()) { if (bell) { bell.remove(); bell = null; } closeNotes(); return; }
    if (bell && bell.parentNode === host) return;
    bcss();
    bell = document.createElement('button'); bell.type = 'button'; bell.className = 'tt-bell'; bell.setAttribute('aria-label', 'Notifications'); bell.setAttribute('aria-haspopup', 'dialog');
    bell.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + BI.bell + '</svg>';
    bell.onclick = function () { np ? closeNotes() : openNotes(); };
    host.insertBefore(bell, slotEl);
    bellCount();
  }
  var lastCount = 0, primed = false;
  function bellCount() {
    if (!bell) return;
    var d = window.TTFriends && TTFriends.data || {}, c = (d.incoming || []).length + (d.invites || []).length + (+d.unread || 0);
    var n = bell.querySelector('.n');
    if (c && !n) { n = document.createElement('i'); n.className = 'n'; bell.appendChild(n); }
    if (n) { if (c) n.textContent = c > 9 ? '9+' : String(c); else n.remove(); }
    bell.setAttribute('aria-label', c ? 'Notifications, ' + c + ' new' : 'Notifications');
    if (primed && c > lastCount) { bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring'); }
    lastCount = c; if (window.TTFriends && TTFriends.data) primed = true;
  }
  function ago(t) { var s2 = (Date.now() - t) / 1e3; return s2 < 90 ? 'just now' : s2 < 3600 ? Math.round(s2 / 60) + 'm ago' : s2 < 86400 ? Math.round(s2 / 3600) + 'h ago' : s2 < 604800 ? Math.round(s2 / 86400) + 'd ago' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
  function icon(name, cls) { return '<span class="ic' + (cls ? ' ' + cls : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (BI[name] || BI.studio) + '</svg></span>'; }
  function face(p) { return p.avatar ? '<span class="ic" style="background-image:url(\'' + esc(p.avatar) + '\')"></span>' : '<span class="ic">' + esc(String(p.name || p.handle || 'P').slice(0, 2).toUpperCase()) + '</span>'; }
  function paintNotes() {
    if (!np) return;
    var d = window.TTFriends && TTFriends.data || {}, inc = d.incoming || [], inv = d.invites || [], h = '';
    if (inv.length) h += '<div class="lb">Invites</div>' + inv.map(function (v) { return '<div class="it un">' + face(v) + '<div class="tx"><b>' + esc(v.name || v.handle) + '</b> invited you to a room<small>Room ' + esc(v.code) + '</small><div class="ac"><a class="m" href="/table?room=' + encodeURIComponent(v.code) + '" data-inv="' + esc(v.id) + '">Join</a><button type="button" data-dis="' + esc(v.id) + '">Dismiss</button></div></div></div>'; }).join('');
    if (inc.length || npDone.length) h += '<div class="lb">Friend requests</div>' + inc.map(function (f) { return '<div class="it un">' + face(f) + '<div class="tx"><b>' + esc(f.name || f.handle) + '</b> wants to be friends<small>@' + esc(f.handle) + '</small><div class="ac"><button type="button" class="m" data-acc="' + esc(f.handle) + '">Accept</button><button type="button" data-dec="' + esc(f.handle) + '">Decline</button></div></div></div>'; }).join('') +
      npDone.map(function (x) { var f = x.f, nm = '<b>' + esc(f.name || f.handle) + '</b>'; return x.ok ? '<a class="it fr-ok" href="/u/' + encodeURIComponent(f.handle) + '">' + face(f) + '<div class="tx">You and ' + nm + ' are now friends<small>You accepted their friend request · view their page</small></div><span class="ic ok sm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></span></a>' : '<div class="it fr-no">' + face(f) + '<div class="tx">You declined ' + nm + '’s friend request<small>@' + esc(f.handle) + '</small></div></div>'; }).join('');
    if (notes && notes.length) h += '<div class="lb">Updates</div>' + notes.map(function (x) {
      var ic = x.kind === 'bug' ? icon('bug', /fixed/i.test(x.title) ? 'ok' : '') : x.kind === 'report' ? icon('report', 'ok') : x.kind === 'badge' ? icon('badge', 'st') : x.kind === 'friend' ? icon('friend', 'ok') : icon('studio');
      var inner = ic + '<div class="tx"><b>' + esc(x.title) + '</b>' + (x.body ? '<p>' + esc(x.body) + '</p>' : '') + '<small>' + ago(x.at) + '</small></div>';
      return x.link ? '<a class="it' + (x.read ? '' : ' un') + '" href="' + esc(x.link) + '">' + inner + '</a>' : '<div class="it' + (x.read ? '' : ' un') + '">' + inner + '</div>';
    }).join('');
    if (!h) h = notes ? '<div class="em"><svg viewBox="0 0 24 24">' + BI.bell + '</svg>You’re all caught up.</div>' : '<div class="em">Loading…</div>';
    np.querySelector('.bd').innerHTML = h;
  }
  function placeNotes() {
    if (!np || !bell || matchMedia('(max-width:640px)').matches) return;
    var r = bell.getBoundingClientRect(); np.style.top = (r.bottom + 10) + 'px'; np.style.right = Math.max(8, innerWidth - r.right - 8) + 'px';
  }
  function npKey(e) { if (e.key === 'Escape') closeNotes(); }
  function openNotes() {
    if (!bell) return; bcss(); closeNotes();
    if (window.NoctemAccount && NoctemAccount.close) try { NoctemAccount.close(); } catch (e) { }
    npScrim = document.createElement('div'); npScrim.className = 'tt-np-scrim'; npScrim.addEventListener('pointerdown', function (e) { e.preventDefault(); closeNotes(); });
    np = document.createElement('div'); np.className = 'tt-np'; np.setAttribute('role', 'dialog'); np.setAttribute('aria-label', 'Notifications');
    np.innerHTML = '<div class="hd"><b>Notifications</b></div><div class="bd"></div><div class="ft"><button type="button" data-fr>Friends</button><a href="/report">Report a problem</a></div>';
    document.body.appendChild(npScrim); document.body.appendChild(np); document.body.classList.add('tt-np-on'); bell.classList.add('open'); bell.setAttribute('aria-expanded', 'true');
    placeNotes(); paintNotes();
    np.addEventListener('click', onNotes); document.addEventListener('keydown', npKey); addEventListener('resize', placeNotes);
    var had = window.TTFriends && TTFriends.data && +TTFriends.data.unread;
    api('GET', '/notifications').then(function (j) {
      notes = j.notes || []; notesAt = Date.now(); paintNotes();
      if (had || notes.some(function (x) { return !x.read; })) api('POST', '/notifications/read', {}).then(function () { if (window.TTFriends && TTFriends.data) TTFriends.data.unread = 0; bellCount(); }).catch(function () { });
    }, function () { notes = notes || []; paintNotes(); });
    friendsPoll();
  }
  function closeNotes() {
    if (!np) return; np.remove(); np = null; if (npScrim) npScrim.remove(); npScrim = null; document.body.classList.remove('tt-np-on');
    if (bell) { bell.classList.remove('open'); bell.setAttribute('aria-expanded', 'false'); }
    document.removeEventListener('keydown', npKey); removeEventListener('resize', placeNotes);
    if (notes) notes = notes.map(function (x) { return Object.assign({}, x, { read: true }); });
    npDone = [];
  }
  function onNotes(e) {
    var t = e.target.closest('button,a'); if (!t) return;
    var drop = function (list, key, v) { var d = window.TTFriends && TTFriends.data; if (d && d[list]) d[list] = d[list].filter(function (x) { return String(x[key]) !== String(v); }); bellCount(); paintNotes(); };
    if (t.dataset.fr != null) { closeNotes(); if (window.TTSocial) TTSocial.friends(); else location.href = '/online'; return; }
    var who = function (hd) { var d = window.TTFriends && TTFriends.data; return (d && d.incoming || []).filter(function (x) { return String(x.handle) === String(hd); })[0] || { handle: hd, name: hd }; };
    if (t.dataset.acc) { var h = t.dataset.acc, f1 = who(h); t.disabled = true; t.textContent = 'Accepting…'; api('POST', '/friends/accept', { handle: h }).then(function () { npDone.unshift({ ok: true, f: f1 }); drop('incoming', 'handle', h); friendsPoll(); }, function (x) { t.disabled = false; t.textContent = 'Accept'; toast(x.message); }); return; }
    if (t.dataset.dec) { var h2 = t.dataset.dec, f2 = who(h2); t.disabled = true; api('POST', '/friends/remove', { handle: h2 }).then(function () { npDone.unshift({ ok: false, f: f2 }); drop('incoming', 'handle', h2); }, function (x) { t.disabled = false; toast(x.message); }); return; }
    if (t.dataset.dis) { var id = t.dataset.dis; api('POST', '/friends/dismiss', { id: id }).catch(function () { }); drop('invites', 'id', id); return; }
    if (t.dataset.inv) { api('POST', '/friends/dismiss', { id: t.dataset.inv }).catch(function () { }); }
    if (t.tagName === 'A') setTimeout(closeNotes, 0);
  }
  var SCSS = '.ttn{position:fixed;left:20px;bottom:20px;z-index:630;display:flex;align-items:flex-start;gap:12px;width:min(400px,calc(100vw - 40px));box-sizing:border-box;padding:14px 14px 14px 16px;border-radius:18px;background:rgba(14,12,24,.96);border:1px solid rgba(209,188,255,.22);box-shadow:0 22px 60px -18px #000,0 0 40px rgba(168,85,247,.08);color:#ede8dc;font:14px/1.5 Inter,system-ui,sans-serif;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:ttnU .3s cubic-bezier(.22,1,.36,1) both}' +
    '.ttn i{flex:none;width:9px;height:9px;margin-top:6px;border-radius:50%;background:#b98dff;box-shadow:0 0 12px #b98dff}.ttn.warn i,.ttn.maint i{background:#ffd27a;box-shadow:0 0 12px rgba(255,210,122,.7)}.ttn.ban i{background:#f87171;box-shadow:0 0 12px rgba(248,113,113,.7)}' +
    '.ttn.warn,.ttn.maint{border-color:rgba(255,210,122,.3)}.ttn.ban{border-color:rgba(248,113,113,.35)}' +
    '.ttn div{flex:1;min-width:0}.ttn b{display:block;font:700 13px Montserrat,Inter,sans-serif;letter-spacing:.02em;margin-bottom:2px}.ttn p{margin:0;color:#cfc8dc;overflow-wrap:anywhere}' +
    '.ttn button{flex:none;width:30px;height:30px;margin:-4px -4px 0 0;border:0;border-radius:50%;background:none;color:#a39cb2;font-size:20px;line-height:1;cursor:pointer}.ttn button:hover{background:rgba(255,255,255,.06);color:#ede8dc}' +
    '@media (max-width:640px){.ttn{left:10px;right:10px;width:auto;bottom:calc(10px + var(--tt-tabs-h,0px) + env(safe-area-inset-bottom,0px))}}' +
    '@keyframes ttnU{from{opacity:0;transform:translateY(12px)}}@media (prefers-reduced-motion:reduce){.ttn{animation:none}}';
  var cards = {};
  function siteCard(kind, text, id, onClose) {
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { siteCard(kind, text, id, onClose); }); return; }
    if (!document.getElementById('ttn-css')) { var st = document.createElement('style'); st.id = 'ttn-css'; st.textContent = SCSS; document.head.appendChild(st); }
    var slot = kind === 'ban' ? 'ban' : kind === 'maint' ? 'maint' : kind === 'fixed' || kind === 'wontfix' ? 'bug' : 'notice';
    if (cards[slot]) { cards[slot].remove(); delete cards[slot]; }
    if (!text) { stack(); return; }
    var dk = 'tt.notice.' + (id || ''), title = kind === 'ban' ? 'Account suspended' : kind === 'maint' ? 'Maintenance' : kind === 'fixed' ? 'Your bug report: fixed' : kind === 'wontfix' ? 'About your bug report' : kind === 'warn' ? 'Heads up' : 'From the studio';
    var sk = 'tt.hide.' + slot + '.' + text.length;
    try { if (slot === 'notice' ? id && localStorage.getItem('tt.notice') === id : slot !== 'bug' && sessionStorage.getItem(sk)) return; } catch (e) { }
    var el = document.createElement('div'); el.className = 'ttn ' + kind; el.setAttribute('role', kind === 'ban' ? 'alert' : 'status');
    el.innerHTML = '<i></i><div><b></b><p></p></div>' + '<button type="button" aria-label="Dismiss">×</button>';
    el.querySelector('b').textContent = title; el.querySelector('p').textContent = text;
    el.querySelector('button').onclick = function () { try { if (slot === 'notice') localStorage.setItem('tt.notice', id || ''); else sessionStorage.setItem(sk, '1'); } catch (e) { } el.remove(); delete cards[slot]; stack(); if (onClose) onClose(); };
    document.body.appendChild(el); cards[slot] = el; stack();
  }
  function stack() {
    var y = 0;
    ['notice', 'bug', 'maint', 'ban'].forEach(function (k) { var c = cards[k]; if (!c) return; c.style.transform = y ? 'translateY(' + -y + 'px)' : ''; y += c.offsetHeight + 10; });
  }
  var siteAt = 0;
  function siteState(force) {
    if (/^\/(table|game|playtest)(\.html)?$/.test(location.pathname) || (!force && Date.now() - siteAt < 60000)) return;
    siteAt = Date.now();
    fetch(API + '/site').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      var n = j.notice, m = j.maintenance;
      if (typeof m === 'boolean') m = { on: m, text: j.maintenanceText || '' };
      window.TTSite = j; document.dispatchEvent(new CustomEvent('tt-site', { detail: j }));
      siteCard(n && n.kind === 'warn' ? 'warn' : 'info', n && n.text && (!n.until || new Date(n.until) > new Date()) ? n.text : '', n && n.id);
      var st = user() && user().studio;
      siteCard('maint', m && m.on ? (m.text ? m.text + ' ' : '') + (st ? 'Studio accounts are not affected.' : 'You can look around, but saving and new games are paused for now.') : '');
    }).catch(function () { });
  }
  siteState();

  var errN = 0, errSeen = {}, errList = [];
  function sendErr(message, source, line, col, stack) {
    message = String(message || '').slice(0, 300); source = String(source || '');
    if (!message || message === 'Script error.' || /^(chrome|moz|safari|safari-web)-extension:/.test(source) || /extension/.test(String(stack || '').split('\n')[1] || '')) return;
    var k = message + '|' + line; if (errSeen[k]) return; errSeen[k] = 1;
    errList.push(message + (source ? ' (' + source.replace(location.origin, '').replace(/[?#].*$/, '') + (line ? ':' + line : '') + ')' : '')); if (errList.length > 8) errList.shift();
    if (++errN > 5) return;
    var u = navigator.userAgent, dev = (/Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'Mac' : 'Other') + ', ' + ((/(Edg|Firefox|Chrome|Version)\/(\d+)/.exec(u) || [])[0] || 'browser');
    try { fetch(API + '/errors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ message: message, source: source, line: line || null, col: col || null, stack: String(stack || '').slice(0, 2000), page: location.pathname, device: dev }) }).catch(function () { }); } catch (e) { }
  }
  addEventListener('error', function (e) { if (e && e.message) sendErr(e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack); });
  addEventListener('unhandledrejection', function (e) { var r = e && e.reason; if (!r || r.name === 'AbortError') return; sendErr('Unhandled: ' + (r.message || String(r)).slice(0, 250), '', null, null, r.stack); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) siteState(); });
  addEventListener('resize', stack);

  window.TTAccount = { errors: function () { return errList.slice(); }, API: API, ready: ready, user: user, api: api, mount: mount, signIn: panel, signOut: signOut, publish: publish };
})();
