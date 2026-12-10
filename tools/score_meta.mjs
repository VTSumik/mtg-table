import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

const RAW = process.env.META_IN || 'data/meta.json';
const OUT = process.env.META_SUMMARY || 'data/meta-summary.json';
const SIMS = +(process.env.SIMS || 300);            // games simulated per deck (the page uses 1,500)
const LIMIT = +(process.env.LIMIT || 0);            // look at only the first N decks (testing)
const SAMPLE = +(process.env.SAMPLE || 3000);       // decks to simulate: every top-cut deck plus a fixed random share of the rest
                                                    // (percentiles from a few thousand decks are as good as from all of them;
                                                    //  entries, top cuts, wins and card rates still use every deck)
const CARDS = process.env.CARDS || 'scryfall';
const COMBOS = process.env.COMBOS || 'https://vtsumik.github.io/mtg-table/engine/combos.json';
const UA = { 'User-Agent': 'noctem-tabletop-meta/1 (github.com/VTSumik/mtg-table)', Accept: 'application/json' };

const front = n => String(n || '').split(' // ')[0].trim();
const low = n => front(n).toLowerCase();

async function getJSON(src) {
  if (/^https?:/.test(src)) {
    const r = await fetch(src, { headers: UA, redirect: 'follow' });
    if (!r.ok) throw new Error(`${src}: ${r.status}`);
    let buf = Buffer.from(await r.arrayBuffer());
    if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf);   // Scryfall's bulk files can arrive still gzipped
    const text = buf.toString('utf8').trim();
    if (text[0] === '[' || text[0] === '{') { try { return JSON.parse(text); } catch (e) { if (text[0] === '[') throw e; } }
    // JSON Lines (one card per line), which is how Scryfall now ships its bulk files
    return text.split(/\r?\n/).filter(l => l.trim()).map(l => JSON.parse(l));
  }
  return JSON.parse(fs.readFileSync(src, 'utf8'));
}

// ---- card text, in the shape the deck page stores (see slim() in decks.html) ----
function fromScryfall(c) {
  const f = c.card_faces || [];
  return { name: c.name, mc: c.mana_cost ?? f.map(x => x.mana_cost || '').filter(Boolean).join(' // '), prod: c.produced_mana || [],
    gc: !!c.game_changer, colors: c.colors || f[0]?.colors || [], type: c.type_line || f[0]?.type_line || '', cmc: c.cmc || 0,
    ci: c.color_identity || [], power: c.power ?? f[0]?.power, oracle: c.oracle_text || f.map(x => x.oracle_text).join('\n') || '' };
}
const COLOR = { White: 'W', Blue: 'U', Black: 'B', Red: 'R', Green: 'G' };
function fromPhase(p) {
  const mc = p.mana_cost?.type === 'Cost' ? (p.mana_cost.generic ? `{${p.mana_cost.generic}}` : '') + p.mana_cost.shards.map(s => /^Phyrexian/.test(s) ? `{${COLOR[s.slice(9)] || "C"}/P}` : `{${COLOR[s] || "C"}}`).join('') : '';
  const t = p.card_type || {}, type = [...(t.supertypes || []), ...(t.core_types || [])].join(' ') + (t.subtypes?.length ? ' — ' + t.subtypes.join(' ') : '');
  const o = p.oracle_text || '', prod = new Set();
  for (const m of o.matchAll(/add ([^.]*)/gi)) { for (const s of m[1].matchAll(/\{([WUBRGC])\}/g)) prod.add(s[1]); if (/any colou?r|any type/i.test(m[1])) 'WUBRG'.split('').forEach(x => prod.add(x)); }
  for (const [b, k] of [['Plains', 'W'], ['Island', 'U'], ['Swamp', 'B'], ['Mountain', 'R'], ['Forest', 'G']]) if ((t.subtypes || []).includes(b)) prod.add(k);
  const cmc = p.mana_cost?.type === 'Cost' ? (p.mana_cost.generic || 0) + p.mana_cost.shards.length : 0;
  return { name: p.name, mc, prod: [...prod], gc: !!p.bracket_signals?.game_changer, colors: [], type, cmc,
    ci: (p.color_identity || []).map(x => COLOR[x]).filter(Boolean), power: p.power?.value, oracle: o };
}
async function loadCards() {
  const by = new Map();
  if (CARDS === 'scryfall') {
    const list = await getJSON('https://api.scryfall.com/bulk-data');
    const meta = (list.data || []).find(b => b.type === 'oracle_cards');
    if (!meta) throw new Error('Scryfall bulk list had no oracle_cards entry: ' + JSON.stringify(list).slice(0, 300));
    // where the file lives: download_uri, or any link in the entry that points at a .json file,
    // or the entry's own page, or its ?format=file shortcut (which may arrive gzipped; getJSON unzips it)
    const fileLink = o => o && (o.download_uri || o.jsonl_download_uri || Object.values(o).find(v => typeof v === 'string' && /^https?:.*\.jsonl?(\.gz)?(\?|$)/.test(v)));
    let url = fileLink(meta);
    if (!url && meta.uri) { try { url = fileLink(await getJSON(meta.uri)); } catch (e) { console.log('bulk entry lookup failed:', e.message); } }
    if (!url) url = (meta.uri || 'https://api.scryfall.com/bulk-data/oracle-cards') + '?format=file';
    console.log(`oracle_cards entry fields: ${Object.keys(meta).join(', ')}`);
    console.log(`downloading Scryfall oracle cards (${Math.round((meta.size || meta.compressed_size || 0) / 1e6)} MB) from ${url}…`);
    const cards = await getJSON(url);
    if (!Array.isArray(cards)) throw new Error('Unexpected Scryfall bulk payload: ' + JSON.stringify(cards).slice(0, 300));
    console.log(`${cards.length} cards loaded`);
    for (const c of cards) { const s = fromScryfall(c); by.set(c.name.toLowerCase(), s); if (!by.has(low(c.name))) by.set(low(c.name), s); }
  } else {
    for (const p of Object.values(await getJSON(CARDS))) { const s = fromPhase(p); if (!by.has(p.name.toLowerCase())) by.set(p.name.toLowerCase(), s); }
  }
  return by;
}

// ---- the deck page's calculator, unchanged ----
function loadPower() {
  const ctx = vm.createContext({ console, setTimeout });
  vm.runInContext('var deck=null,CB=null;\n' + fs.readFileSync(new URL('./power.js', import.meta.url), 'utf8'), ctx);
  return ctx;
}

const q = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const QS = [0.02, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9];

async function main() {
  const M = await getJSON(RAW), cards = await loadCards(), P = loadPower();
  let CB = null;
  try { CB = await getJSON(COMBOS); console.log(`combos: ${CB.combos?.length ?? 0}`); } catch (e) { console.log('no combo list:', e.message); }
  // Index the combo list by card, so each deck only looks at combos whose pieces it actually has.
  // The calculator sees exactly the same combos as before, just without walking 100,000+ of them per deck.
  const cbKey = new Map(), byCard = new Map();
  if (CB) {
    CB.cards.forEach((n, i) => cbKey.set(low(n), i));
    CB.combos.forEach((c, ci) => { const k = c[1][0]; if (!byCard.has(k)) byCard.set(k, []); byCard.get(k).push(ci); });
  }
  const combosFor = names => {
    if (!CB) return null;
    const have = new Set(); for (const n of names) { const i = cbKey.get(low(n)); if (i != null) have.add(i); }
    const out = []; for (const i of have) for (const ci of byCard.get(i) || []) { const c = CB.combos[ci]; if (c[1].every(k => have.has(k))) out.push(c); }
    return { ...CB, combos: out };
  };
  const missing = new Map(), cm = {}, all = [], cut = [], win = [];
  let scored = 0, nRec = 0, nCut = 0, t0 = Date.now();
  const entries = LIMIT ? M.entries.slice(0, LIMIT) : M.entries;
  const cutCount = entries.filter(e => { const t = M.events[e[0]][4] || 0; return t > 0 && e[1] <= t; }).length;
  // simulate a fixed share of decks: 60% of the sample from top-cut decks, 40% from the rest
  // (a few thousand give the same percentiles as all of them; entries, top cuts, wins and card
  //  rates below still use every deck)
  const cutRate = Math.min(1, SAMPLE * 0.6 / Math.max(1, cutCount));
  const rate = Math.min(1, SAMPLE * 0.4 / Math.max(1, entries.length - cutCount));
  const pick = (i, r) => { let h = Math.imul(i + 1, 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296 < r; };
  let nIn = 0;
  console.log(`${entries.length} decklists · simulating ${Math.round(cutRate * 100)}% of ${cutCount} top-cut decks and ${Math.round(rate * 100)}% of the rest`);
  for (const [ev, place, w, d, l, leader, ids] of entries) {
    if (w + d + l === 0) continue;                       // no-shows and early drops
    const E = M.events[ev], topCut = E[4] || 0, inCut = topCut > 0 && place <= topCut, won = place === 1;
    const heads = String(leader).split(' / ').map(front), headSet = new Set(heads.map(n => n.toLowerCase()));
    const deckCards = [], seenHead = new Set();
    for (const id of ids) {
      const n = M.cards[id], c = cards.get(n.toLowerCase()) || cards.get(low(n));
      if (!c) { missing.set(n, (missing.get(n) || 0) + 1); continue; }
      const isHead = headSet.has(low(n)) && !seenHead.has(low(n)); if (isHead) seenHead.add(low(n));
      deckCards.push({ qty: 1, section: isHead ? 'cmdr' : 'main', card: c, asked: n });
    }
    if (!seenHead.size) continue;
    nRec++; if (inCut) nCut++;
    const key = heads.map(n => n.toLowerCase()).sort().join(' / ');
    const c = cm[key] || (cm[key] = { name: heads.join(' / '), n: 0, cut: 0, win: 0, pw: 0, pn: 0, cutLists: 0, cardN: {} });
    c.n++;
    const k = nIn++;
    if (inCut ? pick(k, cutRate) : pick(k, rate)) {
      P.deck = { id: 'x', cards: deckCards, bracket: 0 };
      P.CB = combosFor(deckCards.map(e => e.card.name));
      let r = null; try { r = await P.scoreDeck({ N: SIMS }); } catch (e) { }
      if (r) {
        scored++; all.push(r.power); if (inCut) cut.push(r.power); if (won) win.push(r.power); c.pw += r.power; c.pn++;
        if (scored % 500 === 0) console.log(`${scored} decks scored (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      }
    }
    if (inCut) {
      c.cut++; c.cutLists++;
      for (const name of new Set(deckCards.filter(e => e.section === 'main').map(e => front(e.card.name)))) {
        c.cardN[name] = (c.cardN[name] || 0) + 1;
      }
    }
    if (won) c.win++;
  }
  const cmdrs = {};
  for (const [k, c] of Object.entries(cm)) {
    const cardsPct = {};
    if (c.cutLists >= 3) for (const [n, v] of Object.entries(c.cardN)) { const pct = Math.round(100 * v / c.cutLists); if (pct >= 50) cardsPct[n] = pct; }
    cmdrs[k] = { name: c.name, n: c.n, cut: c.cut, win: c.win, power: c.pn ? +(c.pw / c.pn).toFixed(2) : null, cards: cardsPct };
  }
  const pct = a => Object.fromEntries(QS.map(p => ['p' + Math.round(p * 100), q(a, p)]));
  const power = { all: pct(all), cut: pct(cut), win: pct(win) };
  // The page rescales its power number so these land on its fixed lines: 9 in 10 tournament decks
  // count as B5 (8.6+), the weakest 2% mark where Fringe starts (8.0), and a top-10% top-cut deck sits at 9.7.
  const bands = { fringe: power.all.p2, b5: power.all.p10, top: power.cut.p90 };
  // ---- every bracket, from reference decks (data/anchors.json: precons + EDHREC average decks) ----
  const anchors = await scoreAnchors(P, cards, combosFor);
  if (anchors) {
    const G = anchors.groups, split = (lo, hi) => bestSplit(lo, hi);
    const t23 = split(G.B2, G.B3), t34 = split(G.B3, G.B4), t45 = split(G.B4, all);
    const pts = [[t23, 4.0], [t34, 5.7], [t45, 8.0], [power.all.p10, 8.6], [power.cut.p90, 9.7]]
      .filter(p => p[0] != null).filter((p, i, a) => a.slice(0, i).every(q => q[0] + 0.15 <= p[0]));   // increasing, not crammed together
    bands.pts = pts.map(p => [+p[0].toFixed(3), p[1]]);
    bands.anchors = anchors.summary;
    console.log('bracket lines (raw → shown):', JSON.stringify(bands.pts));
    for (const [a, b] of [['precon', 'B2'], ['B2', 'B3'], ['B3', 'B4']]) if (G[a] && G[b]) console.log(`separation ${a} < ${b}: ${Math.round(100 * auc(G[a], G[b]))}%`);
    console.log(`separation B4 < tournament: ${Math.round(100 * auc(G.B4, all))}%`);
  }
  const out = { v: 1, source: 'TopDeck.gg', updated: (M.built || Date.now() / 1000) * 1000, days: M.days, minPlayers: M.minPlayers,
    events: M.events.length, decks: scored, sims: SIMS, cutRate: nRec ? +(nCut / nRec).toFixed(4) : 0, power, bands, cmdrs };
  fs.mkdirSync('data', { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`scored ${scored} decks in ${((Date.now() - t0) / 1000).toFixed(0)}s · ${Object.keys(cmdrs).length} commanders · top-cut rate ${(out.cutRate * 100).toFixed(1)}%`);
  console.log('power', JSON.stringify(power), 'bands', JSON.stringify(bands));
  const top = [...missing].sort((a, b) => b[1] - a[1]).slice(0, 15);
  if (top.length) console.log(`cards not found (${missing.size}):`, top.map(([n, v]) => `${n} ×${v}`).join(', '));
}
// ---- reference decks for Brackets 1-4 ----
async function scoreAnchors(P, cards, combosFor) {
  const src = process.env.ANCHORS || 'data/anchors.json';
  if (!fs.existsSync(src)) { console.log('no anchors file; bracket lines from cEDH only'); return null; }
  const A = JSON.parse(fs.readFileSync(src, 'utf8')), groups = {};
  for (const d of A.decks) {
    const deckCards = [];
    for (const i of d.cmdr) { const c = cards.get(A.cards[i].toLowerCase()) || cards.get(low(A.cards[i])); if (c) deckCards.push({ qty: 1, section: 'cmdr', card: c }); }
    if (!deckCards.length) continue;
    for (const i of d.main) { const c = cards.get(A.cards[i].toLowerCase()) || cards.get(low(A.cards[i])); if (c) deckCards.push({ qty: 1, section: 'main', card: c }); }
    P.deck = { id: 'x', cards: deckCards, bracket: 0 };
    P.CB = combosFor(deckCards.map(e => e.card.name));
    let r = null; try { r = await P.scoreDeck({ N: SIMS }); } catch (e) { }
    if (r) (groups[d.src === 'precon' ? 'precon' : 'B' + d.b] ||= []).push(r.power);
  }
  const summary = Object.fromEntries(Object.entries(groups).map(([g, a]) => [g, { n: a.length, p25: q(a, 0.25), p50: q(a, 0.5), p75: q(a, 0.75) }]));
  console.log('anchor decks scored:', JSON.stringify(summary));
  return { groups, summary };
}
// the raw score that best tells two groups apart (lower group below, higher group at or above)
function bestSplit(lo, hi) {
  if (!lo?.length || !hi?.length) return null;
  const cand = [...new Set([...lo, ...hi])].sort((a, b) => a - b);
  let best = null, bs = -1;
  for (const t of cand) { const s = lo.filter(x => x < t).length / lo.length + hi.filter(x => x >= t).length / hi.length; if (s > bs) { bs = s; best = t; } }
  return best;
}
function auc(lo, hi) { let w = 0, n = 0; for (const a of lo) for (const b of hi) { n++; w += b > a ? 1 : b === a ? 0.5 : 0; } return n ? w / n : 0.5; }

main().catch(e => { console.error(e); process.exit(1); });
