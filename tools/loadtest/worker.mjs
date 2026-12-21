import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { Bot, Stats } from './bot.mjs';

const decks = JSON.parse(fs.readFileSync(new URL('./decks.json', import.meta.url), 'utf8'));
const stats = new Stats(), games = new Set();
let cfg = null, target = 0, seq = 0, placing = 0, fails = [], pauseTo = 0, lagMax = 0, lagSum = 0, lagN = 0, stopping = false;
const light = decks.filter(d => !d.heavy), heavy = decks.filter(d => d.heavy);
const pick = h => { const a = h && heavy.length ? heavy : light; return a[Math.floor(Math.random() * a.length)]; };

async function start() {
  let url = cfg.url, want = null;
  const vsAi = Math.random() < (cfg.ai || 0), aiN = vsAi ? (cfg.seats || 2) - 1 : 0;
  if (aiN) url += (url.includes('?') ? '&' : '?') + 'ai=' + aiN;
  if (cfg.place) {
    placing++;
    try { const r = await fetch(cfg.place + '&ai=' + aiN, { headers: cfg.headers, signal: AbortSignal.timeout(20000) }), j = await r.json(); if (/^[A-Z0-9]{6}$/.test(j && j.code || '')) { want = j.code; stats.count('placed on ' + j.pool); } } catch (e) { }
    placing--;
    if (!want) { stats.count('placement failed'); return; }
    url += '&g=' + want;
  }
  const id = process.pid + '-' + (++seq), g = { id, bots: [], ended: 0, born: performance.now(), ai: vsAi }, hv = Math.random() < (cfg.heavy || 0);
  if (vsAi) stats.count('AI games created');
  if (hv) stats.count('heavy games created');
  const aiSeats = vsAi ? Array.from({ length: (cfg.seats || 2) - 1 }, (_, i) => { const d = pick(hv); return { seatIndex: i + 1, difficulty: cfg.aiLevel || 'Medium', deckName: null, deck: { type: 'DeckList', data: { main_deck: d.main, sideboard: [], commander: d.commander || [] } } }; }) : null;
  const mk = (host, code) => new Bot({ url, tag: vsAi ? 'Ai' : '', ai: host ? aiSeats : null, want: host ? want : null, seats: cfg.seats, headers: cfg.headers, name: 'bot ' + id + (host ? 'a' : 'b'), deck: pick(hv), host, code, pace: cfg.pace, maxTurns: hv ? cfg.heavyTurns : cfg.turns, maxCasts: hv ? 8 : cfg.casts, maxActs: hv ? 2 : 0, format: cfg.format, stats, onEnd: why => { stats.count('bot ended: ' + why); if (why === 'failed' || why === 'stuck' || why === 'lost') { const t = performance.now(); fails.push(t); fails = fails.filter(x => t - x < 10000); if (fails.length >= 4 && t > pauseTo) { pauseTo = t + 5000; stats.count('paused new games after failures'); } } if (++g.ended >= g.bots.length) { games.delete(g); stats.count('games ended'); } else for (const b of g.bots) if (!b.gone) setTimeout(() => b.end('finished'), 4000); } });
  const a = mk(true, null);
  a.onCode = code => { if (a.gone || vsAi) return; for (let n = 1; n < (cfg.seats || 2); n++) { const b = mk(false, code); b.name += n; g.bots.push(b); b.open(); } };
  g.bots.push(a); games.add(g); stats.count('games created'); a.open();
}
setInterval(() => {
  if (!cfg || stopping) return;
  const now = performance.now();
  if (games.size + placing < target && now >= pauseTo) start();
  for (const g of games) {
    const last = Math.max(...g.bots.map(b => b.lastMsg));
    if (now - last > (g.ai ? 150000 : 45000)) { stats.count('stuck games'); for (const b of g.bots) b.end('stuck'); games.delete(g); }
  }
}, 400);
let tick = performance.now();
setInterval(() => { const n = performance.now(), lag = Math.max(0, n - tick - 100); tick = n; lagMax = Math.max(lagMax, lag); lagSum += lag; lagN++; }, 100);
setInterval(() => { if (!process.send) return; const o = stats.take(); o.live = games.size; o.lag = { max: Math.round(lagMax), avg: lagN ? Math.round(lagSum / lagN * 10) / 10 : 0 }; lagMax = 0; lagSum = 0; lagN = 0; process.send(o); }, 2000);
process.on('message', m => {
  if (m.cfg) cfg = m.cfg;
  if (m.target != null) target = m.target;
  if (m.stop) { stopping = true; for (const g of games) for (const b of g.bots) { b.over = true; b.send('Concede'); } setTimeout(() => process.exit(0), 4000); }
});
