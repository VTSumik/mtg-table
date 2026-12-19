import { checkDeck, CALC_VER } from './dist/calc.mjs';

const FORMATS = ['FreeformCommander', 'NoctemCommander', 'NoctemAnything'];
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const list = a => Array.isArray(a) ? a.slice(0, 250).map(x => String(x).slice(0, 160)) : [];
const memo = new Map();

async function keyOf(body) {
  const raw = JSON.stringify([CALC_VER, body.format, body.full ? 1 : 0, [...body.commander].sort(), [...body.main].sort()]);
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method !== 'POST' || url.pathname !== '/check') return json({ error: 'not found' }, 404);
    let j;
    try { j = await req.json(); } catch { return json({ error: 'bad request' }, 400); }
    const body = {
      name: String(j.name || 'Deck').slice(0, 60),
      commander: list(j.commander).slice(0, 4),
      main: list(j.main),
      format: FORMATS.includes(j.format) ? j.format : 'FreeformCommander',
      full: !!j.full,
    };
    const key = await keyOf(body);
    if (memo.has(key)) return json({ ...memo.get(key), cached: true });
    const ck = new Request(`https://deckcheck.cache/${key}`);
    try { const hit = await caches.default.match(ck); if (hit) return json({ ...(await hit.json()), cached: true }); } catch {}
    let r;
    try { r = await checkDeck(body); } catch (e) { return json({ err: String((e && e.message) || e || 'unknown problem').slice(0, 200) }); }
    if (!r.err) {
      memo.set(key, r);
      if (memo.size > 300) memo.delete(memo.keys().next().value);
      const res = new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json', 'Cache-Control': 'max-age=86400' } });
      ctx.waitUntil(caches.default.put(ck, res).catch(() => {}));
    }
    return json({ ...r, ver: CALC_VER });
  },
};
