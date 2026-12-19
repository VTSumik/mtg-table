(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var css = `
    .nx-acct{ position:relative; flex-shrink:0; }
    .nx-pill{ display:inline-flex; align-items:center; gap:9px; height:40px; padding:4px 12px 4px 4px; border-radius:999px; border:1px solid rgba(237,232,220,.12); background:rgba(12,12,20,.6);
      color:#ede8dc; font:600 13px Inter,system-ui,sans-serif; cursor:pointer; transition:border-color .2s, background .2s, box-shadow .2s; -webkit-tap-highlight-color:transparent; }
    .nx-pill:hover, .nx-pill.open{ border-color:rgba(180,163,255,.4); background:rgba(180,163,255,.08); box-shadow:0 0 18px rgba(112,0,255,.22); }
    .nx-pill .nx-chev{ width:14px; height:14px; color:#8a8798; transition:transform .25s cubic-bezier(.22,1,.36,1); }
    .nx-pill.open .nx-chev{ transform:rotate(180deg); }
    .nx-name{ max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .nx-av{ position:relative; flex:none; width:30px; height:30px; border-radius:50%; overflow:hidden; display:flex; align-items:center; justify-content:center;
      background:linear-gradient(135deg,#7000ff,#93000a); color:#fff; font:800 13px Montserrat,Inter,sans-serif; box-shadow:0 0 0 1px rgba(237,232,220,.14); }
    .nx-av img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:0; transition:opacity .3s; }
    .nx-av img.on{ opacity:1; }
    .nx-av.ph{ background:#1a1726; color:transparent; } .nx-av img.now{ transition:none; }
    .nx-menu{ position:fixed; z-index:400; width:286px; max-width:calc(100vw - 16px); padding:8px; border-radius:18px; background:#0e0d14; border:1px solid rgba(237,232,220,.1); max-height:calc(100dvh - 24px); overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin;
      color:#ede8dc; font-family:Inter,system-ui,sans-serif; box-shadow:0 24px 60px rgba(0,0,0,.6), 0 0 40px rgba(112,0,255,.14); transform-origin:top right; animation:nxIn .22s cubic-bezier(.22,1,.36,1) both; }
    .nx-menu.out{ animation:nxOut .15s ease both; }
    @keyframes nxIn{ from{ opacity:0; transform:translateY(-4px) scale(.97); } } @keyframes nxOut{ to{ opacity:0; transform:scale(.97); } }
    .nx-head{ display:flex; align-items:center; gap:12px; padding:10px 10px 14px; margin-bottom:6px; border-bottom:1px solid rgba(237,232,220,.08); }
    .nx-head .nx-av{ width:46px; height:46px; font-size:18px; }
    .nx-head b{ display:block; font-size:14.5px; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .nx-head small{ display:block; margin-top:2px; font-size:12px; color:#8a8798; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .nx-menu a{ display:flex; align-items:center; gap:11px; padding:10px; border-radius:11px; color:#ccc3da; font-size:13.5px; font-weight:500; text-decoration:none; transition:background .15s, color .15s; }
    .nx-menu a:hover{ background:rgba(180,163,255,.08); color:#ede8dc; }
    .nx-menu a svg{ width:17px; height:17px; flex:none; color:#8a8798; }
    .nx-menu a span{ min-width:0; }
    .nx-menu a small{ display:block; font-size:11.5px; color:#8a8798; margin-top:1px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .nx-menu .nx-go{ color:#ede8dc; } .nx-menu .nx-go svg{ color:#b4a3ff; }
    .nx-sep{ height:1px; margin:6px 6px; background:rgba(237,232,220,.08); }
    .nx-menu .nx-out{ color:#f0a3a3; } .nx-menu .nx-out svg{ color:#f0a3a3; } .nx-menu .nx-out:hover{ background:rgba(240,120,120,.08); color:#ffc2c2; }
    .nx-foot{ margin:6px 4px 2px; padding:9px 6px 2px; border-top:1px solid rgba(237,232,220,.08); font-size:11px; color:#5d5a6b; }
    .nx-menu a{ -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
    @media (max-width:767px){
      .nx-name, .nx-pill .nx-chev{ display:none; } .nx-pill{ width:44px; height:44px; padding:0; justify-content:center; } .nx-pill .nx-av{ width:34px; height:34px; }
      .nx-menu{ left:8px !important; right:8px; top:auto !important; bottom:calc(var(--tt-tabs-h, 0px) + 8px + env(safe-area-inset-bottom, 0px)); width:auto; max-width:none; max-height:calc(100dvh - var(--tt-tabs-h, 0px) - 88px) !important; border-radius:20px; transform-origin:bottom center; animation-name:nxUp; z-index:1300; }
      @keyframes nxUp{ from{ opacity:0; transform:translateY(12px); } }
      .nx-menu a{ padding:12px 10px; font-size:14.5px; min-height:48px; }
      .nx-menu a svg{ width:19px; height:19px; }
      .nx-menu a small{ font-size:12px; }
      .nx-head{ padding:10px 10px 14px; }
      .nx-foot{ font-size:11.5px; }
    }
    @media (any-hover:none){ .nx-menu a:hover{ background:none; color:#ccc3da; } .nx-menu a:active{ background:rgba(180,163,255,.1); color:#ede8dc; } .nx-menu .nx-out:hover{ background:none; color:#f0a3a3; } }
    @media (prefers-reduced-motion:reduce){ .nx-menu{ animation:none; } }`;
  var IC = {
        me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
        pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
        shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3v16H5zM10 4h3v16h-3z"/><path d="M15.2 5.1l2.9-.8 3.6 14.6-2.9.8z"/></svg>',
        brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 9.5h17M10 9.5v11"/></svg>',
        server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="7" rx="2"/><rect x="3.5" y="13" width="17" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
        name: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16a3.4 3.4 0 0 1 6.4 0M14.5 10h3.5M14.5 13.5h2.5"/></svg>',
        flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>',
        camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
        reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg>',
        friends: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 19a4.2 4.2 0 0 1 5-3.9"/></svg>',
        decks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="11" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v13"/></svg>',
        cursor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 3.5l13 8-6.3 1.4-3.1 6.4z"/></svg>',
        out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/></svg>',
        chev: '<svg class="nx-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
    };
  var cfg = null, menu = null, pill = null, AVOK = {};
  function avatar(u) {
    var el = document.createElement('span'); el.className = 'nx-av'; el.textContent = (String(u.name || '·').charAt(0) || '·').toUpperCase();
    if (u.photo && /^https:/i.test(u.photo)) {
      var img = new Image(), src = u.photo, seen = false;
      try { seen = AVOK[src] || localStorage.getItem('nx-av-ok') === src; } catch (e) { seen = !!AVOK[src]; }
      img.alt = ''; img.referrerPolicy = 'no-referrer'; img.decoding = 'async'; el.classList.add('ph');
      if (seen) img.className = 'on now';
      img.onload = function () { AVOK[src] = 1; try { localStorage.setItem('nx-av-ok', src); } catch (e) {} img.classList.add('on'); };
      img.onerror = function () { img.remove(); el.classList.remove('ph'); delete AVOK[src]; try { if (localStorage.getItem('nx-av-ok') === src) localStorage.removeItem('nx-av-ok'); } catch (e) {} };
      img.src = src; el.appendChild(img);
    }
    return el;
  }
  function close() { if (!menu) return; var m = menu; menu = null; pill.classList.remove('open'); pill.setAttribute('aria-expanded', 'false'); m.classList.add('out'); setTimeout(function () { m.remove(); }, 160); }
  function open() {
    var u = cfg.user;
    menu = document.createElement('div'); menu.className = 'nx-menu'; menu.setAttribute('role', 'menu');
    var head = document.createElement('div'); head.className = 'nx-head'; head.appendChild(avatar(u));
    var t = document.createElement('div'); t.style.minWidth = '0'; t.innerHTML = '<b>' + esc(u.name) + '</b>' + (u.email ? '<small>' + esc(u.email) + '</small>' : ''); head.appendChild(t);
    menu.appendChild(head);
    var h = (cfg.links || []).map(function (l, i) {
      if (l.sep) return '<div class="nx-sep"></div>';
      var inner = (IC[l.icon] || IC.me) + '<span>' + esc(l.label) + (l.sub ? '<small>' + esc(l.sub) + '</small>' : '') + '</span>';
      if (typeof l.action === 'function') return '<a href="#" role="menuitem" data-act="' + i + '">' + inner + '</a>';
      var ok = /^(https:|\/|[\w-]+\.html)/.test(l.href || '');
      return ok ? '<a href="' + esc(l.href) + '" role="menuitem"' + (l.go ? ' class="nx-go"' : '') + '>' + inner + '</a>' : '';
    }).join('');
    if (cfg.onSignOut) h += '<div class="nx-sep"></div><a href="#" role="menuitem" class="nx-out" data-out>' + IC.out + '<span>Sign out</span></a>';
    if (cfg.foot) h += '<div class="nx-foot">' + esc(cfg.foot) + '</div>';
    menu.insertAdjacentHTML('beforeend', h);
    menu.querySelectorAll('[data-act]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var l = cfg.links[+a.dataset.act]; close(); l.action(); }); });
    var out = menu.querySelector('[data-out]'); if (out) out.addEventListener('click', function (e) { e.preventDefault(); close(); cfg.onSignOut(); });
    document.body.appendChild(menu);
    var r = pill.getBoundingClientRect(), w = menu.offsetWidth;
    menu.style.top = (r.bottom + 10) + 'px';
    menu.style.maxHeight = Math.max(240, window.innerHeight - r.bottom - 22) + 'px';
    menu.style.left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8) + 'px';
    pill.classList.add('open'); pill.setAttribute('aria-expanded', 'true');
  }
  function mount(c) {
    cfg = c || {}; if (!cfg.user || !cfg.user.name || document.querySelector('.nx-acct')) return;
    if (!document.getElementById('nx-acct-css')) { var st = document.createElement('style'); st.id = 'nx-acct-css'; st.textContent = css; document.head.appendChild(st); }
    var u = cfg.user, wrap = document.createElement('div'); wrap.className = 'nx-acct';
    pill = document.createElement('button'); pill.type = 'button'; pill.className = 'nx-pill'; pill.setAttribute('aria-haspopup', 'menu'); pill.setAttribute('aria-expanded', 'false'); pill.title = u.name;
    pill.appendChild(avatar(u)); pill.insertAdjacentHTML('beforeend', '<span class="nx-name">' + esc(String(u.name).split(/\s+/)[0]) + '</span>' + IC.chev);
    wrap.appendChild(pill);
    var slot = typeof cfg.slot === 'string' ? document.querySelector(cfg.slot) : cfg.slot;
    if (slot) slot.appendChild(wrap); else { wrap.style.cssText = 'position:fixed;top:22px;right:22px;z-index:70;'; document.body.appendChild(wrap); }
    pill.addEventListener('click', function (e) { e.stopPropagation(); if (menu) close(); else open(); });
    document.addEventListener('pointerdown', function (e) { if (menu && !menu.contains(e.target) && !pill.contains(e.target)) close(); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', close);
    window.addEventListener('scroll', function () { if (menu) close(); }, { passive: true });
  }
  function unmount() { close(); var w = document.querySelector('.nx-acct'); if (w) w.remove(); }
  window.NoctemAccount = { mount: mount, unmount: unmount };
})();
