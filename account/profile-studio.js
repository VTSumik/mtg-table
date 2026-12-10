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
            { type: 'heading', title: 'Ranked', icon: 'military_tech', tag: 'soon' },
            { type: 'ranked' }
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
        ranked: { name: 'Ranked', icon: 'military_tech', blurb: 'Ladder ranks and titles (coming to profiles soon)', make: function () { return { type: 'ranked' }; } }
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
              item: [{ k: 'text', t: 'text', label: 'Text' }, { k: 'color', t: 'tone', label: 'Dot colour' }] },
            { k: 'buttons', t: 'list', label: 'Buttons', add: 'Add button', make: function () { return { label: 'New button', href: '', style: 'line', icon: '' }; }, sum: function (x) { return x.label; },
              item: [{ k: 'label', t: 'text', label: 'Label' }, { k: 'href', t: 'text', label: 'Link', ph: 'https://… or page.html' }, { k: 'style', t: 'seg', label: 'Style', opts: [['main', 'Glow'], ['line', 'Outline'], ['blood', 'Blood']] }, { k: 'icon', t: 'icon', label: 'Icon' }] }
        ],
        heading: [{ k: 'title', t: 'text', label: 'Title' }, { k: 'tag', t: 'text', label: 'Small label on the right' }, { k: 'icon', t: 'icon', label: 'Icon' }],
        feature: [
            { k: 'image', t: 'image', label: 'Cover image' },
            { k: 'title', t: 'text', label: 'Title' }, { k: 'text', t: 'area', label: 'Text' },
            { k: 'chips', t: 'list', label: 'Labels', add: 'Add label', make: function () { return { text: 'Label' }; }, sum: function (x) { return x.text; }, item: [{ k: 'text', t: 'text', label: 'Text' }, { k: 'color', t: 'tone', label: 'Colour', none: true }] },
            { k: 'href', t: 'text', label: 'Link', ph: 'https://… or page.html' }, { k: 'cta', t: 'text', label: 'Link text' },
            { k: 'tone', t: 'seg', label: 'Glow', opts: [['rose', 'Blood'], ['violet', 'Violet']] }, { k: 'flip', t: 'check', label: 'Image on the right' }
        ],
        cards: [
            { k: 'cols', t: 'seg', label: 'Across', opts: [[2, '2'], [3, '3'], [4, '4']] },
            { k: 'items', t: 'list', label: 'Cards', add: 'Add card', make: function () { return { icon: 'star', title: 'Card', text: '', chips: [], href: '' }; }, sum: function (x) { return x.title; },
              item: [{ k: 'icon', t: 'icon', label: 'Icon' }, { k: 'tone', t: 'seg', label: 'Icon colour', opts: [['', 'Violet'], ['rose', 'Blood'], ['amber', 'Amber']] }, { k: 'title', t: 'text', label: 'Title' }, { k: 'text', t: 'area', label: 'Text' },
                  { k: 'chips', t: 'list', label: 'Labels', add: 'Add label', make: function () { return { text: 'Label' }; }, sum: function (x) { return x.text; }, item: [{ k: 'text', t: 'text', label: 'Text' }] },
                  { k: 'href', t: 'text', label: 'Link', ph: 'https://… or page.html' }] }
        ],
        text: [{ k: 'title', t: 'text', label: 'Title' }, { k: 'text', t: 'area', label: 'Text' }, { k: 'center', t: 'check', label: 'Centre it' }],
        image: [{ k: 'image', t: 'image', label: 'Image' }, { k: 'shape', t: 'seg', label: 'Shape', opts: [['wide', 'Wide'], ['tall', 'Tall'], ['square', 'Square']] }, { k: 'caption', t: 'text', label: 'Caption' }],
        spacer: [{ k: 'size', t: 'seg', label: 'Size', opts: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']] }],
        decks: [{ k: 'show', t: 'seg', label: 'Which decks', opts: [['all', 'All public'], ['favourites', 'Favourites only']] }, { k: 'cols', t: 'seg', label: 'Across', opts: [[2, '2'], [3, '3'], [4, '4']] }, { k: 'deckpick', t: 'decks', label: 'Public and favourite decks' }],
        ranked: []
    };

    var css = `
    #pfS{ position:fixed; inset:0; z-index:66; display:flex; flex-direction:column; background:var(--bg); color:var(--text); font-family:Inter,sans-serif; animation:pfIn .3s cubic-bezier(.22,1,.36,1) both; }
    #pfS.out{ animation:pfOut .22s ease both; }
    @keyframes pfIn{ from{ opacity:0; transform:scale(.985); } } @keyframes pfOut{ to{ opacity:0; transform:scale(.985); } }
    #pfS .ms{ font-family:'Material Symbols Outlined'; font-size:20px; line-height:1; font-weight:normal; font-style:normal; letter-spacing:normal; text-transform:none; white-space:nowrap; direction:ltr; -webkit-font-smoothing:antialiased; display:inline-block; }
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
    .pf-side{ min-height:0; overflow-y:auto; border-right:1px solid var(--line); background:var(--rail); padding:16px 14px 90px; }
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

    var el = null, data = null, pub = null, decksDirty = false, open = 0, openItem = {}, hist = [], hi = -1, ready = false, mode = 'desktop', timer = 0, frame = null, ifr = null;

    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function ms(n) { return n === 'github' ? '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>' : '<span class="ms">' + esc(n) + '</span>'; }
    function summary(b) {
        if (b.type === 'hero') return b.name || 'Intro';
        if (b.type === 'cards') return (b.items || []).length + ' card' + ((b.items || []).length === 1 ? '' : 's') + ' · ' + (b.cols || 3) + ' across';
        if (b.type === 'spacer') return { s: 'Small', m: 'Medium', l: 'Large' }[b.size || 'm'] + ' gap';
        if (b.type === 'decks') return (b.show === 'favourites' ? 'Favourites' : 'All public decks') + ' · ' + (b.cols || 3) + ' across';
        if (b.type === 'ranked') return 'Coming to profiles soon';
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
    function send() { if (ready && ifr && ifr.contentWindow) ifr.contentWindow.postMessage({ type: 'ne-profile', data: data, decks: ctx.deckCards() }, location.origin); }

    function fieldHtml(f, obj, path) {
        var v = obj[f.k], id = 'pf' + path.replace(/\W/g, '_');
        var h = '<div class="pf-f" data-path="' + esc(path) + '" data-t="' + f.t + '">' + (f.t === 'check' ? '' : '<label for="' + id + '">' + esc(f.label) + '</label>');
        if (f.t === 'text') h += '<input class="pf-in" id="' + id + '" value="' + esc(v || '') + '" placeholder="' + esc(f.ph || '') + '" spellcheck="true">';
        else if (f.t === 'area') h += '<textarea class="pf-in" id="' + id + '" spellcheck="true">' + esc(v || '') + '</textarea>';
        else if (f.t === 'seg') h += '<div class="pf-seg">' + f.opts.map(function (o) { return '<button type="button" data-v="' + esc(o[0]) + '" class="' + (String(v == null ? f.opts[0][0] : v) === String(o[0]) ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
        else if (f.t === 'check') h += '<label class="pf-check"><input type="checkbox"' + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
        else if (f.t === 'tone') h += '<div class="pf-tones" style="padding:0">' + (f.none ? '<button type="button" class="pf-tone none' + (!v ? ' on' : '') + '" data-v="" title="None"></button>' : '') + TONES.map(function (t) { return '<button type="button" class="pf-tone' + (v === t[0] ? ' on' : '') + '" data-v="' + t[0] + '" title="' + t[0] + '" style="background:' + t[1] + '"></button>'; }).join('') +
            (function () { var hx = /^#[0-9a-f]{6}$/i.test(v || ''); return '<button type="button" class="pf-tone pf-wheel' + (hx ? ' on' : '') + '" title="Pick any colour" data-wheel="tone" data-hex="' + (hx ? v : '') + '"' + (hx ? ' style="--pick:' + v + '"' : '') + '></button>'; })() + '</div>';
        else if (f.t === 'icon') h += '<div class="pf-icons"><button type="button" data-v="" class="' + (!v ? 'on' : '') + '" title="No icon">' + ms('block') + '</button>' + ICONS.map(function (n) { return '<button type="button" data-v="' + n + '" class="' + (v === n ? 'on' : '') + '" title="' + n.replace(/_/g, ' ') + '">' + ms(n) + '</button>'; }).join('') + '</div>';
        else if (f.t === 'image') h += '<div class="pf-img"><div class="pf-thumb"' + (v ? ' style="background-image:url(\'' + esc(v) + '\')"' : '') + '>' + (v ? '' : ms('image')) + '</div><div class="pf-img-b"><button type="button" class="btn" data-img="up">Upload</button>' + (v ? '<button type="button" class="btn ghost" data-img="adj">Adjust</button>' : '') + '<button type="button" class="btn ghost" data-img="url">Link</button>' + (v ? '<button type="button" class="btn ghost" data-img="rm">Remove</button>' : '') + '</div></div>';
        else if (f.t === 'decks') {
            var ds = ctx.decks();
            h += ds.length ? '<div class="pf-list">' + ds.map(function (d, i) { return '<div class="pf-li"><div class="pf-li-h" style="cursor:default"><span>' + esc(d.name || 'Untitled deck') + '</span>' +
                '<button type="button" class="pf-mini' + (d.pub !== false ? ' on' : '') + '" data-deck="pub" data-di="' + i + '" title="' + (d.pub !== false ? 'Public: tap to hide' : 'Hidden: tap to show') + '">' + ms(d.pub !== false ? 'visibility' : 'visibility_off') + '</button>' +
                '<button type="button" class="pf-mini' + (d.fav ? ' fav' : '') + '" data-deck="fav" data-di="' + i + '" title="Favourite">' + '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="' + (d.fav ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>' + '</button></div></div>'; }).join('') + '</div>' : '<p style="font-size:12.5px;color:var(--dim);margin:0">No decks yet. Build some on the Decks page.</p>';
        }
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

    function renderSide() {
        var side = el.querySelector('.pf-side');
        var top = side.scrollTop;
        var custom = /^#[0-9a-f]{6}$/i.test(data.accent || '');
        var h = '<div class="pf-h">Page colour</div><div class="pf-tones">' + TONES.slice(0, 5).map(function (t) { return '<button type="button" class="pf-tone' + ((data.accent || 'violet') === t[0] ? ' on' : '') + '" data-accent="' + t[0] + '" title="' + t[0] + '" style="background:' + t[1] + '"></button>'; }).join('') +
            '<button type="button" class="pf-tone pf-wheel' + (custom ? ' on' : '') + '" title="Pick any colour" data-wheel="accent" data-hex="' + (custom ? data.accent : '') + '"' + (custom ? ' style="--pick:' + data.accent + '"' : '') + '></button></div>';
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
            if (a) {
                var k = a.dataset.a;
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
            if (nb) { data.blocks.push(BLOCKS[nb.dataset.new].make()); open = data.blocks.length - 1; renderSide(); snapshot(); setTimeout(function () { var x = el.querySelector('.pf-blk.open'); if (x) x.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30); return; }
            var acc = t.closest('[data-accent]');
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
        var phone = mode === 'phone' || window.innerWidth < 900;
        var w = phone ? 390 : 1280, h = phone ? 844 : Math.max(720, Math.round(H * 1280 / Math.max(W, 1)));
        var s = Math.min(1, W / w, phone ? H / h : 1);
        frame.classList.toggle('phone', phone);
        frame.style.width = w + 'px'; frame.style.height = (phone ? h : Math.round(H / s)) + 'px';
        frame.style.transform = 'translateX(-50%) scale(' + s + ')';
    }

    function publish(btn) {
        if (!dirty()) { ctx.toast('Already live: nothing new to publish'); return; }
        data.v = 1; data.updated = new Date().toISOString();
        if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Publishing…'; }
        function done() { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t || 'Publish'; } }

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
            pub = live && Array.isArray(live.blocks) ? clone(live) : clone(DEFAULTS.tabletop);
            var draft = null; try { draft = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { }
            data = draft && draft.data && Array.isArray(draft.data.blocks) ? draft.data : clone(pub);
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
