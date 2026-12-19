(function () {
  if (window.__TT_FX_LOADED) return;
  window.__TT_FX_LOADED = true;

  (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || AC.__noctemGuard) return;
    var all = [];
    function Guarded(opts) {
      var ctx = opts === undefined ? new AC() : new AC(opts);
      all.push(ctx);
      return ctx;
    }
    Guarded.prototype = AC.prototype;
    Guarded.__noctemGuard = true;
    window.AudioContext = Guarded;
    if (window.webkitAudioContext) window.webkitAudioContext = Guarded;

    var paused = [];
    function hide() {
      all = all.filter(function (c) { return c.state !== 'closed'; });
      all.forEach(function (c) {
        if (c.state === 'running') { paused.push(c); c.suspend().catch(function () {}); }
      });
    }
    function show() {
      paused.forEach(function (c) { if (c.state === 'suspended') c.resume().catch(function () {}); });
      paused = [];
    }
    document.addEventListener('visibilitychange', function () { document.hidden ? hide() : show(); });
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', function () { if (!document.hidden) show(); });
  })();

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches;

  function injectStyles() {
    if (document.getElementById('tt-fx-css')) return;
    const st = document.createElement('style');
    st.id = 'tt-fx-css';
    st.textContent = `
.tt-scroll-progress{position:fixed;top:0;left:0;height:2px;width:100%;z-index:9998;background:linear-gradient(90deg,#7000ff,#a855f7,#d1bcff);box-shadow:0 0 12px rgba(168,85,247,.8);pointer-events:none;transform:scaleX(0);transform-origin:0 50%;transition:transform .08s linear;will-change:transform}

.tt-particle-field{position:fixed;inset:0;pointer-events:none;z-index:1;overflow:hidden}
.tt-particle{position:absolute;width:2px;height:2px;border-radius:50%;background:#a855f7;opacity:0;animation:ttParticleDrift linear infinite;box-shadow:0 0 6px rgba(168,85,247,.65)}
@keyframes ttParticleDrift{0%{opacity:0;transform:translateY(100vh) scale(0)}10%{opacity:.7}90%{opacity:.4}100%{opacity:0;transform:translateY(-10vh) scale(1)}}

body.tt-custom-cursor :not(input):not(textarea):not(select):not([contenteditable]):not([contenteditable] *){
  cursor:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22g%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23a855f7%22%20stop-opacity%3D%22.55%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23a855f7%22%20stop-opacity%3D%220%22/%3E%3C/radialGradient%3E%3C/defs%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%2211%22%20fill%3D%22url%28%23g%29%22/%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%223%22%20fill%3D%22%23d1bcff%22/%3E%3C/svg%3E") 12 12, auto !important;
}
.tt-cursor-ring{position:fixed;top:0;left:0;width:32px;height:32px;border-radius:50%;border:1.5px solid rgba(168,85,247,.55);pointer-events:none;z-index:99999;will-change:transform;transition:width .18s ease,height .18s ease,border-color .18s ease,background .18s ease}
body.tt-custom-cursor.tt-cursor-hover .tt-cursor-ring{width:44px;height:44px;border-color:#d1bcff;background:rgba(168,85,247,.08)}
body.tt-custom-cursor.tt-cursor-click .tt-cursor-ring{width:24px;height:24px;border-color:#7212ff}

.tt-audio-ctrl{position:fixed;left:24px;z-index:120;transition:transform .35s cubic-bezier(.22,1,.36,1),opacity .25s ease}
.tt-audio-ctrl--music{bottom:24px}
.tt-audio-ctrl--sfx{bottom:78px}
.tt-audio-ctrl:has(.tt-audio-pop.open){z-index:125}
html.tt-audio-tuck .tt-audio-ctrl:not(:has(.tt-audio-pop.open)){transform:translateX(calc(-100% - 32px));opacity:0;pointer-events:none}
.tt-audio-btn{width:42px;height:42px;border-radius:50%;border:1px solid rgba(200,180,255,.22);background:rgba(10,7,20,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#958da3;display:flex;align-items:center;justify-content:center;padding:0;transition:border-color .2s,box-shadow .2s,color .2s,transform .15s}
.tt-audio-btn svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;display:block}
.tt-audio-btn:hover{color:#ede8dc;border-color:rgba(209,188,255,.45)}
.tt-audio-btn:active{transform:scale(.94)}
.tt-audio-ctrl--music .tt-audio-btn.active{color:#d1bcff;border-color:#a855f7;box-shadow:0 0 20px rgba(168,85,247,.35)}
.tt-audio-ctrl--sfx .tt-audio-btn.active{color:#ffb783;border-color:rgba(255,183,131,.55);box-shadow:0 0 20px rgba(255,183,131,.22)}
.tt-audio-pop{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translateX(-50%) translateY(8px);display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 8px;border-radius:16px;border:1px solid rgba(200,180,255,.24);background:rgba(10,7,20,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 10px 30px rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .18s ease,transform .18s ease}
.tt-audio-pop.open{opacity:1;pointer-events:auto;transform:translateX(-50%) translateY(0)}
.tt-audio-slider{writing-mode:vertical-lr;direction:rtl;width:28px;height:92px;margin:0;accent-color:#a855f7;cursor:pointer}
.tt-audio-ctrl--sfx .tt-audio-slider{accent-color:#ffb783}
.tt-audio-pwr{width:30px;height:30px;border-radius:50%;border:1px solid rgba(200,180,255,.2);background:rgba(18,13,34,.9);color:#958da3;display:flex;align-items:center;justify-content:center;padding:0;transition:color .2s,border-color .2s}
.tt-audio-pwr svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.tt-audio-pwr.is-on{color:#d1bcff;border-color:rgba(168,85,247,.5)}
.tt-audio-ctrl--sfx .tt-audio-pwr.is-on{color:#ffb783;border-color:rgba(255,183,131,.5)}
@media (pointer:coarse){.tt-audio-pwr{position:relative}.tt-audio-pwr::after{content:"";position:absolute;inset:-8px;border-radius:50%}}

@media (max-width:767px){
  .tt-audio-ctrl--music{bottom:calc(12px + env(safe-area-inset-bottom,0px));left:calc(12px + env(safe-area-inset-left,0px))}
  .tt-audio-ctrl--sfx{bottom:calc(12px + env(safe-area-inset-bottom,0px));left:calc(60px + env(safe-area-inset-left,0px))}
  .tt-audio-btn{width:38px;height:38px}
  .tt-audio-slider{height:84px}
}
@media (max-width:980px){
  body.tt-on .tt-audio-ctrl{z-index:55;bottom:auto;top:calc(max(10px,env(safe-area-inset-top,0px)) + 9px)}
  body.tt-on .tt-audio-ctrl--music{left:calc(env(safe-area-inset-left,0px) + 170px)}
  body.tt-on .tt-audio-ctrl--sfx{left:calc(env(safe-area-inset-left,0px) + 214px)}
  body.tt-on .tt-audio-btn{width:36px;height:36px;background:rgba(10,7,20,.6);backdrop-filter:none;-webkit-backdrop-filter:none}
  body.tt-on .tt-audio-btn svg{width:17px;height:17px}
  body.tt-on .tt-audio-pop{bottom:auto;top:calc(100% + 12px);transform:translateX(-50%) translateY(-8px);flex-direction:column-reverse}
  body.tt-on .tt-audio-pop.open{transform:translateX(-50%) translateY(0)}
  html.tt-audio-tuck body.tt-on .tt-audio-ctrl:not(:has(.tt-audio-pop.open)){transform:none;opacity:1;pointer-events:auto}
}
@media (max-width:359px){
  body.tt-on .tt-audio-ctrl--music{left:calc(env(safe-area-inset-left,0px) + 150px)}
  body.tt-on .tt-audio-ctrl--sfx{left:calc(env(safe-area-inset-left,0px) + 190px)}
}
@media (max-width:980px) and (orientation:landscape) and (max-height:520px){
  body.tt-on .tt-audio-ctrl{position:absolute}
}
.tt-audio-dock{display:flex;align-items:center;gap:2px;height:40px;padding:0 3px;margin-right:4px;border-radius:13px;border:1px solid rgba(45,45,68,.9);background:rgba(18,13,34,.55);flex:none}
.tt-audio-dock .tt-audio-ctrl{position:relative!important;left:auto!important;top:auto!important;bottom:auto!important;z-index:auto;transform:none!important;opacity:1!important;pointer-events:auto!important}
.tt-audio-dock .tt-audio-btn{width:34px!important;height:34px!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:10px}
.tt-audio-dock .tt-audio-btn:active{background:rgba(255,255,255,.07)!important}
@media (max-width:380px){body.tt-on .tt-logo b{font-size:18px}.tt-audio-dock{margin-right:0}.tt-audio-dock .tt-audio-btn{width:30px!important}}
@media (prefers-reduced-motion:reduce){
  .tt-particle-field,.tt-cursor-ring,.tt-scroll-progress{display:none!important}
  body.tt-custom-cursor :not(input):not(textarea):not(select){cursor:auto!important}
}
`;
    document.head.appendChild(st);
  }

  const ICO = {
    musicOn: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    musicOff: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M2 2l20 20"/></svg>',
    sfxOn: '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>',
    sfxOff: '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>'
  };

  function initParticles() {
    if (prefersReducedMotion()) return;
    const field = document.createElement('div');
    field.className = 'tt-particle-field';
    field.setAttribute('aria-hidden', 'true');
    document.body.appendChild(field);
    const count = window.innerWidth < 768 ? 12 : 22;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'tt-particle';
      p.style.left = `${Math.random() * 100}%`;
      p.style.animationDuration = `${12 + Math.random() * 18}s`;
      p.style.animationDelay = `${Math.random() * 15}s`;
      p.style.width = p.style.height = `${1 + Math.random() * 2}px`;
      field.appendChild(p);
    }
  }

  function initScrollProgress() {
    if (prefersReducedMotion()) return;
    const bar = document.createElement('div');
    bar.className = 'tt-scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let queued = false;
    function sync() {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 40 ? Math.min(1, window.scrollY / max) : 0})`;
    }
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(sync); }
    }, { passive: true });
    sync();
  }

  var cursorOn = false, cursorRing = null;
  function cursorMode() { try { return localStorage.getItem('tt.cursor') || 'noctem'; } catch (e) { return 'noctem'; } }
  document.addEventListener('tt-cursor', function (e) {
    if (e.detail === 'signature') { if (!cursorOn) initCustomCursor(); else { document.body.classList.add('tt-custom-cursor'); if (cursorRing) cursorRing.style.display = ''; } }
    else { document.body.classList.remove('tt-custom-cursor', 'tt-cursor-hover', 'tt-cursor-click'); if (cursorRing) cursorRing.style.display = 'none'; }
  });
  function initCustomCursor() {
    if (prefersReducedMotion()) return;
    if (cursorMode() !== 'signature') return;
    if (isTouchDevice()) {
      const wait = (e) => {
        if (e.pointerType !== 'mouse') return;
        document.removeEventListener('pointermove', wait, true);
        startCursor(e);
      };
      document.addEventListener('pointermove', wait, { passive: true, capture: true });
      return;
    }
    startCursor();
  }

  function startCursor(first) {
    if (cursorOn) return;
    cursorOn = true;
    document.body.classList.add('tt-custom-cursor');
    const ring = document.createElement('div');
    cursorRing = ring;
    ring.className = 'tt-cursor-ring';
    document.body.appendChild(ring);
    ring.style.transform = 'translate3d(-100px,-100px,0)';

    let hoverOn = false, hoverEl = null, raf = 0, mx = 0, my = 0;
    const HOVER = 'a, button, summary, [role="button"], [role="tab"], .card, .dcard, .scard, .pcard-box, .stab, .fpill';

    function place() {
      raf = 0;
      ring.style.transform = `translate3d(${mx}px,${my}px,0) translate(-50%,-50%)`;
    }

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') ring.style.opacity = '0';
    }, { passive: true });
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      ring.style.opacity = '';
      mx = e.clientX; my = e.clientY;
      if (!raf) raf = requestAnimationFrame(place);
      if (e.target !== hoverEl) {
        hoverEl = e.target;
        const on = !!(hoverEl && hoverEl.closest && hoverEl.closest(HOVER));
        if (on !== hoverOn) { hoverOn = on; document.body.classList.toggle('tt-cursor-hover', on); }
      }
    }, { passive: true });

    if (first) { mx = first.clientX; my = first.clientY; place(); }
    document.addEventListener('mousedown', () => document.body.classList.add('tt-cursor-click'));
    document.addEventListener('mouseup', () => document.body.classList.remove('tt-cursor-click'));
  }

  const SFX_VOL_KEY = 'noctem-ui-volume';
  const MUSIC_VOL_KEY = 'noctem-music-volume';
  const SFX_DEFAULT = 78;
  const MUSIC_DEFAULT = 42;

  const sfxSliderToGain = (v) => 0.2 + (v / 100) * 1.35;
  const musicSliderToGain = (v) => 0.006 + (v / 100) * 0.052;

  function readVol(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null || raw === '') return fallback;
      const num = parseFloat(raw);
      return Number.isNaN(num) ? fallback : Math.min(100, Math.max(0, num));
    } catch { return fallback; }
  }

  let tuckReady = false;
  function initAudioTuck() {
    if (tuckReady) return;
    tuckReady = true;
    const mq = window.matchMedia('(max-width: 767px)');
    const root = document.documentElement;
    let lastY = window.scrollY, idle = 0, queued = false;
    const show = () => root.classList.remove('tt-audio-tuck');
    function check() {
      queued = false;
      const y = window.scrollY;
      if (!mq.matches || y < 80) show();
      else if (y > lastY + 6) root.classList.add('tt-audio-tuck');
      else if (y < lastY - 6) show();
      lastY = y;
      clearTimeout(idle);
      idle = setTimeout(show, 1400);
    }
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(check); }
    }, { passive: true });
  }

  function createVolumePopover({ anchor, storageKey, defaultValue, accent, valueToGain, onGain, isActive, onPowerClick }) {
    const wrap = document.createElement('div');
    wrap.className = `tt-audio-ctrl tt-audio-ctrl--${accent}`;

    const pop = document.createElement('div');
    pop.className = 'tt-audio-pop';

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.className = 'tt-audio-slider';
    slider.value = String(readVol(storageKey, defaultValue));

    const pwr = document.createElement('button');
    pwr.type = 'button';
    pwr.className = 'tt-audio-pwr';
    pwr.setAttribute('aria-label', 'Toggle audio');
    pwr.innerHTML = ICO.power;

    pop.append(slider, pwr);
    wrap.append(pop, anchor);
    document.body.appendChild(wrap);

    function applyVolume() {
      const val = parseFloat(slider.value);
      try { localStorage.setItem(storageKey, String(val)); } catch {}
      onGain(valueToGain(val));
    }
    function syncPower() {
      pwr.classList.toggle('is-on', isActive());
      anchor.classList.toggle('active', isActive());
    }

    slider.addEventListener('input', applyVolume);
    slider.addEventListener('change', applyVolume);
    pwr.addEventListener('click', (e) => { e.stopPropagation(); onPowerClick(); syncPower(); });
    anchor.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const wasOpen = pop.classList.contains('open');
      document.querySelectorAll('.tt-audio-pop.open').forEach((el) => el.classList.remove('open'));
      if (!wasOpen) pop.classList.add('open');
    });
    pop.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => pop.classList.remove('open'));

    applyVolume();
    syncPower();
    initAudioTuck();
    return { syncPower };
  }

  function initMusicToggle() {
    if (prefersReducedMotion()) return;
    const PREF_KEY = 'noctem-music';
    let ctx = null, gain = null, nodes = [], playing = true;
    try { playing = localStorage.getItem(PREF_KEY) !== 'off'; } catch {}
    let musicGain = musicSliderToGain(MUSIC_DEFAULT);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tt-audio-btn';
    btn.setAttribute('aria-label', 'Ambient music');

    const syncIcon = () => { btn.innerHTML = playing ? ICO.musicOn : ICO.musicOff; };

    function start() {
      if (ctx) return;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(musicGain, ctx.currentTime + 1.6);
      gain.connect(ctx.destination);
      [55, 82.41, 110, 164.81].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i % 2 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = 0.15 / (i + 1);
        osc.connect(g);
        g.connect(gain);
        osc.start();
        nodes.push(osc);
      });
    }

    function stop() {
      nodes.forEach((n) => { try { n.stop(); } catch {} });
      nodes = [];
      if (ctx) { ctx.close(); ctx = null; gain = null; }
    }

    const pop = createVolumePopover({
      anchor: btn,
      storageKey: MUSIC_VOL_KEY,
      defaultValue: MUSIC_DEFAULT,
      accent: 'music',
      valueToGain: musicSliderToGain,
      onGain: (v) => {
        musicGain = v;
        if (gain && ctx) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(v, ctx.currentTime); }
      },
      isActive: () => playing,
      onPowerClick: () => {
        playing = !playing;
        try { localStorage.setItem(PREF_KEY, playing ? 'on' : 'off'); } catch {}
        if (playing) start(); else stop();
        syncIcon();
      }
    });

    const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    function resumeOnGesture(e) {
      if (e.target && e.target.closest && e.target.closest('.tt-audio-ctrl')) return;
      if (!playing) return;
      if (!ctx) start();
      if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
      if (ctx && ctx.state === 'running') GESTURES.forEach((t) => window.removeEventListener(t, resumeOnGesture, true));
    }
    if (playing) GESTURES.forEach((t) => window.addEventListener(t, resumeOnGesture, true));

    pop.syncPower();
    syncIcon();
  }

  function initClickSounds() {
    if (prefersReducedMotion()) return;
    const CLICK_KEY = 'noctem-click-sounds';
    const BASE_MASTER = 0.22;
    const DARK_PITCH = 0.68;
    const dark = (f) => f * DARK_PITCH;

    let ctx = null, master = null, sfxGain = sfxSliderToGain(SFX_DEFAULT);
    let lastAt = 0, lastScrollAt = 0, lastHoverAt = 0, lastHoverLink = null;
    let lastSelectAt = 0, lastSelectText = '', lastTabAt = 0, tabSoundReady = false;
    let scrollAccum = 0, lastScrollY = window.scrollY;
    let enabled = true;
    try { enabled = localStorage.getItem(CLICK_KEY) !== '0'; } catch {}

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tt-audio-btn' + (enabled ? ' active' : '');
    btn.setAttribute('aria-label', 'Toggle UI sounds');
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');

    const applyVol = () => { if (master) master.gain.value = BASE_MASTER * sfxGain; };
    const syncIcon = () => {
      btn.classList.toggle('active', enabled);
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.innerHTML = enabled ? ICO.sfxOn : ICO.sfxOff;
    };

    function ensureCtx() {
      if (ctx) return ctx;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      applyVol();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1950; lp.Q.value = 0.5;
      master.connect(lp); lp.connect(ctx.destination);
      return ctx;
    }
    function resumeCtx() {
      const a = ensureCtx();
      return a.state === 'suspended' ? a.resume().catch(() => {}) : Promise.resolve();
    }
    const jitter = (base, spread = 0.07) => base * (1 + (Math.random() - 0.5) * spread);

    function tone(audio, t, { freq, endFreq = null, type = 'sine', gain = 0.12, attack = 0.004, decay = 0.06, detune = 0 }) {
      const osc = audio.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(jitter(dark(freq)), t);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(jitter(dark(endFreq)), t + decay * 0.45);
      osc.detune.value = detune;
      const g = audio.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.001, t + decay);
      osc.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + decay + 0.02);
    }

    function noiseTick(audio, t, { freq = 900, gain = 0.08, decay = 0.045, q = 1.1 }) {
      const len = Math.floor(audio.sampleRate * 0.05);
      const buf = audio.createBuffer(1, len, audio.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audio.createBufferSource(); src.buffer = buf;
      const bp = audio.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = jitter(dark(freq)); bp.Q.value = Math.max(0.65, q * 0.85);
      const g = audio.createGain();
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + decay);
      src.connect(bp); bp.connect(g); g.connect(master); src.start(t);
    }

    function softNoise(audio, t, { gain = 0.012, decay = 0.16, cutoff = 520 }) {
      const len = Math.floor(audio.sampleRate * Math.min(decay, 0.22));
      const buf = audio.createBuffer(1, len, audio.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) { const f = 1 - i / len; d[i] = (Math.random() * 2 - 1) * f * f; }
      const src = audio.createBufferSource(); src.buffer = buf;
      const lp = audio.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = jitter(dark(cutoff), 0.08); lp.Q.value = 0.28;
      const g = audio.createGain();
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(gain, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + decay);
      src.connect(lp); lp.connect(g); g.connect(master); src.start(t);
    }

    const pop = createVolumePopover({
      anchor: btn,
      storageKey: SFX_VOL_KEY,
      defaultValue: SFX_DEFAULT,
      accent: 'sfx',
      valueToGain: sfxSliderToGain,
      onGain: (v) => { sfxGain = v; applyVol(); },
      isActive: () => enabled,
      onPowerClick: () => {
        enabled = !enabled;
        try { localStorage.setItem(CLICK_KEY, enabled ? '1' : '0'); } catch {}
        syncIcon();
        resumeCtx().then(() => {
          const a = ensureCtx();
          tone(a, a.currentTime, { freq: 360, endFreq: enabled ? 480 : 240, type: 'triangle', gain: 0.05, decay: 0.05 });
        }).catch(() => {});
      }
    });

    function play(kind) {
      if (!enabled) return;
      const now = performance.now();
      if (now - lastAt < 24) return;
      lastAt = now;
      resumeCtx().then(() => {
        const audio = ensureCtx(), t = audio.currentTime;
        switch (kind) {
          case 'nav':
            softNoise(audio, t, { gain: 0.022, decay: 0.13, cutoff: 125 });
            tone(audio, t, { freq: 102, endFreq: 56, type: 'sawtooth', gain: 0.056, attack: 0.012, decay: 0.15 });
            tone(audio, t + 0.028, { freq: 74, endFreq: 46, type: 'triangle', gain: 0.034, attack: 0.018, decay: 0.13, detune: -12 });
            break;
          case 'primary':
            noiseTick(audio, t, { freq: 420, gain: 0.12, decay: 0.07, q: 0.9 });
            tone(audio, t, { freq: 280, endFreq: 420, gain: 0.15, decay: 0.09 });
            tone(audio, t + 0.012, { freq: 520, endFreq: 360, type: 'triangle', gain: 0.06, decay: 0.05 });
            break;
          case 'link':
            softNoise(audio, t, { gain: 0.026, decay: 0.16, cutoff: 105 });
            tone(audio, t, { freq: 92, endFreq: 48, type: 'sawtooth', gain: 0.064, attack: 0.01, decay: 0.18 });
            tone(audio, t + 0.032, { freq: 70, endFreq: 44, type: 'triangle', gain: 0.04, attack: 0.02, decay: 0.15, detune: -11 });
            break;
          case 'card':
            tone(audio, t, { freq: 340, endFreq: 260, type: 'triangle', gain: 0.1, decay: 0.07 });
            tone(audio, t + 0.028, { freq: 520, endFreq: 420, gain: 0.08, decay: 0.06 });
            noiseTick(audio, t + 0.01, { freq: 760, gain: 0.05, decay: 0.04 });
            break;
          case 'chip':
            tone(audio, t, { freq: 880, endFreq: 980, type: 'triangle', gain: 0.07, decay: 0.04 });
            noiseTick(audio, t, { freq: 980, gain: 0.03, decay: 0.03, q: 1.1 });
            break;
          case 'blank':
            noiseTick(audio, t, { freq: 760, gain: 0.06, decay: 0.04, q: 1.1 });
            tone(audio, t, { freq: 620, endFreq: 460, type: 'triangle', gain: 0.065, decay: 0.045 });
            break;
          default:
            noiseTick(audio, t, { freq: 680, gain: 0.075, decay: 0.05 });
            tone(audio, t, { freq: 580, endFreq: 420, type: 'triangle', gain: 0.1, decay: 0.06 });
            break;
        }
      }).catch(() => {});
    }

    function getNavLink(target) {
      const el = target.closest('a[href]');
      if (!el) return null;
      const href = (el.getAttribute('href') || '').trim();
      if (!href || href === '#' || href.startsWith('#') || href.startsWith('javascript:') || el.hasAttribute('download')) return null;
      if (el.closest('[data-no-click-sound], .tt-audio-ctrl')) return null;
      return el;
    }

    function classifyClick(target) {
      if (!(target instanceof Element)) return null;
      if (target.closest('[data-no-click-sound], .tt-audio-ctrl')) return null;
      if (target.closest('input, textarea, select, option, [contenteditable="true"]')) return null;
      const inter = target.closest('a, button, summary, label, [role="button"], [role="tab"], .card, .dcard, .scard, .pcard-box, .stab, .fpill');
      if (!inter) return 'blank';
      if (inter.matches(':disabled, [aria-disabled="true"]')) return 'blank';
      if (getNavLink(inter)) return inter.closest('.tt-nav, .site-nav, header') ? 'nav' : 'link';
      if (inter.closest('.btn-main, .btn.go, .enter')) return 'primary';
      if (inter.closest('.fpill, .stab, .chip')) return 'chip';
      if (inter.closest('.card, .dcard, .scard, .pcard-box')) return 'card';
      return 'default';
    }

    document.addEventListener('click', (e) => {
      const k = classifyClick(e.target);
      if (k) play(k);
    }, true);

    window.addEventListener('scroll', () => {
      if (!enabled) return;
      const now = performance.now();
      const dy = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
      scrollAccum += dy;
      if (scrollAccum < 135 || now - lastScrollAt < 150) return;
      scrollAccum %= 135;
      lastScrollAt = now;
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const depth = Math.min(1, Math.max(0, window.scrollY / max));
      const p = (n) => n * (1.02 - depth * 0.42);
      const g = (n) => n * (1.01 - depth * 0.14);
      resumeCtx().then(() => {
        const audio = ensureCtx(), t = audio.currentTime;
        softNoise(audio, t, { gain: g(0.014), decay: 0.17, cutoff: p(640) });
        tone(audio, t, { freq: p(520), endFreq: p(280), type: 'sine', gain: g(0.016), attack: 0.05, decay: 0.18 });
      }).catch(() => {});
    }, { passive: true });

    document.addEventListener('mouseover', (e) => {
      if (!enabled || !(e.target instanceof Element)) return;
      const link = getNavLink(e.target);
      if (!link || link === lastHoverLink) return;
      lastHoverLink = link;
      const now = performance.now();
      if (now - lastHoverAt < 220) return;
      lastHoverAt = now;
      resumeCtx().then(() => {
        const audio = ensureCtx(), t = audio.currentTime;
        tone(audio, t, { freq: jitter(240, 0.05), endFreq: jitter(520, 0.06), type: 'sine', gain: 0.012, attack: 0.03, decay: 0.13 });
        softNoise(audio, t, { gain: 0.005, decay: 0.11, cutoff: 680 });
      }).catch(() => {});
    }, true);

    document.addEventListener('mouseout', (e) => {
      if (e.target instanceof Element && getNavLink(e.target) === lastHoverLink) lastHoverLink = null;
    }, true);

    document.addEventListener('selectionchange', () => {
      if (!enabled) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) { lastSelectText = ''; return; }
      const text = sel.toString().trim();
      if (text.length < 2 || text === lastSelectText) return;
      const node = sel.anchorNode;
      const root = node && node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
      if (root && root.closest && root.closest('input, textarea, select, [contenteditable="true"]')) return;
      lastSelectText = text;
      const now = performance.now();
      if (now - lastSelectAt < 420) return;
      lastSelectAt = now;
      resumeCtx().then(() => {
        const audio = ensureCtx(), t = audio.currentTime;
        softNoise(audio, t, { gain: 0.02, decay: 0.2, cutoff: 120 });
        tone(audio, t, { freq: 118, endFreq: 52, type: 'sawtooth', gain: 0.05, attack: 0.018, decay: 0.22 });
      }).catch(() => {});
    });

    document.addEventListener('visibilitychange', () => {
      if (!enabled) return;
      if (!tabSoundReady) { if (document.visibilityState === 'hidden') tabSoundReady = true; return; }
      const now = performance.now();
      if (now - lastTabAt < 900) return;
      lastTabAt = now;
      const returning = document.visibilityState === 'visible';
      resumeCtx().then(() => {
        const audio = ensureCtx(), t = audio.currentTime;
        softNoise(audio, t, { gain: returning ? 0.024 : 0.018, decay: returning ? 0.24 : 0.15, cutoff: returning ? 96 : 110 });
        tone(audio, t, { freq: returning ? 104 : 88, endFreq: returning ? 46 : 44, type: 'sawtooth', gain: returning ? 0.06 : 0.04, attack: 0.02, decay: 0.24 });
      }).catch(() => {});
    });

    syncIcon();
    pop.syncPower();
  }

  function dockAudio() {
    const mq = window.matchMedia('(max-width:980px)');
    function place() {
      const ctrls = Array.from(document.querySelectorAll('.tt-audio-ctrl'));
      if (!ctrls.length) return;
      const actions = document.querySelector('.tt-nav .tt-actions');
      let dock = document.querySelector('.tt-audio-dock');
      if (mq.matches && actions && document.body.classList.contains('tt-on')) {
        if (!dock) {
          dock = document.createElement('div');
          dock.className = 'tt-audio-dock';
          actions.insertBefore(dock, actions.firstChild);
        }
        ctrls.forEach((c) => { if (c.parentNode !== dock) dock.appendChild(c); });
      } else {
        ctrls.forEach((c) => { if (c.parentNode !== document.body) document.body.appendChild(c); });
        if (dock) dock.remove();
      }
    }
    place();
    if (mq.addEventListener) mq.addEventListener('change', place);
    else if (mq.addListener) mq.addListener(place);
  }

  function init() {
    injectStyles();
    initParticles();
    initScrollProgress();
    initCustomCursor();
    initMusicToggle();
    initClickSounds();
    dockAudio();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
