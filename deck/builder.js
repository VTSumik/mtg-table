(() => {
  const $id = id => document.getElementById(id);
  const nm = s => String(s || '').split(' // ')[0];
  const front = t => String(t || '').split('//')[0];
  const canLead = c => { const t = front(c.type_line || c.type || ''); return /legendary/i.test(t) && /creature/i.test(t) || /can be your commander/i.test(c.oracle_text || c.oracle || ''); };
  const smartQ = t => {
    t = String(t || '').trim(); if (!t) return '';
    if (/(^|\s)-?[a-z]+[:<>=!]|[<>]=?\s*\d|^!|"/i.test(t) || /\b(or|and)\b/.test(t)) return t;
    const w = t.replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
    if (w.length === 1) return `(${w[0]} or o:${w[0]} or t:${w[0]})`;
    return `((${w.join(' ')}) or o:"${w.join(' ')}")`;
  };
  const COLN = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
  async function whyNone(text) {
    const cm = deck.cards.filter(e => e.section === 'cmdr' && e.card); if (!text || !cm.length) return '';
    const ci = [...new Set(cm.flatMap(e => e.card.ci || []))];
    try {
      const c = await sf('/cards/named?fuzzy=' + encodeURIComponent(text));
      if (!c || c.object !== 'card') return '';
      const out = (c.color_identity || []).filter(x => !ci.includes(x));
      if (out.length) return `${c.name} is ${out.map(x => COLN[x]).join(' and ')}, outside ${nm(cm[0].card.name).split(',')[0]}'s colors (${ci.map(x => COLN[x]).join(', ') || 'colorless'}), so it can't go in this deck.`;
      if (c.legalities && c.legalities.commander === 'banned') return `${c.name} is banned in Commander.`;
    } catch (e) { }
    return '';
  }

  try { const q = new URLSearchParams(location.search); if (q.has('m2')) localStorage.setItem('tt.m2', q.get('m2') === '0' ? '0' : '1'); if (localStorage.getItem('tt.m2') !== '0') document.body.classList.add('m2'); } catch (x) { }
  if (!window.__nxPatched) {
    window.__nxPatched = true;
    const SGW = [120, 150, 190, 240], SGC = [4, 3, 2, 1];
    let sgi = +(localStorage.getItem('tt.sgw') ?? (innerWidth >= 2200 || Math.min(innerWidth, innerHeight) <= 520 ? 2 : 1));
    const applySize = () => { document.documentElement.style.setProperty('--sgw', SGW[sgi] + 'px'); document.documentElement.style.setProperty('--sgc', SGC[sgi]); };
    applySize();

    window.runSearch = async function (raw, order, more) {
      const p = parseAdd(raw); if (!p.q) return;
      const R0 = UI.sres || {};
      const qs = fullQuery(smartQ(p.q)), page = more ? (R0.page || 1) + 1 : 1;
      if (!more) { UI.sres = { loading: true, raw, ...p }; paintSearch(); } else { UI.sres = { ...R0, busy: true }; paintSearch(); }
      try {
        const r = await sf(`/cards/search?unique=${/(^|\s)(a|artist):/i.test(qs) ? 'art' : 'cards'}&order=${order || UI.sorder || 'edhrec'}&page=${page}&q=` + encodeURIComponent(qs));
        if (r.object === 'error') {
          if (more) { UI.sres = { ...R0, more: false, busy: false }; paintSearch(); return; }
          const why = await whyNone(p.q);
          UI.sres = { ...p, raw, qs, cards: [], err: why || 'No cards match. Try fewer words, or check Search tips.' }; paintSearch(); return;
        }
        let cards = r.data || [], total = r.total_cards || 0;
        if (fmtOf(deck) === 'noctem' && window.NOCTEM && /(^|[\s(])is:(gamechanger|gc|eclipse)(?=$|[\s)])/i.test(p.q)) { const keep = cards.filter(c => NOCTEM.isEclipse(c, sGC)); total = Math.max(keep.length, total - (cards.length - keep.length)); cards = keep; }
        if (window.TTPrints) { try { await TTPrints.swap(cards, sfIds); } catch (e) { } }
        UI.sres = more ? { ...R0, cards: R0.cards.concat(cards), page, more: !!r.has_more, busy: false } : { ...p, raw, qs, cards, total, page: 1, more: !!r.has_more };
        paintSearch();
      } catch (e) { UI.sres = { ...p, raw, qs, cards: [], err: /400/.test(e.message) ? 'Scryfall couldn\'t read that search. Check the syntax (Tips).' : e.message }; paintSearch(); }
    };
    const ps0 = paintSearch;
    window.paintSearch = function () {
      ps0.apply(this, arguments);
      const box = $id('sres'), R = UI.sres; if (!box || !R || R.empty) return;
      const head = box.querySelector('.srh');
      if (head && !head.querySelector('.nxsz')) {
        const s = document.createElement('span'); s.className = 'nxsz'; s.title = 'Card size';
        s.innerHTML = ['S', 'M', 'L', 'XL'].map((n, k) => `<button type="button" data-nxs="${k}" class="${k === sgi ? 'on' : ''}">${n}</button>`).join('');
        const anchor = head.querySelector('.tl2') || head.lastElementChild; head.insertBefore(s, anchor);
      }
      const g = box.querySelector('.sgrid');
      if (g && R.more && !box.querySelector('.nxmore')) { const b = document.createElement('button'); b.className = 'nxmore'; b.dataset.nxmore = '1'; b.textContent = R.busy ? 'Loading' : `Load more (${Math.max(0, (R.total || 0) - R.cards.length).toLocaleString()} left)`; g.after(b); }
    };
    document.addEventListener('click', e => {
      const s = e.target.closest('[data-nxs]'); if (s) { sgi = +s.dataset.nxs; try { localStorage.setItem('tt.sgw', sgi); } catch (x) { } applySize(); s.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === s)); return; }
      const m = e.target.closest('[data-nxmore]'); if (m && UI.sres && UI.sres.more && !UI.sres.busy) { m.textContent = 'Loading'; runSearch(UI.sres.raw, null, true); return; }
      if (e.target.closest('#nxBuild')) window.__nxOpenBuilder();
    });
    const ae0 = addEntry;
    window.addEntry = function (c, name, to, qty) {
      if ((to || 'main') === 'main' && isCmdrF(fmtOf(deck)) && !deck.cards.some(e => e.section === 'cmdr' && e.card) && canLead(c)) { ae0(c, name, 'cmdr', 1); toast(name + ' is now your commander. Searches stay in its colors.'); return; }
      return ae0.apply(this, arguments);
    };
    const ac0 = addCard;
    window.addCard = async function () { const had = document.activeElement && document.activeElement.id === 'q'; const r = await ac0.apply(this, arguments); if (had) requestAnimationFrame(() => { const q = $id('q'); if (q) q.focus(); }); return r; };
    const ao0 = advOpen;
    window.advOpen = function () {
      ao0.apply(this, arguments);
      const O = $id('adv'); if (!O) return;
      const K = 'tt.adv.' + deck.id;
      let st = null; try { st = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { }
      const ids = ['aName', 'aType', 'aText', 'aMv', 'aMvo', 'aPow', 'aPowo', 'aTou', 'aTouo', 'aLoy', 'aLoyo', 'aCost', 'aSet', 'aColM'];
      if (st) {
        ids.forEach(id => { const el = $id(id); if (el && st.v[id] != null) el.value = st.v[id]; });
        if (st.setLabel && $id('aSetBtn')) $id('aSetBtn').innerHTML = st.setLabel;
        O.querySelectorAll('[data-col]').forEach(i => i.checked = st.col.includes(i.dataset.col));
        O.querySelectorAll('[data-ci]').forEach(i => i.checked = st.ci.includes(i.dataset.ci));
        O.querySelectorAll('#aRar input').forEach(i => i.checked = st.rar.includes(i.value));
        const g = $id('aGc'); if (g) { g.dataset.v = st.gc || ''; g.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.gc === (st.gc || ''))); }
      } else {
        const ci = [...new Set(deck.cards.filter(e => e.section === 'cmdr' && e.card).flatMap(e => e.card.ci || []))];
        if (ci.length) { O.querySelectorAll('[data-ci]').forEach(i => i.checked = ci.includes(i.dataset.ci)); const lab = O.querySelector('[data-ci]')?.closest('.fld')?.querySelector('span small'); if (lab) lab.innerHTML = 'fits within · <span class="advnote">set to your commander</span>'; }
      }
      const df = O.querySelector('.df span:last-child');
      if (df && !df.querySelector('[data-aclear]')) { const b = document.createElement('button'); b.className = 'btn ghost'; b.dataset.aclear = '1'; b.textContent = 'Clear'; df.prepend(b, ' '); }
      if (!O._nx) {
        O._nx = 1;
        O.addEventListener('click', e => {
          if (e.target.closest('[data-aclear]')) { try { localStorage.removeItem('tt.adv.' + deck.id); } catch (x) { } O.classList.remove('show'); advOpen(); return; }
          if (!e.target.closest('[data-ago]')) return;
          const v = {}; ids.forEach(id => { const el = $id(id); if (el) v[id] = el.value; });
          const pick = sel => [...O.querySelectorAll(sel)].filter(i => i.checked);
          const s = { v, col: pick('[data-col]').map(i => i.dataset.col), ci: pick('[data-ci]').map(i => i.dataset.ci), rar: pick('#aRar input').map(i => i.value), gc: $id('aGc')?.dataset.v || '', setLabel: $id('aSetBtn')?.innerHTML || '' };
          try { localStorage.setItem('tt.adv.' + deck.id, JSON.stringify(s)); } catch (x) { }
        }, true);
      }
    };
    const SC = new Map();
    const enrich = async box => {
      const bs = [...box.querySelectorAll('[data-n]:not([data-nx])')]; if (!bs.length) return;
      bs.forEach(b => b.dataset.nx = '1');
      const need = [...new Set(bs.map(b => b.dataset.n).filter(n => !SC.has(n)))];
      if (need.length) { try { const r = await sf('/cards/collection', { method: 'POST', body: JSON.stringify({ identifiers: need.map(n => ({ name: n })) }) }); (r.data || []).forEach(c => { SC.set(c.name, c); SC.set(nm(c.name), c); }); } catch (e) { } }
      bs.forEach(b => { const c = SC.get(b.dataset.n) || SC.get(nm(b.dataset.n)); if (!c || !b.isConnected) return; const f = c.card_faces || []; b.insertAdjacentHTML('beforeend', `<span class="nxm">${manaHTML(c.mana_cost != null ? c.mana_cost : (f[0] && f[0].mana_cost) || '')}</span><small>${esc(front(c.type_line || (f[0] && f[0].type_line) || ''))}</small>`); });
    };
    new MutationObserver(() => { const s = $id('sugg'); if (s && s.querySelector('[data-n]:not([data-nx])')) enrich(s); }).observe(document.body, { childList: true, subtree: true });
    let spr = +(localStorage.getItem('tt.spl') || .5); if (!(spr >= .25 && spr <= .75)) spr = .5;
    let swp = localStorage.getItem('tt.splsw') === '1';
    const applySpl = () => { document.documentElement.style.setProperty('--nxa', (swp ? 1 - spr : spr) * 2 + 'fr'); document.documentElement.style.setProperty('--nxb', (swp ? spr : 1 - spr) * 2 + 'fr'); };
    applySpl();
    const placeDiv = () => {
      const b = document.querySelector('.body.split:not(.sfull)'), s = $id('sres'), l = $id('list');
      let d = document.querySelector('.nxdiv');
      if (!b || !s || !l || !s.classList.contains('show')) { if (d) d.remove(); return; }
      b.classList.toggle('nxsw', swp);
      if (!d || d.parentElement !== b) { if (d) d.remove(); d = document.createElement('div'); d.className = 'nxdiv'; d.title = 'Drag to resize. Double-click to reset'; d.innerHTML = '<i></i><button type="button" title="Swap sides">⇄</button>'; b.appendChild(d); }
      const br = b.getBoundingClientRect(), a = swp ? l : s, ar = a.getBoundingClientRect(), bR = (swp ? s : l).getBoundingClientRect();
      d.style.left = ((ar.right + bR.left) / 2 - br.left) + 'px';
    };
    let spd = null;
    document.addEventListener('pointerdown', e => {
      const d = e.target.closest('.nxdiv'); if (!d) return;
      if (e.target.closest('button')) { swp = !swp; try { localStorage.setItem('tt.splsw', swp ? '1' : '0'); } catch (x) { } applySpl(); placeDiv(); e.preventDefault(); return; }
      e.preventDefault(); d.setPointerCapture(e.pointerId); d.classList.add('on'); spd = { d, r: d.parentElement.getBoundingClientRect() };
    });
    document.addEventListener('pointermove', e => {
      if (!spd) return;
      let f = (e.clientX - spd.r.left) / spd.r.width; if (swp) f = 1 - f;
      spr = Math.max(.25, Math.min(.75, f)); applySpl(); placeDiv();
    });
    const spEnd = () => { if (!spd) return; spd.d.classList.remove('on'); spd = null; try { localStorage.setItem('tt.spl', spr.toFixed(3)); } catch (x) { } };
    document.addEventListener('pointerup', spEnd); document.addEventListener('pointercancel', spEnd);
    document.addEventListener('dblclick', e => { if (!e.target.closest('.nxdiv') || e.target.closest('button')) return; spr = .5; try { localStorage.setItem('tt.spl', '.5'); } catch (x) { } applySpl(); placeDiv(); });
    let spt = 0; new MutationObserver(() => { cancelAnimationFrame(spt); spt = requestAnimationFrame(placeDiv); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', placeDiv); placeDiv();
    document.addEventListener('keydown', e => { if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey && !e.altKey && !$id('nbx') && !e.target.matches('input,textarea,select,[contenteditable]') && deck && !UI.pub) { e.preventDefault(); window.__nxOpenBuilder(); } });
  }

  function openBuilder() {
    if ($id('nbx')) return;
    const D = deck;
    const KEY = 'tt.bx.' + D.id, LKEY = 'tt.bx.layout';
    const ROLE = [
      { k: 'ramp', n: 'Ramp', t: 'otag:ramp' }, { k: 'draw', n: 'Card draw', t: 'otag:card-advantage' }, { k: 'removal', n: 'Removal', t: 'otag:removal' },
      { k: 'wipe', n: 'Wipes', t: 'otag:sweeper' }, { k: 'tutor', n: 'Tutors', t: 'otag:tutor' }, { k: 'counter', n: 'Counters', t: 'otag:counterspell' },
      { k: 'protect', n: 'Protection', t: 'otag:protection' }, { k: 'recur', n: 'Recursion', t: 'otag:recursion' }
    ];
    const BRK = {
      1: { land: [35, 38], ramp: [6, 15], draw: [5, 12], removal: [3, 7], wipe: [1, 3], counter: [0, 2], tutor: [1, 5] },
      2: { land: [35, 37], ramp: [9, 17], draw: [7, 13], removal: [3, 7], wipe: [1, 3], counter: [0, 2], tutor: [2, 6] },
      3: { land: [34, 37], ramp: [10, 18], draw: [7, 13], removal: [3, 7], wipe: [1, 4], counter: [0, 3], tutor: [2, 7] },
      4: { land: [33, 37], ramp: [10, 19], draw: [7, 12], removal: [3, 7], wipe: [1, 3], counter: [0, 5], tutor: [3, 8] }
    };
    let RR = window.__ttRR || null;
    if (!RR) fetch('/data/cedh/roles.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(d => { if (!d) return; window.__ttRR = RR = d; if ($id('nbx')) paintDeck(); }).catch(() => { });
    const TYPES = ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle'];
    const SORTS = [['edhrec', 'Most played'], ['cmc', 'Mana value'], ['name', 'Name'], ['usd', 'Price'], ['released', 'Newest']];
    const RW = [150, 190, 235, 285, 340], DW = [96, 120, 150, 185, 225];
    const sdef = { tab: 'search', text: '', types: [], mv: [], cols: null, roles: [], hide: true, gc: '', rar: [], sort: 'edhrec', set: '', setName: '', view: 'cards', rsize: innerWidth >= 2200 ? 2 : 1, more: false, fold: false, pow: '', tou: '', price: '', kw: '', recent: [], dv: ({ text: 'list', compact: 'compact', grid: 'grid', stacks: 'stacks' })[UI.view] || 'stacks', dg: UI.group || 'type', dsize: 2, stats: true };
    let S = sdef; try { S = Object.assign({}, sdef, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
    let L = { mode: 'search', ws: 460, wdk: 0, wi: 360, insp: innerWidth >= 1600 }; try { L = Object.assign(L, JSON.parse(localStorage.getItem(LKEY) || '{}')); } catch (e) { }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) { } };
    const R = { keep: new Set(), cards: [], total: 0, page: 1, more: false, busy: false, err: '', q: '', seq: 0, focus: -1, recs: null, sugg: [], so: -1, view: [] };
    let undo = [], redo = [], dirty = false, current = null, drag = null;
    const FL = new Set();
    const markC = c => { try { return sMark(c); } catch (x) { return ''; } };
    const markE = c => { try { return c && isMark(c) ? `<span class="gcb">${markOf()}</span>` : ''; } catch (x) { return ''; } };
    const markI = c => { try { return c && isMark(c) ? markOf() : ''; } catch (x) { return ''; } };
    const issue = e => { try { return cardIssue(e); } catch (x) { return null; } };
    const PAIR = /partner|friends forever|choose a background|doctor's companion/i;
    const canSeat = c => canLead(c) && (!cmdrs().length || (cmdrs().length === 1 && PAIR.test(c.oracle || c.oracle_text || '') && PAIR.test(cmdrs()[0].card.oracle || '')));
    const GEM = r => `<svg class="gem" aria-hidden="true"><use href="#nrar-${r[0]}"/></svg>`;
    let SETL = []; Promise.resolve().then(() => loadSets()).then(l => { SETL = (l || []).slice().sort((a, b) => a.name.localeCompare(b.name)); }).catch(() => { });

    const cmdrs = () => D.cards.filter(e => e.section === 'cmdr' && e.card);
    const CI = () => { const c = cmdrs(); return c.length ? [...new Set(c.flatMap(e => e.card.ci || []))] : null; };
    const isCmdr = () => isCmdrF(fmtOf(D)) || cmdrs().length > 0;
    const inSec = (name, ...secs) => D.cards.filter(e => e.card && nm(e.card.name) === nm(name) && secs.includes(e.section)).reduce((a, e) => a + e.qty, 0);
    const inDeck = name => inSec(name, 'main', 'cmdr');
    const count = () => D.cards.filter(e => e.section === 'main' || e.section === 'cmdr').reduce((a, e) => a + e.qty, 0);
    const isLand = c => /land/i.test(front(c.type));
    const mana = mc => { try { return manaHTML(mc || ''); } catch (e) { return esc(mc || ''); } };
    const money = v => v ? '$' + (+v).toFixed(2) : '';
    const rolesOfE = e => { try { return typeof rolesOf === 'function' ? rolesOf(e) : guessRoles(e.card); } catch (x) { return []; } };
    const bracket = () => { try { const b = stats().bracket; if (b) return Math.max(1, Math.min(5, b)); } catch (e) { } return D.bracket || 3; };

    function norm(c) {
      if (c._n) return c._n;
      const f = c.card_faces || [];
      return c._n = {
        raw: c, name: c.name, mc: c.mana_cost != null ? c.mana_cost : f.map(x => x.mana_cost || '').filter(Boolean).join(' // '),
        type: c.type_line || (f[0] && f[0].type_line) || '', oracle: c.oracle_text || f.map(x => (x.name ? x.name + '\n' : '') + (x.oracle_text || '')).join('\n\n'),
        img: img(c, 'normal'), big: img(c, 'large') || img(c, 'normal'), back: !c.image_uris && f[1] && f[1].image_uris ? f[1].image_uris.large || f[1].image_uris.normal : '',
        ci: c.color_identity || [], cmc: c.cmc || 0, usd: +((c.prices || {}).usd || (c.prices || {}).usd_foil || 0), rank: c.edhrec_rank || 0,
        gc: markC(c) ? markOf() : '', pt: c.power != null ? c.power + '/' + c.toughness : (f[0] && f[0].power != null ? f[0].power + '/' + f[0].toughness : ''),
        loy: c.loyalty || (f[0] && f[0].loyalty) || '', gcb: markC(c), syn: c._syn != null ? c._syn : null, inc: c._inc
      };
    }
    const foilName = n => D.cards.some(e => e.foil && e.card && (e.section === 'main' || e.section === 'cmdr') && nm(e.card.name) === nm(n));
    const isFoil = x => !!(x && (x.entry ? x.entry.foil : (x.raw && (x.raw._foil || foilName(x.name)))));
    const fromEntry = e => ({ name: e.card.name, mc: e.card.mc, type: e.card.type, oracle: e.card.oracle, img: e.card.img, big: e.card.big || e.card.img, back: e.card.backBig || e.card.back, ci: e.card.ci || [], cmc: e.card.cmc, usd: e.card.usd, rank: 0, gc: markI(e.card), pt: e.card.pw ? e.card.pw : '', entry: e });

    function build() {
      const p = [], ci = CI();
      const tx = smartQ(S.text); if (tx) p.push(tx);
      if (S.types.length) p.push('(' + S.types.map(t => 't:' + t.toLowerCase()).join(' or ') + ')');
      if (S.mv.length) p.push('(' + S.mv.map(v => v === 7 ? 'mv>=7' : 'mv=' + v).join(' or ') + ')');
      if (S.cols) { const l = S.cols.filter(x => x !== 'C'); p.push(l.length ? 'id<=' + l.join('').toLowerCase() : 'id=c'); if (!S.cols.includes('C') && l.length) p.push('-id=c'); }
      else if (ci) p.push('id<=' + (ci.length ? ci.join('').toLowerCase() : 'c'));
      if (S.roles.length) p.push('(' + S.roles.map(k => ROLE.find(r => r.k === k).t).join(' or ') + ')');
      if (S.gc) p.push(S.gc);
      if (S.rar.length) p.push('(' + S.rar.map(r => 'r:' + r).join(' or ') + ')');
      if (S.pow) p.push('pow' + S.pow);
      if (S.tou) p.push('tou' + S.tou);
      if (S.price) p.push('usd<=' + S.price);
      if (S.kw) p.push('kw:' + S.kw.trim().replace(/\s+/g, '-'));
      if (S.set) p.push('e:' + S.set);
      const q = p.join(' ');
      return { q, full: q ? fullQuery(q) : '' };
    }


    const ic = {
      search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
      mark: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
      card: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 15h8M8 11h5"/></svg>',
      undo: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
      redo: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
      up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
      minus: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg>',
      plus: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
      hand: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="9" height="13" rx="1.5" transform="rotate(-10 7 12)"/><rect x="11" y="5" width="9" height="13" rx="1.5" transform="rotate(8 15 11)"/></svg>'
    };
    const root = document.createElement('div'); root.id = 'nbx'; document.body.appendChild(root);
    root.innerHTML = `
<header class="b-top">
  <button class="b-ib" id="bxX" title="Back to the deck page (B)">${ic.back}</button>
  <b class="b-name" id="bxName"></b>
  <div class="chips b-chips" id="bxChips"></div>
  <span class="b-saved" id="bxSaved">Saved</span>
  <div class="b-sp"></div>
  <div class="b-flip" id="bxFlip" title="Swap which side is big (D)"><button data-mode="search">Search</button><button data-mode="deck">Deck</button></div>
  <button class="b-ib" id="bxInsp" title="Big card panel (I)">${ic.card}</button>
  <button class="b-ib" id="bxHand" title="Deal a sample hand (H)">${ic.hand}<span>Hand</span></button>
  <button class="b-ib" id="bxHelp" title="Keyboard shortcuts (?)">?</button>
  <button class="b-ib" id="bxUndo" title="Undo (Ctrl+Z)">${ic.undo}<span>Undo</span></button>
  <button class="b-ib" id="bxRedo" title="Redo (Ctrl+Shift+Z)">${ic.redo}<span>Redo</span></button>
  <button class="b-ib go" id="bxDone">Done</button>
</header>
<div class="b-main" id="bxMain">
  <section class="b-left">
    <div class="b-shead">
      <div class="b-srow">
        <div class="b-sbox">${ic.search}<input id="bxQ" placeholder="Search cards, rules text or types" title="Plain words search names, rules text and types. Scryfall syntax works too" autocomplete="off" spellcheck="false"><kbd class="b-k">/</kbd><div class="b-sugg" id="bxSugg" role="listbox"></div></div>
        <div class="b-tabs" id="bxTabs"></div>
      </div>
      <div class="b-frow b-fil" id="bxF1"></div>
      <div class="b-frow b-fil" id="bxF2"></div>
      <div class="b-frow b-fil" id="bxF3"></div>
      <div class="b-more b-fil" id="bxMore"></div>
      <div class="b-sum" id="bxSum"></div>
    </div>
    <div class="b-q" id="bxQL"></div>
    <div class="b-res" id="bxRes"></div>
    <div class="b-drop"><span>Drop here to take it out of the deck</span></div>
  </section>
  <div class="b-split si" data-split="i"><i></i></div>
  <aside class="b-insp" id="bxIn"></aside>
  <div class="b-split" data-split="d"><i></i></div>
  <aside class="b-deck" id="bxDeckP">
    <div class="b-tray" id="bxTray" role="button" tabindex="0" aria-label="Open your deck"><i class="b-handle"></i><div class="b-trayc"><b id="bxTrayN"></b><span class="b-spark" id="bxSpark"></span></div><span class="b-trayb" id="bxTrayB">${ic.up}</span></div>
    <div class="b-dbar" id="bxDBar"></div>
    <div class="b-dscroll" id="bxDk"></div>
    <div class="b-drop"><span>Drop to add to your deck</span></div>
  </aside>
</div>
<div class="b-pop" id="bxPop"></div>
<div class="b-scrim" id="bxScrim"></div>
<div class="b-menu" id="bxMenu"></div>
<div class="b-ovl" id="bxOvl"></div>
<div class="b-toast" id="bxT"><span></span></div>`;
    const $$ = id => root.querySelector('#' + id);

    function toastMsg(t, canUndo) {
      const el = $$('bxT'); el.firstElementChild.textContent = t;
      el.querySelectorAll('button').forEach(b => b.remove());
      if (canUndo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { doUndo(); el.classList.remove('on'); }; el.appendChild(b); }
      el.classList.add('on'); clearTimeout(toastMsg.t); toastMsg.t = setTimeout(() => el.classList.remove('on'), canUndo ? 5000 : 2200);
    }
    function snap() { undo.push(JSON.stringify(D.cards)); if (undo.length > 80) undo.shift(); redo = []; }
    function commit() {
      dirty = true; try { saveSoon(); } catch (e) { }
      const s = $$('bxSaved'); s.classList.add('on'); clearTimeout(commit.t); commit.t = setTimeout(() => s.classList.remove('on'), 1400);
      paintDeck(); paintTop(); paintTabs(); repaintMarks(); $$('bxUndo').disabled = !undo.length; $$('bxRedo').disabled = !redo.length;
    }
    function doUndo() { const s = undo.pop(); if (!s) { toastMsg('Nothing to undo'); return; } redo.push(JSON.stringify(D.cards)); D.cards = JSON.parse(s); R.recs = null; paintFilters(); commit(); }
    function doRedo() { const s = redo.pop(); if (!s) { toastMsg('Nothing to redo'); return; } undo.push(JSON.stringify(D.cards)); D.cards = JSON.parse(s); R.recs = null; paintFilters(); commit(); }

    function add(c, sec) {
      sec = sec || 'main';
      const n = norm(c), many = /basic/i.test(n.type) || /any number of cards named/i.test(n.oracle);
      const have = D.cards.find(e => e.card && nm(e.card.name) === nm(n.name) && (e.section === sec || (sec === 'main' && e.section === 'cmdr')));
      if (have && !many) { toastMsg(n.name + (sec === 'maybe' ? ' is already in Considering' : sec === 'side' ? ' is already in the Sideboard' : ' is already in the deck')); return; }
      snap();
      if (have) { have.qty++; have._new = Date.now(); toastMsg('Another ' + n.name, true); }
      else {
        let to = sec, lead = false;
        if (sec === 'main' && !cmdrs().length && isCmdr() && canLead(c)) { to = 'cmdr'; lead = true; }
        const sc = slim(c);
        D.cards.push({ qty: 1, asked: n.name, section: to, card: sc, _new: Date.now() }); R.keep.add(nm(n.name));
        if (lead) { S.cols = null; R.recs = null; toastMsg(n.name + ' is now your commander. Searches stay in its colors', true); paintFilters(); if (R.q) run(); }
        else toastMsg(sec === 'maybe' ? 'Added ' + n.name + ' to Considering' : sec === 'side' ? 'Added ' + n.name + ' to the Sideboard' : 'Added ' + n.name, true);
      }
      commit(); if (current && !current.entry) inspect(current);
    }
    function moveTo(e, sec) {
      if (!e || e.section === sec) return; snap();
      const have = D.cards.find(x => x !== e && x.card && nm(x.card.name) === nm(e.card.name) && x.section === sec);
      if (have) { have.qty += e.qty; D.cards.splice(D.cards.indexOf(e), 1); } else { e.section = sec; e._new = Date.now(); }
      if (sec === 'cmdr') { S.cols = null; R.recs = null; paintFilters(); }
      toastMsg({ main: 'Moved ' + e.card.name + ' into the deck', maybe: 'Moved ' + e.card.name + ' to Considering', side: 'Moved ' + e.card.name + ' to the Sideboard', cmdr: e.card.name + ' is now your commander' }[sec], true);
      commit();
    }
    function removeOne(e) { if (!e) return; snap(); if (e.section === 'cmdr') { R.recs = null; } if (e.qty > 1) e.qty--; else D.cards.splice(D.cards.indexOf(e), 1); toastMsg('Removed ' + e.card.name, true); if (current && current.entry === e) inspect(null); if (e.section === 'cmdr') paintFilters(); commit(); }

    function paintTop() {
      $$('bxName').textContent = D.name || 'Untitled deck';
      const c = cmdrs()[0], fm = fmtOf(D);
      const n = count(), cmd = isCmdr(), off = cmd ? n !== 100 : n < 60;
      let S2 = null; try { S2 = stats(); } catch (x) { }
      const FMT = fmtOf(D);
      let ILL = [], SOON = []; try { ILL = illegalCards(D); SOON = unreleasedCards(D); } catch (x) { }
      const side = D.cards.filter(e => e.section === 'side').reduce((a, e) => a + e.qty, 0);
      let h = `<label class="chip${ILL.length ? ' bad' : ''}" title="${ILL.length ? esc(ILL.length + ' not legal: ' + [...new Set(ILL.map(e => e.card.name))].join(', ')) : 'Which rules this deck is checked and played by'}">Format <select class="sel" id="bxFmt" style="padding:1px 4px;border:0;background:none">${FMT ? '' : '<option value="" selected>Pick one</option>'}${Object.entries(DFMT).map(([k, o]) => `<option value="${k}"${k === FMT ? ' selected' : ''}>${o.n}</option>`).join('')}</select>${ILL.length ? `<b class="fbad">${ILL.length} not legal</b>` : ''}${SOON.length ? `<b class="fsoon">${SOON.length} not out yet</b>` : ''}</label>`;
      h += cmd ? `<span class="chip b-cnt${off ? ' warn' : ''}"><b class="mono">${n}</b> cards</span>` : `<span class="chip b-cnt${off || side > 15 ? ' warn' : ''}"><b class="mono">${n}</b> main · <b class="mono">${side}</b> side</span>`;
      if (S2) h += `<span class="chip b-avg"><b class="mono">${S2.avg.toFixed(2)}</b> avg mana value</span>`;
      if (S2 && cmd) {
        try {
          if (isAG(D)) { if (S2.pw && S2.pw.p != null) h += `<span class="chip">${BRKICO}Power ${S2.pw.p.toFixed(1)}</span>`; }
          else h += `<span class="ft"><label class="chip">${BRKICO}Bracket <select class="sel" id="bxBrk" style="padding:1px 4px;border:0;background:none">${[1, 2, 3, 4, 5].map(b => `<option value="${b}"${b === S2.bracket ? ' selected' : ''}${b < S2.min ? ` disabled title="Locked: this deck needs bracket ${S2.min} or higher"` : ''}>${b} · ${brkN(b)}${b === S2.auto ? ' (auto)' : ''}</option>`).join('')}</select></label>${bracketTip(S2, 1)}</span>`;
        } catch (x) { }
      }
      $$('bxChips').innerHTML = h;
      try { upgradeSelects($$('bxChips')); } catch (x) { }
      $$('bxUndo').disabled = !undo.length; $$('bxRedo').disabled = !redo.length;
    }
    function paintTabs() {
      const c = cmdrs()[0], mb = D.cards.filter(e => e.section === 'maybe').reduce((a, e) => a + e.qty, 0);
      const tabs = [['search', 'Search'], ['recs', 'Suggestions'], ['maybe', 'Considering' + (mb ? `<i>${mb}</i>` : '')], ['recent', 'Recent']];
      $$('bxTabs').innerHTML = tabs.map(([k, n]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('');
      root.classList.toggle('not-search', S.tab !== 'search');
    }
    const moreCount = () => [S.pow, S.tou, S.kw, S.price, S.gc, S.set].filter(Boolean).length + (S.rar.length ? 1 : 0);
    const anyFilter = () => !!(S.text.trim() || S.types.length || S.mv.length || S.roles.length || moreCount() || S.cols);
    function paintFilters() {
      const ci = CI(), cols = S.cols || (ci ? ci.concat(['C']) : 'WUBRGC'.split(''));
      root.classList.toggle('fold', mob() ? S.foldM !== false : !!S.fold);
      $$('bxF1').innerHTML = `<span class="b-flab">Type</span>${TYPES.map(t => `<button class="b-ch ${S.types.includes(t) ? 'on' : ''}" data-type="${t}"><i class="ms ms-${t.toLowerCase()}"></i>${t}</button>`).join('')}<span class="b-sp"></span><button class="b-ch" data-fold title="Hide the filters">Hide filters</button>`;
      $$('bxF2').innerHTML = `<span class="b-flab">Mana value</span>${[0, 1, 2, 3, 4, 5, 6, 7].map(v => `<button class="b-ch b-mv ${S.mv.includes(v) ? 'on' : ''}" data-mv="${v}">${v === 7 ? '7+' : v}</button>`).join('')}<span class="b-grp2"><span class="b-div"></span><span class="b-flab">${ci ? 'Colors in your identity' : 'Colors'}</span><span class="cks">${'WUBRGC'.split('').map(k => { const nm = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' }[k]; return `<label class="ctog" title="${nm}"${ci && !ci.includes(k) && k !== 'C' ? ' hidden' : ''}><input type="checkbox" data-col="${k}" aria-label="${nm}"${cols.includes(k) ? ' checked' : ''}><i class="ms ms-${k.toLowerCase()} ms-cost"></i></label>`; }).join('')}</span></span>`;
      $$('bxF3').innerHTML = `<span class="b-flab">Role</span>${ROLE.map(r => `<button class="b-ch ${S.roles.includes(r.k) ? 'on' : ''}" data-role="${r.k}">${r.n}</button>`).join('')}<span class="b-grp2"><span class="b-div"></span><button class="b-ch ${S.more ? 'on' : ''}" data-more>More filters${moreCount() ? ' · ' + moreCount() : ''}</button></span>`;
      const m = $$('bxMore'); m.hidden = !S.more;
      m.innerHTML = `<label>Power<input class="tagin" id="bxPow" placeholder="e.g. >=4" value="${esc(S.pow)}"></label><label>Toughness<input class="tagin" id="bxTou" placeholder="e.g. <=2" value="${esc(S.tou)}"></label><label>Keyword<input class="tagin" id="bxKw" placeholder="flying, ward" value="${esc(S.kw)}"></label><label>Max price (USD)<input class="tagin" id="bxPr" inputmode="decimal" placeholder="5" value="${esc(S.price)}"></label>
      <div class="b-fld b-wide"><span>Rarity</span><span class="chipset">${[['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare'], ['mythic', 'Mythic']].map(([r, n]) => `<label class="rchip" title="${n}"><input type="checkbox" data-rar="${r}"${S.rar.includes(r) ? ' checked' : ''}>${GEM(r)}<span>${n}</span></label>`).join('')}</span></div>
      <div class="b-fld b-wide"><span>Set</span><div class="b-set combo"><button type="button" class="sel cbtn" id="bxSetB" aria-haspopup="listbox">${S.set ? `<img class="sico" alt="" src="https://svgs.scryfall.io/sets/${esc(S.set)}.svg"><span>${esc(S.setName || S.set.toUpperCase())}</span>` : '<span>Any set</span>'}</button>${S.set ? '<button type="button" class="b-ch" data-setx title="Any set">Clear</button>' : ''}<div class="cpanel" id="bxSetP" hidden><input class="tagin" id="bxSetQ" placeholder="Search set / expansion" autocomplete="off" spellcheck="false"><div class="clist" id="bxSetL" role="listbox"></div></div></div></div>
      <label>${isNx(D) ? 'Eclipses' : 'Game Changers'}<span class="seg gseg">${[['', 'Either'], ['is:gamechanger', 'Only'], ['-is:gamechanger', 'None']].map(([v, n]) => `<button type="button" data-gc="${v}" class="${S.gc === v ? 'on' : ''}">${n}</button>`).join('')}</span></label>`;
      const act = [S.set && (S.setName || S.set.toUpperCase()), S.types.join(', '), S.mv.length && 'MV ' + S.mv.map(v => v === 7 ? '7+' : v).join(', '), S.roles.map(k => ROLE.find(r => r.k === k).n).join(', '), S.cols && 'Colors ' + S.cols.join(''), moreCount() && moreCount() + ' more'].filter(Boolean);
      $$('bxSum').innerHTML = `<button class="b-ch" data-fold>Show filters</button><span>${act.length ? esc(act.join(' · ')) : 'No filters on'}</span>`;
      root.style.setProperty('--rw', RW[S.rsize] + 'px'); root.style.setProperty('--dw', DW[S.dsize] + 'px');
      paintTabs();
    }

    function paintSetList() {
      const L = $$('bxSetL'); if (!L) return;
      const v = ($$('bxSetQ').value || '').toLowerCase().trim();
      const hit = SETL.filter(x => !v || x.name.toLowerCase().includes(v) || x.code === v).slice(0, 150);
      L.innerHTML = (v ? '' : '<button type="button" data-set="">Any set</button>') + hit.map(x => `<button type="button" data-set="${esc(x.code)}" data-sn="${esc(x.name)}">${x.icon ? `<img class="sico" alt="" loading="lazy" src="${esc(x.icon)}">` : '<i class="sico"></i>'}<span>${esc(x.name)}</span><small>${esc(x.code.toUpperCase())}</small></button>`).join('') + (hit.length ? '' : `<p>${SETL.length ? 'No set matches.' : 'Loading sets'}</p>`);
    }
    function openSets(on) {
      const P = $$('bxSetP'); if (!P) return; P.hidden = !on;
      if (on) { if (!SETL.length) Promise.resolve(loadSets()).then(l => { SETL = (l || []).slice().sort((a, b) => a.name.localeCompare(b.name)); paintSetList(); }).catch(() => { }); $$('bxSetQ').value = ''; paintSetList(); $$('bxSetQ').focus(); }
    }
    function tools() {
      return `<span class="b-vt">${S.tab === 'search' ? `<select class="sel" id="bxSort" aria-label="Sort">${SORTS.map(([k, n]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}
      <span class="seg"><button type="button" data-view="cards" class="${S.view === 'cards' ? 'on' : ''}">Cards</button><button type="button" data-view="text" class="${S.view === 'text' ? 'on' : ''}">Text</button></span>
      <input type="range" min="0" max="4" step="1" id="bxRSize" value="${S.rsize}" title="Card size" aria-label="Result card size" ${S.view === 'text' ? 'hidden' : ''}></span>`;
    }
    function qline() {
      const b = build(), el = $$('bxQL');
      if (S.tab !== 'search') { el.innerHTML = (S.tab === 'recs' ? '<span>From EDHREC: what other players run with this commander, best synergy first.</span>' : S.tab === 'maybe' ? '<span>Cards you are weighing. Drag one onto your deck, or press Enter on it.</span>' : '<span>Your last searches for this deck, filters and all.</span>') + (S.tab === 'recent' ? '' : tools()); try { upgradeSelects(el); } catch (x) { } return; }
      const n = R.busy && !R.cards.length ? 'Searching' : R.err ? 'No results' : (R.total ? R.total.toLocaleString() + ' cards' : '');
      el.innerHTML = `<b>${n}</b>${b.q ? `<code title="${esc(b.full)}">${esc(b.q)}</code>` : ''}${anyFilter() ? '<button class="b-x" data-clear>Clear all</button>' : ''}${tools()}`;
      try { upgradeSelects(el); } catch (x) { }
    }

    function inspect(x) {
      current = x; const el = $$('bxIn');
      if (!x) { el.innerHTML = `<div class="ph"><div><b style="color:var(--ink);font-size:15px">Point at any card</b><br>It shows here, big enough to read.<br><br>Drag cards into your deck, or out of it.<br>Right-click for more.<br>Press <b>?</b> for shortcuts.</div></div>`; return; }
      const have = inDeck(x.name), mb = inSec(x.name, 'maybe'), e = x.entry;
      const btns = e ? `${e.section === 'maybe' || e.section === 'side' ? `<button class="go" data-imove="main">Move into the deck</button>` : `<button class="go" data-irm>Remove one</button>`}${e.section !== 'maybe' ? '<button data-imove="maybe">' + ic.mark + ' Consider</button>' : '<button data-irm>Drop it</button>'}<button data-isim>Find similar</button>${canSeat({ type: e.card.type, oracle: e.card.oracle }) && e.section !== 'cmdr' && isCmdr() ? `<button class="w" data-imove="cmdr">${cmdrs().length ? 'Add as partner' : 'Make commander'}</button>` : ''}`
        : `<button class="go" data-iadd="main">${have ? 'Add another' : 'Add to deck'} <kbd class="b-k">Enter</kbd></button><button data-iadd="maybe">${ic.mark} Consider</button><button data-isim>Find similar</button>`;
      el.innerHTML = `<div class="big${isFoil(x) ? ' foil' : ''}"><img id="bxBig" alt="${esc(x.name)}" src="${esc(x.img || x.big)}">${x.back ? '<button class="flip" id="bxFlipC">Flip</button>' : ''}</div>
        <h2><span>${esc(x.name)}</span><span>${mana(x.mc)}</span></h2>
        <div class="ty">${esc(x.type)}${x.pt ? ' · ' + esc(x.pt) : ''}${x.loy ? ' · Loyalty ' + esc(x.loy) : ''}</div>
        <div class="ox">${esc(x.oracle || '')}</div>
        <div class="meta">${x.rank ? `<span>Played rank <b>#${x.rank.toLocaleString()}</b></span>` : ''}${x.usd ? `<span><b>${money(x.usd)}</b></span>` : ''}${x.gc ? `<span class="b-gct">${x.gc}${isNx(D) ? 'Eclipse' : 'Game Changer'}</span>` : ''}${x.syn != null ? `<span>Synergy <b>${x.syn > 0 ? '+' : ''}${x.syn}%</b></span><span>In <b>${x.inc}%</b> of decks</span>` : ''}${have ? `<span>In deck <b>×${have}</b></span>` : ''}${mb ? '<span><b>Considering</b></span>' : ''}</div>
        <div class="ib">${btns}${R.mode !== 'wide' ? '<button class="w" data-imore>More options</button>' : ''}</div><button class="b-sx" data-sx aria-label="Close">×</button>`;
      const bi = $$('bxBig'), want = x.big && x.big !== x.img ? x.big : '';
      if (want) { const pre = new Image(); pre.onload = () => { if (current === x && bi.isConnected && !bi.dataset.back) bi.src = want; }; pre.src = want; }
      const f = $$('bxFlipC'); if (f) f.onclick = () => { if (bi.dataset.back) { delete bi.dataset.back; bi.src = want || x.img; } else { bi.dataset.back = '1'; bi.src = x.back; } };
    }

    function cardHTML(c, i) {
      const n = norm(c), k = inDeck(n.name);
      if (S.view === 'text') return `<div class="b-rw ${k ? 'has' : ''} ${R.focus === i ? 'f' : ''}" tabindex="-1" data-i="${i}"><img loading="lazy" alt="" src="${esc(n.img)}" draggable="false"><div><div class="nm"><b>${esc(n.name)}</b>${mana(n.mc)}${n.gc ? `<span class="b-im">${n.gc}</span>` : ''}</div><div class="ty">${esc(n.type)}${n.pt ? ' · ' + esc(n.pt) : ''}</div><div class="tx">${esc(n.oracle)}</div></div><div class="sd"><button data-add="${i}">${k ? 'In deck ×' + k : 'Add'}</button></div></div>`;
      return `<div class="b-cd ${k ? 'has' : ''} ${R.focus === i ? 'f' : ''}${c._foil || foilName(c.name) ? ' foil' : ''}" tabindex="-1" data-i="${i}"><img loading="lazy" alt="${esc(n.name)}" src="${esc(n.img)}" draggable="false">${c._syn != null ? `<span class="b-syn">${c._syn > 0 ? '+' : ''}${c._syn}%</span>` : ''}${n.gcb}${k ? `<span class="stp"><button type="button" data-bxdec="${i}" aria-label="Remove one ${esc(n.name)}">${ic.minus}</button><output>${k}</output><button type="button" data-bxinc="${i}" aria-label="Add one ${esc(n.name)}">${ic.plus}</button></span>` : ''}</div>`;
    }
    function list() { return S.tab === 'search' ? R.view || [] : S.tab === 'recs' ? (R.recFlat || []) : S.tab === 'maybe' ? (R.mbList || []) : []; }

    function paintResults() {
      qline();
      const el = $$('bxRes');
      if (S.tab === 'recent') {
        el.innerHTML = S.recent.length ? `<div class="b-rows">${S.recent.map((r, i) => `<button class="b-rw" style="grid-template-columns:1fr auto" data-recent="${i}"><div><b>${esc(r.label)}</b><div class="ty">${esc(r.q)}</div></div><span class="ty">Run again ›</span></button>`).join('')}</div>` : `<div class="b-empty"><h3>No searches yet</h3>Searches you run for this deck show up here, filters and all.</div>`;
        return;
      }
      if (S.tab === 'maybe') {
        const es = D.cards.filter(e => e.section === 'maybe' && e.card);
        R.mbList = es.map(e => ({ name: e.card.name, _entry: e, _n: fromEntry(e) }));
        el.innerHTML = es.length ? `<div class="${S.view === 'text' ? 'b-rows' : 'b-grid'}">${R.mbList.map(cardHTML).join('')}</div>` : `<div class="b-empty"><h3>Nothing in Considering</h3>Use the bookmark on a card, press Shift+Enter, or drag a card here from your deck to park it while you decide.</div>`;
        return;
      }
      if (S.tab === 'recs') {
        if (!R.recs) { el.innerHTML = '<div class="b-empty">Loading suggestions</div>'; loadRecs(); return; }
        if (R.recs.loading) { el.innerHTML = '<div class="b-empty">Loading suggestions</div>'; return; }
        if (R.recs.err) { el.innerHTML = `<div class="b-empty"><h3>No suggestions</h3>${esc(R.recs.err)}</div>`; return; }
        let i = 0; R.recFlat = [];
        el.innerHTML = R.recs.lists.map(l => { const cs = l.cards; if (!cs.length) return ''; return `<div class="b-rh">${esc(l.h)} <small>${cs.length}</small></div><div class="${S.view === 'text' ? 'b-rows' : 'b-grid'}">${cs.map(c => { R.recFlat.push(c); return cardHTML(c, i++); }).join('')}</div>`; }).join('') || '<div class="b-empty"><h3>You have them all</h3>Every suggestion is already in the deck.</div>';
        return;
      }
      if (!R.q && !R.busy) {
        const c = cmdrs()[0];
        el.innerHTML = `<div class="b-empty"><h3>${c ? 'What does ' + esc(nm(c.card.name).split(',')[0]) + ' need?' : 'Start with your commander'}</h3>${c ? 'Type a few words, pick a role, or click a short bar in your deck stats. Every search stays in your commander\'s colors and the format\'s rules.' : 'Search for a legendary creature and add it. It takes the commander seat, and every search after that stays in its colors.'}
          ${c ? `<div class="b-frow">${ROLE.slice(0, 4).map(r => `<button class="b-ch" data-role="${r.k}">${r.n}</button>`).join('')}<button class="b-ch" data-tab="recs">See suggestions</button></div>` : ''}</div>`;
        return;
      }
      if (R.err && !R.cards.length) { el.innerHTML = R.errHTML || `<div class="b-empty"><h3>Nothing found</h3>${esc(R.err)}</div>`; return; }
      R.view = R.cards;
      el.innerHTML = `<div class="${S.view === 'text' ? 'b-rows' : 'b-grid'}">${R.view.map(cardHTML).join('')}</div><div class="b-sent" id="bxSent">${R.more ? 'Loading more' : R.view.length ? 'That\'s everything' : ''}</div>`;
      qline();
      const s = $$('bxSent'); if (s && R.more) obs.observe(s);
    }
    const obs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && R.more && !R.busy) run(true); }, { root: null, rootMargin: '700px' });
    function repaintMarks() { if (S.tab === 'recent') return; const box = $$('bxRes'), st = box.scrollTop, had = document.activeElement && document.activeElement.closest && document.activeElement.closest('#bxRes'); paintResults(); box.scrollTop = st; if (had && R.focus >= 0) { const n = root.querySelector(`#bxRes [data-i="${R.focus}"]`); if (n) n.focus({ preventScroll: true }); } }

    async function run(more) {
      if (S.tab !== 'search') { S.tab = 'search'; paintTabs(); }
      const b = build();
      if (!b.q) { R.q = ''; R.cards = []; R.total = 0; R.err = ''; paintResults(); save(); return; }
      const seq = more ? R.seq : ++R.seq;
      if (!more) { R.keep = new Set(); R.q = b.full; R.page = 1; R.cards = []; R.focus = -1; R.err = ''; R.errHTML = ''; $$('bxRes').scrollTop = 0; } else R.page++;
      R.busy = true; if (!more) paintResults();
      try {
        const r = await sf(`/cards/search?unique=cards&order=${S.sort}&page=${R.page}&q=` + encodeURIComponent(b.full));
        if (seq !== R.seq) return;
        if (r.object === 'error') { R.more = false; R.err = r.details || 'No cards match.'; if (!more) await explain(); }
        else { let d = r.data || []; if (window.TTPrints && !S.set) { try { await TTPrints.swap(d, sfIds); } catch (e) { } } R.cards = R.cards.concat(d); R.total = r.total_cards || R.cards.length; R.more = !!r.has_more; }
      } catch (e) { if (seq !== R.seq) return; R.err = /400/.test(e.message) ? 'Scryfall could not read that search.' : e.message; R.more = false; if (!more) await explain(); }
      R.busy = false;
      if (!more) remember(b);
      const box = $$('bxRes'), st = box.scrollTop; paintResults(); if (more) box.scrollTop = st;
      save();
    }
    function remember(b) {
      const label = [S.text.trim() && '“' + S.text.trim() + '”', S.types.join(', '), S.roles.map(k => ROLE.find(r => r.k === k).n).join(', '), S.mv.length && 'MV ' + S.mv.map(v => v === 7 ? '7+' : v).join(', ')].filter(Boolean).join(' · ') || 'Search';
      const f = { text: S.text, types: S.types, mv: S.mv, cols: S.cols, roles: S.roles, gc: S.gc, rar: S.rar, pow: S.pow, tou: S.tou, price: S.price, kw: S.kw, set: S.set, setName: S.setName };
      S.recent = [{ label, q: b.q, f }, ...S.recent.filter(x => x.q !== b.q)].slice(0, 14);
    }
    async function explain() {
      const chips = [];
      if (S.types.length) chips.push(['types', 'Any type']); if (S.mv.length) chips.push(['mv', 'Any mana value']); if (S.roles.length) chips.push(['roles', 'Any role']); if (moreCount()) chips.push(['more', 'Clear more filters']); if (S.cols) chips.push(['cols', 'All my colors']);
      const why = await whyNone(S.text.trim());
      R.errHTML = `<div class="b-empty"><h3>Nothing found</h3>${esc(why || 'Nothing matches all of these filters together.')}${chips.length ? `<div class="b-frow">${chips.map(([k, n]) => `<button class="b-ch" data-loosen="${k}">${n}</button>`).join('')}</div>` : ''}</div>`;
    }
    async function loadRecs() {
      if (R.recs && !R.recs.err) return;
      if (!cmdrs().length) { R.recs = { err: 'Add a commander first, then suggestions show up here.' }; if (S.tab === 'recs') paintResults(); return; }
      R.recs = { loading: true };
      try {
        const P = await pageRecs(null);
        const lists = P.lists.slice(0, 9).map(l => ({ h: l.h, cards: l.cards.slice(0, 40) }));
        const names = [...new Set(lists.flatMap(l => l.cards.map(c => c.name)))];
        const got = new Map();
        for (let i = 0; i < names.length; i += 75) {
          const r = await sf('/cards/collection', { method: 'POST', body: JSON.stringify({ identifiers: names.slice(i, i + 75).map(n => ({ name: n })) }) });
          (r && r.data || []).forEach(c => got.set(nm(c.name), c));
        }
        R.recs = { lists: lists.map(l => ({ h: l.h, cards: l.cards.map(v => { const c = got.get(nm(v.name)); if (!c) return null; c._syn = v.synergy != null ? Math.round(v.synergy * 100) : null; c._inc = v.num_decks && v.potential_decks ? Math.round(100 * v.num_decks / v.potential_decks) : null; return c; }).filter(Boolean) })).filter(l => l.cards.length) };
      } catch (e) { R.recs = { err: 'EDHREC did not answer from this browser.' }; }
      if (S.tab === 'recs') paintResults();
    }

    function groupsOf(es) {
      const g0 = UI.group; UI.group = S.dg;
      try {
        const G = new Map();
        es.forEach(e => { let ks; try { ks = groupKeys({ e }); } catch (x) { ks = ['Other']; } ks.forEach(k => { if (!G.has(k)) G.set(k, []); G.get(k).push(e); }); });
        let order = null; try { order = groupOrder(); } catch (x) { }
        if (!order) order = [...G.keys()].sort((a, b) => G.get(b).length - G.get(a).length);
        return [...order.filter(k => G.has(k)), ...[...G.keys()].filter(k => !order.includes(k))].map(k => [k, G.get(k)]);
      } finally { UI.group = g0; }
    }
    function cardsHTML(es, small) {
      const now = Date.now(), idx = e => D.cards.indexOf(e), nw = e => e._new && now - e._new < 1500 ? 'new' : '';
      const q = e => `<span class="b-qb">${e.foil ? FOILIC : ''}x${e.qty}</span>`;
      const cls = e => { const is = issue(e); return `${e.foil ? ' foil' : ''}${is ? ' iss-' + is.k : ''}`; };
      const ttl = e => { const is = issue(e); return is ? ` title="${esc(is.m)}"` : ''; };
      const src = e => esc(FL.has(idx(e)) && e.card.back ? e.card.back : e.card.img);
      const flip = e => e.card.back ? `<span class="b-fl" data-bflip="${idx(e)}" role="button" title="Flip card" aria-label="Flip ${esc(e.card.name)}">${FLIPSVG}</span>` : '';
      const fd = e => e.foil ? ` style="--fd:${foilD()}"` : '';
      const sorted = groupsOf(es).map(([h, a]) => [h, a.sort((x, y) => (x.card.cmc - y.card.cmc) || x.card.name.localeCompare(y.card.name))]);
      const tot = a => a.reduce((s, e) => s + e.qty, 0);
      const hic = h => { try { return S.dg === 'type' && TYPEICON[h] ? `<i class="ms ${TYPEICON[h]}" aria-hidden="true"></i>` : ''; } catch (x) { return ''; } };
      const dv = mob() ? (S.dvM || 'list') : S.dv;
      const v = small ? (dv === 'list' ? 'list' : 'compact') : dv;
      if (v === 'list') return sorted.map(([h, a]) => `<div class="b-gh">${hic(h)}${h} · ${tot(a)}</div>${a.map(e => `<div class="b-ln ${nw(e)}${cls(e)}" data-e="${idx(e)}"${ttl(e)}${e.card.art ? ` style="--art:url('${esc(e.card.art)}')"` : ''}><span class="q">${e.foil ? FOILIC : ''}${e.qty}</span><span class="n">${esc(e.card.name)}${markI(e.card)}</span><span class="m">${mana(e.card.mc)}</span><button class="rm" data-rm="${idx(e)}" title="Remove one" aria-label="Remove one ${esc(e.card.name)}">−</button></div>`).join('')}`).join('');
      if (v === 'stacks') return `<div class="b-stks">${sorted.map(([h, a]) => { const piles = []; for (let i = 0; i < a.length; i += 9) piles.push(a.slice(i, i + 9)); return `<div class="b-grp"><div class="b-gh">${hic(h)}${h} · ${tot(a)}</div><div class="b-piles">${piles.map(p => `<div class="b-pile">${p.map((e, k) => `<div class="b-pc ${k === p.length - 1 ? 'last' : ''} ${nw(e)}${cls(e)}" data-e="${idx(e)}"${ttl(e)}${fd(e)}><img loading="lazy" alt="${esc(e.card.name)}" src="${src(e)}" draggable="false">${q(e)}${markE(e.card)}${flip(e)}<button class="rm" data-rm="${idx(e)}" title="Remove one" aria-label="Remove one ${esc(e.card.name)}">−</button></div>`).join('')}</div>`).join('')}</div></div>`; }).join('')}</div>`;
      return sorted.map(([h, a]) => `<div class="b-gh">${hic(h)}${h} · ${tot(a)}</div><div class="b-dgrid ${v === 'compact' ? 'cmp' : ''}">${a.map(e => `<div class="b-dc ${nw(e)}${cls(e)}" data-e="${idx(e)}"${ttl(e)}${fd(e)}><img loading="lazy" alt="${esc(e.card.name)}" src="${src(e)}" draggable="false">${q(e)}${markE(e.card)}${flip(e)}<button class="rm" data-rm="${idx(e)}" title="Remove one" aria-label="Remove one ${esc(e.card.name)}">−</button></div>`).join('')}</div>`).join('');
    }
    function paintDeck() {
      const el = $$('bxDk'), cm = cmdrs(), main = D.cards.filter(e => e.section === 'main' && e.card), all = D.cards.filter(e => (e.section === 'main' || e.section === 'cmdr') && e.card);
      const cur = [0, 0, 0, 0, 0, 0, 0, 0]; main.filter(e => !isLand(e.card)).forEach(e => cur[Math.min(7, Math.floor(e.card.cmc || 0))] += e.qty);
      const mx = Math.max(4, ...cur), br = bracket();
      let ce = false; try { ce = br === 5 && !!stats().cedh; } catch (x) { }
      const cKey = cm.map(e => e.card.name.toLowerCase()).sort().join(' / '), rc = ce && RR ? RR.cmdrs[cKey] || null : null, rr = ce && RR ? (rc ? rc.r : RR.all) : null;
      const cb = ce ? null : BRK[Math.min(br, 4)];
      const goal = rr ? Object.fromEntries(Object.entries(rr).map(([k, v]) => [k, [v[0], v[2]]])) : cb || {};
      const shapeT = rr ? (rc ? `Deck shape · ${esc(rc.name.split(' / ').map(s => s.split(',')[0]).join(' / '))} in ${rc.n} tournament lists` : `Deck shape · ${RR.n.toLocaleString()} cEDH tournament lists`) : cb ? `Deck shape · real Bracket ${br} decks` : 'Deck shape';
      const shapeN = rr ? `Ranges are the middle half of real ${rc ? 'lists for this commander' : 'cEDH lists'} from TopDeck.gg, counted with the same role rules as your deck.` : cb ? `Ranges are the middle half of about 1,300 real ${br >= 4 ? 'high-power' : 'Bracket ' + br} decks on Archidekt (ScrollVault study, Sept 2026). Their role counting differs a little from ours, so read the edges loosely.` : 'Loading tournament data.';
      const roleN = k => all.reduce((a, e) => a + (rolesOfE(e).includes(k) ? e.qty : 0), 0);
      const lands = main.filter(e => isLand(e.card)).reduce((a, e) => a + e.qty, 0);
      const bar = (label, v, rg, attr) => { const top = Math.max(rg ? rg[1] * 1.25 : 10, v, 1), cls = rg ? (v < rg[0] ? 'lo' : v > rg[1] ? 'hi' : '') : ''; return `<button class="b-role" ${attr}><span>${label}</span><span class="bar">${rg ? `<u style="left:${rg[0] / top * 100}%;width:${(rg[1] - rg[0]) / top * 100}%"></u>` : ''}<i class="${cls}" style="width:${Math.min(100, v / top * 100)}%"></i></span><em><b>${v}</b>${rg ? ` · ${rg[0]}–${rg[1]}` : ''}</em></button>`; };
      const mb = D.cards.filter(e => e.section === 'maybe' && e.card), sb = D.cards.filter(e => e.section === 'side' && e.card);
      { const n = count(), goalN = isCmdr() ? 100 : 60, smx = Math.max(1, ...cur); $$('bxTrayN').innerHTML = `<span class="mono">${n}</span> / ${goalN} cards`; $$('bxTrayN').classList.toggle('off', isCmdr() ? n !== 100 : n < 60); $$('bxSpark').innerHTML = cur.map(v => `<i style="height:${Math.max(2, Math.round(v / smx * 22))}px"></i>`).join(''); }
      $$('bxDBar').innerHTML = `<b>Your deck</b><select class="sel" id="bxDv" aria-label="View">${[['list', 'Text'], ['compact', 'Image grid compact'], ['grid', 'Image grid'], ['stacks', 'Image stacks']].map(([k, n]) => `<option value="${k}" ${(mob() ? (S.dvM || 'list') : S.dv) === k ? 'selected' : ''}>${n}</option>`).join('')}</select><select class="sel" id="bxDg" aria-label="Group by">${[['type', 'Type'], ['mv', 'Mana value'], ['color', 'Color'], ['rarity', 'Rarity'], ['tag', 'Tag'], ['none', 'No grouping']].map(([k, n]) => `<option value="${k}"${S.dg === k ? ' selected' : ''}>${n}</option>`).join('')}</select><input type="range" min="0" max="4" step="1" id="bxDSize" value="${S.dsize}" title="Card size" aria-label="Deck card size" ${S.dv === 'list' ? 'hidden' : ''}>`;
      try { upgradeSelects($$('bxDBar')); } catch (x) { }
      el.innerHTML = `<div class="b-cms">${cm.length ? cm.map(e => `<div class="b-cm" style="background-image:url('${esc(e.card.art || e.card.img)}')" data-e="${D.cards.indexOf(e)}"><div><small>Commander</small><b>${esc(e.card.name)}</b>${mana(e.card.mc)}</div></div>`).join('') : '<div class="b-cm none">No commander yet. Add a legendary creature and it takes the seat.</div>'}</div>
        <details class="b-stat" ${S.stats ? 'open' : ''} id="bxStat"><summary><span>${shapeT}</span><span>${S.stats ? 'Hide' : 'Show'}</span></summary><div class="b-statg">
          <div><div class="b-gh" style="margin:0 0 6px">Mana curve <span style="margin-left:auto;font-weight:500">click a bar to search it</span></div><div class="b-curve">${cur.map((v, i) => `<button data-cmv="${i}" class="${S.mv.length === 1 && S.mv[0] === i ? 'on' : ''}" title="${v} at ${i === 7 ? '7+' : i}"><span>${v || ''}</span><i style="height:${Math.round(v / mx * 58)}px"></i><span>${i === 7 ? '7+' : i}</span></button>`).join('')}</div></div>
          <div><div class="b-gh" style="margin:0 0 6px">Roles <span style="margin-left:auto;font-weight:500">click one to find more</span></div>${ROLE.filter(r => r.k !== 'recur').map(r => bar(r.n, roleN(r.k), goal[r.k], `data-frole="${r.k}"`)).join('')}${bar('Lands', lands, goal.land, 'data-ftype="Land"')}</div>
        </div><p class="b-src">${shapeN}</p></details>
        <div style="margin-top:14px">${main.length ? cardsHTML(main) : '<p style="color:var(--mu);font-size:13px">Cards you add land here. Drag them in from the left, click Add, or press Enter.</p>'}</div>
        <div class="b-zone" data-zone="maybe"><div class="b-gh">Considering · ${mb.reduce((a, e) => a + e.qty, 0)}</div>${mb.length ? cardsHTML(mb, true) : '<p>Drag cards here to think about them.</p>'}</div>
        <div class="b-zone" data-zone="side"><div class="b-gh">Sideboard · ${sb.reduce((a, e) => a + e.qty, 0)}</div>${sb.length ? cardsHTML(sb, true) : '<p>Drag cards here for the sideboard.</p>'}</div>`;
    }

    const MODES = ['wide', 'mid', 'land', 'phone'];
    const mob = () => R.mode === 'phone' || R.mode === 'land';
    const touchy = () => { try { return matchMedia('(hover:none)').matches; } catch (x) { return false; } };
    function setMode() {
      const m2 = document.body.classList.contains('m2'), VW = innerWidth, VH = innerHeight;
      const tch = touchy() && Math.min(VW, VH) < 820;
      const mode = !m2 ? 'wide' : VW < 600 ? 'phone' : (VH < 520 || VW < 860 || (tch && VW > VH)) ? 'land' : VW < 1180 ? 'mid' : 'wide';
      const was = R.mode; R.mode = mode;
      MODES.forEach(k => root.classList.toggle('m-' + k, mode === k));
      if (mode !== 'phone') root.classList.remove('tray-open');
      if (mode === 'wide') root.classList.remove('sheet-open');
      return was !== mode;
    }
    function layout(animate) {
      const changed = setMode();
      const main = $$('bxMain'), W = main.clientWidth || innerWidth;
      const insOn = L.insp && R.mode === 'wide';
      root.classList.toggle('no-insp', !insOn);
      if (!animate) root.classList.add('drag-x');
      const wi = insOn ? Math.max(260, Math.min(560, L.wi)) : 0, si = insOn ? 8 : 0;
      let wd;
      if (R.mode === 'land') wd = Math.round(Math.max(Math.max(230, W * .3), Math.min(W * .7, W * (L.wl || .4))));
      else {
        const minLeft = R.mode === 'mid' ? 360 : 420;
        wd = L.mode === 'deck' ? (L.wdk || W - wi - si - 8 - minLeft - 60) : L.ws;
        wd = Math.max(280, Math.min(W - wi - si - 8 - minLeft, wd));
      }
      root.style.setProperty('--wi', wi + 'px'); root.style.setProperty('--si', si + 'px'); root.style.setProperty('--wd', wd + 'px');
      root.querySelectorAll('#bxFlip button').forEach(b => b.classList.toggle('on', b.dataset.mode === L.mode));
      $$('bxInsp').classList.toggle('on', !!L.insp);
      if (!animate) requestAnimationFrame(() => root.classList.remove('drag-x'));
      if (changed && root.dataset.ready) { paintFilters(); paintDeck(); paintResults(); }
    }
    const openSheet = on => { root.classList.toggle('sheet-open', !!on); if (on) root.classList.remove('tray-open'); };
    const openTray = on => { root.classList.toggle('tray-open', !!on); if (on) root.classList.remove('sheet-open'); $$('bxTray').setAttribute('aria-label', on ? 'Close your deck' : 'Open your deck'); };
    function flip(mode) { L.mode = mode || (L.mode === 'deck' ? 'search' : 'deck'); layout(true); save(); }

    let sx = null;
    root.addEventListener('pointerdown', e => {
      const sp = e.target.closest('.b-split'); if (!sp) return;
      e.preventDefault(); sp.setPointerCapture(e.pointerId); sp.classList.add('act'); root.classList.add('drag-x');
      const main = $$('bxMain').getBoundingClientRect(), dSplit = root.querySelector('.b-split[data-split="d"]').getBoundingClientRect();
      sx = { which: sp.dataset.split, sp, left: main.left, right: main.right, dLeft: dSplit.left };
    });
    root.addEventListener('pointermove', e => {
      if (!sx) return;
      if (sx.which === 'd') { const wd = Math.round(sx.right - e.clientX - 4); if (R.mode === 'land') L.wl = Math.max(.3, Math.min(.7, wd / (sx.right - sx.left))); else if (L.mode === 'deck') L.wdk = wd; else L.ws = wd; }
      else { L.wi = Math.round(sx.dLeft - e.clientX - 4); }
      layout(false); root.classList.add('drag-x');
    });
    const endDrag = () => { if (!sx) return; sx.sp.classList.remove('act'); sx = null; root.classList.remove('drag-x'); save(); };
    root.addEventListener('pointerup', endDrag); root.addEventListener('pointercancel', endDrag);
    root.addEventListener('dblclick', e => { const sp = e.target.closest('.b-split'); if (!sp) return; if (sp.dataset.split === 'd') { if (R.mode === 'land') L.wl = .4; else if (L.mode === 'deck') L.wdk = 0; else L.ws = 460; } else L.wi = 360; layout(true); save(); });

    function setFocus(i) {
      const items = list(); if (!items.length) return;
      R.focus = Math.max(0, Math.min(items.length - 1, i));
      root.querySelectorAll('#bxRes [data-i]').forEach(n => n.classList.toggle('f', +n.dataset.i === R.focus));
      const n = root.querySelector(`#bxRes [data-i="${R.focus}"]`); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
      const c = items[R.focus]; inspect(c._entry ? fromEntry(c._entry) : norm(c));
    }
    const cols = () => { const g = root.querySelector('#bxRes .b-grid'); return g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 1; };
    const itemOf = n => n.dataset.i != null ? list()[+n.dataset.i] : null;
    const entryOf = n => n.dataset.e != null ? D.cards[+n.dataset.e] : null;
    const viewOf = n => { const c = itemOf(n); if (c) return c._entry ? fromEntry(c._entry) : norm(c); const e = entryOf(n); return e && e.card ? fromEntry(e) : null; };

    function similar(x) {
      const t = ['Creature', 'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Land'].find(k => new RegExp(k, 'i').test(front(x.type)));
      const rs = x.entry ? rolesOfE(x.entry) : (typeof guessRoles === 'function' ? guessRoles({ name: x.name, oracle: x.oracle, type: x.type }) : []);
      Object.assign(S, { text: '', types: t ? [t] : [], mv: /land/i.test(front(x.type)) ? [] : [Math.min(7, Math.floor(x.cmc || 0))], roles: rs.filter(k => ROLE.some(r => r.k === k)).slice(0, 1), tab: 'search' });
      $$('bxQ').value = ''; paintFilters(); run(); toastMsg('Showing cards like ' + x.name);
    }

    const menu = $$('bxMenu');
    function openMenu(ev, x) {
      const e = x.entry, items = [];
      if (e) {
        if (e.section !== 'main' && e.section !== 'cmdr') items.push(['Move into the deck', 'mv:main']);
        if (e.section !== 'maybe' && e.section !== 'cmdr') items.push(['Move to Considering', 'mv:maybe']);
        if (e.section !== 'side' && e.section !== 'cmdr') items.push(['Move to Sideboard', 'mv:side']);
        if (e.section !== 'cmdr' && isCmdr() && canSeat({ type: e.card.type, oracle: e.card.oracle })) items.push([cmdrs().length ? 'Add as partner' : 'Make commander', 'mv:cmdr']);
        if (/basic/i.test(e.card.type)) items.push(['Add one more', 'one']);
        items.push(['Find similar', 'sim'], ['hr'], ['Remove one', 'rm', 'bad']);
      } else { items.push(['Add to deck', 'add:main'], ['Add to Considering', 'add:maybe'], ['Add to Sideboard', 'add:side'], ['Find similar', 'sim']); }
      menu.innerHTML = `<h6>${esc(x.name)}</h6>` + items.map(([n, k, c]) => n === 'hr' ? '<hr>' : `<button data-mk="${k}" class="${c || ''}">${n}</button>`).join('');
      menu._x = x; menu.classList.add('on');
      const r = menu.getBoundingClientRect();
      menu.style.left = Math.min(ev.clientX, innerWidth - r.width - 8) + 'px'; menu.style.top = Math.min(ev.clientY, innerHeight - r.height - 8) + 'px';
    }
    const closeMenu = () => menu.classList.remove('on');
    menu.addEventListener('click', ev => {
      const b = ev.target.closest('[data-mk]'); if (!b) return; const x = menu._x, k = b.dataset.mk; closeMenu();
      if (k === 'sim') return similar(x);
      if (k === 'rm') return removeOne(x.entry);
      if (k === 'one') { snap(); x.entry.qty++; commit(); return; }
      if (k.startsWith('mv:')) return moveTo(x.entry, k.slice(3));
      if (k.startsWith('add:')) return add(x.raw, k.slice(4));
    });

    function showPop(n) {
      const p = $$('bxPop'); if (L.insp) { p.classList.remove('on'); return; }
      const x = viewOf(n); if (!x) return;
      p.innerHTML = `<div class="b-fw${isFoil(x) ? ' foil' : ''}"><img alt="" src="${esc(x.big || x.img)}"></div>`; p._r = n.getBoundingClientRect(); p.style.setProperty('--rx', '0deg'); p.style.setProperty('--ry', '0deg');
      const r = n.getBoundingClientRect(), w = 320, h = 446;
      let left = r.right + 14; if (left + w > innerWidth - 8) left = r.left - w - 14; if (left < 8) left = Math.min(innerWidth - w - 8, Math.max(8, r.left));
      const top = Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2));
      p.style.left = left + 'px'; p.style.top = top + 'px'; p.classList.add('on');
    }

    function overlay(html) { const o = $$('bxOvl'); o.innerHTML = `<div class="b-dlg" role="dialog">${html}</div>`; o.classList.add('on'); }
    const closeOverlay = () => { $$('bxOvl').classList.remove('on'); $$('bxOvl').innerHTML = ''; };
    let hand = null;
    function dealHand(mull) {
      const lib = []; D.cards.filter(e => e.section === 'main' && e.card).forEach(e => { for (let i = 0; i < e.qty; i++) lib.push(e.card); });
      if (lib.length < 7) { toastMsg('Add at least 7 cards to deal a hand'); return; }
      for (let i = lib.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lib[i], lib[j]] = [lib[j], lib[i]]; }
      hand = { lib, n: 7, mull: mull ? (hand ? hand.mull + 1 : 1) : 0 };
      paintHand();
    }
    function paintHand() {
      const cardsIn = hand.lib.slice(0, hand.n), lands = cardsIn.filter(c => isLand(c)).length;
      const cmd = cmdrs().map(e => e.card);
      overlay(`<div class="hd"><h3>Sample hand</h3><span class="chip">${lands} land${lands === 1 ? '' : 's'} · ${cardsIn.length} cards${hand.mull ? ' · mulligan ' + hand.mull : ''}</span><span class="b-sp"></span><button class="b-ib" data-hd="draw">Draw a card<kbd>D</kbd></button><button class="b-ib" data-hd="mull">Mulligan<kbd>M</kbd></button><button class="b-ib" data-hd="new">New hand<kbd>N</kbd></button><button class="b-ib" data-hd="x">Close</button><button class="b-ib go" data-hd="play" title="Open Playtest with this exact hand (P)">Play this hand<kbd>P</kbd></button></div>
        <div class="b-hrow" style="grid-template-columns:repeat(${cardsIn.length},minmax(0,212px))${cmd.length ? ' 1px minmax(0,212px)' : ''}">${cardsIn.map((c, i) => `<img alt="${esc(c.name)}" src="${esc(c.img)}" style="animation-delay:${Math.min(i, 9) * 45}ms">`).join('')}${cmd.length ? `<i class="b-hsep"></i><div class="b-cz"><small>Command zone</small>${cmd.map(c => `<img alt="${esc(c.name)}" src="${esc(c.img)}">`).join('')}</div>` : ''}</div>`);
    }
    function playHand() {
      if (!hand) return;
      save();
      try { UI.hand = hand.lib.slice(0, hand.n).map(c => c.name); } catch (x) { }
      try { saveSoon(); } catch (x) { }
      goPlaytest();
    }
    function help() {
      const k = [['/', 'Search'], ['Enter', 'Add the card you are on'], ['Shift+Enter', 'Put it in Considering'], ['Arrow keys', 'Move through results'], ['Esc', 'Back to the search box'], ['D', 'Swap: big search or big deck'], ['I', 'Big card panel on or off'], ['H', 'Deal a sample hand'], ['B', 'Back to the deck page'], ['Ctrl+Z', 'Undo'], ['Ctrl+Shift+Z', 'Redo'], ['Right-click', 'More options on any card'], ['Drag', 'Cards in or out of the deck'], ['Double-click a divider', 'Reset its size']];
      const cap = a => /^(Arrow keys|Right-click|Drag|Double-click a divider)$/.test(a) ? `<span class="keys"><small class="b-kx">${a}</small></span>` : `<span class="keys">${(() => { try { return kcaps(a); } catch (x) { return `<kbd>${esc(a)}</kbd>`; } })()}</span>`;
      overlay(`<div class="hd"><h3>Shortcuts</h3><span class="b-sp"></span><button class="b-ib go" data-hd="x">Close</button></div><div class="b-keyw">${[0, 1, 2].map(c => `<div class="keyl">${k.slice(c * 5, c * 5 + 5).map(([a, b]) => `${cap(a)}<span>${b}</span>`).join('')}</div>`).join('')}</div>`);
    }

    let st = 0, ask = 0;
    const qi = $$('bxQ'), sg = $$('bxSugg');
    qi.value = S.text;
    function showSugg() { sg.innerHTML = R.sugg.map((c, k) => `<button role="option" class="${k === R.so ? 'on' : ''}" data-sg="${k}"><img alt="" src="${esc(img(c, 'small') || img(c))}"><b>${esc(c.name)}</b><span>${mana(c.mana_cost || (c.card_faces && c.card_faces[0].mana_cost) || '')}</span><small>${esc(front(c.type_line || ''))}</small></button>`).join(''); sg.classList.toggle('on', R.sugg.length > 0); }
    qi.oninput = () => {
      S.text = qi.value; clearTimeout(st); const v = qi.value.trim();
      if (v.length < 2 || /[:<>=]/.test(v)) { R.sugg = []; showSugg(); return; }
      st = setTimeout(async () => {
        const me = ++ask;
        try {
          const r = await sf('/cards/autocomplete?q=' + encodeURIComponent(v)); if (me !== ask) return;
          const names = (r.data || []).slice(0, 7);
          const cr = names.length ? await sf('/cards/collection', { method: 'POST', body: JSON.stringify({ identifiers: names.map(n => ({ name: n })) }) }) : { data: [] };
          if (me !== ask) return;
          const by = new Map((cr.data || []).map(c => [nm(c.name), c])), ci = CI();
          R.sugg = names.map(n => by.get(nm(n))).filter(Boolean).filter(c => !ci || (c.color_identity || []).every(x => ci.includes(x)) || canLead(c) && !cmdrs().length);
          R.so = R.sugg.findIndex(c => nm(c.name).toLowerCase() === v.toLowerCase());
          showSugg();
        } catch (e) { }
      }, 120);
    };
    qi.onkeydown = e => {
      if (e.key === 'ArrowDown' && R.sugg.length && sg.classList.contains('on')) { e.preventDefault(); R.so = Math.min(R.sugg.length - 1, R.so + 1); showSugg(); return; }
      if (e.key === 'ArrowUp' && R.sugg.length && sg.classList.contains('on')) { e.preventDefault(); R.so = Math.max(-1, R.so - 1); showSugg(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); setFocus(0); return; }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (R.so >= 0 && R.sugg[R.so]) { const pick = R.sugg[R.so]; qi.value = ''; S.text = ''; R.sugg = []; showSugg(); add(pick, e.shiftKey ? 'maybe' : 'main'); qi.focus(); return; }
        clearTimeout(st); ask++; R.sugg = []; showSugg(); run(); return;
      }
      if (e.key === 'Escape') { if (sg.classList.contains('on')) { R.sugg = []; showSugg(); } else { qi.value = ''; S.text = ''; qi.blur(); } }
    };
    qi.onblur = () => setTimeout(() => sg.classList.remove('on'), 150);
    sg.onmousedown = e => { const b = e.target.closest('[data-sg]'); if (!b) return; e.preventDefault(); const pick = R.sugg[+b.dataset.sg]; qi.value = ''; S.text = ''; R.sugg = []; showSugg(); add(pick); qi.focus(); };

    const tg = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : arr.concat([v]);
    let rt = 0; const rerun = () => { clearTimeout(rt); rt = setTimeout(() => { paintFilters(); run(); }, 60); };
    root.addEventListener('click', e => {
      if (!e.target.closest('#bxMenu')) closeMenu();
      if (e.target.closest('#bxScrim')) { openSheet(false); openTray(false); return; }
      if (e.target.closest('[data-sx]')) { openSheet(false); return; }
      if (e.target.closest('[data-imore]')) { const x = current; openSheet(false); if (!x) return; ctxX = x; setTimeout(() => { try { const cx = innerWidth / 2 - 150, cy = innerHeight * .3; if (x.entry) ctxShow(cx, cy, { kind: 'd', i: D.cards.indexOf(x.entry) }); else if (x.raw) ctxShow(cx, cy, { kind: 's', card: x.raw }); const M = $id('ctx'), col = M && (M.querySelector('.cxg > div') || M); if (col) col.insertAdjacentHTML('beforeend', '<hr><button role="menuitem" data-bxsim>Find similar</button>'); if (M) { const R = M.getBoundingClientRect(); M.style.left = Math.max(8, (innerWidth - R.width) / 2) + 'px'; M.style.top = Math.max(8, (innerHeight - Math.min(R.height, innerHeight - 16)) / 2) + 'px'; } } catch (er) { } }, 0); return; }
      if (e.target.closest('#bxTray') && !trayDrag.moved) { openTray(!root.classList.contains('tray-open')); return; }
      if (!e.target.closest('.b-set')) { const P = $$('bxSetP'); if (P && !P.hidden) P.hidden = true; }
      const sb = e.target.closest('[data-set]');
      if (sb && sb.closest('#bxSetL')) { S.set = sb.dataset.set; S.setName = sb.dataset.sn || ''; openSets(false); return rerun(); }
      if (e.target.closest('#bxSetB')) { const P = $$('bxSetP'); openSets(P.hidden); return; }
      if (e.target.closest('[data-setx]')) { S.set = ''; S.setName = ''; return rerun(); }
      const fb = e.target.closest('[data-bflip]');
      if (fb) { e.stopPropagation(); const k = +fb.dataset.bflip; FL.has(k) ? FL.delete(k) : FL.add(k); paintDeck(); return; }
      const o = e.target.closest('#bxOvl');
      if (o) { const h = e.target.closest('[data-hd]'); if (e.target === o || (h && h.dataset.hd === 'x')) return closeOverlay(); if (h) { const k = h.dataset.hd; if (k === 'draw') { hand.n = Math.min(hand.lib.length, hand.n + 1); paintHand(); } if (k === 'new') dealHand(false); if (k === 'mull') dealHand(true); if (k === 'play') playHand(); } return; }
      const t = e.target.closest('button,[data-i],[data-e],summary,input'); if (!t) return;
      const d = t.dataset;
      if (t.tagName === 'INPUT' && t.type === 'checkbox') setTimeout(() => t.blur(), 0);
      if (t.id === 'bxX' || t.id === 'bxDone') return close();
      if (t.id === 'bxUndo') return doUndo();
      if (t.id === 'bxRedo') return doRedo();
      if (t.id === 'bxInsp') { L.insp = !L.insp; layout(true); save(); if (!L.insp) $$('bxPop').classList.remove('on'); return; }
      if (t.id === 'bxHand') return dealHand(false);
      if (t.id === 'bxHelp') return help();
      if (d.mode) return flip(d.mode);
      if (t.tagName === 'SUMMARY') { setTimeout(() => { S.stats = $$('bxStat').open; save(); paintDeck(); }, 0); return; }
      if (d.tab) { S.tab = d.tab; paintTabs(); if (d.tab === 'search' && !R.q && anyFilter()) run(); else paintResults(); save(); return; }
      if ('fold' in d) { if (mob()) S.foldM = S.foldM === false; else S.fold = !S.fold; paintFilters(); save(); return; }
      if (d.type) { S.types = tg(S.types, d.type); return rerun(); }
      if (d.mv != null) { S.mv = tg(S.mv, +d.mv); return rerun(); }
      if (d.cmv != null) { const v = +d.cmv; S.mv = S.mv.length === 1 && S.mv[0] === v ? [] : [v]; rerun(); setTimeout(paintDeck, 70); return; }
      if (d.col) { const ci = CI(), full = ci ? ci.concat(['C']) : 'WUBRGC'.split(''); const c = tg(S.cols || full, d.col); S.cols = full.every(x => c.includes(x)) ? null : c; return rerun(); }
      if (d.role) { S.roles = tg(S.roles, d.role); return rerun(); }
      if (d.frole) { Object.assign(S, { roles: [d.frole], types: [], mv: [], text: '' }); qi.value = ''; if (L.mode === 'deck') flip('search'); return rerun(); }
      if (d.ftype) { Object.assign(S, { types: [d.ftype], roles: [], mv: [], text: '' }); qi.value = ''; if (L.mode === 'deck') flip('search'); return rerun(); }
      if (d.rar) { S.rar = tg(S.rar, d.rar); return rerun(); }
      if (d.gc != null && t.closest('#bxMore')) { S.gc = d.gc; return rerun(); }
      if ('more' in d) { S.more = !S.more; paintFilters(); save(); return; }
      if (d.view) { S.view = d.view; paintResults(); save(); return; }
      if (d.dv) { S.dv = d.dv; paintDeck(); save(); return; }
      if ('clear' in d) { Object.assign(S, { text: '', types: [], mv: [], cols: null, roles: [], gc: '', rar: [], pow: '', tou: '', price: '', kw: '', set: '', setName: '' }); qi.value = ''; R.q = ''; R.cards = []; paintFilters(); paintResults(); paintDeck(); save(); return; }
      if (d.loosen) { const k = d.loosen; if (k === 'types') S.types = []; if (k === 'mv') S.mv = []; if (k === 'roles') S.roles = []; if (k === 'cols') S.cols = null; if (k === 'more') Object.assign(S, { gc: '', rar: [], pow: '', tou: '', price: '', kw: '', set: '', setName: '' }); return rerun(); }
      if (d.recent != null) { const r = S.recent[+d.recent]; Object.assign(S, r.f); qi.value = S.text; S.tab = 'search'; return rerun(); }
      if (d.bxinc != null || d.bxdec != null) {
        e.stopPropagation(); const c = list()[+(d.bxinc ?? d.bxdec)]; if (!c) return;
        const nmc = c._entry ? c._entry.card.name : c.name;
        const have = c._entry || D.cards.find(x => x.card && nm(x.card.name) === nm(nmc) && (x.section === 'main' || x.section === 'cmdr'));
        if (d.bxdec != null) { if (have) removeOne(have); return; }
        if (have) { snap(); have.qty++; have._new = Date.now(); toastMsg('Another ' + nmc, true); commit(); } else add(c);
        return;
      }
      if (d.add != null || d.cons != null) { e.stopPropagation(); const c = list()[+(d.add ?? d.cons)]; if (!c) return; if (c._entry) { if (d.cons == null) moveTo(c._entry, 'main'); return; } add(c, d.cons != null ? 'maybe' : 'main'); return; }
      if (d.iadd) { if (current && current.raw) add(current.raw, d.iadd); return; }
      if (d.imove) { if (current && current.entry) moveTo(current.entry, d.imove); return; }
      if ('irm' in d) { if (current && current.entry) removeOne(current.entry); return; }
      if ('isim' in d) { if (current) similar(current); return; }
      if (d.rm != null) { e.stopPropagation(); return removeOne(D.cards[+d.rm]); }
      if (d.i != null) { const i = +d.i, c = list()[i]; setFocus(i); if (e.target.closest('img') && S.view === 'cards') { if (c._entry) moveTo(c._entry, 'main'); else add(c); } return; }
      if (d.e != null) { const x = viewOf(t); if (x) { inspect(x); if (R.mode !== 'wide') openSheet(true); } return; }
    });
    let ctxX = null;
    root.addEventListener('contextmenu', e => {
      const n = e.target.closest('#bxRes [data-i], #bxDk [data-e]'); if (!n) return;
      e.preventDefault(); e.stopPropagation(); closeMenu();
      const x = viewOf(n); if (!x) return; inspect(x); ctxX = x;
      if (R.mode !== 'wide' || touchy()) { openSheet(true); if (navigator.vibrate) try { navigator.vibrate(8); } catch (z) { } return; }
      try {
        if (x.entry) ctxShow(e.clientX, e.clientY, { kind: 'd', i: D.cards.indexOf(x.entry) });
        else if (x.raw) ctxShow(e.clientX, e.clientY, { kind: 's', card: x.raw });
        else return openMenu(e, x);
        const M = $id('ctx'), col = M && (M.querySelector('.cxg > div') || M);
        if (col) col.insertAdjacentHTML('beforeend', '<hr><button role="menuitem" data-bxsim>Find similar</button>');
      } catch (er) { openMenu(e, x); }
    });
    const simClick = e => { const b = e.target.closest && e.target.closest('[data-bxsim]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { ctxHide(); } catch (x) { } if (ctxX) similar(ctxX); };
    document.addEventListener('click', simClick, true);
    const ch0 = window.change, ca0 = window.ctxAct;
    let rq = 0;
    const refresh = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { if (!root.isConnected) return; paintTop(); paintTabs(); paintFilters(); paintDeck(); repaintMarks(); $$('bxUndo').disabled = !undo.length; $$('bxRedo').disabled = !redo.length; }); };
    if (typeof ch0 === 'function') window.change = function () { const r = ch0.apply(this, arguments); dirty = true; refresh(); return r; };
    if (typeof ca0 === 'function') window.ctxAct = async function (k) { if (k === 'pr' && typeof CTX !== 'undefined' && CTX && CTX.kind === 's' && CTX.card && typeof openPrints === 'function') { const old = CTX.card; try { ctxHide(); } catch (x) { } openPrints({ card: old, foil: !!old._foil }, (nc, foil) => { const nw = { ...nc, _foil: !!foil }; const i = R.cards.indexOf(old); if (i >= 0) R.cards[i] = nw; if (UI.sres && UI.sres.cards) { const j = UI.sres.cards.indexOf(old); if (j >= 0) UI.sres.cards[j] = nw; } paintResults(); }); return; } const before = JSON.stringify(D.cards); const r = await ca0.apply(this, arguments); if (JSON.stringify(D.cards) !== before) { undo.push(before); if (undo.length > 80) undo.shift(); redo = []; dirty = true; } refresh(); return r; };
    root.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'bxSort') { S.sort = t.value; run(); }
      if (t.id === 'bxDg') { S.dg = t.value; paintDeck(); save(); }
      if (t.id === 'bxDv') { if (mob()) S.dvM = t.value; else S.dv = t.value; paintDeck(); save(); }
      if (t.id === 'bxFmt' || t.id === 'bxBrk') { const pg = $id(t.id === 'bxFmt' ? 'dfmt' : 'brk'); if (pg) { pg.value = t.value; pg.dispatchEvent(new Event('change', { bubbles: true })); } R.recs = null; if (t.id === 'bxFmt' && R.q) run(); return; }
      const m = { bxPow: 'pow', bxTou: 'tou', bxKw: 'kw', bxPr: 'price' }[t.id];
      if (m) { let v = t.value.trim(); if ((m === 'pow' || m === 'tou') && /^\d+$/.test(v)) v = '=' + v; S[m] = v; rerun(); }
    });
    root.addEventListener('input', e => {
      if (e.target.id === 'bxSetQ') { paintSetList(); return; }
      if (e.target.id === 'bxRSize') { S.rsize = +e.target.value; root.style.setProperty('--rw', RW[S.rsize] + 'px'); save(); }
      if (e.target.id === 'bxDSize') { S.dsize = +e.target.value; root.style.setProperty('--dw', DW[S.dsize] + 'px'); save(); }
    });
    let ht = 0;
    root.addEventListener('mouseover', e => {
      const n = e.target.closest('#bxRes [data-i], #bxDk [data-e]');
      if (!n) { if (!e.target.closest('#bxPop')) $$('bxPop').classList.remove('on'); return; }
      if (touchy()) return;
      clearTimeout(ht); ht = setTimeout(() => { const x = viewOf(n); if (!x) return; if (L.insp && R.mode === 'wide') inspect(x); else showPop(n); }, 45);
    });
    root.addEventListener('mouseleave', () => $$('bxPop').classList.remove('on'));
    root.addEventListener('mousemove', ev => { const p = $$('bxPop'); if (!p.classList.contains('on') || !p._r || !p.querySelector('.foil')) return; const r = p._r, dx = Math.max(-1, Math.min(1, (ev.clientX - r.left) / r.width * 2 - 1)), dy = Math.max(-1, Math.min(1, (ev.clientY - r.top) / r.height * 2 - 1)); p.style.setProperty('--ry', (dx * 7).toFixed(2) + 'deg'); p.style.setProperty('--rx', (-dy * 7).toFixed(2) + 'deg'); });

    const trayDrag = { y: 0, on: false, moved: false };
    $$('bxTray').addEventListener('pointerdown', e => { trayDrag.on = true; trayDrag.moved = false; trayDrag.y = e.clientY; });
    $$('bxTray').addEventListener('pointermove', e => { if (!trayDrag.on) return; const dy = e.clientY - trayDrag.y; if (Math.abs(dy) > 12) trayDrag.moved = true; });
    $$('bxTray').addEventListener('pointerup', e => { if (!trayDrag.on) return; trayDrag.on = false; const dy = e.clientY - trayDrag.y; if (trayDrag.moved) { openTray(dy < 0); setTimeout(() => { trayDrag.moved = false; }, 50); } });
    $$('bxTray').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTray(!root.classList.contains('tray-open')); } });
    let PD = null, blockClick = 0;
    const zoneAtPt = (x, y) => { const el = document.elementFromPoint(x, y); if (!el || !root.contains(el)) return null; const z = el.closest('.b-zone'); if (z) return z.dataset.zone; if (el.closest('#bxDeckP')) return 'main'; if (el.closest('.b-left')) return 'out'; return null; };
    const okZone = (dg, z) => !!z && (dg.kind === 'r' ? z !== 'out' : (z === 'out' || z !== dg.e.section));
    root.addEventListener('pointerdown', e => {
      if (e.button !== 0 || PD || e.pointerType !== 'mouse') return;
      const n = e.target.closest('#bxRes [data-i], #bxDk [data-e]');
      if (!n || e.target.closest('.b-acts, .stp, .rm, .b-fl, .sd button, input, select')) return;
      PD = { n, id: e.pointerId, sx: e.clientX, sy: e.clientY, on: false, touch: e.pointerType !== 'mouse' };
    });
    const dStart = (x, y) => {
      const n = PD.n; let dg = n.dataset.i != null ? { kind: 'r', c: itemOf(n) } : { kind: 'e', e: entryOf(n) };
      if (dg.kind === 'r' && dg.c && dg.c._entry) dg = { kind: 'e', e: dg.c._entry };
      const v = viewOf(n);
      if (!(dg.c || dg.e) || !v) { PD = null; return; }
      const im = n.querySelector('img'), full = im && !n.matches('.b-rw, .b-cm, .b-ln');
      const r = (full ? im : n).getBoundingClientRect();
      const w = full ? r.width : Math.max(150, Math.min(210, r.width));
      const g = document.createElement('div'); g.className = 'b-ghost'; g.innerHTML = `<img alt="" src="${esc(v.img)}">`; g.style.width = w + 'px';
      root.appendChild(g);
      Object.assign(PD, { on: true, dg, g, ox: full ? x - r.left : w / 2, oy: full ? y - r.top : Math.min(w * .5, 70), hx: r.left, hy: r.top, tilt: 0, lx: x });
      n.classList.add('b-lift'); root.classList.add('dragging');
      $$('bxPop').classList.remove('on');
      dMove(x, y);
    };
    const dMove = (x, y) => {
      const p = PD; const vx = x - p.lx; p.lx = x; p.tilt = Math.max(-7, Math.min(7, p.tilt * .75 + vx * .5));
      p.g.style.transform = `translate(${x - p.ox}px,${y - p.oy}px) rotate(${p.tilt.toFixed(2)}deg) scale(1.05)`;
      const z = zoneAtPt(x, y), ok = okZone(p.dg, z);
      root.querySelectorAll('.b-zone').forEach(el => el.classList.toggle('hot', ok && el.dataset.zone === z));
      root.classList.toggle('dr-ok-main', ok && z === 'main'); root.classList.toggle('dr-ok-out', ok && z === 'out');
      p.g.classList.toggle('ok', ok);
    };
    const dEnd = (x, y, cancel) => {
      const p = PD; PD = null; if (!p || !p.on) return;
      blockClick = Date.now();
      const z = cancel ? null : zoneAtPt(x, y), ok = okZone(p.dg, z);
      root.classList.remove('dragging', 'dr-ok-main', 'dr-ok-out'); root.querySelectorAll('.b-zone.hot').forEach(el => el.classList.remove('hot'));
      const g = p.g;
      g.style.transition = ok ? 'transform .16s ease, opacity .16s ease' : 'transform .24s cubic-bezier(.2,.8,.2,1), opacity .24s ease';
      g.style.transform = ok ? `translate(${x - p.ox}px,${y - p.oy}px) scale(.9)` : `translate(${p.hx}px,${p.hy}px) scale(1)`;
      g.style.opacity = '0';
      setTimeout(() => { g.remove(); if (p.n.isConnected) p.n.classList.remove('b-lift'); }, 250);
      if (!ok) return;
      const dg = p.dg;
      if (dg.kind === 'r') { if (dg.c) add(dg.c, z); return; }
      if (z === 'out') { snap(); const nmx = dg.e.card.name; D.cards.splice(D.cards.indexOf(dg.e), 1); if (dg.e.section === 'cmdr') { R.recs = null; paintFilters(); } toastMsg('Took ' + nmx + ' out', true); commit(); return; }
      moveTo(dg.e, z);
    };
    const pMove = e => { if (!PD || e.pointerId !== PD.id) return; if (PD.on) { dMove(e.clientX, e.clientY); return; } if (Math.hypot(e.clientX - PD.sx, e.clientY - PD.sy) < (PD.touch ? 10 : 6)) return; dStart(e.clientX, e.clientY); };
    const pUp = e => { if (PD && e.pointerId === PD.id) { if (PD.on) dEnd(e.clientX, e.clientY, false); else PD = null; } };
    const pCancel = e => { if (PD && e.pointerId === PD.id) { if (PD.on) dEnd(0, 0, true); else PD = null; } };
    document.addEventListener('pointermove', pMove, true); document.addEventListener('pointerup', pUp, true); document.addEventListener('pointercancel', pCancel, true);
    root.addEventListener('click', e => { if (Date.now() - blockClick < 350) { e.preventDefault(); e.stopPropagation(); blockClick = 0; } }, true);
    root.addEventListener('dragstart', e => e.preventDefault());

    const keys = e => {
      if (!root.isConnected) return;
      const ov = $$('bxOvl').classList.contains('on');
      if (ov) {
        if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
        if (hand && $$('bxOvl').querySelector('.b-hrow')) { const k = e.key.toLowerCase(); if (k === 'd') { hand.n = Math.min(hand.lib.length, hand.n + 1); paintHand(); } if (k === 'n') dealHand(false); if (k === 'm') dealHand(true); if (k === 'p') playHand(); }
        return;
      }
      const inField = e.target.matches && e.target.matches('input,select,textarea');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inField) { e.preventDefault(); return e.shiftKey ? doRedo() : doUndo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inField) { e.preventDefault(); return doRedo(); }
      if (inField || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && PD && PD.on) { e.preventDefault(); dEnd(0, 0, true); return; }
      if (e.key === 'Escape' && (root.classList.contains('sheet-open') || root.classList.contains('tray-open'))) { e.preventDefault(); openSheet(false); openTray(false); return; }
      if (e.key === 'Escape' && menu.classList.contains('on')) { closeMenu(); return; }
      if (e.key === '/') { e.preventDefault(); qi.focus(); qi.select(); return; }
      if (e.key === '?') { e.preventDefault(); return help(); }
      const k = e.key.toLowerCase();
      if (k === 'd') { e.preventDefault(); return flip(); }
      if (k === 'i') { e.preventDefault(); L.insp = !L.insp; layout(true); save(); return; }
      if (k === 'h') { e.preventDefault(); return dealHand(false); }
      if (k === 'b') { e.preventDefault(); return close(); }
      if (e.key === 'Enter' && e.target.closest && e.target.closest('button,a,label,summary') && !e.target.closest('#bxRes [data-i]')) return;
      const items = list(); if (!items.length || R.focus < 0) { if (e.key === 'Escape') qi.focus(); return; }
      const step = S.view === 'text' ? 1 : cols();
      if (e.key === 'ArrowRight') { e.preventDefault(); setFocus(R.focus + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setFocus(R.focus - 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setFocus(R.focus + step); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (R.focus - step < 0) qi.focus(); else setFocus(R.focus - step); }
      else if (e.key === 'Enter') { e.preventDefault(); const c = items[R.focus]; if (c && c._entry) moveTo(c._entry, 'main'); else if (c) add(c, e.shiftKey ? 'maybe' : 'main'); }
      else if (e.key === 'Escape') { R.focus = -1; qi.focus(); }
    };
    document.addEventListener('keydown', keys, true);
    const onResize = () => layout(false); addEventListener('resize', onResize);
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    function close() {
      save(); document.removeEventListener('keydown', keys, true); removeEventListener('resize', onResize);
      document.removeEventListener('click', simClick, true); document.removeEventListener('pointermove', pMove, true); document.removeEventListener('pointerup', pUp, true); document.removeEventListener('pointercancel', pCancel, true);
      if (typeof ch0 === 'function') window.change = ch0; if (typeof ca0 === 'function') window.ctxAct = ca0; try { ctxHide(); } catch (x) { }
      document.documentElement.style.overflow = prevOverflow; obs.disconnect();
      root.style.animation = 'none'; root.style.transition = 'opacity .16s'; root.style.opacity = '0';
      setTimeout(() => { root.remove(); if (dirty) { try { render(); } catch (e) { } } }, 160);
    }

    setMode(); paintTop(); paintFilters(); paintDeck(); inspect(null); layout(false); root.dataset.ready = '1';
    if (S.tab === 'search' && anyFilter()) run(); else paintResults();
    setTimeout(() => qi.focus(), 60);
  }
  window.__nxOpenBuilder = openBuilder;
})();
