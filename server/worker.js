import { DurableObject } from 'cloudflare:workers';

const PORT = 9374;
const IDLE_MS = 15 * 60 * 1000;
const SIZE = 'standard-4';
const TEST_SIZES = ['standard-1', 'standard-2', 'standard-3', 'standard-4'];
const POOLS = 12;
const CAP = 160;
const AI_WEIGHT = 8;
const WARM_AT = 0.7;
const HOLD_MS = 30000;
const SAVE_MS = 15000;
const SAVE_DELAY = '15';
const RESTORE_WAIT = '120';
const KEEP_S = 24 * 3600;
const PART = 1000000;
const BATCH = 8000000;
const tagOf = v => v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v);
const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const ORIGIN_OK = /^https:\/\/((table|www)\.noctem\.cc|noctem\.cc|(www\.)?noctemstudios\.com|([a-z0-9-]+\.)?noctem-tabletop\.pages\.dev)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
async function overLimit(env, name, key) {
  const rl = env[name];
  if (!rl) return false;
  try { return !(await rl.limit({ key })).success; } catch (e) { return false; }
}
const poolNames = base => Array.from({ length: POOLS }, (_, i) => base ? base + '-' + i : i ? 'g' + i : 'main');
const checkChar = s => { let t = 7; for (let i = 0; i < s.length; i++) t += (ALPH.indexOf(s[i]) + 1) * [3, 5, 7, 11, 13][i % 5]; return ALPH[t % 36]; };
const mintCode = i => { const r = crypto.getRandomValues(new Uint8Array(4)); let s = ALPH[i]; for (let n = 0; n < 4; n++) s += ALPH[r[n] % 36]; return s + checkChar(s); };
const poolIndex = code => { if (!/^[A-Z0-9]{6}$/.test(code || '')) return -1; if (checkChar(code.slice(0, 5)) !== code[5]) return -1; const i = ALPH.indexOf(code[0]); return i < POOLS ? i : -1; };

export class GameServer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.born = Date.now();
    this.open = 0;
    this.seen = 0;
    this.msgs = 0;
    this.bytes = 0;
    this.lapM = 0;
    this.lapB = 0;
    this.lapT = Date.now();
    this.size = null;
    this.holds = [];
    this.aiLoad = 0;
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS saves (code TEXT NOT NULL, part INTEGER NOT NULL, updated INTEGER NOT NULL, gz TEXT NOT NULL, PRIMARY KEY (code, part))');
    if (ctx.container && ctx.container.running) void ctx.blockConcurrencyWhile(() => ctx.container.setInactivityTimeout(IDLE_MS));
  }
  count(d) {
    const n = typeof d === 'string' ? d.length : d.byteLength || d.size || 0, now = Date.now();
    this.msgs++; this.bytes += n; this.lapM++; this.lapB += n;
    if (now - this.lapT >= 30000) { console.log('game relay: ' + this.lapM + ' messages, ' + Math.round(this.lapB / 1024) + ' KB in ' + Math.round((now - this.lapT) / 1000) + 's, ' + this.open + ' open'); this.lapM = 0; this.lapB = 0; this.lapT = now; }
  }
  held() { const now = Date.now(); this.holds = this.holds.filter(h => now - h.t < HOLD_MS && (h.left > 0 || h.w > 0)); return this.holds.reduce((a, h) => a + h.left + h.w, 0); }
  seat(ai) { const h = this.holds[0]; if (!h) return; h.left--; if (ai) h.w = 0; if (h.left <= 0 && !h.w) this.holds.shift(); }
  load() { return this.open + this.aiLoad + this.held(); }
  async fetch(request) {
    const hs = request.headers.get('x-noctem-size');
    if (hs !== null) this.size = hs;
    const path = new URL(request.url).pathname;
    if (path === '/__place') {
      const q = new URL(request.url).searchParams, cap = +q.get('cap') || CAP, seats = Math.min(6, Math.max(2, +q.get('seats') || 2)), ai = Math.min(seats - 1, Math.max(0, +q.get('ai') || 0));
      const load = this.load(), want = seats - ai + ai * AI_WEIGHT, ok = q.get('force') === '1' || load + want <= cap || load === 0;
      if (ok) this.holds.push({ t: Date.now(), left: seats - ai, w: ai * AI_WEIGHT });
      return json({ ok, load, want, open: this.open, ai: this.aiLoad, running: !!this.ctx.container.running });
    }
    if (path === '/__warm') {
      if (!this.ctx.container.running && !this.starting) {
        this.starting = this.ready().finally(() => { this.starting = undefined; });
        this.ctx.waitUntil(this.starting.catch(e => console.log('game container warm-up failed: ' + (e && e.message || e))));
        console.log('game container warming ahead of need');
      }
      return json({ ok: true });
    }
    if (path === '/__stats') { const c = this.ctx.container; let inside = null; if (c.running && !this.starting) { try { const r = await this.call('/__nt_usage', undefined, 5000); if (r.ok) inside = await r.json(); else await r.body?.cancel(); } catch (e) { } } return json({ inside, open: this.open, ai: this.aiLoad, load: this.load(), holds: this.held(), seen: this.seen, up: Math.round((Date.now() - this.born) / 1000), messages: this.msgs, kb: Math.round(this.bytes / 1024), running: !!c.running, size: await this.ctx.storage.get('size') || null }); }
    if (path === '/__slow') { if (this.size === null) return json({ error: 'not a test server' }, 403); if (!this.ctx.container.running) return json(null); const r = await this.call('/__nt_slow', undefined, 30000); return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json' } }); }
    if (path === '/__stop') { if (this.size === null) return json({ error: 'not a test server' }, 403); if (this.ctx.container.running) await this.stop('test ended'); return json({ ok: true }); }
    this.starting ??= this.ready().finally(() => { this.starting = undefined; });
    await this.starting;
    const url = new URL(request.url);
    url.protocol = 'http:'; url.host = 'container';
    const forwarded = new Request(url, request);
    forwarded.headers.delete('host');
    forwarded.headers.delete('x-noctem-size');
    const res = await this.ctx.container.getTcpPort(PORT).fetch(forwarded);
    const upstream = res.webSocket;
    if (!upstream) return res;
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    upstream.accept();
    server.accept();
    const id = ++this.seen, ai = Math.min(5, Math.max(0, +new URL(request.url).searchParams.get('ai') || 0));
    let live = true;
    this.open++;
    this.aiLoad += ai * AI_WEIGHT;
    this.seat(ai);
    this.ctx.waitUntil(this.ctx.storage.getAlarm().then(a => a || this.ctx.storage.setAlarm(Date.now() + SAVE_MS)).catch(() => { }));
    console.log('game socket ' + id + ' opened, ' + this.open + ' open' + (ai ? ', with ' + ai + ' AI' : '') + ', front door up ' + Math.round((Date.now() - this.born) / 1000) + 's');
    const gone = who => { if (!live) return; live = false; this.open--; this.aiLoad -= ai * AI_WEIGHT; console.log('game socket ' + id + ' closed by the ' + who + ', ' + this.open + ' open'); };
    const shut = (ws, e) => { try { ws.close(e && (e.code === 1000 || (e.code >= 3000 && e.code < 5000)) ? e.code : 1000, e && e.reason ? String(e.reason).slice(0, 100) : ''); } catch (x) { try { ws.close(); } catch (y) { } } };
    server.addEventListener('message', e => { try { this.count(e.data); upstream.send(e.data); } catch (x) { shut(server); } });
    upstream.addEventListener('message', e => { try { this.count(e.data); server.send(e.data); } catch (x) { shut(upstream); } });
    server.addEventListener('close', e => { gone('player'); shut(upstream, e); shut(server, e); });
    upstream.addEventListener('close', e => { console.log('game socket closed by the server, code ' + (e && e.code)); gone('server'); shut(server, e); });
    server.addEventListener('error', () => { gone('player, error'); shut(upstream); shut(server); });
    upstream.addEventListener('error', () => { gone('server, error'); shut(server); shut(upstream); });
    return new Response(null, { status: 101, webSocket: client });
  }
  async healthy(tries) {
    const port = this.ctx.container.getTcpPort(PORT);
    let last;
    for (let i = 0; i < tries; i++) {
      try {
        const r = await port.fetch('http://container/health', { signal: AbortSignal.timeout(1000) });
        await r.body?.cancel();
        if (r.ok) return null;
        last = new Error('health ' + r.status);
      } catch (e) { last = e; }
      await scheduler.wait(200);
    }
    return last || new Error('no answer');
  }
  async stop(why) {
    const c = this.ctx.container;
    console.log('game container stopping: ' + why);
    try { await c.destroy(); } catch (e) { console.log('game container stop failed: ' + (e && e.message || e)); }
    for (let i = 0; i < 100 && c.running; i++) await scheduler.wait(100);
  }
  async key() {
    const st = this.ctx.storage;
    let k = await st.get('nkey');
    if (!k) { k = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); await st.put('nkey', k); }
    return k;
  }
  async call(path, init, ms) {
    const k = await this.key(), h = new Headers(init && init.headers);
    h.set('x-nt-key', k);
    return this.ctx.container.getTcpPort(PORT).fetch('http://container' + path, { ...init, headers: h, signal: AbortSignal.timeout(ms || 30000) });
  }
  async ownSave(code) {
    const rows = [...this.ctx.storage.sql.exec('SELECT part, updated, gz FROM saves WHERE code = ? ORDER BY part', code)];
    if (!rows.length) return null;
    const bytes = ub64(rows.map(r => r.gz).join(''));
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    const row = JSON.parse(text), s = JSON.parse(row.session_state_json || 'null');
    if (!s || !s.state || !s.game_started) return null;
    return { state: JSON.stringify(s.state), tokens: Array.isArray(s.player_tokens) ? s.player_tokens : [], ai: Array.isArray(s.ai_seats) ? s.ai_seats.map(Number) : [], seats: +s.player_count || 2, names: Array.isArray(s.display_names) ? s.display_names : [], ranked: !!s.ranked, retired: !!row.retired, updated: rows[0].updated };
  }
  savedRows() {
    const cut = Math.floor(Date.now() / 1000) - KEEP_S, out = new Map();
    for (const r of this.ctx.storage.sql.exec('SELECT code, part, updated, gz FROM saves ORDER BY code, part')) {
      if (r.updated < cut) continue;
      const o = out.get(r.code) || { code: r.code, updated_at: r.updated, gz: '' };
      o.gz += r.gz;
      out.set(r.code, o);
    }
    return [...out.values()];
  }
  async restore(secs) {
    const st = this.ctx.storage, rows = this.savedRows(), high = (await st.get('high')) || [];
    await st.put('restored', false);
    const batches = [];
    let cur = [], size = 0;
    for (const r of rows) { if (cur.length && size + r.gz.length > BATCH) { batches.push(cur); cur = []; size = 0; } cur.push(r); size += r.gz.length; }
    batches.push(cur);
    const end = Date.now() + secs * 1000;
    for (let b = 0; b < batches.length; b++) {
      const body = JSON.stringify({ rows: batches[b], high: b === batches.length - 1 ? high : [], done: b === batches.length - 1 });
      for (;;) {
        let r = null;
        try { r = await this.call('/__nt_restore', { method: 'POST', body, headers: { 'content-type': 'application/json' } }, 60000); } catch (e) { }
        if (r) {
          const t = await r.text().catch(() => '');
          if (r.ok) break;
          if (r.status === 404 || r.status === 405) { console.log('game server has no save loading, running without restored games'); return false; }
          if (r.status !== 503) { console.log('saved games could not be loaded: ' + r.status + ' ' + t.slice(0, 200)); return false; }
        }
        if (Date.now() > end || !this.ctx.container.running) { console.log('game server never asked for its saved games'); return false; }
        await scheduler.wait(300);
      }
    }
    await st.put('restored', true);
    if (rows.length) console.log('loaded ' + rows.length + ' saved games into the game server');
    return true;
  }
  async pull(all) {
    const st = this.ctx.storage, sql = st.sql, restored = await st.get('restored');
    let since = all ? 0 : ((await st.get('since')) || 0), after = '', live = null, high = null, now = 0, got = 0;
    for (;;) {
      const r = await this.call('/__nt_saves?since=' + since + '&limit=8&after=' + encodeURIComponent(after));
      if (!r.ok) { await r.body?.cancel(); return { ok: false, status: r.status }; }
      const j = await r.json();
      for (const row of j.rows) {
        sql.exec('DELETE FROM saves WHERE code = ?', row.code);
        for (let i = 0, n = 0; i < row.gz.length; i += PART, n++) sql.exec('INSERT INTO saves (code, part, updated, gz) VALUES (?, ?, ?, ?)', row.code, n, row.updated_at, row.gz.slice(i, i + PART));
        got++;
      }
      live = j.live; high = j.high; now = j.now;
      if (!j.next) break;
      after = j.next;
    }
    if (restored) {
      const keep = new Set(live), drop = [];
      for (const r of sql.exec('SELECT DISTINCT code FROM saves')) if (!keep.has(r.code)) drop.push(r.code);
      for (const c of drop) sql.exec('DELETE FROM saves WHERE code = ?', c);
      sql.exec('DELETE FROM saves WHERE updated < ?', Math.floor(Date.now() / 1000) - KEEP_S);
      await st.put('high', high.filter(h => keep.has(h[0])));
    }
    await st.put('since', Math.max(0, now - 2));
    return { ok: true, got };
  }
  async alarm() {
    const c = this.ctx.container;
    if (!c.running) return;
    if (!this.starting) {
      try {
        const r = await this.pull(false);
        if (!r.ok) { console.log('game server gave no saves (' + r.status + '), saving stops until it restarts'); return; }
        await this.upgrade();
        if (!this.open && !r.got && !this.starting) return;
      } catch (e) { console.log('saving games failed: ' + (e && e.message || e)); }
    }
    if (c.running) await this.ctx.storage.setAlarm(Date.now() + SAVE_MS);
  }
  async upgrade() {
    const c = this.ctx.container, st = this.ctx.storage, want = tagOf(c.images.base), have = await st.get('img');
    if (!want) return;
    if (!have) { await st.put('img', want); return; }
    if (have === want || (await st.get('swapTried')) === want || this.starting) return;
    await st.put('swapTried', want);
    this.starting = this.swap().finally(() => { this.starting = undefined; });
    await this.starting;
  }
  async swap() {
    console.log('new game server version deployed, handing games over');
    const f = await this.call('/__nt_flush', { method: 'POST' }, 60000);
    await f.body?.cancel();
    if (!f.ok) { console.log('game server could not save for the handover (' + f.status + '), keeping the old version'); return; }
    const p = await this.pull(true);
    if (!p.ok) { console.log('saves could not be copied for the handover, keeping the old version'); return; }
    await this.stop('handing over to the new version with ' + p.got + ' games');
    await this.ready();
  }
  async boot(size) {
    const c = this.ctx.container, o = { image: c.images.base, enableInternet: false, env: { NT_SAVE_KEY: await this.key(), NT_RESTORE_WAIT_SECS: RESTORE_WAIT, PHASE_FULL_SAVE_DELAY_SECS: SAVE_DELAY } };
    if (size) o.instance = size;
    c.start(o);
    console.log('game container starting, size ' + (size || 'default'));
    try { c.monitor().then(() => console.log('game container exited'), e => console.log('game container failed: ' + (e && e.message || e))); } catch (x) { }
  }
  async ready() {
    const c = this.ctx.container, st = this.ctx.storage, SIZE_ = this.size || SIZE, SIZES = [SIZE_, 'standard-3', 'standard-2', ''];
    const has = await st.get('size'), tried = await st.get('tried');
    if (c.running && !this.open && tried !== SIZE_) await this.stop('size is ' + (has || 'unknown') + ', want ' + SIZE_);
    if (c.running) {
      const bad = await this.healthy(150);
      if (bad) throw new Error('Game server did not start', { cause: bad });
      await c.setInactivityTimeout(IDLE_MS);
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + SAVE_MS);
      return;
    }
    const order = tried === SIZE_ && has ? [has === 'default' ? '' : has] : SIZES.filter((x, n) => SIZES.indexOf(x) === n);
    let got = null, bad = null;
    for (let n = 0; n < order.length; n++) {
      const size = order[n], last = n === order.length - 1;
      try { await this.boot(size); } catch (e) { console.log('game container start refused at size ' + (size || 'default') + ': ' + (e && e.message || e)); bad = e; continue; }
      await this.restore(last ? 150 : 75);
      bad = await this.healthy(last ? 150 : 60);
      if (!bad) { got = size; break; }
      console.log('game container did not start at size ' + (size || 'default') + ': ' + (bad && bad.message || bad));
      if (!last) await this.stop('trying the next size');
    }
    if (got === null) throw new Error('Game server did not start', { cause: bad });
    await st.put('size', got || 'default');
    await st.put('tried', SIZE_);
    await st.put('img', tagOf(c.images.base));
    await st.delete('since');
    await c.setInactivityTimeout(IDLE_MS);
    await st.setAlarm(Date.now() + SAVE_MS);
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });

async function place(env, ctx, base, size, cap, seats, ai) {
  const names = poolNames(base), seen = [];
  const ask = (n, extra) => { const h = size === undefined ? {} : { 'x-noctem-size': size }; return env.GAME_SERVER.get(env.GAME_SERVER.idFromName(n)).fetch(new Request('http://container/__place?cap=' + cap + '&seats=' + (seats || 2) + '&ai=' + (ai || 0) + (extra || ''), { headers: h })).then(r => r.json()).catch(() => null); };
  let pick = -1;
  for (let i = 0; i < names.length; i++) {
    const r = await ask(names[i]);
    seen.push(r);
    if (r && r.ok) { pick = i; break; }
  }
  if (pick < 0) {
    let best = 0;
    for (let i = 1; i < seen.length; i++) if (seen[i] && (!seen[best] || seen[i].load < seen[best].load)) best = i;
    pick = best;
    await ask(names[pick], '&force=1');
    console.log('every game server is at its limit, overflow to ' + names[pick]);
  } else if (pick + 1 < names.length && seen[pick].load + (seen[pick].want || seats || 2) >= cap * WARM_AT) {
    const h = size === undefined ? {} : { 'x-noctem-size': size };
    ctx.waitUntil(env.GAME_SERVER.get(env.GAME_SERVER.idFromName(names[pick + 1])).fetch(new Request('http://container/__warm', { headers: h })).then(r => r.body && r.body.cancel()).catch(() => { }));
  }
  return { code: mintCode(pick), pool: names[pick] };
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const server = () => env.GAME_SERVER.get(env.GAME_SERVER.idFromName('main'));
    const clean = (u, r, size) => { const q = new Request(u, r); q.headers.delete('x-noctem-key'); if (size === undefined) q.headers.delete('x-noctem-size'); else q.headers.set('x-noctem-size', size); return q; };
    const pool = url.searchParams.get('pool');

    if (req.headers.has('x-noctem-key')) {
      if (!sameKey(env, req.headers.get('x-noctem-key'))) return json({ error: 'Not allowed' }, 403);
      const test = /^load[a-z0-9-]{0,20}$/.test(pool || '');
      const want = url.searchParams.get('size'), size = TEST_SIZES.includes(want) ? want : SIZE;
      const fleet = url.searchParams.get('fleet');
      if (fleet !== null) {
        if (!/^load[a-z0-9]{0,12}$/.test(fleet)) return json({ error: 'Test fleets only' }, 403);
        const names = poolNames(fleet), stub = n => env.GAME_SERVER.get(env.GAME_SERVER.idFromName(n));
        if (url.pathname === '/place') { const cap = Math.min(400, Math.max(2, +url.searchParams.get('cap') || CAP)); return json(await place(env, ctx, fleet, size, cap, +url.searchParams.get('seats') || 2, +url.searchParams.get('ai') || 0)); }
        if (url.pathname === '/fleet') return json({ pools: await Promise.all(names.map(n => stub(n).fetch(clean('http://container/__stats', undefined, size)).then(r => r.json()).then(j => ({ pool: n, ...j })).catch(() => ({ pool: n, error: true })))) });
        if (url.pathname === '/stop') { await Promise.all(names.map(n => stub(n).fetch(clean('http://container/__stop', undefined, size)).then(r => r.body && r.body.cancel()).catch(() => { }))); return json({ ok: true }); }
        if (url.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket only' }, 426); const i = poolIndex(url.searchParams.get('g')); if (i < 0) return json({ error: 'Unknown game' }, 404); return stub(names[i]).fetch(clean('http://container/ws', req, size)); }
        return json({ error: 'Unknown' }, 404);
      }
      if (url.pathname === '/fleet' && pool === null) return json({ pools: await Promise.all(poolNames('').map(n => env.GAME_SERVER.get(env.GAME_SERVER.idFromName(n)).fetch(clean('http://container/__stats')).then(r => r.json()).then(j => ({ pool: n, ...j })).catch(() => ({ pool: n, error: true })))) });
      if (url.pathname === '/stats' && (test || pool === 'main')) return env.GAME_SERVER.get(env.GAME_SERVER.idFromName(pool)).fetch(clean('http://container/__stats', undefined, test ? size : undefined));
      if (!test) return json({ error: 'Test servers only' }, 403);
      const stub = env.GAME_SERVER.get(env.GAME_SERVER.idFromName(pool));
      if (url.pathname === '/stop') return stub.fetch(clean('http://container/__stop', undefined, size));
      if (url.pathname === '/slow') return stub.fetch(clean('http://container/__slow', undefined, size));
      if (url.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket only' }, 426); return stub.fetch(clean('http://container/ws', req, size)); }
      return json({ error: 'Unknown' }, 404);
    }

    { const o = req.headers.get('Origin'); if (o && !ORIGIN_OK.test(o)) return json({ error: 'Not allowed from this site' }, 403); }

    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket only' }, 426);
      const t = await verifyTicket(env, url.searchParams.get('ticket'));
      if (!t) return json({ error: 'Sign in again to play online' }, 401);
      if (await overLimit(env, 'RL_JOIN', 'u' + t.uid)) return json({ error: 'Too many reconnects. Wait a minute and try again.' }, 429);
      const i = poolIndex(url.searchParams.get('g'));
      if (i > 0) return env.GAME_SERVER.get(env.GAME_SERVER.idFromName(poolNames('')[i])).fetch(clean('http://container/ws', req));
      return server().fetch(clean('http://container/ws', req));
    }

    if (url.pathname === '/place') {
      const t = await verifyTicket(env, url.searchParams.get('ticket'));
      if (!t) return json({ error: 'Sign in again to play online' }, 401);
      if (await overLimit(env, 'RL_PLACE', 'u' + t.uid)) return json({ error: 'Too many games started. Wait a minute and try again.' }, 429);
      return json({ code: (await place(env, ctx, '', undefined, CAP, +url.searchParams.get('seats') || 2, +url.searchParams.get('ai') || 0)).code });
    }

    if (url.pathname === '/own' && req.method === 'POST') {
      let b = null;
      try { b = await req.json(); } catch (e) { }
      const code = String(b && b.code || '').toUpperCase(), token = String(b && b.token || '');
      if (!/^[A-Z0-9]{4,12}$/.test(code)) return json({ error: 'Unknown game' }, 400);
      if (b && b.room) {
        if (!(await roomSigned(env, code, b.exp, b.sig))) return json({ error: 'Not allowed' }, 403);
      } else {
        const t = await verifyTicket(env, b && b.ticket);
        if (!t) return json({ error: 'Sign in again to play online' }, 401);
        if (await overLimit(env, 'RL_PLACE', 'u' + t.uid)) return json({ error: 'Too many tries. Wait a minute and try again.' }, 429);
      }
      const i = poolIndex(code), name = poolNames('')[i > 0 ? i : 0];
      let s = null;
      try { s = await env.GAME_SERVER.get(env.GAME_SERVER.idFromName(name)).ownSave(code); } catch (e) { console.log('own save read failed: ' + (e && e.message || e)); }
      if (!s) return json({ error: 'There’s no saved copy of this game yet' }, 404);
      if (s.ranked) return json({ error: 'Ranked games wait for the server' }, 409);
      if (s.retired) return json({ error: 'This game already ended' }, 409);
      let seat = null;
      if (!(b && b.room)) {
        seat = token.length >= 16 ? s.tokens.indexOf(token) : -1;
        if (seat < 0 || s.ai.includes(seat)) return json({ error: 'That isn’t your game' }, 403);
        for (let k = 0; k < s.seats; k++) if (k !== seat && !s.ai.includes(k)) return json({ error: 'Other players are at this table, so everyone has to agree in the room' }, 409);
      }
      console.log('game ' + code + ' continued on players’ devices from the save at ' + s.updated);
      return json({ state: s.state, seat, seats: s.seats, ai: s.ai, names: s.names, updated: s.updated });
    }

    if (url.pathname === '/health') {
      const t = await verifyTicket(env, url.searchParams.get('ticket'));
      if (!t) return json({ error: 'Sign in first' }, 401);
      const r = await server().fetch(new Request('http://container/health'));
      return json({ ok: r.ok, status: r.status });
    }

    return json({ ok: true, service: 'noctem-game' });
  }
};

function sameKey(env, k) { const a = env.LOADTEST_KEY || '', b = k || ''; if (a.length < 32 || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function ub64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
async function roomSigned(env, code, exp, sig) {
  if (!env.RANKED_SECRET || env.RANKED_SECRET.length < 32 || !(+exp > Date.now() / 1000) || +exp > Date.now() / 1000 + 120 || !/^[A-Za-z0-9_-]{20,100}$/.test(sig || '')) return false;
  try {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.RANKED_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('HMAC', key, ub64(sig), new TextEncoder().encode('own|' + code + '|' + exp));
  } catch (e) { return false; }
}
async function verifyTicket(env, t) {
  const m = /^([A-Za-z0-9_-]{10,2000})\.([A-Za-z0-9_-]{20,100})$/.exec(t || '');
  if (!m || !env.RANKED_SECRET || env.RANKED_SECRET.length < 32) return null;
  try {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.RANKED_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('HMAC', key, ub64(m[2]), new TextEncoder().encode(m[1])))) return null;
    const p = JSON.parse(new TextDecoder().decode(ub64(m[1])));
    if (p.k !== 'tt' || !/^\d{1,15}$/.test(String(p.uid)) || !(p.exp > Date.now() / 1000)) return null;
    return p;
  } catch (e) { return null; }
}
