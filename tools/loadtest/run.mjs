import fs from 'node:fs';
import { fork } from 'node:child_process';

const E = process.env, num = (v, d) => v != null && v !== '' && isFinite(+v) ? +v : d;
const base = (E.GAME_URL || 'https://noctem-game.noctem.workers.dev').replace(/\/$/, '');
const key = E.LOADTEST_KEY || '', pool = E.POOL || 'load', size = E.SIZE || '', fleet = E.FLEET || '', cap = num(E.CAP, 0);
const steps = (E.STEPS || '5,10,20,40').split(',').map(x => parseInt(x, 10)).filter(x => x > 0);
const hold = num(E.HOLD, 600), per = num(E.PER, 8), limit = num(E.LIMIT, 300);
const pace = (E.PACE || '1500,3500').split(',').map(Number), turns = num(E.TURNS, 10), casts = num(E.CASTS, 3);
const heavy = Math.min(1, Math.max(0, num(E.HEAVY, 0) / 100)), heavyTurns = num(E.HEAVY_TURNS, 25);
const ai = Math.min(1, Math.max(0, num(E.AI, 0) / 100)), aiLevel = ['VeryEasy', 'Easy', 'Medium', 'Hard', 'VeryHard'].includes(E.AI_LEVEL) ? E.AI_LEVEL : 'Medium';
const local = /^wss?:\/\/|^http:\/\/(127\.0\.0\.1|localhost)/.test(base) && !key;
if (!local && key.length < 32) { console.error('LOADTEST_KEY is missing or too short. Add it as a repository secret.'); process.exit(2); }
const q = (fleet ? '?fleet=' + encodeURIComponent(fleet) : '?pool=' + encodeURIComponent(pool)) + (size ? '&size=' + encodeURIComponent(size) : '');
const headers = key ? { 'x-noctem-key': key } : {};
const format = JSON.parse(fs.readFileSync(new URL('./format.json', import.meta.url), 'utf8'));
const seats = Math.min(6, Math.max(2, num(E.SEATS, 2)));
const cfg = { seats, url: base.replace(/^http/, 'ws') + '/ws' + (local ? '' : q), place: fleet && !local ? base + '/place' + q + (cap ? '&cap=' + cap : '') + '&seats=' + seats : null, headers, pace, turns, casts, format, heavy, heavyTurns, ai, aiLevel };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
const f = v => v == null ? 'no data' : v < 10 ? v.toFixed(1) : String(Math.round(v));
const door = async path => { if (local) return null; try { const r = await fetch(base + (fleet && path === '/stats' ? '/fleet' : path) + q, { headers, signal: AbortSignal.timeout(20000) }), j = await r.json(); if (!fleet || path !== '/stats' || !j.pools) return j; const on = j.pools.filter(p => p.running || p.open); return { open: on.reduce((a, p) => a + (p.open || 0), 0), messages: on.reduce((a, p) => a + (p.messages || 0), 0), kb: on.reduce((a, p) => a + (p.kb || 0), 0), up: on.length ? Math.min(...on.map(p => p.up || 0)) : 0, size: (on[0] || {}).size || null, inside: on.filter(p => p.inside).map(p => ({ pool: p.pool, ...p.inside })), pools: on.map(p => p.pool + ' ' + p.open) }; } catch (e) { return { error: String(e.message || e) }; } };

const kids = [], need = Math.ceil(Math.max(...steps) / per);
let acc = { s: {}, c: {} }, live = [], lag = [];
for (let i = 0; i < need; i++) {
  const k = fork(new URL('./worker.mjs', import.meta.url), { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  k.send({ cfg });
  k.on('message', m => { for (const n in m.s) (acc.s[n] || (acc.s[n] = [])).push(...m.s[n]); for (const n in m.c) acc.c[n] = (acc.c[n] || 0) + m.c[n]; live[i] = m.live; lag[i] = m.lag; });
  kids.push(k);
}
const spread = n => kids.forEach((k, i) => k.send({ target: Math.floor(n / kids.length) + (i < n % kids.length ? 1 : 0) }));
const out = { started: new Date().toISOString(), base, pool, size: size || 'default', hold, pace, turns, limit, steps: [] };
const lines = [];
const say = s => { console.log(s); lines.push(s); };

say('# Load test');
say('');
if (seats > 2) say('Each game has ' + seats + ' players.');
if (ai) say(Math.round(ai * 100) + ' percent of games are one bot against ' + (seats - 1) + ' server AI' + (seats > 2 ? 's' : '') + ' on ' + aiLevel + '; the rest are all bots. Round trips are reported separately so the AI load on the human games shows.');
if (fleet) say('Spread test: fleet "' + fleet + '"' + (cap ? ', each server takes ' + cap + ' connections before the next one is used' : '') + '.');
say('Server: ' + base + ', test pool "' + pool + '", size ' + (size || 'the live default') + '. Each step holds for ' + hold + ' seconds. Bots act every ' + pace[0] / 1000 + ' to ' + pace[1] / 1000 + ' seconds and concede after turn ' + turns + '.' + (heavy ? ' ' + Math.round(heavy * 100) + ' percent of games use the heavy decks (Balthor, Scute Swarm landfall, landfall mill), which run to turn ' + heavyTurns + ', cast more and activate abilities.' : ''));
say('');
let before = await door('/stats'), knee = null;
for (const n of steps) {
  spread(n);
  const warm = Math.min(90, Math.max(20, hold / 4));
  const cw = { ...acc.c };
  await sleep(warm * 1000);
  acc = { s: {}, c: acc.c }; const c0 = { ...acc.c }, t0 = Date.now(); let lagMax = 0, liveMin = Infinity;
  const end = t0 + Math.max(10, hold - warm) * 1000;
  while (Date.now() < end) { await sleep(2000); lagMax = Math.max(lagMax, ...lag.filter(Boolean).map(x => x.max)); liveMin = Math.min(liveMin, live.reduce((a, b) => a + (b || 0), 0)); }
  const secs = (Date.now() - t0) / 1000, S = acc.s, C = {}; for (const k in acc.c) { const v = acc.c[k] - (c0[k] || 0); if (v) C[k] = v; }
  const st = {}; for (const k in S) { const a = S[k].slice().sort((x, y) => x - y); st[k] = { n: a.length, p50: pct(a, .5), p95: pct(a, .95), p99: pct(a, .99), max: a[a.length - 1] ?? null }; }
  const now = await door('/stats'), relay = now && before && now.messages != null && before.messages != null && now.up >= before.up ? { perSec: Math.round((now.messages - before.messages) / (secs + warm) * 10) / 10, kbPerSec: Math.round((now.kb - before.kb) / (secs + warm)) } : null; before = now;
  const step = { games: n, seconds: Math.round(secs), stats: st, counts: C, lagMax, liveMin: isFinite(liveMin) ? liveMin : 0, door: now, relay }; out.steps.push(step);
  const A = st.tripAi || {}, AV = st.srvAi || {};
  const T = st.trip || {}, V = st.srv || {}, P = st.ping || {}, U = st.unpack || {}, J = st.json || {}, W = st.wire || {};
  say('## ' + n + ' games (' + n * seats + ' bots)');
  say('');
  say('Moves: ' + (C.moves || 0) + ' in all-bot games' + (ai ? ' and ' + (C.movesAi || 0) + ' by bots in AI games' : '') + ' in ' + Math.round(secs) + ' seconds. Games running at the lowest point: ' + step.liveMin + ' of ' + n + '.');
  say('');
  say('Round trip: typical ' + f(T.p50) + ' ms, slowest 5 percent ' + f(T.p95) + ' ms, slowest 1 percent ' + f(T.p99) + ' ms, worst ' + f(T.max) + ' ms.');
  say('');
  if (ai) { say(''); say('Bots in AI games, round trip: typical ' + f(A.p50) + ' ms, slowest 5 percent ' + f(A.p95) + ' ms, worst ' + f(A.max) + ' ms. Server work: typical ' + f(AV.p50) + ' ms, slowest 5 percent ' + f(AV.p95) + ' ms.'); }
  say('');
  say('Server work: typical ' + f(V.p50) + ' ms, slowest 5 percent ' + f(V.p95) + ' ms, worst ' + f(V.max) + ' ms. Network ping: typical ' + f(P.p50) + ' ms, slowest 5 percent ' + f(P.p95) + ' ms. Unpack: typical ' + f(U.p50) + ' ms.');
  say('');
  say('Message size: typical ' + f(W.p50) + ' KB arriving and ' + f(J.p50) + ' KB opened, largest ' + f(J.max) + ' KB opened.');
  say('');
  const bad = Object.entries(C).filter(([k]) => !/^(moves|movesAi|AI games created|games created|heavy games created|games joined|games ended|bot ended: finished|placed on .*)$/.test(k)).sort((a, b) => b[1] - a[1]);
  say(bad.length ? 'Problems: ' + bad.map(([k, v]) => k + ' ×' + v).join('; ') + '.' : 'Problems: none.');
  say('');
  const whole = k => (acc.c[k] || 0) - (cw[k] || 0);
  say('Games created ' + whole('games created') + ', joined by every player ' + Math.floor(whole('games joined') / seats) + ', ended ' + whole('games ended') + ', counting the warm-up. Time to start a game: typical ' + f((st.start || {}).p50) + ' ms, slowest 5 percent ' + f((st.start || {}).p95) + ' ms.' + (st.rejoin ? ' Time to get back in after a drop: typical ' + f(st.rejoin.p50) + ' ms, worst ' + f(st.rejoin.max) + ' ms.' : ''));
  say('');
  if (now && now.pools) say('Servers in use and their open connections: ' + (now.pools.join(', ') || 'none') + '.');
  const ins = now && (Array.isArray(now.inside) ? now.inside : now.inside ? [now.inside] : []);
  for (const x of ins || []) {
    const L = (o, w) => o && o.jobs ? o.jobs + ' ' + w + ', waited for a slot ' + o.wait_ms + ' ms on average (worst ' + o.wait_max_ms + '), ran ' + o.run_ms + ' ms on average (worst ' + o.run_max_ms + ')' : 'none';
    say('Inside the server' + (x.pool ? ' ' + x.pool : '') + ': game slots ' + x.slots_busy_pct + ' percent busy (' + x.cpu_slots + ' slots, AI may use ' + x.ai_slots + '). ' + (x.games || 0) + ' games, ' + (x.games_with_players || 0) + ' with a player connected.');
    say('Players\' work: ' + L(x.players, 'jobs') + '. AI: ' + L(x.ai, 'decisions') + '.');
    for (const w of (x.slow_ai || []).slice(0, 5)) say('Slow AI decision: ' + (w.ms / 1000).toFixed(1) + ' s on turn ' + w.turn + ' (' + w.phase + ', ' + w.players + ' players, ' + w.permanents + ' permanents, ' + w.stack + ' on the stack), waiting for: ' + String(w.waiting || '').slice(0, 220));
    say('Saves: ' + L(x.save, 'saves') + (x.save_write && x.save_write.jobs ? ', writing ' + x.save_write.run_ms + ' ms on average' : '') + '. Copying saves out: ' + (x.copy_out && x.copy_out.jobs ? x.copy_out.jobs + ' copies, ' + x.copy_out.run_ms + ' ms on average, ' + x.copy_out.kb + ' KB, ' + x.copy_out_core_pct + ' percent of a core' : 'none') + '.');
  }
  if (now && !now.error) say('Front door: ' + now.open + ' connections open, up ' + now.up + ' seconds, server size ' + (now.size || 'unknown') + (relay ? ', relaying ' + relay.perSec + ' messages and ' + relay.kbPerSec + ' KB per second' : '') + '.'); else if (now) say('Front door stats could not be read: ' + now.error + '.');
  say('');
  say('Bot machine: worst stall ' + lagMax + ' ms' + (lagMax > 150 ? '. That is high enough to distort the numbers in this step; the bots, not the server, may be the limit here.' : ', which is fine.'));
  say('');
  if (knee == null && T.p95 != null && T.p95 > limit) knee = n;
  if (T.n === 0 || (C['closed before the game started, code 403'] || 0) + (C['refused at the door: 403'] || 0) > 0 && !(C.moves > 0)) { say('Stopping early: the bots could not play. Check the key and the server.'); break; }
}
say('## Result');
say('');
const ok = out.steps.filter(s => s.stats.trip && s.stats.trip.p95 != null && s.stats.trip.p95 <= limit).map(s => s.games);
say(knee != null ? 'The slowest 5 percent of moves first went over ' + limit + ' ms at ' + knee + ' games. The largest step that stayed under it was ' + (ok.length ? Math.max(...ok) + ' games (' + Math.max(...ok) * seats + ' players)' : 'none') + '.' : ok.length ? 'Every step stayed under ' + limit + ' ms for the slowest 5 percent of moves. The largest step tested was ' + Math.max(...ok) + ' games (' + Math.max(...ok) * seats + ' players); the real limit is higher than this run reached.' : 'No step produced usable round trip numbers.');
out.knee = knee;
for (const k of kids) k.send({ stop: true });
await sleep(6000);
if (!fleet && !local) { const slow = await door('/slow'); if (slow && slow.ms) { fs.writeFileSync('loadtest-slow.json', JSON.stringify(slow)); say('The slowest AI decision (' + (slow.ms / 1000).toFixed(1) + ' s) was saved with its game for replay.'); } }
const stopped = await door('/stop');
say('');
say(stopped && stopped.ok ? 'The test server was shut down.' : local ? '' : 'The test server could not be shut down from here; it will sleep by itself after 15 minutes.');
fs.writeFileSync('loadtest-report.md', lines.join('\n') + '\n');
fs.writeFileSync('loadtest-results.json', JSON.stringify(out));
if (E.GITHUB_STEP_SUMMARY) fs.appendFileSync(E.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
for (const k of kids) try { k.kill(); } catch (e) { }
process.exit(0);
