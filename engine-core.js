// The table's rules engine (phase.rs compiled to WebAssembly) behind one small
// message interface. engine-worker.js runs this in the background so the page
// never freezes; if a browser can't run module workers, the page imports this
// same file directly, so both paths behave identically.
//
// Every request is {op, ...data}; every reply is a plain object. Requests that
// change the game also return the new view for the player at seat 0, so the
// page can redraw from a single reply.
import init, * as E from './engine/engine_wasm.js';

// Which seat this page plays. AI games are always seat 0; in a room the second player is seat 1.
let ME = 0, OP = 1;
// Solo practice: real rules, no opponent. The engine needs a second seat, so there is one, but it holds
// only its commander and a few Wastes and never takes a turn: you always have an extra turn queued
// (the engine's own extra-turn rule), and any moment the rules wait on it (passing priority, keeping its
// hand) is answered here in the same step, so it costs no extra round trip.
let SOLO = false;
function soloSettle() {
  for (let k = 0; k < 400; k++) {
    const v = snapOf(OP), vi = v.viewerInteraction, st = v.state.state;
    if (st.waiting_for.type === 'GameOver') return;
    if (!(vi && vi.canSubmit && (vi.authorizedSubmitters || []).includes(OP))) break;
    const op = vi.opportunities && vi.opportunities[0];
    let r = null;
    if (op && op.response.type === 'exactChoices') {
      const pc = op.response.data.choices.find(c => (c.surfaces || []).some(x => x.type === 'action' && x.data.code === 'passPriority'));
      if (pc) r = E.submit_interaction_js(OP, { interactionId: op.interactionId, response: { type: 'choose', data: { choiceId: pc.id } } });
    }
    if ((!r || r.status !== 'applied') && vi.availability && vi.availability.type === 'progressAvailable') r = E.submit_interaction_js(OP, vi.availability.data.witness);
    if (!r || r.status !== 'applied') { const p = E.get_ai_action_proposal('VeryEasy', OP); if (p) r = E.submit_action(OP, p.action); }
    if (!r || r.status !== 'applied') break;
  }
  soloKeepTurn();
}
function soloKeepTurn() {
  const g0 = snapOf(ME).state.state;
  if (g0.waiting_for.type === 'GameOver' || (g0.extra_turns || []).some(t => t.player === ME)) return;
  const j = JSON.parse(E.export_game_state_json()), g = j.state;
  g.extra_turns = [...(g.extra_turns || []), { anchor: ME, id: g.next_extra_turn_id || 1, player: ME }];
  g.next_extra_turn_id = (g.next_extra_turn_id || 1) + 1;
  E.restore_game_state(JSON.stringify(j));
}
const ms = () => performance.now();

/* The two big files (engine ~50 MB, card data ~100 MB) may be published gzip-compressed as
   name.gz: Cloudflare caps single files at 25 MB, and they download ~5x smaller. Unpack here.
   If there's no .gz (GitHub Pages), or the host already unpacked it, the plain bytes are used. */
async function fetchBig(url, type) {
  let r = null;
  try { r = await fetch(url + '.gz'); } catch {}
  if (r && r.ok) {
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf[0] === 0x1f && buf[1] === 0x8b) {
      if (typeof DecompressionStream !== 'function') throw new Error('This browser is too old to unpack the engine. Please update it.');
      const out = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      return new Response(out, { headers: { 'Content-Type': type } });
    }
    return new Response(buf, { headers: { 'Content-Type': type } });
  }
  return fetch(url);
}

export async function bootEngine(progress = () => {}) {
  const base = new URL('./', import.meta.url);
  const vr = await fetch(new URL('engine/version.json', base), { cache: 'no-store' });
  if (!vr.ok) throw new Error('engine/version.json missing — the build Action has not published yet');
  const ver = await vr.json();
  progress({ stage: 'version', ver });

  await init({ module_or_path: await fetchBig(new URL('engine/engine_wasm_bg.wasm', base).href, 'application/wasm') });
  try { E.init_panic_hook && E.init_panic_hook(); } catch {}
  progress({ stage: 'wasm' });

  // The card database is ~30 MB of JSON; keep it in the browser's Cache API
  // (keyed by engine build) so later visits skip the download.
  const key = new URL('engine/card-data.json?v=' + ver.phase_sha + (ver.built ? '-' + String(ver.built).replace(/[^0-9]/g, '') : ''), base).href;
  let cache = null, res = null;
  try { cache = await caches.open('tt-engine'); res = await cache.match(key); } catch {}
  const fromCache = !!res;
  if (!res) {
    res = await fetchBig(new URL('engine/card-data.json', base).href, 'application/json');
    if (!res.ok) throw new Error('Card data HTTP ' + res.status);
    if (cache) {
      try {
        await cache.put(key, res.clone());
        for (const k of await cache.keys()) if (k.url !== key) cache.delete(k);
      } catch {}
    }
  }
  progress({ stage: 'download', fromCache });
  const bytes = /passArray8/.test(String(E.load_card_database));
  let txt = bytes ? new Uint8Array(await res.arrayBuffer()) : await res.text();
  try {
    const fr = await fetch(new URL('card-fixes.json', base).href, { cache: 'no-store' });
    const fixes = fr.ok ? await fr.json() : null;
    if (fixes && Object.keys(fixes).length) {
      const s = applyCardFixes(typeof txt === 'string' ? txt : new TextDecoder().decode(txt), fixes);
      txt = bytes ? new TextEncoder().encode(s) : s;
    }
  } catch {}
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
  const readMs = ms() - t;
  let costs = null, costMs = 0;
  if (typeof E.hand_costs_js === 'function') { const t1 = ms(); try { costs = E.hand_costs_js(ME, false); } catch { costs = null; } costMs = ms() - t1; }
  return { view: v, readMs, costs, costMs };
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
const snapOf = (p) => (LITE ? E.get_viewer_lite_snapshot_js(p) : E.get_viewer_snapshot_js(p));
const rawView = () => snapOf(ME);
function passOf(op) {
  return op && op.response.type === 'exactChoices' ? op.response.data.choices.find(c => surf(c, 'action')[0]?.code === 'passPriority') : null;
}
// ---------------------------------------------------------------------------
// Payment solver: one planner for your auto-pay ('play') and for loops ('loop').
// The engine shows a payment as a list of things to tap or activate; tapping a land,
// activating a mana ability or tapping a creature for convoke all put mana in your
// pool, and "finish" pays the cost from the pool. So: work out what the pool still
// lacks, pay the scarcest coloured pip first with the cheapest source that can make
// that colour, generic last, re-plan after every tap (the pool is the truth), and
// finish when the pool covers the cost.
//   play: lands first (painless before painful, single-colour before flexible), then
//         mana rocks, then mana creatures; Treasures and other sacrifice sources last.
//         It never convokes for you: if only creatures could cover it, it stops and
//         says what's missing (your creatures are yours to tap).
//   loop: tokens convoke first (a loop's tokens are the renewable resource; lands are
//         not), then the same order as play, then other creatures.
const COLW = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' };
const FIVE = ['White', 'Blue', 'Black', 'Red', 'Green'];
const PAINFUL = /deals? \d+ damage to you|pay \d+ life|lose \d+ life/i;
// one coloured pip -> the colours that can pay it (hybrid: either; phyrexian/2-brid: its colour)
function pipColours(sh) {
  if (typeof sh !== 'string') return null;
  if (sh === 'Colorless') return ['Colorless'];
  const cs = FIVE.filter(c => sh.includes(c));
  return cs.length ? cs : null;
}
const symText = c => ({ White: 'W', Blue: 'U', Black: 'B', Red: 'R', Green: 'G', Colorless: 'C' }[c] || '?');
// what the pool still lacks for `cost`: [{colours}] coloured pips plus a generic count
function deficit(cost, poolUnits) {
  const pips = (cost?.shards || []).map(pipColours).filter(Boolean), pool = poolUnits.map(u => u.color);
  // exact single-colour pips first, then the flexible ones, so the pool isn't wasted
  pips.sort((a, b) => a.length - b.length);
  const left = [];
  for (const p of pips) { const i = pool.findIndex(c => p.includes(c)); if (i >= 0) pool.splice(i, 1); else left.push(p); }
  // generic pips that were folded in as shards ('Generic' isn't a colour) are ignored above
  const generic = Math.max(0, (cost?.generic || 0) - pool.length);
  return { pips: left, generic };
}
// the payment prompt's choices as sources: one per object, with the colours it can make
function paySources(st, cs, mode, used) {
  const code = c => surf(c, 'action')[0]?.code, by = new Map();
  for (const c of cs) {
    const k = code(c), o = surf(c, 'object')[0], ref = o?.reference;
    if (!ref || used.has(String(ref))) continue;
    const obj = st.objects[+ref];
    if (obj?.tapped) continue;
    let kind = null, colours = [], amount = 1, sac = false, pain = false;
    if (k === 'tapLandForMana') { kind = 'land'; colours = (surf(c, 'mana')[0]?.symbols || []).map(x => COLW[x]).filter(Boolean); pain = (obj?.abilities || []).some(a => PAINFUL.test(a.description || '')); }
    else if (k === 'tapForConvoke' || k === 'tapForImprovise') { kind = 'convoke'; const sy = surf(c, 'mana')[0]?.symbols || []; colours = sy.map(x => COLW[x]).filter(Boolean); if (!colours.length) colours = ['Colorless']; }
    else if (k === 'activateAbility') {
      const idx = +(surf(c, 'value').find(v => v.role === 'abilityIndex')?.value ?? 0), ab = (obj?.abilities || [])[idx];
      if (!ab || !ab.is_mana_ability) continue;
      const costJ = JSON.stringify(ab.cost || {});
      if (/"Mana"|"mana_cost"|"ManaCost"/.test(costJ)) continue;          // filters cost mana; skip
      const parts = ab.cost ? (ab.cost.type === 'Composite' ? ab.cost.costs || [] : [ab.cost]) : [];
      if (parts.some(x => !(x.type === 'Tap' || x.type === 'Untap' || x.type === 'PayLife' || (x.type === 'Sacrifice' && x.target && x.target.type === 'SelfRef')))) continue;
      sac = /Sacrifice/.test(costJ); pain = PAINFUL.test(ab.description || '') || parts.some(x => x.type === 'PayLife');
      const pr = ab.effect?.produced || {};
      if (pr.type === 'Fixed' && Array.isArray(pr.colors) && pr.colors.length) { colours = [...new Set(pr.colors)]; amount = pr.colors.length; }
      else colours = [...FIVE, 'Colorless'];                               // any colour / unknown: let the engine pick
      kind = obj?.card_types?.core_types?.includes('Creature') ? 'creature' : 'rock';
    } else continue;
    const key = String(ref), cur = by.get(key);
    if (cur) { for (const x of colours) if (!cur.colours.includes(x)) cur.colours.push(x); cur.choices.push(c); continue; }
    by.set(key, { ref: key, kind, colours: [...colours], amount, sac, pain, tok: !!obj?.is_token, manaCreature: !!obj?.has_mana_ability, choices: [c], name: o.name });
  }
  const cost = s => {
    if (s.kind === 'convoke') { if (mode !== 'loop') return Infinity; return s.tok ? 0.5 : s.manaCreature ? 3.5 : 2.5; }
    if (s.kind === 'land') return (s.pain ? 4 : 1) + (s.colours.length > 1 ? 0.3 : 0);
    if (s.sac) return 6;
    if (s.kind === 'rock') return 2 + (s.pain ? 2 : 0);
    return 3 + (s.pain ? 2 : 0);   // a creature's own mana ability
  };
  return [...by.values()].map(s => ({ ...s, cost: cost(s) })).filter(s => s.cost < Infinity);
}
// the full plan for what's still owed; null entries mean "nothing can make this"
function planPay(need, sources) {
  const free = sources.slice().sort((a, b) => a.cost - b.cost || a.colours.length - b.colours.length), plan = [], short = [];
  const pips = need.pips.slice().sort((a, b) => free.filter(s => s.colours.some(x => a.includes(x))).length - free.filter(s => s.colours.some(x => b.includes(x))).length);
  for (const p of pips) {
    const i = free.findIndex(s => s.colours.some(x => p.includes(x)));
    if (i < 0) { short.push('{' + p.map(symText).join('/') + '}'); continue; }
    plan.push({ src: free[i], colour: p.find(x => free[i].colours.includes(x)) }); free.splice(i, 1);
  }
  let g = need.generic;
  while (g > 0 && free.length) { const s = free.shift(); plan.push({ src: s, colour: s.colours.includes('Colorless') ? 'Colorless' : s.colours[0] }); g -= s.amount; }
  if (g > 0) short.push('{' + g + '}');
  return { plan, short };
}
// one step of paying: what to press next, 'done' (press finish), or a stop with the reason
function payNext(st, op, mode, used) {
  const cs = op.response.data.choices || [], code = c => surf(c, 'action')[0]?.code;
  const fin = cs.find(c => code(c) === 'passPriority');
  const cost = st.pending_cast?.cost;
  const need = deficit(cost, st.players[ME].mana_pool?.mana || []);
  if (!need.pips.length && !need.generic) return { fin };
  const { plan, short } = planPay(need, paySources(st, cs, mode, used));
  if (short.length || !plan.length) {
    const what = short.join('');
    return { fin, stop: mode === 'play'
      ? `Needs ${what || 'more mana'}${cs.some(c => code(c) === 'tapForConvoke' || code(c) === 'tapForImprovise') ? (st.waiting_for?.data?.convoke_mode === 'Improvise' ? ' — tap artifacts to improvise, or' : ' — tap creatures to convoke, or') : ' —'} pay by hand`
      : `out of mana for ${what || 'this cost'}` };
  }
  // pay the most constrained pip first: it's the first entry of the plan
  const { src, colour } = plan[0], sym = symText(colour);
  const pick = src.choices.find(c => (surf(c, 'mana')[0]?.symbols || []).includes(sym)) || src.choices[0];
  return { choice: pick, ref: src.ref, label: `${src.kind}:${src.name}:${sym}` };
}
// pay a whole payment prompt inside the engine (the page's Auto-pay): one round trip
function payAll(mode) {
  const used = new Set(); let n = 0, msg = null;
  for (; n < 60; n++) {
    const v = leanRead(), st = v.state.state;
    if (st.waiting_for.type !== 'ManaPayment') return { done: true, steps: n };
    const op = v.viewerInteraction.opportunities?.[0];
    if (!op || op.response.type !== 'exactChoices') return { stop: 'This payment needs your input', steps: n };
    const nx = payNext(st, op, mode, used);
    if (nx.choice) {
      used.add(nx.ref);
      const r = E.submit_interaction_js(ME, { interactionId: op.interactionId, response: { type: 'choose', data: { choiceId: nx.choice.id } } });
      if (r && r.status === 'applied') continue;
      msg = 'The engine refused ' + nx.label; break;
    }
    // the pool covers it, or we're out of ideas: let the engine finish (it also taps
    // lands for anything it knows how to pay that we don't); refused means we're short
    if (nx.fin) {
      const r = E.submit_interaction_js(ME, { interactionId: op.interactionId, response: { type: 'choose', data: { choiceId: nx.fin.id } } });
      if (r && r.status === 'applied') continue;
    }
    msg = nx.stop || 'Not enough mana'; break;
  }
  return { stop: msg || 'Payment took too many steps', steps: n };
}

// Same identity rules as the page's recorder (beta.js stepOf): triggerIndex is only a
// position, and a card is "which copy, counting from the newest" among identical ones.
const normSig = c => sigC(c).replace(/\|?v:triggerIndex=\d+/g, '').replace(/paymentMode=autoExceptSacrificialMana/, 'paymentMode=auto');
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
// Lean reads (phase-patches/loop-read.rs): the decision, its options and a few numbers
// without serializing the whole game state, which inside a long loop keeps growing with
// the turn's history. Falls back to the full read on engines built without the patch.
// The result is shaped like the full read for the fields the loop runner uses; objects
// are fetched in one batch, only for prompts that look at them.
let LEANF = null;
const leanFns = () => LEANF ?? (LEANF = typeof E.get_viewer_interaction_js === 'function' && typeof E.get_objects_js === 'function' ? { vi: (p) => E.get_viewer_interaction_js(p), ob: (p, ids) => E.get_objects_js(p, ids) } : false);
export function __setLean(f) { LEANF = f; }   // tests
// Round checkpoints (phase-patches/loop-checkpoint.rs): saved at the start of every loop
// round, restored when a round can't finish, so a loop always ends between rounds.
// Engines built without the patch simply don't roll back.
let CKF = null;
const ckFns = () => CKF ?? (CKF = typeof E.checkpoint_save_js === 'function' && typeof E.checkpoint_restore_js === 'function' ? { save: () => E.checkpoint_save_js(), restore: () => E.checkpoint_restore_js(), clear: () => E.checkpoint_clear_js?.() } : false);
export function __setCk(f) { CKF = f; }   // tests
const OBJ_PROMPTS = new Set(['ManaPayment', 'ManaSourceSelection', 'ChooseManaColor', 'OptionalEffectChoice']);
function leanRead(fast) {
  const L = leanFns(); if (!L) return rawView();
  const r = (fast && typeof E.get_viewer_interaction_fast_js === 'function' ? E.get_viewer_interaction_fast_js(ME) : null) || L.vi(ME); if (!r) return rawView();
  const cache = {}, want = new Set();
  if (OBJ_PROMPTS.has(r.waiting_for?.type)) {
    // every object the options mention, and the prompt's own source (for its name)
    (function walk(x, d) { if (!x || typeof x !== 'object' || d > 8) return; if (Array.isArray(x)) { for (const y of x) walk(y, d + 1); return; }
      for (const [k, v] of Object.entries(x)) { if ((k === 'reference' || k === 'source_id' || k === 'object_id' || k === 'card_id') && (typeof v === 'number' || /^\d+$/.test(v))) want.add(+v); else walk(v, d + 1); } })([r.viewerInteraction?.opportunities, r.waiting_for?.data], 0);
    if (want.size) Object.assign(cache, L.ob(ME, [...want]) || {});
  }
  const objects = new Proxy(cache, { get(t, k) { if (typeof k !== 'string' || !/^\d+$/.test(k)) return t[k]; if (!(k in t)) Object.assign(t, L.ob(ME, [+k]) || {}); return t[k]; } });
  const players = []; for (let p = 0; p < (r.library_len || []).length; p++) players[p] = { library: { length: r.library_len[p] } };
  Object.assign(players[ME] ||= {}, { mana_pool: r.mana_pool, energy: r.energy });
  return { state: { state: { waiting_for: r.waiting_for, stack: { length: r.stack_len }, players, pending_cast: r.pending_cost ? { cost: r.pending_cost } : null, objects } }, viewerInteraction: r.viewerInteraction, lean: true };
}
let LOOPV = 0, LOOPMEMO = {}, LOOPNOMEMO = new Set();
function loopStats() {
  try { if (typeof E.loop_peek_js === 'function') { const k = E.loop_peek_js(); if (k) return { lib: k.lib }; } const L = leanFns(); const r = L && L.vi(ME); return r ? { lib: r.library_len } : null; } catch { return null; }
}
function loopRun(m) {
  const t0 = ms(), budget = m.budget || 250, steps = m.steps;
  let i = m.i || 0, iter = 0, miss = m.miss || 0, done = 0, stop = null, oppMoves = 0, declined = 0, payN = 0, payWhy = null;
  const paidWith = new Set(m.paid || []), trace = [];
  const T = x => { if (trace.length < 60) trace.push(x); };
  // every submit of ours notes whose decision comes next (see `next` below)
  let next = null;
  const prof = { view: 0, sub: 0, ai: 0, pass: 0, memo: 0, views: 0, subs: 0, ais: 0, passs: 0, memos: 0 }, tick = (k, t) => { prof[k] += ms() - t; prof[k + 's']++; };
  const FAST = typeof E.loop_pass_js === 'function' && typeof E.loop_peek_js === 'function' && m.fast !== false;
  const SUBL = FAST ? E.submit_interaction_lite_js : E.submit_interaction_js;
  let pk = null, noFastRead = false;
  const took = r => { if (r && r.status === 'applied') { pk = r.peek || null; next = r.result?.waiting_for || (pk ? { type: pk.t, data: { player: pk.p } } : null); } return r; };
  const sub = (op, response) => { const t1 = ms(); const r = SUBL(ME, { interactionId: op.interactionId, response }); tick('sub', t1); return took(r); };
  const CANMEMO = FAST && typeof E.loop_act_js === 'function' && typeof E.loop_resolve_action_js === 'function' && m.memo !== false;
  if (m.view === true) { LOOPMEMO = {}; LOOPNOMEMO = new Set(); }
  const actFast = a => { const t1 = ms(); const r = E.loop_act_js(ME, a); tick('memo', t1); return took(r); };
  const passFast = () => { const t1 = ms(); const r = E.loop_pass_js(ME); tick('pass', t1); return took(r); };
  const choose = (op, c) => sub(op, { type: 'choose', data: { choiceId: c.id } });
  // one recorded step done; true when that was the last round asked for
  const CK = ckFns();
  // A round's checkpoint is taken just before its first step is played, once the last
  // round has fully settled (a recorded pass only hands priority over: the spell is still
  // on the stack at that point, so that's not a clean place to go back to).
  let needCk = i === 0;
  const ooo = new Set(m.ooo || []);
  let ckThis = !!m.ckHeld;
  const adv = () => { miss = 0; done++; if (++i >= steps.length) { i = 0; iter++; needCk = true; ckThis = false; ooo.clear(); if (iter >= m.maxIter) return true; } return false; };
  const ckNow = () => { if (needCk && i === 0 && CK) { CK.save(); ckThis = true; T('ck'); } needCk = false; };
  // whose decision is next, from the engine's last answer: the opponent's routine passes
  // are answered without reading the whole board (a board read grows with every loop
  // round, because the engine keeps this turn's history of zone changes)
  // The opponent gets every priority window a loop passes through, and the AI really
  // decides each one. Anything it does there besides passing (a spell, an ability) is a
  // response: the loop stops right away so you can answer it, and nothing is undone.
  let responded = null;
  const AIL = typeof E.ai_step_lite_js === 'function';
  const oppAct = (who, atPriority) => {
    let p, r;
    if (AIL) { r = E.ai_step_lite_js(m.level, who); if (!r || r.status === 'none') return null; p = { action: { type: r.type, data: r.data } }; pk = r.status === 'applied' ? r.peek || null : null; }
    else { p = E.get_ai_action_proposal(m.level, who); if (!p) return null; r = E.submit_action(p.actor ?? who, p.action); }
    if (r && r.status === 'applied') {
      oppMoves++;
      const t = p.action?.type;
      if (atPriority && t && !/^(PassPriority|TapLandForMana|ActivateManaAbility)$/.test(t)) {
        const d = p.action.data || {}, id = d.object_id ?? d.card_id ?? d.source_id;
        let what = ''; try { what = id != null ? leanRead().state.state.objects[id]?.name || '' : ''; } catch {}
        // a card still being cast can be hidden from you: then don't name it
        if (/^Hidden/i.test(what)) what = '';
        responded = what ? (t === 'CastSpell' ? 'cast ' : t === 'ActivateAbility' ? 'activated ' : '') + what : 'responded';
      }
    }
    return r;
  };
  while (ms() - t0 < budget) {
    if (FAST) {
      if (!pk) pk = E.loop_peek_js();
      if (pk && pk.p === ME && pk.t !== 'ManaPayment' && pk.t !== 'GameOver' && !ENGINE_LOOP.includes(pk.t)) {
        paidWith.clear(); payN = 0;
        let skipped = false;
        while (steps[i]?.t === 'ManaPayment' && steps.length > 1) { if (adv()) { skipped = true; break; } }
        if (skipped) { stop = 'finished'; break; }
        if ((pk.lib?.[ME] ?? 1) === 0 && (done > 0 || iter > 0 || m.i > 0)) { stop = 'library'; break; }
        const step = steps[i], isPass = step.k === 'choose' && step.s[0] === 'passPriority';
        const deep = pk.t === 'Priority' && step.d != null && pk.stack > step.d;
        if (pk.t === 'Priority' && step.k !== 'tapAll') {
          if (deep && miss < 40) { miss++; const r = passFast(); if (r && r.status === 'applied') { T('fp-shrink'); continue; } }
          else if (isPass && step.d > pk.stack) { T('skip-pass@' + step.d); if (adv()) { stop = 'finished'; break; } continue; }
          else if (isPass && step.t === 'Priority') {
            if (i === 0) ckNow();
            const r = passFast();
            if (r && r.status === 'applied') { T('fp@' + i); if (adv()) { stop = 'finished'; break; } continue; }
          }
        }
        if (CANMEMO && !deep && !isPass && step.k !== 'tapAll' && pk.t === step.t && LOOPMEMO[i]) {
          if (i === 0) ckNow();
          const r = actFast(LOOPMEMO[i]);
          if (r && r.status === 'applied') { T('memo@' + i); if (adv()) { stop = 'finished'; break; } continue; }
          delete LOOPMEMO[i]; LOOPNOMEMO.add(i); T('memo-miss@' + i);
        }
      }
      pk = null;
    }
    if (next && next.type !== 'GameOver' && typeof next.data?.player === 'number' && next.data.player !== ME) {
      const t1 = ms(); const r = oppAct(next.data.player, next.type === 'Priority'); tick('ai', t1);
      if (responded) { stop = 'opponent'; break; }
      if (r && r.status === 'applied') { next = r.result?.waiting_for || (pk ? { type: pk.t, data: { player: pk.p } } : null); continue; }
      next = null;
    }
    next = null;
    const usedFast = FAST && !noFastRead;
    const tv = ms(), v = leanRead(usedFast), st = v.state.state, wf = st.waiting_for.type, vi = v.viewerInteraction; tick('view', tv);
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
      const r = oppAct(st.waiting_for.data?.player ?? m.opp, wf === 'Priority');
      if (responded) { stop = 'opponent'; break; }
      if (!r || r.status !== 'applied') { stop = 'waiting'; break; }
      continue;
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
      if (payN++ > 60) { stop = 'pay'; payWhy = 'payment took too many steps'; break; }
      const nx = payNext(st, op, 'loop', paidWith);
      if (nx.choice) { paidWith.add(nx.ref); const r = choose(op, nx.choice); T('pay:' + nx.label + ':' + (r && r.status)); if (r && r.status === 'applied') continue; }
      if (nx.fin) { const r = choose(op, nx.fin); T('fin:' + (r && r.status)); if (r && r.status === 'applied') continue; }
      payWhy = nx.stop || 'not enough mana';
      stop = 'pay'; break;
    }
    // prompts the page answers for you by your settings (and so never records):
    // automatic trigger ordering, and saved yes/no answers for "may" abilities
    if (wf === 'OrderTriggers' && m.autoOrder && op.response.type === 'schema' && steps[i]?.t !== 'OrderTriggers') {
      const r = sub(op, { type: 'sequence', data: { choiceIds: orderIds(op.response.data.candidates, m.orders) } });
      if (r && r.status === 'applied') continue;
    }
    // "any colour" mana mid-payment: the colour the cost still lacks
    if (wf === 'ChooseManaColor' && st.pending_cast) {
      const ex = op.response.type === 'exactChoices', cs = (ex ? op.response.data.choices : op.response.data.candidates) || [];
      const need = deficit(st.pending_cast.cost, st.players[ME].mana_pool?.mana || []);
      const c = cs.find(c => need.pips.some(p => p.includes(COLW[surf(c, 'mana')[0]?.symbols?.[0]]))) || cs[0];
      const T = op.response.data?.spec?.type;
      if (c) { const r = ex ? choose(op, c) : sub(op, T === 'manaGroups' ? { type: 'manaGroups', data: { choiceIds: [c.id], count: 1 } } : { type: T, data: { choiceIds: [c.id] } }); if (r && r.status === 'applied') continue; }
    }
    // which sacrificial source pays (a Treasure, a Gold...): payments are solved, not
    // replayed; tokens first
    if (wf === 'ManaSourceSelection' && op.response.type === 'exactChoices') {
      const msrc = op.response.data.choices.filter(c => surf(c, 'action')[0]?.code === 'activateManaSource');
      const tok = msrc.find(c => st.objects[+surf(c, 'object')[0]?.reference]?.is_token) || msrc[0];
      if (tok) { const r = choose(op, tok); if (r && r.status === 'applied') continue; }
    }
    if (wf === 'OptionalEffectChoice' && m.yields && steps[i]?.t !== 'OptionalEffectChoice') {
      const a = m.yields[ctxName(st)];
      const c = a && op.response.type === 'exactChoices' && op.response.data.choices.find(c => surf(c, 'value').some(v => v.role === 'accept' && v.value === a));
      if (c) { const r = choose(op, c); if (r && r.status === 'applied') continue; }
    }
    if (steps[i] && steps[i].t !== wf && ooo.has(i)) { if (adv()) { stop = 'finished'; break; } continue; }
    if (wf !== 'Priority' && steps[i] && (steps[i].t !== wf || (steps[i].h && m.askHidden))) {
      const j = steps[i].t === wf ? i : steps.findIndex((s, k) => s.t === wf && !ooo.has(k));
      if (j >= 0 && !(steps[j].h && m.askHidden) && j !== i) { const resp = stepResponse(steps[j], op); if (resp) { const r = sub(op, resp); if (r && r.status === 'applied') { ooo.add(j); T('ooo@' + j); continue; } } }
      if (j >= 0) ooo.add(j);
      stop = 'ask'; break;
    }
    const step = steps[i], pass = passOf(op);
    // a recorded "tap lands for mana" (QQ / hold Q + click): tap what's untapped and move on
    if (step.k === 'tapAll' && wf === 'Priority') {
      if (i === 0) ckNow();
      tapLands(step.v);
      if (adv()) { stop = 'finished'; break; }
      continue;
    }
    // let the stack shrink back to where this step was recorded
    if (wf === 'Priority' && step.d != null && st.stack.length > step.d && pass && miss++ < 40) { choose(op, pass); continue; }
    // fewer things on the stack than when this pass was recorded (an opponent drew 2
    // cards instead of 4, so two triggers never happened): nothing is waiting for this
    // pass, so skip it. Playing it on an empty stack would move the game to combat.
    if (wf === 'Priority' && step.k === 'choose' && step.s[0] === 'passPriority' && step.d > st.stack.length) { T('skip-pass@' + step.d); if (adv()) { stop = 'finished'; break; } continue; }
    if (wf === step.t) {
      const resp = stepResponse(step, op);
      if (resp) {
        if (i === 0) ckNow();
        const at = i;
        let act = null;
        if (CANMEMO && !LOOPMEMO[at] && !LOOPNOMEMO.has(at) && !step.h && ['choose', 'number', 'select', 'sequence'].includes(step.k) && step.s[0] !== 'passPriority') {
          try { act = E.loop_resolve_action_js(ME, { interactionId: op.interactionId, response: resp }); } catch { act = null; }
        }
        const r = sub(op, resp);
        if (r && r.status === 'applied') { if (act) LOOPMEMO[at] = act; if (adv()) { stop = 'finished'; break; } continue; }
      }
    }
    // only pass to let something on the stack resolve — passing on an empty
    // stack would move the game to the next step (straight into combat)
    if (wf === 'Priority' && pass && st.stack.length > 0 && miss++ < 8) { choose(op, pass); continue; }
    if (wf !== 'Priority' && wf === step.t) { ooo.add(i); stop = 'ask'; break; }
    if (usedFast) { noFastRead = true; pk = null; next = null; T('refilter'); continue; }
    stop = 'blocked'; break;
  }
  // A finished loop settles: a round's last recorded step is often a pass, which only
  // hands priority over with the spell or trigger still on the stack. Let things resolve
  // back to the stack size the round started at, so the loop ends on a clean board.
  if (stop === 'finished') {
    const base = steps[0]?.d || 0;
    for (let k = 0; k < 80; k++) {
      const v = leanRead(), st = v.state.state, vi = v.viewerInteraction, wf = st.waiting_for.type;
      if (wf === 'GameOver') { stop = 'over'; break; }
      if (st.stack.length <= base) break;
      const mine = vi.canSubmit && vi.authorizedSubmitters.includes(ME), op = vi.opportunities?.[0];
      if (mine && wf === 'Priority' && op) { const p = passOf(op); if (!p) break; choose(op, p); T('settle'); continue; }
      if (!mine) { const r = oppAct(st.waiting_for.data?.player ?? m.opp, wf === 'Priority'); if (responded) { stop = 'opponent'; break; } if (!r) break; continue; }
      break;   // a decision of yours: leave it to you
    }
  }
  // a round that can't finish is undone, so the loop stops between rounds
  let rolledBack = false, blockedAt = i;
  if (CK && ckThis && ['blocked', 'nothing', 'pay', 'library', 'waiting'].includes(stop) && CK.restore()) { rolledBack = true; T('rollback'); i = 0; }
  const showView = !!stop || m.view === true || ms() - LOOPV > 900; if (showView) LOOPV = ms();
  return { i, iter, miss, done, oppMoves, declined, stop, payWhy, responded, rolledBack, blockedAt, trace, prof, paid: [...paidWith], ooo: [...ooo], ckHeld: ckThis, loopMs: ms() - t0, ...(showView ? view() : { lite: loopStats() }) };
}

let CB = null;
function codecDecode(text) {
  if (typeof E.state_codec_decode !== 'function') return { resync: true, none: true };
  let base = null;
  try { base = CB ? CB.clone_handle() : null; } catch (e) { CB = null; return { resync: true, why: 'baseline' }; }
  let h;
  try { h = E.state_codec_decode(new TextEncoder().encode(text), base ?? undefined); }
  catch (e) { try { CB && CB.free(); } catch {} CB = null; return { resync: true, why: String((e && e.message) || e).slice(0, 200) }; }
  const json = h.json();
  try { CB && CB.free(); } catch {}
  CB = h;
  return { json };
}

export function handle(m) {
  try {
    switch (m.op) {
      case 'codec': return codecDecode(m.text);
      case 'codecReset': { try { CB && CB.free(); } catch {} CB = null; return { ok: true, has: typeof E.state_codec_decode === 'function' }; }
      case 'canon':
        return { res: m.lists.map(canon) };

      // Test board text -> card lists. One line per zone ("battlefield: ...", "opponent
      // hand: ..."), comma-separated; "3x Forest" or "Forest x3" for copies. Card names
      // with commas in them ("Junji, the Midnight Sky") are rejoined by trying the
      // longest run of pieces that is a real card name.
      case 'labParse': {
        const KEYS = { battlefield: 'battlefield', bf: 'battlefield', board: 'battlefield', field: 'battlefield', hand: 'hand', graveyard: 'graveyard', gy: 'graveyard', yard: 'graveyard', library: 'library', deck: 'library', top: 'library', life: 'life', energy: 'energy', 'library size': 'librarySize', 'cards in library': 'librarySize' };
        const out = { me: {}, opp: {} }, miss = [];
        const one = n => { try { return E.canonicalCardNames([n])[0] || null; } catch { return null; } };
        for (const raw of String(m.text || '').split('\n')) {
          const mm = raw.match(/^\s*(opponent'?s?\s+|opp\s+|their\s+)?([a-z ]+?)\s*:\s*(.*)$/i); if (!mm) continue;
          const who = mm[1] ? out.opp : out.me, key = KEYS[mm[2].toLowerCase().trim()]; if (!key) continue;
          if (key === 'life' || key === 'energy' || key === 'librarySize') { who[key] = parseInt(mm[3], 10) || 0; continue; }
          const pieces = mm[3].split(',').map(x => x.trim()).filter(Boolean), list = [];
          for (let i = 0; i < pieces.length;) {
            let done = false;
            for (let len = Math.min(3, pieces.length - i); len >= 1 && !done; len--) {
              let txt = pieces.slice(i, i + len).join(', '), n = 1;
              const c1 = txt.match(/^(\d+)\s*x\s+(.+)$/i), c2 = txt.match(/^(.+?)\s+x\s*(\d+)$/i);
              if (c1) { n = +c1[1]; txt = c1[2]; } else if (c2) { n = +c2[2]; txt = c2[1]; }
              const name = one(txt);
              if (name) { for (let k = 0; k < Math.min(n, 99); k++) list.push(name); i += len; done = true; }
            }
            if (!done) { miss.push(pieces[i]); i++; }
          }
          who[key] = list;
        }
        return { ...out, miss };
      }

      // Solo practice (see soloSettle): your deck against an empty seat that never plays.
      case 'solo': {
        ME = 0; OP = 1; SOLO = true;
        const fmt = E.getFormatRegistry().find(x => x.format === 'FreeformCommander').default_config;
        const d = m.deck || {};
        const r0 = E.initialize_game({
          player: { main_deck: d.main_deck || [], commander: d.commander || [], sideboard: [] },
          opponent: { main_deck: Array(20).fill('Wastes'), commander: d.commander || [], sideboard: [] },
          ai_decks: [], ai_difficulties: ['VeryEasy']
        }, m.seed, fmt, { match_type: 'Bo1', loop_detection: { type: 'Off' } }, 2, ME);
        if (r0 && r0.error) return { error: (r0.reasons || []).join('; ') || r0.error };
        ckFns() && ckFns().clear();
        soloSettle();
        return view();
      }

      case 'start': {
        ME = Number.isInteger(m.mySeat) && m.mySeat >= 0 && m.mySeat < 6 ? m.mySeat : 0; OP = ME === 0 ? 1 : 0;
        SOLO = false;
        // Online rooms say which rules to use (ranked 1v1: Standard, Pauper...); otherwise free Commander.
        const reg = E.getFormatRegistry().find(x => x.format === (m.format || 'FreeformCommander'));
        if (!reg) return { error: 'This engine has no ' + m.format + ' rules' };
        const fmt = [20, 30, 40].includes(m.life) ? { ...reg.default_config, starting_life: m.life } : reg.default_config;
        const r0 = E.initialize_game(m.decks, m.seed, fmt,
          // Loops are ours (beta.js recorder + loopRun below). Phase's own detector re-plays
          // your play history at every repeat to prove a loop, and counts how many times one
          // can run by replaying it until it fails: slow at best, a freeze with big totals.
          { match_type: 'Bo1', loop_detection: { type: 'Off' } }, Math.min(6, Math.max(2, m.players || 2)), m.first);
        if (r0 && r0.error) return { error: (r0.reasons || []).join('; ') || r0.error };
        if (m.noctem && typeof E.set_noctem_walker_tax === 'function') E.set_noctem_walker_tax(true);
        ckFns() && ckFns().clear();
        return view();
      }

      // Test board: a game on your turn, in your first main phase, with these cards
      // where they're asked for. m.me / m.opp: { battlefield, hand, graveyard, library
      // (top first), life, energy } as lists of card names. Everything else in each
      // library is filler (Wastes), so nothing random gets in the way.
      case 'scenario': {
        SOLO = false;
        const side = x => ({ battlefield: [], hand: [], graveyard: [], library: [], ...(x || {}) });
        const me = side(m.me), op = side(m.opp), FILL = m.filler || 'Wastes';
        const named = x => [...x.battlefield, ...x.hand, ...x.graveyard, ...x.library];
        const fmt = E.getFormatRegistry().find(x => x.format === 'Freeform').default_config;
        const r0 = E.initialize_game({ player: { main_deck: [...named(me), ...Array(80).fill(FILL)], commander: [] }, opponent: { main_deck: [...named(op), ...Array(80).fill(FILL)], commander: [] }, ai_decks: [], ai_difficulties: [m.level || 'Medium'] },
          m.seed ?? 7, fmt, { match_type: 'Bo1', loop_detection: { type: 'Off' } }, 2, ME);
        if (r0 && r0.error) return { error: (r0.reasons || []).join('; ') || r0.error };
        // play the opening (mulligans, draws) on autopilot until it's your main phase
        for (let k = 0; k < 400; k++) {
          const v = snapOf(ME), st = v.state.state, w = st.waiting_for;
          if (w.type === 'Priority' && st.active_player === ME && /PreCombatMain/.test(st.phase) && w.data?.player === ME && !st.stack.length) break;
          const who = w.data?.player ?? (v.viewerInteraction.canSubmit ? ME : OP);
          const p = E.get_ai_action_proposal('VeryEasy', who) || E.get_ai_action_proposal('VeryEasy', 1 - who);
          if (!p) return { error: 'could not reach your main phase' };
          E.submit_ai_action_proposal(p.token, p.actor, p.action);
        }
        // everything back to the libraries, then deal the board as asked
        const j = JSON.parse(E.export_game_state_json()), g = j.state, missing = [];
        const home = (P, pid) => {
          for (const z of ['hand', 'graveyard']) for (const id of [...P[z]]) { P[z].splice(P[z].indexOf(id), 1); g.objects[id].zone = 'Library'; P.library.push(id); }
          for (const id of [...g.battlefield]) if (g.objects[id].owner === pid) { g.battlefield.splice(g.battlefield.indexOf(id), 1); const o = g.objects[id]; o.zone = 'Library'; o.tapped = false; P.library.push(id); }
        };
        const deal = (P, x) => {
          const take = n => { const id = P.library.find(id => g.objects[id].name === n && !taken.has(id)); if (id == null) { missing.push(n); return null; } taken.add(id); P.library.splice(P.library.indexOf(id), 1); return id; };
          const taken = new Set();
          for (const n of x.battlefield) { const id = take(n); if (id == null) continue; const o = g.objects[id]; o.zone = 'Battlefield'; o.tapped = false; o.entered_battlefield_turn = 0; g.battlefield.push(id); }
          for (const n of x.hand) { const id = take(n); if (id != null) { g.objects[id].zone = 'Hand'; P.hand.push(id); } }
          for (const n of x.graveyard) { const id = take(n); if (id != null) { g.objects[id].zone = 'Graveyard'; P.graveyard.push(id); } }
          const top = x.library.map(take).filter(id => id != null);
          P.library.unshift(...top);     // library[0] is the top
          // a smaller library: the extra cards go to exile, so they never come back
          if (x.librarySize != null) { const n = Math.max(0, +x.librarySize); for (const id of P.library.splice(n)) { g.objects[id].zone = 'Exile'; g.exile.push(id); } }
          if (x.life != null) P.life = +x.life;
          if (x.energy != null) P.energy = +x.energy;
        };
        const P0 = g.players.find(p => p.id === ME), P1 = g.players.find(p => p.id === OP);
        home(P0, ME); home(P1, OP); deal(P0, me); deal(P1, op);
        for (const p of g.players) if (p.mana_pool) p.mana_pool.mana = [];
        const r1 = E.restore_game_state(JSON.stringify(j));
        if (r1 && r1.error) return { error: String(r1.error) };
        ckFns() && ckFns().clear();
        return { missing, ...view() };
      }

      case 'ckSave': { const C = ckFns(); if (C) C.save(); return { saved: !!C }; }
      case 'rollback': { const C = ckFns(); const ok = !!(C && C.restore()); return { rolledBack: ok, ...view() }; }

      case 'save': return { json: E.export_game_state_json() };
      case 'load': { ME = Number.isInteger(m.mySeat) && m.mySeat >= 0 && m.mySeat < 6 ? m.mySeat : 0; OP = ME === 0 ? 1 : 0; SOLO = false; E.restore_game_state(m.json); try { E.resume_restored_game_state(); } catch (e) {} const C = ckFns(); if (C) C.clear(); return view(); }
      case 'view':
        return view();

      case 'costs': {
        if (typeof E.hand_costs_js !== 'function') return { costs: null };
        const t = ms();
        return { costs: E.hand_costs_js(ME, !!m.wide), costMs: ms() - t };
      }

      case 'loop':
        return loopRun(m);

      // tap every untapped land (or those with the given names) for mana in one go
      case 'pay': { const r = payAll(m.mode || 'play'); if (SOLO) soloSettle(); return { ...r, ...view() }; }
    case 'tapAll':
        return { tapped: tapLands(m.names), ...view() };

      case 'opview': {
        const t = ms();
        return { opv: E.get_viewer_snapshot_js(m.player ?? 1), readMs: ms() - t };
      }

      case 'i': {
        const t = ms();
        const r = E.submit_interaction_js(m.actor, m.sub);
        if (SOLO && r && r.status === 'applied') soloSettle();
        const chained = r && r.status === 'applied' && m.chain != null ? chainPass(r, m.chain) : 0;
        const opMs = ms() - t;
        return r && r.status === 'applied' ? { r, opMs, chained, ...view() } : { r, opMs };
      }

      case 'a': {
        const t = ms();
        const r = E.submit_action(m.actor, m.action);
        if (SOLO && r && r.status === 'applied') soloSettle();
        const chained = r && r.status === 'applied' && m.chain != null ? chainPass(r, m.chain) : 0;
        const opMs = ms() - t;
        return r && r.status === 'applied' ? { r, opMs, chained, ...view() } : { r, opMs };
      }

      // Is this deck legal in a format? The same check the engine runs when a game starts.
      case 'deckcheck': {
        try {
          const g = E.evaluateDeckFormatGate({ main_deck: m.main || [], sideboard: [], commander: m.commander || [], selected_format: m.format, player_count: m.players || 2 });
          return { ok: !!(g && g.compatible), reasons: (g && g.reasons) || [] };
        } catch (e) { return { error: String(e && e.message || e) }; }
      }
      case 'formats': return { formats: E.getFormatRegistry().map(x => x.format) };
      // How the game ended, from the full state: every player's screen computes the same thing,
      // so the room can check they agree. Life totals make the fingerprint hard to fake by accident.
      case 'outcome': {
        const st = snapOf(ME).state.state, wf = st.waiting_for;
        if (wf.type !== 'GameOver') return { over: false };
        return { over: true, winner: wf.data && wf.data.winner != null ? wf.data.winner : null, turn: st.turn_number,
                 life: st.players.map(p => p.life), seats: st.players.length };
      }

      // Several moves at once (catching up in a multiplayer room): applied in order, one view at the end.
      // Stops at the first move that isn't accepted and says which one, so the page can look at it.
      case 'batch': {
        const t = ms(), items = m.items || [];
        let done = 0, r = null;
        for (; done < items.length; done++) {
          const it = items[done];
          r = it.op === 'i' ? E.submit_interaction_js(it.actor, it.sub) : E.submit_action(it.actor, it.action);
          if (!r || r.status !== 'applied') break;
        }
        return { done, r, opMs: ms() - t, ...view() };
      }

      case 'propose': {
        const t = ms();
        if (m.quick !== false) {
          try {
            const L = leanFns(), r = L && L.vi(m.player), vi = r && r.viewerInteraction;
            if (vi && r.waiting_for?.type === 'Priority' && vi.canSubmit && vi.autoPassRecommended === true && (vi.authorizedSubmitters || []).includes(m.player))
              return { p: { action: { type: 'PassPriority' }, actor: m.player }, thinkMs: ms() - t, quick: true };
          } catch {}
        }
        const p = E.get_ai_action_proposal(m.level, m.player);
        return { p: p ? { action: p.action, actor: p.actor } : null, thinkMs: ms() - t };
      }

      // Test hook: run a snippet with the engine in scope (used by the automated
      // browser tests to set up board positions). Same-origin only, like the page.
      case 'payNext': {
        const prev = ME;
        if (m.me != null) ME = m.me;
        try {
          const r = payNext(m.st, m.opp, m.mode || 'play', new Set(m.used || []));
          return { choice: r.choice ? r.choice.id : null, ref: r.ref ?? null, label: r.label || null, fin: r.fin ? r.fin.id : null, stop: r.stop || null };
        } finally { ME = prev; }
      }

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

function chainPass(r, seats) {
  const L = leanFns(); if (!L) return 0;
  const list = Array.isArray(seats) ? seats : [seats];
  let n = 0;
  for (; n < 60; n++) {
    let x = null, who = null;
    for (const s of list) {
      let y = null; try { y = L.vi(s); } catch { y = null; }
      const v = y && y.viewerInteraction;
      if (v && v.canSubmit && (v.authorizedSubmitters || []).includes(s)) { x = y; who = s; break; }
    }
    const vi = x && x.viewerInteraction;
    if (!vi || x.waiting_for?.type !== 'Priority' || !(x.stack_len > 0) || vi.autoPassRecommended !== true) break;
    let r2 = null; try { r2 = E.submit_action(who, { type: 'PassPriority' }); } catch { break; }
    if (!r2 || r2.status !== 'applied') break;
    const ev = r2.result && r2.result.events;
    if (ev && ev.length && r.result) { if (Array.isArray(r.result.events)) r.result.events.push(...ev); else r.result.events = [...ev]; }
  }
  return n;
}

function jsonEnd(s, at) {
  let depth = 0, str = false;
  for (let i = at; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (str) { if (c === 92) i++; else if (c === 34) str = false; continue; }
    if (c === 34) str = true;
    else if (c === 123 || c === 91) depth++;
    else if (c === 125 || c === 93) { if (--depth === 0) return i + 1; }
  }
  return -1;
}

function applyCardFixes(s, fixes) {
  const cuts = [];
  for (const key of Object.keys(fixes)) {
    const mark = JSON.stringify(key) + ':', at = s.indexOf(mark);
    if (at < 0) continue;
    const from = at + mark.length, to = s.charCodeAt(from) === 123 ? jsonEnd(s, from) : -1;
    if (to < 0) continue;
    try { cuts.push([from, to, JSON.stringify(Object.assign(JSON.parse(s.slice(from, to)), fixes[key]))]); } catch {}
  }
  if (!cuts.length) return s;
  cuts.sort((a, b) => a[0] - b[0]);
  const out = [];
  let pos = 0;
  for (const [from, to, rep] of cuts) { out.push(s.slice(pos, from), rep); pos = to; }
  out.push(s.slice(pos));
  return out.join('');
}
