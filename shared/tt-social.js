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
    '.tts-rp .tts-hd .tts-av{width:42px;height:42px}.tts-rp .tts-hd small{display:block;margin-top:2px}.tts-rp .tts-bd{padding:4px 18px 20px}.tts-rp .tts-lb{padding-left:0;padding-right:0}' +
    '.tts-back{display:inline-flex;align-items:center;min-height:34px;margin:4px 0 0;padding:0;border:0;background:none;color:#c4b5fd;font:600 13px Inter,sans-serif;cursor:pointer}.tts-chev{flex:none;color:#8d86a3;font-size:20px;padding:0 4px}.tts-rp .tts-add{padding:0 18px 8px}.tts-rp .tts-bd .tts-row{margin:0 -8px}.tts-rp .tts-em{padding-left:0;padding-right:0}' +
    '.tts-mode{display:flex;gap:4px;margin:0 18px 12px;padding:4px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(237,232,220,.08)}.tts-mode button{flex:1;min-height:36px;border:0;border-radius:10px;background:none;color:#a39cb2;font:600 13px Inter,sans-serif;cursor:pointer}.tts-mode button.on{background:rgba(150,100,255,.22);color:#fff}' +
    '.tts-shot{display:flex;align-items:center;gap:12px;margin-top:10px}.tts-shot label{display:inline-flex;align-items:center}.tts-sv{position:relative;display:flex}.tts-sv img{max-height:64px;max-width:120px;border-radius:8px;border:1px solid rgba(237,232,220,.14)}.tts-sv .tts-x{position:absolute;top:-10px;right:-12px;width:26px;height:26px;font-size:16px;background:#151226;border:1px solid rgba(237,232,220,.18)}' +
    '.tts-ctx{font-size:12px!important;margin-top:4px}' +
    '.tts-rs{display:flex;flex-wrap:wrap;gap:7px}.tts-rs button{min-height:36px;padding:0 13px;border-radius:999px;border:1px solid rgba(237,232,220,.14);background:none;color:#cfc8dc;font:500 13px Inter,sans-serif;cursor:pointer}.tts-rs button:hover{border-color:rgba(209,188,255,.4)}.tts-rs button.on{border-color:#a78bfa;background:rgba(150,100,255,.18);color:#fff}' +
    '.tts-rp textarea{display:block;width:100%;box-sizing:border-box;padding:11px 12px;border-radius:12px;border:1px solid rgba(237,232,220,.12);background:#0a0910;color:#ede8dc;font:14px/1.5 Inter,sans-serif;resize:vertical;outline:none}.tts-rp textarea:focus{border-color:rgba(167,139,250,.6)}' +
    '.tts-rp .tts-err{padding:8px 0 0}.tts-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}' +
    '@media (max-width:640px){.tts-rp textarea{font-size:16px}}' +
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
      else if (c === 'report') { if (!me()) acct().signIn(); else openReport(p, h); }
    });
  }
  var RS = [['leaving', 'Left the game'], ['stalling', 'Stalling'], ['abuse', 'Abuse or harassment'], ['cheating', 'Cheating'], ['name', 'Offensive name or picture'], ['other', 'Something else']];
  var rp = null;
  function closeReport() { if (!rp) return; rp.remove(); rp = null; document.removeEventListener('keydown', rpKey); }
  function rpKey(e) { if (e.key === 'Escape') closeReport(); }
  var RK = 'tt.recent';
  function recentLocal() { try { var a = JSON.parse(localStorage.getItem(RK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function noteRecent() {
    if (!inGame()) return;
    var u = me(), mine = u && u.handle ? String(u.handle).toLowerCase() : '', seen = {}, a = recentLocal(), now = Date.now(), changed = false;
    document.querySelectorAll('[data-ph][data-pn]').forEach(function (el) {
      var h = String(el.getAttribute('data-ph') || '').toLowerCase(); if (!/^[a-z0-9_]{3,20}$/.test(h) || h === mine || seen[h]) return; seen[h] = 1;
      a = a.filter(function (x) { return x.handle !== h; }); a.unshift({ handle: h, name: el.getAttribute('data-pn') || h, avatar: el.getAttribute('data-pa') || '', at: now, room: roomCode() }); changed = true;
    });
    if (changed) try { localStorage.setItem(RK, JSON.stringify(a.slice(0, 20))); } catch (e) { }
  }
  if (inGame()) setInterval(noteRecent, 15000);
  addEventListener('pagehide', noteRecent);
  function ago(t) { var s = (Date.now() - new Date(t)) / 1e3; return s < 3600 ? Math.max(1, Math.round(s / 60)) + 'm ago' : s < 86400 ? Math.round(s / 3600) + 'h ago' : Math.round(s / 86400) + 'd ago'; }
  function pickRow(p, line) { return '<div class="tts-row" data-pick="' + esc(p.handle) + '" data-pn="' + esc(p.name || p.handle) + '" data-pa="' + esc(p.avatar || '') + '" data-room="' + esc(p.room || '') + '">' + av(p) + '<div class="w"><b>' + esc(p.name || p.handle) + '</b><small>' + esc(line) + '</small></div><span class="tts-chev">›</span></div>'; }
  function modeSeg(m) { return '<div class="tts-mode" role="tablist"><button type="button" role="tab" data-mode="player"' + (m === 'player' ? ' class="on" aria-selected="true"' : '') + '>A player</button><button type="button" role="tab" data-mode="bug"' + (m === 'bug' ? ' class="on" aria-selected="true"' : '') + '>A bug</button></div>'; }
  function openPicker(mode) {
    if (mode === 'bug') return openBug();
    css(); closeReport();
    if (!me()) { if (acct()) acct().signIn(); return; }
    noteRecent();
    rp = document.createElement('div'); rp.className = 'tts-dr tts-rp';
    rp.innerHTML = '<div class="tts-dp" role="dialog" aria-modal="true" aria-label="Report"><div class="tts-hd"><div style="flex:1;min-width:0"><h3>Report</h3><small>Who do you want to report?</small></div><button class="tts-x" aria-label="Close">×</button></div>' + modeSeg('player') +
      '<div class="tts-add"><input maxlength="32" placeholder="Search by name or handle" autocomplete="off" spellcheck="false" enterkeyhint="search"></div><div class="tts-bd"><p class="tts-em">Loading…</p></div></div>';
    document.body.appendChild(rp);
    var inp = rp.querySelector('input'), bd = rp.querySelector('.tts-bd'), recent = [], qt = null, qn = 0;
    function paintRecent() {
      var d = data(), fr = (d && d.friends || []).filter(function (f) { return !recent.some(function (r) { return r.handle === String(f.handle).toLowerCase(); }); });
      var h = recent.length ? '<div class="tts-lb">Played with recently</div>' + recent.map(function (r) { return pickRow(r, (r.ranked ? 'Ranked · ' : '') + 'Played ' + ago(r.at)); }).join('') : '';
      if (fr.length) h += '<div class="tts-lb">Friends</div>' + fr.map(function (f) { return pickRow(f, '@' + f.handle); }).join('');
      bd.innerHTML = h || '<p class="tts-em">Nobody you’ve played with yet. Search for them by name or handle above.</p>';
    }
    var loc = recentLocal().map(function (x) { return { handle: x.handle, name: x.name, avatar: x.avatar, at: x.at, room: x.room }; });
    recent = loc; paintRecent();
    acct().api('GET', '/recent-players').then(function (j) {
      var m = {}; loc.concat((j.players || []).map(function (x) { return { handle: String(x.handle).toLowerCase(), name: x.name, avatar: x.avatar, at: x.at, room: x.room, ranked: x.ranked }; })).forEach(function (x) {
        var o = m[x.handle]; if (!o || new Date(x.at) > new Date(o.at)) m[x.handle] = Object.assign({}, o || {}, x, { ranked: (o && o.ranked) || x.ranked });
      });
      recent = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return new Date(b.at) - new Date(a.at); }).slice(0, 15);
      if (!inp.value.trim()) paintRecent();
    }, function () { });
    inp.addEventListener('input', function () {
      clearTimeout(qt); var v = inp.value.trim().replace(/^@/, '');
      if (v.length < 2) { paintRecent(); return; }
      var n = ++qn; qt = setTimeout(function () {
        acct().api('GET', '/people?q=' + encodeURIComponent(v)).then(function (j) {
          if (n !== qn) return;
          var l = j.players || [];
          bd.innerHTML = l.length ? '<div class="tts-lb">Players</div>' + l.map(function (x) { return pickRow(x, '@' + x.handle); }).join('') : '<p class="tts-em">Nobody matches “' + esc(v) + '”.</p>';
        }, function (e) { if (n === qn) bd.innerHTML = '<p class="tts-em">' + esc(e && e.message || 'Search isn’t working right now') + '</p>'; });
      }, 250);
    });
    rp.addEventListener('click', function (e) {
      if (e.target === rp || e.target.closest('.tts-x')) { closeReport(); return; }
      if (e.target.closest('[data-mode=bug]')) { openBug(); return; }
      var r = e.target.closest('[data-pick]'); if (!r) return;
      openReport({ handle: r.dataset.pick, name: r.dataset.pn, avatar: r.dataset.pa }, r.dataset.pick, r.dataset.room, true);
    });
    document.addEventListener('keydown', rpKey);
    setTimeout(function () { if (matchMedia('(any-pointer: fine)').matches) inp.focus(); }, 60);
  }
  var BK = [['rules', 'A card or rule worked wrong', 'Which card, what you expected, and what happened instead.'], ['display', 'Something looks broken', 'Where on the page, and what it looked like.'], ['connection', 'Connection or lag', 'What you were doing when it happened, and how long it lasted.'], ['account', 'My account or decks', 'What went wrong with your account, profile or decks.'], ['other', 'Something else', 'What happened, and what you expected instead.']];
  function device() {
    var u = navigator.userAgent, m, b = (m = /Edg\/(\d+)/.exec(u)) ? 'Edge ' + m[1] : (m = /SamsungBrowser\/(\d+)/.exec(u)) ? 'Samsung Internet ' + m[1] : (m = /OPR\/(\d+)/.exec(u)) ? 'Opera ' + m[1] : (m = /Firefox\/(\d+)/.exec(u)) ? 'Firefox ' + m[1] : (m = /Chrome\/(\d+)/.exec(u)) ? 'Chrome ' + m[1] : (m = /Version\/(\d+).*Safari/.exec(u)) ? 'Safari ' + m[1] : 'Browser';
    var os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'unknown';
    return b + ' on ' + os + ', ' + innerWidth + '×' + innerHeight + (matchMedia('(any-pointer: fine)').matches ? ', mouse' : ', touch');
  }
  function bugLog() {
    var t = (window.__engTrail || []).slice(-40), er = acct() && acct().errors ? acct().errors() : [];
    return (er.length ? 'Errors on this page:\n' + er.join('\n') + '\n\n' : '') + (t.length ? 'Last game steps:\n' + t.join('\n') : '');
  }
  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('Couldn’t read that image')); }, 'image/jpeg', .86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('That file isn’t an image')); };
      img.src = url;
    });
  }
  function openBug() {
    css(); closeReport();
    if (!me()) { if (acct()) acct().signIn(); return; }
    var code = roomCode(), shot = null;
    rp = document.createElement('div'); rp.className = 'tts-dr tts-rp';
    rp.innerHTML = '<div class="tts-dp" role="dialog" aria-modal="true" aria-label="Report a bug"><div class="tts-hd"><div style="flex:1;min-width:0"><h3>Report</h3><small>Something not working? Tell the studio.</small></div><button class="tts-x" aria-label="Close">×</button></div>' + modeSeg('bug') +
      '<div class="tts-bd"><div class="tts-lb">What kind of bug</div><div class="tts-rs">' + BK.map(function (k) { return '<button type="button" data-k="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      '<div class="tts-lb">What happened</div><textarea maxlength="2000" rows="5" placeholder="What happened, and what you expected instead."></textarea>' +
      '<div class="tts-shot"><label class="tts-b"><input type="file" accept="image/*" hidden>Add a screenshot</label><span class="tts-sv"></span></div>' +
      '<p class="tts-em tts-ctx">Sent with it: this page, your device' + (code ? ', room ' + esc(code) : '') + ((window.__engTrail || []).length ? ', and the game’s last few steps' : '') + ', so the studio can reproduce it.</p>' +
      '<div class="tts-err" role="alert"></div><div class="tts-ft"><button class="tts-b" type="button" data-x>Cancel</button><button class="tts-b m" type="button" data-go>Send bug report</button></div></div></div>';
    document.body.appendChild(rp);
    var kind = '', ta = rp.querySelector('textarea'), err = rp.querySelector('.tts-err'), go = rp.querySelector('[data-go]'), fi = rp.querySelector('input[type=file]'), sv = rp.querySelector('.tts-sv');
    fi.onchange = function () {
      var f = fi.files && fi.files[0]; fi.value = ''; if (!f) return; err.textContent = '';
      shrink(f).then(function (b) { shot = b; var u = URL.createObjectURL(b); sv.innerHTML = '<img alt="Screenshot" src="' + u + '"><button type="button" class="tts-x" data-rmshot aria-label="Remove screenshot">×</button>'; fi.parentNode.lastChild.nodeValue = 'Change screenshot'; }, function (x) { err.textContent = x.message; });
    };
    rp.addEventListener('click', function (e) {
      if (e.target === rp || e.target.closest('.tts-hd .tts-x,[data-x]')) { closeReport(); return; }
      if (e.target.closest('[data-mode=player]')) { openPicker(); return; }
      if (e.target.closest('[data-rmshot]')) { shot = null; sv.innerHTML = ''; fi.parentNode.lastChild.nodeValue = 'Add a screenshot'; return; }
      var k = e.target.closest('[data-k]');
      if (k) { kind = k.dataset.k; rp.querySelectorAll('[data-k]').forEach(function (x) { x.classList.toggle('on', x === k); }); ta.placeholder = BK.filter(function (b) { return b[0] === kind; })[0][2]; err.textContent = ''; return; }
      if (e.target.closest('[data-go]')) {
        if (!kind) { err.textContent = 'Pick what kind of bug it is first.'; return; }
        if (ta.value.trim().length < 4) { err.textContent = 'Tell the studio what happened.'; ta.focus(); return; }
        go.disabled = true; go.textContent = 'Sending…'; err.textContent = '';
        (shot ? acct().api('POST', '/bug/shot', shot, true).then(function (j) { return j.shot; }) : Promise.resolve(null)).then(function (key) {
          return acct().api('POST', '/bug', { category: kind, note: ta.value.trim(), page: location.pathname + location.search.replace(/token=[^&]*/g, ''), device: device(), room: code, log: bugLog(), shot: key });
        }).then(function () {
          closeReport(); toast('Bug sent. You’ll get a note on the site when it’s sorted.');
        }, function (x) { err.textContent = x && x.message || 'Couldn’t send that. Try again in a moment.'; go.disabled = false; go.textContent = 'Send bug report'; });
      }
    });
    document.addEventListener('keydown', rpKey);
  }
  function openReport(p, h, room, picked) {
    css(); closeReport();
    var code = roomCode() || room || '', ctx = inGame() ? (code ? 'room' : 'game') : room ? 'room' : picked ? 'picker' : 'profile', pick = inGame() ? 'leaving' : '';
    rp = document.createElement('div'); rp.className = 'tts-dr tts-rp';
    rp.innerHTML = '<div class="tts-dp" role="dialog" aria-modal="true" aria-label="Report a player"><div class="tts-hd">' + av(p) + '<div style="flex:1;min-width:0"><h3>Report @' + esc(h) + '</h3><small>Only the studio sees this. They won’t know it was you.</small></div><button class="tts-x" aria-label="Close">×</button></div>' +
      '<div class="tts-bd">' + (picked ? '<button type="button" class="tts-back" data-back>‹ Pick someone else</button>' : '') + '<div class="tts-lb">What happened</div><div class="tts-rs">' + RS.map(function (r) { return '<button type="button" data-r="' + r[0] + '"' + (r[0] === pick ? ' class="on"' : '') + '>' + r[1] + '</button>'; }).join('') + '</div>' +
      '<div class="tts-lb">Details</div><textarea maxlength="1000" rows="5" placeholder="What did they do? Turn numbers and what you saw help the most."></textarea>' +
      (code ? '<p class="tts-em" style="font-size:12px">Room ' + esc(code) + ' is attached so the studio can check the game.</p>' : '') +
      '<div class="tts-err" role="alert"></div><div class="tts-ft"><button class="tts-b" type="button" data-x>Cancel</button><button class="tts-b m" type="button" data-go>Send report</button></div></div></div>';
    document.body.appendChild(rp);
    var reason = pick, ta = rp.querySelector('textarea'), err = rp.querySelector('.tts-err'), go = rp.querySelector('[data-go]');
    rp.addEventListener('click', function (e) {
      if (e.target === rp || e.target.closest('.tts-x,[data-x]')) { closeReport(); return; }
      if (e.target.closest('[data-back]')) { openPicker(); return; }
      var r = e.target.closest('[data-r]'); if (r) { reason = r.dataset.r; rp.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', x === r); }); err.textContent = ''; return; }
      if (e.target.closest('[data-go]')) {
        if (!reason) { err.textContent = 'Pick what happened first.'; return; }
        if (reason === 'other' && !ta.value.trim()) { err.textContent = 'Tell the studio what happened.'; ta.focus(); return; }
        go.disabled = true; go.textContent = 'Sending…';
        acct().api('POST', '/report', { handle: h, reason: reason, note: ta.value.trim(), context: ctx, ref: code || '' }).then(function () {
          closeReport(); toast('Report sent. Thanks for looking out for the table.');
        }, function (x) { err.textContent = x && x.message || 'Couldn’t send that. Try again in a moment.'; go.disabled = false; go.textContent = 'Send report'; });
      }
    });
    document.addEventListener('keydown', rpKey);
  }
  function block(h, rel) {
    var a = blocked(); if (a.indexOf(h) < 0) a.push(h); setBlocked(a);
    if (rel && rel !== 'none' && me()) call('remove', h);
    toast('Blocked @' + h); paint();
  }
  function unblock(h) { setBlocked(blocked().filter(function (x) { return x !== h; })); }

  var lp = null, lpFired = 0;
  function target(e) { var t = e.target && e.target.closest ? e.target.closest('[data-ph][data-pn]') : null; return t && t.getAttribute('data-ph') ? t : null; }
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

  window.TTSocial = { kit: { device: device, bugLog: bugLog, shrink: shrink, recent: recentLocal, ago: ago, av: av, noteRecent: noteRecent }, report: openPicker, bug: openBug, friends: openDrawer, closeFriends: closeDrawer, player: openCard, isBlocked: isBlocked, blocked: blocked };
  try { window.dispatchEvent(new CustomEvent('tt-social')); } catch (e) { }
})();
