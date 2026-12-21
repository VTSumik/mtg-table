(function () {
  if (window.TTImg) return;
  var ART = 'https://noctem-art.noctem.workers.dev';
  var OLD = { thumb: 'small', grid: 'normal', display: 'large', art: 'art_crop', crop: 'border_crop', png: 'large', jpeg: 'normal', small: 'small', normal: 'normal', large: 'large', art_crop: 'art_crop', border_crop: 'border_crop' };
  var WEBP = { small: 'thumb', normal: 'grid', large: 'display', art_crop: 'art', border_crop: 'crop' };
  var RX = /^https:\/\/cards\.scryfall\.io\/(small|normal|large|art_crop|border_crop|png|thumb|grid|display|art|crop)\/(front|back)\/([0-9a-f])\/([0-9a-f])\/([0-9a-f-]{36})\.(?:jpg|png|webp)(?:\?[^#]*)?$/;
  var NAMED = /^https:\/\/api\.scryfall\.com\/cards\/named\?exact=([^&#]+)&format=image&version=([a-z_]+)$/;
  var VER = /^(https:\/\/api\.scryfall\.com\/cards\/[^#]*[?&]version=)(small|normal|large|art_crop|border_crop|png)(?=&|$)/;
  var BACKS = /^https:\/\/backs\.scryfall\.io\//;
  var AP = /^https:\/\/noctem-art\.noctem\.workers\.dev\/p\/(small|normal|large|art_crop|border_crop)\/(front|back)\/([0-9a-f-]{36})\.jpg/;

  function fix(u) {
    if (typeof u !== 'string') return u;
    var m = RX.exec(u);
    if (m) return ART + '/p/' + OLD[m[1]] + '/' + m[2] + '/' + m[5] + '.jpg';
    m = NAMED.exec(u);
    if (m && OLD[m[2]]) return ART + '/c/' + OLD[m[2]] + '/' + m[1];
    m = VER.exec(u);
    if (m) return m[1] + WEBP[OLD[m[2]]] + u.slice(m[0].length);
    if (BACKS.test(u)) return ART + '/back.jpg';
    return u;
  }

  function direct(u) {
    var m = AP.exec(u || '');
    return m ? 'https://cards.scryfall.io/' + WEBP[m[1]] + '/' + m[2] + '/' + m[3][0] + '/' + m[3][1] + '/' + m[3] + '.webp' : null;
  }

  function uris(o) {
    if (!o || typeof o !== 'object') return o;
    Object.keys(WEBP).forEach(function (k) {
      var v = o[WEBP[k]] || o[k];
      if (typeof v === 'string' && v) o[k] = fix(v);
    });
    ['thumb', 'grid', 'display', 'art', 'crop', 'jpeg'].forEach(function (k) { if (typeof o[k] === 'string') o[k] = fix(o[k]); });
    if (o.png || o.display) o.png = fix(o.display || o.png);
    return o;
  }

  function walk(x, depth) {
    if (!x || typeof x !== 'object' || depth > 6) return;
    if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) walk(x[i], depth + 1); return; }
    if (x.image_uris) uris(x.image_uris);
    if (Array.isArray(x.card_faces)) x.card_faces.forEach(function (f) { if (f && f.image_uris) uris(f.image_uris); });
    if (Array.isArray(x.data)) walk(x.data, depth + 1);
  }

  try {
    var pj = Response.prototype.json;
    Response.prototype.json = function () {
      var p = pj.call(this);
      return /^https:\/\/api\.scryfall\.com\//.test(this.url || '') ? p.then(function (j) { try { walk(j, 0); } catch (e) { } return j; }) : p;
    };
  } catch (e) { }

  document.addEventListener('error', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    var s = t.getAttribute('src') || '', step = +(t.dataset.ttimg || 0);
    if (step === 0) {
      var f = fix(s);
      if (f !== s) { t.dataset.ttimg = '1'; t.src = f; return; }
      step = 1;
    }
    if (step === 1) {
      var d = direct(t.src);
      if (d) { t.dataset.ttimg = '2'; t.src = d; }
    }
  }, true);

  window.TTImg = { fix: fix, direct: direct, uris: uris, card: function (c) { walk(c, 0); return c; }, art: ART };
})();

(function () {
  if (/^\/(game|playtest|table)(\.html)?$/.test(location.pathname)) return;
  try { document.documentElement.style.touchAction = 'pan-x pan-y'; } catch (e) { }
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('wheel', function (e) { if (e.ctrlKey && matchMedia('(pointer:coarse)').matches) e.preventDefault(); }, { passive: false });
})();
