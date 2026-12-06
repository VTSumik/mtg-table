// Scores every tournament decklist in data/meta.json with the deck page's own calculator
// (tools/power.js) and writes data/meta-summary.json, the small file the deck page loads:
//   cmdrs:  per commander pairing — entries, top cuts, wins, average power, and how often each
//           card shows up in its top-cut lists (percent)
//   power:  where the field, top-cut decks and winners land on the power scale (percentiles)
//   bands:  the B5 line taken from those percentiles
// Runs on GitHub Actions after tools/fetch_meta.py. Data provided by TopDeck.gg.
//
// Card text: Scryfall's oracle-cards bulk file (CARDS=scryfall, the default; it's downloaded),
// or phase's card-data.json (CARDS=/path/to/card-data.json) for offline testing.
// Combos: engine/combos.json from the live site (COMBOS=url or path).
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

const RAW = process.env.META_IN || 'data/meta.json';
const OUT = process.env.META_SUMMARY || 'data/meta-summary.json';
const SIMS = +(process.env.SIMS || 300);            // games simulated per deck (the page uses 1,500)
const LIMIT = +(process.env.LIMIT || 0);            // score only the first N decks (testing)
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
  const mc = p.mana_cost?.type === 'Cost' ? (p.mana_cost.generic ? `{${p.mana_cost.generic}}` : '') + p.mana_cost.shards.map(s => `{${COLOR[s] || 'C'}}`).join('') : '';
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
  try { P.CB = await getJSON(COMBOS); console.log(`combos: ${P.CB.combos?.length ?? 0}`); } catch (e) { console.log('no combo list:', e.message); }
  const missing = new Map(), cm = {}, all = [], cut = [], win = [];
  let scored = 0, nRec = 0, nCut = 0, t0 = Date.now();
  const entries = LIMIT ? M.entries.slice(0, LIMIT) : M.entries;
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
    P.deck = { id: 'x', cards: deckCards, bracket: 0 };
    let r; try { r = await P.scoreDeck({ N: SIMS }); } catch (e) { continue; }
    scored++; nRec++; if (inCut) nCut++;
    all.push(r.power); if (inCut) cut.push(r.power); if (won) win.push(r.power);
    const key = heads.map(n => n.toLowerCase()).sort().join(' / ');
    const c = cm[key] || (cm[key] = { name: heads.join(' / '), n: 0, cut: 0, win: 0, pw: 0, cutLists: 0, cardN: {} });
    c.n++; c.pw += r.power;
    if (inCut) {
      c.cut++; c.cutLists++;
      for (const name of new Set(deckCards.filter(e => e.section === 'main').map(e => front(e.card.name)))) {
        c.cardN[name] = (c.cardN[name] || 0) + 1;
      }
    }
    if (won) c.win++;
    if (scored % 500 === 0) console.log(`${scored} decks scored (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  const cmdrs = {};
  for (const [k, c] of Object.entries(cm)) {
    const cardsPct = {};
    if (c.cutLists >= 3) for (const [n, v] of Object.entries(c.cardN)) { const pct = Math.round(100 * v / c.cutLists); if (pct >= 50) cardsPct[n] = pct; }
    cmdrs[k] = { name: c.name, n: c.n, cut: c.cut, win: c.win, power: +(c.pw / c.n).toFixed(2), cards: cardsPct };
  }
  const pct = a => Object.fromEntries(QS.map(p => ['p' + Math.round(p * 100), q(a, p)]));
  const power = { all: pct(all), cut: pct(cut), win: pct(win) };
  // The page rescales its power number so these land on its fixed lines: 9 in 10 tournament decks
  // count as B5 (8.6+), the weakest 2% mark where Fringe starts (8.0), and a top-10% top-cut deck sits at 9.7.
  const bands = { fringe: power.all.p2, b5: power.all.p10, top: power.cut.p90 };
  const out = { v: 1, source: 'TopDeck.gg', updated: (M.built || Date.now() / 1000) * 1000, days: M.days, minPlayers: M.minPlayers,
    events: M.events.length, decks: scored, sims: SIMS, cutRate: nRec ? +(nCut / nRec).toFixed(4) : 0, power, bands, cmdrs };
  fs.mkdirSync('data', { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`scored ${scored} decks in ${((Date.now() - t0) / 1000).toFixed(0)}s · ${Object.keys(cmdrs).length} commanders · top-cut rate ${(out.cutRate * 100).toFixed(1)}%`);
  console.log('power', JSON.stringify(power), 'bands', JSON.stringify(bands));
  const top = [...missing].sort((a, b) => b[1] - a[1]).slice(0, 15);
  if (top.length) console.log(`cards not found (${missing.size}):`, top.map(([n, v]) => `${n} ×${v}`).join(', '));
}
main().catch(e => { console.error(e); process.exit(1); });
