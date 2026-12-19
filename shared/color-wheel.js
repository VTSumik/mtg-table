(function () {
  'use strict';
  var CSS = '.pf-pk{position:fixed;z-index:400;width:272px;padding:16px;border-radius:18px;background:var(--panel,#120d22);border:1px solid var(--line,#2d2d44);box-shadow:0 24px 60px rgba(0,0,0,.55);animation:pkIn .2s cubic-bezier(.22,1,.36,1) both;touch-action:none;color:var(--ink,#ede8dc)}' +
    '.pf-pk.out{animation:pkOut .15s ease both}' +
    '@keyframes pkIn{from{opacity:0;transform:translateY(6px) scale(.97)}}@keyframes pkOut{to{opacity:0;transform:scale(.97)}}' +
    '.pf-pk.sheet{left:0;right:0;bottom:0;width:auto;border-radius:22px 22px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));animation-name:pkUp}' +
    '@keyframes pkUp{from{transform:translateY(100%)}}' +
    '.pf-pk-wheel{position:relative;width:100%;max-width:240px;aspect-ratio:1;margin:0 auto;border-radius:50%;cursor:crosshair;touch-action:none;background:radial-gradient(circle closest-side,#fff,rgba(255,255,255,0) 100%),conic-gradient(from 90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);box-shadow:0 0 0 1px var(--line,#2d2d44),0 10px 30px rgba(0,0,0,.35)}' +
    '.pf-pk-dark{position:absolute;inset:0;border-radius:50%;background:#000;pointer-events:none}' +
    '.pf-pk-dot{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.4),0 4px 10px rgba(0,0,0,.4);pointer-events:none}' +
    '.pf-pk-val{position:relative;height:18px;margin:18px 4px 0;border-radius:99px;cursor:pointer;touch-action:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}' +
    '.pf-pk-knob{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.4),0 4px 10px rgba(0,0,0,.4);pointer-events:none}' +
    '.pf-pk-row{display:flex;align-items:center;gap:8px;margin-top:16px}' +
    '.pf-pk-sw{width:38px;height:38px;flex:none;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}' +
    '.pf-pk-hex{flex:1;min-width:0;height:38px;border-radius:10px;border:1px solid var(--line2,#3a3358);background:#0b0916;color:var(--ink,#ede8dc);padding:0 10px;font:14px ui-monospace,Menlo,monospace;text-transform:uppercase}' +
    '.pf-pk-ok{flex:none;height:38px;padding:0 14px;border-radius:10px;border:0;background:#7000ff;color:#fff;font-weight:700;cursor:pointer}' +
    '.pf-pk-recent{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}' +
    '.pf-pk-recent button{width:26px;height:26px;border-radius:50%;border:0;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}';
  var KEY = 'ne-pf-recent', pk = null, recent = [];
  try { recent = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { }
  function hsv2hex(h, s, v) { var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return '#' + [f(5), f(3), f(1)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join(''); }
  function hex2hsv(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
  }
  function css() { if (document.getElementById('nw-css')) return; var s = document.createElement('style'); s.id = 'nw-css'; s.textContent = CSS; document.head.appendChild(s); }
  function outside(e) { if (pk && !pk.contains(e.target) && !e.target.closest('[data-wheel]')) close(); }
  function close() { if (!pk) return; var x = pk; pk = null; if (x._save) x._save(); document.removeEventListener('pointerdown', outside, true); x.classList.add('out'); setTimeout(function () { x.remove(); }, 160); }
  function open(anchor, hex, onPick) {
    close(); css();
    var c = hex2hsv(/^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#a855f7');
    pk = document.createElement('div'); pk.className = 'pf-pk'; pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', 'Pick a color');
    pk.innerHTML = '<div class="pf-pk-wheel"><div class="pf-pk-dark"></div><span class="pf-pk-dot"></span></div><div class="pf-pk-val"><span class="pf-pk-knob"></span></div>' +
      '<div class="pf-pk-row"><span class="pf-pk-sw"></span><input class="pf-pk-hex" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Hex color"><button type="button" class="pf-pk-ok">Done</button></div><div class="pf-pk-recent"></div>';
    document.body.appendChild(pk);
    var q = function (s) { return pk.querySelector(s); }, wheel = q('.pf-pk-wheel'), dark = q('.pf-pk-dark'), dot = q('.pf-pk-dot'), val = q('.pf-pk-val'), knob = q('.pf-pk-knob'), sw = q('.pf-pk-sw'), hx = q('.pf-pk-hex');
    function paint(fromHex) {
      var out = hsv2hex(c.h, c.s, c.v), full = hsv2hex(c.h, c.s, 1), rad = c.h * Math.PI / 180;
      dot.style.left = (50 + Math.cos(rad) * c.s * 50) + '%'; dot.style.top = (50 + Math.sin(rad) * c.s * 50) + '%';
      dot.style.background = out; dark.style.opacity = 1 - c.v;
      val.style.background = 'linear-gradient(90deg,#000,' + full + ')'; knob.style.left = (c.v * 100) + '%'; knob.style.background = out;
      sw.style.background = out; if (!fromHex) hx.value = out;
      return out;
    }
    function emit(fromHex) { onPick(paint(fromHex)); }
    function drag(area, fn) {
      area.addEventListener('pointerdown', function (e) {
        e.preventDefault(); area.setPointerCapture(e.pointerId); fn(e);
        var mv = function (ev) { fn(ev); }, up = function () { area.removeEventListener('pointermove', mv); area.removeEventListener('pointerup', up); area.removeEventListener('pointercancel', up); };
        area.addEventListener('pointermove', mv); area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
      });
    }
    drag(wheel, function (e) { var r = wheel.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; c.h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; c.s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2)); if (c.v < 0.08) c.v = 1; emit(); });
    drag(val, function (e) { var r = val.getBoundingClientRect(); c.v = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); emit(); });
    hx.addEventListener('input', function () { var v = hx.value.trim(); if (v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) { c = hex2hsv(v.toLowerCase()); emit(true); } });
    var start = hsv2hex(c.h, c.s, c.v);
    pk._save = function () { var out = hsv2hex(c.h, c.s, c.v); if (out === start) return; recent = [out].concat(recent.filter(function (x) { return x !== out; })).slice(0, 8); try { localStorage.setItem(KEY, JSON.stringify(recent)); } catch (e) { } };
    q('.pf-pk-ok').addEventListener('click', close);
    hx.addEventListener('keydown', function (e) { if (e.key === 'Enter') close(); if (e.key === 'Escape') close(); });
    var rc = q('.pf-pk-recent');
    if (recent.length) {
      rc.innerHTML = recent.map(function (x) { return '<button type="button" data-rc="' + x + '" style="background:' + x + '" title="' + x + '" aria-label="' + x + '"></button>'; }).join('');
      rc.addEventListener('click', function (e) { var b = e.target.closest('[data-rc]'); if (!b) return; c = hex2hsv(b.dataset.rc); emit(); });
    } else rc.remove();
    paint();
    var ar = anchor.getBoundingClientRect(), w = pk.offsetWidth, h = pk.offsetHeight;
    if (window.innerWidth < 600) pk.classList.add('sheet');
    else { var top = ar.bottom + 10; if (top + h > window.innerHeight - 10) top = Math.max(10, ar.top - h - 10); pk.style.top = top + 'px'; pk.style.left = Math.min(Math.max(10, ar.left + ar.width / 2 - w / 2), window.innerWidth - w - 10) + 'px'; }
    setTimeout(function () { document.addEventListener('pointerdown', outside, true); }, 0);
  }
  window.NoctemWheel = { open: open, close: close, isOpen: function () { return !!pk; } };
})();
