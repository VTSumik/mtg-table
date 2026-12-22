import fs from 'node:fs';
import path from 'node:path';

const DIR = process.env.CEDH_OUT || 'data/cedh';
const MIN = 20;
const src = fs.readFileSync(new URL('./power.js', import.meta.url), 'utf8').split('const rolesOf=')[0];
const guessRoles0 = new Function(src + '\nreturn guessRoles0;')();
const isLand = c => /land/i.test((c?.type || '').split('//')[0]);
const K = ['ramp', 'draw', 'removal', 'wipe', 'tutor', 'counter', 'protect', 'land'];

const dict = JSON.parse(fs.readFileSync(path.join(DIR, 'cards.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')).decks;

const ora = new Map();
const names = [...new Set(dict)];
for (let i = 0; i < names.length; i += 75) {
  const chunk = names.slice(i, i + 75);
  let d = null;
  for (let t = 0; t < 4 && !d; t++) {
    try {
      const r = await fetch('https://api.scryfall.com/cards/collection', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'NoctemTabletop/1.0' }, body: JSON.stringify({ identifiers: chunk.map(n => ({ name: n.split(' // ')[0] })) }) });
      if (r.ok) d = await r.json(); else await new Promise(s => setTimeout(s, 1500));
    } catch (e) { await new Promise(s => setTimeout(s, 1500)); }
  }
  for (const c of d?.data || []) {
    const oracle = c.oracle_text || (c.card_faces || []).map(f => f.oracle_text || '').join(' // ');
    const rec = { oracle, type: c.type_line || '' };
    ora.set(c.name.toLowerCase(), rec); ora.set(c.name.split(' // ')[0].toLowerCase(), rec);
  }
  await new Promise(s => setTimeout(s, 120));
}
let TAG = null;
try { TAG = JSON.parse(fs.readFileSync(process.env.ROLES_IN || 'data/roles.json', 'utf8')).r; } catch (e) { }
const BIT = { ramp: 1, draw: 2, removal: 4, wipe: 8, tutor: 16, counter: 32, protect: 64 };
const memo = new Map();
const rolesFor = n => {
  if (memo.has(n)) return memo.get(n);
  const o = ora.get(n.toLowerCase()) || ora.get(n.split(' // ')[0].toLowerCase());
  let r = null;
  if (o) {
    if (TAG) { const l = n.toLowerCase(), m = (TAG[l] ?? TAG[l.split(' // ')[0]] ?? 0) | 0; r = Object.keys(BIT).filter(k => m & BIT[k]); }
    else r = guessRoles0(o);
    if (isLand(o)) r.push('land');
  }
  memo.set(n, r); return r;
};

const shards = {}, rows = [];
for (const d of index) {
  const [cmdrs, , , , place, , cut, , , , s, k] = d;
  shards[s] = shards[s] || JSON.parse(fs.readFileSync(path.join(DIR, `s${s}.json`), 'utf8'));
  const list = shards[s][k];
  const cnt = Object.fromEntries(K.map(x => [x, 0]));
  let known = 0, tot = 0;
  for (const [ci, q] of list) { tot += q; const r = rolesFor(dict[ci]); if (!r) continue; known += q; for (const x of r) cnt[x] += q; }
  if (known < tot * 0.97) continue;
  rows.push({ key: cmdrs.map(c => c.toLowerCase()).sort().join(' / '), name: cmdrs.join(' / '), top: !!(cut && place && place <= cut), cnt });
}

const pct = (a, p) => { const b = a.slice().sort((x, y) => x - y); const i = (b.length - 1) * p, lo = Math.floor(i); return b[lo] + (b[Math.ceil(i)] - b[lo]) * (i - lo); };
const sum = set => Object.fromEntries(K.map(x => { const a = set.map(r => r.cnt[x]); return [x, [Math.round(pct(a, .25)), Math.round(pct(a, .5)), Math.round(pct(a, .75))]]; }));

const by = new Map();
rows.forEach(r => { if (!by.has(r.key)) by.set(r.key, { name: r.name, rows: [] }); by.get(r.key).rows.push(r); });
const cmdrs = {};
for (const [key, v] of by) if (v.rows.length >= MIN) cmdrs[key] = { name: v.name, n: v.rows.length, r: sum(v.rows) };

const out = { v: 1, source: 'TopDeck.gg', roles: TAG ? 'Scryfall Tagger' : 'rules text', built: Math.floor(Date.now() / 1000), min: MIN, n: rows.length, all: sum(rows), top: sum(rows.filter(r => r.top)), topN: rows.filter(r => r.top).length, cmdrs };
fs.writeFileSync(path.join(DIR, 'roles.json'), JSON.stringify(out));
console.log(`role ranges from ${rows.length} lists, ${Object.keys(cmdrs).length} commanders with ${MIN}+ lists`);
