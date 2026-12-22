import fs from 'node:fs';

const OUT = process.env.ROLES_OUT || 'data/roles.json';
const UA = { 'User-Agent': 'NoctemTabletop/1.0 (table.noctem.cc)', Accept: 'application/json' };
const TAGS = ['ramp', 'ritual', 'draw', 'draw-engine', 'repeatable-draw', 'cantrip', 'card-advantage', 'spot-removal', 'sweeper', 'tutor', 'counterspell', 'protection', 'gives-hexproof', 'gives-indestructible', 'gives-protection', 'phasing'];
const BIT = { ramp: 1, draw: 2, removal: 4, wipe: 8, tutor: 16, counter: 32, protect: 64 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function search(q) {
  const cards = [];
  let url = 'https://api.scryfall.com/cards/search?' + new URLSearchParams({ q: q + ' -is:funny game:paper', unique: 'cards' });
  while (url) {
    let d = null;
    for (let t = 0; t < 8 && !d; t++) {
      try { const r = await fetch(url, { headers: UA }); if (r.ok) d = await r.json(); else if (r.status === 404) return cards; else { console.log(`retry ${r.status}`); await sleep(2000 * (t + 1)); } } catch (e) { console.log('retry ' + e.message); await sleep(2000 * (t + 1)); }
    }
    if (!d) throw new Error('Scryfall search failed: ' + q);
    cards.push(...d.data);
    url = d.has_more ? d.next_page : null;
    await sleep(150);
  }
  return cards;
}

const has = new Map(), card = new Map();
for (const tag of TAGS) {
  const list = await search('otag:' + tag);
  for (const c of list) { card.set(c.name, c); if (!has.has(c.name)) has.set(c.name, new Set()); has.get(c.name).add(tag); }
  console.log(`otag:${tag} ${list.length}`);
}

const frontType = c => (c.card_faces?.[0]?.type_line || c.type_line || '').split('//')[0];
const oracleOf = c => (c.oracle_text || (c.card_faces || []).map(f => f.oracle_text || '').join('\n')).toLowerCase();
const r = {};
let n = 0;
for (const [name, t] of has) {
  const c = card.get(name), land = /land/i.test(frontType(c)), o = oracleOf(c);
  let m = 0;
  if ((t.has('ramp') || t.has('ritual')) && !land) m |= BIT.ramp;
  const engine = t.has('card-advantage') && /(pay \d+ life: exile the top card|at the beginning of your [^.]{0,40}(draw|into your hand)|whenever [^.]{0,80}(draw a card|into your hand))/.test(o);
  if ((t.has('draw') || t.has('draw-engine') || t.has('repeatable-draw') || engine) && !t.has('cantrip')) m |= BIT.draw;
  if (t.has('spot-removal')) m |= BIT.removal;
  if (t.has('sweeper')) m |= BIT.wipe;
  if (t.has('tutor') && !t.has('ramp') && !land) m |= BIT.tutor;
  if (t.has('counterspell')) m |= BIT.counter;
  if (t.has('protection') || t.has('gives-hexproof') || t.has('gives-indestructible') || t.has('gives-protection') || t.has('phasing')) m |= BIT.protect;
  if (!m) continue;
  r[name.toLowerCase()] = m;
  const f = name.split(' // ')[0].toLowerCase();
  if (f !== name.toLowerCase() && !(f in r)) r[f] = m;
  n++;
}
fs.mkdirSync(OUT.split('/').slice(0, -1).join('/') || '.', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ v: 1, source: 'Scryfall Tagger', built: Math.floor(Date.now() / 1000), bits: BIT, r }));
console.log(`roles for ${n} cards`);
