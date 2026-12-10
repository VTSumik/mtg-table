import fs from 'node:fs';
import path from 'node:path';

const IN = process.env.META_IN || 'data/meta.json';
const OUT = process.env.CEDH_OUT || 'data/cedh';
const SHARD = 60;
const MAX = +(process.env.CEDH_MAX || 4000);

const raw = JSON.parse(fs.readFileSync(IN, 'utf8'));
const { cards, events, entries } = raw;
const nth = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

const picked = entries
  .map(e => ({ e, ev: events[e[0]] }))
  .filter(x => x.ev && x.e[5] && Array.isArray(x.e[6]) && x.e[6].length >= 90)
  .sort((a, b) => (b.ev[2] || 0) - (a.ev[2] || 0) || a.e[1] - b.e[1])
  .slice(0, MAX);

const used = new Map(), dict = [];
const idOf = i => { if (!used.has(i)) { used.set(i, dict.length); dict.push(cards[i]); } return used.get(i); };

const index = [], shards = [];
picked.forEach((x, n) => {
  const [evIx, place, w, d, l, leader, ids] = x.e;
  const [tid, tname, start, size, cut] = x.ev;
  const cmdrs = String(leader).split(' / ').map(s => s.trim()).filter(Boolean);
  const counts = new Map();
  ids.forEach(i => { const k = idOf(i); counts.set(k, (counts.get(k) || 0) + 1); });
  const cm = new Set(cmdrs.map(c => c.toLowerCase()));
  const list = [...counts].map(([k, q]) => cm.has(dict[k].toLowerCase()) ? [k, q, 1] : [k, q]);
  const s = Math.floor(n / SHARD);
  (shards[s] = shards[s] || []).push(list);
  index.push([cmdrs, tname || 'Tournament', tid || '', start || 0, place, size || 0, cut || 0, w || 0, d || 0, l || 0, s, n % SHARD]);
});

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: 1, source: 'TopDeck.gg', built: raw.built || Math.floor(Date.now() / 1000), decks: index }));
fs.writeFileSync(path.join(OUT, 'cards.json'), JSON.stringify(dict));
shards.forEach((s, i) => fs.writeFileSync(path.join(OUT, 's' + i + '.json'), JSON.stringify(s)));
console.log(`cEDH lists: ${index.length} decks, ${dict.length} cards, ${shards.length} shards, top: ${index.slice(0, 3).map(r => r[0].join(' / ') + ' ' + nth(r[4])).join('; ')}`);
