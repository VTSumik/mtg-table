const SIZES = new Set(['small', 'normal', 'large', 'art_crop', 'border_crop']);
const WEBP = { small: 'thumb', normal: 'grid', large: 'display', art_crop: 'art', border_crop: 'crop' };
const UA = 'NoctemTabletop/1.0 (+https://table.noctem.cc)';
const BACK = 'https://backs.scryfall.io/normal/0/a/0aeebaf5-8c7d-4636-9e82-8c27447861f7.jpg';
const KEEP = 'public, max-age=31536000, immutable';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

let gate = Promise.resolve();
function slot() {
  const next = gate.then(() => new Promise(r => setTimeout(r, 110)));
  const mine = gate;
  gate = next;
  return mine;
}

function cors(h = {}) {
  return { 'Access-Control-Allow-Origin': '*', 'Timing-Allow-Origin': '*', ...h };
}

function allowed(req, env) {
  const ref = req.headers.get('Origin') || req.headers.get('Referer');
  if (!ref) return true;
  let host;
  try { host = new URL(ref).hostname.toLowerCase(); } catch { return false; }
  const list = String(env.ALLOWED || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return list.some(d => host === d || host.endsWith('.' + d));
}

function norm(name) {
  return name.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function fail(status, text, cache = 'no-store') {
  return new Response(text, { status, headers: cors({ 'Cache-Control': cache, 'Content-Type': 'text/plain' }) });
}

async function scry(url, json) {
  for (let i = 0; i < 2; i++) {
    if (json) await slot();
    const r = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: json ? 'application/json;q=0.9,*/*;q=0.8' : 'image/*' },
      cf: json ? { cacheTtl: 0 } : { cacheTtlByStatus: { '200-299': 86400, '300-599': -1 } }
    });
    if (r.status !== 429 && r.status < 500) return r;
    if (i) return r;
    await new Promise(res => setTimeout(res, 1000));
  }
  return new Response(null, { status: 429 });
}

async function imageFor(name, size) {
  let r;
  try { r = await scry('https://api.scryfall.com/cards/named?exact=' + encodeURIComponent(name), true); } catch (e) { return { down: 'lookup failed to connect' }; }
  if (r.status === 404) return { missing: true };
  if (!r.ok) return { down: 'lookup ' + r.status };
  const c = await r.json();
  let uris = c.image_uris;
  if (!uris && Array.isArray(c.card_faces)) {
    const want = norm(name);
    const face = c.card_faces.find(f => norm(f.name || '') === want) || c.card_faces[0];
    uris = face && face.image_uris;
  }
  const src = uris && (uris[WEBP[size]] || uris[size]);
  return src ? { src } : { missing: true };
}

async function store(env, key, src) {
  const r = await scry(src, false);
  if (!r.ok) return { err: 'image ' + r.status };
  const type = r.headers.get('Content-Type') || 'image/jpeg';
  if (!type.startsWith('image/')) return { err: 'image not an image' };
  const buf = await r.arrayBuffer();
  await env.ART.put(key, buf, { httpMetadata: { contentType: type } });
  return { buf, type };
}

function cdn(size, face, id) {
  return `https://cards.scryfall.io/${WEBP[size]}/${face}/${id[0]}/${id[1]}/${id}.webp`;
}

async function remember(env, a) {
  const k = 'a/' + encodeURIComponent(norm(a.name));
  if (await env.ART.head(k)) return;
  await env.ART.put(k, JSON.stringify({ id: a.id, face: a.face }), { httpMetadata: { contentType: 'application/json' } });
}

const queued = new Set();
const BATCH = 75;

function qkey(a) {
  return `q/${a.id}/${a.face}/${encodeURIComponent(norm(a.name))}`;
}

async function enqueue(env, a) {
  const k = qkey(a);
  if (queued.has(k)) return;
  queued.add(k);
  if (queued.size > 5000) queued.clear();
  if (await env.ART.head('a/' + encodeURIComponent(norm(a.name)))) return;
  await env.ART.put(k, '');
}

function matches(c, face, want) {
  const faces = Array.isArray(c.card_faces) ? c.card_faces : [];
  const split = String(c.name || '').split(' // ');
  if (!c.image_uris && faces.length > 1 && faces[0].image_uris) {
    if (face === 'front') return norm(faces[0].name || '') === want || norm(c.name || '') === want;
    return norm(faces[1].name || '') === want;
  }
  if (face !== 'front') return false;
  return [c.name || '', ...split, ...faces.map(f => f.name || '')].some(x => norm(x) === want);
}

async function verify(env, rounds) {
  const list = await env.ART.list({ prefix: 'q/', limit: 1000 });
  const jobs = [];
  for (const o of list.objects) {
    const [, id, face, nm] = o.key.split('/');
    if (!ID.test(id || '') || !['front', 'back'].includes(face) || !nm) { jobs.push({ key: o.key, bad: true }); continue; }
    let name;
    try { name = decodeURIComponent(nm); } catch { jobs.push({ key: o.key, bad: true }); continue; }
    jobs.push({ key: o.key, id, face, name });
  }
  const done = jobs.filter(j => j.bad).map(j => j.key);
  const ids = [...new Set(jobs.filter(j => !j.bad).map(j => j.id))];
  let made = 0, stopped = null;
  for (let i = 0; i < rounds && i * BATCH < ids.length; i++) {
    const part = ids.slice(i * BATCH, (i + 1) * BATCH);
    if (i) await new Promise(r => setTimeout(r, 600));
    let r;
    try {
      r = await fetch('https://api.scryfall.com/cards/collection', {
        method: 'POST',
        headers: { 'User-Agent': UA, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifiers: part.map(id => ({ id })) })
      });
    } catch { stopped = 'failed to connect'; break; }
    if (!r.ok) { stopped = String(r.status); break; }
    const j = await r.json();
    const cards = new Map((j.data || []).map(c => [c.id, c]));
    for (const job of jobs) {
      if (job.bad || !part.includes(job.id)) continue;
      const c = cards.get(job.id);
      if (c && matches(c, job.face, norm(job.name))) { await remember(env, job); made++; }
      done.push(job.key);
    }
  }
  if (done.length) await env.ART.delete(done);
  return { waiting: jobs.length - done.length, checked: done.length, made, stopped };
}

async function studio(env, req) {
  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth) || !env.API) return false;
  try {
    const r = await env.API.fetch(new Request('https://tabletop-api/me', { headers: { Authorization: auth } }));
    if (!r.ok) return false;
    const j = await r.json();
    return j && j.studio === true;
  } catch {
    return false;
  }
}

async function upload(req, env, u) {
  if (!req.headers.get('Origin') && !req.headers.get('Referer')) return fail(403, 'Forbidden');
  if (!allowed(req, env)) return fail(403, 'Forbidden');
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts[0] !== 'p' || parts.length !== 4) return fail(404, 'Not found');
  const [, sz, face, file] = parts;
  const id = file.replace(/\.jpg$/, '');
  if (!SIZES.has(sz) || !['front', 'back'].includes(face) || !ID.test(id)) return fail(400, 'Bad request');
  if (!(await studio(env, req))) return fail(403, 'Studio only');
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > 4000000) return fail(413, 'Too big');
  const buf = await req.arrayBuffer();
  const b = new Uint8Array(buf);
  if (buf.byteLength < 1000 || buf.byteLength > 4000000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return fail(400, 'Not a card picture');
  const key = `p/${sz}/${face}/${id}`;
  if (!(await env.ART.head(key))) await env.ART.put(key, buf, { httpMetadata: { contentType: 'image/jpeg' } });
  return new Response('saved', { status: 201, headers: cors({ 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' }) });
}

function image(body, type, head, etag) {
  const h = cors({ 'Content-Type': type, 'Cache-Control': KEEP });
  if (etag) h.ETag = etag;
  return new Response(head ? null : body, { headers: h });
}

export default {
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(verify(env, Number(env.ROUNDS) || 4));
  },
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors({ 'Access-Control-Allow-Methods': 'GET, HEAD, PUT', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' }) });
    if (req.method === 'PUT') return upload(req, env, u);
    if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405, 'Method not allowed');
    if (!allowed(req, env)) return fail(403, 'Forbidden');
    if (u.pathname === '/ok') return new Response('ok', { headers: cors({ 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' }) });

    let key, src = null, name = null, size = null, alias = null;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts[0] === 'c' && parts.length === 3) {
      size = parts[1];
      try { name = decodeURIComponent(parts[2]); } catch { return fail(400, 'Bad name'); }
      if (!SIZES.has(size) || !name || name.length > 200) return fail(400, 'Bad request');
      key = `c/${size}/${encodeURIComponent(norm(name))}`;
    } else if (parts[0] === 'p' && parts.length === 4) {
      const [, sz, face, file] = parts;
      const id = file.replace(/\.(jpg|png|webp)$/, '');
      if (!SIZES.has(sz) || !['front', 'back'].includes(face) || !ID.test(id)) return fail(400, 'Bad request');
      key = `p/${sz}/${face}/${id}`;
      src = cdn(sz, face, id);
      const n = u.searchParams.get('n');
      if (n && n.length <= 200) alias = { name: n, id, face };
    } else if (parts[0] === 's' && (parts.length === 4 || (parts.length === 5 && parts[4] === 'back.jpg'))) {
      const sz = parts[1], set = parts[2], back = parts.length === 5;
      let num;
      try { num = decodeURIComponent(back ? parts[3] : parts[3].replace(/\.(jpg|webp)$/, '')); } catch { return fail(400, 'Bad number'); }
      if (!SIZES.has(sz) || !/^[a-z0-9]{2,8}$/.test(set) || !/^[^\/?#\s]{1,12}$/.test(num)) return fail(400, 'Bad request');
      const face = back ? 'back' : 'front', mk = `sn/${set}/${encodeURIComponent(num)}`;
      let id = null;
      const known = await env.ART.get(mk);
      if (known) { try { id = (await known.json()).id; } catch {} }
      if (!ID.test(id || '')) {
        const miss = await env.ART.head('x/' + mk);
        if (miss && Date.now() - miss.uploaded.getTime() < 86400000) return fail(404, 'No card with that set and number', 'public, max-age=3600');
        let r;
        try { r = await scry('https://api.scryfall.com/cards/' + set + '/' + encodeURIComponent(num), true); } catch { return fail(502, 'Scryfall is not answering (lookup failed to connect)'); }
        if (r.status === 404) { ctx.waitUntil(env.ART.put('x/' + mk, '')); return fail(404, 'No card with that set and number', 'public, max-age=3600'); }
        if (!r.ok) return fail(502, 'Scryfall is not answering (lookup ' + r.status + ')');
        const c = await r.json();
        id = c && c.id;
        if (!ID.test(id || '')) return fail(404, 'No card with that set and number', 'public, max-age=3600');
        ctx.waitUntil(env.ART.put(mk, JSON.stringify({ id }), { httpMetadata: { contentType: 'application/json' } }));
      }
      key = `p/${sz}/${face}/${id}`;
      src = cdn(sz, face, id);
    } else if (u.pathname === '/back.jpg') {
      key = 'back/large';
      src = BACK;
    } else {
      return fail(404, 'Not found');
    }
    if (alias) ctx.waitUntil(enqueue(env, alias));

    const head = req.method === 'HEAD';
    const cache = caches.default;
    const ck = new Request(u.origin + u.pathname, { method: 'GET' });
    const hit = await cache.match(ck);
    if (hit) return head ? new Response(null, { headers: hit.headers }) : hit;

    const obj = await env.ART.get(key);
    if (obj) {
      const type = (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg';
      const res = image(obj.body, type, false, obj.httpEtag);
      ctx.waitUntil(cache.put(ck, res.clone()));
      return head ? new Response(null, { headers: res.headers }) : res;
    }

    if (!src) {
      const known = await env.ART.get('a/' + encodeURIComponent(norm(name)));
      if (known) {
        try {
          const k = await known.json();
          const pk = `p/${size}/${k.face}/${k.id}`;
          const have = await env.ART.get(pk);
          if (have) {
            const type = (have.httpMetadata && have.httpMetadata.contentType) || 'image/jpeg';
            const res = image(have.body, type, false, have.httpEtag);
            ctx.waitUntil(cache.put(ck, res.clone()));
            return head ? new Response(null, { headers: res.headers }) : res;
          }
          key = pk;
          src = cdn(size, k.face, k.id);
        } catch {}
      }
    }
    if (!src) {
      const miss = await env.ART.head('x/' + key);
      if (miss && Date.now() - miss.uploaded.getTime() < 86400000) return fail(404, 'No image for that card', 'public, max-age=3600');
      const f = await imageFor(name, size);
      if (f.missing) {
        ctx.waitUntil(env.ART.put('x/' + key, ''));
        return fail(404, 'No image for that card', 'public, max-age=3600');
      }
      if (f.down) return fail(502, 'Scryfall is not answering (' + f.down + ')');
      src = f.src;
      const m = /\/(front|back)\/[0-9a-f]\/[0-9a-f]\/([0-9a-f-]{36})\./.exec(src);
      if (m) {
        ctx.waitUntil(remember(env, { name, id: m[2], face: m[1] }));
        key = `p/${size}/${m[1]}/${m[2]}`;
        const have = await env.ART.get(key);
        if (have) {
          const type = (have.httpMetadata && have.httpMetadata.contentType) || 'image/jpeg';
          const res = image(have.body, type, false, have.httpEtag);
          ctx.waitUntil(cache.put(ck, res.clone()));
          return head ? new Response(null, { headers: res.headers }) : res;
        }
      }
    }

    let got;
    try { got = await store(env, key, src); } catch (e) { got = { err: 'image fetch failed' }; }
    if (got.err) return fail(502, 'Scryfall is not answering (' + got.err + ')');
    const res = image(got.buf, got.type, false);
    ctx.waitUntil(cache.put(ck, res.clone()));
    return head ? new Response(null, { headers: res.headers }) : res;
  }
};
