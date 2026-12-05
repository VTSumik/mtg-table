import { bootEngine, handle } from './engine-core.js?v=2';

let booted = null;

booted = bootEngine(p => postMessage({ type: 'progress', ...p }))
  .then(info => { postMessage({ type: 'ready', ...info }); return true; })
  .catch(e => { postMessage({ type: 'fail', msg: String((e && (e.message || e)) || e) }); return false; });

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
