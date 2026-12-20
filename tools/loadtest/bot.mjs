import WebSocket from 'ws';
import zlib from 'node:zlib';
import { performance } from 'node:perf_hooks';
import { decide } from './brain.mjs';

const rnd = (a, b) => a + Math.random() * (b - a);
const short = s => String(s == null ? '' : s).replace(/[0-9a-f]{8,}/gi, '#').replace(/\d+/g, 'N').slice(0, 70);

export class Stats {
  constructor() { this.reset(); this.pingAvg = null; }
  reset() { this.s = {}; this.c = {}; }
  push(k, v) { (this.s[k] || (this.s[k] = [])).push(Math.round(v * 10) / 10); }
  count(k, n = 1) { this.c[k] = (this.c[k] || 0) + n; }
  take() { const o = { s: this.s, c: this.c }; this.reset(); return o; }
}

export class Bot {
  constructor(o) {
    Object.assign(this, { tag: '', ai: null, url: '', headers: {}, name: 'bot', deck: null, code: null, host: false, pace: [1500, 3500], quick: [250, 700], maxTurns: 10, maxCasts: 3, maxActs: 0, stats: new Stats(), onCode: null, onEnd: null }, o);
    this.mem = { maxCasts: this.maxCasts, maxActs: this.maxActs }; this.cid = 0; this.pend = null; this.live = false; this.over = false; this.tries = 0; this.rej = 0; this.blank = 0;
    this.token = null; this.key = null; this.d = null; this.timer = null; this.pingI = null; this.pingT = 0; this.t0 = performance.now(); this.lastMsg = this.t0; this.recon = false; this.gone = false;
  }
  send(type, data, extra) { if (!this.ws || this.ws.readyState !== 1) return false; try { this.ws.send(JSON.stringify({ type, ...(data !== undefined ? { data } : {}), ...(extra || {}) })); return true; } catch (e) { return false; } }
  open() {
    const ws = new WebSocket(this.url, { headers: this.headers, perMessageDeflate: false, handshakeTimeout: 150000 }); this.ws = ws;
    ws.on('message', (data, bin) => {
      if (this.ws !== ws) return;
      const at = performance.now(); let text;
      try { text = bin ? (data[0] === 1 ? zlib.gunzipSync(data.subarray(1)).toString('utf8') : data.subarray(1).toString('utf8')) : data.toString('utf8'); } catch (e) { this.stats.count('could not unpack a message'); return; }
      let m; try { m = JSON.parse(text); } catch (e) { this.stats.count('unreadable message'); return; }
      if (m.type !== 'Pong') this.lastMsg = at;
      this.handle(m, at, data.length, text.length, performance.now() - at);
    });
    ws.on('close', code => this.closed(ws, code));
    ws.on('error', e => { if (this.ws === ws) this.stats.count('socket error: ' + short(e && e.message)); });
    ws.on('unexpected-response', (q, r) => { if (this.ws === ws) this.stats.count('refused at the door: ' + r.statusCode); try { ws.terminate(); } catch (e) { } this.closed(ws, r.statusCode); });
  }
  handle(m, at, bytes, chars, un) {
    const t = m.type, d = m.data || {}, S = this.stats;
    if (t === 'Pong') { if (this.pingT) { const p = at - this.pingT; this.pingT = 0; S.push('ping', p); S.pingAvg = S.pingAvg == null ? p : S.pingAvg * .85 + p * .15; } return; }
    if (t === 'ServerHello') {
      if (this.hi) return; this.hi = true;
      this.send('ClientHello', { client_version: 'noctem-table', build_commit: '', protocol_version: d.protocol_version, lobby_protocol_version: d.lobby_protocol_version ?? null, wire_formats: ['GzipEnvelopeV1'], state_codecs: [] });
      const deck = { main_deck: this.deck.main, sideboard: [], commander: this.deck.commander };
      if (this.live && this.code && this.token) this.send('Reconnect', { game_code: this.code, player_token: this.token, full_key: this.key });
      else if (this.host) this.send('CreateGameWithSettings', { deck, display_name: this.name, public: false, password: null, timer_seconds: null, player_count: this.seats || 2, ai_seats: this.ai || [], format_config: this.format || null, room_name: null, host_peer_id: null, draft_metadata: null, start_when_full: true, ranked: false, requested_code: this.want || null });
      else this.send('JoinGameWithPassword', { game_code: this.code, deck, display_name: this.name, password: null, reservation_token: null });
      return;
    }
    if (t === 'GameCreated' || t === 'SessionAttached') {
      if (d.game_code) this.code = d.game_code; if (d.player_token) this.token = d.player_token; if (d.full_key) this.key = d.full_key;
      if (t === 'GameCreated' && this.onCode) { S.push('create', at - this.t0); const f = this.onCode; this.onCode = null; f(this.code); }
      return;
    }
    if (this.recon && (t === 'Error' || t === 'RequestRejected' || t === 'ActionFailed')) { S.count('game lost after a drop'); return this.end('lost'); }
    if (t === 'GameStarted' || t === 'StateUpdate') {
      if (d.full_key) { this.key = d.full_key; if (d.full_key.game_code) this.code = d.full_key.game_code; }
      if (d.player_token) this.token = d.player_token;
      if (!this.live) { this.live = true; S.push('start', at - this.t0); S.count('games joined'); this.send('Noctem', { kind: 'Skip', settings: { smart: true, full_control: false, stops_me: [], stops_op: [], hold: null, pass: null } }); this.pingI = setInterval(() => { if (this.pingT && performance.now() - this.pingT < 20000) return; this.pingT = performance.now(); if (!this.send('Ping', { timestamp: Date.now() })) this.pingT = 0; }, 4000); }
      if (this.recon) { this.recon = false; this.tries = 0; S.push('rejoin', at - this.dropT); S.count('rejoined after a drop'); }
      if (chars > 4000) { S.push('wire', bytes / 1024); S.push('json', chars / 1024); }
      if (d.state) this.d = d;
      const p = this.pend;
      if (p && t === 'StateUpdate' && m.command_id === p.cid) { clearTimeout(p.to); this.pend = null; this.rej = 0; S.push('trip' + this.tag, at - p.t0 + un); S.push('unpack', un); if (S.pingAvg != null) S.push('srv' + this.tag, Math.max(0, at - p.t0 - S.pingAvg)); S.count('moves' + this.tag); }
      return this.plan();
    }
    if (t === 'ActionRejected' || t === 'ActionFailed' || t === 'RequestRejected' || t === 'ActionNoOp') {
      const msg = t === 'ActionFailed' ? d.message : t === 'RequestRejected' ? d.reason : t === 'ActionNoOp' ? 'no-op' : (d.rejection && (d.rejection.message || d.rejection.reason)) || 'refused';
      const p = this.pend;
      if (p && (m.command_id === undefined || m.command_id === p.cid)) { clearTimeout(p.to); this.pend = null; }
      if (t !== 'ActionNoOp') { S.count('refused: ' + short(msg)); this.rej++; this.mem.same = (this.mem.same || 0) + 3; }
      if (this.rej > 8) { S.count('bot gave up on a game'); this.send('Concede'); return; }
      return this.plan();
    }
    if (t === 'Conceded' || t === 'TerminalResult' || t === 'GameAbandoned') { this.over = true; return this.end('finished'); }
    if (t === 'AiDriverFault') { S.count('AI player fault'); return; }
    if (t === 'Error') { S.count('server error: ' + short(d.message || d.reason || JSON.stringify(d))); if (!this.live) return this.end('failed'); }
  }
  plan() {
    if (this.over || this.gone || !this.live || this.pend || this.timer || !this.d) return;
    const vi = this.d.viewer_interaction, st = this.d.state;
    if (!vi || !(vi.opportunities || []).length) return;
    if (this.d.derived && this.d.derived.auto_pass_refusal === 'NoDecision') return;
    const pr = st && st.waiting_for && st.waiting_for.type === 'Priority';
    this.timer = setTimeout(() => { this.timer = null; this.act(); }, pr ? rnd(this.pace[0], this.pace[1]) : rnd(this.quick[0], this.quick[1]));
  }
  act() {
    if (this.over || this.gone || this.pend || !this.d) return;
    const st = this.d.state;
    if (this.host && st && st.turn_number > this.maxTurns) { this.over = true; this.send('Concede'); setTimeout(() => this.end('finished'), 3000); return; }
    this.mem.rej = this.rej;
    let s; try { s = decide(this.d, this.mem); } catch (e) { this.stats.count('bot logic error: ' + short(e.message)); return; }
    if (!s) {
      const vi = this.d.viewer_interaction;
      if (!vi || !(vi.opportunities || []).length) return;
      this.stats.count('bot has no answer for: ' + short(st && st.waiting_for && st.waiting_for.type));
      if (++this.blank > 3) { this.stats.count('bot gave up on a game'); this.over = true; this.send('Concede'); setTimeout(() => this.end('finished'), 3000); return; }
      this.timer = setTimeout(() => { this.timer = null; this.act(); }, 2000);
      return;
    }
    this.blank = 0;
    const cid = ++this.cid, p = { cid, t0: performance.now(), to: setTimeout(() => { if (this.pend !== p) return; this.pend = null; this.stats.count('no answer in 20 seconds'); try { this.ws && this.ws.close(); } catch (e) { } }, 20000) };
    this.pend = p;
    if (!this.send('Interaction', { submission: s }, { command_id: cid })) { clearTimeout(p.to); this.pend = null; }
  }
  closed(ws, code) {
    if (this.ws !== ws) return; this.ws = null; this.hi = false;
    clearInterval(this.pingI); this.pingI = null; this.pingT = 0;
    if (this.pend) { clearTimeout(this.pend.to); this.pend = null; }
    clearTimeout(this.timer); this.timer = null;
    if (this.over || this.gone) return;
    if (!this.live) { this.stats.count('closed before the game started, code ' + code); return this.end('failed'); }
    if (!this.recon) { this.stats.count('drops'); this.dropT = performance.now(); this.recon = true; }
    if (++this.tries > 6) { this.stats.count('could not get back in after a drop'); return this.end('lost'); }
    setTimeout(() => { if (!this.gone && !this.over) this.open(); }, Math.min(8000, 400 * this.tries * this.tries));
  }
  end(why) {
    if (this.gone) return; this.gone = true;
    clearInterval(this.pingI); clearTimeout(this.timer); if (this.pend) clearTimeout(this.pend.to);
    const ws = this.ws; this.ws = null; try { ws && ws.close(); } catch (e) { }
    if (this.onEnd) this.onEnd(why);
  }
}
