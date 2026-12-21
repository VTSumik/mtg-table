(function () {
  'use strict';
  try {
    var intro = document.getElementById('intro');
    if (!intro || intro.querySelector('.bfx-sky')) return;
    var bx = intro.querySelector('.bx');
    if (!bx) return;
    var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);

    var css = '' +
      '#intro{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,460px);align-items:start;justify-items:center;gap:clamp(16px,4vw,56px);box-sizing:border-box;padding:max(clamp(14px,4vw,48px),env(safe-area-inset-top,0px)) max(clamp(14px,4vw,48px),env(safe-area-inset-right,0px)) max(clamp(14px,4vw,48px),env(safe-area-inset-bottom,0px)) max(clamp(14px,4vw,48px),env(safe-area-inset-left,0px));background:#04030a;overflow:hidden auto;overscroll-behavior:contain;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .5s ease,visibility 0s linear .5s;-webkit-backdrop-filter:none;backdrop-filter:none}' +
      '#intro.show{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .25s ease,visibility 0s}' +
      '.bfx-sky{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse 70% 60% at 30% 42%,rgba(88,52,190,.20),transparent 70%),radial-gradient(ellipse 60% 50% at 82% 88%,rgba(40,70,160,.12),transparent 72%),radial-gradient(ellipse 50% 40% at 78% 10%,rgba(150,70,170,.08),transparent 70%)}' +
      '.bfx-sky canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
      '.bfx-stage.gl .bfx-moon svg{display:none}' +
      '.bfx-ink{position:fixed;inset:0;z-index:1;width:100%;height:100%;display:block;pointer-events:none}' +
      '.bfx-stage{position:relative;z-index:1;align-self:stretch;justify-self:stretch;justify-content:center;display:flex;flex-direction:column;align-items:center;touch-action:none;cursor:crosshair;gap:clamp(14px,2.4vh,26px);min-width:0;-webkit-user-select:none;user-select:none;transition:transform .6s cubic-bezier(.3,0,.2,1),opacity .45s ease}' +
      '#intro:not(.show) .bfx-stage{transform:scale(1.4);opacity:0}' +
      '.bfx-moon{position:relative;width:min(46vh,38vw,420px);aspect-ratio:1;flex:none;cursor:grab}' +
      '.bfx-stage.drag .bfx-moon{cursor:grabbing}' +
      '.bfx-moon svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}' +
      '.bfx-halo{transform-origin:50% 50%;animation:bfxBreath 6s ease-in-out infinite}' +
      '.bfx-rim{transition:stroke .5s ease}' +
      '.bfx-glow{filter:blur(7px);opacity:.75;transition:stroke .5s ease}' +
      '.bfx-stage.done .bfx-halo{animation-duration:3.2s}' +
      '.bfx-stage.bad .bfx-rim,.bfx-stage.bad .bfx-glow{stroke:#f08a7a}' +
      '@keyframes bfxBreath{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:1;transform:scale(1.035)}}' +
      '.bfx-cap{display:flex;flex-direction:column;align-items:center;gap:8px;min-height:16px;max-width:100%;text-align:center;font-family:Inter,system-ui,sans-serif}' +
      '.bfx-cap b{font:700 12px/16px Inter,system-ui,sans-serif;letter-spacing:.32em;text-indent:.32em;text-transform:uppercase;color:#ebe6f7;font-variant-numeric:tabular-nums}' +
      '.bfx-cap span:empty{display:none}' +
      '.bfx-hint{font:400 12px/16px Inter,system-ui,sans-serif;color:#8f88a8;letter-spacing:.04em;transition:opacity 1.2s ease}' +
      '.bfx-hint.off{opacity:0}' +
      '.bfx-dj{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;min-height:36px;max-width:100%;cursor:default}' +
      '.bfx-dj button{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;margin:0;padding:0 14px;border-radius:999px;border:1px solid rgba(155,130,255,.28);background:rgba(14,10,28,.72);color:#cfc6ea;font:600 12.5px/1 Inter,system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:border-color .2s,background .2s,color .2s}' +
      '.bfx-dj button:hover,.bfx-dj button:focus-visible{border-color:#9b82ff;color:#fff}' +
      '.bfx-dj button[aria-pressed=true]{border-color:#9b82ff;background:rgba(124,92,245,.26);color:#fff;box-shadow:0 0 22px rgba(124,92,245,.28)}' +
      '.bfx-dj button[hidden]{display:none}' +
      '.bfx-dj button:disabled{opacity:.55;cursor:default}' +
      '.bfx-dj svg{width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
      '.bfx-dj span{font:500 12px/16px Inter,system-ui,sans-serif;color:#a39cb8;font-variant-numeric:tabular-nums;white-space:nowrap}' +
      '.bfx-dj span:empty{display:none}' +
      '.bfx-dj[hidden],.bfx-dj label[hidden]{display:none}' +
      '.bfx-dj label{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 12px;border-radius:999px;border:1px solid rgba(155,130,255,.2);background:rgba(14,10,28,.6);color:#a39cb8}' +
      '.bfx-dj input[type=range]{-webkit-appearance:none;appearance:none;width:84px;height:24px;margin:0;padding:0;background:transparent;cursor:pointer}' +
      '.bfx-dj input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(90deg,#9b82ff var(--v,80%),rgba(155,130,255,.22) var(--v,80%))}' +
      '.bfx-dj input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:rgba(155,130,255,.22)}' +
      '.bfx-dj input[type=range]::-moz-range-progress{height:4px;border-radius:2px;background:#9b82ff}' +
      '.bfx-dj input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:50%;border:0;background:#f3ecff;box-shadow:0 0 10px rgba(155,130,255,.7)}' +
      '.bfx-dj input[type=range]::-moz-range-thumb{width:14px;height:14px;border-radius:50%;border:0;background:#f3ecff}' +
      '.bfx-jam button{max-width:min(300px,84vw)}' +
      '.bfx-jam button b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '@media (pointer:coarse){.bfx-dj button{height:44px;padding:0 16px;font-size:13.5px}.bfx-dj label{height:44px}.bfx-dj input[type=range]{width:96px;height:36px}}' +
      '.bfx-cap span{font:400 13px/18px Inter,system-ui,sans-serif;color:#a39cb8;max-width:min(360px,80vw);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.bfx-stage.bad .bfx-cap span{color:#f3a99d}' +
      '#intro .bx{position:relative;z-index:2;box-sizing:border-box;width:100%;max-width:460px;max-height:none;overflow:visible;margin:auto 0;padding:22px;background:rgba(10,7,20,.74);border:1px solid rgba(155,130,255,.22);border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px rgba(120,80,255,.08);transition:opacity .3s ease,transform .5s cubic-bezier(.3,0,.2,1)}' +
      '#intro:not(.show) .bx{opacity:0;transform:translateY(10px)}' +
      '#intro .lbar{display:none}' +
      '#intro .cfg{display:flex;flex-direction:column;gap:12px}' +
      '#intro select.bfx-native{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}' +
      '.bfx-sel{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;min-height:44px;margin:0;padding:0 12px 0 14px;border-radius:12px;background:#151619;border:1px solid #2a2c30;color:#ecebe6;font:500 15px/20px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;text-align:left;cursor:pointer;transition:border-color .15s,background .15s;-webkit-tap-highlight-color:transparent}' +
      '.bfx-sel span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.bfx-sel svg{width:14px;height:14px;flex:none;stroke:#b9a8ff;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .15s}' +
      '.bfx-sel:hover,.bfx-sel[aria-expanded="true"]{border-color:#8a6cf0;background:#191a20}' +
      '.bfx-sel[aria-expanded="true"] svg{transform:rotate(180deg)}' +
      '.bfx-sel:disabled{opacity:.55;cursor:default;border-color:#2a2c30;background:#151619}' +
      '.bfx-bd{position:fixed;inset:0;z-index:4;display:none}' +
      '.bfx-bd.show{display:block}' +
      '.bfx-menu{position:fixed;z-index:5;display:none;flex-direction:column;gap:2px;box-sizing:border-box;padding:6px;border-radius:14px;background:#120e22;border:1px solid rgba(155,130,255,.3);box-shadow:0 18px 46px rgba(0,0,0,.78);max-height:min(60vh,420px);overflow-y:auto;overscroll-behavior:contain}' +
      '.bfx-menu.show{display:flex}' +
      '.bfx-menu button{position:relative;flex:none;min-height:42px;margin:0;padding:0 12px 0 30px;border:0;border-radius:9px;background:none;color:#c9c1de;font:500 14.5px/20px Inter,system-ui,sans-serif;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.bfx-menu button.hb{display:flex;align-items:center;gap:10px}.bfx-menu button.hb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}' +
      '.bfx-brk{flex:none;display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px 0 6px;border-radius:999px;background:rgba(6,4,13,.62);border:1px solid rgba(237,232,220,.14);font:700 12px/1 Inter,system-ui,sans-serif;font-style:normal;font-variant-numeric:tabular-nums;letter-spacing:0;color:#ede8dc}' +
      '.bfx-brk svg,.bfx-sel .bfx-brk svg{display:block;width:13px;height:13px;flex:none;color:#d1bcff;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linejoin:round;transform:none!important;transition:none}' +
      '.bfx-brk.c{color:#ffd9a8;border-color:rgba(255,183,131,.55);background:linear-gradient(135deg,rgba(255,183,131,.16),rgba(168,85,247,.14));letter-spacing:.02em}.bfx-brk.c svg,.bfx-sel .bfx-brk.c svg{color:#ffb783}' +
      '.bfx-sel .bfx-bk:empty{display:none}' +
      '.bfx-menu button:hover{background:rgba(155,130,255,.14);color:#fff}' +
      '.bfx-menu button.on{color:#fff;background:rgba(155,130,255,.1)}' +
      '.bfx-menu button.on::before{content:"";position:absolute;left:11px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:#f0b35a}' +
      '.bfx-menu .bfx-mh{padding:8px 12px 6px;font:700 11px/14px Inter,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8f88a8}' +
      '@media (min-width:701px){.bfx-menu .bfx-mh{display:none}}' +
      '@media (max-width:700px){.bfx-bd.show{background:rgba(4,2,10,.6)}.bfx-menu{left:0!important;right:0;top:auto!important;bottom:0;width:auto!important;max-height:70vh;max-height:70dvh;border-radius:20px 20px 0 0;border-width:1px 0 0;padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))}.bfx-menu button{min-height:48px;font-size:16px}}' +
      '#intro .steps>:not(.bad){display:none}' +
      '#intro .steps:not(:has(.bad)){display:none}' +
      '@media (max-width:820px),(orientation:portrait){' +
      '#intro{grid-template-columns:minmax(0,1fr);align-content:start;gap:18px}' +
      '.bfx-moon{width:min(52vw,30vh,300px)}' +
      '.bfx-stage{padding:clamp(8px,3vh,28px) 0 6px;justify-content:flex-start}' +
      '#intro .bx{margin:0}' +
      '#intro .bx{padding:18px}' +
      '}' +
      '@media (max-width:980px){#intro select,#intro textarea{font-size:16px}#intro select{min-height:44px}#intro .bx .btn{min-height:46px}}' +
      '@media (orientation:landscape) and (max-height:520px){' +
      '#intro{grid-template-columns:minmax(0,1fr) minmax(0,400px);align-items:start;gap:16px;padding-top:max(10px,env(safe-area-inset-top,0px));padding-bottom:max(10px,env(safe-area-inset-bottom,0px))}' +
      '.bfx-stage{position:sticky;top:0;align-self:start;min-height:calc(100vh - 20px);min-height:calc(100dvh - 20px);justify-content:center;gap:10px;padding:0}' +
      '.bfx-moon{width:min(52vh,34vw)}' +
      '#intro .bx{padding:14px;margin:0}' +
      '}' +
      'body.auto #intro{grid-template-columns:minmax(0,1fr);align-content:center;gap:10px}' +
      'body.auto #intro .bfx-stage{align-self:auto;padding:0}' +
      'body.auto #intro .bx{background:none;border:0;box-shadow:none;padding:0;margin:0;align-items:center;gap:8px}' +
      'body.auto #intro .bx h1{font-size:18px;letter-spacing:.04em;opacity:.8}' +
      '@media (max-width:420px){#intro .two .btn{font-size:14px;line-height:1.15}}' +
      '@media (prefers-reduced-motion:reduce){.bfx-halo{animation:none}#intro,.bfx-stage,#intro .bx{transition:none}}';
    var st = document.createElement('style');
    st.id = 'bfx-css';
    st.textContent = css;
    document.head.appendChild(st);

    var sky = document.createElement('div');
    sky.className = 'bfx-sky';
    sky.setAttribute('aria-hidden', 'true');
    var glc = document.createElement('canvas'), cv = document.createElement('canvas');
    sky.appendChild(glc); sky.appendChild(cv);
    intro.insertBefore(sky, intro.firstChild);

    var stage = document.createElement('div');
    stage.className = 'bfx-stage';
    stage.innerHTML =
      '<div class="bfx-moon" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
      '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="bfxHalo" cx="50%" cy="50%" r="50%"><stop offset="0.66" stop-color="#7c5cf5" stop-opacity="0"/><stop offset="0.72" stop-color="#8f6cff" stop-opacity=".42"/><stop offset="0.86" stop-color="#6a45e0" stop-opacity=".12"/><stop offset="1" stop-color="#6a45e0" stop-opacity="0"/></radialGradient></defs>' +
      '<circle class="bfx-halo" cx="100" cy="100" r="100" fill="url(#bfxHalo)"/>' +
      '<circle cx="100" cy="100" r="70" fill="#020104"/>' +
      '<circle cx="100" cy="100" r="70" fill="none" stroke="rgba(155,130,255,.20)" stroke-width="1.4"/>' +
      '<circle class="bfx-glow" cx="100" cy="100" r="70" fill="none" stroke="#9b82ff" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 100 100)"/>' +
      '<circle class="bfx-rim" cx="100" cy="100" r="70" fill="none" stroke="#d9ceff" stroke-width="2.2" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 100 100)"/>' +
      '</svg>' +
      '<svg class="bfx-arc" viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path stroke="#7a52f0" stroke-opacity=".22" stroke-width="11"/><path stroke="#9e61ff" stroke-opacity=".38" stroke-width="6"/><path stroke="#f3ecff" stroke-width="2.3"/></svg>' +
      '</div>' +
      '<div class="bfx-cap" aria-live="polite"><b>Loading</b><span></span></div>' +
      '<div class="bfx-hint" aria-hidden="true">Drag the moon · draw on the sky</div>' +
      '<div class="bfx-dj"><button type="button" data-dj="on" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>Music</button><span aria-live="polite"></span><label hidden title="Music volume"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg><input type="range" min="0" max="100" step="1" value="80" aria-label="Music volume"></label><button type="button" data-dj="last" hidden>Last loop</button><button type="button" data-dj="clear" hidden>Clear</button><button type="button" data-dj="save" hidden>Save</button><button type="button" data-dj="share" aria-pressed="false" hidden>Share</button></div>' +
      '<div class="bfx-dj bfx-jam" hidden></div>';
    intro.insertBefore(stage, bx);
    var ink = document.createElement('canvas');
    ink.className = 'bfx-ink';
    ink.setAttribute('aria-hidden', 'true');
    intro.insertBefore(ink, bx);

    var MOB = !!(window.matchMedia && matchMedia('(max-width:700px), (pointer:coarse)').matches);
    var MOOD = { deep: [.32, .12, .78], mid: [.62, .38, 1], skyT: [.03, .015, .07], skyB: [.085, .035, .17], edge: [.12, .04, .22] };
    var g = null, U = {}, GS = 1, GD = 1, mainProg = null, mainBuf = null, mainLoc = 0, IK = null;
    try { g = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); } catch (x) { g = null; }
    if (g) {
      var VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
      var FS = [
        'precision highp float;',
        'uniform vec2 res, ctr, off, par, tipP; uniform float rad, t, glow, dpr, flash, arcA, arcSpan, arcCut, prog, inkA, tipOn, beam, beamA, split, lens; uniform sampler2D inkT;',
        'uniform vec3 deep, mid, skyT, skyB, edge;',
        'float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
        'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);',
        '  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }',
        'float fb(vec2 p){ float s = 0., a = .5; for (int k = 0; k < 4; k++){ s += a * n(p); p = mat2(.8, -.6, .6, .8) * p * 2.03 + 7.1; a *= .5; } return s; }',
        'float stars(vec2 px, float cell, float dens){',
        '  vec2 id = floor(px / cell), f = fract(px / cell) - .5; float r = h(id);',
        '  if (r > dens) return 0.;',
        '  vec2 pos = (vec2(h(id + 1.7), h(id + 3.1)) - .5) * .6;',
        '  float d = length(f - pos) * cell, sz = .35 + .8 * h(id + 5.3);',
        '  float tw = .55 + .45 * sin(t * (.6 + 1.6 * h(id + 7.7)) + 6.28 * h(id + 9.1));',
        '  return exp(-d * d / (sz * sz * .9)) * (.35 + .65 * h(id + 2.2)) * tw;',
        '}',
        'void main(){',
        '  vec2 fc = gl_FragCoord.xy; float gy = fc.y - ctr.y, dxl = (fc.x - ctr.x) / res.x;',
        '  float sh = split * res.y * mix(.62, .9, lens) * mix(1., .52 + .78 * exp(-dxl * dxl * 5.5), lens), al = 1.;',
        '  if (split > 0.) { al = smoothstep(0., 1., (abs(gy) - sh) / (rad * mix(.02, .16, lens) + 1.)); if (al <= 0.) { gl_FragColor = vec4(0.); return; } }',
        '  fc.y -= sign(gy) * sh;',
        '  vec2 q = (fc - ctr) / rad;',
        '  float r = length(q); vec2 dir = q / max(r, 1e-4);',
        '  float body = smoothstep(1.003, .995, r);',
        '  vec2 sp = (q * rad) / dpr - par * 30.;',
        '  float yv = fc.y / res.y;',
        '  vec3 sky = mix(skyB, skyT, smoothstep(0., 1., yv));',
        '  sky += edge * pow(1. - yv, 3.) * .55;',
        '  float neb = fb(sp / 260. + vec2(t * .006, -t * .004)), neb2 = fb(sp / 140. + 4.3 - t * .005);',
        '  sky += deep * .14 * pow(neb, 2.8) + mid * .035 * pow(neb2, 4.);',
        '  float st = stars(sp, 58., .28) * .75 + stars(sp + 500., 112., .4) * .9;',
        '  sky += vec3(.86, .82, 1.) * st * (1. - body);',
        '  sky += deep * .12 * exp(-max(r - 1., 0.) * 1.6) * glow;',
        '  float fr = mod(atan(q.x, q.y), 6.28318) / 6.28318;',
        '  float lit = min(smoothstep(0., .012, fr), 1. - smoothstep(prog - .012, prog + .012, fr));',
        '  lit = mix(lit, 1., smoothstep(.95, 1., prog));',
        '  float pm = mix(.2, 1., lit), pin = mix(.4, 1., clamp(prog, 0., 1.));',
        '  float flick = .82 + .36 * fb(dir * 1.6 + vec2(t * .11, -t * .08));',
        '  float w = .022 * flick * glow;',
        '  float rim = w / (abs(r - 1.) + .008);',
        '  float arc = (.034 * glow) / (abs(length(q - off) - 1.) + .008);',
        '  float head = 0.;',
        '  if (arcCut > 0.) {',
        '    vec2 dq = q - off; float sg = sign(arcSpan), len = abs(arcSpan) * (1. - arcCut);',
        '    float rel = mod((atan(dq.y, dq.x) - arcA) * sg, 6.28318);',
        '    vec2 P0 = off + vec2(cos(arcA), sin(arcA)), E = off + vec2(cos(arcA + sg * len), sin(arcA + sg * len));',
        '    float dA = rel <= len ? abs(length(dq) - 1.) : min(length(q - P0), length(q - E));',
        '    arc = (.034 * glow) / (dA + .008) * (1. - smoothstep(.8, 1., arcCut));',
        '    head = arcCut < .995 ? .016 * glow / (length(q - E) + .01) : 0.;',
        '  }',
        '  float L = mix(rim * pm, rim * pin * (arc * 15. + arcCut * 1.1) + arc * .05 + head * 2.2, body);',
        '  float bend = (r - 1.) * .9;',
        '  vec2 z1 = q / max(r, 1e-4), z2 = vec2(z1.x * z1.x - z1.y * z1.y, 2. * z1.x * z1.y);',
        '  vec2 z4 = vec2(z2.x * z2.x - z2.y * z2.y, 2. * z2.x * z2.y);',
        '  vec2 z5 = vec2(z4.x * z1.x - z4.y * z1.y, z4.x * z1.y + z4.y * z1.x);',
        '  vec2 z8 = vec2(z4.x * z4.x - z4.y * z4.y, 2. * z4.x * z4.y);',
        '  vec2 z10 = vec2(z8.x * z2.x - z8.y * z2.y, z8.x * z2.y + z8.y * z2.x);',
        '  vec2 z11 = vec2(z10.x * z1.x - z10.y * z1.y, z10.x * z1.y + z10.y * z1.x);',
        '  float p5 = t * .07 + bend, p8 = -t * .05 + 1.3 - bend * .6, p11 = t * .04 + 2.2 + bend * 1.3, p2 = t * .02 + .7;',
        '  float fl = .5 + .22 * (z5.y * cos(p5) + z5.x * sin(p5)) + .16 * (z8.y * cos(p8) + z8.x * sin(p8)) + .06 * (z11.y * cos(p11) + z11.x * sin(p11));',
        '  fl *= .75 + .25 * (z2.y * cos(p2) + z2.x * sin(p2));',
        '  float rays = pow(smoothstep(.3, 1., fl), 1.8) * 1.15 * exp(-max(r - 1., 0.) * 2.1) * (1. - body) * 1.2 * glow;',
        '  float halo = exp(-max(r - 1., 0.) * 3.2) * .22 * glow * (1. - body);',
        '  L += (halo + rays) * mix(.45, 1., clamp(prog, 0., 1.)) + flash * 2.2 * exp(-abs(r - 1.) * 6.);',
        '  if (prog < .999 && prog > .004) { float pa = prog * 6.28318; L += .02 * glow / (length(q - vec2(sin(pa), cos(pa))) + .012); }',
        '  float ik = texture2D(inkT, fc / res).r; L += ik * ik * 4.5 * inkA;',
        '  L += tipOn * .02 / (length(fc - tipP) / rad + .007);',
        '  if (beam > 0.) { float bx = abs(fc.x - ctr.x) / res.x, bm = 1. - smoothstep(beam * .56, beam * .56 + .04, bx); L += beamA * bm * (.011 / (abs(fc.y - ctr.y) / rad + .0035)) * (1. - body * .65); }',
        '  vec3 light = deep * L * .9 + mid * L * L * .35 + vec3(1., .92, 1.) * pow(L, 3.) * .06;',
        '  light = 1. - exp(-light * 1.15);',
        '  vec3 face = vec3(.012, .008, .025) + vec3(.06, .04, .12) * body * (.03 + .05 * fb(q * 3. + 11.));',
        '  vec3 col = mix(sky, face, body) + light;',
        '  vec2 dp = fc + vec2(fract(t * 7.3) * 37., fract(t * 3.1) * 53.);',
        '  col += (fract(52.9829189 * fract(dot(dp, vec2(.06711056, .00583715)))) - .5) / 128.;',
        '  gl_FragColor = vec4(col * al, al);',
        '}'].join('\n');
      var prog = g.createProgram(), okGL = true;
      [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(function (a) {
        var sh = g.createShader(a[0]); g.shaderSource(sh, a[1]); g.compileShader(sh);
        if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) okGL = false;
        g.attachShader(prog, sh);
      });
      g.linkProgram(prog);
      if (!okGL || !g.getProgramParameter(prog, g.LINK_STATUS)) g = null;
      else {
        g.useProgram(prog); mainProg = prog; mainBuf = g.createBuffer();
        g.bindBuffer(g.ARRAY_BUFFER, mainBuf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        var loc = g.getAttribLocation(prog, 'p'); mainLoc = loc; g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
        ['res', 'ctr', 'off', 'par', 'tipP', 'rad', 't', 'glow', 'dpr', 'flash', 'arcA', 'arcSpan', 'arcCut', 'prog', 'inkA', 'tipOn', 'beam', 'beamA', 'split', 'lens', 'inkT', 'deep', 'mid', 'skyT', 'skyB', 'edge'].forEach(function (k) { U[k] = g.getUniformLocation(prog, k); });
        ['deep', 'mid', 'skyT', 'skyB', 'edge'].forEach(function (k) { g.uniform3fv(U[k], MOOD[k]); });
      }
    }
    if (g) {
      try {
        g.disable(g.DITHER);
        var mm = g.getExtension('EXT_blend_minmax');
        var ip = g.createProgram(), okI = !!mm;
        [[g.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'],
         [g.FRAGMENT_SHADER, 'precision highp float; uniform vec2 A, B; uniform float rad; void main(){ vec2 pa = gl_FragCoord.xy - A, ba = B - A; float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.); float d = length(pa - ba * hh) / rad; float f = (.034 / (d + .008) - .034 / .368) * (1. - smoothstep(.26, .35, d)); if (d >= .35 || f <= .0002) discard; gl_FragColor = vec4(sqrt(f / 4.5)); }']].forEach(function (a) {
          var sh = g.createShader(a[0]); g.shaderSource(sh, a[1]); g.compileShader(sh);
          if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) okI = false;
          g.attachShader(ip, sh);
        });
        g.linkProgram(ip);
        if (okI && g.getProgramParameter(ip, g.LINK_STATUS)) {
          IK = { mm: mm, prog: ip, buf: g.createBuffer(), loc: g.getAttribLocation(ip, 'p'), A: g.getUniformLocation(ip, 'A'), B: g.getUniformLocation(ip, 'B'), rad: g.getUniformLocation(ip, 'rad'), fb: g.createFramebuffer(), tex: g.createTexture(), w: 0, h: 0, q: new Float32Array(12) };
        }
      } catch (x) { IK = null; }
      if (!IK) { var bt = g.createTexture(); g.bindTexture(g.TEXTURE_2D, bt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); }
      stage.classList.add('gl');
    } else glc.remove();

    var moon = stage.querySelector('.bfx-moon'), rim = stage.querySelector('.bfx-rim'), glow = stage.querySelector('.bfx-glow');
    var arcPaths = stage.querySelectorAll('.bfx-arc path'), capB = stage.querySelector('.bfx-cap b'), capS = stage.querySelector('.bfx-cap span'), hint = stage.querySelector('.bfx-hint');
    var barI = document.getElementById('barI'), steps = document.getElementById('steps');

    var strokes = [], inkAlpha = 1, target = 0, shown = 0, running = false, flash = 0, glowV = RM ? 1 : 0, fling = 0;
    function paintRing(v) {
      var d = Math.max(0, Math.min(100, v));
      var dash = (d >= 99.9 ? '100 0' : d.toFixed(2) + ' 100');
      rim.setAttribute('stroke-dasharray', dash);
      glow.setAttribute('stroke-dasharray', dash);
      var n = Math.round(d);
      moon.setAttribute('aria-valuenow', String(n));
      capB.textContent = n >= 100 ? 'Ready' : 'Loading ' + n + '%';
      if (n >= 100 && !stage.classList.contains('done')) flash = .7;
      stage.classList.toggle('done', n >= 100);
    }
    function readBar() {
      if (!barI) return;
      var w = parseFloat(barI.style.width);
      if (isFinite(w)) target = Math.max(target, Math.min(100, w));
      if (RM || !running) { shown = target; paintRing(shown); }
    }
    function readSteps() {
      if (!steps) return;
      var last = steps.lastElementChild;
      var bad = !!(last && last.classList.contains('bad'));
      capS.textContent = bad ? last.textContent : '';
      stage.classList.toggle('bad', bad && target < 100);
    }
    if (barI) new MutationObserver(readBar).observe(barI, { attributes: true, attributeFilter: ['style'] });
    if (steps) new MutationObserver(readSteps).observe(steps, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });

    var ctx = cv.getContext('2d'), ictx = ink.getContext('2d'), W = 0, H = 0, DPR = 1, stars = [], meteors = [];
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      if (!w || !h) return;
      if (!running && !AMB && !intro.classList.contains('show')) { W = 0; return; }
      DPR = Math.min(window.devicePixelRatio || 1, 1.5);
      W = w; H = h;
      DPR = Math.min(window.devicePixelRatio || 1, MOB ? 1.35 : 1.5);
      cv.width = ink.width = Math.round(w * DPR); cv.height = ink.height = Math.round(h * DPR);
      sizeGL();
      if (IK) ink.width = ink.height = 1;
      var n = Math.max(50, Math.min(170, Math.round(w * h / 8500)));
      stars = [];
      for (var i = 0; i < n; i++) {
        var z = Math.random();
        stars.push({ x: Math.random(), y: Math.random(), z: .25 + z * .75, s: z > .93 ? 2 : 1, a: rnd(.25, .95), p: rnd(0, 6.28), w: rnd(.4, 1.6), c: Math.random() < .08 ? '255,214,160' : Math.random() < .35 ? '200,186,255' : '236,232,250' });
      }
      measure(); inkDirty = true;
      if (!running) { drawArc(); if (g) drawGL(0); drawSky(0, 0); drawInk(); }
    }
    function sizeGL() {
      if (!g) return;
      GD = DPR * GS; glc.width = Math.max(1, Math.round(W * GD)); glc.height = Math.max(1, Math.round(H * GD));
      g.viewport(0, 0, glc.width, glc.height);
      if (glc.width > 4) inkResize();
    }
    function inkClear() {
      if (!IK || !IK.w) return;
      g.bindFramebuffer(g.FRAMEBUFFER, IK.fb); g.viewport(0, 0, IK.w, IK.h);
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    function inkSeg(x0, y0, x1, y1, rr) {
      if (!IK || !IK.w) return;
      var ax = x0 * GD, ay = (H - y0) * GD, bx2 = x1 * GD, by2 = (H - y1) * GD, rad = (rr || mR) * GD, m = rad * .37 + 2;
      var l = (Math.min(ax, bx2) - m) / IK.w * 2 - 1, rr = (Math.max(ax, bx2) + m) / IK.w * 2 - 1, b = (Math.min(ay, by2) - m) / IK.h * 2 - 1, tt = (Math.max(ay, by2) + m) / IK.h * 2 - 1, q = IK.q;
      q[0] = l; q[1] = b; q[2] = rr; q[3] = b; q[4] = l; q[5] = tt; q[6] = l; q[7] = tt; q[8] = rr; q[9] = b; q[10] = rr; q[11] = tt;
      g.bindFramebuffer(g.FRAMEBUFFER, IK.fb); g.viewport(0, 0, IK.w, IK.h);
      g.useProgram(IK.prog); g.bindBuffer(g.ARRAY_BUFFER, IK.buf); g.bufferData(g.ARRAY_BUFFER, q, g.DYNAMIC_DRAW);
      g.enableVertexAttribArray(IK.loc); g.vertexAttribPointer(IK.loc, 2, g.FLOAT, false, 0, 0);
      g.uniform2f(IK.A, ax, ay); g.uniform2f(IK.B, bx2, by2); g.uniform1f(IK.rad, rad);
      g.enable(g.BLEND); g.blendEquation(IK.mm.MAX_EXT); g.blendFunc(g.ONE, g.ONE);
      g.drawArrays(g.TRIANGLES, 0, 6);
      g.disable(g.BLEND); g.blendEquation(g.FUNC_ADD);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    function inkResize() {
      if (!IK) return;
      IK.w = glc.width; IK.h = glc.height;
      g.bindTexture(g.TEXTURE_2D, IK.tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, IK.w, IK.h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.bindFramebuffer(g.FRAMEBUFFER, IK.fb);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, IK.tex, 0);
      if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { g.bindFramebuffer(g.FRAMEBUFFER, null); IK = null; return; }
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      inkClear();
      for (var i = 0; i < strokes.length; i++) {
        var p = strokes[i].p;
        if (p.length === 2) inkSeg(p[0], p[1], p[0], p[1]);
        for (var k = 2; k < p.length; k += 2) inkSeg(p[k - 2], p[k - 1], p[k], p[k + 1]);
      }
      if (TR.on) trInk();
    }
    var GCAP = 1;
    function setGS(v) { v = Math.max(.5, Math.min(GCAP, v)); if (Math.abs(v - GS) < .02) return; GS = v; sizeGL(); }
    var ND = MOB ? 200 : 340, dust = [];
    function newDust(any) { return { a: Math.random() * 6.283, rr: 1.22 + Math.pow(Math.random(), 1.8) * 1.1, sp: .05 + Math.random() * .12, y: (Math.random() - .5) * .08, s: Math.pow(Math.random(), 1.6) * 1.5 + .35, tw: Math.random() * 6.28, tf: .8 + Math.random() * 2.2, life: any ? Math.random() : 0, hue: Math.random() }; }
    if (g) for (var di = 0; di < ND; di++) dust.push(newDust(true));
    var TILT = -.28, SQ = .2, CT = Math.cos(TILT), STI = Math.sin(TILT), HUES = ['196,160,255', '255,214,255', '150,180,255'];
    function drawDust(c, t, dt) {
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < dust.length; i++) {
        var d = dust[i];
        d.a += d.sp * dt * (1 + fling * 4) / d.rr;
        d.life += dt * .05; if (d.life > 1) { dust[i] = d = newDust(false); }
        var z = Math.sin(d.a), ex2 = Math.cos(d.a) * d.rr * mR, ey2 = (z * SQ + d.y) * d.rr * mR;
        var x = mcx + ex2 * CT - ey2 * STI, y = mcy + ex2 * STI + ey2 * CT;
        var front = z > 0, rIn = Math.hypot(x - mcx, y - mcy);
        if (!front && rIn < mR * .985) continue;
        var over = front && rIn < mR * 1.02;
        var near = Math.exp(-Math.abs(d.rr - 1.22) * 2.6), fade = Math.sin(Math.min(1, d.life) * Math.PI);
        var a = (.16 + .62 * near) * fade * (front ? (over ? .22 : 1) : .7) * (.6 + .4 * glowV) * (1 + fling * .5);
        var s = d.s * (front ? 1.1 : .85) * (1 + near * .5), hue = HUES[d.hue < .7 ? 0 : d.hue < .9 ? 1 : 2];
        if (!over && s > 1.3 && a > .45) { c.fillStyle = 'rgba(' + hue + ',' + (a * .1).toFixed(3) + ')'; c.beginPath(); c.arc(x, y, s * 2.4, 0, 6.283); c.fill(); }
        a *= .55 + .45 * Math.sin(t * d.tf + d.tw);
        c.fillStyle = 'rgba(' + hue + ',' + Math.min(1, a * .85).toFixed(3) + ')';
        if (s > 1.1) { c.beginPath(); c.arc(x, y, s * .55, 0, 6.283); c.fill(); }
        else c.fillRect(x - s / 2, y - s / 2, s, s);
      }
      c.globalCompositeOperation = 'source-over';
    }
    function addMeteor(x, y) {
      if (meteors.length > 3) return;
      var ang = rnd(.35, .75), sp = rnd(520, 820), dir = Math.random() < .5 ? 1 : -1;
      meteors.push({ x: x, y: y, vx: Math.cos(ang) * sp * dir, vy: Math.sin(ang) * sp, t: 0, life: rnd(.55, .9) });
    }

    var SYN = 29.530588853, REF = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
    var phase = (((Date.now() / 864e5 - REF) % SYN) + SYN) % SYN / SYN, lit = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
    var restAng = phase < .5 ? .35 : Math.PI - .35, restMag = .35 + lit * .75;
    var off = { x: Math.cos(restAng) * restMag, y: Math.sin(restAng) * restMag }, vel = { x: 0, y: 0 }, tgt = { x: off.x, y: off.y };
    var mcx = 0, mcy = 0, mR = 1, measureIn = 0;
    function measure() {
      var r = moon.getBoundingClientRect();
      mcx = r.left + r.width / 2; mcy = r.top + r.height / 2; mR = Math.max(1, r.width * .35);
      if (MO) {
        if (!MOS) MOS = { x: mcx, y: mcy, r: mR };
        MOS.x += (MO.x - MOS.x) * .085; MOS.y += (MO.y - MOS.y) * .085; MOS.r += (MO.r - MOS.r) * .085;
        mcx = MOS.x; mcy = MOS.y; mR = Math.max(1, MOS.r);
      } else MOS = null;
    }
    var MO = null, MOS = null;

    var cut = 0, arcKey = '', ldx = Math.cos(restAng), ldy = Math.sin(restAng), arcStart = { x: 0, y: 0 }, glArc = { a: 0, span: 0, x: 0, y: 0 };
    function drawArc() {
      var d = Math.hypot(off.x, off.y), ox = off.x, oy = off.y;
      if (d > 1e-3) { ldx = ox / d; ldy = oy / d; }
      if (d < .14) { ox = ldx * .14; oy = ldy * .14; d = .14; }
      if (d > 1.9) { ox *= 1.9 / d; oy *= 1.9 / d; d = 1.9; }
      var phi = Math.acos(d / 2), aM = Math.atan2(-oy, -ox), a0 = aM - phi, len = 2 * phi * (1 - cut);
      arcStart.x = ox + Math.cos(a0 + len); arcStart.y = oy + Math.sin(a0 + len);
      if (TR && TR.on && TR.flip) { glArc.a = -(a0 + 2 * phi); glArc.span = 2 * phi; } else { glArc.a = -a0; glArc.span = -2 * phi; }
      if (cut > .0005) { glArc.x = ox; glArc.y = -oy; } else { glArc.x = off.x; glArc.y = -off.y; }
      if (g) return;
      var key = ox.toFixed(3) + ',' + oy.toFixed(3) + ',' + cut.toFixed(3);
      if (key === arcKey) return;
      arcKey = key;
      var dstr = '';
      if (cut < .995) {
        var n = Math.max(2, Math.ceil(len / .09));
        for (var i = 0; i <= n; i++) {
          var a = a0 + len * i / n;
          dstr += (i ? 'L' : 'M') + (100 + (ox + Math.cos(a)) * 70).toFixed(2) + ' ' + (100 + (oy + Math.sin(a)) * 70).toFixed(2);
        }
      }
      for (var k = 0; k < arcPaths.length; k++) arcPaths[k].setAttribute('d', dstr);
    }

    var cur = null, inkDirty = false, pen = 0, penOut = false, tip = { x: 0, y: 0 }, tipA = 0, ptr = { x: 0, y: 0 }, lastInk = 0, mode = '', lastP = null, hinted = false;
    function inkPoints() { var n = 0; for (var i = 0; i < strokes.length; i++) n += strokes[i].p.length; return n; }
    function strokePath(c, p) {
      c.beginPath(); c.moveTo(p[0], p[1]);
      if (p.length < 6) { c.lineTo(p[p.length - 2] + .01, p[p.length - 1] + .01); c.stroke(); return; }
      for (var i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke();
    }
    var PASS = [[7.5, .045], [4.4, .08], [2.4, .16], [1, .92]];
    function drawInk(now) {
      var c = ictx;
      if (!IK && ink.width < 2 && W) { ink.width = Math.round(W * DPR); ink.height = Math.round(H * DPR); }
      c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.clearRect(0, 0, W, H);
      if (IK || (!strokes.length && tipA < .01)) return;
      c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
      var lw = Math.max(2.6, mR * .04), g = c.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgb(255,122,199)'); g.addColorStop(1, 'rgb(143,92,255)');
      for (var i = strokes.length - 1; i >= 0; i--) {
        var s = strokes[i], al = 1;
        if (s.end && !s.keep) { var age = (now - s.end) / 1000; al = age < 2.5 ? 1 : 1 - (age - 2.5) / 1.5; if (al <= 0) { strokes.splice(i, 1); continue; } }
        c.strokeStyle = g;
        for (var k = 0; k < PASS.length; k++) { c.lineWidth = lw * PASS[k][0]; c.globalAlpha = PASS[k][1] * al; strokePath(c, s.p); }
        c.strokeStyle = 'rgb(255,246,255)'; c.lineWidth = lw * .35; c.globalAlpha = .45 * al; strokePath(c, s.p);
      }
      if (tipA > .01) {
        var rr = lw * 3.2, tg = c.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, rr);
        tg.addColorStop(0, 'rgba(255,255,255,1)'); tg.addColorStop(.18, 'rgba(255,240,255,.85)'); tg.addColorStop(.45, 'rgba(220,190,255,.18)'); tg.addColorStop(1, 'rgba(200,160,255,0)');
        c.globalAlpha = tipA; c.fillStyle = tg; c.beginPath(); c.arc(tip.x, tip.y, rr, 0, 6.283); c.fill();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    function clearInk() { if (IK) inkClear(); inkAlpha = 1; strokes = []; cur = null; penOut = false; pen = 0; cut = 0; tipA = 0; mode = ''; stage.classList.remove('drag'); inkDirty = true; }

    var ftAvg = 1 / 60, gsNext = 0, px = 0, py = 0, ex = 0, ey = 0, raf = 0, prev = 0, flip = false, nextAuto = 3, T0 = performance.now();
    function drawGL(t) {
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, glc.width, glc.height);
      g.useProgram(mainProg); g.bindBuffer(g.ARRAY_BUFFER, mainBuf); g.enableVertexAttribArray(mainLoc); g.vertexAttribPointer(mainLoc, 2, g.FLOAT, false, 0, 0);
      g.activeTexture(g.TEXTURE0); if (IK) g.bindTexture(g.TEXTURE_2D, IK.tex); g.uniform1i(U.inkT, 0);
      g.uniform1f(U.inkA, IK ? inkAlpha * (.25 + .75 * glowV) : 0);
      g.uniform1f(U.tipOn, IK ? tipA : 0); g.uniform2f(U.tipP, tip.x * GD, (H - tip.y) * GD);
      g.uniform2f(U.res, glc.width, glc.height);
      g.uniform2f(U.ctr, mcx * GD, (H - mcy) * GD);
      g.uniform1f(U.rad, mR * GD); g.uniform1f(U.dpr, GD);
      g.uniform2f(U.off, glArc.x, glArc.y); g.uniform2f(U.par, ex * .5, -ey * .5);
      g.uniform1f(U.t, t);
      g.uniform1f(U.glow, (.25 + .75 * glowV) * (1 + fling * .25) * (1 - .3 * cut) * (AMB ? 1.75 : 1));
      g.uniform1f(U.flash, flash);
      g.uniform1f(U.arcA, glArc.a); g.uniform1f(U.arcSpan, glArc.span); g.uniform1f(U.arcCut, cut > .0005 ? cut : 0);
      g.uniform1f(U.prog, shown / 100);
      g.uniform1f(U.beam, EX.beam); g.uniform1f(U.beamA, EX.beamA); g.uniform1f(U.split, EX.split); g.uniform1f(U.lens, EX.lens);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    function drawSky(t, dt) {
      if (!W) return;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (g) drawDust(ctx, t, dt || 0);
      for (var i = 0; !g && i < stars.length; i++) {
        var s = stars[i];
        var x = s.x * W + ex * s.z * 18, y = s.y * H + ey * s.z * 18;
        var a = s.a * (RM ? 1 : .62 + .38 * Math.sin(t * s.w + s.p));
        ctx.fillStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')';
        ctx.fillRect(x, y, s.s, s.s);
      }
      for (var k = meteors.length - 1; k >= 0; k--) {
        var m = meteors[k], f = m.t / m.life;
        if (f >= 1) { meteors.splice(k, 1); continue; }
        var hx = m.x + m.vx * m.t, hy = m.y + m.vy * m.t, len = 90 * (1 - f * .4);
        var n = Math.hypot(m.vx, m.vy), tx = hx - m.vx / n * len, ty = hy - m.vy / n * len;
        var g = ctx.createLinearGradient(hx, hy, tx, ty), al = Math.sin(Math.PI * Math.min(1, f * 1.15));
        g.addColorStop(0, 'rgba(240,234,255,' + (.9 * al).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(155,130,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }
    var EX = { on: false, open: false, t0: 0, beam: 0, beamA: 0, split: 0, snd: false, lens: 1 }, EXK = 1.32;
    function exStep(now) {
      var e = (now - EX.t0) / 1000 / EXK, ez = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      EX.beam = ez((e - .1) / .42); EX.beamA = 1 - ez((e - 1.02) / .34);
      var sp = ez((e - .6) / .74); EX.split = sp * sp;
      if (e > .58 && !EX.open) { EX.open = true; intro.classList.add('bfx-open'); }
      if (e > 1.36) {
        EX.on = false;
        intro.classList.remove('show');
        setTimeout(function () { EX.open = false; EX.beam = EX.beamA = EX.split = 0; intro.classList.remove('bfx-leave', 'bfx-open'); }, 700);
        setTimeout(function () { document.documentElement.classList.remove('entering'); }, 2200);
      }
    }
    var TR = { on: false, segs: [], si: 0, st: 0, wait: 0, rad: 0, fade: 0, fa: 1, cut: 0, home: false, back: .5, cb: null, hcb: null, scb: null, gone: false, flip: false };
    var ARCOFF = false, ARCV = null;
    function arcG(fl) {
      var d = Math.hypot(off.x, off.y), ox = off.x, oy = off.y;
      if (d < .14) { ox = ldx * .14; oy = ldy * .14; d = .14; }
      if (d > 1.9) { ox *= 1.9 / d; oy *= 1.9 / d; d = 1.9; }
      var phi = Math.acos(d / 2), a0 = Math.atan2(-oy, -ox) - phi, a = fl ? a0 + 2 * phi : a0, sg = fl ? -1 : 1;
      return { x: mcx + (ox + Math.cos(a)) * mR, y: mcy + (oy + Math.sin(a)) * mR, tx: sg * Math.sin(a), ty: -sg * Math.cos(a), len: 2 * phi * mR };
    }
    function trPick(x, y, inward) {
      var best = false, bv = -9;
      for (var k = 0; k < 2; k++) { var G = arcG(!!k), dx = x - G.x, dy = y - G.y, l = Math.hypot(dx, dy) || 1, v = (dx * G.tx + dy * G.ty) / l; if (v > bv) { bv = v; best = !!k; } }
      return best;
    }
    function trCum(sg) {
      var p = sg.pts, n = p.length / 2, c = sg.cum || (sg.cum = []), L = 0; c.length = n; c[0] = 0;
      for (var i = 1; i < n; i++) { L += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); c[i] = L; }
      sg.len = L;
    }
    function trBez(sg, x0, y0, ux, uy, x1, y1, vx, vy) {
      var d = Math.hypot(x1 - x0, y1 - y0), k = Math.max(d * .42, 1), N = 36, p = sg.pts || (sg.pts = []);
      var c1x = x0 + ux * k, c1y = y0 + uy * k, c2x = x1 - vx * k, c2y = y1 - vy * k; p.length = (N + 1) * 2;
      for (var i = 0; i <= N; i++) { var t = i / N, m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, e = t * t * t; p[i * 2] = a * x0 + b * c1x + c * c2x + e * x1; p[i * 2 + 1] = a * y0 + b * c1y + c * c2y + e * y1; }
      trCum(sg);
    }
    function trDir(p, end) {
      var n = p.length / 2, i = end ? n - 1 : 0, j, dx = 0, dy = 0, l = 0;
      for (j = 1; j < n && l < .5; j++) { var q = end ? i - j : i + j; dx = end ? p[i * 2] - p[q * 2] : p[q * 2] - p[i * 2]; dy = end ? p[i * 2 + 1] - p[q * 2 + 1] : p[q * 2 + 1] - p[i * 2 + 1]; l = Math.hypot(dx, dy); }
      return l > 1e-6 ? [dx / l, dy / l] : [1, 0];
    }
    function trAt(sg, d) {
      var c = sg.cum, p = sg.pts, n = c.length, lo = 0, hi = n - 1;
      if (d <= 0) return [p[0], p[1], 0];
      if (d >= sg.len) return [p[n * 2 - 2], p[n * 2 - 1], n - 1];
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
      var f = (d - c[lo]) / Math.max(1e-6, c[hi] - c[lo]);
      return [p[lo * 2] + (p[hi * 2] - p[lo * 2]) * f, p[lo * 2 + 1] + (p[hi * 2 + 1] - p[lo * 2 + 1]) * f, lo];
    }
    function trSpan(sg, d0, d1) {
      if (d1 - d0 < .01) return;
      var p = sg.pts, A = trAt(sg, d0), B = trAt(sg, d1), x = A[0], y = A[1], sx = x, sy = y, dx = 0, dy = 0, has = false;
      function put(nx, ny) {
        var ex = nx - x, ey = ny - y, l = Math.hypot(ex, ey);
        if (l < .01) return;
        ex /= l; ey /= l;
        if (has && Math.abs(ex * dy - ey * dx) > .002) { inkSeg(sx, sy, x, y, TR.rad); sx = x; sy = y; }
        dx = ex; dy = ey; has = true; x = nx; y = ny;
      }
      for (var i = A[2] + 1; i <= B[2]; i++) put(p[i * 2], p[i * 2 + 1]);
      put(B[0], B[1]);
      if (has) inkSeg(sx, sy, x, y, TR.rad);
    }
    function trEase(sg, t) { return sg.ease === 1 ? t * t : sg.ease === 2 ? 1 - (1 - t) * (1 - t) : t; }
    function trInk() {
      if (!IK || !IK.w) return;
      inkClear();
      var S = TR.segs, i, sg, G = arcG(TR.flip), hd = 0, off0 = 0;
      for (i = 0; i < S.length; i++) {
        sg = S[i];
        if (i < TR.si) { if (sg.draw) trSpan(sg, 0, sg.len); off0 += sg.len; }
        else if (i === TR.si) { hd = sg.len * trEase(sg, TR.st); if (sg.draw) trSpan(sg, 0, hd); }
      }
      if (TR.home || TR.si >= S.length) return;
      var tail = off0 + hd - G.len, acc = 0;
      for (i = 0; i <= TR.si; i++) {
        sg = S[i];
        var e1 = i === TR.si ? hd : sg.len;
        if (!sg.draw && !sg.circ && acc + e1 > tail) trSpan(sg, Math.max(0, tail - acc), e1);
        acc += sg.len;
      }
    }
    function trStep(dt) {
      if (TR.fade > 0) {
        TR.fa -= dt / TR.fade; inkAlpha = Math.max(0, TR.fa);
        if (TR.fa <= 0) { TR.on = false; TR.fade = 0; TR.segs = []; strokes = []; inkClear(); inkAlpha = 1; tipA = 0; ARCOFF = TR.gone; cut = TR.gone ? 1 : TR.home ? 0 : cut; inkDirty = true; return; }
      } else inkAlpha = 1;
      var G = arcG(TR.flip), S = TR.segs;
      if (TR.wait > 0) { TR.wait -= dt; TR.cut = 0; tip.x = G.x; tip.y = G.y; tipA += (1.2 - tipA) * Math.min(1, dt * 6); inkDirty = true; if (TR.wait <= 0 && TR.scb) { try { TR.scb(); } catch (x) {} } return; }
      if (TR.home) { tipA += (0 - tipA) * Math.min(1, dt * 10); if (TR.fade > 0) inkDirty = true; return; }
      var sg = S[TR.si], f, d;
      if (TR.si === 0) { f = S[1]; d = trDir(f.pts, false); trBez(sg, G.x, G.y, G.tx, G.ty, f.pts[0], f.pts[1], d[0], d[1]); }
      if (sg.ret) { f = S[TR.si - 1]; d = trDir(f.pts, true); var n = f.pts.length; if (!sg.pk) { sg.pk = 1; TR.flip = trPick(f.pts[n - 2], f.pts[n - 1]); G = arcG(TR.flip); } trBez(sg, f.pts[n - 2], f.pts[n - 1], d[0], d[1], G.x, G.y, -G.tx, -G.ty); }
      if (sg.circ) sg.len = G.len;
      TR.st += dt / sg.dur;
      while (TR.st >= 1 && TR.si < S.length) {
        var done = S[TR.si];
        TR.si++; TR.st = TR.si < S.length ? (TR.st - 1) * done.dur / S[TR.si].dur : 1;
        if (done.draw && TR.cb) { try { TR.cb(done.pi); } catch (x) {} }
        if (TR.si >= S.length) break;
        sg = S[TR.si];
        if (sg.ret) { f = S[TR.si - 1]; d = trDir(f.pts, true); var n2 = f.pts.length; if (!sg.pk) { sg.pk = 1; TR.flip = trPick(f.pts[n2 - 2], f.pts[n2 - 1]); G = arcG(TR.flip); } trBez(sg, f.pts[n2 - 2], f.pts[n2 - 1], d[0], d[1], G.x, G.y, -G.tx, -G.ty); }
        if (sg.circ) sg.len = G.len;
      }
      if (TR.si >= S.length) {
        TR.home = true; TR.cut = TR.gone ? 1 : 0; TR.si = S.length; TR.st = 1; trInk(); inkDirty = true; tip.x = G.x; tip.y = G.y;
        if (TR.hcb) { try { TR.hcb(); } catch (x) {} }
        return;
      }
      var hd = sg.len * trEase(sg, TR.st), pre = 0;
      for (var i = 0; i < TR.si; i++) pre += S[i].len;
      if (sg.circ) { TR.cut = Math.max(0, 1 - hd / Math.max(1, G.len)); tip.x = G.x; tip.y = G.y; tipA += (0 - tipA) * Math.min(1, dt * 14); }
      else { var P = trAt(sg, hd); tip.x = P[0]; tip.y = P[1]; tipA += (1.5 - tipA) * Math.min(1, dt * 12); TR.cut = S[TR.si].ret || TR.si > 0 && pre + hd >= G.len ? 1 : Math.min(1, (pre + hd) / Math.max(1, G.len)); }
      trInk(); inkDirty = true;
    }
    function trace(paths, o) {
      o = o || {};
      if (!IK || !IK.w || !running || RM || !paths || !paths.length) return false;
      strokes = []; cur = null; inkClear();
      var per = o.per || .2, hop = o.hop || .07, str8 = !!o.straight, S = [{ pts: [0, 0, 0, 0], dur: o.first || .4, ease: 1, len: 0 }], i, a, b, da, db, sg;
      for (i = 0; i < paths.length; i++) {
        if (i) { a = paths[i - 1]; b = paths[i]; da = trDir(a, true); db = trDir(b, false); sg = { dur: hop }; if (o.via && o.via[i - 1]) { sg.pts = o.via[i - 1]; trCum(sg); } else if (str8) { sg.pts = []; for (var q = 0; q <= 12; q++) sg.pts.push(a[a.length - 2] + (b[0] - a[a.length - 2]) * q / 12, a[a.length - 1] + (b[1] - a[a.length - 1]) * q / 12); trCum(sg); } else trBez(sg, a[a.length - 2], a[a.length - 1], da[0], da[1], b[0], b[1], db[0], db[1]); S.push(sg); }
        sg = { pts: paths[i], draw: true, dur: per, pi: i }; trCum(sg); S.push(sg);
      }
      if (o.back !== false && !o.gone) { S.push({ pts: [0, 0, 0, 0], ret: true, dur: o.back || .5, len: 0 }); S.push({ pts: [0, 0, 0, 0], cum: [0, 0], circ: true, dur: o.land || .22, ease: 2, len: 0 }); }
      TR.on = true; TR.segs = S; TR.si = 0; TR.st = 0; TR.fade = 0; TR.fa = 1; TR.cut = 0; TR.home = false;
      TR.cb = o.done || null; TR.hcb = o.home || null; TR.scb = o.start || null; TR.wait = o.wait == null ? .35 : o.wait; TR.rad = o.rad || 0; TR.gone = !!o.gone; ARCOFF = false; TR.flip = trPick(paths[0][0], paths[0][1]);
      return true;
    }
    function traceFade(sec) { if (TR.on && !TR.fade) { TR.fade = sec || .8; TR.fa = 1; } }
    function sweepSound(mode, so) {
      var vol = 78, born = performance.now(), A = !mode, D = mode === 'deal', O = mode === 'open';
      try { if (localStorage.getItem('noctem-click-sounds') === '0') return; var sv = parseFloat(localStorage.getItem('noctem-ui-volume')); if (!isNaN(sv)) vol = sv; } catch (x) {}
      if (vol <= 0) return;
      var a = actx(); if (!a) return;
      EX.snd = true; setTimeout(function () { EX.snd = false; actxDrop(); }, 6500);
      function go() {
        if (a.state !== 'running' || performance.now() - born > 260) return;
        var K = EXK, T = a.currentTime + .02, out = a.createGain(); out.gain.value = .5 * (.2 + vol / 100 * 1.35) / 1.25;
        var comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .3;
        out.connect(comp); comp.connect(a.destination);
        var rv = a.createConvolver(), len = Math.floor(a.sampleRate * 2.2), ir = a.createBuffer(2, len, a.sampleRate);
        for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) { var x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3) * (1 - Math.exp(-i / (a.sampleRate * .01))); } }
        rv.buffer = ir; var wet = a.createGain(); wet.gain.value = .5; rv.connect(wet); wet.connect(out);
        var nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), nd = nb.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
        function pan(node, p, dry, w) { var n = node; if (a.createStereoPanner) { var pn = a.createStereoPanner(); pn.pan.value = p; node.connect(pn); n = pn; } var gd = a.createGain(); gd.gain.value = dry; n.connect(gd); gd.connect(out); var gw = a.createGain(); gw.gain.value = w; n.connect(gw); gw.connect(rv); }
        function tone(t, f0, f1, dur, amp, type, p, w) {
          var o = a.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
          var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + Math.min(.03, dur * .2)); gg.gain.exponentialRampToValueAtTime(.0001, t + dur);
          o.connect(gg); pan(gg, p || 0, 1, w == null ? .25 : w); o.start(t); o.stop(t + dur + .05);
        }
        function swell(t, f0, f1, dur, amp) {
          var o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
          var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + dur * .92); gg.gain.exponentialRampToValueAtTime(.0001, t + dur + .08);
          o.connect(gg); pan(gg, 0, 1, .3); o.start(t); o.stop(t + dur + .15);
        }
        function noise(t, dur, f0, f1, q, amp, type, p, atk, w) {
          var src = a.createBufferSource(); src.buffer = nb; src.loop = true;
          var bf = a.createBiquadFilter(); bf.type = type || 'bandpass'; bf.Q.value = q; bf.frequency.setValueAtTime(f0, t); bf.frequency.exponentialRampToValueAtTime(f1, t + dur);
          var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + (atk || .01)); gg.gain.exponentialRampToValueAtTime(.0001, t + dur);
          src.connect(bf); bf.connect(gg); pan(gg, p || 0, 1, w == null ? .3 : w); src.start(t, Math.random()); src.stop(t + dur + .05);
        }
        function bell(t, fr, amp, dec, p) {
          [[1, 1], [2.76, .3], [5.4, .09]].forEach(function (q) {
            var o = a.createOscillator(); o.type = 'sine'; o.frequency.value = fr * q[0];
            var gg = a.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(amp * q[1], t + .006); gg.gain.exponentialRampToValueAtTime(.0001, t + dec / q[0]);
            o.connect(gg); pan(gg, p, .45, .95); o.start(t); o.stop(t + dec / q[0] + .05);
          });
        }
        function pad(t, fr, dur, amp, atk) {
          [-5, 5].forEach(function (dt, ix) {
            var o = a.createOscillator(); o.type = 'sine'; o.frequency.value = fr; o.detune.value = dt;
            var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + atk); gg.gain.setValueAtTime(amp, t + dur * .55); gg.gain.exponentialRampToValueAtTime(.0001, t + dur);
            o.connect(gg); pan(gg, ix ? .4 : -.4, .5, .9); o.start(t); o.stop(t + dur + .05);
          });
        }
        var tB = T + .1 * K, tS = T + .62 * K, tD = D ? T + (so && so.at || .95) : T + 1.22 + .05, gapD = D && so && so.gap || .08;
        if (A || D) {
        noise(T, .1 * K + .22, 2400, 9500, .7, .09, 'bandpass', 0, .1 * K + .12, .7);
        swell(T, 440, 880, .1 * K + .05, .05);
        }
        if (A || O) {
        [[440, .11, -.3], [659.25, .1, .3], [987.77, .085, -.15], [1318.5, .06, .15]].forEach(function (q, ix) { bell(tB + ix * .035, q[0], q[1], 2.6, q[2]); });
        [220, 329.63, 493.88].forEach(function (f) { pad(tB, f, 2.3 * K, .045, .5 * K); });
        noise(tS, 1.05 * K, 700, 2400, .5, .06, 'bandpass', -.6, .4 * K, .8);
        noise(tS, 1.05 * K, 900, 3000, .5, .06, 'bandpass', .6, .45 * K, .8);
        var DUST = [3520, 2959.96, 2637, 2217.46, 1975.53, 1760, 1479.98, 1318.5];
        for (var s2 = 0; s2 < 16; s2++) {
          var u = s2 / 15, td = tS + .05 + u * .95 * K + (Math.random() - .5) * .05;
          bell(td, DUST[Math.min(DUST.length - 1, Math.floor(u * DUST.length + Math.random() * 1.6))], .028 + .02 * Math.random(), .9 + Math.random() * .6, (Math.random() * 2 - 1) * .9);
        }
        }
        if (A || D) {
        var HARP = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77];
        for (var c2 = 0; c2 < 7; c2++) {
          var tc = tD + c2 * gapD + (D ? 0 : .2), p2 = (c2 - 3) / 4;
          tone(tc, HARP[c2], HARP[c2], .5, .075, 'triangle', p2, .6);
          bell(tc, HARP[c2] * 2, .02, .7, p2);
          noise(tc, .05, 3000, 1800, 1.2, .035, 'bandpass', p2, .004, .2);
        }
        var tE = D ? tD + 7 * gapD + .45 : T + 2.05 + .1;
        [110, 164.81, 220].forEach(function (f) { pad(tE, f, 2.6, .05, .35); });
        bell(tE, 880, .06, 2.4, -.2); bell(tE + .09, 1318.5, .045, 2.2, .2);
        }
      }
      if (a.state === 'running') go(); else { try { a.resume().then(go).catch(function () {}); } catch (x) {} }
    }
    var CUE = null, CUEH = 0;
    function cueKit() {
      var vol = 78;
      try { if (localStorage.getItem('noctem-click-sounds') === '0') return null; var sv = parseFloat(localStorage.getItem('noctem-ui-volume')); if (!isNaN(sv)) vol = sv; } catch (x) {}
      if (vol <= 0) return null;
      var a = actx(); if (!a) return null;
      if (CUE && CUE.a === a) return CUE;
      var out = a.createGain(); out.gain.value = .5 * (.2 + vol / 100 * 1.35) / 1.25;
      var comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .3;
      out.connect(comp); comp.connect(a.destination);
      var rv = a.createConvolver(), len = Math.floor(a.sampleRate * 2.2), ir = a.createBuffer(2, len, a.sampleRate);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) { var x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3) * (1 - Math.exp(-i / (a.sampleRate * .01))); } }
      rv.buffer = ir; var wet = a.createGain(); wet.gain.value = .5; rv.connect(wet); wet.connect(out);
      var nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), nd = nb.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
      function pan(node, p, dry, w) { var n = node; if (a.createStereoPanner) { var pn = a.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, p || 0)); node.connect(pn); n = pn; } var gd = a.createGain(); gd.gain.value = dry; n.connect(gd); gd.connect(out); var gw = a.createGain(); gw.gain.value = w; n.connect(gw); gw.connect(rv); }
      CUE = { a: a,
        tone: function (t, f0, f1, dur, amp, type, p, w) { var o = a.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + Math.min(.03, dur * .2)); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(gg); pan(gg, p, 1, w == null ? .25 : w); o.start(t); o.stop(t + dur + .05); },
        swell: function (t, f0, f1, dur, amp) { var o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + dur * .92); gg.gain.exponentialRampToValueAtTime(.0001, t + dur + .1); o.connect(gg); pan(gg, 0, 1, .3); o.start(t); o.stop(t + dur + .2); },
        noise: function (t, dur, f0, f1, q, amp, p, atk, w) { var src = a.createBufferSource(); src.buffer = nb; src.loop = true; var bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.Q.value = q; bf.frequency.setValueAtTime(f0, t); bf.frequency.exponentialRampToValueAtTime(f1, t + dur); var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + (atk || .01)); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); src.connect(bf); bf.connect(gg); pan(gg, p, 1, w == null ? .3 : w); src.start(t, Math.random()); src.stop(t + dur + .05); },
        bell: function (t, fr, amp, dec, p) { [[1, 1], [2.76, .3], [5.4, .09]].forEach(function (q) { var o = a.createOscillator(); o.type = 'sine'; o.frequency.value = fr * q[0]; var gg = a.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(amp * q[1], t + .006); gg.gain.exponentialRampToValueAtTime(.0001, t + dec / q[0]); o.connect(gg); pan(gg, p, .45, .95); o.start(t); o.stop(t + dec / q[0] + .05); }); },
        pad: function (t, fr, dur, amp, atk) { [-5, 5].forEach(function (dt, ix) { var o = a.createOscillator(); o.type = 'sine'; o.frequency.value = fr; o.detune.value = dt; var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(amp, t + atk); gg.gain.setValueAtTime(amp, t + dur * .55); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(gg); pan(gg, ix ? .4 : -.4, .5, .9); o.start(t); o.stop(t + dur + .05); }); } };
      return CUE;
    }
    function cue(name, v, p, at) {
      var k = cueKit(); if (!k) return;
      var a = k.a; EX.snd = true; clearTimeout(CUEH); CUEH = setTimeout(function () { EX.snd = false; CUE = null; actxDrop(); }, 8000);
      function run() {
        if (a.state !== 'running') return;
        var lat = (a.outputLatency || 0) + (a.baseLatency || 0); if (!(lat > .02)) lat = MOB ? .12 : .04; lat = Math.min(.3, lat);
        var T = a.currentTime + .012 + (at > 0 ? Math.max(0, at - lat) : 0), HARP = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77], i;
        if (name === 'rise') { var d = +v || 1.2; k.bell(T, 1318.5, .04, .5, 0); k.noise(T, d + .15, 1800, 8200, .7, .024, 0, .05, .7); k.noise(T + d * .35, d * .65 + .15, 2600, 8200, .7, .06, 0, d * .5, .7); k.tone(T, 330, 660, d, .03, 'sine', 0, .4); }
        else if (name === 'build') { var bd = +v || 3; k.noise(T, bd, 900, 3000, .7, .018, 0, .1, .6); k.noise(T, bd + .1, 1500, 7000, .7, .075, 0, bd * .97, .7); }
        else if (name === 'leave') { k.noise(T, .5, 1100, 3600, .9, .055, +p || 0, .12, .6); }
        else if (name === 'pluck') { i = Math.max(0, Math.min(6, v | 0)); k.tone(T, HARP[i], HARP[i], .5, .075, 'triangle', +p || 0, .6); k.bell(T, HARP[i] * 2, .02, .7, +p || 0); k.noise(T, .05, 3000, 1800, 1.2, .035, +p || 0, .004, .2); }
        else if (name === 'home') { [110, 164.81, 220].forEach(function (f) { k.pad(T, f, 2, .05, .05); }); k.bell(T, 880, .06, 2.4, -.2); k.bell(T + .09, 1318.5, .045, 2.2, .2); }
        else if (name === 'foil') { var DUST = [1318.5, 1479.98, 1760, 1975.53, 2217.46, 2637, 2959.96, 3520]; for (i = 0; i < 12; i++) { var u = i / 11; k.bell(T + u * (+v || .9) + (Math.random() - .5) * .03, DUST[Math.min(7, Math.floor(u * 8 + Math.random() * 1.3))], .024 + .016 * Math.random(), .8 + Math.random() * .5, -.8 + u * 1.6); } }
        else if (name === 'spark') { i = Math.max(0, Math.min(6, v | 0)); var SP = [1318.5, 1479.98, 1661.22, 1760, 1975.53, 2217.46, 2637]; k.bell(T, SP[i], .04, .9, +p || 0); k.noise(T, .04, 5200, 3600, 1.4, .02, +p || 0, .004, .25); }
        else if (name === 'drop') { var dd = +v || .9; k.noise(T, dd, 2600, 520, .6, .065, 0, .04, .8); k.tone(T, 330, 150, dd * .85, .05, 'sine', 0, .4); }
        else if (name === 'seat') { [[440, .1, -.3], [659.25, .09, .3], [987.77, .075, -.15], [1318.5, .05, .15]].forEach(function (q, ix) { k.bell(T + ix * .035, q[0], q[1], 2.6, q[2]); }); [220, 329.63, 493.88].forEach(function (f) { k.pad(T, f, 2.2, .04, .05); }); k.tone(T, 120, 55, .38, .12, 'sine', 0, .15); }
        else if (name === 'mat') { var M = v ? [392, 587.33] : [493.88, 739.99]; k.bell(T, M[0], .07, 1.8, v ? .25 : -.25); k.bell(T + .07, M[1], .05, 1.6, v ? -.25 : .25); }
        else if (name === 'settle') { [146.83, 220, 293.66].forEach(function (f) { k.pad(T, f, 2.6, .045, .1); }); k.bell(T + .05, 1174.66, .05, 2.6, 0); for (i = 0; i < 6; i++) k.bell(T + .2 + i * .11 + Math.random() * .04, [1760, 2217.46, 2637, 3520][Math.floor(Math.random() * 4)], .02, 1, (Math.random() * 2 - 1) * .8); }
        else if (name === 'tick') { k.bell(T, v <= 3 ? 1318.5 : 987.77, .05, .35, +p || 0); k.tone(T, 220, 180, .09, .03, 'sine', +p || 0, .1); }
        else if (name === 'time') { [98, 146.83].forEach(function (f) { k.pad(T, f, 1.8, .06, .05); }); k.bell(T, 392, .08, 2.2, 0); }
        else if (name === 'ready') { k.bell(T, 1108.73, .05, 1.2, -.15); k.bell(T + .09, 1760, .04, 1.4, .15); }
        else if (name === 'click') { k.tone(T, 520, 390, .07, .06, 'triangle', 0, .1); k.bell(T, 1567.98, .03, .25, 0); }
        else if (name === 'back') { k.noise(T, .45, 600, 3000, .8, .06, 0, .05, .6); k.tone(T, 220, 440, .4, .035, 'sine', 0, .4); }
        else if (name === 'tap') { k.bell(T, 1567.98, .03, .3, +p || 0); }
      }
      if (a.state === 'running') run(); else { try { a.resume().then(run).catch(function () {}); } catch (x) {} }
    }
    function exit(mode) {
      if (EX.on) return true;
      if (!intro.classList.contains('show') || RM || !g || !running || document.hidden) return false;
      EX.on = true; EX.open = false; EX.t0 = performance.now(); EX.beam = 0; EX.beamA = 1; EX.split = 0;
      target = 100; shown = 100; try { paintRing(100); } catch (x) {}
      flash = 1;
      intro.classList.add('bfx-leave'); document.documentElement.classList.add('entering');
      try { sweepSound(mode); } catch (x) {}
      return true;
    }
    window.BootFX = { exit: exit, sound: function (m, o) { try { sweepSound(m, o); } catch (x) {} }, cue: function (n, v, p, at) { try { cue(n, v, p, at); } catch (x) {} }, trace: function (p, o) { try { return trace(p, o); } catch (x) { return false; } }, traceFade: function (t) { try { traceFade(t); } catch (x) {} }, moon: function (m) { MO = m && isFinite(m.x) ? { x: +m.x, y: +m.y, r: +m.r } : null; }, ambient: function (m) { try { return ambient(m); } catch (x) { return false; } }, isAmbient: function () { return AMB; }, set: function (k, v) { if (k === 'lens') EX.lens = v ? 1 : 0; else if (k === 'flash') flash = +v || 0; else if (k === 'arc') ARCV = v == null ? null : Math.max(0, Math.min(1, +v)); } };
    document.documentElement.classList.add('bfxr');
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      var idle = false;
      if (AMB) { if (TR.on || EX.on || ARCV != null) AMBN = now; else if (now - AMBN > 2500) { idle = true; if (now - (frame.drawn || 0) < 40) return; } }
      frame.drawn = now;
      if (EX.on) exStep(now);
      var t = (now - T0) / 1000, dt = Math.min(.05, prev ? t - prev : .016);
      prev = t;
      if (shown < target) { shown = Math.min(target, shown + Math.max(18, (target - shown) * 4) * dt); paintRing(shown); }
      if (g || --measureIn <= 0) { measure(); measureIn = 20; }
      glowV += (1 - glowV) * Math.min(1, dt * .7);
      fling *= Math.pow(.25, dt); flash *= Math.pow(.02, dt);
      if (g) {
        var raw = Math.min(.1, (now - (frame.last || now)) / 1000); frame.last = now;
        if (!idle) ftAvg += (raw - ftAvg) * .05;
        if (!idle && now > gsNext) { gsNext = now + 1200; if (ftAvg > 1 / 45) setGS(GS * .82); else if (ftAvg < 1 / 57) setGS(GS * 1.1); }
      }

      if (mode !== 'moon') {
        var ra = restAng + Math.sin(t * .13) * .5, rm = restMag + Math.sin(t * .21) * .12;
        tgt.x += (Math.cos(ra) * rm - tgt.x) * dt * .55; tgt.y += (Math.sin(ra) * rm - tgt.y) * dt * .55;
      }
      vel.x += (tgt.x - off.x) * 60 * dt; vel.y += (tgt.y - off.y) * 60 * dt;
      var damp = Math.pow(.0009, dt); vel.x *= damp; vel.y *= damp;
      off.x += vel.x * dt; off.y += vel.y * dt;

      if (penOut && mode !== 'ink' && now - lastInk > 900) penOut = false;
      var mq = null;
      if (MUS.len && MUS.a) {
        var bt = Math.floor((MUS.a.currentTime - MUS.t0) / (MUS.len / MUS.n * 4));
        if (bt !== MUS.beat && bt >= 0) { MUS.beat = bt; flash = Math.max(flash, bt % 4 ? .13 : .24); }
        if (mode !== 'ink' && !penOut) mq = musHead();
      }
      var cutT = ARCV != null ? 1 - ARCV : (penOut && !MUS.on) || ARCOFF ? 1 : 0;
      if (!TR.on) { cut += (cutT - cut) * Math.min(1, dt * (penOut ? 9 : 5)); if (Math.abs(cutT - cut) < .003) cut = cutT; }
      drawArc();
      var hx = mcx + arcStart.x * mR, hy = mcy + arcStart.y * mR;
      if (mq) {
        tip.x = mcx + mq.x * mR; tip.y = mcy - mq.y * mR; tipA += (1 - tipA) * Math.min(1, dt * 14); inkDirty = true;
      } else if (penOut) {
        var k = Math.min(1, dt * (mode === 'ink' ? 16 : 10));
        tip.x += (ptr.x - tip.x) * k; tip.y += (ptr.y - tip.y) * k;
        tipA += (1 - tipA) * Math.min(1, dt * 10);
        if (mode === 'ink' && cur) {
          if (cur.rec && cur.rec.length < 6000) cur.rec.push((now - cur.t0) / 1000, (tip.x - mcx) / mR, -(tip.y - mcy) / mR);
          var p = cur.p, lx = p[p.length - 2], ly = p[p.length - 1];
          if (Math.hypot(tip.x - lx, tip.y - ly) > 2.5) { if (IK) inkSeg(lx, ly, tip.x, tip.y); p.push(tip.x, tip.y); if (inkPoints() > 3600 && strokes.length > 1) { var sh = strokes.shift(); if (sh.keep) musForget(sh); if (IK) inkResize(); } }
        }
        inkDirty = true;
      } else if (tipA > .01) {
        tip.x += (hx - tip.x) * Math.min(1, dt * 9); tip.y += (hy - tip.y) * Math.min(1, dt * 9);
        if (Math.hypot(hx - tip.x, hy - tip.y) < 6) tipA += (0 - tipA) * Math.min(1, dt * 12);
        inkDirty = true;
      } else { tip.x = hx; tip.y = hy; tipA = 0; }
      if (IK) {
        if (strokes.length && mode !== 'ink' && !(MUS.guest < 0 ? MUS.layers.length : MUS.mine)) {
          var age = (now - lastInk) / 1000;
          inkAlpha = age < 2.5 ? 1 : 1 - (age - 2.5) / 1.5;
          if (inkAlpha <= 0) { strokes = []; inkClear(); inkAlpha = 1; }
        } else inkAlpha = 1;
      } else for (var i = 0; i < strokes.length; i++) if (strokes[i].end && now - strokes[i].end > 2500) { inkDirty = true; break; }
      if (TR.on) { trStep(dt); if (TR.on) { cut = TR.cut; drawArc(); } }
      var tp = mode === 'ink' ? { x: (tip.x - mcx) / mR, y: -(tip.y - mcy) / mR } : null;
      if (MUS.on) { if (PEN) PEN.set(null, dt); musLive(tp); } else if (PEN) PEN.set(tp, dt);
      if (inkDirty) { inkDirty = false; drawInk(now); }

      ex += (px - ex) * Math.min(1, dt * 4); ey += (py - ey) * Math.min(1, dt * 4);
      for (var j = 0; j < meteors.length; j++) meteors[j].t += dt;
      nextAuto -= dt;
      if (nextAuto <= 0) { nextAuto = rnd(5, 11); addMeteor(rnd(.1, .9) * W, rnd(0, .35) * H); }
      flip = !flip;
      if (g) { drawGL(t); drawSky(t, dt); }
      else if (flip || meteors.length) drawSky(t);
    }
    function start() {
      if (running) return;
      if (!W || cv.width < 2) resize();
      measure();
      if (g && glc.width < 4) sizeGL();
      if (RM) { shown = target; paintRing(shown); drawArc(); if (g) drawGL(0); drawSky(0, 0); return; }
      if (MUS.a && MUS.a.state === 'suspended') MUS.a.resume().catch(function () {});
      running = true; prev = 0; frame.last = 0; gsNext = performance.now() + 2500; raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false; cancelAnimationFrame(raf);
      if (AMB) return;
      if (PEN) { if (intro.classList.contains('show')) PEN.set(null, 0); else PEN.close(); }
      if (intro.classList.contains('show')) { if (MUS.a && MUS.a.state === 'running') MUS.a.suspend().catch(function () {}); } else { musStore(); musKill(true); }
      if (!intro.classList.contains('show')) { if (g) { glc.width = glc.height = 1; } clearInk(); ictx.setTransform(1, 0, 0, 1, 0, 0); ictx.clearRect(0, 0, ink.width, ink.height); cv.width = cv.height = ink.width = ink.height = 1; W = 0; }
    }
    var AMB = false, AMBN = 0;
    function ambOff() { AMB = false; ARCOFF = false; ARCV = null; MO = null; GCAP = 1; intro.classList.remove('bfx-amb'); document.documentElement.classList.remove('sky'); }
    function ambient(pos) {
      if (RM || !g || !running) return false;
      AMB = true; AMBN = performance.now();
      target = 100; shown = 100; try { paintRing(100); } catch (x) {}
      if (pos && isFinite(pos.x)) MO = { x: +pos.x, y: +pos.y, r: +pos.r };
      flash = .6;
      intro.classList.add('bfx-amb'); document.documentElement.classList.add('sky');
      intro.classList.remove('show', 'bfx-leave', 'bfx-open');
      try { if (PEN) PEN.close(); musStore(); musKill(true); } catch (x) {}
      clearInk();
      return true;
    }
    function sync() {
      if (AMB && intro.classList.contains('show')) ambOff();
      var on = (intro.classList.contains('show') || AMB) && !document.hidden;
      if (on) start(); else stop();
    }
    function parallax(e) {
      px = Math.max(-1, Math.min(1, (e.clientX - innerWidth / 2) / (innerWidth / 2)));
      py = Math.max(-1, Math.min(1, (e.clientY - innerHeight / 2) / (innerHeight / 2)));
    }
    function endPress(e) {
      if (!mode) return;
      if (mode === 'ink' && cur) { cur.end = performance.now(); if (cur.rec && MUS.on) { try { musPend(cur); } catch (x) {} } cur = null; lastInk = performance.now(); }
      mode = ''; lastP = null; stage.classList.remove('drag');
      try { if (e && intro.hasPointerCapture && intro.hasPointerCapture(e.pointerId)) intro.releasePointerCapture(e.pointerId); } catch (x) {}
    }
    intro.addEventListener('pointerdown', function (e) {
      if (RM || mode || (e.button && e.button !== 0)) return;
      var tg = e.target;
      if (tg.closest && tg.closest('.bx,.bfx-menu,.bfx-bd,.bfx-dj')) return;
      if (e.pointerType === 'touch' && !(tg.closest && tg.closest('.bfx-stage'))) return;
      measure(); parallax(e);
      var mx = (e.clientX - mcx) / mR, my = (e.clientY - mcy) / mR;
      try { intro.setPointerCapture(e.pointerId); } catch (x) {}
      if (!hinted) { hinted = true; hint.classList.add('off'); }
      if (Math.hypot(mx, my) < 1.15 && !penOut) {
        mode = 'moon'; lastP = { x: mx, y: my }; vel.x = vel.y = 0; stage.classList.add('drag');
      } else {
        mode = 'ink'; ptr.x = e.clientX; ptr.y = e.clientY;
        try { if (!MUS.on) penSound(); } catch (x) {}
        if (!penOut && !MUS.on) { penOut = true; tip.x = mcx + arcStart.x * mR; tip.y = mcy + arcStart.y * mR; }
        else { penOut = true; tip.x = ptr.x; tip.y = ptr.y; }
        if (IK && inkAlpha < 1) { strokes = []; inkClear(); inkAlpha = 1; }
        cur = { p: [tip.x, tip.y], end: 0 }; strokes.push(cur); inkDirty = true;
        if (MUS.on && MUS.guest < 0) { musCtx(); if (!MUS.kit) setTimeout(function () { try { if (MUS.on) musKit(); } catch (x) {} }, 60); clearTimeout(MUS.ph); cur.rec = []; cur.t0 = performance.now(); cur.at = MUS.a ? MUS.a.currentTime : 0; }
        if (IK) inkSeg(tip.x, tip.y, tip.x, tip.y);
      }
      if (e.pointerType !== 'touch') e.preventDefault();
    });
    intro.addEventListener('pointermove', function (e) {
      parallax(e);
      if (mode === 'ink') { ptr.x = e.clientX; ptr.y = e.clientY; }
      else if (mode === 'moon' && lastP) {
        var mx = (e.clientX - mcx) / mR, my = (e.clientY - mcy) / mR;
        tgt.x += (mx - lastP.x) * 1.25; tgt.y += (my - lastP.y) * 1.25;
        fling = Math.min(1, fling + Math.hypot(mx - lastP.x, my - lastP.y) * 3); lastP = { x: mx, y: my };
        var L = Math.hypot(tgt.x, tgt.y); if (L > 1.7) { tgt.x *= 1.7 / L; tgt.y *= 1.7 / L; }
      }
    }, { passive: true });
    intro.addEventListener('pointerup', endPress);
    intro.addEventListener('pointercancel', endPress);
    setTimeout(function () { hinted = true; hint.classList.add('off'); }, 9000);

    var PEN = null, ACX = null;
    function actx() {
      if (ACX) { if (ACX.state === 'suspended' && !document.hidden) ACX.resume().catch(function () {}); return ACX; }
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { ACX = new AC({ latencyHint: .07 }); } catch (x) { try { ACX = new AC(); } catch (y) { ACX = null; } }
      return ACX;
    }
    function actxDrop() { if (ACX && !PEN && !MUS.kit && !EX.snd) { var a = ACX; ACX = null; try { a.close(); } catch (x) {} } }
    function penSound() {
      if (PEN) return PEN;
      var vol = 78, muted = false;
      try { muted = localStorage.getItem('noctem-click-sounds') === '0'; if (muted) return null; var sv = parseFloat(localStorage.getItem('noctem-ui-volume')); if (!isNaN(sv)) vol = sv; } catch (x) {}
      if (vol <= 0) return null;
      var a = actx(); if (!a) return null;
      var T = a.currentTime + .03, out = a.createGain(); out.gain.value = .15 * (.2 + vol / 100 * 1.35) / 1.25;
      var comp = a.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
      out.connect(comp); comp.connect(a.destination);
      var rv = a.createConvolver(), len = Math.floor(a.sampleRate * 2.6), ir = a.createBuffer(2, len, a.sampleRate);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) { var x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3.2) * (1 - Math.exp(-i / (a.sampleRate * .012))); } }
      rv.buffer = ir; var wet = a.createGain(); wet.gain.value = .9; rv.connect(wet); wet.connect(out);
      function send(node, dry, w) { var gd = a.createGain(); gd.gain.value = dry; node.connect(gd); gd.connect(out); var gw = a.createGain(); gw.gain.value = w; node.connect(gw); gw.connect(rv); }
      var nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), nd = nb.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
      function bell(t, fr, amp, dec, p) {
        [[1, 1], [2.76, .35], [5.4, .12]].forEach(function (q) {
          var o = a.createOscillator(); o.type = 'sine'; o.frequency.value = fr * q[0];
          var gg = a.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(amp * q[1], t + .006); gg.gain.exponentialRampToValueAtTime(.0001, t + dec / q[0]);
          o.connect(gg);
          if (a.createStereoPanner) { var pn = a.createStereoPanner(); pn.pan.value = p; gg.connect(pn); send(pn, .5, .9); } else send(gg, .5, .9);
          o.start(t); o.stop(t + dec / q[0] + .05);
        });
      }
      var tone = a.createGain(); tone.gain.value = 0;
      var tlp = a.createBiquadFilter(); tlp.type = 'lowpass'; tlp.frequency.value = 1800; tlp.Q.value = .5;
      var tpan = a.createStereoPanner ? a.createStereoPanner() : null;
      tone.connect(tlp); if (tpan) { tlp.connect(tpan); send(tpan, .55, .85); } else send(tlp, .55, .85);
      var BASE = 880, oscs = [[1, .5, 'sine', -3], [1, .5, 'sine', 3], [1.5, .22, 'sine', 0], [2, .1, 'triangle', 0]].map(function (q) {
        var o = a.createOscillator(); o.type = q[2]; o.frequency.value = BASE * q[0]; o.detune.value = q[3];
        var gg = a.createGain(); gg.gain.value = q[1]; o.connect(gg); gg.connect(tone); o.start(T); return { o: o, r: q[0] };
      });
      var air = a.createBufferSource(); air.buffer = nb; air.loop = true;
      var abp = a.createBiquadFilter(); abp.type = 'bandpass'; abp.frequency.value = BASE * 2; abp.Q.value = 6;
      var ag = a.createGain(); ag.gain.value = 1.6; air.connect(abp); abp.connect(ag); ag.connect(tone); air.start(T);
      var SPARK = [1318.5, 1480, 1661.2, 1760, 1975.5, 2217.5, 2637], last = null, sp = 0;
      PEN = {
        muted: muted,
        set: function (tp, dt) {
          var now = a.currentTime;
          if (!tp) { tone.gain.setTargetAtTime(0, now, .09); last = null; sp = 0; return; }
          if (a.state === 'suspended') a.resume().catch(function () {});
          if (!last) { last = tp; return; }
          var v = Math.hypot(tp.x - last.x, tp.y - last.y) / Math.max(dt, .001); last = tp;
          sp += (v - sp) * Math.min(1, dt * 10);
          var k = Math.min(1.5, sp / 2.2), loud = Math.min(1, .25 + .75 * k) * Math.min(1, sp * 4);
          tone.gain.setTargetAtTime(.16 * loud, now, .04);
          tlp.frequency.setTargetAtTime(1000 + 2400 * k, now, .05);
          var f = BASE * Math.pow(2, (-tp.y * .22) + k * .04), pan = Math.max(-.9, Math.min(.9, tp.x * .8));
          oscs.forEach(function (q) { q.o.frequency.setTargetAtTime(f * q.r, now, .06); });
          abp.frequency.setTargetAtTime(f * 2, now, .06);
          if (tpan) tpan.pan.setTargetAtTime(pan, now, .05);
          if (Math.random() < k * dt * 3) bell(now + .01, SPARK[Math.floor(Math.random() * 7)], .006 + .006 * k, .8, pan);
        },
        close: function () { try { tone.gain.value = 0; comp.disconnect(); oscs.forEach(function (q) { q.o.stop(); }); air.stop(); } catch (x) {} PEN = null; actxDrop(); }
      };
      return PEN;
    }

    var SCALE = [0, 3, 5, 7, 10], ROOTS = [110, 87.31, 130.81, 98], MAXL = 6;
    var MUS = { on: false, layers: [], len: 0, n: 0, t0: 0, a: null, kit: null, next: 0, timer: 0, bpm: 0, beat: -1, busy: false, ticks: 0, base: 1, pend: [], ph: 0, sh: 0, ld: -1, lt: 0, lp: null, guest: -1, gv: 0, mine: null, share: false, sent: 'null', st: 0, mv: 80 };
    var djRow = stage.querySelector('.bfx-dj'), jamRow = stage.querySelector('.bfx-jam'), djVol = djRow.querySelector('label'), djRange = djRow.querySelector('input'), djLast = djRow.querySelector('[data-dj=last]'), djShare = djRow.querySelector('[data-dj=share]'), djOn = djRow.querySelector('[data-dj=on]'), djClear = djRow.querySelector('[data-dj=clear]'), djSave = djRow.querySelector('[data-dj=save]'), djSay = djRow.querySelector('span');
    if (RM) { djRow.style.display = 'none'; jamRow.style.display = 'none'; }
    try { var mv0 = parseFloat(localStorage.getItem('noctem-boot-music-vol')); if (!isNaN(mv0)) MUS.mv = Math.max(0, Math.min(100, mv0)); } catch (x) {}
    djRange.value = MUS.mv; djRange.style.setProperty('--v', MUS.mv + '%');
    function degFreq(i) { return 220 * Math.pow(2, (Math.floor(i / 5) * 12 + SCALE[i % 5]) / 12); }
    function degAt(y) { return Math.max(0, Math.min(13, Math.round((y + 2.2) / 4.4 * 13))); }
    function musVol() { var v = 78; try { var sv = parseFloat(localStorage.getItem('noctem-ui-volume')); if (!isNaN(sv)) v = sv; } catch (x) {} return Math.max(0, Math.min(100, v)); }
    function musGain() { return Math.pow(MUS.mv / 80, 1.6); }
    function makeKit(a, vol, lite) {
      var out = a.createGain(); out.gain.value = .55 * (.2 + vol / 100 * 1.35) / 1.25;
      var comp = a.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
      var lim = a.createWaveShaper(), cv2 = new Float32Array(1025); for (var ci = 0; ci < 1025; ci++) { var cx = ci / 512 - 1; cv2[ci] = Math.tanh(cx * 1.6) / Math.tanh(1.6) * .96; }
      lim.curve = cv2; lim.oversample = lite ? 'none' : '2x';
      out.connect(comp); comp.connect(lim); lim.connect(a.destination);
      var rv, wet = a.createGain(); wet.connect(out);
      if (lite) {
        rv = a.createBiquadFilter(); rv.type = 'lowpass'; rv.frequency.value = 3000; rv.Q.value = .3; wet.gain.value = .34;
        [[.043, -.75], [.067, .75], [.097, -.3], [.131, .35]].forEach(function (q) {
          var dl = a.createDelay(.25), fb = a.createGain(); dl.delayTime.value = q[0]; fb.gain.value = .52;
          rv.connect(dl); dl.connect(fb); fb.connect(dl);
          if (a.createStereoPanner) { var dp = a.createStereoPanner(); dp.pan.value = q[1]; dl.connect(dp); dp.connect(wet); } else dl.connect(wet);
        });
      } else {
        rv = a.createConvolver(); wet.gain.value = .55;
        var len = Math.floor(a.sampleRate * 1.5), ir = a.createBuffer(2, len, a.sampleRate);
        for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) { var x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3.4) * (1 - Math.exp(-i / (a.sampleRate * .01))); } }
        rv.buffer = ir; rv.connect(wet);
      }
      var nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
      var buses = {};
      function send(node, dry, w) {
        var key = dry + '|' + w, bus = buses[key];
        if (!bus) { bus = buses[key] = a.createGain(); var gd = a.createGain(); gd.gain.value = dry; bus.connect(gd); gd.connect(out); if (w > 0) { var gw = a.createGain(); gw.gain.value = w; bus.connect(gw); gw.connect(rv); } }
        node.connect(bus);
      }
      function env(t, peak, att, dec) { var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.linearRampToValueAtTime(peak, t + att); gg.gain.exponentialRampToValueAtTime(.0001, t + att + dec); return gg; }
      function noise(t, dur) { var n = a.createBufferSource(); n.buffer = nb; n.loop = true; n.start(t, Math.random() * .5); n.stop(t + dur + .05); return n; }
      var pans = null, hatG = null, bassBus = null, wave = null;
      if (lite) {
        var nlp = a.createBiquadFilter(); nlp.type = 'lowpass'; nlp.frequency.value = 3400; nlp.Q.value = .5; send(nlp, .75, .62);
        pans = [-.5, 0, .5].map(function (pv) { var gb = a.createGain(); if (a.createStereoPanner) { var sp2 = a.createStereoPanner(); sp2.pan.value = pv; gb.connect(sp2); sp2.connect(nlp); } else gb.connect(nlp); return gb; });
        try { wave = a.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, .34, .12, .04])); } catch (x) { wave = null; }
        var hs = a.createBufferSource(), hh = a.createBiquadFilter(); hs.buffer = nb; hs.loop = true; hh.type = 'highpass'; hh.frequency.value = 7800;
        hatG = a.createGain(); hatG.gain.value = 0; hs.connect(hh); hh.connect(hatG); send(hatG, .9, .08); hs.start();
        bassBus = a.createBiquadFilter(); bassBus.type = 'lowpass'; bassBus.frequency.value = 520; bassBus.Q.value = .8; send(bassBus, 1, 0);
      }
      return {
        out: out, comp: comp,
        note: function (t, f, vel, pan, dur) {
          if (lite) {
            var d0 = Math.max(.22, dur), g0 = env(t, .36 * vel, .006, d0), o0 = a.createOscillator();
            if (wave) o0.setPeriodicWave(wave); else o0.type = 'triangle';
            o0.frequency.value = f; o0.connect(g0); g0.connect(pans[pan < -.2 ? 0 : pan > .2 ? 2 : 1]); o0.start(t); o0.stop(t + d0 + .08);
            return;
          }
          var gg = env(t, .32 * vel, .006, Math.max(.22, dur)), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500 + 2600 * vel; lp.Q.value = .6;
          (lite ? [[1, 'triangle', 1.25, -3], [2, 'sine', .3, 4]] : [[1, 'triangle', 1, -4], [1, 'sine', .7, 5], [2, 'sine', .22, 0], [3.01, 'sine', .07, 0]]).forEach(function (q) {
            var o = a.createOscillator(); o.type = q[1]; o.frequency.value = f * q[0]; o.detune.value = q[3];
            var og = a.createGain(); og.gain.value = q[2]; o.connect(og); og.connect(gg); o.start(t); o.stop(t + Math.max(.22, dur) + .1);
          });
          gg.connect(lp);
          if (a.createStereoPanner) { var pn = a.createStereoPanner(); pn.pan.value = pan; lp.connect(pn); send(pn, .75, .62); } else send(lp, .75, .62);
        },
        kick: function (t, v) {
          var o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(48, t + .1);
          var gg = env(t, v, .003, .3); o.connect(gg); send(gg, 1, .04); o.start(t); o.stop(t + .4);
          if (lite) return;
          var c2 = noise(t, .02), hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200; var cg = env(t, v * .16, .001, .018); c2.connect(hp); hp.connect(cg); send(cg, 1, 0);
        },
        snare: function (t, v) {
          var n = noise(t, .2), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = .7;
          var gg = env(t, v * .95, .002, .16); n.connect(bp); bp.connect(gg); send(gg, .85, .32);
          var o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(160, t + .07);
          var og = env(t, v * .5, .002, .09); o.connect(og); send(og, 1, .1); o.start(t); o.stop(t + .15);
        },
        hat: function (t, v, open, sd) {
          if (lite) { hatG.gain.setValueAtTime(0, t); hatG.gain.linearRampToValueAtTime(v * .34, t + .002); hatG.gain.setTargetAtTime(0, t + .002, Math.min(open ? .17 : .035, (sd || .2) * .7) / 3.2); return; }
          var n = noise(t, open ? .2 : .06), hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7800;
          var gg = env(t, v * .34, .001, open ? .17 : .04); n.connect(hp); hp.connect(gg); send(gg, .9, .08);
        },
        pad: function (t, f, dur, v) {
          var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.linearRampToValueAtTime(v, t + .3); gg.gain.setValueAtTime(v, t + Math.max(.35, dur)); gg.gain.linearRampToValueAtTime(.0001, t + Math.max(.35, dur) + .6);
          var lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 760; lp.Q.value = .5;
          (lite ? [[2, 'sawtooth', .8, -5], [3, 'triangle', .7, 4]] : [[2, 'sawtooth', .5, -7], [2, 'sawtooth', .5, 7], [3, 'triangle', .6, 0], [4, 'triangle', .35, 3]]).forEach(function (q) { var o = a.createOscillator(); o.type = q[1]; o.frequency.value = f * q[0]; o.detune.value = q[3]; var og = a.createGain(); og.gain.value = q[2]; o.connect(og); og.connect(gg); o.start(t); o.stop(t + Math.max(.35, dur) + .7); });
          gg.connect(lp); send(lp, .8, .55);
        },
        bass: function (t, f, dur, v) {
          var gg = a.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.linearRampToValueAtTime(v, t + .012); gg.gain.exponentialRampToValueAtTime(v * .28, t + Math.max(.05, dur)); gg.gain.exponentialRampToValueAtTime(.0001, t + Math.max(.05, dur) + .09);
          var lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .8;
          (lite ? [['triangle', 1, .62], ['sine', .5, .34]] : [['sine', 1, .5], ['triangle', 1, .26], ['sine', .5, .32]]).forEach(function (q) { var o = a.createOscillator(); o.type = q[0]; o.frequency.value = f * q[1]; var og = a.createGain(); og.gain.value = q[2]; o.connect(og); og.connect(gg); o.start(t); o.stop(t + Math.max(.05, dur) + .14); });
          if (lite) { gg.connect(bassBus); return; }
          gg.connect(lp); send(lp, 1, 0);
        }
      };
    }
    function playStep(K, k, t, sd, N, layers) {
      var s = k % 16, bar = Math.floor(k / 16), bars = Math.max(1, Math.round(N / 16)), root = ROOTS[bars >= 4 ? bar % 4 : bars >= 2 ? bar % 2 : 0];
      if (s === 0 || s === 10 || (s === 7 && bar % 2 === 1)) K.kick(t, .9);
      if (s === 4 || s === 12) K.snare(t, .9);
      if (s % 2 === 0) K.hat(t, s % 4 === 2 ? 1 : .55, s === 14, sd); else K.hat(t, .2, false, sd);
      if (s === 0) K.pad(t, root, sd * 16, .05);
      if (s === 0) K.bass(t, root, sd * 3.8, .19); else if (s === 6) K.bass(t, root, sd * 2.4, .14); else if (s === 10) K.bass(t, root, sd * 3.4, .17); else if (s === 14) K.bass(t, root * 1.5, sd * 1.8, .12);
      for (var i = 0; i < layers.length; i++) { var nt = layers[i].notes[k]; if (nt) K.note(t, degFreq(nt.d), nt.v, nt.p, sd * nt.len + .34); }
    }
    function sampleAt(S, t) {
      var n = S.length / 3; if (n < 1) return null;
      if (t <= S[0]) return { x: S[1], y: S[2] };
      var lo = 0, hi = n - 1; if (t >= S[hi * 3]) return { x: S[hi * 3 + 1], y: S[hi * 3 + 2] };
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (S[m * 3] <= t) lo = m; else hi = m; }
      var a0 = S[lo * 3], f = (t - a0) / Math.max(1e-4, S[hi * 3] - a0);
      return { x: S[lo * 3 + 1] + (S[hi * 3 + 1] - S[lo * 3 + 1]) * f, y: S[lo * 3 + 2] + (S[hi * 3 + 2] - S[lo * 3 + 2]) * f };
    }
    function musCtx() {
      MUS.a = actx();
      return MUS.a;
    }
    function musKit() {
      if (MUS.kit || !musCtx()) return MUS.kit;
      MUS.kit = makeKit(MUS.a, musVol(), true); MUS.unit = MUS.kit.out.gain.value; MUS.base = MUS.unit * musGain(); MUS.kit.out.gain.value = MUS.base;
      return MUS.kit;
    }
    function musLive(tp) {
      var a = MUS.a, K = MUS.kit;
      if (!tp || !a || !K || a.state !== 'running') { MUS.ld = -1; MUS.lp = null; return; }
      var now = a.currentTime, d = degAt(tp.y), gap = now - MUS.lt, mv = MUS.lp ? Math.hypot(tp.x - MUS.lp.x, tp.y - MUS.lp.y) : 0;
      if ((d !== MUS.ld && gap > .075) || (gap > .42 && mv > .25)) {
        K.note(now + .004, degFreq(d), MUS.ld < 0 ? .85 : .65, Math.max(-.8, Math.min(.8, tp.x * .45)), .3);
        MUS.ld = d; MUS.lt = now; MUS.lp = tp;
      }
      if (!MUS.lp) MUS.lp = tp;
    }
    function musTick() {
      var a = MUS.a; if (!a || !MUS.kit || !MUS.len || a.state !== 'running') return;
      var sd = MUS.len / MUS.n, now = a.currentTime, lim = now + .32;
      if (MUS.t0 + MUS.next * sd < now + .012) MUS.next = Math.ceil((now + .012 - MUS.t0) / sd);
      while (MUS.t0 + MUS.next * sd < lim) { playStep(MUS.kit, MUS.next % MUS.n, MUS.t0 + MUS.next * sd, sd, MUS.n, MUS.layers); MUS.next++; }
      if (++MUS.ticks % 16 === 0) { var b = document.getElementById('mpBadge'), duck = b && /Match found/.test(b.textContent || ''); MUS.kit.out.gain.setTargetAtTime(MUS.base * (duck ? .28 : 1), a.currentTime, .25); }
    }
    function musHead() {
      var L = MUS.layers[MUS.layers.length - 1]; if (!L || !MUS.a) return null;
      var ph = ((MUS.a.currentTime - MUS.t0) % MUS.len + MUS.len) % MUS.len;
      for (var i = 0; i < L.segs.length; i++) {
        var g2 = L.segs[i], lt = ((ph - g2.off) % L.per + L.per) % L.per;
        if (lt <= g2.dur) return sampleAt(g2.S, g2.dur > 0 ? lt / g2.dur * g2.len : 0);
      }
      return null;
    }
    function musPack() {
      return { bpm: MUS.bpm, len: +MUS.len.toFixed(3), n: MUS.n, layers: MUS.layers.map(function (L) { var o = []; L.notes.forEach(function (nt, k) { if (nt) o.push([k, nt.d, Math.round(nt.v * 100), Math.round(nt.p * 100), nt.len]); }); return o; }) };
    }
    function musUnpack(j) {
      if (!j || typeof j !== 'object' || !Array.isArray(j.layers)) return null;
      var n = Math.floor(+j.n), len = +j.len, bpm = Math.round(+j.bpm), cnt = 0;
      if (!(n >= 8 && n <= 128) || !(len >= .5 && len <= 64) || !(bpm >= 20 && bpm <= 400)) return null;
      var layers = j.layers.slice(0, MAXL).map(function (L) {
        var notes = [];
        if (Array.isArray(L)) L.forEach(function (q) {
          if (!Array.isArray(q) || cnt >= 600) return;
          var k = Math.floor(+q[0]), d = Math.floor(+q[1]); if (!(k >= 0 && k < n) || !(d >= 0 && d <= 13)) return;
          notes[k] = { d: d, v: Math.max(.3, Math.min(1, (+q[2] || 60) / 100)), p: Math.max(-.8, Math.min(.8, (+q[3] || 0) / 100)), len: Math.max(1, Math.min(64, Math.floor(+q[4]) || 1)) }; cnt++;
        });
        return { notes: notes, segs: [], per: len, sts: [] };
      });
      return cnt ? { bpm: bpm, len: len, n: n, layers: layers } : null;
    }
    function musRun(o) {
      var a = musCtx(); if (!a || !musKit()) return false;
      MUS.len = o.len; MUS.n = o.n; MUS.bpm = o.bpm; MUS.layers = o.layers;
      MUS.t0 = a.currentTime + .14; MUS.next = 0; MUS.beat = -1; MUS.ticks = 0; clearInterval(MUS.timer); MUS.timer = setInterval(musTick, 25); musTick();
      return true;
    }
    function musStore() { try { if (MUS.guest < 0 && MUS.layers.length) localStorage.setItem('noctem-boot-loop', JSON.stringify(musPack())); } catch (x) {} }
    function musStored() { try { return musUnpack(JSON.parse(localStorage.getItem('noctem-boot-loop') || 'null')); } catch (x) { return null; } }
    function musSend() {
      clearTimeout(MUS.st);
      MUS.st = setTimeout(function () {
        var c = window.MP_CONN; if (!c || !c.send) return;
        var loop = MUS.share && MUS.guest < 0 && MUS.layers.length ? musPack() : null, sig = JSON.stringify(loop);
        if (MUS.guest >= 0 && MUS.share) return;
        if (sig === MUS.sent) return;
        if (c.send({ type: 'mpJam', loop: loop })) MUS.sent = sig;
      }, 450);
    }
    function others() { var st = window.MP_STATE; return st && st.seats && !(st.match && st.match.started) ? st.seats.filter(function (q) { return q.seat !== st.you; }) : []; }
    function musUI() {
      var has = MUS.layers.length > 0, own = MUS.guest < 0;
      djOn.setAttribute('aria-pressed', MUS.on ? 'true' : 'false');
      djClear.hidden = !has || !own; djSave.hidden = !has || !own; djSave.disabled = MUS.busy;
      djVol.hidden = !MUS.on && own;
      djLast.hidden = !(MUS.on && own && !has && !MUS.pend.length && musStored());
      djShare.hidden = !(has && own && window.MP_CONN && others().length);
      if (djShare.hidden && own && MUS.share && !has) MUS.share = false;
      djShare.setAttribute('aria-pressed', MUS.share ? 'true' : 'false'); djShare.textContent = MUS.share ? 'Sharing' : 'Share';
      djSay.textContent = MUS.busy ? 'Saving' : !own ? 'Listening · ' + MUS.bpm + ' BPM' : has ? MUS.bpm + ' BPM · ' + Math.max(1, Math.round(MUS.n / 16)) + (MUS.n > 16 ? ' bars · ' : ' bar · ') + MUS.layers.length + ' of ' + MAXL : '';
      if (own) { musStore(); musSend(); }
    }
    function jamStop() {
      if (MUS.guest < 0) return;
      MUS.guest = -1; MUS.gv = 0;
      var m = MUS.mine; MUS.mine = null;
      if (m && m.layers.length && MUS.on) musRun(m); else musStop();
      musUI(); jamPaint(true);
    }
    function jamListen(seat) {
      var p = others().filter(function (q) { return q.seat === seat; })[0], o = p && musUnpack(p.jam); if (!o) return;
      if (MUS.guest < 0) { clearTimeout(MUS.ph); MUS.pend = []; MUS.mine = MUS.layers.length ? { len: MUS.len, n: MUS.n, bpm: MUS.bpm, layers: MUS.layers } : null; }
      if (!musRun(o)) return;
      MUS.guest = seat; MUS.gv = p.jam.v || 0;
      musUI(); jamPaint(true);
    }
    function jamPaint(force) {
      var list = others().filter(function (q) { return q.jam && q.jam.layers; });
      if (MUS.guest >= 0) {
        var g2 = list.filter(function (q) { return q.seat === MUS.guest; })[0];
        if (!g2) { jamStop(); return; }
        if ((g2.jam.v || 0) !== MUS.gv) { var o = musUnpack(g2.jam); if (o) { var same = Math.abs(o.len - MUS.len) < .002 && o.n === MUS.n; MUS.gv = g2.jam.v || 0; if (same) { MUS.layers = o.layers; MUS.bpm = o.bpm; } else musRun(o); musUI(); } }
      }
      var sig = list.map(function (q) { return q.seat + ':' + q.name; }).join('|') + '#' + MUS.guest;
      if (!force && sig === jamPaint.sig) { if (djShare.hidden === !!(MUS.layers.length && MUS.guest < 0 && window.MP_CONN && others().length)) musUI(); return; }
      jamPaint.sig = sig;
      jamRow.textContent = ''; jamRow.hidden = !list.length;
      list.forEach(function (q) {
        var b = document.createElement('button'), on = MUS.guest === q.seat, nm = document.createElement('b');
        b.type = 'button'; b.setAttribute('data-jam', q.seat); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="14" width="4.5" height="6" rx="1.5"/><rect x="17" y="14" width="4.5" height="6" rx="1.5"/></svg>';
        b.appendChild(document.createTextNode(on ? 'Listening to' : 'Listen to')); nm.textContent = String(q.name || 'Player').slice(0, 24); b.appendChild(nm);
        jamRow.appendChild(b);
      });
    }
    jamRow.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-jam]'); if (!b) return;
      var seat = +b.getAttribute('data-jam'); if (MUS.guest === seat) jamStop(); else jamListen(seat);
    });
    function musForget(st) {
      for (var i = MUS.layers.length - 1; i >= 0; i--) if (MUS.layers[i].sts.indexOf(st) >= 0) MUS.layers.splice(i, 1);
      if (!MUS.layers.length) musStop();
      musUI();
    }
    function musPend(st) {
      var S = st.rec; st.rec = null; if (!S.length) S.push(0, (ptr.x - mcx) / mR, -(ptr.y - mcy) / mR);
      MUS.pend.push({ st: st, S: S, t0: st.t0, at: st.at, len: S[S.length - 3] });
      clearTimeout(MUS.ph); MUS.ph = setTimeout(function () { try { musCommit(); } catch (x) {} }, 600);
    }
    function segNotes(notes, S, len, k0, cnt, sd, N) {
      var prev = null, step = cnt > 0 ? len / cnt : 0;
      for (var i = 0; i < cnt; i++) {
        var q = sampleAt(S, i * step), q2 = sampleAt(S, (i + 1) * step), sp = Math.hypot(q2.x - q.x, q2.y - q.y) / sd, d = degAt(q.y), fast = sp > 2.4;
        if (i && i % 2 && !fast) { if (prev) prev.len += 1; continue; }
        if (prev && prev.d === d && i % 4 && !fast) { prev.len += 1; continue; }
        prev = { d: d, v: Math.max(.5, Math.min(1, .5 + sp * .11)), p: Math.max(-.8, Math.min(.8, q.x * .45)), len: 1 };
        notes[(k0 + i) % N] = prev;
      }
    }
    function musCommit() {
      var P = MUS.pend; MUS.pend = []; clearTimeout(MUS.ph);
      if (!P.length || !MUS.on) return;
      var a = musCtx(); if (!a || !musKit()) return;
      var first = !MUS.len, f0 = P[0], last = P[P.length - 1], N, sd, m, reps = 1, per, notes = [], segs = [], i;
      var dur = (last.t0 - f0.t0) / 1000 + last.len;
      if (first) {
        if (P.length > 1) { var io = []; for (i = 1; i < P.length; i++) io.push((P[i].t0 - P[i - 1].t0) / 1000); io.sort(function (x, y) { return x - y; }); dur = Math.max(dur, (last.t0 - f0.t0) / 1000 + io[io.length >> 1]); }
        if (dur < .8) { djSay.textContent = 'Keep going a little longer'; clearTimeout(MUS.sh); MUS.sh = setTimeout(musUI, 2200); return; }
        if (dur > 26) dur = 26;
        var best = 4, bd2 = 1e9; [2, 4, 8, 16, 32].forEach(function (b) { var d = Math.abs(Math.log(60 * b / dur / 100)); if (d < bd2) { bd2 = d; best = b; } });
        m = best * 4; sd = dur / m; reps = best < 4 ? 2 : 1; N = m * reps;
        MUS.len = dur * reps; MUS.n = N; MUS.bpm = Math.round(60 * best / dur);
        for (i = 0; i < P.length; i++) {
          var o = (P[i].t0 - f0.t0) / 1000; if (o >= dur) break;
          var k0 = Math.round(o / sd) % m, cnt = Math.max(1, Math.min(m, Math.round(P[i].len / sd)));
          segNotes(notes, P[i].S, P[i].len, k0, cnt, sd, m);
          segs.push({ S: P[i].S, off: k0 * sd, dur: cnt * sd, len: P[i].len });
        }
        per = m * sd;
        for (var r2 = 1; r2 < reps; r2++) for (var k2 = 0; k2 < m; k2++) if (notes[k2]) notes[k2 + r2 * m] = notes[k2];
      } else {
        N = MUS.n; sd = MUS.len / N;
        var gf = 1; while (dur > MUS.len * gf * 1.2 && N * gf * 2 <= 128) gf *= 2;
        if (gf > 1) {
          MUS.layers.forEach(function (L) { var nn = []; for (var j = 0; j < gf; j++) for (var k = 0; k < N; k++) if (L.notes[k]) nn[k + j * N] = L.notes[k]; L.notes = nn; });
          MUS.len *= gf; N *= gf; MUS.n = N;
        }
        for (i = 0; i < P.length; i++) {
          var k1 = Math.round((((P[i].at - MUS.t0) % MUS.len + MUS.len) % MUS.len) / sd) % N, c1 = Math.max(1, Math.min(N, Math.round(P[i].len / sd)));
          segNotes(notes, P[i].S, P[i].len, k1, c1, sd, N);
          segs.push({ S: P[i].S, off: k1 * sd, dur: c1 * sd, len: P[i].len });
        }
        per = MUS.len;
      }
      var sts = P.map(function (x) { x.st.keep = true; return x.st; });
      MUS.layers.push({ notes: notes, segs: segs, per: per, sts: sts });
      if (MUS.layers.length > MAXL) {
        var old = MUS.layers.shift(), hit = false;
        old.sts.forEach(function (st) { var ix = strokes.indexOf(st); if (ix >= 0) { strokes.splice(ix, 1); hit = true; } });
        if (hit) { if (IK) inkResize(); inkDirty = true; }
      }
      if (first) { MUS.t0 = a.currentTime + .14; MUS.next = 0; MUS.beat = -1; MUS.ticks = 0; clearInterval(MUS.timer); MUS.timer = setInterval(musTick, 25); musTick(); }
      musUI();
    }
    function musStop(slow) {
      MUS.guest = -1; MUS.gv = 0; MUS.mine = null;
      clearInterval(MUS.timer); clearTimeout(MUS.ph); MUS.pend = []; MUS.timer = 0; MUS.len = 0; MUS.n = 0; MUS.layers = []; MUS.beat = -1;
      for (var i = 0; i < strokes.length; i++) strokes[i].keep = false;
      lastInk = performance.now();
      var a = MUS.a, K = MUS.kit; MUS.a = null; MUS.kit = null;
      if (a && K) { try { K.out.gain.cancelScheduledValues(a.currentTime); K.out.gain.setTargetAtTime(0, a.currentTime, slow ? .38 : .09); } catch (x) {} setTimeout(function () { try { K.comp.disconnect(); } catch (x) {} actxDrop(); }, slow ? 2400 : 700); } else actxDrop();
    }
    function musKill(slow) { if (MUS.len || MUS.a || MUS.kit) { musStop(slow); musUI(); jamPaint(true); } }
    function musSave() {
      if (!MUS.len || MUS.busy) return;
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) { djSay.textContent = 'This browser cannot save audio'; return; }
      var sr = 44100, N = MUS.n, sd = MUS.len / N, loops = Math.max(2, Math.min(8, Math.ceil(16 / MUS.len))), secs = loops * MUS.len + 2.4, layers = MUS.layers.slice(), bpm = MUS.bpm, oc;
      try { oc = new OAC(2, Math.ceil(secs * sr), sr); } catch (x) { djSay.textContent = 'This browser cannot save audio'; return; }
      var K = makeKit(oc, 100), done = false;
      for (var k = 0; k < loops * N; k++) playStep(K, k % N, .05 + k * sd, sd, N, layers);
      MUS.busy = true; musUI();
      function finish(buf) {
        if (done) return; done = true; MUS.busy = false; musUI();
        if (!buf) { djSay.textContent = 'Could not save'; return; }
        var L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, n = L.length, pk = 0, i;
        for (i = 0; i < n; i++) { var av = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (av > pk) pk = av; }
        var gn = pk > 0 ? Math.min(4, .89 / pk) : 1, ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab);
        function str(o, t) { for (var j = 0; j < t.length; j++) dv.setUint8(o + j, t.charCodeAt(j)); }
        str(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
        dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * 4, true);
        for (i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * gn)) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * gn)) * 32767, true); }
        var url = URL.createObjectURL(new Blob([ab], { type: 'audio/wav' })), ln = document.createElement('a');
        ln.href = url; ln.download = 'noctem-loop-' + bpm + 'bpm.wav'; document.body.appendChild(ln); ln.click(); ln.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
        djSay.textContent = 'Saved to your downloads'; setTimeout(musUI, 2600);
      }
      oc.oncomplete = function (e) { finish(e.renderedBuffer); };
      try { var pr = oc.startRendering(); if (pr && pr.then) pr.then(finish, function () { finish(null); }); } catch (x) { finish(null); }
    }
    function musMode(v) {
      MUS.on = !!v;
      try { localStorage.setItem('noctem-boot-music', MUS.on ? '1' : '0'); } catch (x) {}
      if (!MUS.on) musKill(); else { try { if (PEN) PEN.close(); musKit(); } catch (x) {} }
      hint.textContent = MUS.on ? 'Draw a line and let go · it loops with a beat' : 'Drag the moon · draw on the sky';
      hinted = true; hint.classList.remove('off'); clearTimeout(musMode.h); musMode.h = setTimeout(function () { hint.classList.add('off'); }, 8000);
      musUI();
    }
    djOn.addEventListener('click', function () { musMode(!MUS.on); });
    djClear.addEventListener('click', function () { musKill(); clearInk(); });
    djSave.addEventListener('click', musSave);
    djLast.addEventListener('click', function () { var o = musStored(); if (o && musRun(o)) musUI(); });
    djShare.addEventListener('click', function () { MUS.share = !MUS.share; musUI(); });
    djRange.addEventListener('input', function () {
      MUS.mv = Math.max(0, Math.min(100, +djRange.value || 0)); djRange.style.setProperty('--v', MUS.mv + '%');
      try { localStorage.setItem('noctem-boot-music-vol', String(MUS.mv)); } catch (x) {}
      if (MUS.kit && MUS.a) { MUS.base = MUS.unit * musGain(); MUS.kit.out.gain.setTargetAtTime(MUS.base, MUS.a.currentTime, .03); }
    });
    try { if (!RM && localStorage.getItem('noctem-boot-music') === '1') { MUS.on = true; hint.textContent = 'Draw a line and let go · it loops with a beat'; musUI(); } } catch (x) {}
    window.__bfxMus = MUS;

    var CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    var SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20 6v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3.5z"/><path d="M9 12.2 12 9.5l3 2.7" stroke-linecap="round"/></svg>';
    function brkOf(o) { var k = o ? o.getAttribute('data-brk') : ''; if (!k) return ''; var c = k === 'c'; return '<i class="bfx-brk' + (c ? ' c' : '') + '" title="' + (c ? 'cEDH' : 'Bracket ' + k) + '">' + SHIELD + (c ? 'cEDH' : k) + '</i>'; }
    var bd = document.createElement('div'); bd.className = 'bfx-bd';
    var menu = document.createElement('div'); menu.className = 'bfx-menu'; menu.setAttribute('role', 'listbox');
    intro.appendChild(bd); intro.appendChild(menu);
    var openBtn = null;
    function closeMenu() { menu.classList.remove('show'); bd.classList.remove('show'); if (openBtn) { openBtn.setAttribute('aria-expanded', 'false'); openBtn = null; } }
    function labelOf(sel) {
      var lb = sel.closest('label'), t = '';
      if (lb) for (var i = 0; i < lb.childNodes.length; i++) if (lb.childNodes[i].nodeType === 3) t += lb.childNodes[i].nodeValue;
      return t.trim();
    }
    function openMenu(sel, btn) {
      if (openBtn === btn) { closeMenu(); return; }
      closeMenu();
      menu.innerHTML = '';
      var hd = document.createElement('div'); hd.className = 'bfx-mh'; hd.textContent = labelOf(sel) || 'Choose'; menu.appendChild(hd);
      var onEl = null;
      for (var i = 0; i < sel.options.length; i++) {
        var o = sel.options[i]; if (o.disabled) continue;
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option'); b._v = o.value;
        var bk = brkOf(o); if (bk) { b.classList.add('hb'); b.innerHTML = '<span></span>' + bk; b.firstChild.textContent = o.textContent; } else b.textContent = o.textContent;
        if (i === sel.selectedIndex) { b.classList.add('on'); b.setAttribute('aria-selected', 'true'); onEl = b; }
        menu.appendChild(b);
      }
      menu.onclick = function (e) {
        var t = e.target.closest ? e.target.closest('button') : null; if (!t) return;
        e.stopPropagation();
        var changed = sel.value !== t._v;
        sel.value = t._v; closeMenu(); syncSel();
        if (changed) sel.dispatchEvent(new Event('change', { bubbles: true }));
        btn.focus();
      };
      menu.classList.add('show'); bd.classList.add('show'); btn.setAttribute('aria-expanded', 'true'); openBtn = btn;
      var r = btn.getBoundingClientRect();
      menu.style.width = r.width + 'px';
      var mh = menu.offsetHeight, top = r.bottom + 6;
      if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 6);
      menu.style.left = Math.max(8, Math.min(r.left, innerWidth - r.width - 8)) + 'px'; menu.style.top = top + 'px';
      if (onEl) menu.scrollTop = Math.max(0, onEl.offsetTop - menu.clientHeight / 2 + 20);
    }
    function upgradeSelects() {
      var list = bx.querySelectorAll('select');
      for (var i = 0; i < list.length; i++) (function (sel) {
        if (sel._bfx) return;
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bfx-sel'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = '<span></span><i class="bfx-bk"></i>' + CHEV;
        sel._bfx = btn; sel.classList.add('bfx-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
        sel.parentNode.insertBefore(btn, sel.nextSibling);
        btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (!btn.disabled) openMenu(sel, btn); });
      })(list[i]);
    }
    function syncSel() {
      var list = bx.querySelectorAll('select');
      for (var i = 0; i < list.length; i++) {
        var sel = list[i], btn = sel._bfx; if (!btn) continue;
        var o = sel.options[sel.selectedIndex], txt = o ? o.textContent : '', bk = brkOf(o);
        if (btn._t !== txt + '|' + bk) { btn._t = txt + '|' + bk; btn.firstChild.textContent = txt; var bi = btn.querySelector('.bfx-bk'); if (bi) bi.innerHTML = bk; }
        if (btn.disabled !== sel.disabled) btn.disabled = sel.disabled;
        if (btn.title !== sel.title) btn.title = sel.title;
        var lb = labelOf(sel); if (lb && btn.getAttribute('aria-label') !== lb) btn.setAttribute('aria-label', lb);
      }
    }
    upgradeSelects(); syncSel();
    setInterval(function () { if (intro.classList.contains('show')) { upgradeSelects(); syncSel(); try { jamPaint(); } catch (x) {} } else if (openBtn) closeMenu(); }, 300);
    bd.addEventListener('click', closeMenu);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openBtn) closeMenu(); });

    new MutationObserver(sync).observe(intro, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', sync);
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(resize, 120); });
    resize(); readBar(); readSteps(); paintRing(shown); drawArc(); sync();
  } catch (e) {
    if (window.console) console.warn('boot-fx', e);
  }
})();
