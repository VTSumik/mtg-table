import fs from 'node:fs';
import { Bot } from './bot.mjs';

const url = (process.env.GAME_URL || 'ws://127.0.0.1:9400') + '/ws';
const timer = +(process.env.TIMER || 3);
const decks = JSON.parse(fs.readFileSync(new URL('./decks.json', import.meta.url), 'utf8'));
const deck = Array.isArray(decks) ? decks[0] : Object.values(decks)[0];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';

const realSend = Bot.prototype.send;
Bot.prototype.send = function (type, data, extra) {
  if (type === 'CreateGameWithSettings' && data) data = { ...data, timer_seconds: timer };
  return realSend.call(this, type, data, extra);
};

class Idle extends Bot {
  plan() {}
  handle(m, ...rest) {
    const d = m.data || {};
    if (m.type === 'TimerUpdate') {
      const k = d.player + '|' + d.bank + '|' + d.timeouts;
      if (this.lastK !== k || d.remaining_seconds === 0) { this.lastK = k; console.log(at(), this.name, 'clock', JSON.stringify(d)); }
      return;
    }
    if (m.type === 'StateUpdate' && d.state) {
      const st = d.state.state || d.state, out = (st.eliminated_players || []).join(',');
      if (out !== this.lastOut) { this.lastOut = out; console.log(at(), this.name, 'eliminated now', JSON.stringify(st.eliminated_players || []), 'waiting', st.waiting_for && st.waiting_for.type); }
    }
    if (m.type === 'Conceded' || m.type === 'TerminalResult' || m.type === 'GameOver') console.log(at(), this.name, 'got', m.type, JSON.stringify(d).slice(0, 160));
    return super.handle(m, ...rest);
  }
  end(why) { console.log(at(), this.name, 'ended:', why); this.over = true; }
}

const mode = process.env.MODE || 'timeouts';
const format = JSON.parse(fs.readFileSync(new URL('./format.json', import.meta.url), 'utf8'));
const host = new Idle({ url, name: 'Ann', deck, host: true, seats: 3, format });
let code;
await new Promise(res => { host.onCode = c => { code = c; res(); }; host.open(); });
console.log(at(), 'game', code);
const b = new Idle({ url, name: 'Bob', deck, code });
const c = new Idle({ url, name: 'Cid', deck, code });
b.open(); await sleep(400); c.open();
if (mode === 'drop') {
  await sleep(6000);
  console.log(at(), 'Cid drops');
  c.gone = true; try { c.ws.terminate(); } catch (e) { }
}
await sleep(+(process.env.SECS || 90) * 1000);
console.log(at(), 'done');
process.exit(0);
