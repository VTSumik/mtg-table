import { DurableObject } from 'cloudflare:workers';

const PORT = 9374;
const IDLE_MS = 15 * 60 * 1000;

export class GameServer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    if (ctx.container && ctx.container.running) void ctx.blockConcurrencyWhile(() => ctx.container.setInactivityTimeout(IDLE_MS));
  }
  async fetch(request) {
    this.starting ??= this.ready().finally(() => { this.starting = undefined; });
    await this.starting;
    const url = new URL(request.url);
    url.protocol = 'http:'; url.host = 'container';
    const forwarded = new Request(url, request);
    forwarded.headers.delete('host');
    return this.ctx.container.getTcpPort(PORT).fetch(forwarded);
  }
  async ready() {
    const c = this.ctx.container;
    if (!c.running) c.start({ image: c.images.base, instance: 'basic', enableInternet: false });
    await c.setInactivityTimeout(IDLE_MS);
    const port = c.getTcpPort(PORT);
    let last;
    for (let i = 0; i < 150; i++) {
      try {
        const r = await port.fetch('http://container/health', { signal: AbortSignal.timeout(1000) });
        await r.body?.cancel();
        if (r.ok) return;
        last = new Error('health ' + r.status);
      } catch (e) { last = e; }
      await scheduler.wait(200);
    }
    throw new Error('Game server did not start', { cause: last });
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const server = () => env.GAME_SERVER.get(env.GAME_SERVER.idFromName('main'));

    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket only' }, 426);
      const t = await verifyTicket(env, url.searchParams.get('ticket'));
      if (!t) return json({ error: 'Sign in again to play online' }, 401);
      return server().fetch(new Request('http://container/ws', req));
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
