import { DurableObject } from 'cloudflare:workers';

const PORT = 9374;
const IDLE_MS = 15 * 60 * 1000;
const SIZE = 'standard-4';
const TEST_SIZES = ['standard-1', 'standard-2', 'standard-3', 'standard-4'];
const POOLS = 12;
const CAP = 160;
const WARM_AT = 0.7;
const HOLD_MS = 30000;
const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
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
    if (ctx.container && ctx.container.running) void ctx.blockConcurrencyWhile(() => ctx.container.setInactivityTimeout(IDLE_MS));
  }
  count(d) {
    const n = typeof d === 'string' ? d.length : d.byteLength || d.size || 0, now = Date.now();
    this.msgs++; this.bytes += n; this.lapM++; this.lapB += n;
    if (now - this.lapT >= 30000) { console.log('game relay: ' + this.lapM + ' messages, ' + Math.round(this.lapB / 1024) + ' KB in ' + Math.round((now - this.lapT) / 1000) + 's, ' + this.open + ' open'); this.lapM = 0; this.lapB = 0; this.lapT = now; }
  }
  held() { const now = Date.now(); this.holds = this.holds.filter(h => now - h.t < HOLD_MS && h.left > 0); return this.holds.reduce((a, h) => a + h.left, 0); }
  seat() { const h = this.holds[0]; if (h && --h.left <= 0) this.holds.shift(); }
  async fetch(request) {
    const hs = request.headers.get('x-noctem-size');
    if (hs !== null) this.size = hs;
    const path = new URL(request.url).pathname;
    if (path === '/__place') {
      const q = new URL(request.url).searchParams, cap = +q.get('cap') || CAP, seats = Math.min(6, Math.max(2, +q.get('seats') || 2));
      const load = this.open + this.held(), ok = q.get('force') === '1' || load < cap;
      if (ok) this.holds.push({ t: Date.now(), left: seats });
      return json({ ok, load, open: this.open, running: !!this.ctx.container.running });
    }
    if (path === '/__warm') {
      if (!this.ctx.container.running && !this.starting) {
        this.starting = this.ready().finally(() => { this.starting = undefined; });
        this.ctx.waitUntil(this.starting.catch(e => console.log('game container warm-up failed: ' + (e && e.message || e))));
        console.log('game container warming ahead of need');
      }
      return json({ ok: true });
    }
    if (path === '/__stats') { const c = this.ctx.container; return json({ open: this.open, holds: this.held(), seen: this.seen, up: Math.round((Date.now() - this.born) / 1000), messages: this.msgs, kb: Math.round(this.bytes / 1024), running: !!c.running, size: await this.ctx.storage.get('size') || null }); }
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
    const id = ++this.seen;
    let live = true;
    this.open++;
    this.seat();
    console.log('game socket ' + id + ' opened, ' + this.open + ' open, front door up ' + Math.round((Date.now() - this.born) / 1000) + 's');
    const gone = who => { if (!live) return; live = false; this.open--; console.log('game socket ' + id + ' closed by the ' + who + ', ' + this.open + ' open'); };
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
  boot(size) {
    const c = this.ctx.container, o = { image: c.images.base, enableInternet: false };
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
      return;
    }
    const order = tried === SIZE_ && has ? [has === 'default' ? '' : has] : SIZES.filter((x, n) => SIZES.indexOf(x) === n);
    let got = null, bad = null;
    for (let n = 0; n < order.length; n++) {
      const size = order[n], last = n === order.length - 1;
      try { this.boot(size); } catch (e) { console.log('game container start refused at size ' + (size || 'default') + ': ' + (e && e.message || e)); bad = e; continue; }
      bad = await this.healthy(last ? 150 : 60);
      if (!bad) { got = size; break; }
      console.log('game container did not start at size ' + (size || 'default') + ': ' + (bad && bad.message || bad));
      if (!last) await this.stop('trying the next size');
    }
    if (got === null) throw new Error('Game server did not start', { cause: bad });
    await st.put('size', got || 'default');
    await st.put('tried', SIZE_);
    await c.setInactivityTimeout(IDLE_MS);
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });

async function place(env, ctx, base, size, cap, seats) {
  const names = poolNames(base), seen = [];
  const ask = (n, extra) => { const h = size === undefined ? {} : { 'x-noctem-size': size }; return env.GAME_SERVER.get(env.GAME_SERVER.idFromName(n)).fetch(new Request('http://container/__place?cap=' + cap + '&seats=' + (seats || 2) + (extra || ''), { headers: h })).then(r => r.json()).catch(() => null); };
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
  } else if (pick + 1 < names.length && seen[pick].load + (seats || 2) >= cap * WARM_AT) {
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
        if (url.pathname === '/place') { const cap = Math.min(400, Math.max(2, +url.searchParams.get('cap') || CAP)); return json(await place(env, ctx, fleet, size, cap, +url.searchParams.get('seats') || 2)); }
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
      if (url.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket only' }, 426); return stub.fetch(clean('http://container/ws', req, size)); }
      return json({ error: 'Unknown' }, 404);
    }

    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket only' }, 426);
      const t = await verifyTicket(env, url.searchParams.get('ticket'));
      if (!t) return json({ error: 'Sign in again to play online' }, 401);
      const i = poolIndex(url.searchParams.get('g'));
      if (i > 0) return env.GAME_SERVER.get(env.GAME_SERVER.idFromName(poolNames('')[i])).fetch(clean('http://container/ws', req));
      return server().fetch(clean('http://container/ws', req));
    }

    if (url.pathname === '/place') {
      const t = await verifyTicket(env, url.searchParams.get('ticket'));
      if (!t) return json({ error: 'Sign in again to play online' }, 401);
      return json({ code: (await place(env, ctx, '', undefined, CAP, +url.searchParams.get('seats') || 2)).code });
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
