/* Noctem shared profile renderer. Builds a profile page from JSON blocks, the same blocks as the studio
   site's profile pages (hero, heading, feature, cards, text, image, spacer), plus a decks block for
   Noctem Tabletop. Safe for public users: everything is escaped, links only to https/mailto or the
   site's own pages, images only over https, block types are fixed, and every field has a size cap.
   Usage:  NoctemProfile.render(element, data, { decks })   decks = the owner's public decks, if any.
   It doesn't fetch anything itself: each site decides where profiles come from. */
(function () {
  'use strict';
  var TONES = { violet: ['#a855f7', '#d1bcff'], rose: ['#ff6b6b', '#ffb4ab'], amber: ['#ffb783', '#ffb783'], green: ['#10b981', '#6ee7b7'], blue: ['#60a5fa', '#bfdbfe'], white: ['#ede8dc', '#ede8dc'] };
  var MANA = { W: '#f3ecd0', U: '#7fb3f0', B: '#a99bb5', R: '#f08a6c', G: '#7fcf8f', C: '#cfc8d8' };
  var LIMIT = { blocks: 40, items: 12, chips: 10, buttons: 4, short: 80, title: 120, text: 2400, url: 500, decks: 24 };
  var GH = '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>';
  var BRK_ICO = '<svg class="pf-brk-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20 6v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3.5z"/><path d="M9 12.2 12 9.5l3 2.7" stroke-linecap="round"/></svg>';
  var EYE_ICO = '<svg class="pf-stat-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var HRT_ICO = '<svg class="pf-stat-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  var STAR_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';

  function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function para(s, n) { return esc(cut(s, n || LIMIT.text)).replace(/\n{2,}/g, '</p><p class="muted">').replace(/\n/g, '<br/>'); }
  function href(u) {
    u = cut(String(u || '').trim(), LIMIT.url);
    if (!u) return '';
    if (/^(https:|mailto:)/i.test(u) || /^\/(?!\/)/.test(u) || /^#[\w-]*$/.test(u) || /^[\w-]+\.html([?#][\w=&%#.-]*)?$/.test(u)) return u;
    return '';
  }
  function src(u, local) { u = String(u || '').trim(); if (local && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+\/=]+$/i.test(u) && u.length < 1.5e6) return u; u = cut(u, LIMIT.url); return /^https:\/\/[^\s"'<>]+$/i.test(u) || /^\/?assets\/[\w./-]+$/.test(u) ? u : ''; }
  function pos(p) { return /^\d{1,3}(\.\d)?% \d{1,3}(\.\d)?%$/.test(p || '') ? ' style="object-position:' + p + '"' : ''; }
  function ext(u) { return /^https:/i.test(u) && u.indexOf(location.host) < 0; }
  function icon(n, fill) { if (!n) return ''; if (n === 'github') return GH; return '<span class="material-symbols-outlined' + (fill ? ' ms-fill' : '') + '">' + esc(cut(String(n).replace(/[^a-z0-9_]/gi, ''), 40)) + '</span>'; }
  function link(u, cls, inner, attrs) {
    var h = href(u);
    if (!h) return '<div class="' + cls + '"' + (attrs || '') + '>' + inner + '</div>';
    return '<a href="' + esc(h) + '" class="' + cls + '"' + (ext(h) ? ' target="_blank" rel="noopener noreferrer nofollow"' : '') + (attrs || '') + '>' + inner + '</a>';
  }
  function list(a, n) { return Array.isArray(a) ? a.slice(0, n) : []; }
  function chips(items) {
    items = list(items, LIMIT.chips); if (!items.length) return '';
    return '<div class="chips">' + items.map(function (c) {
      if (typeof c === 'string') c = { text: c };
      var t = TONES[c.color] || (/^#[0-9a-f]{6}$/i.test(c.color || '') ? [c.color, c.color] : null);
      var dot = c.dot === false || !t ? '' : '<span class="dot" style="background:' + t[0] + ';box-shadow:0 0 8px ' + t[0] + '"></span>';
      return '<span class="chip' + (c.color === 'rose' && c.dot === false ? ' red' : '') + '">' + dot + esc(cut(c.text, LIMIT.short)) + '</span>';
    }).join('') + '</div>';
  }
  var LOCAL = false;   // photos saved on this device (data: URLs) are only shown on the owner's own device
  function pic(b, cls) { var mc = /^[A-Za-z0-9_]{2,16}$/.test(b.mc || '') ? 'https://mc-heads.net/avatar/' + b.mc + '/256' : '', s = mc || src(b.image, LOCAL); return s ? '<div class="' + cls + (mc ? ' is-mc' : '') + '"><img src="' + esc(s) + '" alt="" decoding="async" referrerpolicy="no-referrer"/></div>' : ''; }
  function oneOf(v, ok, d) { return ok.indexOf(v) >= 0 ? v : d; }

  var R = {
    hero: function (b, ctx) {
      var shape = oneOf(b.shape, ['portrait', 'square', 'round'], 'portrait'), lay = oneOf(b.layout, ['left', 'right', 'center'], 'left');
      // Verified badges come from the server (ctx.badges), never from the profile itself.
      var badges = (ctx && ctx.badges || []).filter(function (x) { return x && /^[a-z]{2,16}$/.test(x.id || ''); }).slice(0, 3).map(function (x) {
        return '<span class="pf-badge pf-badge--' + x.id + '" title="Verified by Noctem"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.3z" fill="currentColor"/><path d="M8.2 12.2l2.5 2.5 5-5" fill="none" stroke="#0b0a10" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' + esc(cut(x.label, 20)) + '</span>';
      }).join('');
      var first = !ctx._hero; ctx._hero = true;
      var who = '<span class="eyebrow">' + esc(cut(b.eyebrow, LIMIT.short)) + '</span><h1 class="h-display">' + esc(cut(b.name, LIMIT.short)) + '</h1>' + (badges ? '<div class="pf-badges">' + badges + '</div>' : '') + (first ? colorsRow(ctx.look) : '');
      var btns = list(b.buttons, LIMIT.buttons).filter(function (x) { return x && x.label; }).map(function (x) {
        return link(x.href, 'btn ' + (x.style === 'line' ? 'btn-line' : x.style === 'blood' ? 'btn-blood' : 'btn-main'), icon(x.icon) + esc(cut(x.label, 40)));
      }).join('');
      return '<section class="section pad-top' + (first && ctx.look && ctx.look.bg ? ' pfs-hasbg pfs-bg--' + lay + (src(b.image, LOCAL) || /^[A-Za-z0-9_]{2,16}$/.test(b.mc || '') ? ' pfs-bg--img' : '') : '') + '">' + (first ? banner(ctx.look) : '') + '<div class="wrap"><div class="pf-hero pf-hero--' + lay + ' pf-shape--' + shape + (src(b.image, LOCAL) || /^[A-Za-z0-9_]{2,16}$/.test(b.mc || '') ? '' : ' pf-hero--noimg') + '">' +
        '<div class="pf-hero-top">' + pic(b, 'pf-portrait') + '<div class="pf-who pf-who--m">' + who + '</div></div>' +
        '<div class="pf-hero-copy"><div class="pf-who pf-who--d">' + who + '</div>' +
        (b.bio ? '<p class="lead">' + para(b.bio, 1200) + '</p>' : '') +
        (b.tags && b.tags.length ? '<div class="pf-tags">' + chips(b.tags) + '</div>' : '') +
        (btns ? '<div class="btn-row">' + btns + '</div>' : '') + '</div></div></div></section>';
    },
    heading: function (b) {
      return '<section class="pf-head"><div class="wrap"><div data-reveal class="sec-head">' + icon(b.icon, true) + '<h2>' + esc(cut(b.title, LIMIT.short)) + '</h2><div class="rule"></div>' + (b.tag ? '<span class="tag">' + esc(cut(b.tag, 40)) + '</span>' : '') + '</div></div></section>';
    },
    feature: function (b) {
      var img = src(b.image, LOCAL);
      var inner = (img ? '<div class="pf-cover"><img src="' + esc(img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"' + pos(b.pos) + '/></div>' : '') +
        '<div class="pf-feat-body">' + chips(b.chips) + '<h3 class="h-card">' + esc(cut(b.title, LIMIT.title)) + '</h3>' + (b.text ? '<p class="muted">' + para(b.text) + '</p>' : '') + (b.cta && href(b.href) ? '<span class="pf-more">' + esc(cut(b.cta, 40)) + ' ' + icon('arrow_forward') + '</span>' : '') + '</div>';
      return '<section class="pf-tight"><div class="wrap">' + link(b.href, 'card ' + (b.tone === 'violet' ? '' : 'red ') + 'pf-feat' + (img ? '' : ' no-img') + (b.flip ? ' flip' : ''), inner, ' data-reveal') + '</div></section>';
    },
    cards: function (b) {
      var items = list(b.items, LIMIT.items).map(function (c) {
        c = c || {};
        var go = href(c.href) ? '<span class="material-symbols-outlined go">arrow_outward</span>' : '';
        var body = go + (c.icon ? '<div class="badge ' + (c.tone === 'rose' ? 'red' : c.tone === 'amber' ? 'amber' : '') + '">' + icon(c.icon) + '</div>' : '') +
          (c.chips && c.chips.length ? '<div style="margin-bottom:12px">' + chips(c.chips) + '</div>' : '') +
          '<h3 class="h-card">' + esc(cut(c.title, LIMIT.title)) + '</h3>' + (c.text ? '<p class="muted">' + para(c.text, 600) + '</p>' : '');
        return link(c.href, 'card card-pad' + (href(c.href) ? '' : ' hoverable'), body, ' data-reveal');
      }).join('');
      return '<section class="pf-tight"><div class="wrap"><div class="grid g' + (b.cols == 2 ? 2 : b.cols == 4 ? 4 : 3) + '">' + items + '</div></div></section>';
    },
    text: function (b) {
      return '<section class="pf-tight"><div class="wrap"><div data-reveal class="card card-pad pf-text' + (b.center ? ' center' : '') + '">' + (b.title ? '<h3 class="h-card">' + esc(cut(b.title, LIMIT.title)) + '</h3>' : '') + '<p class="muted">' + para(b.text) + '</p></div></div></section>';
    },
    image: function (b) {
      var s = src(b.image, LOCAL); if (!s) return '';
      return '<section class="pf-tight"><div class="wrap"><figure data-reveal class="pf-figure pf-figure--' + oneOf(b.shape, ['wide', 'tall', 'square'], 'wide') + '"><img src="' + esc(s) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"' + pos(b.pos) + '/>' + (b.caption ? '<figcaption>' + esc(cut(b.caption, 200)) + '</figcaption>' : '') + '</figure></div></section>';
    },
    ranked: function (b, ctx) { return R.matches(b, ctx); },
    signature: function (b, ctx) {
      var c = b.card && typeof b.card === 'object' ? b.card : null, img = c ? src(c.img, LOCAL) : '';
      if (img && ctx.sigIn === b) return '';
      if (!img) return LOCAL ? '<section class="pf-tight"><div class="wrap"><div class="card pfs-empty" data-reveal>' + icon('playing_cards') + '<p>Pick your signature card in the studio.</p></div></div></section>' : '';
      var nm = esc(cut(c.name, 120)), set = esc(cut(c.setName || '', 60)), lay = b.layout === 'right' ? ' pfs-sig--r' : '';
      return '<section class="pf-tight"><div class="wrap"><div class="pfs-sig' + lay + '" data-reveal>' +
        '<div class="pfs-sigcard pfs-tilt' + (c.foil ? ' pf-foiled' : '') + '"><img src="' + esc(img) + '" alt="' + nm + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"/>' + (c.foil ? '<i class="pf-fl"></i>' : '') + '<i class="pf-glint"></i></div>' +
        '<div class="pfs-sigtxt"><span class="eyebrow">' + esc(cut(b.label || 'My signature card', 40)) + '</span><h3 class="h-card">' + nm + '</h3>' +
        (set || c.foil ? '<span class="pfs-sigset">' + set + (set && c.foil ? ' · ' : '') + (c.foil ? '<em>Foil</em>' : '') + '</span>' : '') +
        (b.note ? '<p class="muted">' + para(b.note, 600) + '</p>' : '') + '</div></div></div></section>';
    },
    commanders: function (b, ctx) {
      var n = +b.n === 5 ? 5 : 3, list = ctx.stats && Array.isArray(ctx.stats.commanders) ? ctx.stats.commanders : statsFrom(ctx).commanders;
      list = list.slice(0, n);
      var body = list.length ? list.map(function (c, i) {
        var art = src(c.art), g = +c.games || 0, w = +c.wins || 0, pct = g ? Math.round(w / g * 100) : 0;
        return '<div class="pfs-cm" role="listitem"><span class="pfs-cmn">' + (i + 1) + '</span><i class="pfs-dot"' + (art ? ' style="background-image:url(\'' + esc(art) + '\')"' : '') + '>' + (art ? '' : initial(c.cmdr)) + '</i>' +
          '<div class="pfs-cmt"><strong title="' + esc(cut(c.cmdr, 240)) + '">' + esc(cut(shortCm(c.cmdr), 120)) + '</strong><span>' + g + (g === 1 ? ' game' : ' games') + ' · ' + w + (w === 1 ? ' win' : ' wins') + '</span></div>' +
          '<div class="pfs-cmr"><b>' + pct + '%</b><span>win rate</span><i style="--w:' + pct + '%"></i></div></div>';
      }).join('') : '<p class="pfs-mnote">No finished games yet. Commanders you play in Rooms show up here.</p>';
      return '<section class="pf-tight"><div class="wrap"><div class="card pfs-cms" role="list" data-reveal>' + body + '</div></div></section>';
    },
    rivals: function (b, ctx) {
      var want = rivalHandles(b), got = ctx.stats && Array.isArray(ctx.stats.rivals) ? ctx.stats.rivals : statsFrom(ctx, want).rivals;
      if (!want.length && !got.length) return LOCAL ? '<section class="pf-tight"><div class="wrap"><div class="card pfs-empty" data-reveal>' + icon('swords') + '<p>Pick up to 3 rivals in the studio.</p></div></div></section>' : '';
      var by = {}; got.forEach(function (r) { if (r && r.handle) by[String(r.handle).toLowerCase()] = r; });
      var rows = (want.length ? want : got.map(function (r) { return String(r.handle).toLowerCase(); })).map(function (h) { return by[h] || (LOCAL ? { handle: h, name: h, games: 0, wins: 0, losses: 0 } : null); }).filter(Boolean);
      if (!rows.length) return '';
      return '<section class="pf-tight"><div class="wrap"><div class="pfs-rivals pfs-rv' + rows.length + '" data-reveal>' + rows.map(function (r) {
        var av = src(r.avatar), h = /^[a-z0-9_]{3,20}$/i.test(r.handle || '') ? r.handle : '', g = +r.games || 0, w = +r.wins || 0, l = +r.losses || 0;
        var lead = w > l ? 'up' : w < l ? 'down' : 'even';
        var inner = '<i class="pfs-dot pfs-rvav"' + (av ? ' style="background-image:url(\'' + esc(av) + '\')"' : '') + '>' + (av ? '' : initial(r.name || h)) + '</i>' +
          '<div class="pfs-rvwho"><strong>' + esc(cut(r.name || h, 40)) + '</strong><span>@' + esc(h) + '</span></div>' +
          '<div class="pfs-rvrec ' + lead + '" title="Wins and losses against them"><b>' + w + '<i>–</i>' + l + '</b><span>' + (g ? g + (g === 1 ? ' game together' : ' games together') : 'no games together yet') + '</span></div>' +
          (r.last ? '<small>Last played ' + esc(when(r.last)) + '</small>' : '');
        return h ? '<a class="card pfs-rival" href="/u/' + encodeURIComponent(h) + '" data-hc="' + esc(h) + '">' + inner + '</a>' : '<div class="card pfs-rival">' + inner + '</div>';
      }).join('') + '</div></div></section>';
    },
    /* Tabletop: the owner's finished games from Rooms, newest first. b.mode = the tab it opens on; b.n = how many show at first. */
    matches: function (b, ctx) {
      var M = ctx.matches || null, mode = oneOf(b.mode, ['all', 'ranked', 'casual'], 'all'), n = b.n == 5 ? 5 : 10;
      var rows = M && Array.isArray(M.matches) ? M.matches.filter(function (m) { return m && (mode === 'all' || m.mode === mode); }) : null;
      var tabs = [['all', 'All'], ['ranked', 'Ranked'], ['casual', 'Casual']].map(function (t) { return '<button type="button" data-pfm="' + t[0] + '" aria-pressed="' + (t[0] === mode) + '">' + t[1] + '</button>'; }).join('');
      var body = rows ? (rows.length ? rows.slice(0, n).map(matchRow).join('') : matchEmpty(mode, ctx)) : '<div class="pfs-mnote">Loading games…</div>';
      var more = rows && (rows.length > n || (M.more && mode === 'all')) ? moreBtn() : '';
      return '<section class="pf-tight"><div class="wrap"><div data-reveal class="card pfs-matches" data-pfm-mode="' + mode + '" data-pfm-n="' + n + '"' + (ctx.handle ? ' data-pfm-h="' + esc(ctx.handle) + '"' : '') + (rows ? '' : ' data-pfm-pending="1"') + '>' +
        '<div class="pfs-mhead"><div class="pfs-filter" role="group" aria-label="Which games">' + tabs + '</div></div><div class="pfs-mlist" role="list">' + body + '</div>' + more + '</div></div></section>';
    },
    spacer: function (b) { return '<div class="pf-spacer pf-spacer--' + oneOf(b.size, ['s', 'm', 'l'], 'm') + '" aria-hidden="true"></div>'; },
    /* Tabletop: the owner's public decks. b.show = 'favourites' or 'all' (default). */
    decks: function (b, ctx) {
      var all = (ctx.decks || []).filter(function (d) { return d && (b.show !== 'favourites' || d.fav); });
      if (!all.length) return '';
      var cols = b.cols == 2 ? 2 : b.cols == 4 ? 4 : 3, L = ctx.layout || null;
      var looks = !!L && b.secs !== 'off';
      function card(d, big, pinned) {
        var art = src(d.art), pips = list(d.colors, 5).filter(function (c) { return /^[WUBRGC]$/.test(c); }).map(function (c) { return '<i class="ms ms-' + c.toLowerCase() + ' ms-cost" aria-label="' + c + '"></i>'; }).join('');
        var brk = +d.bracket || 0;
        var dest = d.href || (d.handle && d.id ? '/decks?u=' + encodeURIComponent(d.handle) + '&d=' + encodeURIComponent(d.id) : (d.id ? '/decks#d=' + encodeURIComponent(d.id) : ''));
        var stats = (d.views != null || d.hearts != null) ? '<span class="pf-stats">' + (d.hearts != null ? '<span title="Hearts">' + HRT_ICO + (+d.hearts || 0) + '</span>' : '') + (d.views != null ? '<span title="Views">' + EYE_ICO + (+d.views || 0) + '</span>' : '') + '</span>' : '';
        var lk = d.look || {}, cm = list(d.cmdrArts, 2).map(function (u) { return src(u); }).filter(Boolean), cover = src(d.cover);
        var bg = function (u) { var q = lk.pos && lk.pos[u]; q = Array.isArray(q) && q.length === 2 ? q : [50, 22]; return 'background-image:url(\'' + esc(u) + '\');background-position:' + Math.max(0, Math.min(100, +q[0] || 0)) + '% ' + Math.max(0, Math.min(100, +q[1] || 0)) + '%'; };
        var artH;
        if (!cover && cm.length > 1) { var a1 = lk.flip ? cm[1] : cm[0], a2 = lk.flip ? cm[0] : cm[1]; artH = '<div class="pf-deck-art pf-duo ' + (lk.duo === 'blend' ? 'pf-blend' : 'pf-split') + '"><i class="pf-a" style="' + bg(a1) + '"></i><i class="pf-b" style="' + bg(a2) + '"></i>' + DUOLINE + '</div>'; }
        else { var u1 = cover || cm[0] || art; artH = '<div class="pf-deck-art"' + (u1 ? ' style="' + bg(u1) + '"' : '') + '></div>'; }
        var t = looks ? tintOf(d) : null, fo = looks && !!d.foil;
        var inner = artH + (t ? '<div class="pf-tint"></div>' : '') + (fo ? '<div class="pf-fl"></div><div class="pf-glint"></div>' : '') +
          (d.fav ? '<span class="pf-fav" title="Favorite" aria-label="Favorite">' + STAR_ICO + '</span>' : '') +
          '<div class="pf-deck-top">' + (pinned ? '<span class="pf-tag pf-pinned">' + PIN_ICO + 'Pinned</span>' : '') + (d.primer ? '<span class="pf-tag">Primer</span>' : '') + (d.vis === 'unlisted' || d.vis === 'private' ? '<span class="pf-tag pf-vis">' + (d.vis === 'private' ? 'Private' : 'Unlisted') + '</span>' : '') + '<h3 class="h-card">' + esc(cut(d.name, LIMIT.title)) + '</h3>' +
          (big && d.commander && d.commander !== d.name ? cmLine(d.commander) : '') + '</div>' +
          '<div class="pf-deck-meta"><span class="pf-pips">' + pips + '</span>' + (brk ? '<span class="pf-brk" title="Bracket ' + brk + '">' + BRK_ICO + brk + '</span>' : '') + stats + '</div>' + (t ? '<div class="pf-ring"></div>' : '');
        return link(dest, 'card pf-deck' + (big ? ' pf-deck--big' : '') + (t ? ' pf-tinted' : '') + (fo ? ' pf-foiled' : ''), inner, ' data-reveal' + (t ? ' style="--tc:' + t.tc + ';--tg:' + t.tg + '"' : ''));
      }
      function grid(ds, pins) {
        ds = ds.slice(0, LIMIT.decks);
        var max = pins && ds.length > 1 ? (cols === 4 ? 2 : cols === 3 ? 1 : 0) : 0, n = 0;
        var sg = ctx.sigIn && !ctx._sigDone ? sigTile(ctx.sigIn) : '', put = false; if (sg) ctx._sigDone = true;
        var out = ds.map(function (d) { var big = d.pin && n < max; if (big) n++; var h = card(d, big, pins && d.pin); if (sg && !put && big) { put = true; h += sg; } return h; });
        if (sg && !put) out.unshift(sg);
        return '<div class="grid g' + cols + ' pf-dgrid' + (sg ? ' pf-hassig' : '') + '">' + out.join('') + '</div>';
      }
      var secs = L && b.secs !== 'off' && Array.isArray(L.secs) ? L.secs : [];
      function row(d) {
        var dest = d.href || (d.handle && d.id ? '/decks?u=' + encodeURIComponent(d.handle) + '&d=' + encodeURIComponent(d.id) : (d.id ? '/decks#d=' + encodeURIComponent(d.id) : ''));
        var pips = list(d.colors, 5).filter(function (c) { return /^[WUBRGC]$/.test(c); }).map(function (c) { return '<i class="ms ms-' + c.toLowerCase() + ' ms-cost" aria-label="' + c + '"></i>'; }).join('');
        var t = looks ? tintOf(d) : null, brk = +d.bracket || 0, fmt = String(d.format || '');
        var kind = brk ? '<span class="pf-brk" title="Bracket ' + brk + '">' + BRK_ICO + brk + '</span>' : fmt && fmt !== 'commander' ? esc(cut(fmt === 'noctem' ? 'Noctem Commander' : fmt === 'anything' ? 'Anything Goes' : fmt.charAt(0).toUpperCase() + fmt.slice(1), 20)) : '<span class="pf-dim">—</span>';
        var when = +d.at ? new Date(+d.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
        var inner = '<span class="pf-dln">' + (looks && d.pin ? '<i class="pf-dlpin" title="Pinned">' + PIN_ICO + '</i>' : '') + '<b>' + esc(cut(d.name, LIMIT.title)) + '</b>' + (d.fav ? '<i class="pf-dlfav" title="Favorite">' + STAR_ICO + '</i>' : '') + '</span>' +
          '<span class="pf-pips">' + pips + '</span><span>' + kind + '</span><span class="pf-dlt">' + esc(when) + '</span>' +
          '<span class="pf-dls">' + (d.hearts != null ? +d.hearts || 0 : '') + '</span><span class="pf-dls">' + (d.views != null ? +d.views || 0 : '') + '</span>';
        return link(dest, 'pf-dlr' + (t ? ' pf-dltint' : ''), inner, ' role="row"' + (t ? ' style="--tc:' + t.tc + '"' : ''));
      }
      function table(ds) {
        return '<div class="pf-dlist" role="table" aria-label="Decks"><div class="pf-dlr pf-dlh" role="row"><span>Name</span><span>Colors</span><span>Bracket</span><span class="pf-dlt">Updated</span><span class="pf-dls" title="Hearts">' + HRT_ICO + '</span><span class="pf-dls" title="Views">' + EYE_ICO + '</span></div>' + ds.slice(0, 60).map(row).join('') + '</div>';
      }
      var pref = ''; try { pref = LOCAL ? '' : localStorage.getItem('tt.pfview') || ''; } catch (e) {}
      var view = pref === 'list' || pref === 'cards' ? pref : b.view === 'list' ? 'list' : 'cards';
      var VIEWIC = { cards: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>', list: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/></svg>' };
      var bar = '<div class="pf-dvbar"><div class="pf-dvseg" role="group" aria-label="Deck view">' + ['cards', 'list'].map(function (v) { return '<button type="button" data-pfview="' + v + '" aria-pressed="' + (view === v) + '" title="' + (v === 'cards' ? 'Cards' : 'List') + '">' + VIEWIC[v] + '<span>' + (v === 'cards' ? 'Cards' : 'List') + '</span></button>'; }).join('') + '</div></div>';
      function wrap(cards, flat, extra) { return '<section class="pf-tight pf-dwrap pf-dv-' + view + '"' + (extra || '') + '><div class="wrap">' + bar + '<div class="pf-dvc">' + cards + '</div><div class="pf-dvl">' + table(flat) + '</div></div></section>'; }
      if (!L || b.secs === 'off') return wrap(grid(all.slice(0, LIMIT.decks), false), all);
      var custom = L.order === 'custom', ids = {}, groups = { '': [] };
      secs.forEach(function (s) { ids[s.id] = 1; groups[s.id] = []; });
      all.forEach(function (d, i) { d._i = i; (groups[d.sec && ids[d.sec] ? d.sec : ''] || groups['']).push(d); });
      function sorted(a) {
        a = a.slice();
        if (custom) a.sort(function (x, y) { var p = typeof x.ord === 'number', q = typeof y.ord === 'number'; return p && q ? x.ord - y.ord || x._i - y._i : p ? -1 : q ? 1 : x._i - y._i; });
        return a.filter(function (d) { return d.pin; }).concat(a.filter(function (d) { return !d.pin; }));
      }
      var shown = secs.filter(function (s) { return groups[s.id].length; }), main = sorted(groups['']);
      var h = main.length ? grid(main, true) : '';
      shown.forEach(function (s, k) {
        var ds = sorted(groups[s.id]), cs = 'WUBRGC'.split('').filter(function (c) { return s.p.indexOf(c) >= 0; });
        var tone = cs.map(function (c) { return SECTONE[c]; }), line = tone.length ? ' style="background:linear-gradient(90deg,' + (tone.length === 1 ? tone[0] + ',' + tone[0] + '88' : tone.join(',')) + ',transparent);height:2px;border-radius:2px"' : '';
        h += '<div class="pf-dsec' + (main.length || k ? ' pf-dsec--hid' : '') + '" data-dsec="' + k + '"><div class="sec-head pf-dsh">' + (cs.length ? '<span class="pf-dsp">' + cs.map(function (c) { return '<i class="ms ms-' + c.toLowerCase() + ' ms-cost"></i>'; }).join('') + '</span>' : '') +
          '<h2>' + esc(cut(s.n, 40)) + '</h2><div class="rule"' + line + '></div><span class="tag">' + ds.length + ' deck' + (ds.length === 1 ? '' : 's') + '</span></div>' + grid(ds, true) + '</div>';
      });
      var hid = shown.length - (main.length ? 0 : 1);
      if (hid > 0) h += '<div class="pf-dmore-w"><button type="button" class="pf-dmore" data-pfmore><b><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>More</b><small></small></button></div>';
      var flat = main.concat.apply(main, shown.map(function (s) { return sorted(groups[s.id]); }));
      flat = flat.filter(function (d) { return d.pin; }).concat(flat.filter(function (d) { return !d.pin; }));
      return wrap(h, flat, ' data-pfsecs=\'' + esc(JSON.stringify(shown.map(function (s) { return [s.n, s.p, groups[s.id].length]; }))) + '\'');
    }
  };

  var DUOLINE = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="58" y1="-2" x2="42" y2="102" stroke="#ffe8c8" stroke-width="7" opacity=".4" style="filter:blur(3px)" vector-effect="non-scaling-stroke"/><line x1="58" y1="-2" x2="42" y2="102" stroke="#fff4e6" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';
  var TINTS = { violet: '#a855f7', rose: '#ff6b6b', amber: '#ffb783', green: '#10b981', blue: '#60a5fa', white: '#ede8dc' }, MANAC = { W: '#f3e2b0', U: '#5aa9e6', B: '#b59ccc', R: '#f0705a', G: '#4fbf7f' };
  function tintOf(d) {
    var v = d && d.tint; if (!v) return null;
    if (v === 'match') { var cs = list(d.colors, 5).map(function (c) { return MANAC[c]; }).filter(Boolean); if (!cs.length) cs = ['#cfcfd8']; return { tc: cs[0], tg: cs.length === 1 ? cs[0] : 'linear-gradient(115deg,' + cs.map(function (c, i) { return c + ' ' + Math.round(i / (cs.length - 1) * 100) + '%'; }).join(',') + ')' }; }
    var c = TINTS[v] || (/^#[0-9a-f]{6}$/i.test(v) ? v : ''); return c ? { tc: c, tg: c } : null;
  }
  var FOILRAF = 0;
  if (typeof document !== 'undefined') document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return; var t = e.target.closest && e.target.closest('.pf-deck.pf-foiled, .pfs-tilt');
    document.querySelectorAll('.pf-lit').forEach(function (x) { if (x !== t) { x.classList.remove('pf-lit'); x.style.removeProperty('--rx'); x.style.removeProperty('--ry'); } });
    if (!t) return; cancelAnimationFrame(FOILRAF);
    FOILRAF = requestAnimationFrame(function () { var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      t.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); t.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { t.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg'); t.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg'); }
      t.classList.add('pf-lit'); });
  }, { passive: true });
  function when(ms) {
    var d = new Date(+ms || 0), m = (Date.now() - d) / 60000;
    if (!+ms) return '';
    if (m < 1) return 'just now'; if (m < 60) return Math.floor(m) + 'm ago'; if (m < 1440) return Math.floor(m / 60) + 'h ago';
    var o = { month: 'short', day: 'numeric' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return d.toLocaleDateString('en-US', o);
  }
  function sigTile(b) {
    var c = b.card, img = src(c.img, LOCAL), nm = esc(cut(c.name, 120));
    return '<div class="pfs-sigtile" data-reveal><div class="pfs-sigcard pfs-tilt' + (c.foil ? ' pf-foiled' : '') + '" title="' + nm + (c.setName ? ' · ' + esc(cut(c.setName, 60)) : '') + '"><img src="' + esc(img) + '" alt="' + nm + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"/>' + (c.foil ? '<i class="pf-fl"></i>' : '') + '<i class="pf-glint"></i>' +
      '<span class="pf-tag pfs-sigtag">' + esc(cut(b.label || 'Signature', 24)) + '</span></div></div>';
  }
  function shortCm(s) { var p = String(s || '').split(' + ').filter(Boolean); return p.length > 1 ? p.map(function (x) { return x.split(',')[0].trim(); }).join(' & ') : String(s || ''); }
  function rivalHandles(b) { var out = []; (Array.isArray(b && b.list) ? b.list : []).forEach(function (x) { x = String(x || '').toLowerCase().replace(/^@/, ''); if (/^[a-z0-9_]{3,20}$/.test(x) && out.indexOf(x) < 0 && out.length < 3) out.push(x); }); return out; }
  function statsFrom(ctx, want) {
    var ms = ctx && ctx.matches && Array.isArray(ctx.matches.matches) ? ctx.matches.matches : [], cm = {}, rv = {};
    ms.forEach(function (m) {
      if (m.cmdr) { var c = cm[m.cmdr] || (cm[m.cmdr] = { cmdr: m.cmdr, games: 0, wins: 0, art: m.art || '' }); c.games++; if (m.won) c.wins++; }
      (m.opps || []).forEach(function (o) {
        var h = String(o && o.handle || '').toLowerCase(); if (!h || (want && want.indexOf(h) < 0)) return;
        var r = rv[h] || (rv[h] = { handle: h, name: o.name || h, avatar: o.avatar || '', games: 0, wins: 0, losses: 0, last: 0 });
        r.games++; if (+m.place && +o.place) { if (+m.place < +o.place) r.wins++; else if (+m.place > +o.place) r.losses++; } r.last = Math.max(r.last, +m.at || 0);
      });
    });
    return { commanders: Object.keys(cm).map(function (k) { return cm[k]; }).sort(function (a, b) { return b.games - a.games || b.wins - a.wins; }), rivals: (want || []).map(function (h) { return rv[h]; }).filter(Boolean) };
  }
  var VISN = { friends: 'Only friends can see this', me: 'Only you can see this' };
  function visOf(x) { return x && (x.vis === 'friends' || x.vis === 'me') ? x.vis : 'all'; }
  function visibleData(data, as) {
    if (!as || as === 'owner') return data;
    var ok = function (v) { return v === 'all' || (v === 'friends' && as === 'friend'); }, bl = data.blocks, kept = [];
    for (var i = 0; i < bl.length; i++) {
      var b = bl[i]; if (!b || !ok(visOf(b))) continue;
      if (b.type === 'heading' && bl[i + 1] && bl[i + 1].type !== 'heading' && !ok(visOf(bl[i + 1]))) continue;
      kept.push(b);
    }
    var d = {}; Object.keys(data).forEach(function (k) { d[k] = data[k]; }); d.blocks = kept; return d;
  }
  var HC = {}, hcEl = null, hcT = 0, hcFor = null;
  function hoverHtml(c, local) {
    local = local || LOCAL;
    var av = src(c.avatar, local), bg = c.bg && src(c.bg.u, local), d = c.bg && Array.isArray(c.bg.d) ? c.bg.d : [50, 22, 1];
    var cols = String(c.colors || '').replace(/[^WUBRGC]/g, '').slice(0, 5), nm = c.colorName === false ? '' : colorName(cols);
    var h = '<div class="pfs-hc' + (bg ? ' has-bg' : '') + '">' + (bg ? '<i class="pfs-hcbg" style="background-image:url(\'' + esc(bg) + '\');background-position:' + (+d[0] || 50) + '% ' + (+d[1] || 0) + '%"></i>' : '') +
      '<div class="pfs-hcin"><div class="pfs-hchead"><i class="pfs-dot"' + (av ? ' style="background-image:url(\'' + esc(av) + '\')"' : '') + '>' + (av ? '' : initial(c.name || c.handle)) + '</i><div><b>' + esc(cut(c.name || c.handle, 40)) + '</b><span>@' + esc(c.handle || '') + '</span></div></div>';
    if (c.hidden) return h + '<p class="pfs-hcpriv">' + icon('lock') + 'This player keeps their card private.</p></div></div>';
    if (cols) h += '<div class="pfs-hccol">' + cols.split('').map(function (x) { return '<i class="ms ms-' + x.toLowerCase() + ' ms-cost"></i>'; }).join('') + (nm ? '<span>' + esc(nm) + '</span>' : '') + '</div>';
    var sa = c.sig && src(c.sig.art, local), si = sa || (c.sig && src(c.sig.img, local));
    if (si) h += '<div class="pfs-hcsig"><img src="' + esc(si) + '"' + (sa ? ' class="is-art"' : '') + ' alt="" referrerpolicy="no-referrer"/><div><small>Signature card</small><b>' + esc(cut(c.sig.name, 80)) + '</b></div></div>';
    else if (c.cmdr && c.cmdr.cmdr) { var ca = src(c.cmdr.art); h += '<div class="pfs-hccm"><i class="pfs-dot"' + (ca ? ' style="background-image:url(\'' + esc(ca) + '\')"' : '') + '>' + (ca ? '' : initial(c.cmdr.cmdr)) + '</i><div><small>Top commander</small><b>' + esc(cut(shortCm(c.cmdr.cmdr), 80)) + '</b></div></div>'; }
    if (c.games != null) h += '<div class="pfs-hcst"><span><b>' + num(c.games) + '</b> games</span><span><b>' + num(c.wins) + '</b> wins</span></div>';
    return h + '</div></div>';
  }
  function num(v) { return typeof v === 'string' ? esc(v.slice(0, 4)) : (+v || 0); }
  function hcHide() { clearTimeout(hcT); if (hcEl) { var x = hcEl; hcEl = null; x.classList.remove('on'); setTimeout(function () { x.remove(); }, 160); } hcFor = null; }
  function hcShow(t, card) {
    if (hcFor !== t) return;
    if (hcEl) hcEl.remove();
    var w = document.createElement('div'); w.className = 'noctem pfs-hcwrap'; w.innerHTML = hoverHtml(card); document.body.appendChild(w); hcEl = w;
    var r = t.getBoundingClientRect(), W = w.offsetWidth, H = w.offsetHeight, x = Math.max(8, Math.min(innerWidth - W - 8, r.left + r.width / 2 - W / 2)), y = r.bottom + 10;
    if (y + H > innerHeight - 8) y = Math.max(8, r.top - H - 10);
    w.style.left = x + 'px'; w.style.top = y + 'px';
    w.addEventListener('mouseleave', function () { hcT = setTimeout(hcHide, 180); });
    w.addEventListener('mouseenter', function () { clearTimeout(hcT); });
    requestAnimationFrame(function () { w.classList.add('on'); });
  }
  function hcLoad(h) {
    if (HC[h]) return HC[h];
    var A = window.TTAccount;
    HC[h] = (A && A.api ? A.api('GET', '/u/' + encodeURIComponent(h) + '/card') : Promise.reject(new Error('offline'))).catch(function (e) { delete HC[h]; throw e; });
    return HC[h];
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse') return;
      var t = e.target.closest && e.target.closest('[data-hc]'); if (!t || t === hcFor) return;
      if (hcEl && hcEl.contains(e.target)) return;
      clearTimeout(hcT); hcFor = t;
      hcT = setTimeout(function () {
        var h = String(t.getAttribute('data-hc') || '').toLowerCase(); if (!/^[a-z0-9_]{3,20}$/.test(h)) return;
        if (t.__hc) return hcShow(t, t.__hc);
        hcLoad(h).then(function (c) { hcShow(t, c); }, function () { });
      }, 380);
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var t = e.target.closest && e.target.closest('[data-hc]'); if (!t || t !== hcFor) return;
      if (e.relatedTarget && (t.contains(e.relatedTarget) || (hcEl && hcEl.contains(e.relatedTarget)))) return;
      clearTimeout(hcT); hcT = setTimeout(hcHide, 180);
    }, { passive: true });
    addEventListener('scroll', function () { if (hcEl) hcHide(); }, { passive: true });
  }
  function initial(s) { var c = String(s || '').replace(/^[^a-z0-9]+/i, '').charAt(0); return esc(c ? c.toUpperCase() : '?'); }
  function matchRow(m) {
    var art = src(m.art), parts = String(m.cmdr || '').split(' + ').filter(Boolean), cm = (parts.length > 1 ? parts.map(function (x) { return x.split(',')[0].trim(); }) : parts).join(' & ');
    var title = cm ? esc(cut(cm, 120)) : esc(m.mode === 'ranked' ? cut(m.ladder || 'Ranked', 30) + ' game' : 'Casual game');
    var sub = (m.mode === 'ranked' ? '<em class="pfs-mode ranked">' + esc(cut(m.ladder || 'Ranked', 30)) + '</em>' : '<em class="pfs-mode casual">Casual</em>') +
      (+m.seats || 2) + ' players' + (+m.turns ? ' · Ended on turn ' + Math.ceil(+m.turns / Math.max(1, +m.seats || 2)) : '');
    var opps = list(m.opps, 3).map(function (o) {
      var av = src(o && o.avatar), h = o && /^[a-z0-9_]{3,20}$/i.test(o.handle || '') ? o.handle : '', tip = (h ? '@' + h : esc(o && o.name || 'Player')) + (+o.place ? ' · ' + (+o.place === 1 ? 'won' : 'placed ' + o.place) : '');
      var inner = av ? '' : initial(o && (o.name || o.handle)), st = av ? ' style="background-image:url(\'' + esc(av) + '\')"' : '';
      return h ? '<a class="pfs-dot sm" href="/u/' + encodeURIComponent(h) + '" data-hc="' + esc(h) + '" aria-label="' + esc(tip) + '"' + st + '>' + inner + '</a>' : '<i class="pfs-dot sm" title="' + esc(tip) + '"' + st + '>' + inner + '</i>';
    }).join('');
    var dl = m.delta == null ? '' : '<span class="pfs-delta ' + (m.delta >= 0 ? 'up' : 'down') + '" title="Rating change">' + (m.delta > 0 ? '+' : m.delta < 0 ? '-' : '') + Math.abs(+m.delta || 0) + '</span>';
    var iso = +m.at ? new Date(+m.at).toISOString() : '';
    return '<div class="pfs-match' + (m.won ? ' is-win' : '') + (m.mode === 'casual' ? ' is-casual' : '') + '" role="listitem"><span class="pfs-res">' + esc(m.result || '') + '</span>' +
      '<div class="pfs-me"><i class="pfs-dot"' + (art ? ' style="background-image:url(\'' + esc(art) + '\')"' : '') + '>' + (art ? '' : initial(cm || m.ladder || 'C')) + '</i><div><strong' + (cm ? ' title="' + esc(cut(String(m.cmdr), 240)) + '"' : '') + '>' + title + '</strong><span>' + sub + '</span></div></div>' +
      '<div class="pfs-opps"><span class="pfs-vs">vs</span>' + opps + '</div>' + (dl || '<span class="pfs-delta"></span>') + '<time' + (iso ? ' datetime="' + iso + '"' : '') + '>' + esc(when(m.at)) + '</time></div>';
  }
  function matchEmpty(mode, ctx) {
    var what = mode === 'ranked' ? 'No ranked games yet.' : mode === 'casual' ? 'No casual games yet.' : 'No games played yet.';
    return '<div class="pfs-mnote">' + what + (LOCAL ? ' Games you finish in Rooms show up here.' : '') + '</div>';
  }
  function moreBtn() { return '<div class="pfs-mmore"><button type="button" class="pfs-mbtn" data-pfm-more>Show more games</button></div>'; }
  function fetchMatches(box, append) {
    var h = box.getAttribute('data-pfm-h'), mode = box.getAttribute('data-pfm-mode') || 'all', n = +box.getAttribute('data-pfm-n') || 10, listEl = box.querySelector('.pfs-mlist');
    if (!h || !window.TTAccount || !TTAccount.api) { if (!append) listEl.innerHTML = matchEmpty(mode, {}); return; }
    var before = append ? box.getAttribute('data-pfm-before') : '', tok = String(Math.random()); box.setAttribute('data-pfm-tok', tok);
    var mb = box.querySelector('.pfs-mmore'); if (mb && append) { mb.querySelector('button').disabled = true; mb.querySelector('button').textContent = 'Loading…'; }
    if (!append) listEl.innerHTML = '<div class="pfs-mnote">Loading games…</div>';
    TTAccount.api('GET', '/u/' + encodeURIComponent(h) + '/matches?mode=' + mode + '&n=' + n + (before ? '&before=' + encodeURIComponent(before) : '')).then(function (j) {
      if (box.getAttribute('data-pfm-tok') !== tok) return;
      var ms = Array.isArray(j && j.matches) ? j.matches : [];
      if (!append) listEl.innerHTML = ms.length ? ms.map(matchRow).join('') : matchEmpty(mode, {});
      else listEl.insertAdjacentHTML('beforeend', ms.map(matchRow).join(''));
      setMore(box, ms, !!(j && j.more));
    }).catch(function () {
      if (box.getAttribute('data-pfm-tok') !== tok) return;
      if (!append) listEl.innerHTML = '<div class="pfs-mnote">Couldn’t load games. <button type="button" class="pfs-mretry" data-pfm-retry>Try again</button></div>';
      else setMore(box, [], true);
    });
  }
  function setMore(box, ms, more) {
    var last = ms.length ? ms[ms.length - 1].at : box.getAttribute('data-pfm-before');
    if (last) box.setAttribute('data-pfm-before', String(last));
    var mb = box.querySelector('.pfs-mmore');
    if (more && !mb) box.insertAdjacentHTML('beforeend', moreBtn());
    else if (!more && mb) mb.remove();
    else if (mb) { var bt = mb.querySelector('button'); bt.disabled = false; bt.textContent = 'Show more games'; }
  }
  function loadMatches(root, handle) {
    (root || document).querySelectorAll('.pfs-matches').forEach(function (box) {
      if (handle) box.setAttribute('data-pfm-h', handle);
      if (box.hasAttribute('data-pfm-pending')) { box.removeAttribute('data-pfm-pending'); fetchMatches(box, false); }
    });
  }
  function migrate(data) {
    if (!data || !Array.isArray(data.blocks)) return data;
    var out = [], bl = data.blocks, oldRank = function (b) { return b && (b.type === 'ranked' || (b.type === 'text' && /^\s*Ladder ranks per format and bracket/i.test(String(b.text || '')))); };
    for (var i = 0; i < bl.length; i++) {
      var b = bl[i], nx = bl[i + 1];
      if (b && b.type === 'heading' && /^\s*ranked\s*$/i.test(String(b.title || '')) && oldRank(nx)) { out.push({ type: 'heading', title: 'Recent matches', icon: 'history', tag: '' }, { type: 'matches' }); i++; }
      else if (b && b.type === 'ranked') out.push({ type: 'matches' });
      else out.push(b);
    }
    return Object.assign({}, data, { blocks: out });
  }
  var MANA = { W: '#f3e2b0', U: '#5aa9e6', B: '#b59ccc', R: '#f0705a', G: '#4fbf7f', C: '#c8c2d6' };
  var CNAME = { W: 'Mono White', U: 'Mono Blue', B: 'Mono Black', R: 'Mono Red', G: 'Mono Green', C: 'Colorless',
    WU: 'Azorius', UB: 'Dimir', BR: 'Rakdos', RG: 'Gruul', WG: 'Selesnya', WB: 'Orzhov', UR: 'Izzet', BG: 'Golgari', WR: 'Boros', UG: 'Simic',
    WUG: 'Bant', WUB: 'Esper', UBR: 'Grixis', BRG: 'Jund', WRG: 'Naya', WBG: 'Abzan', WUR: 'Jeskai', UBG: 'Sultai', WBR: 'Mardu', URG: 'Temur',
    UBRG: 'Glint-Eye', WBRG: 'Dune-Brood', WURG: 'Ink-Treader', WUBG: 'Witch-Maw', WUBR: 'Yore-Tiller', WUBRG: 'Five-Color' };
  function frame3(a, dx, dy) { a = Array.isArray(a) ? a : []; var c = function (v, lo, hi, d) { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }; return [c(a[0], 0, 100, dx), c(a[1], 0, 100, dy), c(a[2], 1, 3, 1)]; }
  function lookOf(data) {
    var L = data && data.look && typeof data.look === 'object' ? data.look : {}, c = 'WUBRGC'.split('').filter(function (x) { return String(L.c || '').indexOf(x) >= 0; }).slice(0, 5).join('');
    var bg = L.bg && typeof L.bg === 'object' ? L.bg : null, u = bg ? String(src(bg.u, LOCAL) || '').replace(/^(https:\/\/cards\.scryfall\.io\/)normal\//, '$1large/') : '';
    return { c: c, name: L.name !== false, bg: u ? { u: u, d: frame3(bg.d, 50, 22), m: frame3(bg.m, 50, 30) } : null };
  }
  function colorName(c) { var k = c.replace('C', '') || 'C'; return CNAME[k] || (c.length ? '' : ''); }
  function colorsRow(look) {
    if (!look || !look.c) return '';
    var nm = look.name ? colorName(look.c) : '';
    return '<div class="pfs-colors">' + look.c.split('').map(function (x) { return '<i class="ms ms-' + x.toLowerCase() + ' ms-cost" title="' + { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' }[x] + '"></i>'; }).join('') + (nm ? '<span>' + esc(nm) + '</span>' : '') + '</div>';
  }
  function cmLine(cm) {
    var full = cut(cm, LIMIT.title), parts = String(cm).split(' & ');
    if (parts.length < 2) return '<p class="pf-cm">' + esc(full) + '</p>';
    var short = parts.map(function (x) { return x.split(',')[0].trim(); }).join(' & ');
    return '<p class="pf-cm" title="' + esc(full) + '"><span class="pf-cm-f">' + esc(full) + '</span><span class="pf-cm-s">' + esc(cut(short, LIMIT.title)) + '</span></p>';
  }
  var BGSEEN = {};
  function bgIn(el, u) {
    var i = el.querySelector('.pfs-banner i'); if (!i || !u) return;
    if (BGSEEN[u] || document.documentElement.classList.contains('pf-preview') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { BGSEEN[u] = 1; return; }
    i.classList.add('pfs-wait');
    var pic = new Image(), done = false;
    function go() {
      if (done) return; done = true; BGSEEN[u] = 1;
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        i.classList.add('pfs-go'); i.classList.remove('pfs-wait');
        setTimeout(function () { i.classList.remove('pfs-go'); }, 1700);
      }); });
    }
    pic.onload = go; pic.onerror = go; setTimeout(go, 4000); pic.src = u;
  }
  function banner(look) {
    var b = look && look.bg; if (!b) return '';
    return '<div class="pfs-banner" aria-hidden="true"><i' + (/^https:\/\/cards\.scryfall\.io\//.test(b.u) ? ' class="pfs-soft"' : '') + ' style="background-image:url(\'' + esc(b.u) + '\');--bgp:' + b.d[0] + '% ' + b.d[1] + '%;--bgz:' + b.d[2] + ';--bgpm:' + b.m[0] + '% ' + b.m[1] + '%;--bgzm:' + b.m[2] + '"></i></div>';
  }
  var SECTONE = { W: '#ede8dc', U: '#60a5fa', B: '#a98fd6', R: '#ff6b6b', G: '#10b981', C: '#b8b3c7' };
  var PIN_ICO = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 3l5 5-3 1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4z"/></svg>';
  function moreLabel(w) {
    var btn = w.querySelector('[data-pfmore]'); if (!btn) return;
    var next = w.querySelector('.pf-dsec--hid'); if (!next) { btn.parentNode.remove(); return; }
    var info = []; try { info = JSON.parse(w.getAttribute('data-pfsecs') || '[]'); } catch (e) {}
    var s = info[+next.getAttribute('data-dsec')] || ['', '', 0];
    btn.querySelector('small').innerHTML = 'WUBRGC'.split('').filter(function (c) { return String(s[1]).indexOf(c) >= 0; }).map(function (c) { return '<i class="ms ms-' + c.toLowerCase() + ' ms-cost"></i>'; }).join('') + ' ' + esc(cut(s[0], 40)) + ' · ' + s[2] + ' deck' + (s[2] === 1 ? '' : 's');
  }
  if (typeof document !== 'undefined') document.addEventListener('click', function (e) {
    var vb = e.target.closest && e.target.closest('[data-pfview]');
    if (vb) { var v = vb.getAttribute('data-pfview'); try { if (!LOCAL) localStorage.setItem('tt.pfview', v); } catch (x) {}
      document.querySelectorAll('.pf-dwrap').forEach(function (w) { w.classList.remove('pf-dv-cards', 'pf-dv-list'); w.classList.add('pf-dv-' + v); w.querySelectorAll('[data-pfview]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-pfview') === v)); }); w.querySelectorAll('[data-reveal]').forEach(function (x) { x.classList.add('is-visible'); }); });
      return; }
    var fm = e.target.closest && e.target.closest('[data-pfm]');
    if (fm) { var bx = fm.closest('.pfs-matches'), md = fm.getAttribute('data-pfm'); if (!bx || bx.getAttribute('data-pfm-mode') === md) return;
      bx.setAttribute('data-pfm-mode', md); bx.removeAttribute('data-pfm-before'); bx.querySelectorAll('[data-pfm]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === fm)); });
      var om = bx.querySelector('.pfs-mmore'); if (om) om.remove();
      if (bx.hasAttribute('data-pfm-local')) { var all = JSON.parse(bx.getAttribute('data-pfm-local') || '[]').filter(function (m) { return md === 'all' || m.mode === md; }), ln = +bx.getAttribute('data-pfm-n') || 10;
        bx.querySelector('.pfs-mlist').innerHTML = all.length ? all.slice(0, ln).map(matchRow).join('') : matchEmpty(md, {}); if (all.length > ln) bx.insertAdjacentHTML('beforeend', moreBtn()); return; }
      fetchMatches(bx, false); return; }
    if (e.target.closest && e.target.closest('[data-pfm-more]')) { var mbx = e.target.closest('.pfs-matches');
      if (mbx.hasAttribute('data-pfm-local')) { var lm = mbx.getAttribute('data-pfm-mode'), la = JSON.parse(mbx.getAttribute('data-pfm-local') || '[]').filter(function (m) { return lm === 'all' || m.mode === lm; }); mbx.querySelector('.pfs-mlist').innerHTML = la.map(matchRow).join(''); var lmb = mbx.querySelector('.pfs-mmore'); if (lmb) lmb.remove(); return; }
      fetchMatches(mbx, true); return; }
    if (e.target.closest && e.target.closest('[data-pfm-retry]')) { fetchMatches(e.target.closest('.pfs-matches'), false); return; }
    var b = e.target.closest && e.target.closest('[data-pfmore]'); if (!b) return;
    var w = b.closest('.pf-dwrap'), next = w && w.querySelector('.pf-dsec--hid'); if (!next) return;
    next.classList.remove('pf-dsec--hid'); next.querySelectorAll('[data-reveal]').forEach(function (x) { x.classList.add('is-visible'); });
    if (next.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) next.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
    moreLabel(w);
  });
  function reveal(root) {
    root.querySelectorAll('.pf-dwrap').forEach(moreLabel);
    var els = root.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-visible'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-visible'); io.unobserve(x.target); } }); }, { threshold: 0.08 });
    els.forEach(function (e) { if (e.getBoundingClientRect().top < innerHeight * 0.95) e.classList.add('is-visible'); else io.observe(e); });
  }
  function render(el, data, ctx) {
    if (!el || !data || !Array.isArray(data.blocks)) return false;
    ctx = ctx || {}; LOCAL = !!ctx.local; data = visibleData(migrate(data), ctx.as); ctx.look = lookOf(data); ctx._hero = false;
    var mine = ctx.as === 'owner' || (LOCAL && !ctx.as);
    var hex = /^#[0-9a-f]{6}$/i.test(data.accent || ''), t = TONES[data.accent] || (hex ? [data.accent, data.accent] : TONES.violet);
    var mc = data.accent === 'match' && ctx.look.c ? ctx.look.c.split('').map(function (x) { return MANA[x]; }) : null;
    if (mc) t = [mc[0], mc[1] || mc[0]];
    el.style.setProperty('--pf-accent', t[0]); el.style.setProperty('--pf-accent-2', t[1]);
    el.classList.toggle('is-match', !!mc);
    var lum = (function (h) { var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h || ''); if (!m) return 0; var f = function (x) { x = parseInt(x, 16) / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(m[1]) + .7152 * f(m[2]) + .0722 * f(m[3]); })(t[0]);
    el.style.setProperty('--pf-on', lum > .42 ? '#0b0815' : '#fff');
    if (mc) el.style.setProperty('--pf-grad', mc.length > 1 ? 'linear-gradient(90deg,' + mc.join(',') + ')' : mc[0]); else el.style.removeProperty('--pf-grad');
    var bl = data.blocks.slice(0, LIMIT.blocks);
    ctx._sigDone = false; ctx.sigIn = null;
    if (bl.some(function (x) { return x && x.type === 'decks'; })) bl.forEach(function (x) { if (!ctx.sigIn && x && x.type === 'signature' && x.place === 'decks' && x.card && src(x.card.img, LOCAL)) ctx.sigIn = x; });
    el.innerHTML = bl.map(function (b, i) {
      if (!b || !Object.prototype.hasOwnProperty.call(R, b.type)) return '';
      if (b.type === 'heading' && ctx.sigIn && bl[i + 1] === ctx.sigIn) return '';
      var h = ''; try { h = R[b.type](b, ctx); } catch (e) { return ''; }
      if (!mine || !h) return h;
      var v = visOf(b), nx = bl[i + 1];
      if (b.type === 'heading' && nx && nx.type !== 'heading' && visOf(nx) !== 'all') v = visOf(nx);
      else if (b.type !== 'heading' && bl[i - 1] && bl[i - 1].type === 'heading') return h;
      return v === 'all' ? h : '<div class="wrap pfs-visrow"><span class="pfs-vis">' + icon(v === 'me' ? 'lock' : 'group') + VISN[v] + '</span></div>' + h;
    }).join('') + '<div class="pf-end"></div>';
    reveal(el);
    bgIn(el, ctx.look && ctx.look.bg && ctx.look.bg.u);
    el.querySelectorAll('.pfs-matches').forEach(function (box) {
      var M = ctx.matches; if (!M || box.hasAttribute('data-pfm-pending')) return;
      var ms = Array.isArray(M.matches) ? M.matches : [], md = box.getAttribute('data-pfm-mode'), shown = ms.filter(function (m) { return md === 'all' || m.mode === md; }).slice(0, +box.getAttribute('data-pfm-n') || 10);
      if (shown.length) box.setAttribute('data-pfm-before', String(shown[shown.length - 1].at));
      if (!ctx.handle) box.setAttribute('data-pfm-local', JSON.stringify(ms));
      else if (md !== 'all') { box.removeAttribute('data-pfm-before'); var mm = box.querySelector('.pfs-mmore'); if (mm) mm.remove(); fetchMatches(box, false); }
    });
    return true;
  }
  window.NoctemProfile = { render: render, blocks: Object.keys(R), limits: LIMIT, migrate: migrate, loadMatches: loadMatches, colorName: colorName, mana: MANA, hoverHtml: hoverHtml, statsFrom: statsFrom, rivalHandles: rivalHandles };
})();
