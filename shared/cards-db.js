(function () {
  'use strict';
  var BASE = '/db/', API = 'https://api.scryfall.com', ART = 'https://noctem-art.noctem.workers.dev';
  var DB = null, PR = null, SETS = null, ready = null, loaded = false;
  var LOCAL = /^\/cards\/((search|autocomplete|named)\?|collection(\?|$)|[0-9a-f-]{36}(\/rulings)?(\?|$))/;
  var RAR = { c: 'common', u: 'uncommon', r: 'rare', m: 'mythic', s: 'special', b: 'bonus' };
  var RORD = { c: 0, u: 1, r: 2, m: 3, s: 4, b: 5 };
  var BORD = { b: 'black', w: 'white', l: 'borderless', s: 'silver', g: 'gold', y: 'yellow' };
  var TWO = { transform: 1, modal_dfc: 1, reversible_card: 1, double_faced_token: 1 };
  var EXTRA = { token: 1, double_faced_token: 1, emblem: 1, planar: 1, scheme: 1, vanguard: 1, augment: 1, host: 1 };
  var CN = { white: 'w', blue: 'u', black: 'b', red: 'r', green: 'g', colorless: 'c', colourless: 'c',
    azorius: 'wu', dimir: 'ub', rakdos: 'br', gruul: 'rg', selesnya: 'gw', orzhov: 'wb', izzet: 'ur', golgari: 'bg', boros: 'rw', simic: 'gu',
    bant: 'gwu', esper: 'wub', grixis: 'ubr', jund: 'brg', naya: 'rgw', abzan: 'wbg', jeskai: 'urw', sultai: 'bgu', mardu: 'rwb', temur: 'gur',
    glint: 'ubrg', dune: 'wbrg', ink: 'wurg', witch: 'wubg', yore: 'wubr', wubrg: 'wubrg', rainbow: 'wubrg' };

  function strip(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function key(s) { return strip(s).replace(/[^a-z0-9]/g, ''); }
  function letters(s) { return (s || '').split('').filter(Boolean); }
  function date(n) { n = String(n); return n.length === 8 ? n.slice(0, 4) + '-' + n.slice(4, 6) + '-' + n.slice(6) : ''; }
  function money(n) { return n ? (n / 100).toFixed(2) : null; }
  function err(details, status) { return { object: 'error', code: status === 404 ? 'not_found' : 'bad_request', status: status || 400, details: details }; }

  function getJSON(name) {
    return fetch(BASE + name, { cache: 'default' }).then(function (r) { if (!r.ok) throw new Error('The card copy isn\u2019t available (' + r.status + ')'); return r.json(); });
  }
  function load() {
    if (ready) return ready;
    ready = Promise.all([getJSON('cards.json'), getJSON('prints.json'), getJSON('sets.json')]).then(function (a) {
      DB = a[0]; PR = a[1]; SETS = {};
      a[2].sets.forEach(function (s) { SETS[s[0]] = s; });
      var cards = DB.cards, byName = {}, byOid = {}, low = [];
      DB.flen = DB.formats.length;
      cards.forEach(function (c, i) {
        low[i] = strip(c[0]).replace(/[\u2019'`]/g, '');
        byOid[c[19]] = i;
        var ex = EXTRA[c[1]] ? 1 : 0, put = function (k) { if (!k) return; var o = byName[k]; if (o == null || (EXTRA[cards[o][1]] && !ex)) byName[k] = i; };
        put(key(c[0]));
        if (c[17]) c[17].forEach(function (f) { put(key(f[0])); });
      });
      var prints = PR.prints, byId = {}, bySet = {}, byOra = [], flav = {};
      prints.forEach(function (p, j) {
        byId[p[1]] = j; bySet[p[2] + '|' + p[3]] = j;
        (byOra[p[0]] || (byOra[p[0]] = [])).push(j);
        if (p[15]) { var fk = key(p[15]); if (byName[fk] == null && flav[fk] == null) flav[fk] = p[0]; }
      });
      DB.byName = byName; DB.byOid = byOid; DB.low = low; DB.flav = flav;
      PR.byId = byId; PR.bySet = bySet; PR.byOra = byOra;
      loaded = true;
      return true;
    }).catch(function (e) { ready = null; throw e; });
    return ready;
  }
  var XS = {};
  function extra(oid) {
    var k = String(oid || '').slice(0, 2).toLowerCase();
    if (!/^[0-9a-f]{2}$/.test(k)) return Promise.resolve(null);
    return XS[k] || (XS[k] = getJSON('x/' + k + '.json').catch(function () { delete XS[k]; return null; }));
  }
  function withFlavor(o) {
    if (!o || o.object !== 'card') return o;
    return extra(o.oracle_id).then(function (x) {
      var fl = x && x.f && x.f[o.id];
      if (typeof fl === 'string') o.flavor_text = fl;
      else if (Array.isArray(fl) && o.card_faces) o.card_faces.forEach(function (f, i) { if (fl[i]) f.flavor_text = fl[i]; });
      return o;
    });
  }

  function imgs(id, face, name) {
    var u = function (s) { return ART + '/p/' + s + '/' + face + '/' + id + '.jpg?n=' + encodeURIComponent(name); };
    return { small: u('small'), normal: u('normal'), large: u('large'), png: u('large'), art_crop: u('art_crop'), border_crop: u('border_crop') };
  }
  function legal(s) {
    var o = {}, M = { l: 'legal', n: 'not_legal', b: 'banned', r: 'restricted' };
    DB.formats.forEach(function (f, i) { o[f] = M[s[i]] || 'not_legal'; });
    return o;
  }
  function gamesOf(n) { var g = []; if (n & 1) g.push('paper'); if (n & 2) g.push('arena'); if (n & 4) g.push('mtgo'); return g; }
  function finOf(n) { var f = []; if (n & 1) f.push('nonfoil'); if (n & 2) f.push('foil'); if (n & 4) f.push('etched'); return f; }
  function effOf(n) { var e = []; if (n & 1) e.push('showcase'); if (n & 2) e.push('extendedart'); if (n & 4) e.push('etched'); if (n & 64) e.push('inverted'); return e; }

  function card(ci, pi) {
    var c = DB.cards[ci]; if (pi == null || pi < 0) pi = c[20];
    var p = PR.prints[pi] || null, id = p ? p[1] : c[19], S = p && SETS[p[2]], faces = c[17] || null, two = faces && TWO[c[1]];
    var o = {
      object: 'card', id: id, oracle_id: c[19], name: c[0], lang: p ? p[17] : 'en', layout: c[1], mana_cost: c[2], cmc: c[3], type_line: c[4],
      colors: letters(c[6]), color_identity: letters(c[7]), keywords: c[8] ? c[8].split('|') : [], legalities: legal(c[12]),
      games: gamesOf(p ? p[16] : c[13]), reserved: !!(c[14] & 1), game_changer: !!(c[14] & 2), produced_mana: c[16] ? letters(c[16]) : undefined,
      set: p ? p[2] : '', set_name: S ? S[1] : '', set_type: S ? S[2] : '', collector_number: p ? p[3] : '', released_at: p ? date(p[4]) : '',
      rarity: RAR[p ? p[5] : 'c'], artist: p ? PR.artists[p[6]] : '', finishes: finOf(p ? p[7] : 1), border_color: BORD[p ? p[8] : 'b'], frame: p ? p[9] : '',
      frame_effects: effOf(p ? p[10] : 0), full_art: !!(p && p[10] & 8), promo: !!(p && p[10] & 16), textless: !!(p && p[10] & 32), reprint: !(p && p[10] & 128),
      illustration_id: p ? 'noctem-' + p[11] : '', prices: { usd: money(p && p[12]), usd_foil: money(p && p[13]), usd_etched: money(p && p[14]) },
      scryfall_uri: p ? 'https://scryfall.com/card/' + p[2] + '/' + encodeURIComponent(p[3]) : 'https://scryfall.com/search?q=' + encodeURIComponent('!"' + c[0] + '"'),
      uri: API + '/cards/' + id, rulings_uri: API + '/cards/' + id + '/rulings',
      prints_search_uri: API + '/cards/search?order=released&q=oracleid%3A' + c[19] + '&unique=prints', noctem_backup: true
    };
    if (c[15]) o.edhrec_rank = c[15];
    if (!faces) o.oracle_text = c[5];
    ['power', 'toughness', 'loyalty'].forEach(function (k, i) { if (c[9 + i] !== '') o[k] = c[9 + i]; });
    if (c[21]) o.defense = c[21];
    if (p && p[15]) o.flavor_name = p[15];
    if (faces) o.card_faces = faces.map(function (f, k) {
      var x = { object: 'card_face', name: f[0], mana_cost: f[1], type_line: f[2], oracle_text: f[3], colors: letters(f[4]) };
      if (f[5] !== '') x.power = f[5]; if (f[6] !== '') x.toughness = f[6]; if (f[7] !== '') x.loyalty = f[7]; if (f[8]) x.flavor_name = f[8]; if (f[9]) x.defense = f[9];
      if (two) x.image_uris = imgs(id, k ? 'back' : 'front', f[0]);
      return x;
    });
    if (!two) o.image_uris = imgs(id, 'front', c[0]);
    if (c[18]) o.all_parts = c[18].map(function (x) { return { object: 'related_card', id: x[0], component: x[2], name: x[1], type_line: x[3], uri: API + '/cards/' + x[0] }; });
    return o;
  }

  function findName(name, fuzzy) {
    var k = key(name), i = DB.byName[k];
    if (i == null) i = DB.byName[key(String(name).split(' // ')[0])];
    if (i == null) i = DB.flav[k];
    if (i != null || !fuzzy || k.length < 2) return i;
    var cards = DB.cards, best = null, bl = 1e9;
    for (var n in DB.byName) { if (n.indexOf(k) === 0 && n.length < bl && !EXTRA[cards[DB.byName[n]][1]]) { best = DB.byName[n]; bl = n.length; } }
    if (best != null) return best;
    for (n in DB.byName) { if (n.indexOf(k) >= 0 && n.length < bl && !EXTRA[cards[DB.byName[n]][1]]) { best = DB.byName[n]; bl = n.length; } }
    if (best != null) return best;
    var lim = Math.max(1, Math.min(3, Math.floor(k.length / 4))), bd = lim + 1;
    for (n in DB.byName) { if (Math.abs(n.length - k.length) > lim) continue; var d = lev(k, n, lim); if (d < bd) { bd = d; best = DB.byName[n]; } }
    return best;
  }
  function lev(a, b, lim) {
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var lo = i;
      for (j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < lo) lo = cur[j]; }
      if (lo > lim) return lim + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function tokens(q) {
    var out = [], i = 0, m;
    while (i < q.length) {
      var ch = q[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '(' || ch === ')') { out.push({ t: ch }); i++; continue; }
      var neg = false;
      if (ch === '-' && i + 1 < q.length && !/[\s\d]/.test(q[i + 1])) { neg = true; i++; ch = q[i]; }
      var exact = false;
      if (ch === '!' && i + 1 < q.length && !/\s/.test(q[i + 1])) { exact = true; i++; ch = q[i]; }
      if (!exact && (m = /^([a-z]+)(!=|<=|>=|:|=|<|>)/i.exec(q.slice(i)))) {
        i += m[0].length; var v = '', re = false;
        if (q[i] === '"') { var e = q.indexOf('"', i + 1); if (e < 0) e = q.length; v = q.slice(i + 1, e); i = e + 1; }
        else if (q[i] === '/') { var r = i + 1; while (r < q.length && (q[r] !== '/' || q[r - 1] === '\\')) r++; v = q.slice(i + 1, r); i = r + 1; re = true; }
        else { var s = i; while (i < q.length && !/[\s)]/.test(q[i])) i++; v = q.slice(s, i); }
        out.push({ t: 'term', k: m[1].toLowerCase(), op: m[2], v: v, re: re, neg: neg });
        continue;
      }
      var w;
      if (ch === '"') { var e2 = q.indexOf('"', i + 1); if (e2 < 0) e2 = q.length; w = q.slice(i + 1, e2); i = e2 + 1; }
      else if (ch === '/' && !exact) { var r2 = i + 1; while (r2 < q.length && (q[r2] !== '/' || q[r2 - 1] === '\\')) r2++; out.push({ t: 'term', k: 'name', op: ':', v: q.slice(i + 1, r2), re: true, neg: neg }); i = r2 + 1; continue; }
      else { var s2 = i; while (i < q.length && !/[\s)]/.test(q[i])) i++; w = q.slice(s2, i); }
      if (!neg && !exact && /^(or)$/i.test(w)) { out.push({ t: 'or' }); continue; }
      if (!neg && !exact && /^(and)$/i.test(w)) continue;
      if (neg && ch === '(') { out.push({ t: 'not' }); out.push({ t: '(' }); continue; }
      out.push({ t: 'term', k: exact ? 'exact' : 'name', op: ':', v: w, neg: neg });
    }
    return out;
  }
  function parse(q) {
    var ts = tokens(q), i = 0;
    function orx() { var a = [andx()]; while (ts[i] && ts[i].t === 'or') { i++; a.push(andx()); } return a.length > 1 ? { t: 'or', a: a } : a[0]; }
    function andx() { var a = []; while (ts[i] && ts[i].t !== ')' && ts[i].t !== 'or') a.push(un()); return a.length === 1 ? a[0] : { t: 'and', a: a }; }
    function un() {
      var x = ts[i++];
      if (x.t === 'not') { i++; var n = orx(); if (ts[i] && ts[i].t === ')') i++; return { t: 'not', a: n }; }
      if (x.t === '(') { var g = orx(); if (ts[i] && ts[i].t === ')') i++; return g; }
      if (x.t === ')') return { t: 'and', a: [] };
      return x;
    }
    var tree = orx();
    while (i < ts.length) { i++; }
    return tree;
  }

  var PRINT_KEYS = { s: 1, set: 1, e: 1, edition: 1, cn: 1, number: 1, a: 1, artist: 1, year: 1, date: 1, usd: 1, r: 1, rarity: 1, border: 1, frame: 1, game: 1, ft: 0, prefer: 0, new: 1 };
  var PRINT_IS = { foil: 1, nonfoil: 1, etched: 1, fullart: 1, promo: 1, textless: 1, showcase: 1, extendedart: 1, borderless: 1, firstprint: 1, first: 1, reprint: 1, paper: 1, arena: 1, mtgo: 1, inverted: 1 };
  var OPTS = { include: 1, unique: 1, order: 1, dir: 1, prefer: 1, lang: 1, display: 1, direction: 1 };

  function cmp(a, op, b) {
    if (op === ':' || op === '=') return a === b;
    if (op === '!=') return a !== b;
    if (op === '<') return a < b; if (op === '<=') return a <= b; if (op === '>') return a > b; if (op === '>=') return a >= b;
    return false;
  }
  function num(v) { if (v === '' || v == null) return NaN; if (/^[+-]?\d+(\.\d+)?$/.test(String(v))) return +v; if (/\*/.test(v)) return parseFloat(String(v).replace(/\*/g, '')) || 0; return NaN; }
  function colorSet(v) {
    v = String(v).toLowerCase();
    if (CN[v]) v = CN[v];
    if (/^(m|multi|multicolor|multicolour)$/.test(v)) return { multi: true };
    if (!/^[wubrgc]+$/.test(v)) return null;
    var s = {}; v.split('').forEach(function (x) { if (x !== 'c') s[x.toUpperCase()] = 1; });
    return { set: s, c: v.indexOf('c') >= 0 && v.replace(/c/g, '') === '' };
  }
  function setCmp(have, want, op) {
    var h = Object.keys(have), w = Object.keys(want), sub = h.every(function (x) { return want[x]; }), sup = w.every(function (x) { return have[x]; });
    if (op === '=') return sub && sup;
    if (op === '!=') return !(sub && sup);
    if (op === '<=') return sub;
    if (op === '<') return sub && !sup;
    if (op === '>=' || op === ':') return sup;
    if (op === '>') return sup && !sub;
    return false;
  }
  function manaSyms(v) {
    v = String(v).toLowerCase(); var out = {}, gen = 0, m, re = /\{([^}]+)\}/g;
    if (v.indexOf('{') < 0) v = v.replace(/(\d+|[wubrgcxs])/g, '{$1}');
    while ((m = re.exec(v))) { var s = m[1].replace(/\//g, ''); if (/^\d+$/.test(s)) gen += +s; else out[s] = (out[s] || 0) + 1; }
    return { gen: gen, s: out };
  }
  function rx(v, re) {
    if (re) { try { return new RegExp(v, 'im'); } catch (e) { throw err('The pattern /' + v + '/ isn\u2019t valid.'); } }
    return null;
  }
  function textHas(text, v, re, nameForTilde) {
    if (re) return re.test(text.replace(new RegExp(escRe(nameForTilde), 'gi'), '~'));
    var t = strip(text), n = strip(nameForTilde);
    var w = strip(v).replace(/~/g, n);
    return t.indexOf(w) >= 0;
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function compile(node, need) {
    if (node.t === 'and') { var fs = node.a.map(function (x) { return compile(x, need); }).filter(Boolean); return function (x) { for (var i = 0; i < fs.length; i++) if (!fs[i](x)) return false; return true; }; }
    if (node.t === 'or') { var os = node.a.map(function (x) { return compile(x, need); }).filter(Boolean); return function (x) { for (var i = 0; i < os.length; i++) if (os[i](x)) return true; return false; }; }
    if (node.t === 'not') { var f0 = compile(node.a, need); return function (x) { return !f0(x); }; }
    var k = node.k, op = node.op, v = node.v, f = term(k, op, v, node.re, need);
    if (!f) return null;
    return node.neg ? function (x) { return !f(x); } : f;
  }
  function term(k, op, v, isRe, need) {
    var lv = String(v).toLowerCase(), R = rx(v, isRe);
    if (OPTS[k]) { if (k === 'include' && (lv === 'extras' || lv === 'all')) need.extras = true; if (k === 'include' && (lv === 'variations' || lv === 'all')) need.variations = true; if (k === 'unique') need.unique = lv; if (k === 'order') need.order = lv; if (k === 'dir' || k === 'direction') need.dir = lv; return null; }
    if (PRINT_KEYS[k]) need.prints = true;
    switch (k) {
      case 'name': case 'n':
        if (R) return function (x) { return R.test(x.c[0]); };
        var w = key(v); if (!w) return null;
        return function (x) { return key(x.c[0]).indexOf(w) >= 0; };
      case 'exact':
        var ek = key(v);
        return function (x) { if (key(x.c[0]) === ek) return true; var fs = x.c[17]; if (fs) for (var i = 0; i < fs.length; i++) if (key(fs[i][0]) === ek) return true; return x.p && x.p[15] && key(x.p[15]) === ek; };
      case 't': case 'type':
        return R ? function (x) { return R.test(x.c[4]); } : function (x) { return strip(x.c[4]).indexOf(strip(v)) >= 0; };
      case 'o': case 'oracle': case 'fo': case 'fulloracle':
        var full = k === 'fo' || k === 'fulloracle', clean = function (t) { return full ? t : String(t).replace(/ ?\([^)]*\)/g, ''); };
        return function (x) { var nm = x.c[17] ? x.c[17][0][0] : x.c[0]; return textHas(clean(x.c[5]), v, R, nm) || (x.c[17] && x.c[17].some(function (f) { return textHas(clean(f[3]), v, R, f[0]); })); };
      case 'kw': case 'keyword':
        return function (x) { return ('|' + strip(x.c[8]) + '|').indexOf('|' + lv + '|') >= 0; };
      case 'c': case 'color': case 'colour':
      case 'id': case 'identity': case 'ci': case 'commander': case 'cmd':
        var ident = !/^c(olou?r)?$/.test(k), col = ident ? 7 : 6;
        if (/^\d+$/.test(v)) { var nn = +v; return function (x) { return cmp(x.c[col].length, op, nn); }; }
        var cs = colorSet(v); if (!cs) throw err('\u201c' + v + '\u201d isn\u2019t a color this search knows.');
        if (cs.multi) return function (x) { return x.c[col].length >= 2; };
        var eop = op === ':' ? (ident ? '<=' : '>=') : op;
        if (cs.c) return function (x) { return op === ':' || op === '=' ? x.c[col] === '' : setCmp(toSet(x.c[col]), {}, eop); };
        return function (x) { return setCmp(toSet(x.c[col]), cs.set, eop); };
      case 'm': case 'mana':
        var want = manaSyms(v);
        return function (x) {
          var h = manaSyms(x.c[2] || ''); if (op === '=') { if (h.gen !== want.gen) return false; } else if (h.gen < want.gen) return false;
          for (var s in want.s) if ((h.s[s] || 0) < want.s[s]) return false;
          if (op === '=') for (s in h.s) if ((want.s[s] || 0) !== h.s[s]) return false;
          return true;
        };
      case 'mv': case 'cmc': case 'manavalue':
        if (lv === 'even') return function (x) { return x.c[3] % 2 === 0; };
        if (lv === 'odd') return function (x) { return x.c[3] % 2 === 1; };
        var mvn = num(v); if (isNaN(mvn)) throw err('Mana value needs a number.');
        return function (x) { return cmp(x.c[3], op, mvn); };
      case 'pow': case 'power': case 'tou': case 'toughness': case 'loy': case 'loyalty': case 'def': case 'defense': case 'pt': case 'powtou':
        var idx = { pow: 9, power: 9, tou: 10, toughness: 10, loy: 11, loyalty: 11, def: 21, defense: 21 }, other = { pow: 9, power: 9, tou: 10, toughness: 10, loy: 11, loyalty: 11 }[lv];
        var get = k === 'pt' || k === 'powtou' ? function (c) { var a = num(st(c, 9)), b = num(st(c, 10)); return isNaN(a) || isNaN(b) ? NaN : a + b; } : function (c) { return num(st(c, idx[k])); };
        if (other != null) return function (x) { var a = get(x.c), b = num(st(x.c, other)); return !isNaN(a) && !isNaN(b) && cmp(a, op, b); };
        var pn = num(v); if (isNaN(pn)) throw err('That needs a number.');
        return function (x) { var a = get(x.c); return !isNaN(a) && cmp(a, op, pn); };
      case 'r': case 'rarity':
        var rv = { c: 'c', common: 'c', u: 'u', uncommon: 'u', r: 'r', rare: 'r', m: 'm', mythic: 'm', s: 's', special: 's', b: 'b', bonus: 'b' }[lv];
        if (!rv) throw err('\u201c' + v + '\u201d isn\u2019t a rarity.');
        return function (x) { return cmp(RORD[x.p[5]], op, RORD[rv]); };
      case 's': case 'set': case 'e': case 'edition':
        return function (x) { return op === '!=' ? x.p[2] !== lv : x.p[2] === lv; };
      case 'in':
        if (/^(paper|arena|mtgo)$/.test(lv)) { var gb = { paper: 1, arena: 2, mtgo: 4 }[lv]; return function (x) { return !!(x.c[13] & gb); }; }
        if (RAR[lv[0]] && lv.length > 1 && /^(common|uncommon|rare|mythic)$/.test(lv)) { var ir = lv[0]; return function (x) { return (PR.byOra[x.ci] || []).some(function (j) { return PR.prints[j][5] === ir; }); }; }
        return function (x) { return (PR.byOra[x.ci] || []).some(function (j) { return PR.prints[j][2] === lv; }); };
      case 'cn': case 'number':
        var cnn = num(v);
        return function (x) { return op === ':' || op === '=' ? String(x.p[3]).toLowerCase() === lv : !isNaN(cnn) && cmp(parseInt(x.p[3], 10), op, cnn); };
      case 'a': case 'artist':
        return function (x) { var a = PR.artists[x.p[6]] || ''; return R ? R.test(a) : strip(a).indexOf(strip(v)) >= 0; };
      case 'year':
        var yn = num(v); return function (x) { return cmp(Math.floor(x.p[4] / 10000), op, yn); };
      case 'date':
        var dn = +String(v).replace(/-/g, ''); if (isNaN(dn)) throw err('Dates look like 2024-05-17.');
        return function (x) { return cmp(x.p[4], op, dn); };
      case 'usd':
        var un = Math.round(num(v) * 100);
        return function (x) { var pr = x.p[12] || x.p[13] || x.p[14]; return pr > 0 && cmp(pr, op, un); };
      case 'border':
        var bv = { black: 'b', white: 'w', borderless: 'l', silver: 's', gold: 'g' }[lv];
        return function (x) { return x.p[8] === bv; };
      case 'frame':
        var fe = { showcase: 1, extendedart: 2, etched: 4, inverted: 64 }[lv];
        return fe ? function (x) { return !!(x.p[10] & fe); } : function (x) { return String(x.p[9]).toLowerCase() === lv; };
      case 'game':
        var gm = { paper: 1, arena: 2, mtgo: 4 }[lv]; if (!gm) throw err('Games are paper, arena or mtgo.');
        return function (x) { return !!(x.p[16] & gm); };
      case 'f': case 'format': case 'legal': case 'banned': case 'restricted':
        var fi = DB.formats.indexOf(lv); if (fi < 0) throw err('\u201c' + v + '\u201d isn\u2019t a format this search knows.');
        var okc = k === 'banned' ? 'b' : k === 'restricted' ? 'r' : null;
        return function (x) { var s = x.c[12][fi]; return okc ? s === okc : s === 'l' || s === 'r'; };
      case 'produces':
        var pw = lv.toUpperCase().replace(/[^WUBRGC]/g, '');
        return function (x) { for (var i = 0; i < pw.length; i++) if (x.c[16].indexOf(pw[i]) < 0) return false; return x.c[16] !== ''; };
      case 'oracleid':
        return function (x) { return x.c[19] === lv; };
      case 'is': case 'not':
        var isf = isFn(lv, need); if (!isf) throw err('This backup search doesn\u2019t know \u201c' + k + ':' + v + '\u201d.');
        return k === 'not' ? function (x) { return !isf(x); } : isf;
      default:
        throw err('This backup search doesn\u2019t know \u201c' + k + ':\u201d. Scryfall is down right now, so try a simpler search.');
    }
  }
  function toSet(s) { var o = {}; for (var i = 0; i < s.length; i++) o[s[i]] = 1; return o; }
  function st(c, i) { return c[i]; }
  function isFn(v, need) {
    if (PRINT_IS[v]) need.prints = true;
    var T = function (re) { return function (x) { return re.test(x.c[4]); }; };
    switch (v) {
      case 'commander': return function (x) { var t = x.c[4]; return /legendary/i.test(t) && /creature|background/i.test(t) || /can be your commander/i.test(x.c[5]); };
      case 'permanent': return T(/artifact|creature|enchantment|land|planeswalker|battle/i);
      case 'spell': return function (x) { return !/land/i.test(x.c[4]) && !EXTRA[x.c[1]]; };
      case 'historic': return T(/legendary|artifact|saga/i);
      case 'legendary': return T(/legendary/i);
      case 'vanilla': return function (x) { return /creature/i.test(x.c[4]) && !x.c[5]; };
      case 'dfc': return function (x) { return !!TWO[x.c[1]] || x.c[1] === 'meld'; };
      case 'mdfc': return function (x) { return x.c[1] === 'modal_dfc'; };
      case 'transform': case 'split': case 'flip': case 'adventure': case 'meld': case 'leveler': case 'saga': case 'class': case 'case': case 'prototype': case 'mutate':
        return function (x) { return x.c[1] === v || strip(x.c[4]).indexOf(v) >= 0 && /saga|class|case/.test(v); };
      case 'reserved': return function (x) { return !!(x.c[14] & 1); };
      case 'gamechanger': case 'gc': return function (x) { return !!(x.c[14] & 2); };
      case 'token': return function (x) { return x.c[1] === 'token' || x.c[1] === 'double_faced_token'; };
      case 'emblem': return function (x) { return x.c[1] === 'emblem'; };
      case 'hybrid': return function (x) { return /\{[WUBRG2C]\/[WUBRG]\}/i.test(x.c[2]); };
      case 'phyrexian': return function (x) { return /\/P\}/i.test(x.c[2]); };
      case 'foil': return function (x) { return !!(x.p[7] & 2); };
      case 'nonfoil': return function (x) { return !!(x.p[7] & 1); };
      case 'etched': return function (x) { return !!(x.p[7] & 4) || !!(x.p[10] & 4); };
      case 'fullart': return function (x) { return !!(x.p[10] & 8); };
      case 'promo': return function (x) { return !!(x.p[10] & 16); };
      case 'textless': return function (x) { return !!(x.p[10] & 32); };
      case 'showcase': return function (x) { return !!(x.p[10] & 1); };
      case 'extendedart': return function (x) { return !!(x.p[10] & 2); };
      case 'inverted': return function (x) { return !!(x.p[10] & 64); };
      case 'borderless': return function (x) { return x.p[8] === 'l'; };
      case 'firstprint': case 'first': return function (x) { return !!(x.p[10] & 128); };
      case 'reprint': return function (x) { return !(x.p[10] & 128); };
      case 'paper': return function (x) { return !!(x.p[16] & 1); };
      case 'arena': return function (x) { return !!(x.p[16] & 2); };
      case 'mtgo': return function (x) { return !!(x.p[16] & 4); };
      case 'unique': return function (x) { return (PR.byOra[x.ci] || []).length === 1; };
      case 'modal': return function (x) { return x.c[1] === 'modal_dfc' || /choose (one|two|three)/i.test(x.c[5]); };
      case 'partner': return function (x) { return /\bpartner\b/i.test(x.c[8]) || /\bpartner\b/i.test(x.c[5]); };
      case 'companion': return function (x) { return /companion/i.test(x.c[8]); };
      case 'creature': case 'land': case 'artifact': case 'enchantment': case 'instant': case 'sorcery': case 'planeswalker': case 'battle':
        return T(new RegExp(v, 'i'));
    }
    return null;
  }

  var AUTO_DIR = { name: 1, set: 1, cmc: 1, edhrec: 1, artist: 1, color: 1, review: 1, penny: 1 };
  function sorter(order, dir) {
    var asc = dir === 'asc' ? true : dir === 'desc' ? false : !!AUTO_DIR[order] || !order;
    var f;
    switch (order) {
      case 'cmc': f = function (x) { return x.c[3]; }; break;
      case 'usd': f = function (x) { return x.p ? (x.p[12] || x.p[13] || x.p[14] || (asc ? 1e12 : -1)) : 0; }; break;
      case 'released': f = function (x) { return x.p ? x.p[4] : 0; }; break;
      case 'rarity': f = function (x) { return x.p ? RORD[x.p[5]] : 0; }; break;
      case 'power': f = function (x) { var n = num(x.c[9]); return isNaN(n) ? -1 : n; }; break;
      case 'toughness': f = function (x) { var n = num(x.c[10]); return isNaN(n) ? -1 : n; }; break;
      case 'color': f = function (x) { return (x.c[6].length > 1 ? 'M' : '') + x.c[6]; }; break;
      case 'set': f = function (x) { return x.p ? x.p[2] : ''; }; break;
      case 'artist': f = function (x) { return x.p ? PR.artists[x.p[6]] : ''; }; break;
      case 'edhrec': f = function (x) { return x.c[15] || 1e9; }; asc = dir !== 'desc'; break;
      default: f = null;
    }
    return function (a, b) {
      if (f) { var va = f(a), vb = f(b); if (va < vb) return asc ? -1 : 1; if (va > vb) return asc ? 1 : -1; }
      var na = DB.low[a.ci], nb = DB.low[b.ci];
      return na < nb ? -1 : na > nb ? 1 : (b.p ? b.p[4] : 0) - (a.p ? a.p[4] : 0);
    };
  }

  function search(params) {
    var q = params.q || '', need = {};
    if (!q.trim()) return err('Type something to search for.');
    var tree;
    try { tree = parse(q); var pred = compile(tree, need) || function () { return true; }; }
    catch (e) { if (e && e.object === 'error') return e; return err('This backup search couldn\u2019t read that.'); }
    var unique = String(params.unique || need.unique || 'cards').toLowerCase(), order = String(params.order || need.order || 'name').toLowerCase(), dir = String(params.dir || need.dir || 'auto').toLowerCase();
    var extras = need.extras || params.include_extras === 'true', variations = need.variations || params.include_variations === 'true';
    var usePrints = need.prints || unique === 'prints' || unique === 'art' || order === 'released' || order === 'usd' || order === 'rarity' || order === 'set' || order === 'artist';
    var res = [], cards = DB.cards, x, i;
    if (usePrints) {
      var best = {}, prints = PR.prints, seenArt = {};
      for (i = 0; i < prints.length; i++) {
        var p = prints[i], c = cards[p[0]];
        if (!extras && EXTRA[c[1]]) continue;
        if (!variations && p[10] & 256) continue;
        if (!extras && SETS[p[2]] && SETS[p[2]][2] === 'memorabilia') continue;
        x = { c: c, ci: p[0], p: p, pi: i };
        if (!pred(x)) continue;
        if (unique === 'prints') res.push(x);
        else if (unique === 'art') { var ak = p[0] + ':' + p[11]; if (!seenArt[ak]) { seenArt[ak] = 1; res.push(x); } }
        else { var b = best[p[0]]; if (!b) { best[p[0]] = x; res.push(x); } else if (b.pi !== c[20] && (i === c[20] || p[4] > b.p[4])) { var at = res.indexOf(b); res[at] = x; best[p[0]] = x; } }
      }
    } else {
      for (i = 0; i < cards.length; i++) {
        if (!extras && EXTRA[cards[i][1]]) continue;
        x = { c: cards[i], ci: i, p: PR.prints[cards[i][20]] || null, pi: cards[i][20] };
        if (pred(x)) res.push(x);
      }
    }
    if (!res.length) return err('Your query didn\u2019t match any cards. Adjust your search terms or refer to the syntax guide at Scryfall.', 404);
    res.sort(sorter(order, dir));
    var page = Math.max(1, parseInt(params.page, 10) || 1), from = (page - 1) * 175, to = Math.min(res.length, from + 175), more = to < res.length;
    var out = { object: 'list', total_cards: res.length, has_more: more, data: res.slice(from, to).map(function (y) { return card(y.ci, y.pi); }), noctem_backup: true };
    if (more) { var np = new URLSearchParams(params); np.set('page', String(page + 1)); out.next_page = API + '/cards/search?' + np.toString(); }
    return out;
  }

  function autocomplete(q) {
    var k = strip(q).replace(/[\u2019'`]/g, ''), kk = key(q), pre = [], word = [], any = [];
    if (kk.length < 2) return { object: 'catalog', total_values: 0, data: [] };
    DB.cards.forEach(function (c, i) {
      if (EXTRA[c[1]]) return;
      var n = DB.low[i];
      if (n.indexOf(k) === 0) pre.push(i); else if (n.indexOf(' ' + k) >= 0) word.push(i); else if (key(c[0]).indexOf(kk) >= 0) any.push(i);
    });
    var by = function (a, b) { return (DB.cards[a][15] || 1e9) - (DB.cards[b][15] || 1e9) || DB.low[a].length - DB.low[b].length; };
    var all = pre.sort(by).concat(word.sort(by), any.sort(by)).slice(0, 20).map(function (i) { return DB.cards[i][0]; });
    return { object: 'catalog', total_values: all.length, data: all };
  }

  function named(params) {
    var nm = params.exact || params.fuzzy || '', i = findName(nm, !!params.fuzzy);
    if (i == null) return err('No cards found matching \u201c' + nm + '\u201d', 404);
    var pi = null;
    if (params.set) { var s = String(params.set).toLowerCase(); (PR.byOra[i] || []).some(function (j) { if (PR.prints[j][2] === s) { pi = j; return true; } return false; }); }
    return card(i, pi);
  }

  function collection(body) {
    var ids = (body && body.identifiers) || [], data = [], miss = [];
    ids.forEach(function (it) {
      var pi = null, ci = null;
      if (it.id) { pi = PR.byId[it.id]; if (pi != null) ci = PR.prints[pi][0]; }
      else if (it.set && it.collector_number) { pi = PR.bySet[String(it.set).toLowerCase() + '|' + it.collector_number]; if (pi != null) ci = PR.prints[pi][0]; }
      else if (it.oracle_id) ci = DB.byOid[it.oracle_id];
      else if (it.name) {
        ci = findName(it.name, false);
        if (ci != null && it.set) { var s = String(it.set).toLowerCase(); (PR.byOra[ci] || []).some(function (j) { if (PR.prints[j][2] === s) { pi = j; return true; } return false; }); }
      }
      if (ci == null) miss.push(it); else data.push(card(ci, pi));
    });
    return { object: 'list', not_found: miss, data: data, noctem_backup: true };
  }

  function setsList() {
    return { object: 'list', has_more: false, data: Object.keys(SETS).map(function (k) { var s = SETS[k]; return { object: 'set', code: s[0], name: s[1], set_type: s[2], released_at: s[3], icon_svg_uri: s[4], parent_set_code: s[5] || undefined, card_count: s[6], digital: false }; }), noctem_backup: true };
  }

  function handles(path) {
    path = String(path).replace(API, '');
    return /^\/(cards\/(search|named|autocomplete|collection|[0-9a-f-]{36}(\/rulings)?)|sets)(\?|$)/.test(path);
  }
  function answer(path, opt) {
    path = String(path).replace(API, '');
    var u = new URL('https://x' + path), p = {}, body = null;
    u.searchParams.forEach(function (v, k) { p[k] = v; });
    if (opt && opt.body) { try { body = JSON.parse(opt.body); } catch (e) { } }
    var m;
    return load().then(function () {
      if (u.pathname === '/cards/search') return search(p);
      if (u.pathname === '/cards/autocomplete') return autocomplete(p.q || '');
      if (u.pathname === '/cards/named') return withFlavor(named(p));
      if (u.pathname === '/cards/collection') return collection(body);
      if (u.pathname === '/sets') return setsList();
      if ((m = /^\/cards\/([0-9a-f-]{36})\/rulings$/.exec(u.pathname))) {
        var pi = PR.byId[m[1]]; if (pi == null) return err('No card with that id.', 404);
        var ci = PR.prints[pi][0], oid = DB.cards[ci][19];
        return extra(oid).then(function (x) {
          if (!x) return err('The rulings aren\u2019t available right now.', 503);
          return { object: 'list', has_more: false, data: ((x.r && x.r[oid]) || []).map(function (r) { return { object: 'ruling', oracle_id: oid, published_at: r[0], source: r[1], comment: r[2] }; }) };
        });
      }
      if ((m = /^\/cards\/([0-9a-f-]{36})$/.exec(u.pathname))) {
        var pj = PR.byId[m[1]]; if (pj == null) return err('No card with that id.', 404);
        return withFlavor(card(PR.prints[pj][0], pj));
      }
      return err('The backup card copy can\u2019t answer that.', 404);
    });
  }

  var DOWN = 0, NOTE = null;
  function notice() {
    if (NOTE || typeof document === 'undefined') return;
    NOTE = document.createElement('div');
    NOTE.className = 'ncdb-note'; NOTE.setAttribute('role', 'status');
    NOTE.innerHTML = '<span>Scryfall isn\u2019t answering, so cards come from Noctem\u2019s own copy. Prices may be a day old.</span><button type="button" aria-label="Dismiss">\u2715</button>';
    var st = document.createElement('style');
    st.textContent = '.ncdb-note{position:fixed;right:16px;top:calc(var(--tt-nav-h,96px) + 8px);z-index:120;max-width:min(440px,calc(100vw - 32px));display:flex;align-items:center;gap:12px;padding:10px 10px 10px 16px;border-radius:14px;background:rgba(12,9,23,.96);border:1px solid rgba(255,183,131,.45);box-shadow:0 18px 40px rgba(0,0,0,.6);color:#ede8dc;font:500 13px/1.45 Inter,system-ui,sans-serif}.ncdb-note button{flex:none;width:30px;height:30px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:none;color:#ccc3da;cursor:pointer}.ncdb-note button:hover{color:#fff;border-color:#ffb783}';
    document.head.appendChild(st);
    NOTE.querySelector('button').addEventListener('click', function () { NOTE.remove(); });
    document.body.appendChild(NOTE);
  }
  function isDown() { return Date.now() - DOWN < 3e5; }
  function markDown() { DOWN = Date.now(); }
  function backup(path, opt) {
    DOWN = Date.now();
    return answer(path, opt).then(function (j) { notice(); return j; }, function (e) { DOWN = 0; throw e; });
  }
  function warm() { if (!ready) load().catch(function () { }); }
  function fast(path, opt) {
    path = String(path).replace(API, '');
    var post = !!(opt && opt.method && opt.method !== 'GET');
    if (!LOCAL.test(path) || (post && !/^\/cards\/collection/.test(path))) return Promise.resolve(null);
    if (!loaded) { warm(); return Promise.resolve(null); }
    var t0 = Date.now();
    return answer(path, opt).then(function (j) {
      if (!j || j.object === 'error') return null;
      if (j.object === 'list' && path.indexOf('/cards/search') === 0 && !j.total_cards) return null;
      if (j.object === 'catalog' && !(j.data && j.data.length)) return null;
      delete j.noctem_backup;
      j.noctem_local = true;
      try { console.debug('[cards] answered from the card copy in ' + (Date.now() - t0) + 'ms', path); } catch (e) { }
      return Array.isArray(j.not_found) && j.not_found.length ? rest(j) : j;
    }, function () { return null; });
  }
  function rest(j) {
    var miss = j.not_found;
    return fetch(API + '/cards/collection', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ identifiers: miss }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (n) {
        if (n && Array.isArray(n.data)) { j.data = j.data.concat(n.data); j.not_found = n.not_found || []; }
        return j;
      }, function () { return j; });
  }
  function sfetch(url, opt) {
    var path = String(url).replace(API, '');
    if (loaded && LOCAL.test(path)) return fast(path, opt).then(function (j) { return j ? toResponse(j) : net(url, opt, path); });
    if (LOCAL.test(path)) warm();
    return net(url, opt, path);
  }
  function net(url, opt, path) {
    var plain = function () { return fetch(url, opt); };
    var viaCopy = function () { return backup(path, opt).then(toResponse, plain); };
    if (isDown() && handles(path)) return viaCopy();
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ac ? setTimeout(function () { ac.abort(); }, 20000) : 0;
    var o = Object.assign({}, opt || {}); if (ac) o.signal = ac.signal;
    return fetch(url, o).then(function (r) {
      clearTimeout(t);
      if ((r.status >= 500 || r.status === 403) && handles(path)) return backup(path, opt).then(toResponse, function () { return r; });
      return r;
    }, function (e) {
      clearTimeout(t);
      if (!handles(path)) throw e;
      return viaCopy();
    });
  }
  function toResponse(j) { return new Response(JSON.stringify(j), { status: j && j.object === 'error' ? j.status || 400 : 200, headers: { 'Content-Type': 'application/json' } }); }

  window.scryFetch = sfetch;
  window.NoctemCards = { answer: answer, backup: backup, handles: handles, fetch: sfetch, fast: fast, warm: warm, isDown: isDown, markDown: markDown, notice: notice, load: load, _parse: parse };
  var me = document.currentScript;
  if (me && me.hasAttribute('data-warm')) {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(warm, { timeout: 4000 }); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
})();
