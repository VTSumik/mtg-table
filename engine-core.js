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

export function handle(m) {
  try {
    switch (m.op) {
      case 'canon':
        return { res: m.lists.map(canon) };

      case 'start': {
        const fmt = E.getFormatRegistry().find(x => x.format === 'FreeformCommander').default_config;
        const r0 = E.initialize_game(m.decks, m.seed, fmt,
          { match_type: 'Bo1', loop_detection: { type: 'Interactive' } }, 2, m.first);
        if (r0 && r0.error) return { error: (r0.reasons || []).join('; ') || r0.error };
        return view();
      }

      case 'view':
        return view();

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
