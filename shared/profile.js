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
      var who = '<span class="eyebrow">' + esc(cut(b.eyebrow, LIMIT.short)) + '</span><h1 class="h-display">' + esc(cut(b.name, LIMIT.short)) + '</h1>' + (badges ? '<div class="pf-badges">' + badges + '</div>' : '');
      var btns = list(b.buttons, LIMIT.buttons).filter(function (x) { return x && x.label; }).map(function (x) {
        return link(x.href, 'btn ' + (x.style === 'line' ? 'btn-line' : x.style === 'blood' ? 'btn-blood' : 'btn-main'), icon(x.icon) + esc(cut(x.label, 40)));
      }).join('');
      return '<section class="section pad-top"><div class="wrap"><div class="pf-hero pf-hero--' + lay + ' pf-shape--' + shape + (src(b.image, LOCAL) || /^[A-Za-z0-9_]{2,16}$/.test(b.mc || '') ? '' : ' pf-hero--noimg') + '">' +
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
    ranked: function () {
      return '<section class="pf-tight"><div class="wrap"><div data-reveal class="card card-pad pf-text center"><p class="muted">Ladder ranks per format and bracket, seasonal titles and match history will appear here once multiplayer is live.</p></div></div></section>';
    },
    spacer: function (b) { return '<div class="pf-spacer pf-spacer--' + oneOf(b.size, ['s', 'm', 'l'], 'm') + '" aria-hidden="true"></div>'; },
    /* Tabletop: the owner's public decks. b.show = 'favourites' or 'all' (default). */
    decks: function (b, ctx) {
      var ds = (ctx.decks || []).filter(function (d) { return d && (b.show !== 'favourites' || d.fav); }).slice(0, LIMIT.decks);
      if (!ds.length) return '';
      var cards = ds.map(function (d) {
        var art = src(d.art), pips = list(d.colors, 5).filter(function (c) { return /^[WUBRGC]$/.test(c); }).map(function (c) { return '<i class="ms ms-' + c.toLowerCase() + ' ms-cost" aria-label="' + c + '"></i>'; }).join('');
        var brk = +d.bracket || 0;
        var dest = d.href || (d.handle && d.id ? '/decks?u=' + encodeURIComponent(d.handle) + '&d=' + encodeURIComponent(d.id) : (d.id ? '/decks#d=' + encodeURIComponent(d.id) : ''));
        var stats = (d.views != null || d.hearts != null) ? '<span class="pf-stats">' + (d.hearts != null ? '<span title="Hearts">' + HRT_ICO + (+d.hearts || 0) + '</span>' : '') + (d.views != null ? '<span title="Views">' + EYE_ICO + (+d.views || 0) + '</span>' : '') + '</span>' : '';
        var inner = '<div class="pf-deck-art"' + (art ? ' style="background-image:url(\'' + esc(art) + '\')"' : '') + '></div>' +
          (d.fav ? '<span class="pf-fav" title="Favourite" aria-label="Favourite">' + STAR_ICO + '</span>' : '') +
          '<div class="pf-deck-top">' + (d.primer ? '<span class="pf-tag">Primer</span>' : '') + (d.vis === 'unlisted' || d.vis === 'private' ? '<span class="pf-tag pf-vis">' + (d.vis === 'private' ? 'Private' : 'Unlisted') + '</span>' : '') + '<h3 class="h-card">' + esc(cut(d.name, LIMIT.title)) + '</h3>' +
          '</div>' +
          '<div class="pf-deck-meta"><span class="pf-pips">' + pips + '</span>' + (brk ? '<span class="pf-brk" title="Bracket ' + brk + '">' + BRK_ICO + brk + '</span>' : '') + stats + '</div>';
        return link(dest, 'card pf-deck', inner, ' data-reveal');
      }).join('');
      return '<section class="pf-tight"><div class="wrap"><div class="grid g' + (b.cols == 2 ? 2 : b.cols == 4 ? 4 : 3) + '">' + cards + '</div></div></section>';
    }
  };

  function reveal(root) {
    var els = root.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-visible'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-visible'); io.unobserve(x.target); } }); }, { threshold: 0.08 });
    els.forEach(function (e) { if (e.getBoundingClientRect().top < innerHeight * 0.95) e.classList.add('is-visible'); else io.observe(e); });
  }
  function render(el, data, ctx) {
    if (!el || !data || !Array.isArray(data.blocks)) return false;
    ctx = ctx || {}; LOCAL = !!ctx.local;
    var hex = /^#[0-9a-f]{6}$/i.test(data.accent || ''), t = TONES[data.accent] || (hex ? [data.accent, data.accent] : TONES.violet);
    el.style.setProperty('--pf-accent', t[0]); el.style.setProperty('--pf-accent-2', t[1]);
    el.innerHTML = data.blocks.slice(0, LIMIT.blocks).map(function (b) {
      if (!b || !Object.prototype.hasOwnProperty.call(R, b.type)) return '';
      try { return R[b.type](b, ctx); } catch (e) { return ''; }
    }).join('') + '<div class="pf-end"></div>';
    reveal(el);
    return true;
  }
  window.NoctemProfile = { render: render, blocks: Object.keys(R), limits: LIMIT };
})();
