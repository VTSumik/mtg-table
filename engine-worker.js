// The table's only rules engine, running in the background so the page never
// freezes while the engine works. All the logic lives in engine-core.js (the
// page falls back to importing that same file if module workers are missing).
//
// Messages in:  {id, op, ...data}         (see engine-core.js for the ops)
// Messages out: {type:'progress', ...}    while booting
//               {type:'ready', cards, fromCache, ver} / {type:'fail', msg}
//               {type:'reply', id, ...result}
import { bootEngine, handle } from './engine-core.js?v=21';

let booted = null;

booted = bootEngine(p => postMessage({ type: 'progress', ...p }))
  .then(info => { postMessage({ type: 'ready', ...info }); return true; })
  .catch(e => { postMessage({ type: 'fail', msg: String((e && (e.message || e)) || e) }); return false; });

// Requests are handled strictly in arrival order; anything that arrives while
// the engine is still loading waits for it.
let chain = Promise.resolve();
onmessage = (e) => {
  const m = e.data;
  chain = chain.then(async () => {
    const ok = await booted;
    const t = performance.now();
    const res = ok ? handle(m) : { error: 'engine failed to load' };
    postMessage({ type: 'reply', id: m.id, workMs: performance.now() - t, ...res });
  });
};
