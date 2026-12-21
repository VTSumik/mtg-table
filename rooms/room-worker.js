const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};
const ORIGIN_OK = /^https:\/\/((table|www)\.noctem\.cc|noctem\.cc|(www\.)?noctemstudios\.com|([a-z0-9-]+\.)?noctem-tabletop\.pages\.dev)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
const originOk = req => { const o = req.headers.get('Origin'); return !o || ORIGIN_OK.test(o); };
async function overLimit(env, name, req) {
  const rl = env[name];
  if (!rl) return false;
  const ip = req.headers.get('cf-connecting-ip') || '';
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nt-rl|' + ip)));
  const key = Array.from(h.slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
  try { return !(await rl.limit({ key })).success; } catch (e) { return false; }
}
const slowDown = () => Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: { ...CORS, 'Retry-After': '60' } });

const LADDERS = {
  'cedh':             { seats: 4, format: 'Commander', live: false },
  'commander':        { seats: 4, format: 'Commander', live: false },
  'noctem-commander': { seats: 4, format: 'Commander', live: false },
  'noctem-cedh':      { seats: 4, format: 'Commander', live: false },
  'noctem-anything':  { seats: 4, format: 'Commander', live: false },
  'standard':         { seats: 2, format: 'Standard',  live: true },
  'modern':           { seats: 2, format: 'Modern',    live: true },
  'pioneer':          { seats: 2, format: 'Pioneer',   live: true },
  'legacy':           { seats: 2, format: 'Legacy',    live: true },
  'pauper':           { seats: 2, format: 'Pauper',    live: true },
};

const ROOM_FORMATS = ['FreeformCommander', 'NoctemCommander', 'NoctemAnything', 'Standard', 'Pioneer', 'Modern', 'Legacy', 'Vintage', 'Pauper'];
const CHECKED = ['FreeformCommander', 'NoctemCommander', 'NoctemAnything'];
const ART_OK = /^https:\/\/(noctem-art\.noctem\.workers\.dev|cards\.scryfall\.io)\/[\w\-./%?=&]+$/;
function printRows(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const r of raw.slice(0, 400)) {
    if (!r || typeof r !== 'object' || !r.printing || typeof r.printing !== 'object') continue;
    const section = r.section === 'Commander' ? 'Commander' : 'MainDeck';
    const name = String(r.name || '').slice(0, 160), set = String(r.printing.set_code || '').toLowerCase(), num = String(r.printing.collector_number || '');
    const count = Math.min(99, Math.max(1, Math.floor(+r.count || 1)));
    if (!name || !/^[a-z0-9]{2,8}$/.test(set) || !/^[^\/?#\s]{1,12}$/.test(num)) continue;
    out.push({ section, name, count, printing: { set_code: set, collector_number: num } });
  }
  return out;
}
function cmdrArt(raw, names) {
  const out = {}, ok = new Set(names);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const n of Object.keys(raw).slice(0, 8)) {
    const v = raw[n];
    if (!ok.has(n) || !Array.isArray(v)) continue;
    const u = v.slice(0, 2).map(x => String(x || '').slice(0, 400)).filter(x => ART_OK.test(x));
    if (u.length) out[n] = u;
  }
  return out;
}
const FMT_NAME = f => f === 'FreeformCommander' ? 'Commander' : f === 'NoctemCommander' ? 'Noctem Commander' : f === 'NoctemAnything' ? 'Noctem Anything Goes' : f;
function deckSig(d) {
  const s = JSON.stringify([d.commander || [], d.main || []]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '.' + s.length;
}

const AWAY_MS = 120 * 1000;
const READY_MS = 300 * 1000;
const awayMs = env => +env.TEST_AWAY_MS || AWAY_MS;
const readyMs = env => +env.TEST_READY_MS || READY_MS;
const REPORT_WAIT_MS = 20 * 1000;
const WINDOW = 150, WIDEN_PER_SEC = 10, WINDOW_MAX = 600;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(n = 6) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  let out = '';
  for (let i = 0; i < n; i++) out += CODE_CHARS[b[i] % CODE_CHARS.length];
  return out;
}

function b64u(bytes) { let s = ''; for (const x of bytes) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function ub64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
async function rankedKey(env) {
  if (!env.RANKED_SECRET || env.RANKED_SECRET.length < 32) throw new Error('RANKED_SECRET missing or too short');
  return crypto.subtle.importKey('raw', new TextEncoder().encode(env.RANKED_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function verifyTicket(env, t) {
  const m = /^([A-Za-z0-9_-]{10,2000})\.([A-Za-z0-9_-]{20,100})$/.exec(t || '');
  if (!m) return null;
  try {
    if (!(await crypto.subtle.verify('HMAC', await rankedKey(env), ub64(m[2]), new TextEncoder().encode(m[1])))) return null;
    const p = JSON.parse(new TextDecoder().decode(ub64(m[1])));
    if (p.k !== 'tt' || !/^\d{1,15}$/.test(String(p.uid)) || !(p.exp > Date.now() / 1000)) return null;
    return p;
  } catch (e) { return null; }
}
async function signBody(env, raw) {
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', await rankedKey(env), new TextEncoder().encode(raw))));
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    if (!originOk(req)) return Response.json({ error: 'Not allowed from this site' }, { status: 403, headers: CORS });
    if (url.pathname !== '/' && await overLimit(env, req.method === 'POST' ? 'RL_CREATE' : 'RL_JOIN', req)) return slowDown();

    if (req.method === 'POST' && url.pathname === '/room') {
      return Response.json({ code: makeCode() }, { headers: CORS });
    }

    const q = url.pathname.match(/^\/queue\/([a-z0-9-]{2,24})$/);
    if (q) {
      if (!LADDERS[q[1]]) return Response.json({ error: 'No such ladder' }, { status: 404, headers: CORS });
      return env.MATCH_QUEUE.get(env.MATCH_QUEUE.idFromName(q[1])).fetch(req);
    }

    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4,12})$/i);
    if (m) {
      const code = m[1].toUpperCase();
      return env.GAME_ROOM.get(env.GAME_ROOM.idFromName(code)).fetch(req);
    }

    return Response.json({ ok: true, service: 'noctem-rooms' }, { headers: CORS });
  },
};

export class MatchQueue {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.busy = false;
  }

  slugOf() { return this.slug || null; }
  waiting() {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      const e = ws.deserializeAttachment();
      if (e && e.uid && ws.readyState === 1) out.push({ ...e, ws });
    }
    return out;
  }

  async ipKey(ip) {
    if (!ip) return '';
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(this.env.RANKED_SECRET || 'q'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(ip)))).slice(0, 16);
  }

  async fetch(req) {
    const url = new URL(req.url);
    const slug = url.pathname.split('/').pop();
    if (req.headers.get('Upgrade') !== 'websocket') return Response.json({ waiting: this.waiting().length }, { headers: CORS });

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const refuse = msg => {
      server.accept();
      try { server.send(JSON.stringify({ type: 'queueError', error: msg })); server.close(1008, 'refused'); } catch (e) { }
      return new Response(null, { status: 101, webSocket: client });
    };
    const L = LADDERS[slug];
    if (!L) return refuse('No such ladder');
    if (!L.live) return refuse('This ladder opens with the 4-player table');
    const t = await verifyTicket(this.env, url.searchParams.get('ticket'));
    if (!t) return refuse('Your pass expired. Try again');
    if (t.l !== slug) return refuse('That pass is for another ladder');
    if (!t.ok) return refuse('Ranked opens after 10 finished online games');

    const uid = String(t.uid);
    for (const old of this.ctx.getWebSockets('u:' + uid)) {
      try { old.serializeAttachment(null); old.send(JSON.stringify({ type: 'queueError', error: 'You queued again from another tab' })); old.close(1000, 'replaced'); } catch (e) { }
    }
    const ip = this.env.QUEUE_SAME_IP_OK === '1' ? '' : await this.ipKey(req.headers.get('CF-Connecting-IP') || '');
    this.ctx.acceptWebSocket(server, ['u:' + uid]);
    server.serializeAttachment({ uid, slug, name: t.n, avatar: t.a, handle: okHandle(t.h), games: Number.isInteger(t.g) && t.g >= 0 ? t.g : 0, rating: +t.r || 1000, ip, at: Date.now() });
    server.send(JSON.stringify({ type: 'queued', ladder: slug, waiting: this.waiting().length }));
    await this.tryMatch(slug);
    await this.armIfNeeded();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    if (m.type === 'leave') { ws.serializeAttachment(null); try { ws.close(1000, 'left'); } catch (e) { } await this.armIfNeeded(); }
    else if (m.type === 'ping') { try { ws.send(JSON.stringify({ type: 'queue', waiting: this.waiting().length })); } catch (e) { } }
  }
  async webSocketClose(ws) { ws.serializeAttachment(null); await this.armIfNeeded(); }
  async webSocketError(ws) { ws.serializeAttachment(null); await this.armIfNeeded(); }

  async armIfNeeded() {
    if (this.waiting().length >= 2) { const cur = await this.ctx.storage.getAlarm(); if (cur == null) await this.ctx.storage.setAlarm(Date.now() + 3000); }
    else await this.ctx.storage.deleteAlarm();
  }

  async alarm() {
    const list = this.waiting();
    const slug = list[0]?.slug;
    if (slug) await this.tryMatch(slug);
    const left = this.waiting();
    for (const e of left) { try { e.ws.send(JSON.stringify({ type: 'queue', waiting: left.length, window: Math.round(this.windowFor(e)) })); } catch (x) { } }
    if (left.length >= 2) await this.ctx.storage.setAlarm(Date.now() + 3000);
  }

  windowFor(e) { return Math.min(WINDOW_MAX, WINDOW + WIDEN_PER_SEC * (Date.now() - e.at) / 1000); }

  async tryMatch(slug) {
    if (this.busy) return;
    this.busy = true;
    try {
      const L = LADDERS[slug];
      if (!L) return;
      const list = this.waiting().sort((a, b) => a.at - b.at);
      const used = new Set();
      for (const a of list) {
        if (used.has(a.uid)) continue;
        const pool = list.filter(b => b !== a && !used.has(b.uid) && Math.abs(b.rating - a.rating) <= Math.min(this.windowFor(a), this.windowFor(b)));
        shuffle(pool);
        const group = [a];
        for (const b of pool) {
          if (group.length === L.seats) break;
          if (b.ip && group.some(g => g.ip === b.ip)) continue;
          group.push(b);
        }
        if (group.length < L.seats) continue;
        group.forEach(g => used.add(g.uid));
        await this.startMatch(L, slug, group);
      }
    } finally { this.busy = false; }
  }

  async startMatch(L, slug, group) {
    group.forEach(g => { try { g.ws.serializeAttachment(null); } catch (e) { } });
    shuffle(group);
    const code = 'R' + makeCode(11);
    let ok = false;
    try {
      const stub = this.env.GAME_ROOM.get(this.env.GAME_ROOM.idFromName(code));
      const r = await stub.fetch('https://rooms/internal/setup', {
        method: 'POST', headers: { 'X-Internal': this.env.RANKED_SECRET, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, ladder: slug, format: L.format, seats: group.map(g => ({ uid: g.uid, name: g.name, avatar: g.avatar, handle: g.handle, games: g.games, rating: Math.round(+g.rating || 1000) })) })
      });
      ok = r.ok;
    } catch (e) { ok = false; }
    for (const g of group) {
      try {
        g.ws.send(JSON.stringify(ok ? { type: 'matched', room: code, ladder: slug } : { type: 'queueError', error: 'Could not open the match. Queue again' }));
        g.ws.close(1000, ok ? 'matched' : 'failed');
      } catch (e) { }
    }
  }
}

export class GameRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.state = null;
    this.toCheck = [];
    this.checking = new Set();
  }

  requeueChecks(state) {
    const m = state.match;
    if (!m || m.started || m.final || state.ranked) return;
    for (const k of Object.keys(m.checks || {})) {
      const c = m.checks[k], d = m.decks[k];
      if (!c || !c.pending || !d || deckSig(d) !== c.k) continue;
      const id = k + ':' + c.k;
      if (this.checking.has(id) || this.toCheck.some(j => j.seat === +k && j.k === c.k)) continue;
      this.toCheck.push({ seat: +k, k: c.k, deck: d, format: m.format || 'FreeformCommander', full: !!m.limits });
    }
  }

  async runChecks() {
    while (this.toCheck.length) {
      const job = this.toCheck.shift(), id = job.seat + ':' + job.k;
      if (this.checking.has(id)) continue;
      this.checking.add(id);
      let r = null;
      try {
        if (!this.env.DECKCHECK) throw new Error('no checker');
        const res = await this.env.DECKCHECK.fetch('https://deckcheck/check', { method: 'POST', body: JSON.stringify({ ...job.deck, format: job.format, full: job.full }) });
        r = res.ok ? await res.json() : null;
      } catch { r = null; }
      this.checking.delete(id);
      const state = await this.loadState(), m = state.match, d = m.decks[job.seat];
      if (!d || m.started || m.final || deckSig(d) !== job.k || (m.format || 'FreeformCommander') !== job.format || !!m.limits !== job.full) continue;
      const seat = state.seats[job.seat];
      if (!seat) continue;
      this.handleAction(state, seat, { type: 'mpChecked', k: job.k, r });
      const started = !state.ranked && state.match.started && !state.match.final && state.match.noted !== state.match.seed;
      if (started) state.match.noted = state.match.seed;
      await this.saveState();
      this.broadcastViews();
      if (started) await this.noteStart(state);
    }
  }

  async loadState() {
    if (this.state) return this.state;
    const saved = await this.ctx.storage.get('room');
    this.state = saved || {
      createdAt: Date.now(),
      format: 'Commander',
      startingLife: 40,
      turn: 1,
      activeSeat: 0,
      seats: [],
      log: [],
      match: null,
      ranked: null,
    };
    if (!this.state.match) this.state.match = freshMatch();
    const m = this.state.match;
    m.conceded = m.conceded || {}; m.results = m.results || {}; if (m.final === undefined) m.final = null; m.checks = m.checks || {};
    this.state.ranked = this.state.ranked || null;
    if (Array.isArray(m.actions) && m.actions.length) {
      const batch = {};
      for (const a of m.actions) batch['a:' + String(a.seq).padStart(7, '0')] = a;
      const ks = Object.keys(batch);
      for (let i = 0; i < ks.length; i += 128) await this.ctx.storage.put(Object.fromEntries(ks.slice(i, i + 128).map(k => [k, batch[k]])));
    } else {
      const rows = await this.ctx.storage.list({ prefix: 'a:' });
      m.actions = [...rows.values()].sort((x, y) => x.seq - y.seq);
    }
    this.cids = new Set(m.actions.map(a => a.cid).filter(Boolean));
    return this.state;
  }

  async saveState() {
    if (!this.state) return;
    const { actions, ...match } = this.state.match;
    await this.ctx.storage.put('room', { ...this.state, match: { ...match, actions: [] } });
  }

  async clearMoves() {
    const keys = [...(await this.ctx.storage.list({ prefix: 'a:' })).keys()];
    for (let i = 0; i < keys.length; i += 128) await this.ctx.storage.delete(keys.slice(i, i + 128));
    this.cids = new Set();
  }

  allReady(state) {
    const m = state.match, n = this.seatsNeeded(state), all = [...Array(n).keys()];
    if (!m || m.started || m.final || !(state.seats.length >= n && all.every(i => m.decks[i]))) return false;
    if (!state.ranked && m.solo == null && CHECKED.includes(m.format || 'FreeformCommander') && !all.every(i => m.checks[i] && m.checks[i].ok && m.checks[i].k === deckSig(m.decks[i]))) return false;
    return true;
  }

  hostSeat(state) {
    const h = Number.isInteger(state.host) ? state.host : 0, s = state.seats[h];
    if (state.ranked || !s || !s.goneAt) return h;
    const n = state.seats.find(x => !x.goneAt);
    return n ? n.seat : h;
  }

  seatsNeeded(state) { return state.ranked ? state.ranked.seats : Math.min(4, Math.max(2, +state.size || 2)); }

  async fetch(req) {
    const state = await this.loadState();
    const url = new URL(req.url);
    const cm = url.pathname.match(/^\/room\/([A-Z0-9]{4,12})$/i);
    if (cm && !state.code) state.code = cm[1].toUpperCase();

    if (url.pathname === '/internal/setup') {
      if (req.method !== 'POST' || !this.env.RANKED_SECRET || req.headers.get('X-Internal') !== this.env.RANKED_SECRET) return new Response('no', { status: 403 });
      if (state.seats.length || state.match.started) return new Response('taken', { status: 409 });
      const b = await req.json();
      const L = LADDERS[b.ladder];
      if (!L || !Array.isArray(b.seats) || b.seats.length !== L.seats || !/^[A-Z0-9]{4,12}$/.test(b.code || '')) return new Response('bad', { status: 400 });
      state.code = b.code;
      state.ranked = { ladder: b.ladder, seats: L.seats, readyBy: Date.now() + readyMs(this.env) };
      state.format = L.format;
      state.startingLife = L.format === 'Commander' ? 40 : 20;
      state.match.format = L.format;
      state.seats = b.seats.map((s, i) => {
        const seat = newSeat(i, 'u' + s.uid, String(s.name || 'Player').slice(0, 32), String(s.avatar || '').slice(0, 300), state.startingLife);
        seat.rating = Number.isFinite(+s.rating) ? Math.round(+s.rating) : null;
        seat.games = Number.isInteger(s.games) && s.games >= 0 ? s.games : 0;
        seat.handle = okHandle(s.handle);
        return seat;
      });
      state.log.push({ at: Date.now(), seat: -1, text: 'Ranked match found' });
      await this.saveState();
      await this.arm(state.ranked.readyBy + 500);
      return new Response('ok');
    }

    if (req.headers.get('Upgrade') !== 'websocket') {
      return Response.json({
        seats: state.seats.map(s => ({ seat: s.seat, name: s.name, ready: s.ready, deckName: state.ranked ? '' : s.deckName })),
        format: state.format,
        turn: state.turn,
        started: !!state.match?.started,
        ranked: state.ranked ? state.ranked.ladder : null,
      }, { headers: CORS });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const t = await verifyTicket(this.env, url.searchParams.get('ticket'));

    let playerId, name, avatar, handle = '';
    if (t) { playerId = 'u' + t.uid; name = String(t.n || 'Player').slice(0, 32); avatar = String(t.a || '').slice(0, 300); handle = okHandle(t.h); }
    else {
      playerId = 'g' + String(url.searchParams.get('pid') || crypto.randomUUID()).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
      const raw = (url.searchParams.get('name') || '').trim(); name = (raw && raw !== 'Player' ? raw : 'Guest #' + (1000 + [...playerId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9000, 7))).slice(0, 28);
      avatar = (url.searchParams.get('avatar') || '').slice(0, 300);
    }

    let seatObj = state.seats.find(s => s.id === playerId);
    if (!t || (state.ranked && !seatObj)) {
      this.ctx.acceptWebSocket(server, ['seat:-1']);
      server.send(JSON.stringify({ type: 'denied', error: !t ? 'Sign in to play online' : 'This ranked match is for other players' }));
      server.close(1008, 'denied');
      return new Response(null, { status: 101, webSocket: client });
    }
    if (!seatObj && !state.ranked && !state.match.started && !state.match.final) {
      const free = state.seats.find(s => s.goneAt && !this.ctx.getWebSockets(`seat:${s.seat}`).some(w => w.readyState === 1));
      if (free) {
        const fresh = newSeat(free.seat, playerId, name, avatar, state.startingLife);
        state.seats[free.seat] = fresh;
        seatObj = fresh;
        state.log.push({ at: Date.now(), seat: fresh.seat, text: `${name} took an open seat` });
      }
    }
    if (!seatObj && state.seats.length < (state.ranked ? state.ranked.seats : Math.min(4, Math.max(2, +state.size || 4))) && !state.match.started) {
      seatObj = newSeat(state.seats.length, playerId, name, avatar, state.startingLife);
      state.seats.push(seatObj);
    }
    if (seatObj) { seatObj.goneAt = null; if (!state.ranked) { seatObj.name = name; seatObj.avatar = avatar; seatObj.handle = handle; } }
    await this.saveState();

    const seatNum = seatObj ? seatObj.seat : -1;
    this.ctx.acceptWebSocket(server, [`seat:${seatNum}`]);
    server.serializeAttachment({ seat: seatNum, id: playerId, name });

    this.broadcastViews();
    this.requeueChecks(state);
    if (this.toCheck.length) this.ctx.waitUntil(this.runChecks());
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const state = await this.loadState();
    const meta = ws.deserializeAttachment() || { seat: -1 };
    let msg;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); }
    catch { return; }

    if (msg.type === 'sync') {
      const from = Math.max(0, Math.floor(+msg.from || 0));
      if (state.match.own && state.match.own.on) { const o = await this.ctx.storage.get('own'); if (o) { try { ws.send(JSON.stringify({ type: 'mpOwnState', ...o })); } catch {} } }
      const actions = state.match.actions.slice(from);
      try { ws.send(JSON.stringify({ type: 'mpBatch', from, actions })); } catch {}
      return;
    }

    const seat = state.seats[meta.seat];
    if (!seat || msg.type === 'mpChecked') return;
    this.requeueChecks(state);

    if (msg.type === 'mpAction') {
      const ev = this.handleAction(state, seat, msg);
      if (!ev) return;
      await this.ctx.storage.put('a:' + String(ev.seq).padStart(7, '0'), ev);
      if (ev.concede) await this.saveState();
      this.sendAll(JSON.stringify(ev));
      if (ev.concede) await this.tryFinish(state);
      return;
    }

    if (msg.type === 'mpResult') {
      this.takeResult(state, seat, msg);
      await this.tryFinish(state);
      return;
    }

    const wasReset = msg.type === 'mpReset' && !state.ranked;
    this.handleAction(state, seat, msg);
    if (wasReset) await this.clearMoves();
    const fresh = !state.ranked && state.match.started && !state.match.final && state.match.noted !== state.match.seed;
    if (fresh) state.match.noted = state.match.seed;
    await this.saveState();
    this.broadcastViews();
    if (fresh) await this.noteStart(state);
    if (this.toCheck.length) await this.runChecks();
  }

  async webSocketClose(ws) {
    try { ws.close(); } catch (e) { }
    await this.noteGone(ws);
  }
  async webSocketError(ws) { await this.noteGone(ws); }

  async noteGone(ws) {
    const state = await this.loadState();
    const meta = ws.deserializeAttachment() || { seat: -1 };
    const seat = state.seats[meta.seat];
    if (!seat) return;
    const still = this.ctx.getWebSockets(`seat:${seat.seat}`).some(s => s !== ws && s.readyState === 1);
    if (still || seat.goneAt) return;
    const was = this.hostSeat(state);
    seat.goneAt = Date.now();
    const m = state.match;
    if (!state.ranked && !m.started && !m.final) {
      seat.ready = false;
      delete m.decks[seat.seat];
      delete m.checks[seat.seat];
      const now = this.hostSeat(state);
      if (now !== was) state.host = now;
      state.log.push({ at: Date.now(), seat: seat.seat, text: `${seat.name} left the room` + (now !== was && state.seats[now] ? `. ${state.seats[now].name} is now the host` : '') });
      await this.saveState();
      this.broadcastViews();
      return;
    }
    await this.saveState();
    if (m.started && !m.final && m.solo == null) await this.arm(seat.goneAt + awayMs(this.env) + 500);
  }

  async arm(t) {
    const cur = await this.ctx.storage.getAlarm();
    if (cur == null || t < cur || cur <= Date.now()) await this.ctx.storage.setAlarm(t);
  }

  async alarm() {
    const state = await this.loadState();
    const m = state.match, now = Date.now();
    let next = null;
    const later = t => { next = next == null ? t : Math.min(next, t); };

    if (state.ranked && !m.started && !m.final) {
      if (now >= state.ranked.readyBy) {
        m.final = { void: 'Not everyone readied up in time. No rating change', at: now };
        state.log.push({ at: now, seat: -1, text: 'Match cancelled: not everyone readied up' });
        await this.saveState();
        this.broadcastViews();
      } else later(state.ranked.readyBy + 500);
    }

    if (m.started && !m.final && m.solo == null) {
      for (const s of state.seats) {
        if (!s.goneAt || m.conceded[s.seat] != null) continue;
        if (now - s.goneAt >= awayMs(this.env)) {
          const ev = this.concedeEvent(m, s.seat, 'away');
          await this.ctx.storage.put('a:' + String(ev.seq).padStart(7, '0'), ev);
          state.log.push({ at: now, seat: s.seat, text: `${s.name} was away for 2 minutes and conceded` });
          await this.saveState();
          this.sendAll(JSON.stringify(ev));
        } else later(s.goneAt + awayMs(this.env) + 500);
      }
      await this.tryFinish(state);
      if (m.waitSince && !m.final) later(m.waitSince + REPORT_WAIT_MS + 200);
    }

    if (m.final && m.reportPending) {
      await this.report(state);
      if (m.reportPending && (m.reportTries || 0) < 20) later(now + 30000);
    }
    if (next != null) await this.arm(next);
  }

  concedeEvent(m, seatNum, why) {
    const ev = {
      type: 'mpAction', seq: m.actions.length, op: 'a', actor: seatNum,
      action: { type: 'Concede', data: { player_id: seatNum } }, concede: why
    };
    m.actions.push(ev);
    m.conceded[seatNum] = ev.seq;
    return ev;
  }

  takeResult(state, seat, msg) {
    const m = state.match;
    if (!m.started || m.final) return;
    const n = this.seatsNeeded(state), p = msg.places;
    if (!p || typeof p !== 'object') return;
    const places = {};
    for (let i = 0; i < n; i++) {
      const v = p[i];
      if (!Number.isInteger(v) || v < 1 || v > n) return;
      places[i] = v;
    }
    if (!Object.values(places).includes(1)) return;
    m.results[seat.seat] = { places, turn: Number.isInteger(msg.turn) && msg.turn > 0 && msg.turn < 10000 ? msg.turn : null, hash: String(msg.hash || '').slice(0, 200) };
  }

  async tryFinish(state) {
    const m = state.match;
    if (!m.started || m.final) return;
    const n = this.seatsNeeded(state), seats = [...Array(n).keys()];
    const out = seats.filter(s => m.conceded[s] != null), alive = seats.filter(s => m.conceded[s] == null);
    const reports = Object.entries(m.results).map(([s, r]) => ({ seat: +s, ...r }));
    const turnOf = () => { const r = reports.find(x => alive.includes(x.seat) && x.turn) || reports.find(x => x.turn); return r ? r.turn : null; };

    if (alive.length <= 1 && out.length) {
      const turn = turnOf();
      if (turn == null && reports.length === 0) {
        if (!m.waitSince) { m.waitSince = Date.now(); await this.saveState(); await this.arm(m.waitSince + REPORT_WAIT_MS + 200); }
        if (Date.now() - m.waitSince < REPORT_WAIT_MS) return;
      }
      const order = out.slice().sort((a, b) => m.conceded[b] - m.conceded[a]);
      const places = {};
      let p = 1;
      if (alive.length) places[alive[0]] = p++;
      for (const s of order) places[s] = p++;
      return this.finish(state, { places, turn, how: 'concede' });
    }

    if (!alive.every(s => m.results[s])) return;
    const key = r => JSON.stringify([r.places, r.hash]);
    const first = m.results[alive[0]];
    if (!alive.every(s => key(m.results[s]) === key(first))) {
      return this.finish(state, { void: 'The screens disagreed about how the game ended. No rating change' });
    }
    if (out.some(s => first.places[s] === 1 && alive.length)) return this.finish(state, { void: 'Result did not match the concessions. No rating change' });
    return this.finish(state, { places: first.places, turn: first.turn, how: 'played' });
  }

  async finish(state, f) {
    const m = state.match;
    m.final = { ...f, at: Date.now() };
    delete m.waitSince;
    const casualOk = !state.ranked && m.solo == null && state.seats.length >= 2 && state.seats.slice(0, this.seatsNeeded(state)).every(s => s.id && s.id[0] === 'u');
    m.reportPending = !!(state.ranked || (casualOk && !f.void));
    state.log.push({ at: Date.now(), seat: -1, text: f.void ? 'Match void' : 'Match over' });
    await this.saveState();
    this.broadcastViews();
    if (m.reportPending) {
      await this.report(state);
      if (m.reportPending) await this.arm(Date.now() + 30000);
    }
  }

  async report(state) {
    const m = state.match, f = m.final, n = this.seatsNeeded(state);
    const turnsTaken = (seat, T) => { let c = 0; for (let t = 1; t <= T; t++) if ((m.first + t - 1) % n === seat) c++; return c; };
    const body = {
      kind: state.ranked ? 'ranked' : 'casual',
      ladder: state.ranked ? state.ranked.ladder : null,
      room: this.code(state), seed: String(m.seed), started: m.startedAt || null,
      turns: f.turn || null, moves: m.actions.length, hash: f.void ? null : String(f.how || ''),
      void: f.void || undefined,
      players: state.seats.slice(0, n).map(s => ({
        uid: s.id.slice(1), seat: s.seat,
        place: f.places ? f.places[s.seat] : 1,
        early: m.conceded[s.seat] != null && f.turn != null && turnsTaken(s.seat, f.turn) < 2,
        deck: (m.decks[s.seat] && m.decks[s.seat].name) || '',
        cmdr: (m.decks[s.seat] && (m.decks[s.seat].commander || []).join(' + ')) || ''
      }))
    };
    if (body.players.some(p => !/^\d{1,15}$/.test(p.uid))) { m.reportPending = false; await this.saveState(); return; }
    m.reportTries = (m.reportTries || 0) + 1;
    try {
      const raw = JSON.stringify(body);
      if (!this.env.ACCOUNTS) throw new Error('no ACCOUNTS binding');
      const r = await this.env.ACCOUNTS.fetch('https://tabletop-api/internal/result', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ranked-Sig': await signBody(this.env, raw) }, body: raw
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && !j.error) {
        m.reportPending = false;
        if (j.results) m.rated = Object.fromEntries(j.results.map(x => [x.seat, { before: x.before, after: x.after, delta: x.delta, tier: x.tier, games: x.games }]));
      } else if (j.error) { m.reportPending = false; m.reportError = String(j.error).slice(0, 120); }
    } catch (e) { }
    await this.saveState();
    this.broadcastViews();
  }

  async noteStart(state) {
    const m = state.match, n = this.seatsNeeded(state);
    const players = state.seats.slice(0, n).filter(s => /^u\d{1,15}$/.test(s.id)).map(s => ({
      uid: s.id.slice(1), seat: s.seat, place: 0
    }));
    if (players.length < 2 || !this.env.ACCOUNTS) return;
    const raw = JSON.stringify({ kind: 'casual', phase: 'start', room: this.code(state), seed: String(m.seed), started: m.startedAt || Date.now(), players });
    try {
      await this.env.ACCOUNTS.fetch('https://tabletop-api/internal/result', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ranked-Sig': await signBody(this.env, raw) }, body: raw
      });
    } catch (e) { }
  }

  code(state) { return state.code || 'X' + this.ctx.id.toString().slice(0, 11).toUpperCase(); }

  handleAction(state, seat, msg) {
    const pushLog = (text) => {
      state.log.push({ at: Date.now(), seat: seat.seat, text });
      if (state.log.length > 80) state.log.shift();
    };
    const deckFrom = msg => {
      const commander = Array.isArray(msg.commander) ? msg.commander.slice(0, 4).map(x => String(x).slice(0, 160)) : [];
      return {
        name: String(msg.name || seat.deckName || 'Deck').slice(0, 60),
        main: Array.isArray(msg.main) ? msg.main.slice(0, 2000).map(x => String(x).slice(0, 160)) : [],
        commander,
        cart: cmdrArt(msg.cart, commander),
        printings: printRows(msg.printings),
      };
    };

    const startIfReady = (go) => {
      const m = state.match, n = this.seatsNeeded(state), all = [...Array(n).keys()];
      if (!this.allReady(state)) return;
      if (!state.ranked && !go) return;
      m.server = !state.ranked;
      m.started = true;
      m.creator = this.hostSeat(state);
      m.startedAt = Date.now();
      m.seed = 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 1e9;
      m.first = crypto.getRandomValues(new Uint8Array(1))[0] % n;
      m.actions = [];
      state.seats.forEach(q => { delete q.jam; });
      pushLog('Match started');
    };

    switch (msg.type) {
      case 'mpReady': {
        const m = state.match;
        if (m.started || m.final) return null;
        m.decks[seat.seat] = deckFrom(msg);
        delete m.checks[seat.seat];
        seat.deckName = m.decks[seat.seat].name;
        seat.ready = true;
        const fmt = m.format || 'FreeformCommander';
        if (!state.ranked && CHECKED.includes(fmt)) {
          const k = deckSig(m.decks[seat.seat]);
          m.checks[seat.seat] = { pending: true, k };
          this.toCheck.push({ seat: seat.seat, k, deck: m.decks[seat.seat], format: fmt, full: !!m.limits });
          return null;
        }
        startIfReady();
        return null;
      }

      case 'mpLife': {
        const m = state.match, n = Math.round(+msg.n);
        if (state.ranked || m.started || m.final || seat.seat !== this.hostSeat(state) || ![20, 30, 40].includes(n) || state.startingLife === n) return null;
        state.startingLife = n;
        state.seats.forEach(s => { s.life = n; });
        pushLog(`${seat.name} set starting life to ${n}`);
        return null;
      }

      case 'mpTimer': {
        const m = state.match, n = Math.round(+msg.n);
        if (state.ranked || m.started || m.final || seat.seat !== this.hostSeat(state) || ![0, 60, 120, 300].includes(n) || (state.timer || 0) === n) return null;
        state.timer = n;
        pushLog(n ? `${seat.name} set a ${n < 120 ? n + ' second' : n / 60 + ' minute'} turn timer` : `${seat.name} turned the timer off`);
        return null;
      }

      case 'mpStart': {
        if (state.ranked || state.match.started || seat.seat !== this.hostSeat(state) || !this.allReady(state)) return null;
        startIfReady(true);
        return null;
      }

      case 'mpSeats': {
        const m = state.match, n = Math.round(+msg.n);
        if (state.ranked || m.started || m.final || seat.seat !== this.hostSeat(state) || !(n >= 2 && n <= 4) || n < state.seats.length || +state.size === n) return null;
        state.size = n;
        m.decks = {};
        m.checks = {};
        state.seats.forEach(s => { s.ready = false; });
        pushLog(`${seat.name} set the table to ${n} players`);
        return null;
      }

      case 'mpLimits': {
        const m = state.match;
        if (state.ranked || m.started || m.final || seat.seat !== this.hostSeat(state)) return null;
        const lo = Math.round(+msg.lo), hi = Math.round(+msg.hi);
        if (m.format === 'NoctemAnything' && !msg.off) return null;
        const top = (m.format || 'FreeformCommander') === 'NoctemCommander' ? 5 : 6;
        const L = msg.off ? null : (lo >= 1 && hi <= top && lo <= hi ? { lo, hi } : undefined);
        if (L === undefined || JSON.stringify(m.limits || null) === JSON.stringify(L)) return null;
        m.limits = L;
        m.checks = {};
        m.decks = {};
        state.seats.forEach(s => { s.ready = false; });
        const lb = n => n === 6 ? '5 (cEDH)' : String(n);
        pushLog(L ? `${seat.name} set the room to ${L.lo === L.hi ? 'bracket ' + lb(L.lo) : 'brackets ' + lb(L.lo) + ' to ' + lb(L.hi)}` : `${seat.name} removed the bracket limits`);
        return null;
      }

      case 'mpChecked': {
        const m = state.match, d = m.decks[seat.seat], r = msg.r;
        if (!d || m.started || m.final || deckSig(d) !== msg.k) return null;
        const fmt = m.format || 'FreeformCommander', L = m.limits;
        let ok = true, why = '', b = null, p = null;
        if (!r || r.err) {
          if (L) { ok = false; why = 'the deck check couldn\'t run right now. Ready up again in a moment'; }
          else pushLog(`${seat.name}'s deck couldn't be checked right now, so it was let in`);
        } else {
          const probs = [];
          if (Array.isArray(r.deckIssues) && r.deckIssues.length) probs.push(r.deckIssues.join('; '));
          if (r.nIssues > 0) probs.push(`${r.nIssues} card${r.nIssues === 1 ? ' breaks' : 's break'} the ${FMT_NAME(fmt)} rules: ${(r.issues || []).slice(0, 2).map(x => { const s = String(x).replace(/[.\s]+$/, ''), i = s.indexOf(': '); return i > 0 ? `${s.slice(0, i)} (${s[i + 2].toLowerCase()}${s.slice(i + 3)})` : s; }).join('; ')}${r.nIssues > 2 ? ' and more' : ''}`);
          if (L) {
            b = fmt !== 'NoctemCommander' && r.bracket === 5 && r.cedh ? 6 : Math.round(+r.bracket) || null;
            p = Number.isFinite(+r.power) && r.power != null ? Math.round(r.power * 10) / 10 : null;
            if (!(b >= L.lo && b <= L.hi)) {
              const names = fmt === 'NoctemCommander' ? { 1: 'Battlecruiser', 2: 'Clash', 3: 'High-Power', 4: 'Limitless', 5: 'cEDH' } : { 1: 'Exhibition', 2: 'Battlecruiser', 3: 'Clash', 4: 'High-Power', 5: 'Unlimited', 6: 'cEDH' };
              const num = n => n === 6 ? 5 : n, rng = L.lo === L.hi ? `bracket ${num(L.lo)} · ${names[L.lo]}` : `brackets ${num(L.lo)} to ${num(L.hi)} · ${names[L.lo]} to ${names[L.hi]}`;
              probs.push(`it's bracket ${num(b)} · ${names[b] || '?'}, and this room is ${rng}`);
            }
          }
          if (probs.length) { ok = false; why = probs.map((x, i) => { const s = String(x).replace(/[.\s]+$/, ''); return i ? s[0].toUpperCase() + s.slice(1) : s; }).join('. ').slice(0, 300); }
        }
        m.checks[seat.seat] = { ok, b, p, why, k: msg.k };
        if (!ok) {
          delete m.decks[seat.seat];
          seat.ready = false;
          pushLog(`${seat.name}'s deck can't play in this room: ${why}`);
        } else startIfReady();
        return null;
      }

      case 'mpServer': {
        const m = state.match;
        if (msg.fail) {
          if (!m.started || m.final || !m.server || Date.now() - (m.startedAt || 0) > 180000) return null;
          m.started = false; m.server = false; m.srv = null; m.actions = []; delete m.startedAt;
          pushLog('The game server is unavailable. Try again in a minute');
          return null;
        }
        if (!m.started || m.final || !m.server || m.srv || seat.seat !== (Number.isInteger(m.creator) ? m.creator : 0)) return null;
        const code = String(msg.code || '').toUpperCase();
        if (!/^[A-Z0-9]{4,12}$/.test(code)) return null;
        m.srv = { code };
        return null;
      }

      case 'mpOwn': {
        const m = state.match;
        if (state.ranked || !m.started || m.final || !m.server || !m.srv || (m.own && (m.own.on || m.own.busy))) return null;
        m.own = m.own || { votes: {}, map: {} };
        m.own.map = m.own.map || {};
        if (Number.isInteger(msg.pid) && msg.pid >= 0 && msg.pid < 6) m.own.map[seat.seat] = msg.pid;
        if (msg.yes && m.own.map[seat.seat] == null) return null;
        if (msg.yes) m.own.votes[seat.seat] = Date.now(); else delete m.own.votes[seat.seat];
        delete m.own.err;
        const need = state.seats.filter(q => q && !q.goneAt && m.conceded[q.seat] == null).map(q => q.seat);
        if (msg.yes) pushLog(`${seat.name} wants to continue on their own devices`);
        if (need.length && need.every(k => m.own.votes[k])) { m.own.busy = true; this.ctx.waitUntil(this.goOwn()); }
        return null;
      }

      case 'mpSolo': {
        const m = state.match;
        if (m.started || state.ranked) return null;
        const deck = deckFrom(msg);
        if (!deck.commander.length) return null;
        const other = seat.seat === 0 ? 1 : 0;
        m.decks = { [seat.seat]: deck, [other]: { ...deck, name: 'Goldfish' } };
        m.solo = seat.seat;
        seat.deckName = deck.name;
        seat.ready = true;
        m.started = true;
        m.startedAt = Date.now();
        m.seed = 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 1e9;
        m.first = crypto.getRandomValues(new Uint8Array(1))[0] % 2;
        m.actions = [];
        state.seats.forEach(q => { delete q.jam; });
        pushLog(`${seat.name} started a solo test`);
        return null;
      }

      case 'mpAction': {
        const m = state.match;
        if (!m || !m.started || m.final) return null;
        if (msg.op !== 'i' && msg.op !== 'a') return null;
        if (m.actions.length >= 20000) return null;
        const cid = typeof msg.cid === 'string' ? msg.cid.slice(0, 40) : '';
        if (cid && this.cids.has(cid)) return null;
        const forGoldfish = msg.actor === 'opp' && m.solo != null && m.solo === seat.seat;
        const actor = forGoldfish ? (seat.seat === 0 ? 1 : 0) : seat.seat;
        let action = msg.op === 'a' ? msg.action : undefined;
        const concede = !!(action && action.type === 'Concede');
        if (concede) {
          if (m.conceded[actor] != null) return null;
          action = { type: 'Concede', data: { player_id: actor } };
        }
        const ev = {
          type: 'mpAction',
          seq: m.actions.length,
          op: msg.op,
          actor,
          sub: msg.op === 'i' ? msg.sub : undefined,
          cid: cid || undefined,
          fp: msg.op === 'i' && msg.fp && typeof msg.fp === 'object' && JSON.stringify(msg.fp).length < 20000 ? msg.fp : undefined,
          action,
          concede: concede ? 'player' : undefined,
        };
        m.actions.push(ev);
        if (cid) this.cids.add(cid);
        if (concede) { m.conceded[actor] = ev.seq; pushLog(`${state.seats[actor] ? state.seats[actor].name : 'A player'} conceded`); }
        return ev;
      }

      case 'mpJam': {
        const m = state.match;
        if (m.started || m.final) return null;
        const now = Date.now();
        if (seat.jamAt && now - seat.jamAt < 300) return null;
        seat.jamAt = now;
        const loop = cleanJam(msg.loop);
        if (loop) { loop.v = now; seat.jam = loop; } else delete seat.jam;
        return null;
      }

      case 'mpFormat': {
        const m = state.match;
        if (state.ranked || m.started || seat.seat !== this.hostSeat(state) || !ROOM_FORMATS.includes(msg.format)) return null;
        if ((m.format || 'FreeformCommander') === msg.format) return null;
        m.format = msg.format;
        m.decks = {};
        m.checks = {};
        if (m.limits && msg.format === 'NoctemCommander' && m.limits.hi > 5) m.limits = { lo: Math.min(m.limits.lo, 5), hi: 5 };
        if (msg.format === 'NoctemAnything' || !/Commander/.test(msg.format)) m.limits = null;
        state.seats.forEach(s => { s.ready = false; });
        pushLog(`${seat.name} set the format to ${FMT_NAME(msg.format)}`);
        return null;
      }

      case 'mpReset': {
        if (state.ranked) return null;
        const keep = state.match.format, lim = state.match.limits;
        state.match = freshMatch();
        if (keep) state.match.format = keep;
        if (lim) state.match.limits = lim;
        state.seats.forEach(s => { s.ready = false; });
        pushLog(`${seat.name} reset the match`);
        return null;
      }

      case 'loadDeck': {
        if (state.match?.started && seat.ready) return null;
        const cards = Array.isArray(msg.cards) ? msg.cards.slice(0, 2000) : [];
        seat.deckName = String(msg.name || 'Deck').slice(0, 60);
        seat.command = [];
        seat.library = [];
        seat.hand = [];
        seat.battlefield = [];
        seat.graveyard = [];
        seat.exile = [];
        seat.life = state.startingLife;
        seat.poison = 0;

        let oid = 1;
        for (const c of cards) {
          const qty = Math.min(Math.max(1, +c.qty || 1), 40);
          for (let i = 0; i < qty; i++) {
            const obj = {
              oid: `${seat.seat}-${oid++}`,
              name: String(c.name || 'Card').slice(0, 80),
              img: String(c.img || '').slice(0, 300),
              tapped: false,
              counters: 0,
              x: 0.15 + Math.random() * 0.7,
              y: 0.25 + Math.random() * 0.5,
            };
            if (c.section === 'cmdr') seat.command.push(obj);
            else seat.library.push(obj);
          }
        }
        shuffle(seat.library);
        for (let i = 0; i < 7 && seat.library.length; i++) seat.hand.push(seat.library.pop());
        seat.ready = true;
        pushLog(`${seat.name} loaded ${seat.deckName}`);
        return null;
      }

      case 'draw': {
        const n = Math.min(Math.max(1, +msg.count || 1), 10);
        let drawn = 0;
        for (let i = 0; i < n && seat.library.length; i++) {
          seat.hand.push(seat.library.pop());
          drawn++;
        }
        if (drawn) pushLog(`${seat.name} drew ${drawn}`);
        return null;
      }

      case 'shuffle': {
        shuffle(seat.library);
        pushLog(`${seat.name} shuffled their library`);
        return null;
      }

      case 'mulligan': {
        while (seat.hand.length) seat.library.push(seat.hand.pop());
        shuffle(seat.library);
        for (let i = 0; i < 7 && seat.library.length; i++) seat.hand.push(seat.library.pop());
        pushLog(`${seat.name} took a mulligan`);
        return null;
      }

      case 'moveCard': {
        const ZONES = ['hand', 'battlefield', 'graveyard', 'exile', 'command', 'library'];
        if (!ZONES.includes(msg.from) || !ZONES.includes(msg.to)) return null;
        const src = seat[msg.from], dst = seat[msg.to];
        const idx = src.findIndex(c => c.oid === msg.oid);
        if (idx < 0) return null;
        const [card] = src.splice(idx, 1);
        if (msg.to !== 'battlefield') { card.tapped = false; card.counters = 0; }
        if (typeof msg.x === 'number') card.x = clamp01(msg.x);
        if (typeof msg.y === 'number') card.y = clamp01(msg.y);
        if (msg.to === 'library' && msg.position === 'bottom') dst.unshift(card);
        else dst.push(card);
        if (msg.from !== 'hand' || msg.to !== 'library') pushLog(`${seat.name} moved ${card.name} to ${msg.to}`);
        return null;
      }

      case 'tapCard': {
        const card = seat.battlefield.find(c => c.oid === msg.oid);
        if (card) card.tapped = !card.tapped;
        return null;
      }

      case 'untapAll': {
        seat.battlefield.forEach(c => { c.tapped = false; });
        pushLog(`${seat.name} untapped all permanents`);
        return null;
      }

      case 'setCounter': {
        const card = seat.battlefield.find(c => c.oid === msg.oid);
        if (card) card.counters = Math.max(-99, Math.min(999, (+card.counters || 0) + (+msg.delta || 0)));
        return null;
      }

      case 'setLife': {
        seat.life = Math.max(-999, Math.min(9999, (+seat.life || 0) + (+msg.delta || 0)));
        pushLog(`${seat.name} life is now ${seat.life}`);
        return null;
      }

      case 'passTurn': {
        if (state.seats.length) {
          state.activeSeat = (state.activeSeat + 1) % state.seats.length;
          if (state.activeSeat === 0) state.turn++;
          pushLog(`${seat.name} passed the turn (Turn ${state.turn})`);
        }
        return null;
      }

      case 'rollDice': {
        const sides = Math.min(Math.max(2, +msg.sides || 20), 100);
        const val = 1 + Math.floor(Math.random() * sides);
        pushLog(`${seat.name} rolled d${sides}: ${val}`);
        return null;
      }

      case 'chat': {
        const text = String(msg.text || '').trim().slice(0, 200);
        if (text) pushLog(`${seat.name}: ${text}`);
        return null;
      }
    }
    return null;
  }

  viewFor(viewerSeat) {
    const s = this.state, m = s.match;
    const hide = !!(m && !m.started);
    let decks = m ? m.decks : null;
    if (m && (hide || m.server)) {
      decks = {};
      for (const k of Object.keys(m.decks)) decks[k] = +k === viewerSeat ? m.decks[k] : { name: s.ranked ? '' : (m.decks[k].name || ''), ...(m.started && m.decks[k].cart ? { cart: m.decks[k].cart } : {}) };
    }
    const checks = {};
    if (m && m.checks) for (const k of Object.keys(m.checks)) { const c = m.checks[k]; checks[k] = { ok: !!c.ok, pending: !!c.pending, b: c.b, p: c.p, why: c.why, k: c.k }; }
    return {
      type: 'state',
      you: viewerSeat,
      host: this.hostSeat(s),
      format: s.format,
      turn: s.turn,
      activeSeat: s.activeSeat,
      log: s.log.slice(-30),
      ranked: s.ranked ? { ladder: s.ranked.ladder, seats: s.ranked.seats, readyBy: s.ranked.readyBy } : null,
      match: m && {
        started: m.started, seed: m.seed, first: m.first, decks, solo: m.solo, moves: (m.actions || []).length,
        format: m.format || 'FreeformCommander', seats: this.seatsNeeded(s), conceded: m.conceded,
        final: m.final || null, rated: m.rated || null, limits: m.limits || null, checks,
        server: !!m.server, srv: m.srv || null, own: m.own ? { on: !!m.own.on, votes: Object.keys(m.own.votes || {}).map(Number), err: m.own.err || null, busy: !!m.own.busy, at: m.own.at || null } : null, creator: Number.isInteger(m.creator) ? m.creator : 0, allReady: this.allReady(s), life: s.startingLife || 40, timer: s.timer || 0
      },
      seats: s.seats.map(p => ({
        seat: p.seat,
        id: p.id[0] === 'u' ? p.id : 'guest',
        name: p.name,
        avatar: p.avatar,
        handle: p.handle || '',
        rating: p.rating == null ? null : p.rating,
        games: p.rating == null ? null : (p.games || 0),
        ready: p.ready,
        away: !!p.goneAt,
        jam: hide && p.jam ? p.jam : null,
        life: p.life,
        poison: p.poison,
        deckName: s.ranked && hide && p.seat !== viewerSeat ? '' : p.deckName,
        libraryCount: p.library.length,
        handCount: p.hand.length,
        hand: p.seat === viewerSeat ? p.hand : null,
        battlefield: p.battlefield,
        graveyard: p.graveyard,
        exile: p.exile,
        command: p.command,
      })),
    };
  }

  sendAll(payload) {
    for (const sock of this.ctx.getWebSockets()) { try { sock.send(payload); } catch {} }
  }

  async goOwn() {
    const state = await this.loadState(), m = state.match;
    const done = async (err, o) => {
      const s2 = await this.loadState(), m2 = s2.match;
      if (!m2.own) return;
      m2.own.busy = false;
      if (o) { m2.own.on = true; m2.own.at = Date.now(); m2.actions = []; m2.conceded = {}; await this.clearMoves(); await this.ctx.storage.put('own', o); s2.log.push({ at: Date.now(), seat: -1, text: 'The table continued on their own devices' }); if (s2.log.length > 80) s2.log.shift(); }
      else { m2.own.err = err; m2.own.votes = {}; }
      await this.saveState();
      if (o) this.sendAll(JSON.stringify({ type: 'mpOwnState', ...o }));
      this.broadcastViews();
      if (o) await this.arm(Date.now() + 1000);
    };
    try {
      if (!this.env.GAME) return done('This room can’t reach saved games');
      const code = m.srv.code, exp = Math.floor(Date.now() / 1000) + 60;
      const sig = b64u(new Uint8Array(await crypto.subtle.sign('HMAC', await rankedKey(this.env), new TextEncoder().encode('own|' + code + '|' + exp))));
      const r = await this.env.GAME.fetch('https://noctem-game/own', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: true, code, exp, sig }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.state) return done((j && j.error) || 'There’s no saved copy of this game yet');
      const gz = await new Response(new Blob([new TextEncoder().encode(j.state)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      let b = ''; const u = new Uint8Array(gz); for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      const map = { ...(m.own && m.own.map || {}) }, used = new Set(Object.values(map));
      for (const q of state.seats) if (q && map[q.seat] == null) { let k = 0; while (used.has(k)) k++; map[q.seat] = k; used.add(k); }
      await done(null, { gz: btoa(b), seats: j.seats, names: j.names, updated: j.updated, map });
    } catch (e) { console.log('continue on our own failed: ' + (e && e.message || e)); await done('Something went wrong loading the save. Try again'); }
  }

  broadcastViews() {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() || { seat: -1 };
        ws.send(JSON.stringify(this.viewFor(meta.seat)));
      } catch {}
    }
  }
}

function cleanJam(j) {
  if (!j || typeof j !== 'object' || !Array.isArray(j.layers)) return null;
  const n = Math.floor(+j.n), len = +j.len, bpm = Math.round(+j.bpm);
  if (!(n >= 8 && n <= 128) || !(len >= .5 && len <= 64) || !(bpm >= 20 && bpm <= 400)) return null;
  let count = 0;
  const layers = j.layers.slice(0, 6).map(L => {
    const out = [];
    if (Array.isArray(L)) for (const q of L) {
      if (!Array.isArray(q) || count >= 600) continue;
      const k = Math.floor(+q[0]), d = Math.floor(+q[1]);
      if (!(k >= 0 && k < n) || !(d >= 0 && d <= 13)) continue;
      out.push([k, d, Math.max(30, Math.min(100, Math.round(+q[2]) || 60)), Math.max(-80, Math.min(80, Math.round(+q[3]) || 0)), Math.max(1, Math.min(64, Math.floor(+q[4]) || 1))]);
      count++;
    }
    return out;
  });
  return count ? { bpm, len: Math.round(len * 1000) / 1000, n, layers } : null;
}

function freshMatch() {
  return { started: false, seed: 0, first: 0, decks: {}, actions: [], conceded: {}, results: {}, final: null, checks: {}, limits: null };
}
function newSeat(i, id, name, avatar, life) {
  return { seat: i, id, name, avatar, ready: false, goneAt: null, life, poison: 0, cmdrDmg: {}, deckName: '', library: [], hand: [], battlefield: [], graveyard: [], exile: [], command: [] };
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
function okHandle(h) { h = String(h || '').toLowerCase(); return /^[a-z0-9_]{3,20}$/.test(h) ? h : ''; }
function clamp01(n) { return Math.max(0.02, Math.min(0.98, n)); }
