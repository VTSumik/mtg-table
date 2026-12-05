// The table's rules engine (phase.rs compiled to WebAssembly) behind one small
// message interface. engine-worker.js runs this in the background so the page
// never freezes; if a browser can't run module workers, the page imports this
// same file directly, so both paths behave identically.
//
// Every request is {op, ...data}; every reply is a plain object. Requests that
// change the game also return the new view for the player at seat 0, so the
// page can redraw from a single reply.
import init, * as E from './engine/engine_wasm.js';

const ME = 0;
const ms = () => performance.now();

export async function bootEngine(progress = () => {}) {
  const base = new URL('./', import.meta.url);
  const vr = await fetch(new URL('engine/version.json', base), { cache: 'no-store' });
  if (!vr.ok) throw new Error('engine/version.json missing — the build Action has not published yet');
  const ver = await vr.json();
  progress({ stage: 'version', ver });

  await init({ module_or_path: new URL('engine/engine_wasm_bg.wasm', base) });
  try { E.init_panic_hook && E.init_panic_hook(); } catch {}
  progress({ stage: 'wasm' });

  // The card database is ~30 MB of JSON; keep it in the browser's Cache API
  // (keyed by engine build) so later visits skip the download.
  const key = new URL('engine/card-data.json?v=' + ver.phase_sha, base).href;
  let cache = null, res = null;
  try { cache = await caches.open('tt-engine'); res = await cache.match(key); } catch {}
  const fromCache = !!res;
  if (!res) {
    res = await fetch(new URL('engine/card-data.json', base));
    if (!res.ok) throw new Error('Card data HTTP ' + res.status);
    if (cache) {
      try {
        await cache.put(key, res.clone());
        for (const k of await cache.keys()) if (k.url !== key) cache.delete(k);
      } catch {}
    }
  }
  progress({ stage: 'download', fromCache });
  let txt = await res.text();
  const n = E.load_card_database(txt);
  txt = null;
  progress({ stage: 'cards', n: Number(n), fromCache });
  return { ver, cards: Number(n), fromCache, view: viewKind() };
}

// The table's engine build adds get_viewer_lite_snapshot_js (phase-patches/
// viewer-lite.rs): the same view without legacy fields the table never reads,
// which skips about 40% of the work. Older engine builds fall back to the full one.
const LITE = typeof E.get_viewer_lite_snapshot_js === 'function';
export const viewKind = () => (LITE ? 'lean' : 'full');
function view() {
  const t = ms();
  const v = LITE ? E.get_viewer_lite_snapshot_js(ME) : E.get_viewer_snapshot_js(ME);
  return { view: v, readMs: ms() - t };
}

function canon(list) {
  const out = [], miss = [];
  let c;
  try { c = E.canonicalCardNames(list); } catch { c = list; }
  list.forEach((n, i) => {
    const k = c[i];
    if (k) { out.push(k); return; }
    const f = String(n).split(' // ')[0];
    let k2 = null;
    if (f !== n) { try { k2 = E.canonicalCardNames([f])[0]; } catch {} }
    k2 ? out.push(k2) : miss.push(n);
  });
  return { out, miss };
}

function errText(e) {
  let msg = String((e && (e.message || e)) || 'error');
  try { const p = E.take_last_panic_message && E.take_last_panic_message(); if (p) msg += ' — ' + p; } catch {}
  return msg;
}

// ---- loop batching ----------------------------------------------------------
// The page's "Repeat loop" runs here in batches: as many recorded steps as fit in
// a time budget, answering the opponent's routine priority with the same AI, then
// one view goes back to the page. Same step matching as the page's recorder
// (beta.js sigC / applyStep), so a step that worked by hand works here.
const ENGINE_LOOP = ['LoopShortcut', 'RespondToShortcut', 'PayAmountChoice'];
const surf = (c, t) => c.surfaces.filter(s => s.type === t).map(s => s.data);
function sigC(c) {
  return c ? c.surfaces.map(x => x.type === 'action' ? x.data.code : x.type === 'object' ? 'o:' + x.data.name
    : x.type === 'player' ? 'p:' + (x.data.seat === ME ? 'me' : 'op') : x.type === 'value' ? 'v:' + x.data.role + '=' + x.data.value
    : x.type === 'mana' ? 'm:' + x.data.symbols.join('') : '').filter(Boolean).join('|') : '';
}
const rawView = () => (LITE ? E.get_viewer_lite_snapshot_js(ME) : E.get_viewer_snapshot_js(ME));
function passOf(op) {
  return op && op.response.type === 'exactChoices' ? op.response.data.choices.find(c => surf(c, 'action')[0]?.code === 'passPriority') : null;
}
// Same identity rules as the page's recorder (beta.js stepOf): triggerIndex is only a
// position, and a card is "which copy, counting from the newest" among identical ones.
const normSig = c => sigC(c).replace(/\|?v:triggerIndex=\d+/g, '');
const refOf = c => +(surf(c, 'object')[0]?.reference ?? 0);
const shape = sg => sg.replace(/o:[^|]*/g, 'o:*');
function stepResponse(st, op) {
  const list = op.response.type === 'exactChoices' ? op.response.data.choices : op.response.data.candidates, used = [];
  // the recorded copy if it's there, else the nearest one; hidden library cards
  // (scry, surveil) match any card in the same position
  const pick = (sg, rank, hidden) => {
    const same = list.filter(c => !used.includes(c.id) && (hidden ? shape(normSig(c)) === shape(sg) : normSig(c) === sg)).sort((a, b) => refOf(b) - refOf(a));
    return same.length ? same[Math.min(rank || 0, same.length - 1)] : null;
  };
  if (st.k === 'choose') { const c = pick(st.s[0], st.r?.[0]); return c ? { type: 'choose', data: { choiceId: c.id } } : null; }
  if (st.k === 'number') { const d = op.response.data.spec.data; return { type: 'number', data: { value: Math.max(d.min, Math.min(d.max, st.v)) } }; }
  if (st.k === 'text') return { type: 'text', data: { values: st.v } };
  if (['select', 'sequence', 'mana'].includes(st.k)) {
    for (let j = 0; j < st.s.length; j++) {
      const sg = st.s[j], hidden = !!(st.h && st.h[j]);
      // exact card first; if it isn't there this time round (a different land got
      // tapped), another candidate of the same kind
      const c = pick(sg, st.r?.[j], hidden) || list.find(c => !used.includes(c.id) && shape(normSig(c)) === shape(sg));
      if (!c) {
        // fewer candidates than last time: still fine if the prompt allows fewer
        const min = op.response.data.spec?.data?.constraint?.data?.min ?? op.response.data.spec?.data?.min ?? st.s.length;
        if (st.k !== 'mana' && used.length >= min) break;
        return null;
      }
      used.push(c.id);
    }
    return st.k === 'mana' ? { type: 'manaGroups', data: { choiceIds: used, count: 1 } } : { type: st.k, data: { choiceIds: used } };
  }
  return null;
}
// a saved order for this set of triggers (page: remembered trigger order), else as offered
function orderIds(cands, orders) {
  const names = cands.map(c => surf(c, 'object')[0]?.name || '');
  const saved = orders && orders[names.slice().sort().join(' + ')];
  if (!saved) return cands.map(c => c.id);
  const left = [...cands], out = [];
  for (const n of saved) { const i = left.findIndex(c => (surf(c, 'object')[0]?.name || '') === n); if (i >= 0) out.push(left.splice(i, 1)[0].id); }
  return [...out, ...left.map(c => c.id)];
}
function tapLands(names) {
  let n = 0;
  for (; n < 80; n++) {
    const op = rawView().viewerInteraction.opportunities?.[0];
    if (!op || op.response.type !== 'exactChoices') break;
    const c = op.response.data.choices.find(c => surf(c, 'action')[0]?.code === 'tapLandForMana' && (!names || names.includes(surf(c, 'object')[0]?.name)));
    if (!c) break;
    const r = E.submit_interaction_js(ME, { interactionId: op.interactionId, response: { type: 'choose', data: { choiceId: c.id } } });
    if (!r || r.status !== 'applied') break;
  }
  return n;
}
// the name of the card a prompt is about (same rule as the page's ctxName)
function ctxName(st) {
  const d = st.waiting_for.data; if (!d || typeof d !== 'object') return '';
  let id = null;
  (function walk(x, depth) { if (id != null || !x || typeof x !== 'object' || depth > 3) return; for (const [k, v] of Object.entries(x)) { if ((k === 'source_id' || k === 'object_id' || k === 'card_id') && typeof v === 'number') { id = v; return; } walk(v, depth + 1); } })(d, 0);
  const o = id != null && st.objects[id]; return o && o.name && o.name !== 'Hidden Card' ? o.name : '';
}
function loopRun(m) {
  const t0 = ms(), budget = m.budget || 250, steps = m.steps;
  let i = m.i || 0, iter = 0, miss = m.miss || 0, done = 0, stop = null, oppMoves = 0, declined = 0, payN = 0;
  const paidWith = new Set(m.paid || []), trace = [];
  const T = x => { if (trace.length < 60) trace.push(x); };
  // every submit of ours notes whose decision comes next (see `next` below)
  let next = null;
  const prof = { view: 0, sub: 0, ai: 0, views: 0, subs: 0, ais: 0 }, tick = (k, t) => { prof[k] += ms() - t; prof[k + 's']++; };
  const sub = (op, response) => { const t1 = ms(); const r = E.submit_interaction_js(ME, { interactionId: op.interactionId, response }); tick('sub', t1); if (r && r.status === 'applied') next = r.result?.waiting_for || null; return r; };
  const choose = (op, c) => sub(op, { type: 'choose', data: { choiceId: c.id } });
  // one recorded step done; true when that was the last round asked for
  const adv = () => { miss = 0; done++; if (++i >= steps.length) { i = 0; iter++; return iter >= m.maxIter; } return false; };
  // whose decision is next, from the engine's last answer: the opponent's routine passes
  // are answered without reading the whole board (a board read grows with every loop
  // round, because the engine keeps this turn's history of zone changes)
  while (ms() - t0 < budget) {
    if (next && next.type !== 'GameOver' && typeof next.data?.player === 'number' && next.data.player !== ME) {
      const t1 = ms(); const p = E.get_ai_action_proposal(m.level, next.data.player);
      if (p) { const r = E.submit_action(p.actor ?? next.data.player, p.action); tick('ai', t1); if (r && r.status === 'applied') { oppMoves++; next = r.result?.waiting_for || null; continue; } }
      next = null;
    }
    next = null;
    const tv = ms(), v = rawView(), st = v.state.state, wf = st.waiting_for.type, vi = v.viewerInteraction; tick('view', tv);
    if (wf !== 'ManaPayment') {
      paidWith.clear(); payN = 0;
      // the payment finished (perhaps paid differently than recorded): skip its leftover steps
      let skipped = false;
      while (steps[i]?.t === 'ManaPayment' && steps.length > 1) { if (adv()) { skipped = true; break; } }
      if (skipped) { stop = 'finished'; break; }
    }
    T(wf + '@' + i);
    if (wf === 'GameOver') { stop = 'over'; break; }
    // the engine spotted the loop and offers its own shortcut; when the player
    // asked our repeater to play it out, say "not now" and keep going for real
    if (wf === 'LoopShortcut' && m.declineEngine && vi.opportunities?.[0]) {
      const r = sub(vi.opportunities[0], { type: 'shortcut', data: { decision: { type: 'decline' }, pins: [] } });
      if (r && r.status === 'applied') { declined++; continue; }
    }
    if (ENGINE_LOOP.includes(wf)) { stop = 'engine-loop'; break; }
    // never loop yourself out: once your library is empty, the next draw loses the game
    if (st.players[ME].library.length === 0 && (done > 0 || iter > 0 || m.i > 0)) { stop = 'library'; break; }
    const mine = vi.canSubmit && vi.authorizedSubmitters.includes(ME);
    if (!mine) {
      // the opponent's routine answer (usually a pass) — same AI the page uses
      const p = E.get_ai_action_proposal(m.level, m.opp);
      if (!p) { stop = 'waiting'; break; }
      const r = E.submit_action(p.actor ?? m.opp, p.action);
      if (!r || r.status !== 'applied') { stop = 'waiting'; break; }
      oppMoves++; continue;
    }
    const op = vi.opportunities?.[0];
    if (!op) { stop = 'nothing'; break; }
    // mana payments inside a loop: floating mana first (confirm), then a land,
    // otherwise stop and let the player choose (e.g. which creatures to convoke)
    if (wf === 'ManaPayment') {
      // pay the way it was recorded when that still fits
      if (steps[i]?.t === 'ManaPayment') {
        const resp = stepResponse(steps[i], op);
        if (resp) { const r = sub(op, resp); T('rec-pay:' + (r && r.status)); if (r && r.status === 'applied') { if (adv()) { stop = 'finished'; break; } continue; } }
      }
      const cs = op.response.data.choices || [], code = c => surf(c, 'action')[0]?.code;
      if (payN++ > 40) { stop = 'pay'; break; }
      const fin = cs.find(c => code(c) === 'passPriority');
      if (fin) { const r = choose(op, fin); T('fin:' + (r && r.status)); if (r && r.status === 'applied') continue; }
      // which colours does the spell still need? (its coloured pips minus what's floating)
      const COLN = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' };
      const top = st.stack[st.stack.length - 1], spell = top && st.objects[top.source_id ?? top.id], want = {};
      for (const sh of spell?.mana_cost?.shards || []) if (Object.values(COLN).includes(sh)) want[sh] = (want[sh] || 0) + 1;
      for (const u of st.players[ME].mana_pool?.mana || []) if (want[u.color]) want[u.color]--;
      const gives = c => (surf(c, 'mana')[0]?.symbols || []).some(x => want[COLN[x]] > 0);
      const lands = cs.filter(c => code(c) === 'tapLandForMana');
      const land = lands.find(gives) || lands[0];
      if (land) { const r = choose(op, land); T('land:' + (r && r.status)); if (r && r.status === 'applied') continue; }
      // convoke / improvise is how loops like Sprout Swarm pay: tokens first, then other creatures
      const tapB = cs.filter(c => ['tapForConvoke', 'tapForImprovise'].includes(code(c)));
      const isTok = c => { const r = surf(c, 'object')[0]; return !!(r && st.objects[+r.reference]?.is_token); };
      // never pick the same creature twice in one payment: picking it again un-taps it
      const ref = c => surf(c, 'object')[0]?.reference;
      const fresh = tapB.filter(c => !paidWith.has(ref(c)) && !st.objects[+ref(c)]?.tapped);
      const body = fresh.find(c => isTok(c) && gives(c)) || fresh.find(gives) || fresh.find(isTok) || fresh[0];
      if (body) paidWith.add(ref(body));
      if (body) { const r = choose(op, body); T('convoke:' + surf(body, 'object')[0]?.name + ':' + (r && r.status)); if (r && r.status === 'applied') continue; }
      stop = 'pay'; break;
    }
    // prompts the page answers for you by your settings (and so never records):
    // automatic trigger ordering, and saved yes/no answers for "may" abilities
    if (wf === 'OrderTriggers' && m.autoOrder && op.response.type === 'schema' && steps[i]?.t !== 'OrderTriggers') {
      const r = sub(op, { type: 'sequence', data: { choiceIds: orderIds(op.response.data.candidates, m.orders) } });
      if (r && r.status === 'applied') continue;
    }
    if (wf === 'OptionalEffectChoice' && m.yields && steps[i]?.t !== 'OptionalEffectChoice') {
      const a = m.yields[ctxName(st)];
      const c = a && op.response.type === 'exactChoices' && op.response.data.choices.find(c => surf(c, 'value').some(v => v.role === 'accept' && v.value === a));
      if (c) { const r = choose(op, c); if (r && r.status === 'applied') continue; }
    }
    const step = steps[i], pass = passOf(op);
    // a recorded "tap lands for mana" (QQ / hold Q + click): tap what's untapped and move on
    if (step.k === 'tapAll' && wf === 'Priority') {
      tapLands(step.v);
      if (adv()) { stop = 'finished'; break; }
      continue;
    }
    // let the stack shrink back to where this step was recorded
    if (wf === 'Priority' && step.d != null && st.stack.length > step.d && pass && miss++ < 40) { choose(op, pass); continue; }
    if (wf === step.t) {
      const resp = stepResponse(step, op);
      if (resp) {
        const r = sub(op, resp);
        if (r && r.status === 'applied') { if (adv()) { stop = 'finished'; break; } continue; }
      }
    }
    // only pass to let something on the stack resolve — passing on an empty
    // stack would move the game to the next step (straight into combat)
    if (wf === 'Priority' && pass && st.stack.length > 0 && miss++ < 8) { choose(op, pass); continue; }
    stop = 'blocked'; break;
  }
  return { i, iter, miss, done, oppMoves, declined, stop, trace, prof, paid: [...paidWith], loopMs: ms() - t0, ...view() };
}

export function handle(m) {
  try {
    switch (m.op) {
      case 'canon':
        return { res: m.lists.map(canon) };

      case 'start': {
        const fmt = E.getFormatRegistry().find(x => x.format === 'FreeformCommander').default_config;
        const r0 = E.initialize_game(m.decks, m.seed, fmt,
          // Loops are ours (beta.js recorder + loopRun below). Phase's own detector re-plays
          // your play history at every repeat to prove a loop, and counts how many times one
          // can run by replaying it until it fails: slow at best, a freeze with big totals.
          { match_type: 'Bo1', loop_detection: { type: 'Off' } }, 2, m.first);
        if (r0 && r0.error) return { error: (r0.reasons || []).join('; ') || r0.error };
        return view();
      }

      case 'view':
        return view();

      case 'loop':
        return loopRun(m);

      // tap every untapped land (or those with the given names) for mana in one go
      case 'tapAll':
        return { tapped: tapLands(m.names), ...view() };

      case 'opview': {
        const t = ms();
        return { opv: E.get_viewer_snapshot_js(m.player ?? 1), readMs: ms() - t };
      }

      case 'i': {
        const t = ms();
        const r = E.submit_interaction_js(m.actor, m.sub);
        const opMs = ms() - t;
        return r && r.status === 'applied' ? { r, opMs, ...view() } : { r, opMs };
      }

      case 'a': {
        const t = ms();
        const r = E.submit_action(m.actor, m.action);
        const opMs = ms() - t;
        return r && r.status === 'applied' ? { r, opMs, ...view() } : { r, opMs };
      }

      case 'propose': {
        const t = ms();
        const p = E.get_ai_action_proposal(m.level, m.player);
        return { p: p ? { action: p.action, actor: p.actor } : null, thinkMs: ms() - t };
      }

      // Test hook: run a snippet with the engine in scope (used by the automated
      // browser tests to set up board positions). Same-origin only, like the page.
      case 'run': {
        const f = new Function('E', m.code);
        return { value: f(E) };
      }

      default:
        return { error: 'unknown op ' + m.op };
    }
  } catch (e) {
    return { error: errText(e) };
  }
}
