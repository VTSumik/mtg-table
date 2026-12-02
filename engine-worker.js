// Background copy of the rules engine. The table sends it every move it applies,
// so both engines stay identical; the AI then thinks here without freezing the page.
// If it ever drifts, the table sends a full saved state and it carries on from there.
import init, * as E from './engine/engine_wasm.js';

let ver = -1;

(async () => {
  try {
    await init({ module_or_path: new URL('./engine/engine_wasm_bg.wasm', import.meta.url) });
    const v = await (await fetch('engine/version.json', { cache: 'no-store' })).json();
    const key = 'engine/card-data.json?v=' + v.phase_sha;
    let res = null;
    try { res = await (await caches.open('tt-engine')).match(key); } catch {}
    if (!res) res = await fetch('engine/card-data.json');
    E.load_card_database(await res.text());
    postMessage({ type: 'ready' });
  } catch (e) {
    postMessage({ type: 'fail', msg: String((e && e.message) || e) });
  }
})();

onmessage = (e) => {
  const m = e.data;
  try {
    if (m.op === 'sync') { E.restore_game_state(m.state); ver = m.ver; return; }
    if (m.op === 'i' || m.op === 'a') {
      if (ver < 0) return;
      if (ver + 1 !== m.ver) { ver = -1; return; }
      const r = m.op === 'i' ? E.submit_interaction_js(m.actor, m.sub) : E.submit_action(m.actor, m.action);
      ver = r && r.status === 'applied' ? m.ver : -1;
      return;
    }
    if (m.op === 'think') {
      if (ver !== m.ver) { postMessage({ type: 'think', id: m.id, stale: true }); return; }
      const p = E.get_ai_action_proposal(m.level, m.player);
      postMessage({ type: 'think', id: m.id, action: p ? p.action : null, actor: p ? p.actor : null });
    }
  } catch (err) {
    ver = -1;
    if (m.op === 'think') postMessage({ type: 'think', id: m.id, stale: true });
  }
};
