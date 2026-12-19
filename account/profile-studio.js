window.NECrop = (function () {
    'use strict';
    var css = `
    .nc-wrap{ position:fixed; inset:0; z-index:90; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(0,0,0,.72); animation:ncFade .2s ease both; font-family:Inter,sans-serif; }
    .nc-wrap.out{ animation:ncFadeOut .18s ease both; }
    @keyframes ncFade{ from{ opacity:0; } } @keyframes ncFadeOut{ to{ opacity:0; } }
    .nc{ width:min(440px, 100%); max-height:calc(100dvh - 32px); overflow:auto; background:var(--panel, #141117); color:var(--text, #d8d2cc); border:1px solid var(--line, #241f28); border-radius:22px; padding:20px; box-shadow:0 30px 80px rgba(0,0,0,.6); animation:ncIn .3s cubic-bezier(.22,1,.36,1) both; }
    @keyframes ncIn{ from{ opacity:0; transform:translateY(10px) scale(.97); } }
    .nc h3{ margin:0 0 4px; font-size:17px; color:var(--title, #ece7e2); }
    .nc > p{ margin:0 0 16px; font-size:13px; color:var(--dim, #8c8590); }
    .nc-stage{ position:relative; height:330px; border-radius:16px; overflow:hidden; background:#060507; touch-action:none; cursor:grab; user-select:none; }
    .nc-stage:active{ cursor:grabbing; }
    .nc-stage img{ position:absolute; left:0; top:0; transform-origin:0 0; max-width:none; pointer-events:none; -webkit-user-drag:none; }
    .nc-frame{ position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); pointer-events:none; box-shadow:0 0 0 2000px rgba(6,5,7,.68); outline:2px solid rgba(255,255,255,.85); outline-offset:-1px; }
    .nc-frame.round{ border-radius:50%; }
    .nc-frame.soft{ border-radius:14px; }
    .nc-frame::before, .nc-frame::after{ content:''; position:absolute; inset:0; pointer-events:none; background:linear-gradient(90deg, transparent calc(33.33% - .5px), rgba(255,255,255,.18) calc(33.33% - .5px), rgba(255,255,255,.18) calc(33.33% + .5px), transparent calc(33.33% + .5px), transparent calc(66.66% - .5px), rgba(255,255,255,.18) calc(66.66% - .5px), rgba(255,255,255,.18) calc(66.66% + .5px), transparent calc(66.66% + .5px)); opacity:0; transition:opacity .2s; border-radius:inherit; }
    .nc-frame::after{ background:linear-gradient(0deg, transparent calc(33.33% - .5px), rgba(255,255,255,.18) calc(33.33% - .5px), rgba(255,255,255,.18) calc(33.33% + .5px), transparent calc(33.33% + .5px), transparent calc(66.66% - .5px), rgba(255,255,255,.18) calc(66.66% - .5px), rgba(255,255,255,.18) calc(66.66% + .5px), transparent calc(66.66% + .5px)); }
    .nc-stage.moving .nc-frame::before, .nc-stage.moving .nc-frame::after{ opacity:1; }
    .nc-dot{ position:absolute; width:30px; height:30px; margin:-15px 0 0 -15px; border-radius:50%; border:3px solid #fff; box-shadow:0 0 0 2000px rgba(6,5,7,.25), 0 4px 14px rgba(0,0,0,.5); pointer-events:none; }
    .nc-dot::after{ content:''; position:absolute; left:50%; top:50%; width:6px; height:6px; margin:-3px 0 0 -3px; border-radius:50%; background:#fff; }
    .nc-zoom{ display:flex; align-items:center; gap:12px; margin:16px 2px 4px; color:var(--dim, #8c8590); }
    .nc-zoom svg{ width:18px; height:18px; flex:none; }
    .nc-zoom input{ flex:1; accent-color:var(--accent, #b23a3a); }
    .nc-prev{ display:flex; gap:12px; align-items:flex-end; justify-content:center; margin-top:14px; }
    .nc-prev figure{ margin:0; text-align:center; font-size:11px; color:var(--dim, #8c8590); }
    .nc-prev .box{ overflow:hidden; background:#060507 center / cover no-repeat; border:1px solid var(--line, #241f28); margin-bottom:6px; }
    .nc-act{ display:flex; gap:8px; justify-content:space-between; margin-top:18px; }
    .nc-act div{ display:flex; gap:8px; }
    .nc-act button{ height:40px; padding:0 16px; border-radius:11px; font:600 13px Inter,sans-serif; cursor:pointer; border:1px solid var(--line, #241f28); background:none; color:var(--text, #d8d2cc); }
    .nc-act .ok{ background:var(--accent, #b23a3a); border-color:transparent; color:#fff; }
    .nc-act .ghost{ border-color:transparent; color:var(--dim, #8c8590); }
    @media (max-width:640px){
      .nc-wrap{ align-items:flex-end; padding:0; }
      .nc{ width:100%; max-height:94dvh; border-radius:22px 22px 0 0; border-bottom:0; padding:18px 16px calc(18px + env(safe-area-inset-bottom, 0px)); }
      .nc-stage{ height:min(330px, 44dvh); }
      .nc-act button{ height:46px; }
      .nc-zoom input{ height:32px; }
    }`;

    function loadImg(src) {
        return new Promise(function (res, rej) {
            var img = new Image();
            if (/^https?:/i.test(src) && src.indexOf(location.origin) !== 0) img.crossOrigin = 'anonymous';
            img.onload = function () { res(img); }; img.onerror = function () { rej(new Error('couldn’t open that image')); };
            img.src = src;
        });
    }

    function open(src, o) {
        o = o || {};
        if (!document.getElementById('nc-css')) { var st = document.createElement('style'); st.id = 'nc-css'; st.textContent = css; document.head.appendChild(st); }
        return loadImg(src).then(function (img) {
            return new Promise(function (resolve) {
                var focus = o.mode === 'focus', ratio = o.ratio || 1;
                var wrap = document.createElement('div'); wrap.className = 'nc-wrap';
                wrap.innerHTML = '<div class="nc" role="dialog" aria-label="' + (o.title || 'Adjust photo') + '"><h3>' + (o.title || 'Adjust photo') + '</h3><p>' +
                    (focus ? 'Tap or drag to choose what stays in view. The previews show how it fits on a computer and a phone.' : 'Drag to move it, pinch or use the slider to zoom. What’s inside the frame is what people see.') + '</p>' +
                    '<div class="nc-stage"></div>' +
                    (focus ? '<div class="nc-prev"></div>' : '<div class="nc-zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M8 11h6M20 20l-4.5-4.5"/></svg><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M8 11h6M11 8v6M20 20l-4.5-4.5"/></svg></div>') +
                    '<div class="nc-act"><button type="button" class="ghost" data-k="reset">Reset</button><div><button type="button" data-k="cancel">Cancel</button><button type="button" class="ok" data-k="ok">Apply</button></div></div></div>';
                document.body.appendChild(wrap);
                var stage = wrap.querySelector('.nc-stage'), SW = stage.clientWidth, SH = stage.clientHeight;
                stage.appendChild(img);
                var W = img.naturalWidth, H = img.naturalHeight;
                function finish(v) { wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 180); document.removeEventListener('keydown', key, true); resolve(v); }
                function key(e) { if (e.key === 'Escape') { e.stopPropagation(); finish(null); } if (e.key === 'Enter') { e.preventDefault(); ok(); } }
                document.addEventListener('keydown', key, true);
                wrap.addEventListener('pointerdown', function (e) { if (e.target === wrap) finish(null); });

                if (focus) {
                    var fit = Math.min(SW / W, SH / H), dw = W * fit, dh = H * fit, ox0 = (SW - dw) / 2, oy0 = (SH - dh) / 2;
                    img.style.width = dw + 'px'; img.style.height = dh + 'px'; img.style.left = ox0 + 'px'; img.style.top = oy0 + 'px';
                    var p = (o.pos || '50% 50%').split(/\s+/).map(parseFloat), fx = isFinite(p[0]) ? p[0] : 50, fy = isFinite(p[1]) ? p[1] : 50;
                    var dot = document.createElement('span'); dot.className = 'nc-dot'; stage.appendChild(dot);
                    var prev = wrap.querySelector('.nc-prev');
                    prev.innerHTML = (o.previews || [['Computer', 0.8], ['Phone', 16 / 9]]).map(function (pv) {
                        var h = 96, w = Math.round(h * pv[1]); if (w > 180) { w = 180; h = Math.round(w / pv[1]); }
                        return '<figure><div class="box" style="width:' + w + 'px;height:' + h + 'px;border-radius:' + (pv[2] || 10) + 'px;background-image:url(\'' + img.src.replace(/'/g, '%27') + '\')"></div>' + pv[0] + '</figure>';
                    }).join('');
                    var boxes = prev.querySelectorAll('.box');
                    function paintF() { dot.style.left = (ox0 + dw * fx / 100) + 'px'; dot.style.top = (oy0 + dh * fy / 100) + 'px'; boxes.forEach(function (b) { b.style.backgroundPosition = fx.toFixed(1) + '% ' + fy.toFixed(1) + '%'; }); }
                    function setF(e) { var r = stage.getBoundingClientRect(); fx = Math.max(0, Math.min(100, (e.clientX - r.left - ox0) / dw * 100)); fy = Math.max(0, Math.min(100, (e.clientY - r.top - oy0) / dh * 100)); paintF(); }
                    stage.addEventListener('pointerdown', function (e) { stage.setPointerCapture(e.pointerId); setF(e); stage.onpointermove = setF; });
                    stage.addEventListener('pointerup', function () { stage.onpointermove = null; });
                    paintF();
                    var ok = function () { finish({ pos: fx.toFixed(1) + '% ' + fy.toFixed(1) + '%' }); };
                    wrap.querySelector('[data-k="reset"]').onclick = function () { fx = 50; fy = 50; paintF(); };
                    wrap.querySelector('[data-k="cancel"]').onclick = function () { finish(null); };
                    wrap.querySelector('[data-k="ok"]').onclick = ok;
                    return;
                }

                var maxW = SW - 48, maxH = SH - 40, FW = Math.min(maxW, maxH * ratio), FH = FW / ratio;
                var frame = document.createElement('div'); frame.className = 'nc-frame' + (o.round ? ' round' : ' soft');
                frame.style.width = FW + 'px'; frame.style.height = FH + 'px'; stage.appendChild(frame);
                var fl = (SW - FW) / 2, ft = (SH - FH) / 2, base = Math.max(FW / W, FH / H), z = 1, ox = 0, oy = 0;
                var slider = wrap.querySelector('input[type="range"]');
                function clamp() { var s = base * z; ox = Math.min(0, Math.max(FW - W * s, ox)); oy = Math.min(0, Math.max(FH - H * s, oy)); }
                function paint() { clamp(); var s = base * z; img.style.width = W + 'px'; img.style.height = H + 'px'; img.style.transform = 'translate(' + (fl + ox) + 'px,' + (ft + oy) + 'px) scale(' + s + ')'; slider.value = z; }
                function center() { var s = base * z; ox = (FW - W * s) / 2; oy = (FH - H * s) / 2; }
                function zoomAt(nz, cx, cy) {
                    nz = Math.max(1, Math.min(4, nz)); var s0 = base * z, s1 = base * nz;
                    var ix = (cx - fl - ox) / s0, iy = (cy - ft - oy) / s0;
                    z = nz; ox = cx - fl - ix * s1; oy = cy - ft - iy * s1; paint();
                }
                center(); paint();
                var pts = {}, last = null, pinch = null;
                stage.addEventListener('pointerdown', function (e) { stage.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; stage.classList.add('moving'); last = { x: e.clientX, y: e.clientY }; pinch = null; });
                stage.addEventListener('pointermove', function (e) {
                    if (!pts[e.pointerId]) return;
                    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
                    var ids = Object.keys(pts), r = stage.getBoundingClientRect();
                    if (ids.length >= 2) {
                        var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
                        if (pinch) zoomAt(pinch.z * d / pinch.d, mx, my); else pinch = { d: d, z: z };
                        return;
                    }
                    ox += e.clientX - last.x; oy += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; paint();
                });
                function up(e) { delete pts[e.pointerId]; pinch = null; var ids = Object.keys(pts); if (ids.length) last = pts[ids[0]]; else stage.classList.remove('moving'); }
                stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
                stage.addEventListener('wheel', function (e) { e.preventDefault(); var r = stage.getBoundingClientRect(); zoomAt(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
                slider.addEventListener('input', function () { zoomAt(+slider.value, fl + FW / 2, ft + FH / 2); });
                var ok = function () {
                    var s = base * z, sx = -ox / s, sy = -oy / s, sw = FW / s, sh = FH / s;
                    var outW = Math.min(o.size || 900, Math.round(sw)), outH = Math.round(outW / ratio);
                    var c = document.createElement('canvas'); c.width = Math.max(1, outW); c.height = Math.max(1, outH);
                    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
                    try { finish({ dataUrl: c.toDataURL('image/jpeg', 0.82) }); } catch (err) { finish({ error: 'That image is hosted on another site, so it can’t be adjusted here. Upload it instead.' }); }
                };
                wrap.querySelector('[data-k="reset"]').onclick = function () { z = 1; center(); paint(); };
                wrap.querySelector('[data-k="cancel"]').onclick = function () { finish(null); };
                wrap.querySelector('[data-k="ok"]').onclick = ok;
            });
        });
    }
    return { open: open };
})();

window.NEProfile = function (ctx) {
    'use strict';
    var slug = ctx.slug;
    var DRAFT = 'ne-profile-draft-' + slug;
    var PATH = 'profiles/' + slug + '.json';
    var esc = ctx.esc;

    var TONES = [['violet', '#a855f7'], ['rose', '#ff6b6b'], ['amber', '#ffb783'], ['green', '#10b981'], ['blue', '#60a5fa'], ['white', '#ede8dc']];
    var ICONS = ['style', 'military_tech', 'emoji_events', 'casino', 'swords', 'shield', 'local_fire_department', 'auto_stories', 'menu_book', 'github', 'dns', 'sports_esports', 'stadia_controller', 'music_note', 'mic', 'headphones', 'code', 'terminal', 'memory', 'sync_alt', 'skull', 'psychology', 'favorite', 'star', 'bolt', 'rocket_launch', 'extension', 'palette', 'brush', 'pets', 'forum', 'public', 'mail', 'link', 'apps', 'groups', 'videocam', 'photo_camera', 'local_cafe', 'arrow_forward', 'open_in_new'];

    var DEFAULTS = {
        tabletop: { v: 1, title: 'Profile', accent: 'violet', blocks: [
            { type: 'hero', layout: 'left', shape: 'round', image: '', eyebrow: 'Noctem Tabletop · Player', name: ctx.name() || 'Your name',
              bio: '', tags: [], buttons: [{ label: 'Browse decks', href: '/decks', style: 'main', icon: 'style' }] },
            { type: 'heading', title: 'Decks', icon: 'style', tag: 'public' },
            { type: 'decks', show: 'all', cols: 3 },
            { type: 'heading', title: 'Recent matches', icon: 'history', tag: '' },
            { type: 'matches' }
        ] }
    };
    var BLOCKS = {
        hero: { name: 'Intro', icon: 'person', blurb: 'Photo, name, bio, bubbles and buttons', make: function () { return { type: 'hero', layout: 'left', shape: 'portrait', image: '', eyebrow: 'Your title', name: ctx.name() || 'Your name', bio: '', tags: [], buttons: [] }; } },
        heading: { name: 'Section title', icon: 'title', blurb: 'A heading with a thin rule', make: function () { return { type: 'heading', title: 'New section', tag: '' }; } },
        feature: { name: 'Featured card', icon: 'featured_play_list', blurb: 'Big card with a cover image', make: function () { return { type: 'feature', image: '', title: 'Something big', text: '', chips: [], href: '', cta: 'Open', tone: 'violet' }; } },
        cards: { name: 'Card grid', icon: 'grid_view', blurb: '2 to 4 cards side by side', make: function () { return { type: 'cards', cols: 3, items: [{ icon: 'star', title: 'Card', text: '', chips: [], href: '' }] }; } },
        text: { name: 'Text', icon: 'notes', blurb: 'A paragraph or two in a panel', make: function () { return { type: 'text', title: '', text: 'Write something here.', center: false }; } },
        image: { name: 'Image', icon: 'image', blurb: 'A wide, tall or square picture', make: function () { return { type: 'image', image: '', caption: '', shape: 'wide' }; } },
        spacer: { name: 'Space', icon: 'height', blurb: 'Breathing room between blocks', make: function () { return { type: 'spacer', size: 'm' }; } },
        decks: { name: 'Decks', icon: 'style', blurb: 'Your public decks as art cards', make: function () { return { type: 'decks', show: 'all', cols: 3 }; } },
        matches: { name: 'Recent matches', icon: 'history', blurb: 'Your latest finished games from Rooms, ranked and casual', make: function () { return { type: 'matches' }; } },
        signature: { name: 'Signature card', icon: 'playing_cards', head: ['Signature card', 'playing_cards'], blurb: 'One card you love, in the printing you want', make: function () { return { type: 'signature', card: null, label: '', note: '', layout: 'left' }; } },
        commanders: { name: 'Top commanders', icon: 'military_tech', head: ['Top commanders', 'military_tech'], blurb: 'Your most played commanders and their win rates', make: function () { return { type: 'commanders', n: 3 }; } },
        rivals: { name: 'Rivals', icon: 'swords', head: ['Rivals', 'swords'], blurb: 'Up to 3 players you pick, with your record against each', make: function () { return { type: 'rivals', list: [] }; } }
    };

    var F = {
        hero: [
            { k: 'layout', t: 'seg', label: 'Layout', opts: [['left', 'Photo left'], ['right', 'Photo right'], ['center', 'Centered']] },
            { k: 'shape', t: 'seg', label: 'Photo shape', opts: [['portrait', 'Tall'], ['square', 'Square'], ['round', 'Round']] },
            { k: 'image', t: 'image', label: 'Photo' },
            { k: 'mc', t: 'text', label: 'Or use a Minecraft skin', ph: 'Minecraft username' },
            { k: 'eyebrow', t: 'text', label: 'Small title above your name' },
            { k: 'name', t: 'text', label: 'Name' },
            { k: 'bio', t: 'area', label: 'Bio' },
            { k: 'tags', t: 'list', label: 'Bubbles', add: 'Add bubble', make: function () { return { text: 'New bubble', color: 'violet' }; }, sum: function (x) { return x.text; },
              item: [{ k: 'text', t: 'text', label: 'Text' }, { k: 'color', t: 'tone', label: 'Dot color' }] },
            { k: 'buttons', t: 'list', label: 'Buttons', add: 'Add button', make: function () { return { label: 'New button', href: '', style: 'line', icon: '' }; }, sum: function (x) { return x.label; },
              item: [{ k: 'label', t: 'text', label: 'Label' }, { k: 'href', t: 'text', label: 'Link', ph: 'https://… or page.html' }, { k: 'style', t: 'seg', label: 'Style', opts: [['main', 'Glow'], ['line', 'Outline'], ['blood', 'Blood']] }, { k: 'icon', t: 'icon', label: 'Icon' }] }
        ],
        heading: [{ k: 'title', t: 'text', label: 'Title' }, { k: 'tag', t: 'text', label: 'Small label on the right' }, { k: 'icon', t: 'icon', label: 'Icon' }],
        feature: [
            { k: 'image', t: 'image', label: 'Cover image' },
            { k: 'title', t: 'text', label: 'Title' }, { k: 'text', t: 'area', label: 'Text' },
            { k: 'chips', t: 'list', label: 'Labels', add: 'Add label', make: function () { return { text: 'Label' }; }, sum: function (x) { return x.text; }, item: [{ k: 'text', t: 'text', label: 'Text' }, { k: 'color', t: 'tone', label: 'Color', none: true }] },
            { k: 'href', t: 'text', label: 'Link', ph: 'https://… or page.html' }, { k: 'cta', t: 'text', label: 'Link text' },
            { k: 'tone', t: 'seg', label: 'Glow', opts: [['rose', 'Blood'], ['violet', 'Violet']] }, { k: 'flip', t: 'check', label: 'Image on the right' }
        ],
        cards: [
            { k: 'cols', t: 'seg', label: 'Across', opts: [[2, '2'], [3, '3'], [4, '4']] },
            { k: 'items', t: 'list', label: 'Cards', add: 'Add card', make: function () { return { icon: 'star', title: 'Card', text: '', chips: [], href: '' }; }, sum: function (x) { return x.title; },
              item: [{ k: 'icon', t: 'icon', label: 'Icon' }, { k: 'tone', t: 'seg', label: 'Icon color', opts: [['', 'Violet'], ['rose', 'Blood'], ['amber', 'Amber']] }, { k: 'title', t: 'text', label: 'Title' }, { k: 'text', t: 'area', label: 'Text' },
                  { k: 'chips', t: 'list', label: 'Labels', add: 'Add label', make: function () { return { text: 'Label' }; }, sum: function (x) { return x.text; }, item: [{ k: 'text', t: 'text', label: 'Text' }] },
                  { k: 'href', t: 'text', label: 'Link', ph: 'https://… or page.html' }] }
        ],
        text: [{ k: 'title', t: 'text', label: 'Title' }, { k: 'text', t: 'area', label: 'Text' }, { k: 'center', t: 'check', label: 'Center it' }],
        image: [{ k: 'image', t: 'image', label: 'Image' }, { k: 'shape', t: 'seg', label: 'Shape', opts: [['wide', 'Wide'], ['tall', 'Tall'], ['square', 'Square']] }, { k: 'caption', t: 'text', label: 'Caption' }],
        spacer: [{ k: 'size', t: 'seg', label: 'Size', opts: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']] }],
        decks: [{ k: 'show', t: 'seg', label: 'Which decks', opts: [['all', 'All public'], ['favourites', 'Favorites only']] }, { k: 'cols', t: 'seg', label: 'Across', opts: [[2, '2'], [3, '3'], [4, '4']] }, { k: 'secs', t: 'seg', label: 'Match your Decks page: sections, pins, tile colors and foil', opts: [['on', 'Match it'], ['off', 'Plain grid']] }, { k: 'view', t: 'seg', label: 'Default view for visitors (they can switch for themselves)', opts: [['cards', 'Cards'], ['list', 'List']] }, { k: 'deckpick', t: 'decks', label: 'Public and favorite decks' }],
        signature: [{ k: 'card', t: 'sigcard', label: 'Card' }, { k: 'label', t: 'text', label: 'Small title above the name', ph: 'My signature card' }, { k: 'note', t: 'area', label: 'Why this card (optional)' }, { k: 'place', t: 'seg', label: 'Where it shows', opts: [['own', 'Its own section'], ['decks', 'In my decks grid']] }, { k: 'layout', t: 'seg', label: 'Card side (own section)', opts: [['left', 'Left'], ['right', 'Right']] }],
        commanders: [{ k: 'n', t: 'seg', label: 'How many', opts: [[3, 'Top 3'], [5, 'Top 5']] }],
        rivals: [{ k: 'list', t: 'rivals', label: 'Your rivals' }],
        matches: [{ k: 'mode', t: 'seg', label: 'Opens on (visitors can switch)', opts: [['all', 'All games'], ['ranked', 'Ranked'], ['casual', 'Casual']] }, { k: 'n', t: 'seg', label: 'Games shown before "Show more"', opts: [[10, '10'], [5, '5']] }]
    };

    var css = `
    #pfS{ position:fixed; inset:0; z-index:66; display:flex; flex-direction:column; background:var(--bg); color:var(--text); font-family:Inter,sans-serif; animation:pfIn .3s cubic-bezier(.22,1,.36,1) both; }
    #pfS.out{ animation:pfOut .22s ease both; }
    @keyframes pfIn{ from{ opacity:0; transform:scale(.985); } } @keyframes pfOut{ to{ opacity:0; transform:scale(.985); } }
    #pfS .ms, .pf-bgf .ms:not(.ms-cost){ font-family:'Material Symbols Outlined'; font-size:20px; line-height:1; font-weight:normal; font-style:normal; letter-spacing:normal; text-transform:none; white-space:nowrap; direction:ltr; -webkit-font-smoothing:antialiased; display:inline-block; }
    .pf-bar{ display:flex; align-items:center; gap:10px; padding:10px 14px; border-bottom:1px solid var(--line); background:var(--rail); flex:none; }
    .pf-x{ width:38px; height:38px; border-radius:11px; display:flex; align-items:center; justify-content:center; background:none; border:1px solid var(--line); color:var(--dim); cursor:pointer; }
    .pf-x:hover{ color:var(--title); border-color:var(--accent); }
    .pf-t{ min-width:0; flex:1; display:flex; align-items:center; } .pf-t b{ display:block; font-size:14px; color:var(--title); letter-spacing:.08em; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pf-t a{ font-size:12px; color:var(--dim); text-decoration:none; } .pf-t a:hover{ color:var(--soft); }
    .pf-st{ font-size:12px; color:var(--dim); display:inline-flex; align-items:center; gap:6px; white-space:nowrap; }
    .pf-st i{ width:8px; height:8px; flex:none; border-radius:50%; background:var(--faint); } .pf-st.dirty i{ background:#ffb783; box-shadow:0 0 8px #ffb783; } .pf-st.live i{ background:#10b981; box-shadow:0 0 8px #10b981; }
    .pf-seg{ display:inline-flex; padding:3px; border-radius:11px; border:1px solid var(--line); background:var(--input); gap:2px; }
    .pf-seg button{ border:0; background:none; color:var(--dim); font:600 12px Inter,sans-serif; padding:7px 11px; border-radius:8px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; white-space:nowrap; }
    .pf-seg button.on{ background:var(--panel); color:var(--title); box-shadow:0 1px 0 rgba(255,255,255,.04), 0 2px 8px rgba(0,0,0,.25); }
    .pf-seg .ms{ font-size:17px; }
    .pf-main{ flex:1; min-height:0; display:grid; grid-template-columns:400px minmax(0,1fr); }
    .pf-side{ min-height:0; overflow-x:hidden; overflow-y:auto; border-right:1px solid var(--line); background:var(--rail); padding:16px 14px 90px; }
    .pf-view{ min-height:0; position:relative; overflow:hidden; display:flex; align-items:flex-start; justify-content:center; background:radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 60%), var(--bg); }
    .pf-frame{ position:absolute; top:18px; left:50%; transform-origin:top center; border-radius:14px; overflow:hidden; background:#020203; border:1px solid var(--line); box-shadow:0 30px 80px rgba(0,0,0,.5); transition:width .35s cubic-bezier(.22,1,.36,1), border-radius .35s; }
    .pf-frame.phone{ border-radius:34px; border:8px solid #18161c; }
    .pf-frame iframe{ display:block; width:100%; height:100%; border:0; background:#020203; }
    .pf-h{ font-size:11px; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--faint); margin:18px 4px 10px; display:flex; align-items:center; justify-content:space-between; }
    .pf-h:first-child{ margin-top:2px; }
    .pf-tones{ display:flex; gap:8px; padding:0 4px; }
    .pf-tone{ width:28px; height:28px; border-radius:50%; border:2px solid transparent; cursor:pointer; box-shadow:inset 0 0 0 2px var(--rail); padding:0; }
    .pf-tone.on{ border-color:var(--title); }
    .pf-wheel{ position:relative; overflow:hidden; background:conic-gradient(#ff4d4d, #ffb84d, #f5ff4d, #4dff88, #4dd2ff, #6b4dff, #e04dff, #ff4d4d) !important; }
    .pf-wheel::after{ content:''; position:absolute; inset:7px; border-radius:50%; background:var(--pick, transparent); transition:background .2s; }
    .pf-pk{ position:fixed; z-index:80; width:272px; padding:16px; border-radius:18px; background:var(--panel); border:1px solid var(--line); box-shadow:0 24px 60px rgba(0,0,0,.55); animation:pkIn .2s cubic-bezier(.22,1,.36,1) both; touch-action:none; }
    .pf-pk.out{ animation:pkOut .15s ease both; }
    @keyframes pkIn{ from{ opacity:0; transform:translateY(6px) scale(.97); } } @keyframes pkOut{ to{ opacity:0; transform:scale(.97); } }
    .pf-pk.sheet{ left:0; right:0; bottom:0; width:auto; border-radius:22px 22px 0 0; padding:20px 20px calc(20px + env(safe-area-inset-bottom)); animation-name:pkUp; }
    @keyframes pkUp{ from{ transform:translateY(100%); } }
    .pf-pk-wheel{ position:relative; width:100%; max-width:240px; aspect-ratio:1; margin:0 auto; border-radius:50%; cursor:crosshair; touch-action:none;
      background:radial-gradient(circle closest-side, #fff, rgba(255,255,255,0) 100%), conic-gradient(from 90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); box-shadow:0 0 0 1px var(--line), 0 10px 30px rgba(0,0,0,.35); }
    .pf-pk-dark{ position:absolute; inset:0; border-radius:50%; background:#000; pointer-events:none; }
    .pf-pk-dot{ position:absolute; width:22px; height:22px; margin:-11px 0 0 -11px; border-radius:50%; border:3px solid #fff; box-shadow:0 0 0 1px rgba(0,0,0,.4), 0 4px 10px rgba(0,0,0,.4); pointer-events:none; }
    .pf-pk-val{ position:relative; height:18px; margin:18px 4px 0; border-radius:99px; cursor:pointer; touch-action:none; box-shadow:inset 0 0 0 1px rgba(255,255,255,.08); }
    .pf-pk-knob{ position:absolute; top:50%; width:22px; height:22px; margin:-11px 0 0 -11px; border-radius:50%; border:3px solid #fff; box-shadow:0 0 0 1px rgba(0,0,0,.4), 0 4px 10px rgba(0,0,0,.4); pointer-events:none; }
    .pf-pk-row{ display:flex; align-items:center; gap:8px; margin-top:16px; }
    .pf-pk-sw{ width:38px; height:38px; flex:none; border-radius:10px; box-shadow:inset 0 0 0 1px rgba(255,255,255,.12); }
    .pf-pk-hex{ flex:1; min-width:0; font-family:ui-monospace, Menlo, monospace !important; text-transform:uppercase; }
    .pf-pk-ok{ flex:none; }
    .pf-pk-recent{ display:flex; flex-wrap:wrap; gap:8px; margin-top:14px; }
    .pf-pk-recent button{ width:26px; height:26px; border-radius:50%; border:0; cursor:pointer; box-shadow:inset 0 0 0 1px rgba(255,255,255,.15); }
    .pf-fr{ position:absolute; inset:0; z-index:5; display:flex; flex-direction:column; justify-content:flex-end; pointer-events:none; }
    .pf-frdrag{ position:absolute; inset:0; cursor:grab; pointer-events:auto; touch-action:none; box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--title) 40%,transparent); border-radius:6px; }
    .pf-fr.drag .pf-frdrag{ cursor:grabbing; }
    .pf-frhint{ flex-basis:100%; display:flex; align-items:center; justify-content:center; gap:8px; margin:0; color:var(--dim); font:500 12.5px Inter,sans-serif; } .pf-frhint .ms{ font-size:17px; }
    .pf-frbar{ position:relative; pointer-events:auto; margin:0 auto 18px; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:10px 14px; padding:10px 12px; border-radius:16px; background:rgba(14,12,24,.94); border:1px solid var(--line); box-shadow:0 18px 50px rgba(0,0,0,.6); max-width:calc(100% - 24px); }
    .pf-frzoom{ display:flex; align-items:center; gap:8px; color:var(--dim); } .pf-frzoom input{ width:170px; accent-color:var(--title, #ede8dc); }
    .pf-frbtns{ display:flex; gap:8px; } .pf-frbtns .btn{ height:38px; padding:0 14px; }
    .pf-frsoft{ flex-basis:100%; display:flex; align-items:center; justify-content:center; gap:6px; margin:0; color:#ffb783; font-size:12px; } .pf-frsoft[hidden]{ display:none; } .pf-frsoft .ms{ font-size:16px; }
    #pfS.framing .pf-side, #pfS.framing .pf-bar, #pfS.browsing .pf-side, #pfS.browsing .pf-bar{ pointer-events:none; opacity:.45; }
    .pf-cb{ position:absolute; inset:0; z-index:6; display:flex; padding:14px; background:rgba(5,4,10,.72); backdrop-filter:blur(6px); }
    .pf-cbin{ flex:1; min-height:0; display:flex; flex-direction:column; gap:12px; padding:16px 18px 0; border-radius:18px; background:var(--rail); border:1px solid var(--line); box-shadow:0 30px 80px rgba(0,0,0,.6); }
    .pf-cbhead{ display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .pf-cbhead > div{ display:flex; flex-direction:column; gap:2px; min-width:0; } .pf-cbhead b{ font:800 18px Montserrat,Inter,sans-serif; color:var(--title); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .pf-cbhead small{ font-size:12.5px; color:var(--dim); }
    .pf-cbtools{ display:flex; flex-wrap:wrap; gap:10px; align-items:center; } .pf-cbf{ flex:1; min-width:200px; } .pf-cbq{ flex:1; min-width:240px; } .pf-cbq .btn{ gap:6px; padding:0 14px; }
    .pf-cbtags{ display:flex; flex-wrap:wrap; gap:6px; }
    .pf-cbtags button{ border:1px solid var(--line); background:var(--input); color:var(--dim); border-radius:99px; padding:6px 12px; font:600 12px Inter,sans-serif; cursor:pointer; } .pf-cbtags button em{ font-style:normal; color:var(--faint); margin-left:2px; }
    .pf-cbtags button.on{ background:var(--panel); color:var(--title); border-color:var(--title); }
    .pf-cbmsg{ margin:30px 0; text-align:center; color:var(--dim); font-size:14px; }
    .pf-cbgrid{ flex:1; min-height:0; overflow-y:auto; display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:18px 14px; align-content:start; padding:4px 4px 18px; }
    .pf-cbc{ display:flex; flex-direction:column; gap:4px; padding:0; border:0; background:none; text-align:left; cursor:pointer; color:var(--text); min-width:0; }
    .pf-cbimg{ position:relative; display:block; border-radius:4.6%/3.3%; overflow:hidden; aspect-ratio:63/88; background:#0b0a12; outline:2px solid transparent; outline-offset:2px; transition:transform .18s, outline-color .18s; margin-bottom:4px; }
    .pf-cbimg img{ width:100%; height:100%; object-fit:cover; display:block; }
    .pf-cbc:hover .pf-cbimg, .pf-cbc:focus-visible .pf-cbimg{ transform:translateY(-3px); outline-color:var(--soft); }
    .pf-cbc.on .pf-cbimg{ outline-color:var(--title); }
    .pf-cbimg em{ position:absolute; left:8px; top:8px; font:700 10.5px Inter,sans-serif; font-style:normal; color:#0b0815; background:var(--title); padding:3px 8px; border-radius:99px; }
    .pf-cbc b{ font-size:13px; color:var(--title); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .pf-cbc small{ font-size:11.5px; color:var(--dim); }
    .pf-cbt{ display:flex; flex-wrap:wrap; gap:4px; margin-top:2px; } .pf-cbt i{ font-style:normal; font:600 10px Inter,sans-serif; color:var(--soft); border:1px solid var(--line); border-radius:99px; padding:1px 7px; }
    @media (max-width:899px){ .pf-cb{ padding:8px; } .pf-cbgrid{ grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); } }
    .pf-stabs{ display:flex; gap:4px; padding:4px; margin:0 0 6px; border-radius:12px; background:var(--input); border:1px solid var(--line); position:sticky; top:-16px; z-index:3; }
    .pf-stabs button{ flex:1; min-width:0; padding-left:4px !important; padding-right:4px !important; display:inline-flex; align-items:center; justify-content:center; gap:7px; border:0; background:none; color:var(--dim); font:600 13px Inter,sans-serif; padding:9px 10px; border-radius:9px; cursor:pointer; }
    .pf-stabs button .ms{ font-size:18px; }
    .pf-stabs button.on{ background:var(--panel); color:var(--title); box-shadow:0 1px 0 rgba(255,255,255,.04), 0 2px 8px rgba(0,0,0,.25); }
    #pfS i.ms.ms-cost, .pf-bgf i.ms.ms-cost{ font-family:'Mana'; display:inline-flex; align-items:center; justify-content:center; width:1.3em; height:1.3em; line-height:1; letter-spacing:0; }
    .pf-lk{ display:flex; flex-direction:column; gap:12px; }
    .pf-manas{ display:flex; gap:8px; flex-wrap:wrap; }
    .pf-manas button{ width:44px; height:44px; border-radius:12px; border:1px solid var(--line); background:var(--input); display:grid; place-items:center; cursor:pointer; padding:0; transition:border-color .15s, background .15s, transform .15s; }
    .pf-manas button i{ opacity:.38; filter:grayscale(.85); transition:opacity .15s, filter .15s; }
    .pf-manas button[aria-pressed="true"]{ border-color:var(--title); background:var(--panel); }
    .pf-manas button[aria-pressed="true"] i{ opacity:1; filter:none; }
    .pf-manas button:hover i{ opacity:.8; }
    .pf-lk .pf-f{ margin:0; } .pf-lk .pf-f label b{ color:var(--title); font-weight:700; margin-left:4px; }
    .pf-warn{ display:flex; gap:8px; align-items:center; margin:0; color:#ffb783; font-size:12.5px; } .pf-warn .ms{ font-size:17px; }
    .pf-sub{ margin:10px 4px 0; color:var(--faint); font-size:12.5px; line-height:1.45; }
    .pf-tone[disabled]{ opacity:.35; cursor:not-allowed; }
    .pf-bgthumb{ position:relative; aspect-ratio:2/1; border-radius:12px; overflow:hidden; border:1px solid var(--line); background:#050507; }
    .pf-bgthumb i{ position:absolute; inset:0; background-size:cover; background-repeat:no-repeat; }
    .pf-bgthumb span{ position:absolute; left:8px; bottom:8px; max-width:calc(100% - 16px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font:600 11.5px Inter,sans-serif; color:#fff; padding:4px 8px; border-radius:7px; background:rgba(0,0,0,.6); }
    .pf-bgrow{ display:grid !important; grid-template-columns:1fr 1fr; gap:8px; margin:0 !important; }
    .pf-bgrow .btn{ min-width:0; overflow:hidden; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:9px 8px; font-size:12.5px; white-space:nowrap; } .pf-bgrow .btn .ms{ font-size:17px; }
    .pf-bgrow .btn.danger{ color:#ff8a8a; }
    .pf-bgsrc{ display:grid; grid-template-columns:1fr 1fr; width:100%; box-sizing:border-box; } .pf-bgsrc button{ justify-content:center; }
    .pf-bggrid{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
    .pf-bggrid button{ position:relative; aspect-ratio:4/3; border-radius:10px; overflow:hidden; border:1px solid var(--line); background:#050507; padding:0; cursor:pointer; }
    .pf-bggrid button:hover, .pf-bggrid button:focus-visible{ border-color:var(--title); }
    .pf-bggrid i{ position:absolute; inset:0; background-size:cover; background-position:center; }
    .pf-bggrid span{ position:absolute; left:0; right:0; bottom:0; padding:14px 7px 6px; font:600 11px/1.2 Inter,sans-serif; color:#fff; text-align:left; background:linear-gradient(0deg,rgba(0,0,0,.85),transparent); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pf-bgq{ display:flex; gap:8px; } .pf-bgq .pf-in{ flex:1; min-width:0; } .pf-bgq .btn{ padding:0 12px; display:inline-flex; align-items:center; }
    .pf-bgf .modal{ width:min(720px,calc(100vw - 24px)); max-width:none; }
    .pf-bgf .pf-seg{ margin:4px 0 14px; }
    .pf-bgstage{ display:grid; place-items:center; background:#050507; border-radius:14px; padding:14px; border:1px solid var(--line, #2a2635); }
    .pf-bgframe{ position:relative; width:100%; aspect-ratio:2/1; overflow:hidden; border-radius:10px; cursor:grab; touch-action:none; user-select:none; background:#020203; }
    .pf-bgframe.m{ width:auto; height:min(52vh,420px); aspect-ratio:9/16; }
    .pf-bgframe.drag{ cursor:grabbing; }
    .pf-bgframe i{ position:absolute; inset:0; background-size:cover; background-repeat:no-repeat; opacity:.92; pointer-events:none; }
    .pf-bgframe::after{ content:''; position:absolute; inset:0; pointer-events:none; background:linear-gradient(180deg,rgba(2,2,3,.55) 0%,rgba(2,2,3,0) 18%,rgba(2,2,3,0) 62%,rgba(2,2,3,.97) 92%); }
    .pf-bgcut{ position:absolute; left:0; right:0; top:56%; border-top:1px dashed rgba(255,255,255,.35); pointer-events:none; z-index:2; text-decoration:none; }
    .pf-bgcut span{ position:absolute; right:8px; top:4px; font:600 10.5px Inter,sans-serif; color:rgba(255,255,255,.6); letter-spacing:.02em; }
    .pf-bgframe.m .pf-bgcut{ display:none; }
    .pf-bgframe.m::after{ background:linear-gradient(180deg,rgba(2,2,3,.5) 0%,rgba(2,2,3,0) 14%,rgba(2,2,3,0) 62%,rgba(2,2,3,.97) 88%); }
    .pf-bgframe b{ position:absolute; inset:0; pointer-events:none; background:linear-gradient(90deg,rgba(2,2,3,.88) 0%,rgba(2,2,3,.8) 40%,rgba(2,2,3,.5) 60%,rgba(2,2,3,.14) 80%,rgba(2,2,3,.04) 100%); }
    .pf-bgframe.m b{ background:linear-gradient(0deg,rgba(2,2,3,.86) 0%,rgba(2,2,3,.72) 45%,rgba(2,2,3,.3) 80%,rgba(2,2,3,.5) 100%); }
    .pf-bgghost{ position:absolute; left:9%; top:30%; width:36%; display:flex; flex-direction:column; gap:8px; pointer-events:none; }
    .pf-bgframe.m .pf-bgghost{ left:10%; top:52%; width:70%; }
    .pf-bgl--left.pf-bgl--img .pf-bgghost{ left:38%; width:40%; } .pf-bgl--right .pf-bgghost{ left:9%; } .pf-bgl--center .pf-bgghost{ left:25%; width:50%; align-items:center; }
    .pf-bgl--left.pf-bgl--img .pf-bgframe:not(.m) b{ background:linear-gradient(90deg,rgba(2,2,3,.88) 0%,rgba(2,2,3,.85) 50%,rgba(2,2,3,.62) 74%,rgba(2,2,3,.22) 90%,rgba(2,2,3,.08) 100%); }
    .pf-bgl--right.pf-bgl--img .pf-bgframe:not(.m) b{ background:linear-gradient(90deg,rgba(2,2,3,.88) 0%,rgba(2,2,3,.85) 50%,rgba(2,2,3,.62) 74%,rgba(2,2,3,.22) 90%,rgba(2,2,3,.08) 100%); }
    .pf-bgl--center .pf-bgframe:not(.m) b{ background:linear-gradient(90deg,rgba(2,2,3,.25) 0%,rgba(2,2,3,.78) 25%,rgba(2,2,3,.86) 50%,rgba(2,2,3,.78) 75%,rgba(2,2,3,.25) 100%); }
    .pf-bgghost s{ display:block; height:10px; border-radius:5px; background:rgba(255,255,255,.22); } .pf-bgghost s:nth-child(2){ height:18px; width:80%; background:rgba(255,255,255,.4); } .pf-bgghost s:nth-child(3){ width:60%; }
    .pf-bgsoft{ display:flex; align-items:center; gap:8px; margin:6px 2px 0; color:#ffb783; font-size:12.5px; } .pf-bgsoft[hidden]{ display:none; } .pf-bgsoft .ms{ font-size:17px; }
    .pf-bgzoom{ display:flex; align-items:center; gap:10px; margin:14px 2px 4px; color:var(--dim); } .pf-bgzoom input{ flex:1; accent-color:var(--title, #ede8dc); }
    .pf-cf{ display:flex; flex-direction:column; gap:10px; margin:0 0 14px; }
    .pf-cfl{ font-size:12px; font-weight:600; color:var(--dim); } .pf-cfl em{ font-style:normal; color:var(--faint); margin-left:6px; }
    .pf-q{ flex:1; min-width:0; height:40px; border-radius:10px; border:1px solid var(--line); background:var(--input); color:var(--title); padding:0 12px; font:500 13.5px Inter,sans-serif; }
    .pf-q:focus{ outline:none; border-color:var(--title); }
    .pf-sigpick{ display:flex; gap:12px; align-items:flex-start; }
    .pf-sigpick img{ width:88px; aspect-ratio:63/88; border-radius:5px; object-fit:cover; flex:none; box-shadow:0 6px 18px rgba(0,0,0,.4); }
    .pf-sigpick > div{ display:flex; flex-direction:column; gap:4px; min-width:0; } .pf-sigpick b{ color:var(--title); font-size:14px; } .pf-sigpick small{ color:var(--dim); font-size:12px; } .pf-sigpick .pf-seg{ margin-top:8px; align-self:flex-start; }
    .pf-siggrid{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; max-height:420px; overflow-y:auto; padding:2px; }
    .pf-siggrid button{ position:relative; padding:0; border:2px solid transparent; border-radius:8px; background:none; cursor:pointer; overflow:hidden; }
    .pf-siggrid button.on, .pf-siggrid button:hover, .pf-siggrid button:focus-visible{ border-color:var(--title); }
    .pf-siggrid img{ display:block; width:100%; aspect-ratio:63/88; object-fit:cover; }
    .pf-siggrid span{ position:absolute; left:4px; bottom:4px; font:700 10px Inter,sans-serif; color:#fff; background:rgba(0,0,0,.7); padding:2px 5px; border-radius:4px; }
    .pf-rvlist{ display:flex; flex-wrap:wrap; gap:6px; }
    .pf-rvchip{ display:inline-flex; align-items:center; gap:4px; padding:5px 6px 5px 11px; border-radius:99px; background:var(--panel); border:1px solid var(--line); color:var(--title); font:600 12.5px Inter,sans-serif; }
    .pf-rvchip button{ border:0; background:none; color:var(--dim); cursor:pointer; padding:2px; display:grid; place-items:center; } .pf-rvchip button .ms{ font-size:16px; }
    .pf-rvpick{ display:flex; flex-direction:column; gap:6px; }
    .pf-rvpick button{ display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:10px; border:1px solid var(--line); background:var(--input); cursor:pointer; text-align:left; color:var(--text); }
    .pf-rvpick button:hover{ border-color:var(--title); }
    .pf-rvpick i{ width:30px; height:30px; border-radius:50%; flex:none; display:grid; place-items:center; background:#151324 center/cover; font:700 12px Inter,sans-serif; font-style:normal; color:var(--soft); }
    .pf-rvpick span{ display:flex; flex-direction:column; min-width:0; } .pf-rvpick b{ font-size:13px; color:var(--title); } .pf-rvpick small{ font-size:11.5px; color:var(--dim); }
    .pf-pvas{ display:flex; width:100%; box-sizing:border-box; } .pf-pvas button{ flex:1; justify-content:center; }
    .pf-pvlist{ display:flex; flex-direction:column; gap:8px; }
    .pf-pvrow{ display:flex; flex-direction:column; gap:10px; padding:12px; border-radius:12px; border:1px solid var(--line); background:var(--panel); }
    .pf-pvl{ display:flex; align-items:center; gap:10px; min-width:0; } .pf-pvl > span:last-child{ display:flex; flex-direction:column; min-width:0; }
    .pf-pvl b{ font-size:13.5px; color:var(--title); } .pf-pvl small{ font-size:12px; color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pf-pvseg{ display:flex; width:100%; box-sizing:border-box; } .pf-pvseg button{ flex:1; justify-content:center; }
    .pf-pvfix{ display:inline-flex; align-items:center; gap:6px; font-size:12px; color:var(--faint); } .pf-pvfix .ms{ font-size:16px; }
    .pf-pvinfo{ display:flex; gap:10px; align-items:flex-start; margin-top:14px; font-size:12.5px; line-height:1.5; color:var(--dim); } .pf-pvinfo .ms{ font-size:18px; color:var(--soft); flex:none; }
    .pf-hcprev{ background:none !important; display:flex; justify-content:center; padding:6px 0 2px; font-size:16px; }
    .pf-hcprev .pfs-hc{ width:100%; max-width:300px; }
    .pf-lk .pf-f label{ display:block; margin-bottom:6px; }
    .pf-tone.none{ background:repeating-linear-gradient(45deg, var(--line) 0 3px, transparent 3px 6px) !important; }
    .pf-blk{ border:1px solid var(--line); border-radius:14px; background:var(--panel); margin-bottom:8px; overflow:hidden; transition:border-color .2s, box-shadow .2s; }
    .pf-blk.open{ border-color:color-mix(in srgb, var(--accent) 55%, var(--line)); box-shadow:0 10px 30px rgba(0,0,0,.25); }
    .pf-blk.drag{ opacity:.5; }
    .pf-row{ display:flex; align-items:center; gap:10px; padding:10px 8px 10px 6px; cursor:pointer; user-select:none; }
    .pf-grip{ color:var(--faint); cursor:grab; padding:4px; touch-action:none; } .pf-grip .ms{ font-size:18px; }
    .pf-ic{ width:32px; height:32px; flex:none; border-radius:9px; display:flex; align-items:center; justify-content:center; background:color-mix(in srgb, var(--accent) 14%, transparent); color:var(--soft); }
    .pf-ic .ms{ font-size:18px; }
    .pf-lab{ flex:1; min-width:0; } .pf-lab b{ display:block; font-size:13px; color:var(--title); } .pf-lab small{ display:block; font-size:11.5px; color:var(--dim); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-top:1px; }
    .pf-mini{ width:30px; height:30px; border-radius:8px; border:0; background:none; color:var(--faint); cursor:pointer; display:flex; align-items:center; justify-content:center; flex:none; }
    .pf-mini:hover{ color:var(--title); background:color-mix(in srgb, var(--text) 7%, transparent); }
    .pf-mini .ms{ font-size:18px; }
    .pf-mini.danger:hover{ color:#ff8a80; }
    .pf-mini.on{ color:var(--soft); } .pf-mini.fav{ color:#ffc44d; }
    .pf-body{ padding:4px 14px 16px; border-top:1px solid var(--line); }
    .pf-f{ margin-top:14px; } .pf-f > label{ display:block; font-size:11.5px; font-weight:600; color:var(--dim); margin-bottom:6px; }
    .pf-in{ width:100%; background:var(--input); border:1px solid var(--line); border-radius:10px; padding:10px 12px; color:var(--title); font:14px Inter,sans-serif; outline:none; transition:border-color .2s; }
    .pf-in:focus{ border-color:var(--accent); } textarea.pf-in{ min-height:110px; resize:vertical; line-height:1.55; }
    .pf-f .pf-seg{ display:flex; } .pf-f .pf-seg button{ flex:1; justify-content:center; }
    .pf-check{ display:flex; align-items:center; gap:10px; font-size:13px; color:var(--text); cursor:pointer; }
    .pf-check input{ width:18px; height:18px; accent-color:var(--accent); }
    .pf-img{ display:flex; gap:12px; align-items:center; }
    .pf-thumb{ width:64px; height:64px; flex:none; border-radius:12px; background:var(--input) center / cover no-repeat; border:1px solid var(--line); display:flex; align-items:center; justify-content:center; color:var(--faint); }
    .pf-img-b{ display:flex; flex-wrap:wrap; gap:6px; } .pf-img-b .btn{ padding:7px 12px; font-size:12px; }
    .pf-list{ border:1px solid var(--line); border-radius:12px; overflow:hidden; }
    .pf-li{ border-bottom:1px solid var(--line); } .pf-li:last-child{ border-bottom:0; }
    .pf-li-h{ display:flex; align-items:center; gap:6px; padding:6px 6px 6px 12px; font-size:13px; color:var(--text); cursor:pointer; }
    .pf-li-h span{ flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .pf-li-b{ padding:0 12px 12px; background:color-mix(in srgb, var(--input) 60%, transparent); }
    .pf-add{ display:flex; align-items:center; justify-content:center; gap:6px; width:100%; padding:10px; border:0; border-top:1px solid var(--line); background:none; color:var(--soft); font:600 12.5px Inter,sans-serif; cursor:pointer; }
    .pf-list:empty + .pf-add, .pf-add.solo{ border:1px dashed var(--line); border-radius:12px; }
    .pf-add:hover{ background:color-mix(in srgb, var(--accent) 8%, transparent); }
    .pf-icons{ display:grid; grid-template-columns:repeat(auto-fill, minmax(38px, 1fr)); gap:4px; max-height:170px; overflow-y:auto; padding:6px; border:1px solid var(--line); border-radius:12px; background:var(--input); }
    .pf-icons button{ height:38px; border-radius:9px; border:1px solid transparent; background:none; color:var(--dim); cursor:pointer; display:flex; align-items:center; justify-content:center; }
    .pf-icons button:hover{ color:var(--title); background:color-mix(in srgb, var(--text) 7%, transparent); }
    .pf-icons button.on{ color:var(--title); border-color:var(--accent); background:color-mix(in srgb, var(--accent) 14%, transparent); }
    .pf-icons svg{ width:18px; height:18px; }
    .pf-new{ display:flex; align-items:center; justify-content:center; gap:8px; width:100%; margin-top:6px; padding:14px; border-radius:14px; border:1px dashed color-mix(in srgb, var(--accent) 45%, var(--line)); background:none; color:var(--soft); font:600 13px Inter,sans-serif; cursor:pointer; transition:background .2s; }
    .pf-new:hover{ background:color-mix(in srgb, var(--accent) 8%, transparent); }
    .pf-pick{ display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px; }
    .pf-pick button{ text-align:left; padding:12px; border-radius:12px; border:1px solid var(--line); background:var(--panel); color:var(--text); cursor:pointer; transition:border-color .2s, transform .15s; font-family:inherit; }
    .pf-pick button:hover{ border-color:var(--accent); transform:translateY(-1px); }
    .pf-pick b{ display:flex; align-items:center; gap:8px; font-size:13px; color:var(--title); } .pf-pick small{ display:block; margin-top:4px; font-size:11.5px; color:var(--dim); line-height:1.4; }
    .pf-pick .ms{ color:var(--soft); font-size:18px; }
    .pf-gh{ margin:12px 4px 0; padding:14px; border:1px solid var(--line); border-radius:14px; background:var(--panel); font-size:13px; color:var(--dim); line-height:1.55; }
    .pf-gh b{ color:var(--title); }
    .pf-gh .row{ display:flex; gap:8px; margin-top:10px; }
    .pf-tabs{ display:none; }
    @media (max-width: 899px){
      .pf-main{ grid-template-columns:1fr; }
      .pf-side, .pf-view{ grid-row:1; grid-column:1; }
      #pfS:not(.show-view) .pf-view{ visibility:hidden; }
      #pfS.show-view .pf-side{ visibility:hidden; }
      .pf-side{ border-right:0; padding-bottom:120px; }
      .pf-tabs{ display:flex; position:absolute; left:50%; bottom:calc(16px + env(safe-area-inset-bottom)); transform:translateX(-50%); z-index:3; box-shadow:0 12px 30px rgba(0,0,0,.5); }
      .pf-st span, .pf-dev{ display:none !important; }
      .pf-bar .pub-l{ display:none; }
      .pf-bar{ gap:8px; padding:max(10px, env(safe-area-inset-top, 0px)) 12px 10px; }
      .pf-x{ width:42px; height:42px; flex:none; }
      .pf-bar .pf-seg button{ padding:9px 11px; }
      .pf-side{ padding-left:12px; padding-right:12px; overscroll-behavior:contain; }
      .pf-in{ font-size:16px; padding:12px; }
      .pf-row{ padding:8px 4px 8px 2px; gap:8px; min-height:56px; }
      .pf-grip{ padding:10px 6px; }
      .pf-mini{ width:40px; height:40px; }
      .pf-tones{ gap:10px; flex-wrap:wrap; }
      .pf-tone{ width:36px; height:36px; }
      .pf-wheel::after{ inset:9px; }
      .pf-f .pf-seg button{ padding:11px 8px; font-size:13px; }
      .pf-li-h{ min-height:48px; padding-left:14px; }
      .pf-add{ padding:14px; font-size:13px; }
      .pf-icons{ grid-template-columns:repeat(auto-fill, minmax(44px, 1fr)); max-height:200px; }
      .pf-icons button{ height:44px; }
      .pf-img-b .btn{ padding:0 14px; height:40px; font-size:13px; }
      .pf-check{ min-height:44px; }
      .pf-check input{ width:22px; height:22px; }
      .pf-new{ padding:16px; }
      .pf-pick button{ padding:14px 12px; }
      .pf-tabs button{ padding:11px 16px; font-size:13px; }
      .pf-pk-recent button{ width:34px; height:34px; }
      .pf-pk-val{ height:24px; }
      .pf-pk .btn{ height:44px; }
      .pf-view{ padding-bottom:env(safe-area-inset-bottom, 0px); }
    }
    @media (any-hover:none){ .pf-pick button:hover{ transform:none; } }`;

    var stab = (function () { try { var t = localStorage.getItem('ne.pfstab'); return ['look', 'hover', 'privacy'].indexOf(t) >= 0 ? t : 'blocks'; } catch (e) { return 'blocks'; } })();
    var el = null, data = null, pub = null, decksDirty = false, open = 0, openItem = {}, hist = [], hi = -1, ready = false, mode = 'desktop', timer = 0, frame = null, ifr = null;

    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function ms(n) { return n === 'github' ? '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>' : '<span class="ms">' + esc(n) + '</span>'; }
    function summary(b) {
        if (b.type === 'hero') return b.name || 'Intro';
        if (b.type === 'signature') return b.card && b.card.name ? b.card.name + (b.place === 'decks' ? ' · in your decks grid' : b.card.setName ? ' · ' + b.card.setName : '') : 'No card picked yet';
        if (b.type === 'commanders') return 'Top ' + (+b.n === 5 ? 5 : 3) + ' from your finished games';
        if (b.type === 'rivals') { var rl = NoctemProfile.rivalHandles(b); return rl.length ? rl.map(function (x) { return '@' + x; }).join(', ') : 'No rivals picked yet'; }
        if (b.type === 'cards') return (b.items || []).length + ' card' + ((b.items || []).length === 1 ? '' : 's') + ' · ' + (b.cols || 3) + ' across';
        if (b.type === 'spacer') return { s: 'Small', m: 'Medium', l: 'Large' }[b.size || 'm'] + ' gap';
        if (b.type === 'decks') return (b.show === 'favourites' ? 'Favorites' : 'All public decks') + ' · ' + (b.cols || 3) + ' across' + (b.secs === 'off' ? ' · plain grid' : ' · matches your Decks page') + (b.view === 'list' ? ' · opens as a list' : '');
        if (b.type === 'matches') return { all: 'All games', ranked: 'Ranked games', casual: 'Casual games' }[b.mode || 'all'] + ' · ' + (b.n == 5 ? 5 : 10) + ' at first';
        return b.title || b.caption || (b.text || '').slice(0, 60) || BLOCKS[b.type].blurb;
    }
    function siteUrl() { return '/profile'; }

    function snapshot(push) {
        var s = JSON.stringify(data);
        if (push !== false && hist[hi] !== s) { hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 60) hist.shift(); hi = hist.length - 1; }
        try { localStorage.setItem(DRAFT, JSON.stringify({ at: Date.now(), data: data })); } catch (e) { }
        status(); send();
    }
    function changed(push) { clearTimeout(timer); timer = setTimeout(function () { snapshot(push); }, 160); send(); }
    function undo(d) {
        var n = hi + d; if (n < 0 || n >= hist.length) return;
        hi = n; data = JSON.parse(hist[hi]);
        try { localStorage.setItem(DRAFT, JSON.stringify({ at: Date.now(), data: data })); } catch (e) { }
        renderSide(); status(); send();
    }
    function dirty() { return decksDirty || JSON.stringify(data) !== JSON.stringify(pub); }
    function status() {
        if (!el) return;
        var s = el.querySelector('.pf-st'), d = dirty();
        s.className = 'pf-st ' + (d ? 'dirty' : 'live');
        s.innerHTML = '<i></i><span>' + (d ? 'Unpublished changes' : 'Live on your page') + '</span>';
        el.querySelector('[data-a="undo"]').disabled = hi <= 0;
        el.querySelector('[data-a="redo"]').disabled = hi >= hist.length - 1;
    }
    function send() { if (ready && ifr && ifr.contentWindow) ifr.contentWindow.postMessage({ type: 'ne-profile', data: data, decks: ctx.deckCards(), as: stab === 'privacy' && pvAs !== 'owner' ? pvAs : '' }, location.origin); }
    var pvAs = 'owner', rv = { q: '', res: null, recent: null };
    function scry(q) { var f = window.scryFetch || fetch; return f('https://api.scryfall.com/cards/search?' + q).then(function (r) { return r.json(); }); }
    function cardOf(c) {
        var f0 = c.card_faces && c.card_faces[0] || {}, iu = c.image_uris || f0.image_uris || {};
        if (!iu.normal) return null;
        var fx = c.frame_effects || [], fin = c.finishes || [], tags = [];
        if (c.border_color === 'borderless') tags.push('Borderless');
        if (c.full_art) tags.push('Full art');
        if (fx.indexOf('showcase') >= 0) tags.push('Showcase');
        if (fx.indexOf('extendedart') >= 0) tags.push('Extended art');
        if (fin.indexOf('etched') >= 0) tags.push('Etched');
        if (c.promo) tags.push('Promo');
        if (fin.length && fin.indexOf('nonfoil') < 0) tags.push('Foil only');
        return { name: String(c.name || '').slice(0, 120), img: iu.normal, art: iu.art_crop || '', set: String(c.set || '').toUpperCase(), setName: String(c.set_name || '').slice(0, 60), cn: String(c.collector_number || ''), foil: false, year: String(c.released_at || '').slice(0, 4), tags: tags, large: iu.large || iu.normal };
    }
    function keepCard(x, foil) { return { name: x.name, img: x.img, art: x.art, set: x.set, setName: x.setName, cn: x.cn, foil: !!foil }; }
    function sigHtml(v, path) {
        var c = v && typeof v === 'object' && v.img ? v : null, h = '<div class="pf-cf" data-sigp="' + esc(path) + '"><span class="pf-cfl">Card</span>';
        if (c) h += '<div class="pf-sigpick"><img src="' + esc(c.img) + '" alt="" referrerpolicy="no-referrer"><div><b>' + esc(c.name) + '</b><small>' + esc(c.setName || c.set || '') + (c.cn ? ' · #' + esc(c.cn) : '') + '</small>' +
            '<div class="pf-seg"><button type="button" data-sig="foil" data-v="0" class="' + (c.foil ? '' : 'on') + '">Normal</button><button type="button" data-sig="foil" data-v="1" class="' + (c.foil ? 'on' : '') + '">Foil</button></div></div></div>' +
            '<div class="row pf-bgrow"><button type="button" class="btn ghost" data-sig="prints">' + ms('layers') + 'Printings</button><button type="button" class="btn ghost" data-sig="search">' + ms('search') + 'Other card</button></div>';
        else h += '<button type="button" class="pf-new" data-sig="search">' + ms('playing_cards') + 'Choose a card</button>';
        return h + '</div>';
    }
    function scryAll(q, max) {
        var out = [], f = window.scryFetch || fetch;
        function page(u) {
            return f(u).then(function (r) { return r.json(); }).then(function (j) {
                ((j && j.data) || []).forEach(function (c) { var x = cardOf(c); if (x && out.length < max) out.push(x); });
                if (j && j.has_more && j.next_page && out.length < max) return page(j.next_page);
                return out;
            });
        }
        return page('https://api.scryfall.com/cards/search?' + q);
    }
    function openBrowser(kind, path) {
        var r0 = resolve(path), cur = r0.obj[r0.key] && r0.obj[r0.key].img ? r0.obj[r0.key] : null;
        var st = { kind: kind, items: null, err: '', q: '', f: '', tag: '', sort: 'new', busy: false };
        var view = el.querySelector('.pf-view'), ov = document.createElement('div');
        ov.className = 'pf-cb'; view.appendChild(ov); var hadView = el.classList.contains('show-view'); el.classList.add('browsing', 'show-view');
        function title() { return st.kind === 'prints' ? esc(cur ? cur.name : 'Printings') : 'Choose your signature card'; }
        function shown() {
            var it = (st.items || []).slice(), f = st.f.toLowerCase();
            if (f) it = it.filter(function (x) { return (x.setName + ' ' + x.set + ' ' + x.year + ' ' + x.cn + ' ' + x.name).toLowerCase().indexOf(f) >= 0; });
            if (st.tag) it = it.filter(function (x) { return x.tags.indexOf(st.tag) >= 0; });
            if (st.kind === 'prints' && st.sort === 'old') it.reverse();
            return it;
        }
        function draw() {
            var it = shown(), all = st.items || [], tagSet = {};
            all.forEach(function (x) { x.tags.forEach(function (t) { tagSet[t] = (tagSet[t] || 0) + 1; }); });
            var tags = Object.keys(tagSet);
            var h = '<div class="pf-cbhead"><div><b>' + title() + '</b><small>' + (st.busy ? 'Loading…' : st.items ? (st.kind === 'prints' ? all.length + ' printing' + (all.length === 1 ? '' : 's') : all.length + ' card' + (all.length === 1 ? '' : 's') + ' found') + (it.length !== all.length ? ' · showing ' + it.length : '') : '') + '</small></div><button type="button" class="pf-x" data-cb="x" title="Close">' + ms('close') + '</button></div>';
            h += '<div class="pf-cbtools">';
            if (st.kind === 'search') h += '<form class="pf-bgq pf-cbq" data-cbq><input class="pf-q" name="q" placeholder="Search any card, like Griselbrand" value="' + esc(st.q) + '" autocomplete="off" spellcheck="false"><button type="submit" class="btn">' + ms('search') + 'Search</button></form>';
            else h += '<input class="pf-q pf-cbf" data-cbf placeholder="Filter by set, year or number" value="' + esc(st.f) + '" autocomplete="off" spellcheck="false">' +
                '<div class="pf-seg"><button type="button" data-cbsort="new" class="' + (st.sort === 'new' ? 'on' : '') + '">Newest</button><button type="button" data-cbsort="old" class="' + (st.sort === 'old' ? 'on' : '') + '">Oldest</button></div>';
            h += '</div>';
            if (tags.length && st.kind === 'prints') h += '<div class="pf-cbtags"><button type="button" data-cbtag="" class="' + (st.tag ? '' : 'on') + '">All</button>' + tags.map(function (t) { return '<button type="button" data-cbtag="' + esc(t) + '" class="' + (st.tag === t ? 'on' : '') + '">' + esc(t) + ' <em>' + tagSet[t] + '</em></button>'; }).join('') + '</div>';
            if (st.err) h += '<p class="pf-cbmsg">' + esc(st.err) + '</p>';
            else if (st.busy && !st.items) h += '<p class="pf-cbmsg">Loading…</p>';
            else if (st.items && !it.length) h += '<p class="pf-cbmsg">Nothing matches that filter.</p>';
            else if (!st.items) h += '<p class="pf-cbmsg">Search for a card above. Then pick its printing with the Printings button.</p>';
            else h += '<div class="pf-cbgrid">' + it.map(function (x) {
                var on = cur && x.set === cur.set && x.cn === cur.cn && x.name === cur.name, i = (st.items || []).indexOf(x);
                return '<button type="button" class="pf-cbc' + (on ? ' on' : '') + '" data-cbpick="' + i + '"><span class="pf-cbimg"><img src="' + esc(x.img) + '" alt="' + esc(x.name) + '" loading="lazy" referrerpolicy="no-referrer">' + (on ? '<em>Current</em>' : '') + '</span>' +
                    '<b>' + esc(st.kind === 'prints' ? x.setName || x.set : x.name) + '</b><small>' + esc(st.kind === 'prints' ? [x.year, x.set + (x.cn ? ' #' + x.cn : '')].filter(Boolean).join(' · ') : x.setName + (x.year ? ' · ' + x.year : '')) + '</small>' +
                    (x.tags.length && st.kind === 'prints' ? '<span class="pf-cbt">' + x.tags.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</span>' : '') + '</button>';
            }).join('') + '</div>';
            var sc = ov.querySelector('.pf-cbgrid'), top = sc ? sc.scrollTop : 0, fo = document.activeElement && ov.contains(document.activeElement) ? document.activeElement.getAttribute('data-cbf') !== null ? 'f' : document.activeElement.name === 'q' ? 'q' : '' : '';
            ov.innerHTML = '<div class="pf-cbin">' + h + '</div>';
            var sc2 = ov.querySelector('.pf-cbgrid'); if (sc2) sc2.scrollTop = top;
            var fi = fo === 'f' ? ov.querySelector('[data-cbf]') : fo === 'q' ? ov.querySelector('[data-cbq] input') : null;
            if (fi) { fi.focus(); var n = fi.value.length; fi.setSelectionRange(n, n); }
        }
        function load(q, max) {
            st.busy = true; st.err = ''; draw();
            scryAll(q, max).then(function (out) { st.busy = false; st.items = out; if (!out.length) st.err = st.kind === 'prints' ? 'No printings found.' : 'No cards found for "' + st.q + '".'; draw(); })
                .catch(function () { st.busy = false; st.err = 'Couldn’t reach the card search. Try again in a moment.'; draw(); });
        }
        function search(q) { st.q = String(q || '').trim(); st.items = null; if (!st.q) return draw(); load('unique=cards&order=edhrec&q=' + encodeURIComponent(st.q), 60); }
        function close() { document.removeEventListener('keydown', key, true); ov.remove(); el.classList.remove('browsing'); el.classList.toggle('show-view', hadView); }
        function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
        document.addEventListener('keydown', key, true);
        ov.addEventListener('click', function (e) {
            var t = e.target;
            if (t.closest('[data-cb="x"]')) return close();
            var so = t.closest('[data-cbsort]'); if (so) { st.sort = so.dataset.cbsort; return draw(); }
            var tg = t.closest('[data-cbtag]'); if (tg) { st.tag = tg.dataset.cbtag; return draw(); }
            var pk = t.closest('[data-cbpick]');
            if (pk) {
                var x = (st.items || [])[+pk.dataset.cbpick]; if (!x) return;
                var r = resolve(path); r.obj[r.key] = keepCard(x, st.kind === 'prints' && cur && cur.foil);
                close(); refreshRow(path); renderSide(); snapshot();
                ctx.toast(st.kind === 'prints' ? 'Printing set: ' + (x.setName || x.set) : x.name + ' picked. Use Printings to choose its version.');
            }
        });
        ov.addEventListener('input', function (e) { if (e.target.matches('[data-cbf]')) { st.f = e.target.value; draw(); } });
        ov.addEventListener('submit', function (e) { var fq = e.target.closest('[data-cbq]'); if (!fq) return; e.preventDefault(); search(fq.q.value); });
        if (kind === 'prints' && cur) load('unique=prints&order=released&q=' + encodeURIComponent('!"' + cur.name + '" include:extras'), 400);
        else { draw(); var qi = ov.querySelector('[data-cbq] input'); if (qi) qi.focus(); }
    }
    function rivHtml(v, path) {
        var list = NoctemProfile.rivalHandles({ list: v }), me = (window.TTAccount && TTAccount.user && TTAccount.user() || {}).handle || '';
        var h = '<div class="pf-cf" data-rvp="' + esc(path) + '"><span class="pf-cfl">Your rivals <em>' + list.length + ' of 3</em></span>';
        h += list.length ? '<div class="pf-rvlist">' + list.map(function (x) { return '<span class="pf-rvchip">@' + esc(x) + '<button type="button" data-rv="rm" data-h="' + esc(x) + '" title="Remove">' + ms('close') + '</button></span>'; }).join('') + '</div>' : '<p class="pf-sub">Pick up to 3 players. Your record against each one shows on your profile.</p>';
        if (list.length < 3) {
            if (!me) h += '<p class="pf-sub">Sign in to search players. You can still type an exact handle below.</p>';
            var rec = Array.isArray(rv.recent) ? rv.recent.filter(function (p) { return list.indexOf(p.handle) < 0; }) : [];
            if (rec.length) h += '<span class="pf-cfl">Played recently</span><div class="pf-rvpick">' + rec.slice(0, 8).map(rvBtn).join('') + '</div>';
            h += '<form class="pf-bgq" data-rvq><input class="pf-q" name="q" placeholder="Search a handle or name" value="' + esc(rv.q) + '" autocomplete="off" spellcheck="false"><button type="submit" class="btn">' + ms(me ? 'search' : 'add') + '</button></form>';
            if (rv.res === 'load') h += '<p class="pf-sub">Searching…</p>';
            else if (typeof rv.res === 'string') h += '<p class="pf-sub">' + esc(rv.res) + '</p>';
            else if (rv.res) h += '<div class="pf-rvpick">' + rv.res.filter(function (p) { return list.indexOf(p.handle) < 0; }).map(rvBtn).join('') + '</div>';
        }
        return h + '</div>';
    }
    function rvBtn(p) { return '<button type="button" data-rv="add" data-h="' + esc(p.handle) + '"><i' + (p.avatar && /^https:/.test(p.avatar) ? ' style="background-image:url(\'' + esc(p.avatar) + '\')"' : '') + '>' + (p.avatar ? '' : esc(String(p.name || p.handle).charAt(0).toUpperCase())) + '</i><span><b>' + esc(p.name || p.handle) + '</b><small>@' + esc(p.handle) + '</small></span></button>'; }
    function rvLoadRecent() {
        if (rv.recent !== null || !window.TTAccount || !TTAccount.user || !TTAccount.user()) return;
        rv.recent = []; TTAccount.api('GET', '/recent-players').then(function (j) { rv.recent = (j && j.players) || []; if (stab === 'blocks') renderSide(); }).catch(function () { });
    }
    function rvSearch(q, b) {
        q = String(q || '').trim().replace(/^@/, ''); rv.q = q; if (!q) return;
        var signed = window.TTAccount && TTAccount.user && TTAccount.user();
        if (!signed) { var h = q.toLowerCase(); if (!/^[a-z0-9_]{3,20}$/.test(h)) { rv.res = 'Handles are 3 to 20 letters, numbers or _.'; renderSide(); return; } rvAdd(b, h); rv.q = ''; return; }
        rv.res = 'load'; renderSide();
        TTAccount.api('GET', '/people?q=' + encodeURIComponent(q)).then(function (j) { if (rv.q !== q) return; rv.res = (j.players || []).length ? j.players : 'Nobody found for "' + q + '".'; renderSide(); })
            .catch(function () { if (rv.q === q) { rv.res = 'Couldn’t search right now. Try again in a moment.'; renderSide(); } });
    }
    function rvAdd(b, h) {
        var l = NoctemProfile.rivalHandles(b); if (l.indexOf(h) >= 0) return;
        var me = (window.TTAccount && TTAccount.user && TTAccount.user() || {}).handle || '';
        if (h === me) { ctx.toast('You can’t be your own rival'); return; }
        if (l.length >= 3) { ctx.toast('Up to 3 rivals'); return; }
        l.push(h); b.list = l; renderSide(); snapshot();
    }
    var PVS = [['all', 'Everyone'], ['friends', 'Friends'], ['me', 'Only me']];
    function pvSeg(cur, attr) { return '<div class="pf-seg pf-pvseg">' + PVS.map(function (o) { return '<button type="button" ' + attr + ' data-v="' + o[0] + '" class="' + ((cur || 'all') === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    function privacyHtml() {
        var h = '<div class="pf-h">Preview as</div><div class="pf-seg pf-pvas">' + [['owner', 'You'], ['friend', 'A friend'], ['public', 'A visitor']].map(function (o) { return '<button type="button" data-pvas="' + o[0] + '" class="' + (pvAs === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
            '<p class="pf-sub">' + (pvAs === 'owner' ? 'You see everything. Hidden blocks show a small lock on your page so you know.' : pvAs === 'friend' ? 'This is exactly what your friends see.' : 'This is exactly what anyone else sees, signed in or not.') + '</p>';
        h += '<div class="pf-h">Who can see each block</div><div class="pf-pvlist">';
        data.blocks.forEach(function (b, i) {
            var B = BLOCKS[b.type]; if (!B || b.type === 'heading' || b.type === 'spacer') return;
            var hd = i > 0 && data.blocks[i - 1].type === 'heading' ? data.blocks[i - 1].title : '';
            h += '<div class="pf-pvrow"><div class="pf-pvl"><span class="pf-ic">' + ms(B.icon) + '</span><span><b>' + esc(hd || B.name) + '</b><small>' + esc(hd ? B.name : summary(b)) + '</small></span></div>' +
                (b.type === 'hero' ? '<span class="pf-pvfix">' + ms('public') + 'Always public</span>' : pvSeg(b.vis, 'data-pv="' + i + '"')) + '</div>';
        });
        h += '<div class="pf-pvrow"><div class="pf-pvl"><span class="pf-ic">' + ms('badge') + '</span><span><b>Hover card</b><small>Pops up over your name around the site</small></span></div>' + pvSeg(data.hover && data.hover.vis, 'data-pvh') + '</div></div>';
        return h + '<div class="pf-gh pf-pvinfo">' + ms('shield_lock') + '<span>This is checked on the server. Hidden blocks are never sent to people who can’t see them, so they can’t be dug out of the page either. Section titles hide with the block under them.</span></div>';
    }
    function hv() { if (!data.hover || typeof data.hover !== 'object') data.hover = {}; return data.hover; }
    function hoverCardData() {
        var H = hv(), u = window.TTAccount && TTAccount.user && TTAccount.user() || {}, hero = data.blocks.filter(function (b) { return b.type === 'hero'; })[0] || {}, L = data.look || {};
        var c = { handle: u.handle || 'you', name: u.display || hero.name || 'You', avatar: u.avatar || (/^https:|^data:image/.test(hero.image || '') ? hero.image : ''), colors: L.c || '', colorName: H.colorName === false ? false : undefined };
        if (H.bg !== false && L.bg && L.bg.u) c.bg = { u: L.bg.u, d: L.bg.d };
        var show = H.show || 'sig', sb = data.blocks.filter(function (b) { return b.type === 'signature' && b.card && b.card.img; })[0];
        if (show === 'sig' && sb) c.sig = sb.card;
        else if (show !== 'none') c.cmdr = { cmdr: 'Your most played commander' };
        if (H.games !== false) { c.games = '—'; c.wins = '—'; }
        return c;
    }
    function hoverTabHtml() {
        var H = hv(), sb = data.blocks.some(function (b) { return b.type === 'signature' && b.card && b.card.img; });
        var seg = function (k, cur, opts) { return '<div class="pf-seg">' + opts.map(function (o) { return '<button type="button" data-hv="' + k + '" data-v="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
        var h = '<div class="pf-h">Your hover card</div><div class="pf-gh pf-lk">Pops up when someone hovers your name or avatar, like in Recent matches and Rivals.<div class="noctem pf-hcprev">' + NoctemProfile.hoverHtml(hoverCardData(), true) + '</div></div>';
        h += '<div class="pf-h">What it shows</div><div class="pf-gh pf-lk">' +
            '<div class="pf-f"><label>Highlight</label>' + seg('show', H.show || 'sig', [['sig', 'Signature card'], ['cmdr', 'Top commander'], ['none', 'Nothing']]) + '</div>' +
            ((H.show || 'sig') === 'sig' && !sb ? '<p class="pf-warn">' + ms('info') + 'Add a Signature card block to show one. Until then it shows your top commander.</p>' : '') +
            '<div class="pf-f"><label>Background art</label>' + seg('bg', H.bg === false ? 0 : 1, [[1, 'Show'], [0, 'Hide']]) + '</div>' +
            '<div class="pf-f"><label>Color name</label>' + seg('colorName', H.colorName === false ? 0 : 1, [[1, 'Show'], [0, 'Icons only']]) + '</div>' +
            '<div class="pf-f"><label>Games and wins</label>' + seg('games', H.games === false ? 0 : 1, [[1, 'Show'], [0, 'Hide']]) + '</div>' +
            '<div class="pf-f"><label>Who can see it</label>' + pvSeg(H.vis, 'data-pvh') + '</div></div>';
        return h;
    }

    function fieldHtml(f, obj, path) {
        var v = obj[f.k], id = 'pf' + path.replace(/\W/g, '_');
        var h = '<div class="pf-f" data-path="' + esc(path) + '" data-t="' + f.t + '">' + (f.t === 'check' ? '' : '<label for="' + id + '">' + esc(f.label) + '</label>');
        if (f.t === 'text') h += '<input class="pf-in" id="' + id + '" value="' + esc(v || '') + '" placeholder="' + esc(f.ph || '') + '" spellcheck="true">';
        else if (f.t === 'area') h += '<textarea class="pf-in" id="' + id + '" spellcheck="true">' + esc(v || '') + '</textarea>';
        else if (f.t === 'seg') h += '<div class="pf-seg">' + f.opts.map(function (o) { return '<button type="button" data-v="' + esc(o[0]) + '" class="' + (String(v == null ? f.opts[0][0] : v) === String(o[0]) ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
        else if (f.t === 'check') h += '<label class="pf-check"><input type="checkbox"' + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
        else if (f.t === 'tone') h += '<div class="pf-tones" style="padding:0">' + (f.none ? '<button type="button" class="pf-tone none' + (!v ? ' on' : '') + '" data-v="" title="None"></button>' : '') + TONES.map(function (t) { return '<button type="button" class="pf-tone' + (v === t[0] ? ' on' : '') + '" data-v="' + t[0] + '" title="' + t[0] + '" style="background:' + t[1] + '"></button>'; }).join('') +
            (function () { var hx = /^#[0-9a-f]{6}$/i.test(v || ''); return '<button type="button" class="pf-tone pf-wheel' + (hx ? ' on' : '') + '" title="Pick any color" data-wheel="tone" data-hex="' + (hx ? v : '') + '"' + (hx ? ' style="--pick:' + v + '"' : '') + '></button>'; })() + '</div>';
        else if (f.t === 'icon') h += '<div class="pf-icons"><button type="button" data-v="" class="' + (!v ? 'on' : '') + '" title="No icon">' + ms('block') + '</button>' + ICONS.map(function (n) { return '<button type="button" data-v="' + n + '" class="' + (v === n ? 'on' : '') + '" title="' + n.replace(/_/g, ' ') + '">' + ms(n) + '</button>'; }).join('') + '</div>';
        else if (f.t === 'image') h += '<div class="pf-img"><div class="pf-thumb"' + (v ? ' style="background-image:url(\'' + esc(v) + '\')"' : '') + '>' + (v ? '' : ms('image')) + '</div><div class="pf-img-b"><button type="button" class="btn" data-img="up">Upload</button>' + (v ? '<button type="button" class="btn ghost" data-img="adj">Adjust</button>' : '') + '<button type="button" class="btn ghost" data-img="url">Link</button>' + (v ? '<button type="button" class="btn ghost" data-img="rm">Remove</button>' : '') + '</div></div>';
        else if (f.t === 'decks') {
            var ds = ctx.decks();
            h += ds.length ? '<div class="pf-list">' + ds.map(function (d, i) { return '<div class="pf-li"><div class="pf-li-h" style="cursor:default"><span>' + esc(d.name || 'Untitled deck') + '</span>' +
                '<button type="button" class="pf-mini' + (d.pub !== false ? ' on' : '') + '" data-deck="pub" data-di="' + i + '" title="' + (d.pub !== false ? 'Public: tap to hide' : 'Hidden: tap to show') + '">' + ms(d.pub !== false ? 'visibility' : 'visibility_off') + '</button>' +
                '<button type="button" class="pf-mini' + (d.fav ? ' fav' : '') + '" data-deck="fav" data-di="' + i + '" title="Favorite">' + '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="' + (d.fav ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>' + '</button></div></div>'; }).join('') + '</div>' : '<p style="font-size:12.5px;color:var(--dim);margin:0">No decks yet. Build some on the Decks page.</p>';
        }
        else if (f.t === 'sigcard') return sigHtml(v, path);
        else if (f.t === 'rivals') return rivHtml(v, path);
        else if (f.t === 'list') {
            var arr = v || [];
            h += '<div class="pf-list">' + arr.map(function (it, i) {
                var p = path + '.' + i, on = openItem[path] === i;
                return '<div class="pf-li" data-i="' + i + '"><div class="pf-li-h" data-li="' + i + '"><span>' + esc(f.sum(it) || '—') + '</span>' +
                    '<button type="button" class="pf-mini" data-li-a="up" title="Move up">' + ms('arrow_upward') + '</button>' +
                    '<button type="button" class="pf-mini danger" data-li-a="rm" title="Remove">' + ms('close') + '</button></div>' +
                    (on ? '<div class="pf-li-b">' + f.item.map(function (sf) { return fieldHtml(sf, it, p + '.' + sf.k); }).join('') + '</div>' : '') + '</div>';
            }).join('') + '</div><button type="button" class="pf-add' + (arr.length ? '' : ' solo') + '" data-add>' + ms('add') + esc(f.add) + '</button>';
        }
        return h + '</div>';
    }

    function resolve(path) {
        var parts = path.split('.'), o = data.blocks, i;
        for (i = 0; i < parts.length - 1; i++) o = o[isNaN(parts[i]) ? parts[i] : +parts[i]];
        return { obj: o, key: isNaN(parts[i]) ? parts[i] : +parts[i] };
    }
    function schemaAt(path) {
        var parts = path.split('.'), b = data.blocks[+parts[0]], fields = F[b.type], f = null;
        for (var i = 1; i < parts.length; i++) { if (!isNaN(parts[i])) continue; f = fields.find(function (x) { return x.k === parts[i]; }); if (f && f.item) fields = f.item; }
        return f;
    }

    var MANA_N = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' }, bgPick = '', bgRes = null, bgQ = '';
    function look() { if (!data.look || typeof data.look !== 'object') data.look = {}; return data.look; }
    function pip(x, sz) { return '<i class="ms ms-' + x.toLowerCase() + ' ms-cost" style="font-size:' + (sz || 15) + 'px"></i>'; }
    function lookHtml() {
        var L = look(), c = String(L.c || ''), custom = /^#[0-9a-f]{6}$/i.test(data.accent || ''), acc = data.accent || 'violet';
        var nm = c ? (NoctemProfile.colorName(c) || '') : '', hero = data.blocks.some(function (b) { return b.type === 'hero'; });
        var mc = c.split('').map(function (x) { return NoctemProfile.mana[x]; });
        var h = '<div class="pf-h">Your colors</div><div class="pf-gh pf-lk">Pick up to 5. They show as mana symbols under your name.' +
            '<div class="pf-manas">' + 'WUBRGC'.split('').map(function (x) { return '<button type="button" data-mana="' + x + '" aria-pressed="' + (c.indexOf(x) >= 0) + '" title="' + MANA_N[x] + '">' + pip(x, 22) + '</button>'; }).join('') + '</div>' +
            (c ? '<div class="pf-f" data-t="lk"><label>Color name' + (nm ? ' <b>' + esc(nm) + '</b>' : '') + '</label><div class="pf-seg"><button type="button" data-lk="name" data-v="1" class="' + (L.name !== false ? 'on' : '') + '">Show it</button><button type="button" data-lk="name" data-v="0" class="' + (L.name === false ? 'on' : '') + '">Icons only</button></div></div>' : '') +
            (c && !hero ? '<p class="pf-warn">' + ms('info') + 'Add an Intro block for these to show.</p>' : '') + '</div>';
        h += '<div class="pf-h">Page color</div><div class="pf-tones">' +
            '<button type="button" class="pf-tone pf-match' + (acc === 'match' ? ' on' : '') + '" data-accent="match"' + (c ? '' : ' disabled') + ' title="' + (c ? 'Match my colors' : 'Pick your colors first') + '" style="background:' + (c ? (mc.length > 1 ? 'conic-gradient(' + mc.concat(mc[0]).join(',') + ')' : mc[0]) : 'conic-gradient(#f3e2b0,#5aa9e6,#b59ccc,#f0705a,#4fbf7f,#f3e2b0)') + '"></button>' +
            TONES.slice(0, 5).map(function (t) { return '<button type="button" class="pf-tone' + (acc === t[0] ? ' on' : '') + '" data-accent="' + t[0] + '" title="' + t[0] + '" style="background:' + t[1] + '"></button>'; }).join('') +
            '<button type="button" class="pf-tone pf-wheel' + (custom ? ' on' : '') + '" title="Pick any color" data-wheel="accent" data-hex="' + (custom ? data.accent : '') + '"' + (custom ? ' style="--pick:' + data.accent + '"' : '') + '></button></div>' +
            '<p class="pf-sub">' + (acc === 'match' ? 'Buttons, tabs, tags and lines take your ' + (mc.length > 1 ? mc.length + ' colors' : 'color') + '.' : c ? 'The first swatch matches your colors.' : 'Pick your colors above to unlock the first swatch.') + '</p>';
        var bg = L.bg && L.bg.u ? L.bg : null;
        h += '<div class="pf-h">Background art</div><div class="pf-gh pf-lk">Card art or your own image behind your intro. Uploads look the sharpest. Frame it separately for computer and phone.';
        if (bg) {
            var d = Array.isArray(bg.d) ? bg.d : [50, 22, 1];
            h += '<div class="pf-bgthumb"><i style="background-image:url(\'' + esc(bg.u) + '\');background-position:' + d[0] + '% ' + d[1] + '%;transform:scale(' + (d[2] || 1) + ');transform-origin:' + d[0] + '% ' + d[1] + '%"></i>' + (bg.n ? '<span>' + esc(bg.n) + '</span>' : '') + '</div>' +
                '<div class="row pf-bgrow"><button type="button" class="btn ghost" data-bg="frame" data-v="d">' + ms('desktop_windows') + 'Frame on computer</button><button type="button" class="btn ghost" data-bg="frame" data-v="m">' + ms('smartphone') + 'Frame on phone</button></div>' +
                '<div class="row pf-bgrow"><button type="button" class="btn ghost" data-bg="change">' + ms('swap_horiz') + 'Change</button><button type="button" class="btn ghost danger" data-bg="rm">' + ms('delete') + 'Remove</button></div>';
        }
        if (!bg || bgPick) {
            h += '<div class="pf-seg pf-bgsrc">' + [['decks', 'style', 'My commanders'], ['search', 'search', 'Any card'], ['upload', 'upload', 'Upload'], ['link', 'link', 'Link']].map(function (o) { return '<button type="button" data-bg="src" data-v="' + o[0] + '" class="' + (bgPick === o[0] ? 'on' : '') + '">' + ms(o[1]) + o[2] + '</button>'; }).join('') + '</div>';
            if (bgPick === 'decks') {
                var seen = {}, arts = [];
                (ctx.decks() || []).forEach(function (dk) { (dk.cards || []).forEach(function (e) { var cd = e && e.card; if (e.section === 'cmdr' && cd && /^https:/.test(cd.art || '') && !seen[cd.art]) { seen[cd.art] = 1; arts.push({ u: cd.art, n: cd.name }); } }); });
                h += arts.length ? '<div class="pf-bggrid">' + arts.slice(0, 40).map(function (a) { return '<button type="button" data-bgset="' + esc(a.u) + '" data-n="' + esc(a.n || '') + '" title="' + esc(a.n || '') + '"><i style="background-image:url(\'' + esc(a.u) + '\')"></i><span>' + esc(a.n || '') + '</span></button>'; }).join('') + '</div>' : '<p class="pf-sub">No commanders yet. Build a deck with a commander, or search any card.</p>';
            } else if (bgPick === 'search') {
                h += '<form class="pf-bgq" data-bgq><input class="pf-in" name="q" placeholder="Card name, like Sheoldred" value="' + esc(bgQ) + '" autocomplete="off" spellcheck="false"><button type="submit" class="btn">' + ms('search') + '</button></form>';
                if (bgRes === 'load') h += '<p class="pf-sub">Searching…</p>';
                else if (typeof bgRes === 'string') h += '<p class="pf-sub">' + esc(bgRes) + '</p>';
                else if (bgRes) h += '<div class="pf-bggrid">' + bgRes.map(function (a) { return '<button type="button" data-bgset="' + esc(a.u) + '" data-n="' + esc(a.n) + '" title="' + esc(a.n + ' · ' + a.s) + '"><i style="background-image:url(\'' + esc(a.u) + '\')"></i><span>' + esc(a.s) + '</span></button>'; }).join('') + '</div><p class="pf-sub">Every art version is shown. Pick the one you like.</p>';
            }
        }
        h += '</div>';
        return h;
    }
    function bgSearch(q) {
        bgQ = q = String(q || '').trim(); if (!q) return;
        bgRes = 'load'; renderSide();
        var f = window.scryFetch || fetch;
        f('https://api.scryfall.com/cards/search?unique=art&order=released&q=' + encodeURIComponent('!"' + q + '"')).then(function (r) { return r.json(); }).then(function (j) {
            if (!j || !j.data || !j.data.length) return f('https://api.scryfall.com/cards/search?unique=art&order=edhrec&q=' + encodeURIComponent(q)).then(function (r) { return r.json(); });
            return j;
        }).then(function (j) {
            if (bgQ !== q) return;
            var out = [];
            ((j && j.data) || []).forEach(function (c) { var iu = c.image_uris || (c.card_faces && c.card_faces[0] && c.card_faces[0].image_uris) || {}; if (iu.art_crop && out.length < 30) out.push({ u: iu.art_crop, n: c.name, s: (c.set_name || String(c.set || '').toUpperCase()) }); });
            bgRes = out.length ? out : 'No cards found for "' + q + '".'; renderSide();
        }).catch(function () { if (bgQ === q) { bgRes = 'Couldn’t reach the card search. Try again in a moment.'; renderSide(); } });
    }
    function setBg(u, n) {
        var L = look(), old = L.bg && typeof L.bg === 'object' ? L.bg : {};
        L.bg = { u: u, n: String(n || '').slice(0, 120), d: old.d || [50, 22, 1], m: old.m || [50, 30, 1] };
        bgPick = ''; bgRes = null; renderSide(); snapshot();
    }
    function uploadBg() {
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp';
        inp.onchange = function () {
            var f = inp.files && inp.files[0]; if (!f) return;
            var sizes = [2560, 1920, 1600, 1280];
            function tryAt(k) {
                if (k >= sizes.length) { ctx.toast('That image is too big to use. Try a smaller one.', 5000); return; }
                ctx.shrinkImage(f, sizes[k]).then(function (blob) {
                    var fr = new FileReader();
                    fr.onload = function () {
                        if (String(fr.result).length > 1.45e6) return tryAt(k + 1);
                        setBg(fr.result, f.name ? f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 60) : 'Your image');
                        setTimeout(function () { frameBg('d'); }, 60);
                    };
                    fr.readAsDataURL(blob);
                }).catch(function (e) { ctx.toast('Couldn’t use that image: ' + e.message, 5000); });
            }
            tryAt(0);
        };
        inp.click();
    }
    function frameBg(which) {
        var L = look(), bg = L.bg; if (!bg || !bg.u) return;
        if (!data.blocks.some(function (b) { return b.type === 'hero'; })) { ctx.toast('Add an Intro block first: the art sits behind it'); return; }
        var cur = { d: (bg.d || [50, 22, 1]).slice(), m: (bg.m || [50, 30, 1]).slice() }, oldMode = mode, ar = 1.37, nw = 2000, drag = null, raf = 0;
        ['d', 'm'].forEach(function (k) { cur[k][2] = Math.max(1, Math.min(2, +cur[k][2] || 1)); });
        var dev = which === 'm' ? 'm' : 'd';
        var view = el.querySelector('.pf-view'), ov = document.createElement('div');
        ov.className = 'pf-fr';
        ov.innerHTML = '<div class="pf-frdrag"></div>' +
            '<div class="pf-frbar"><p class="pf-frhint">' + ms('pan_tool') + 'Drag anywhere on the page to move the art. Scroll or use the slider to zoom.</p><div class="pf-seg"><button type="button" data-frdev="d">' + ms('desktop_windows') + 'Computer</button><button type="button" data-frdev="m">' + ms('smartphone') + 'Phone</button></div>' +
            '<label class="pf-frzoom">' + ms('zoom_out') + '<input type="range" min="1" max="2" step="0.01" aria-label="Zoom">' + ms('zoom_in') + '</label>' +
            '<div class="pf-frbtns"><button type="button" class="btn ghost" data-fr="reset">Reset</button><button type="button" class="btn ghost" data-fr="x">Cancel</button><button type="button" class="btn" data-fr="ok">Done</button></div>' +
            '<p class="pf-frsoft" hidden>' + ms('blur_on') + 'This image is small, so zooming in this far makes it look soft.</p></div>';
        view.appendChild(ov); var hadView = el.classList.contains('show-view'); el.classList.add('framing', 'show-view');
        var sl = ov.querySelector('input'), drg = ov.querySelector('.pf-frdrag');
        var pic = new Image(); pic.onload = function () { ar = pic.naturalWidth / pic.naturalHeight || ar; nw = pic.naturalWidth || nw; paint(); }; pic.src = bg.u;
        function art() { try { return ifr.contentDocument.querySelector('.pfs-banner i'); } catch (e) { return null; } }
        function setDev(d) {
            dev = d; mode = d === 'm' ? 'phone' : 'desktop';
            el.querySelectorAll('[data-a="dev"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === mode); });
            ov.querySelectorAll('[data-frdev]').forEach(function (b) { b.classList.toggle('on', b.dataset.frdev === d); });
            fit(); try { ifr.contentWindow.scrollTo(0, 0); } catch (e) { } paint();
        }
        function paint() {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(function () {
                var i = art(), v = cur[dev];
                sl.value = v[2]; ov.querySelector('.pf-frsoft').hidden = !(nw < 1000 ? v[2] >= 1.35 : 1920 * v[2] / nw > 2.2);
                if (!i) return;
                i.style.setProperty('--bgp', cur.d[0] + '% ' + cur.d[1] + '%'); i.style.setProperty('--bgz', cur.d[2]);
                i.style.setProperty('--bgpm', cur.m[0] + '% ' + cur.m[1] + '%'); i.style.setProperty('--bgzm', cur.m[2]);
            });
        }
        function scale() { var r = frame.getBoundingClientRect(); return r.width / (frame.offsetWidth || 1) || 1; }
        drg.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; drg.setPointerCapture(e.pointerId); ov.classList.add('drag'); });
        drg.addEventListener('pointermove', function (e) {
            if (!drag) return;
            var i = art(); if (!i) return;
            var k = scale(), v = cur[dev], fw = i.offsetWidth, fh = i.offsetHeight, iw = Math.max(fw, fh * ar) * v[2], ih = Math.max(fh, fw / ar) * v[2];
            var ox = iw - fw, oy = ih - fh, dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k;
            if (ox > 1) v[0] = Math.round(Math.max(0, Math.min(100, v[0] - dx / ox * 100)) * 10) / 10;
            if (oy > 1) v[1] = Math.round(Math.max(0, Math.min(100, v[1] - dy / oy * 100)) * 10) / 10;
            drag = { x: e.clientX, y: e.clientY }; paint();
        });
        function up() { drag = null; ov.classList.remove('drag'); }
        drg.addEventListener('pointerup', up); drg.addEventListener('pointercancel', up);
        drg.addEventListener('wheel', function (e) { e.preventDefault(); var v = cur[dev]; v[2] = Math.max(1, Math.min(2, Math.round(v[2] * (e.deltaY < 0 ? 1.05 : 1 / 1.05) * 100) / 100)); paint(); }, { passive: false });
        sl.addEventListener('input', function () { cur[dev][2] = +sl.value; paint(); });
        function done(ok) {
            clearInterval(keep); document.removeEventListener('keydown', key, true); ov.remove(); el.classList.remove('framing');
            el.classList.toggle('show-view', hadView);
            mode = oldMode; el.querySelectorAll('[data-a="dev"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === mode); }); fit();
            if (ok) { bg.d = cur.d; bg.m = cur.m; renderSide(); snapshot(); ctx.toast('Background framed'); } else send();
        }
        function key(e) { if (e.key === 'Escape') { e.stopPropagation(); done(false); } }
        document.addEventListener('keydown', key, true);
        ov.addEventListener('click', function (e) {
            var t = e.target, d = t.closest('[data-frdev]'), b = t.closest('[data-fr]');
            if (d) return setDev(d.dataset.frdev);
            if (!b) return;
            if (b.dataset.fr === 'ok') done(true);
            else if (b.dataset.fr === 'x') done(false);
            else { cur[dev] = dev === 'm' ? [50, 30, 1] : [50, 22, 1]; paint(); }
        });
        var keep = setInterval(function () { var i = art(); if (i && i.style.getPropertyValue('--bgz') === '') paint(); }, 400);
        var tries = 0; (function wait() { if (art() || tries++ > 40) { setDev(dev); return; } setTimeout(wait, 50); })();
    }
    function renderSide() {
        var side = el.querySelector('.pf-side');
        var top = side.scrollTop;
        var custom = /^#[0-9a-f]{6}$/i.test(data.accent || '');
        var h = '<div class="pf-stabs" role="tablist">' + [['look', 'palette', 'Look'], ['blocks', 'view_agenda', 'Blocks'], ['hover', 'badge', 'Hover'], ['privacy', 'lock', 'Privacy']].map(function (t) { return '<button type="button" role="tab" data-a="stab" data-v="' + t[0] + '" aria-selected="' + (stab === t[0]) + '"' + (stab === t[0] ? ' class="on"' : '') + '>' + ms(t[1]) + t[2] + '</button>'; }).join('') + '</div>';
        if (stab === 'look') { side.innerHTML = h + lookHtml(); side.scrollTop = top; return; }
        if (stab === 'hover') { side.innerHTML = h + hoverTabHtml(); side.scrollTop = top; return; }
        if (stab === 'privacy') { side.innerHTML = h + privacyHtml(); side.scrollTop = top; return; }
        if (data.blocks[open] && data.blocks[open].type === 'rivals') rvLoadRecent();
        h += '<div class="pf-h">Blocks <span style="letter-spacing:0;text-transform:none;font-weight:500">Drag to reorder</span></div><div class="pf-blocks">';
        data.blocks.forEach(function (b, i) {
            var B = BLOCKS[b.type]; if (!B) return;
            h += '<div class="pf-blk' + (open === i ? ' open' : '') + '" data-b="' + i + '"><div class="pf-row" data-row="' + i + '">' +
                '<span class="pf-grip" title="Drag">' + ms('drag_indicator') + '</span><span class="pf-ic">' + ms(B.icon) + '</span>' +
                '<span class="pf-lab"><b>' + esc(B.name) + '</b><small>' + esc(summary(b)) + '</small></span>' +
                '<button type="button" class="pf-mini" data-ba="dup" title="Duplicate">' + ms('content_copy') + '</button>' +
                '<button type="button" class="pf-mini danger" data-ba="rm" title="Delete">' + ms('delete') + '</button></div>' +
                (open === i ? '<div class="pf-body">' + F[b.type].map(function (f) { return fieldHtml(f, b, i + '.' + f.k); }).join('') + '</div>' : '') + '</div>';
        });
        h += '</div><button type="button" class="pf-new" data-a="add">' + ms('add_circle') + 'Add a block</button><div class="pf-addpick"></div>';
        h += '<div class="pf-h">Publishing</div><div class="pf-gh">Signed in, Publish puts your profile <b>online</b> at your own link. Signed out, it saves on <b>this device</b>.<div class="row"><button type="button" class="btn ghost" data-a="reset">Start over from the default</button></div></div>';
        side.innerHTML = h;
        side.scrollTop = top;
        sortable();
    }

    function sortable() {
        var box = el.querySelector('.pf-blocks');
        function go() {
            if (!window.Sortable || !box) return;
            window.Sortable.create(box, { handle: '.pf-grip', animation: 180, ghostClass: 'drag', onEnd: function (e) {
                if (e.oldIndex === e.newIndex) return;
                var m = data.blocks.splice(e.oldIndex, 1)[0]; data.blocks.splice(e.newIndex, 0, m);
                if (open === e.oldIndex) open = e.newIndex;
                renderSide(); snapshot();
            } });
        }
        if (window.Sortable) go(); else ctx.loadScript(ctx.LIBS.sortable).then(go).catch(function () { });
    }

    function pickImage(path) {
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = function () {
            var f = inp.files && inp.files[0]; if (!f) return;
            ctx.shrinkImage(f, 1000).then(function (blob) {
                var fr = new FileReader();
                fr.onload = function () { adjust(path, fr.result, true); };
                fr.readAsDataURL(blob);
            }).catch(function (e) { ctx.toast('Couldn’t use that image: ' + e.message, 5000); });
        };
        inp.click();
    }

    function adjust(path, src, fresh) {
        var r = resolve(path), b = data.blocks[+path.split('.')[0]], o;
        if (!src) return;
        function setImg(v) { r.obj[r.key] = v; if (r.key === 'image' && r.obj.mc) r.obj.mc = ''; }
        function plain() { if (fresh) { setImg(src); renderSide(); snapshot(); } }
        if (b.type === 'hero') o = { ratio: b.shape === 'portrait' || !b.shape ? 3 / 4 : 1, round: b.shape === 'round', size: 800, title: 'Adjust your photo' };
        else if (b.type === 'feature') o = { mode: 'focus', pos: b.pos, previews: [['Computer', 220 / 280, 12], ['Phone', 16 / 9, 12]], title: 'Choose the focus' };
        else if (b.type === 'image') o = { mode: 'focus', pos: b.pos, previews: b.shape === 'tall' ? [['Card', 4 / 5, 12]] : b.shape === 'square' ? [['Card', 1, 12]] : [['Computer', 21 / 9, 12], ['Phone', 16 / 10, 12]], title: 'Choose the focus' };
        else o = { ratio: 1, size: 1200 };
        window.NECrop.open(src, o).then(function (res) {
            if (!res) return plain();
            if (res.error) { ctx.toast(res.error, 6000); return plain(); }
            if (res.dataUrl) setImg(res.dataUrl);
            else { if (fresh) setImg(src); b.pos = res.pos; }
            renderSide(); snapshot();
        }).catch(function (e) { ctx.toast('Couldn’t open that image: ' + e.message, 5000); plain(); });
    }

    var pk = null;
    function hsv2hex(h, s, v) {
        var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
        return '#' + [f(5), f(3), f(1)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join('');
    }
    function hex2hsv(hex) {
        var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
        if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h = (h * 60 + 360) % 360;
        return { h: h, s: mx ? d / mx : 0, v: mx };
    }
    function closePicker() { if (!pk) return; var x = pk; pk = null; if (x._save) x._save(); document.removeEventListener('pointerdown', pkOut, true); x.classList.add('out'); setTimeout(function () { x.remove(); }, 160); }
    function pkOut(e) { if (pk && !pk.contains(e.target) && !e.target.closest('[data-wheel]')) closePicker(); }
    function picker(anchor, hex, onPick) {
        closePicker();
        var c = hex2hsv(/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#a855f7');
        var RECENT = 'ne-pf-recent', recent = [];
        try { recent = JSON.parse(localStorage.getItem(RECENT) || '[]'); } catch (e) { }
        pk = document.createElement('div'); pk.className = 'pf-pk';
        pk.innerHTML = '<div class="pf-pk-wheel"><div class="pf-pk-dark"></div><span class="pf-pk-dot"></span></div>' +
            '<div class="pf-pk-val"><span class="pf-pk-knob"></span></div>' +
            '<div class="pf-pk-row"><span class="pf-pk-sw"></span><input class="pf-in pf-pk-hex" maxlength="7" spellcheck="false" autocomplete="off"><button type="button" class="btn pf-pk-ok">Done</button></div>' +
            '<div class="pf-pk-recent"></div>';
        el.appendChild(pk);
        var wheel = pk.querySelector('.pf-pk-wheel'), dark = pk.querySelector('.pf-pk-dark'), dot = pk.querySelector('.pf-pk-dot'),
            val = pk.querySelector('.pf-pk-val'), knob = pk.querySelector('.pf-pk-knob'), sw = pk.querySelector('.pf-pk-sw'), hx = pk.querySelector('.pf-pk-hex');
        function paint(fromHex) {
            var out = hsv2hex(c.h, c.s, c.v), full = hsv2hex(c.h, c.s, 1), rad = c.h * Math.PI / 180;
            dot.style.left = (50 + Math.cos(rad) * c.s * 50) + '%'; dot.style.top = (50 + Math.sin(rad) * c.s * 50) + '%';
            dot.style.background = out; dark.style.opacity = 1 - c.v;
            val.style.background = 'linear-gradient(90deg, #000, ' + full + ')'; knob.style.left = (c.v * 100) + '%'; knob.style.background = out;
            sw.style.background = out; if (!fromHex) hx.value = out;
            return out;
        }
        function emit(fromHex) { onPick(paint(fromHex)); }
        function drag(area, fn) {
            area.addEventListener('pointerdown', function (e) {
                e.preventDefault(); area.setPointerCapture(e.pointerId); fn(e);
                function mv(ev) { fn(ev); }
                function up() { area.removeEventListener('pointermove', mv); area.removeEventListener('pointerup', up); area.removeEventListener('pointercancel', up); }
                area.addEventListener('pointermove', mv); area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
            });
        }
        drag(wheel, function (e) {
            var r = wheel.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
            c.h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; c.s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
            if (c.v < 0.08) c.v = 1;
            emit();
        });
        drag(val, function (e) { var r = val.getBoundingClientRect(); c.v = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); emit(); });
        hx.addEventListener('input', function () { var v = hx.value.trim(); if (v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) { c = hex2hsv(v.toLowerCase()); emit(true); } });
        var start = hsv2hex(c.h, c.s, c.v);
        pk._save = function () {
            var out = hsv2hex(c.h, c.s, c.v); if (out === start) return;
            recent = [out].concat(recent.filter(function (x) { return x !== out; })).slice(0, 8);
            try { localStorage.setItem(RECENT, JSON.stringify(recent)); } catch (e) { }
        };
        function done() { closePicker(); }
        pk.querySelector('.pf-pk-ok').addEventListener('click', done);
        hx.addEventListener('keydown', function (e) { if (e.key === 'Enter') done(); });
        var rc = pk.querySelector('.pf-pk-recent');
        if (recent.length) { rc.innerHTML = recent.map(function (x) { return '<button type="button" data-rc="' + x + '" style="background:' + x + '" title="' + x + '"></button>'; }).join(''); }
        else rc.remove();
        if (recent.length) rc.addEventListener('click', function (e) { var b = e.target.closest('[data-rc]'); if (!b) return; c = hex2hsv(b.dataset.rc); emit(); });
        paint();
        var ar = anchor.getBoundingClientRect(), w = pk.offsetWidth, h = pk.offsetHeight;
        if (window.innerWidth < 600) { pk.classList.add('sheet'); }
        else {
            var top = ar.bottom + 10; if (top + h > window.innerHeight - 10) top = Math.max(10, ar.top - h - 10);
            pk.style.top = top + 'px'; pk.style.left = Math.min(Math.max(10, ar.left + ar.width / 2 - w / 2), window.innerWidth - w - 10) + 'px';
        }
        setTimeout(function () { document.addEventListener('pointerdown', pkOut, true); }, 0);
    }

    function bind() {
        el.addEventListener('submit', function (e) {
            var fr = e.target.closest('[data-rvq]'); if (fr) { e.preventDefault(); return rvSearch(fr.q.value, data.blocks[+fr.closest('[data-rvp]').dataset.rvp.split('.')[0]]); }
            var fq = e.target.closest('[data-bgq]'); if (!fq) return; e.preventDefault(); bgSearch(fq.q.value);
        });
        el.addEventListener('click', function (e) {
            var t = e.target, a = t.closest('[data-a]');
            var wb = t.closest('[data-wheel]');
            if (wb) {
                var PRESET = { violet: '#a855f7', rose: '#ff6b6b', amber: '#ffb783', green: '#10b981', blue: '#60a5fa', white: '#ede8dc' };
                if (wb.dataset.wheel === 'accent') {
                    var cur = wb.dataset.hex || PRESET[data.accent] || '#a855f7';
                    picker(wb, cur, function (hex) {
                        data.accent = hex; wb.dataset.hex = hex;
                        el.querySelectorAll('.pf-tones [data-accent]').forEach(function (b) { b.classList.remove('on'); });
                        wb.classList.add('on'); wb.style.setProperty('--pick', hex); changed();
                    });
                } else {
                    var tf = wb.closest('.pf-f'), tr0 = resolve(tf.dataset.path);
                    picker(wb, wb.dataset.hex || PRESET[tr0.obj[tr0.key]] || '#a855f7', function (hex) {
                        var tr = resolve(tf.dataset.path); tr.obj[tr.key] = hex; wb.dataset.hex = hex;
                        tf.querySelectorAll('[data-v]').forEach(function (b) { b.classList.remove('on'); });
                        wb.classList.add('on'); wb.style.setProperty('--pick', hex); changed();
                    });
                }
                return;
            }
            var pva = t.closest('[data-pvas]');
            if (pva) { pvAs = pva.dataset.pvas; renderSide(); send(); return; }
            var pvb = t.closest('[data-pv]');
            if (pvb && pvb.dataset.v) { var pb = data.blocks[+pvb.dataset.pv]; if (pb) { if (pvb.dataset.v === 'all') delete pb.vis; else pb.vis = pvb.dataset.v; } renderSide(); snapshot(); return; }
            var pvh = t.closest('[data-pvh]');
            if (pvh) { if (pvh.dataset.v === 'all') delete hv().vis; else hv().vis = pvh.dataset.v; renderSide(); snapshot(); return; }
            var hvb = t.closest('[data-hv]');
            if (hvb) { var hk = hvb.dataset.hv, hvv = hvb.dataset.v; if (hk === 'show') hv().show = hvv; else if (hvv === '1') delete hv()[hk]; else hv()[hk] = false; renderSide(); snapshot(); return; }
            var sgb = t.closest('[data-sig]');
            if (sgb) {
                var sp = sgb.closest('[data-sigp]').dataset.sigp, sr = resolve(sp), sc = sr.obj[sr.key], sk = sgb.dataset.sig;
                if (sk === 'foil') { if (sc) { sc.foil = sgb.dataset.v === '1'; renderSide(); snapshot(); } return; }
                if (sk === 'search') return openBrowser('search', sp);
                if (sk === 'prints') { if (sc) openBrowser('prints', sp); return; }
            }
            var rvb = t.closest('[data-rv]');
            if (rvb) {
                var rbk = data.blocks[+rvb.closest('[data-rvp]').dataset.rvp.split('.')[0]];
                if (rvb.dataset.rv === 'rm') { rbk.list = NoctemProfile.rivalHandles(rbk).filter(function (x) { return x !== rvb.dataset.h; }); renderSide(); snapshot(); return; }
                if (rvb.dataset.rv === 'add') { rvAdd(rbk, rvb.dataset.h); return; }
            }
            var mn = t.closest('[data-mana]');
            if (mn) {
                var L = look(), cs = String(L.c || ''), x = mn.dataset.mana;
                if (cs.indexOf(x) >= 0) cs = cs.replace(x, ''); else if (cs.length >= 5) { ctx.toast('Up to 5 colors'); return; } else cs += x;
                L.c = 'WUBRGC'.split('').filter(function (y) { return cs.indexOf(y) >= 0; }).join('');
                if (!L.c && data.accent === 'match') data.accent = 'violet';
                renderSide(); snapshot(); return;
            }
            var lk = t.closest('[data-lk]');
            if (lk) { look()[lk.dataset.lk] = lk.dataset.v === '1'; renderSide(); snapshot(); return; }
            var bgb = t.closest('[data-bg]');
            if (bgb) {
                var bk = bgb.dataset.bg;
                if (bk === 'frame') return frameBg(bgb.dataset.v);
                if (bk === 'rm') { delete look().bg; bgPick = ''; renderSide(); snapshot(); ctx.toast('Background removed · press Undo to bring it back'); return; }
                if (bk === 'change') { bgPick = bgPick ? '' : 'decks'; renderSide(); return; }
                if (bk === 'src') {
                    var sv = bgb.dataset.v;
                    if (sv === 'upload') return uploadBg();
                    if (sv === 'link') return ctx.ask({ title: 'Background art link', label: 'Paste an image address (https://…)', placeholder: 'https://' }).then(function (u) { if (u == null) return; u = u.trim(); if (!/^https:\/\/[^\s"'<>()]+$/i.test(u)) { if (u) ctx.toast('Use a link that starts with https://', 4000); return; } setBg(u, ''); });
                    bgPick = bgPick === sv ? '' : sv; if (sv === 'search') bgRes = null; renderSide();
                    if (sv === 'search') { var qi = el.querySelector('.pf-bgq input'); if (qi) qi.focus(); }
                    return;
                }
            }
            var bs = t.closest('[data-bgset]');
            if (bs) return setBg(bs.dataset.bgset, bs.dataset.n);
            if (a) {
                var k = a.dataset.a;
                if (k === 'stab') { var was = stab; stab = a.dataset.v; try { localStorage.setItem('ne.pfstab', stab); } catch (e2) { } renderSide(); el.querySelector('.pf-side').scrollTop = 0; if (was === 'privacy' || stab === 'privacy') send(); return; }
                if (k === 'close') return close();
                if (k === 'undo') return undo(-1);
                if (k === 'redo') return undo(1);
                if (k === 'publish') return publish(a);
                if (k === 'add') { var pk = el.querySelector('.pf-addpick'); if (pk.innerHTML) { pk.innerHTML = ''; return; } pk.innerHTML = '<div class="pf-pick">' + Object.keys(BLOCKS).map(function (n) { return '<button type="button" data-new="' + n + '"><b>' + ms(BLOCKS[n].icon) + esc(BLOCKS[n].name) + '</b><small>' + esc(BLOCKS[n].blurb) + '</small></button>'; }).join('') + '</div>'; pk.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
                if (k === 'dev') { mode = a.dataset.v; el.querySelectorAll('[data-a="dev"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === mode); }); fit(); return; }
                if (k === 'tab') { el.classList.toggle('show-view', a.dataset.v === 'view'); el.querySelectorAll('[data-a="tab"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === a.dataset.v); }); fit(); return; }
                                if (k === 'reset') { ctx.ask({ title: 'Start over?', body: 'This replaces your layout with the default one. You can still undo it.', ok: 'Start over', input: false }).then(function (ok) { if (!ok) return; data = clone(DEFAULTS.tabletop); open = 0; renderSide(); snapshot(); }); return; }
            }
            var nb = t.closest('[data-new]');
            if (nb) { var NB = BLOCKS[nb.dataset.new]; if (NB.head) data.blocks.push({ type: 'heading', title: NB.head[0], icon: NB.head[1], tag: '' }); data.blocks.push(NB.make()); open = data.blocks.length - 1; renderSide(); snapshot(); setTimeout(function () { var x = el.querySelector('.pf-blk.open'); if (x) x.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30); return; }
            var acc = t.closest('[data-accent]');
            if (acc && acc.disabled) return;
            if (acc) { data.accent = acc.dataset.accent; renderSide(); snapshot(); return; }
            var ba = t.closest('[data-ba]');
            if (ba) {
                var bi = +ba.closest('[data-b]').dataset.b;
                if (ba.dataset.ba === 'dup') { data.blocks.splice(bi + 1, 0, clone(data.blocks[bi])); open = bi + 1; }
                else { data.blocks.splice(bi, 1); if (open === bi) open = -1; else if (open > bi) open--; ctx.toast('Block deleted · press Undo to bring it back'); }
                renderSide(); snapshot(); return;
            }
            var row = t.closest('[data-row]');
            if (row && !t.closest('.pf-grip')) { var ri = +row.dataset.row; open = open === ri ? -1 : ri; openItem = {}; renderSide(); return; }
            var dk = t.closest('[data-deck]');
            if (dk) { var dd = ctx.decks()[+dk.dataset.di]; if (dk.dataset.deck === 'pub') { dd.pub = dd.pub === false; dd.vis = dd.pub ? 'public' : 'unlisted'; } else dd.fav = !dd.fav; decksDirty = true; ctx.saveDecks(); renderSide(); status(); send(); return; }
            var fw = t.closest('.pf-f'); if (!fw) return;
            var path = fw.dataset.path, ty = fw.dataset.t, r;
            if (ty === 'seg' || ty === 'tone' || ty === 'icon') {
                var bt = t.closest('[data-v]'); if (!bt || !fw.contains(bt) || bt.closest('.pf-f') !== fw) return;
                var f = schemaAt(path), val = bt.dataset.v;
                if (f && f.opts && typeof f.opts[0][0] === 'number') val = +val;
                r = resolve(path); r.obj[r.key] = val;
                if (r.key === 'shape' && r.obj.type === 'hero' && r.obj.image) ctx.toast('Tap Adjust on the photo to reframe it for this shape');
                fw.querySelectorAll(':scope > div > [data-v]').forEach(function (b) { b.classList.toggle('on', b === bt); });
                var wh = fw.querySelector(':scope > div > .pf-wheel'); if (wh) { wh.classList.remove('on'); wh.style.removeProperty('--pick'); }
                refreshRow(path); snapshot(); return;
            }
            if (ty === 'image') {
                var im = t.closest('[data-img]'); if (!im) return;
                if (im.dataset.img === 'up') pickImage(path);
                else if (im.dataset.img === 'adj') { r = resolve(path); adjust(path, r.obj[r.key], false); }
                else if (im.dataset.img === 'rm') { r = resolve(path); r.obj[r.key] = ''; renderSide(); snapshot(); }
                else ctx.ask({ title: 'Image link', label: 'Paste an image address (https://…)', placeholder: 'https://' }).then(function (u) { if (u == null) return; u = u.trim(); if (u && !/^https:\/\//i.test(u) && !/^\/?assets\//.test(u)) { ctx.toast('Use an https:// link'); return; } r = resolve(path); r.obj[r.key] = u; renderSide(); snapshot(); });
                return;
            }
            if (ty === 'list') {
                var f2 = schemaAt(path); r = resolve(path); if (!r.obj[r.key]) r.obj[r.key] = [];
                var arr = r.obj[r.key], li = t.closest('[data-i]');
                if (t.closest('[data-add]') && t.closest('.pf-f') === fw) { arr.push(f2.make()); openItem[path] = arr.length - 1; renderSide(); snapshot(); return; }
                if (!li || li.closest('.pf-f') !== fw) return;
                var ii = +li.dataset.i, la = t.closest('[data-li-a]');
                if (la && la.closest('.pf-li') === li) {
                    if (la.dataset.liA === 'rm') { arr.splice(ii, 1); delete openItem[path]; }
                    else if (ii > 0) { var mv = arr.splice(ii, 1)[0]; arr.splice(ii - 1, 0, mv); openItem[path] = ii - 1; }
                    renderSide(); snapshot(); return;
                }
                if (t.closest('.pf-li-h') && t.closest('.pf-li') === li) { openItem[path] = openItem[path] === ii ? -1 : ii; renderSide(); }
            }
        });
        el.addEventListener('input', function (e) {
            var fw = e.target.closest('.pf-f'); if (!fw || !e.target.matches('.pf-in, input[type="checkbox"]')) return;
            var r = resolve(fw.dataset.path);
            r.obj[r.key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
            refreshRow(fw.dataset.path); changed();
        });
        el.addEventListener('change', function (e) { if (e.target.matches('input[type="checkbox"]')) { var fw = e.target.closest('.pf-f'); if (fw) { var r = resolve(fw.dataset.path); r.obj[r.key] = e.target.checked; snapshot(); } } });
    }
    function refreshRow(path) {
        var bi = +path.split('.')[0], s = el.querySelector('[data-row="' + bi + '"] small');
        if (s) s.textContent = summary(data.blocks[bi]);
        var parts = path.split('.');
        if (parts.length >= 4) {
            var lp = parts.slice(0, parts.length - 2).join('.'), f = schemaAt(lp), lst = resolve(lp), it = lst.obj[lst.key][+parts[parts.length - 2]];
            var hd = el.querySelector('.pf-f[data-path="' + lp + '"] > .pf-list > .pf-li[data-i="' + parts[parts.length - 2] + '"] > .pf-li-h span');
            if (hd && f && f.sum) hd.textContent = f.sum(it) || '—';
        }
    }

    function fit() {
        if (!frame) return;
        var v = el.querySelector('.pf-view'), W = v.clientWidth - 36, H = v.clientHeight - 36;
        var phone = mode === 'phone' || (window.innerWidth < 900 && !el.classList.contains('framing'));
        var w = phone ? 390 : 1280, h = phone ? 844 : Math.max(720, Math.round(H * 1280 / Math.max(W, 1)));
        var s = Math.min(1, W / w, phone ? H / h : 1);
        frame.classList.toggle('phone', phone);
        frame.style.width = w + 'px'; frame.style.height = (phone ? h : Math.round(H / s)) + 'px';
        frame.style.transform = 'translateX(-50%) scale(' + s + ')';
    }

    function publish(btn) {
        if (!dirty()) { ctx.toast('Already live: nothing new to publish'); return; }
        data.v = 1; data.updated = new Date().toISOString();
        var was = btn ? btn.innerHTML : '';
        if (btn) { btn.disabled = true; btn.innerHTML = ms('hourglass_top') + '<span class="pub-l"> Publishing…</span>'; }
        function done() { if (btn) { btn.disabled = false; btn.innerHTML = was; } }

        Promise.resolve(ctx.savePublished(data)).then(function (r) {
            done();
            if (!r) { ctx.toast('Couldn’t save: this device is out of space. Try smaller photos or image links.', 6000); return; }
            pub = clone(data); decksDirty = false; hist = [JSON.stringify(data)]; hi = 0;
            try { localStorage.removeItem(DRAFT); } catch (e) { }
            renderSide(); status(); send();
            ctx.toast(typeof r === 'string' ? r : 'Published · saved on this device', 4200);
        }).catch(function (e) {
            done();
            if (e && e.message === 'cancelled') return;
            ctx.toast('Couldn’t publish: ' + (e && e.message || 'unknown problem'), 6000);
        });
    }

    function load() {
        return Promise.resolve(ctx.loadPublished()).then(function (live) {
            var mg = window.NoctemProfile && NoctemProfile.migrate || function (x) { return x; };
            pub = mg(live && Array.isArray(live.blocks) ? clone(live) : clone(DEFAULTS.tabletop));
            var draft = null; try { draft = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { }
            data = mg(draft && draft.data && Array.isArray(draft.data.blocks) ? draft.data : clone(pub));
            if (draft) ctx.toast('Picked up your unpublished draft');
            hist = [JSON.stringify(data)]; hi = 0;
        });
    }

    function onMsg(e) {
        if (e.origin !== location.origin || !e.data) return;
        if (e.data.type === 'ne-profile-ready') { ready = true; send(); }
    }
    function onKey(e) {
        if (!el) return;
        if (document.querySelector('.nc-wrap')) return;
        if (e.key === 'Escape' && pk) { e.stopPropagation(); closePicker(); return; }
        if (el.classList.contains('framing') || el.classList.contains('browsing')) return;
        if (e.key === 'Escape' && !document.querySelector('.modal-wrap')) { e.stopPropagation(); close(); }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.matches('.pf-in')) { e.preventDefault(); undo(e.shiftKey ? 1 : -1); }
    }

    function openStudio() {
        if (el) return;
        if (!document.getElementById('pf-css')) {
            var st = document.createElement('style'); st.id = 'pf-css'; st.textContent = css; document.head.appendChild(st);
            var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..24,400,0..1,0&display=block'; document.head.appendChild(lk);
        }
        el = document.createElement('div'); el.id = 'pfS'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Profile studio');
        el.innerHTML = '<div class="pf-bar"><button type="button" class="pf-x" data-a="close" title="Close (Esc)" aria-label="Close">' + ms('close') + '</button>' +
            '<div class="pf-t"><b>Profile studio</b></div>' +
            '<span class="pf-st"><i></i><span>Loading…</span></span>' +
            '<div class="pf-seg"><button type="button" data-a="undo" title="Undo (Ctrl+Z)" aria-label="Undo">' + ms('undo') + '</button><button type="button" data-a="redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">' + ms('redo') + '</button></div>' +
            '<div class="pf-seg pf-dev"><button type="button" class="on" data-a="dev" data-v="desktop" title="Desktop">' + ms('desktop_windows') + '</button><button type="button" data-a="dev" data-v="phone" title="Phone">' + ms('smartphone') + '</button></div>' +
            '<button type="button" class="btn" data-a="publish" aria-label="Publish">' + ms('rocket_launch') + '<span class="pub-l"> Publish</span></button></div>' +
            '<div class="pf-main"><div class="pf-side"><div class="pf-h">Loading your page…</div></div><div class="pf-view"><div class="pf-frame"><iframe title="Live preview"></iframe></div></div></div>' +
            '<div class="pf-seg pf-tabs"><button type="button" class="on" data-a="tab" data-v="edit">' + ms('tune') + 'Edit</button><button type="button" data-a="tab" data-v="view">' + ms('visibility') + 'Preview</button></div>';
        document.body.appendChild(el);
        el.querySelector('.pf-publish, [data-a="publish"]').style.cssText = 'display:inline-flex;align-items:center;gap:6px';
        frame = el.querySelector('.pf-frame'); ifr = frame.querySelector('iframe');
        bind();
        window.addEventListener('message', onMsg);
        window.addEventListener('resize', fit);
        document.addEventListener('keydown', onKey, true);
        ready = false;
        load().then(function () {
            if (!el) return;
            open = 0; renderSide(); status(); fit();
            ifr.src = siteUrl() + '?preview=1';
        }).catch(function (e) { ctx.toast('Couldn’t load your profile: ' + e.message, 6000); });
    }
    function close() {
        if (!el) return;
        var x = el; el = null; frame = null; ifr = null; ready = false;
        window.removeEventListener('message', onMsg);
        window.removeEventListener('resize', fit);
        document.removeEventListener('keydown', onKey, true);
        x.classList.add('out'); setTimeout(function () { x.remove(); }, 220);
        if (ctx.onClose) ctx.onClose();
    }

    return { open: openStudio, close: close, isOpen: function () { return !!el; } };
};
