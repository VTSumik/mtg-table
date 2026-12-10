(function () {
  'use strict';
  if (window.TTSocial) return;
  var BK = 'tt.blocked';
  function blocked() { try { var a = JSON.parse(localStorage.getItem(BK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function setBlocked(a) { try { localStorage.setItem(BK, JSON.stringify(a)); } catch (e) { } }
  function isBlocked(h) { return !!h && blocked().indexOf(String(h).toLowerCase()) >= 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function acct() { return window.TTAccount; }
  function me() { var a = acct(); return a && a.user ? a.user() : null; }
  function data() { return window.TTFriends && TTFriends.data || null; }
  function refresh() { if (window.TTFriends) TTFriends.refresh(); }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'tts-toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function call(act, h, extra) {
    var b = { handle: h }; if (extra) for (var k in extra) b[k] = extra[k];
    return acct().api('POST', '/friends/' + act, b).then(function (j) { refresh(); return j || {}; }, function (e) { toast(e && e.message || 'Something went wrong'); return null; });
  }
  var FMT = { commander: 'Commander', cedh: 'cEDH', standard: 'Standard', pioneer: 'Pioneer', modern: 'Modern', legacy: 'Legacy', vintage: 'Vintage', pauper: 'Pauper' };
  var ACT = { home: 'Online', decks: 'Building decks', explore: 'Exploring', ranked: 'Looking for a ranked game', rankings: 'Checking the rankings', friends: 'Looking for a game', room: 'In a room', play: 'Setting up a game', playtest: 'Playtesting', 'game-ai': 'Playing against the AI', 'game-online': 'In a game', 'game-ranked': 'In a ranked game', community: 'Browsing the community', profile: 'Looking at profiles', help: 'Reading the guide' };
  function actText(a) { if (!a) return 'Online'; var p = String(a).split(':'), t = ACT[p[0]] || 'Online'; return p[1] && FMT[p[1]] ? t + ' · ' + FMT[p[1]] : t; }
  function agoText(s) { return s == null ? 'Offline' : s < 3600 ? 'Seen ' + Math.max(1, Math.round(s / 60)) + 'm ago' : s < 86400 ? 'Seen ' + Math.round(s / 3600) + 'h ago' : 'Seen ' + Math.round(s / 86400) + 'd ago'; }
  function av(p, dot) {
    var i = p.avatar ? ' style="background-image:url(\'' + esc(p.avatar) + '\')"' : '';
    return '<span class="tts-av"' + i + '>' + (p.avatar ? '' : esc(String(p.name || p.handle || 'P').trim().slice(0, 2).toUpperCase())) + (dot != null ? '<i class="' + (dot ? 'on' : '') + '"></i>' : '') + '</span>';
  }
  function relation(h) {
    var d = data(); h = String(h || '').toLowerCase(); if (!d) return '';
    var f = function (l) { return (l || []).some(function (x) { return String(x.handle).toLowerCase() === h; }); };
    return f(d.friends) ? 'friend' : f(d.incoming) ? 'incoming' : f(d.outgoing) ? 'outgoing' : 'none';
  }
  function roomCode() { return window.MP_ROOM || window.TT_ROOM_CODE || ''; }
  function inGame() { return /^\/(table|game|playtest)(\.html)?$/.test(location.pathname); }

  var CSS = '.tts-dr{position:fixed;inset:0;z-index:640;display:flex;justify-content:flex-end;background:rgba(3,3,8,.5);animation:ttsF .18s ease both}' +
    '.tts-dp{width:min(380px,100%);height:100%;display:flex;flex-direction:column;background:rgba(13,12,20,.98);border-left:1px solid rgba(209,188,255,.14);color:#ede8dc;font:14px Inter,system-ui,sans-serif;box-shadow:-24px 0 60px -20px #000;animation:ttsR .22s cubic-bezier(.2,.8,.2,1) both}' +
    '.tts-hd{display:flex;align-items:center;gap:10px;padding:18px 18px 12px}.tts-hd h3{margin:0;flex:1;font:800 19px Montserrat,Inter,sans-serif}.tts-hd small{color:#a39cb2;font-size:12.5px}' +
    '.tts-x{width:36px;height:36px;border-radius:50%;border:0;background:none;color:#a39cb2;font-size:22px;cursor:pointer;flex:none}.tts-x:hover{background:rgba(255,255,255,.06);color:#ede8dc}' +
    '.tts-add{display:flex;gap:8px;padding:0 18px 6px}.tts-add input{flex:1;min-width:0;padding:10px 12px;border-radius:11px;border:1px solid rgba(237,232,220,.12);background:#0a0910;color:#ede8dc;font:14px Inter,sans-serif;outline:none}.tts-add input:focus{border-color:#8f6bff}' +
    '.tts-err{min-height:16px;padding:0 18px;color:#f87171;font-size:12px}' +
    '.tts-bd{flex:1;overflow:auto;padding:4px 10px 20px;overscroll-behavior:contain}' +
    '.tts-lb{padding:14px 8px 6px;font:700 10.5px Inter,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8d86a3}' +
    '.tts-row{display:flex;align-items:center;gap:11px;padding:8px;border-radius:12px;cursor:pointer;user-select:none;-webkit-user-select:none}.tts-row:hover{background:rgba(209,188,255,.06)}' +
    '.tts-row .w{flex:1;min-width:0}.tts-row b{display:block;font:600 14px Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tts-row small{display:block;color:#a39cb2;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tts-row.off{opacity:.62}' +
    '.tts-av{position:relative;width:38px;height:38px;border-radius:50%;flex:none;background:#2a2340 center/cover;display:grid;place-items:center;font:700 12px Montserrat,sans-serif;color:#ede8dc}' +
    '.tts-av i{position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:#4b4560;border:2px solid #0d0c14}.tts-av i.on{background:#34d399}' +
    '.tts-b{height:32px;padding:0 13px;border-radius:10px;border:1px solid rgba(237,232,220,.14);background:none;color:#ede8dc;font:600 12.5px Inter,sans-serif;cursor:pointer;flex:none}.tts-b:hover{border-color:rgba(209,188,255,.4)}' +
    '.tts-b.m{border-color:transparent;background:linear-gradient(180deg,#8a2bff,#7000ff);color:#fff}.tts-b:disabled{opacity:.45;cursor:default}' +
    '.tts-em{padding:10px 8px;color:#8d86a3;font-size:13px;line-height:1.5}' +
    '.tts-pc{position:fixed;z-index:660;width:250px;padding:14px;border-radius:16px;background:rgba(15,13,24,.98);border:1px solid rgba(209,188,255,.18);box-shadow:0 22px 50px -16px #000;color:#ede8dc;font:14px Inter,system-ui,sans-serif;animation:ttsU .16s ease both}' +
    '.tts-pc .top{display:flex;align-items:center;gap:11px;margin-bottom:10px}.tts-pc .top .tts-av{width:44px;height:44px}.tts-pc .top b{display:block;font:700 15px Montserrat,Inter,sans-serif;word-break:break-word}.tts-pc .top small{color:#a39cb2;font-size:12px}' +
    '.tts-pc a,.tts-pc button.it{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:9px 10px;border:0;border-radius:10px;background:none;color:#ede8dc;font:500 13.5px Inter,sans-serif;text-align:left;text-decoration:none;cursor:pointer}' +
    '.tts-pc a:hover,.tts-pc button.it:hover{background:rgba(209,188,255,.08)}.tts-pc .dn{color:#f87171}.tts-pc .mu{color:#8d86a3}.tts-pc hr{border:0;border-top:1px solid rgba(237,232,220,.08);margin:6px 2px}' +
    '.tts-pc svg{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.tts-scrim{position:fixed;inset:0;z-index:655;background:transparent}' +
    '.tts-toast{position:fixed;left:50%;bottom:calc(24px + var(--tt-tabs-h,0px));transform:translateX(-50%);z-index:700;max-width:min(420px,calc(100vw - 32px));padding:11px 16px;border-radius:12px;background:#151226;border:1px solid rgba(209,188,255,.25);color:#ede8dc;font:13.5px Inter,sans-serif;box-shadow:0 14px 34px -14px #000}' +
    '[data-ph]{-webkit-touch-callout:none}' +
    '@media (max-width:640px){.tts-dr{align-items:flex-end}.tts-dp{width:100%;height:86vh;border-left:0;border-top:1px solid rgba(209,188,255,.14);border-radius:22px 22px 0 0;animation-name:ttsUp;padding-bottom:env(safe-area-inset-bottom,0px)}.tts-add input{font-size:16px}.tts-b{height:38px;padding:0 15px}' +
    '.tts-scrim{background:rgba(3,3,8,.5)}.tts-pc{left:0!important;right:0;top:auto!important;bottom:0;width:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom,0px));animation-name:ttsUp}.tts-pc a,.tts-pc button.it{padding:13px 12px;font-size:15px}}' +
    '@keyframes ttsF{from{opacity:0}}@keyframes ttsR{from{transform:translateX(30px);opacity:0}}@keyframes ttsUp{from{transform:translateY(40px);opacity:0}}@keyframes ttsU{from{opacity:0;transform:translateY(4px) scale(.98)}}';
  function css() { if (document.getElementById('tts-css')) return; var s = document.createElement('style'); s.id = 'tts-css'; s.textContent = CSS; document.head.appendChild(s); }

  var dr = null;
  function closeDrawer() { if (!dr) return; dr.remove(); dr = null; document.removeEventListener('keydown', drKey); window.removeEventListener('tt-friends', paint); }
  function drKey(e) { if (e.key === 'Escape' && !document.querySelector('.tts-pc')) closeDrawer(); }
  function openDrawer() {
    css();
    if (dr) return;
    if (!me()) { if (acct()) acct().signIn(); return; }
    dr = document.createElement('div'); dr.className = 'tts-dr';
    dr.innerHTML = '<div class="tts-dp" role="dialog" aria-label="Friends"><div class="tts-hd"><h3>Friends</h3><small class="cnt"></small><button class="tts-x" aria-label="Close">×</button></div>' +
      '<div class="tts-add"><input maxlength="21" placeholder="Add by handle, e.g. sumiku" autocomplete="off" spellcheck="false"><button class="tts-b m" type="button">Add</button></div><div class="tts-err" role="alert"></div><div class="tts-bd"></div></div>';
    document.body.appendChild(dr);
    dr.addEventListener('click', function (e) { if (e.target === dr) closeDrawer(); });
    dr.querySelector('.tts-x').onclick = closeDrawer;
    var inp = dr.querySelector('input'), err = dr.querySelector('.tts-err');
    function add() {
      var v = inp.value.trim().replace(/^@/, ''); if (!v) return; err.textContent = '';
      if (isBlocked(v)) { err.textContent = 'You blocked @' + v + '. Unblock them first.'; return; }
      acct().api('POST', '/friends/request', { handle: v }).then(function (j) { toast(j.status === 'friends' ? 'You’re now friends' : 'Friend request sent'); inp.value = ''; refresh(); }, function (e) { err.textContent = e && e.message || 'Could not send that request'; });
    }
    dr.querySelector('.tts-add .tts-b').onclick = add;
    inp.onkeydown = function (e) { if (e.key === 'Enter') add(); };
    dr.querySelector('.tts-bd').addEventListener('click', onDrawerClick);
    document.addEventListener('keydown', drKey);
    window.addEventListener('tt-friends', paint);
    paint(); refresh();
  }
  function onDrawerClick(e) {
    var b = e.target.closest('[data-a]');
    if (b) {
      e.stopPropagation(); var a = b.dataset.a, h = b.dataset.h; b.disabled = true;
      if (a === 'accept') call('accept', h).then(function (j) { if (j) toast('Friend added'); });
      else if (a === 'decline' || a === 'cancel') call('remove', h);
      else if (a === 'invite') call('invite', h, { code: roomCode() }).then(function (j) { if (j) toast('Invite sent to @' + h); b.disabled = false; });
      else if (a === 'unblock') { unblock(h); paint(); }
      return;
    }
    var r = e.target.closest('.tts-row[data-ph]');
    if (r) openCard(fromEl(r), r);
  }
  function row(p, line, acts, dot, off) {
    return '<div class="tts-row' + (off ? ' off' : '') + '" data-ph="' + esc(p.handle) + '" data-pn="' + esc(p.name || p.handle) + '" data-pa="' + esc(p.avatar || '') + '">' + av(p, dot) + '<div class="w"><b>' + esc(p.name || p.handle) + '</b><small>' + esc(line) + '</small></div>' + (acts || '') + '</div>';
  }
  function btn(a, h, label, main, dis) { return '<button class="tts-b' + (main ? ' m' : '') + '" type="button" data-a="' + a + '" data-h="' + esc(h) + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>'; }
  function paint() {
    if (!dr) return;
    var bd = dr.querySelector('.tts-bd'), d = data(), u = me(), cnt = dr.querySelector('.cnt');
    if (!u.handle) { bd.innerHTML = '<p class="tts-em">Pick a handle on <a href="/profile-edit" style="color:#c4b5fd">your profile</a> so friends can find you.</p>'; return; }
    if (!d) { bd.innerHTML = '<p class="tts-em">Loading…</p>'; return; }
    var code = roomCode(), h = '';
    var inc = (d.incoming || []).filter(function (f) { return !isBlocked(f.handle); });
    if (inc.length) h += '<div class="tts-lb">Requests · ' + inc.length + '</div>' + inc.map(function (f) { return row(f, '@' + f.handle + ' wants to be friends', btn('accept', f.handle, 'Accept', true) + btn('decline', f.handle, 'Decline')); }).join('');
    var fr = (d.friends || []).filter(function (f) { return !isBlocked(f.handle); }).sort(function (a, b) { return (b.online ? 1 : 0) - (a.online ? 1 : 0) || (a.ago || 0) - (b.ago || 0); });
    var on = fr.filter(function (f) { return f.online; }).length;
    cnt.textContent = fr.length ? on + ' online' : '';
    h += '<div class="tts-lb">Friends' + (fr.length ? ' · ' + fr.length : '') + '</div>';
    h += fr.length ? fr.map(function (f) { return row(f, f.online ? actText(f.activity) : agoText(f.ago), code && f.online ? btn('invite', f.handle, 'Invite', true) : '', !!f.online, !f.online); }).join('') : '<p class="tts-em">No friends yet. Add someone by their handle above.</p>';
    var out = d.outgoing || [];
    if (out.length) h += '<div class="tts-lb">Sent</div>' + out.map(function (f) { return row(f, 'Request sent', btn('cancel', f.handle, 'Cancel')); }).join('');
    var bl = blocked();
    if (bl.length) h += '<div class="tts-lb">Blocked</div>' + bl.map(function (x) { return row({ handle: x, name: '@' + x }, 'Hidden from your requests and invites', btn('unblock', x, 'Unblock')); }).join('');
    if (fr.length && !code) h += '<p class="tts-em" style="font-size:12px">Join a room to invite friends into it.</p>';
    bd.innerHTML = h;
  }

  var card = null, scrim = null;
  function closeCard() { if (card) card.remove(); if (scrim) scrim.remove(); card = scrim = null; document.removeEventListener('keydown', cardKey); }
  function cardKey(e) { if (e.key === 'Escape') closeCard(); }
  function fromEl(el) { return { handle: el.getAttribute('data-ph') || '', name: el.getAttribute('data-pn') || '', avatar: el.getAttribute('data-pa') || '' }; }
  var IC = {
    me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    add: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M3 21c1.3-3.8 3.8-5.6 7-5.6"/><path d="M18 14v6M15 17h6"/></svg>',
    rm: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M3 21c1.3-3.8 3.8-5.6 7-5.6"/><path d="M15 17h6"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
    block: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>'
  };
  function openCard(p, anchor, x, y) {
    css(); closeCard();
    if (!p || !p.handle) return;
    var h = String(p.handle).toLowerCase(), u = me(), self = u && u.handle && String(u.handle).toLowerCase() === h;
    var rel = relation(h), blk = isBlocked(h), d = data(), f = d && (d.friends || []).filter(function (x) { return String(x.handle).toLowerCase() === h; })[0];
    var sub = '@' + h + (self ? ' · you' : rel === 'friend' ? ' · ' + (f && f.online ? actText(f.activity) : 'friend') : blk ? ' · blocked' : '');
    var it = '<a href="/u/' + encodeURIComponent(h) + '"' + (inGame() ? ' target="_blank" rel="noopener"' : '') + '>' + IC.me + 'View profile</a>';
    if (!self) {
      if (!u) it += '<button class="it" data-c="signin">' + IC.add + 'Sign in to add friends</button>';
      else if (blk) it += '';
      else if (rel === 'friend') it += '<button class="it" data-c="unfriend">' + IC.rm + 'Remove friend</button>';
      else if (rel === 'incoming') it += '<button class="it" data-c="accept">' + IC.ok + 'Accept friend request</button>';
      else if (rel === 'outgoing') it += '<button class="it mu" data-c="cancel">' + IC.rm + 'Cancel friend request</button>';
      else it += '<button class="it" data-c="add">' + IC.add + 'Add friend</button>';
      it += '<hr>' + (blk ? '<button class="it" data-c="unblock">' + IC.block + 'Unblock</button>' : '<button class="it dn" data-c="block">' + IC.block + 'Block</button>');
      it += '<button class="it dn" data-c="report">' + IC.flag + 'Report</button>';
    }
    scrim = document.createElement('div'); scrim.className = 'tts-scrim';
    scrim.addEventListener('pointerdown', function (e) { e.preventDefault(); closeCard(); });
    scrim.addEventListener('contextmenu', function (e) { e.preventDefault(); closeCard(); });
    card = document.createElement('div'); card.className = 'tts-pc'; card.setAttribute('role', 'menu');
    card.innerHTML = '<div class="top">' + av(p) + '<div><b>' + esc(p.name || '@' + h) + '</b><small>' + esc(sub) + '</small></div></div>' + it;
    document.body.appendChild(scrim); document.body.appendChild(card);
    var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
    var cx = x != null ? x : r ? r.left : 20, cy = y != null ? y : r ? r.bottom + 6 : 20;
    var w = card.offsetWidth, ht = card.offsetHeight;
    cx = Math.max(8, Math.min(cx, innerWidth - w - 8)); if (cy + ht > innerHeight - 8) cy = Math.max(8, (r && y == null ? r.top - ht - 6 : cy - ht));
    card.style.left = cx + 'px'; card.style.top = cy + 'px';
    document.addEventListener('keydown', cardKey);
    card.addEventListener('click', function (e) {
      if (e.target.closest('a')) { setTimeout(closeCard, 0); return; }
      var b = e.target.closest('[data-c]'); if (!b) return;
      var c = b.dataset.c; closeCard();
      if (c === 'signin') acct().signIn();
      else if (c === 'add') acct().api('POST', '/friends/request', { handle: h }).then(function (j) { refresh(); toast(j.status === 'friends' ? 'You’re now friends with @' + h : 'Friend request sent to @' + h); }, function (e) { toast(e && e.message || 'Could not send that request'); });
      else if (c === 'accept') call('accept', h).then(function (j) { if (j) toast('You’re now friends with @' + h); });
      else if (c === 'cancel') call('remove', h).then(function (j) { if (j) toast('Request cancelled'); });
      else if (c === 'unfriend') { if (confirm('Remove @' + h + ' from your friends?')) call('remove', h).then(function (j) { if (j) toast('Removed @' + h); }); }
      else if (c === 'block') { if (confirm('Block @' + h + '? You won’t see their friend requests or room invites, and they’ll be removed from your friends.')) block(h, rel); }
      else if (c === 'unblock') { unblock(h); toast('Unblocked @' + h); }
      else if (c === 'report') toast('Reporting isn’t live yet. It’s coming soon.');
    });
  }
  function block(h, rel) {
    var a = blocked(); if (a.indexOf(h) < 0) a.push(h); setBlocked(a);
    if (rel && rel !== 'none' && me()) call('remove', h);
    toast('Blocked @' + h); paint();
  }
  function unblock(h) { setBlocked(blocked().filter(function (x) { return x !== h; })); }

  var lp = null, lpFired = 0;
  function target(e) { var t = e.target && e.target.closest ? e.target.closest('[data-ph]') : null; return t && t.getAttribute('data-ph') ? t : null; }
  document.addEventListener('contextmenu', function (e) {
    var t = target(e); if (!t) return;
    e.preventDefault(); if (Date.now() - lpFired < 700) return;
    openCard(fromEl(t), t, e.clientX, e.clientY);
  });
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    var t = target(e); if (!t) return;
    var sx = e.clientX, sy = e.clientY;
    clearTimeout(lp && lp.t);
    lp = { sx: sx, sy: sy, t: setTimeout(function () { lpFired = Date.now(); lp = null; if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) { } openCard(fromEl(t), t, sx, sy); }, 450) };
  }, true);
  document.addEventListener('pointermove', function (e) { if (lp && Math.hypot(e.clientX - lp.sx, e.clientY - lp.sy) > 10) { clearTimeout(lp.t); lp = null; } }, true);
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { if (lp) { clearTimeout(lp.t); lp = null; } }, true); });
  document.addEventListener('click', function (e) { if (Date.now() - lpFired < 700 && target(e)) { e.preventDefault(); e.stopPropagation(); } }, true);

  window.TTSocial = { friends: openDrawer, closeFriends: closeDrawer, player: openCard, isBlocked: isBlocked, blocked: blocked };
  try { window.dispatchEvent(new CustomEvent('tt-social')); } catch (e) { }
})();
