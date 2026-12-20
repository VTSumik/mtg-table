(function () {
  'use strict';
  if (window.TTDecks) return;
  var DBN = 'noctem-decks', LS = 'tt.decks', PEND = 'tt.decks.pending', CHAN = 'tt-decks';
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  var MINI = ['id', 'name', 'ci', 'set', 'num', 'type', 'mc', 'cmc', 'colors', 'usd'];
  var fillTries = 0, mem = [], cache = {}, written = {}, idb = null, mode = 'idb', listeners = [], chan = null, hydrating = false, hydrator = null;
  var ls = null;
  try { ls = window.localStorage; } catch (e) { }
  var rawSet = ls ? ls.setItem.bind(ls) : function () { }, rawGet = ls ? ls.getItem.bind(ls) : function () { return null; }, rawDel = ls ? ls.removeItem.bind(ls) : function () { };

  function clone(x) { if (x == null) return x; try { return structuredClone(x); } catch (e) { return JSON.parse(JSON.stringify(x)); } }
  function arr(v) { try { var a = typeof v === 'string' ? JSON.parse(v || '[]') : v; return Array.isArray(a) ? a.filter(function (d) { return d && d.id; }) : []; } catch (e) { return []; } }
  function at(d) { return +(d && d.at) || 0; }
  var WEBP = { small: 'thumb', normal: 'grid', large: 'display', art_crop: 'art', border_crop: 'crop' }, IMGK = ['art', 'img', 'big', 'back', 'backBig'];
  function fx(u) { return window.TTImg && typeof u === 'string' ? window.TTImg.fix(u) : u; }
  function cdn(id, size, face) { return 'https://cards.scryfall.io/' + (WEBP[size] || size) + '/' + (face || 'front') + '/' + id[0] + '/' + id[1] + '/' + id + '.webp'; }
  function cacheable(c) { return !!(c && typeof c === 'object' && !c._m && !c.stub && UUID.test(c.id || '') && c.pv >= 3); }

  function dedupe(n) { var p = String(n || '').split(' // '); return p.length === 2 && p[0] === p[1] ? p[0] : n; }
  function isTokenPart(p, nm) { return p.name !== nm && (p.component === 'token' || /\b(token|emblem|dungeon)\b/i.test(p.type_line || '') || /^card(\s*\/\/\s*card)?$/i.test((p.type_line || '').trim())); }
  function img(c, size) { return (c.image_uris || (c.card_faces && c.card_faces[0].image_uris) || {})[size || 'normal'] || ''; }
  function slim(c) {
    var f = c.card_faces || [], P = c.prices || {}, L = c.legalities || {};
    return {
      pv: 4, pw: c.power != null ? c.power : (f[0] && f[0].power != null ? f[0].power : ''), rarity: c.rarity || '', games: c.games || [], usd: +(P.usd || P.usd_foil || P.usd_etched || 0) || 0, usdN: +(P.usd || 0) || 0, usdF: +(P.usd_foil || P.usd_etched || 0) || 0,
      fin: c.finishes || ['nonfoil'], artist: c.artist || '', parts: (c.all_parts || []).filter(function (p) { return isTokenPart(p, c.name); }).map(function (p) { return { id: p.id, name: dedupe(p.name) }; }),
      id: c.id, oracle_id: c.oracle_id || (f[0] && f[0].oracle_id) || '', name: dedupe(c.name),
      mc: c.mana_cost != null ? c.mana_cost : f.map(function (x) { return x.mana_cost || ''; }).filter(Boolean).join(' // '),
      prod: c.produced_mana || [], gc: !!c.game_changer, art: (c.image_uris || (f[0] && f[0].image_uris) || {}).art_crop || '',
      colors: c.colors || (f[0] && f[0].colors) || [], flavor: c.flavor_name || (f[0] && f[0].flavor_name) || '', type: c.type_line || (f[0] && f[0].type_line) || '',
      cmc: c.cmc || 0, ci: c.color_identity || [], set: c.set, set_name: c.set_name, num: c.collector_number, released: c.released_at,
      img: img(c), big: img(c, 'large'), back: !c.image_uris && f[1] && f[1].image_uris ? f[1].image_uris.normal || '' : '', backBig: !c.image_uris && f[1] && f[1].image_uris ? f[1].image_uris.large || '' : '',
      legal: L.commander, lg: { c: L.commander, s: L.standard, pi: L.pioneer, m: L.modern, l: L.legacy, v: L.vintage, pa: L.pauper },
      oracle: c.oracle_text || f.map(function (x) { return x.oracle_text; }).join('\n') || ''
    };
  }

  function mini(c, keepArt) {
    var m = { _m: 1 };
    MINI.forEach(function (k) { if (c[k] !== undefined && c[k] !== '') m[k] = c[k]; });
    if (c.back) m.b = 1;
    if (keepArt && c.art) m.art = c.art;
    return m;
  }
  function stub(m) {
    var id = m.id || '', ok = UUID.test(id);
    return {
      pv: 0, stub: true, id: id, oracle_id: '', name: dedupe(m.name || ''), ci: m.ci || [], set: m.set || '', num: m.num || '', type: m.type || '', mc: m.mc || '', cmc: m.cmc || 0,
      colors: m.colors || [], usd: m.usd || 0, usdN: m.usd || 0, usdF: 0, rarity: '', games: [], fin: ['nonfoil'], artist: '', parts: [], prod: [], gc: false, flavor: '', set_name: '', released: '',
      art: m.art || (ok ? cdn(id, 'art_crop') : ''), img: ok ? cdn(id, 'normal') : '', big: ok ? cdn(id, 'large') : '',
      back: m.b && ok ? cdn(id, 'normal', 'back') : '', backBig: m.b && ok ? cdn(id, 'large', 'back') : '', legal: undefined, lg: {}, oracle: ''
    };
  }
  function compact(d) {
    var out = {}, cards = [], first = true;
    Object.keys(d).forEach(function (k) { if (k !== 'cards') out[k] = d[k]; });
    out.cards = (d.cards || []).map(function (e) {
      if (!e || !e.card || typeof e.card !== 'object') return e;
      var c = e.card;
      if (c._m) { first = false; return e; }
      var asStub = c.stub && UUID.test(c.id || '');
      if (!asStub && !cacheable(c)) { first = false; return e; }
      if (!asStub) cards.push(c);
      var keep = e.section === 'cmdr' || first; first = false;
      var ne = {}; Object.keys(e).forEach(function (k) { ne[k] = e[k]; }); ne.card = mini(c, keep);
      return ne;
    });
    return { deck: out, cards: cards };
  }
  function expand(d) {
    var o = {}; Object.keys(d).forEach(function (k) { if (k !== 'cards') o[k] = d[k]; });
    o.cards = (d.cards || []).map(function (e) {
      if (!e || !e.card || !e.card._m) return e;
      var full = cache[e.card.id], ne = {}; Object.keys(e).forEach(function (k) { ne[k] = e[k]; });
      if (full) { ne.card = clone(full); if (e.card.usd !== undefined) ne.card.usd = e.card.usd; }
      else ne.card = stub(e.card);
      return ne;
    });
    return o;
  }
  function sig(c) { return [c.pv, c.usdN, c.usdF, c.legal, (c.oracle || '').length, c.img, c.set, c.num, c.rarity, (c.parts || []).length, c.gc].join('|'); }
  function absorb(decks) {
    var put = [], seen = {};
    decks.forEach(function (d) { (d.cards || []).forEach(function (e) { var c = e && e.card; if (!cacheable(c) || seen[c.id]) return; seen[c.id] = 1; var prev = cache[c.id]; if (!prev || prev.pv < c.pv || sig(prev) !== sig(c)) { var keep = clone(c); delete keep.usd; keep.usd = c.usdN || c.usd || 0; cache[c.id] = keep; put.push(keep); } }); });
    return put;
  }

  function openDB() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('No IndexedDB'));
      var r;
      try { r = indexedDB.open(DBN, 1); } catch (e) { return rej(e); }
      r.onupgradeneeded = function () { var db = r.result; if (!db.objectStoreNames.contains('decks')) db.createObjectStore('decks', { keyPath: 'id' }); if (!db.objectStoreNames.contains('cards')) db.createObjectStore('cards', { keyPath: 'id' }); };
      r.onsuccess = function () { var db = r.result; db.onversionchange = function () { db.close(); }; res(db); };
      r.onerror = function () { rej(r.error || new Error('IndexedDB failed')); };
      r.onblocked = function () { rej(new Error('IndexedDB blocked')); };
      setTimeout(function () { rej(new Error('IndexedDB timed out')); }, 6000);
    });
  }
  function getAll(store) {
    return new Promise(function (res, rej) { var q = idb.transaction(store, 'readonly').objectStore(store).getAll(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { rej(q.error); }; });
  }
  function commit(decks, cards, gone) {
    return new Promise(function (res, rej) {
      var t;
      try { t = idb.transaction(['decks', 'cards'], 'readwrite'); } catch (e) { return rej(e); }
      var ds = t.objectStore('decks'), cs = t.objectStore('cards');
      cards.forEach(function (c) { cs.put(c); });
      decks.forEach(function (d) { ds.put(d); });
      gone.forEach(function (id) { ds.delete(id); });
      t.oncomplete = function () { res(); };
      t.onerror = t.onabort = function () { rej(t.error || new Error('Save failed')); };
    });
  }

  var queue = Promise.resolve(), pendingAt = 0;
  function persist(full) {
    var decks = [], cards = absorb(full), keep = {}, gone = [];
    full.forEach(function (d) { keep[d.id] = 1; var c = compact(d).deck, s = JSON.stringify(c); if (written[d.id] !== s) { decks.push(c); written[d.id] = s; } });
    Object.keys(written).forEach(function (id) { if (!keep[id]) { gone.push(id); delete written[id]; } });
    if (!decks.length && !cards.length && !gone.length) return Promise.resolve(true);
    var stamp = ++pendingAt;
    try { rawSet(PEND, JSON.stringify({ n: stamp, decks: decks.map(function (c) { return expand(c); }), gone: gone })); } catch (e) { }
    var job = queue.then(function () { return commit(decks, cards, gone); }).then(function () {
      if (stamp === pendingAt) rawDel(PEND);
      if (chan) try { chan.postMessage({ t: 'changed' }); } catch (e) { }
      return true;
    }, function (e) { console.warn('Deck save failed', e); decks.forEach(function (c) { delete written[c.id]; }); return false; });
    queue = job;
    return job;
  }

  function legacyLoad() { var a = arr(rawGet(LS)); a.forEach(function (d) { (d.cards || []).forEach(function (e) { if (e && e.card) e.card.name = dedupe(e.card.name); }); }); return a; }
  var EVICT = [['tt.sfc.v1', 'tt.imgc', 'tt.tokimg2', 'tt.tokimg3', 'tt.sets2'], ['tt.resume']];
  function legacySave(a) {
    var t = JSON.stringify(a);
    for (var i = 0; i <= EVICT.length; i++) { try { rawSet(LS, t); return true; } catch (e) { if (i < EVICT.length) EVICT[i].forEach(function (k) { try { rawDel(k); } catch (x) { } }); } }
    return false;
  }

  function merge(base, extra) {
    var by = {}; base.forEach(function (d) { by[d.id] = d; });
    extra.forEach(function (d) { if (!by[d.id] || at(d) >= at(by[d.id])) by[d.id] = d; });
    return Object.keys(by).map(function (k) { return by[k]; });
  }
  function order(a) { return a.sort(function (x, y) { return at(y) - at(x); }); }

  var ready = openDB().then(function (db) {
    idb = db;
    return Promise.all([getAll('decks'), getAll('cards')]);
  }).then(function (r) {
    r[1].forEach(function (c) { cache[c.id] = c; });
    r[0].forEach(function (c) { written[c.id] = JSON.stringify(c); });
    var list = r[0].map(expand), legacy = legacyLoad(), pend = null;
    try { pend = JSON.parse(rawGet(PEND) || 'null'); } catch (e) { }
    if (pend && Array.isArray(pend.decks)) {
      var gone = {}; (pend.gone || []).forEach(function (id) { gone[id] = 1; });
      list = merge(list.filter(function (d) { return !gone[d.id]; }), pend.decks.filter(function (d) { return d && d.id; }));
    }
    if (legacy.length) list = merge(list, legacy);
    mem = order(list);
    if (legacy.length || pend) return persist(mem).then(function (ok) { if (ok && legacy.length) rawDel(LS); });
  }).catch(function (e) {
    console.warn('Decks are using the small browser storage:', e && e.message);
    mode = 'local'; idb = null; mem = order(legacyLoad());
  }).then(function () {
    if (mode === 'idb' && typeof BroadcastChannel !== 'undefined') {
      try { chan = new BroadcastChannel(CHAN); chan.onmessage = function () { reload(); }; } catch (e) { }
    }
    setTimeout(hydrate, 1200);
    return true;
  });

  var reloadT = 0;
  function reload() {
    clearTimeout(reloadT);
    reloadT = setTimeout(function () {
      if (!idb) return;
      Promise.all([getAll('decks'), getAll('cards')]).then(function (r) {
        r[1].forEach(function (c) { cache[c.id] = c; });
        written = {}; r[0].forEach(function (c) { written[c.id] = JSON.stringify(c); });
        mem = order(r[0].map(expand));
        emit('changed', { from: 'tab' });
      }).catch(function () { });
    }, 150);
  }

  function emit(kind, info) {
    listeners.forEach(function (f) { try { f(kind, info); } catch (e) { } });
    try { document.dispatchEvent(new CustomEvent('tt-decks-changed', { detail: { kind: kind, info: info } })); } catch (e) { }
  }

  function copy(d) { var o = {}; Object.keys(d).forEach(function (k) { o[k] = d[k]; }); o.cards = (d.cards || []).map(function (e) { if (!e || typeof e !== 'object') return e; var x = {}; Object.keys(e).forEach(function (k) { x[k] = e[k]; }); if (e.card && typeof e.card === 'object') { var c = {}; Object.keys(e.card).forEach(function (k) { c[k] = e.card[k]; }); IMGK.forEach(function (k) { if (c[k]) c[k] = fx(c[k]); }); x.card = c; } return x; }); if (o.art) o.art = fx(o.art); return o; }
  function list() { return mem.map(copy); }
  function get(id) { for (var i = 0; i < mem.length; i++) if (mem[i].id === id) return copy(mem[i]); return null; }
  var askedKeep = false;
  function askKeep() {
    if (askedKeep) return; askedKeep = true;
    try { var st = navigator.storage; if (st && st.persist && st.persisted) st.persisted().then(function (p) { if (!p) return st.persist(); }).catch(function () { }); } catch (e) { }
  }
  function save(all, opt) {
    opt = opt || {};
    if (!opt.quiet) askKeep();
    var next = order(arr(all).map(copy));
    var prev = mem;
    next = next.map(function (d) { return (d.cards || []).some(function (e) { return e && e.card && e.card._m; }) ? expand(d) : d; });
    if (mode === 'local') {
      var ok = legacySave(next);
      if (ok) { mem = next; if (!opt.quiet) emit('saved', { prev: prev, now: next }); if (needsFill(next)) setTimeout(hydrate, 600); }
      return ok;
    }
    mem = next;
    persist(next);
    if (!opt.quiet) emit('saved', { prev: prev, now: next });
    if (needsFill(next)) setTimeout(hydrate, 600);
    return true;
  }
  function put(d, opt) { var a = mem.filter(function (x) { return x.id !== d.id; }); a.unshift(d); return save(a, opt); }
  function remove(id, opt) { return save(mem.filter(function (x) { return x.id !== id; }), opt); }
  function forServer(d) { return compact(d).deck; }
  function onChange(f) { listeners.push(f); }

  function needsFill(a) { for (var i = 0; i < a.length; i++) { var cs = a[i].cards || []; for (var j = 0; j < cs.length; j++) if (cs[j] && cs[j].card && cs[j].card.stub) return true; } return false; }
  function hydrate() {
    if (hydrating) return;
    var need = {}, n = 0;
    mem.forEach(function (d) { (d.cards || []).forEach(function (e) { var c = e && e.card; if (c && c.stub && UUID.test(c.id) && !need[c.id]) { need[c.id] = 1; n++; } }); });
    if (!n) return;
    hydrating = true;
    var ids = Object.keys(need), i = 0;
    var go = hydrator || function (chunk) {
      var f = window.scryFetch || fetch;
      return f('https://api.scryfall.com/cards/collection', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ identifiers: chunk.map(function (id) { return { id: id }; }) }) })
        .then(function (r) { return r.ok ? r.json() : { data: [] }; }).then(function (j) { return (j.data || []).map(slim); });
    };
    function apply(got) {
      var ids2 = Object.keys(got);
      if (!ids2.length) return;
      ids2.forEach(function (id) { cache[id] = got[id]; });
      mem = mem.map(function (d) {
        var hit = false, o = {}; Object.keys(d).forEach(function (k) { if (k !== 'cards') o[k] = d[k]; });
        o.cards = (d.cards || []).map(function (e) { var c = e && e.card; if (c && c.stub && got[c.id]) { hit = true; var ne = {}; Object.keys(e).forEach(function (k) { ne[k] = e[k]; }); ne.card = clone(got[c.id]); if (c.usd) ne.card.usd = c.usd; return ne; } return e; });
        return hit ? o : d;
      });
      if (mode === 'local') legacySave(mem); else persist(mem);
      emit('changed', { from: 'hydrate' });
    }
    function step() {
      if (i >= ids.length) return Promise.resolve();
      var chunk = ids.slice(i, i + 75); i += 75;
      return Promise.resolve(go(chunk)).then(function (cards) { var got = {}; (cards || []).forEach(function (c) { if (c && c.id && c.pv >= 3) got[c.id] = c; }); apply(got); }, function () { })
        .then(function () { return new Promise(function (r) { setTimeout(r, 150); }); }).then(step);
    }
    step().then(function () { hydrating = false; if (needsFill(mem) && ++fillTries < 4) setTimeout(hydrate, 5000 * fillTries); }, function () { hydrating = false; });
  }

  window.TTDecks = {
    ready: ready, list: list, get: get, save: save, put: put, remove: remove, onChange: onChange,
    forServer: forServer, slim: slim, hydrate: hydrate, setHydrator: function (f) { hydrator = f; },
    mode: function () { return mode; }, expand: function (d) { return d && Array.isArray(d.cards) ? expand(d) : d; }, _compact: compact, _expand: expand
  };
})();
