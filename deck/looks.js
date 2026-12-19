'use strict';
const TONES=[['violet','#a855f7'],['rose','#ff6b6b'],['amber','#ffb783'],['green','#10b981'],['blue','#60a5fa'],['white','#ede8dc']];
const TONE=Object.fromEntries(TONES);
const isHex=v=>/^#[0-9a-f]{6}$/i.test(v||'');
const toneHex=t=>TONE[t]||(isHex(t)?t:'');
const MANAC={W:'#f3e2b0',U:'#5aa9e6',B:'#b59ccc',R:'#f0705a',G:'#4fbf7f'};
const PINIC='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15 3l6 6-3 1-4 4 1 5-2 1-4-5-5 5-1-1 5-5-5-4 1-2 5 1 4-4z"/></svg>';
const DUOLINE='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="58" y1="-2" x2="42" y2="102" stroke="#ffe8c8" stroke-width="7" opacity=".4" style="filter:blur(3px)" vector-effect="non-scaling-stroke"/><line x1="58" y1="-2" x2="42" y2="102" stroke="#fff4e6" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';
function deckTint(d){if(!d.tint)return null;
 if(d.tint==='match'){const cs=dCI(d).map(c=>MANAC[c]);if(!cs.length)cs.push('#cfcfd8');return{tc:cs[0],tg:cs.length===1?cs[0]:`linear-gradient(115deg,${cs.map((c,i)=>`${c} ${Math.round(i/(cs.length-1)*100)}%`).join(',')})`}}
 const c=toneHex(d.tint);return c?{tc:c,tg:c}:null}
function matchGrad(d){const cs=dCI(d).map(c=>MANAC[c]);return cs.length>1?`conic-gradient(${cs.concat(cs[0]).join(',')})`:(cs[0]||'#cfcfd8')}
const isFoil=d=>!!d.fav&&d.foil!==false;
const posOf=(o,u)=>{const p=o&&o.pos&&o.pos[u];return Array.isArray(p)&&p.length===2?p:[50,22]};
const bgAt=(o,u)=>u?`background-image:url('${esc(u)}');background-position:${posOf(o,u)[0]}% ${posOf(o,u)[1]}%`:'';
const cmdrArts=d=>dCmdr(d).map(e=>e.card.art).filter(Boolean);
const isDuo=d=>!d.art&&cmdrArts(d).length>1;
function deckArtHTML(d){const cm=cmdrArts(d);
 if(!isDuo(d)){const u=d.art||cm[0]||'';return `<div class="art"><i class="a" data-u="${esc(u)}" style="${bgAt(d,u)}"></i></div>`}
 const[a,b]=d.flip?[cm[1],cm[0]]:cm,st=d.duo==='blend'?'blend':'split';
 return `<div class="art duo ${st}"><i class="a" data-u="${esc(a)}" style="${bgAt(d,a)}"></i><i class="b" data-u="${esc(b)}" style="${bgAt(d,b)}"></i>${DUOLINE}</div>`}
const labsOf=d=>Array.isArray(d.labels)?d.labels.filter(l=>l&&l.n).slice(0,3):[];
const labTone=l=>toneHex(l.t)||'#a855f7';
const labHTML=l=>`<span class="lab"><i class="ldot" style="background:${labTone(l)};box-shadow:0 0 8px ${labTone(l)}"></i>${esc(l.n)}</span>`;
function allLabels(all){const m=new Map();(all||load()).forEach(d=>labsOf(d).forEach(l=>{const k=l.n.toLowerCase();const o=m.get(k)||{n:l.n,t:l.t,c:0};o.c++;m.set(k,o)}));return[...m.values()].sort((a,b)=>b.c-a.c||a.n.localeCompare(b.n))}
const LPV=()=>{const v=window.TTLibPrefs?TTLibPrefs.get():{};return v&&typeof v==='object'?v:{}};
function folderLook(f){const v=LPV();return Object.assign({},(v.folders&&v.folders[f])||{})}
function saveLibPrefs(fn){const v=JSON.parse(JSON.stringify(LPV()));fn(v);if(window.TTLibPrefs)TTLibPrefs.set(v)}
function setFolderLook(f,o){saveLibPrefs(v=>{v.folders=v.folders||{};const c={};if(o.cover&&o.cover!=='mosaic')c.cover=o.cover;if(o.cover&&o.cover!=='mosaic'&&o.pos&&o.pos[o.cover])c.pos={[o.cover]:o.pos[o.cover]};if(o.tint)c.tint=o.tint;if(typeof o.ord==='number'&&isFinite(o.ord))c.ord=o.ord;if(typeof o.sec==='string'&&o.sec)c.sec=o.sec;if(Object.keys(c).length)v.folders[f]=c;else delete v.folders[f]})}
function renameFolderLook(a,b){saveLibPrefs(v=>{if(v.folders&&v.folders[a]){v.folders[b]=v.folders[a];delete v.folders[a]}})}
function dropFolderLook(f){saveLibPrefs(v=>{if(v.folders)delete v.folders[f]})}
const NAT={};
function natOf(u){if(NAT[u])return NAT[u];NAT[u]=[626,457];const im=new Image();im.onload=()=>{if(im.naturalWidth)NAT[u]=[im.naturalWidth,im.naturalHeight]};im.src=u;return NAT[u]}

let LK=null,LKFOCUS=null,LKNEW='rose',LKHITS=null;
function lkDeck(){return LK&&LK.kind==='deck'?load().find(d=>d.id===LK.id):null}
function lkEditDeck(fn){const all=load(),d=all.find(x=>x.id===LK.id);if(!d)return;fn(d);d.lt=Date.now();store(all)}
function prunePos(o,keep){if(!o.pos)return;const k=new Set(keep.filter(Boolean));Object.keys(o.pos).forEach(u=>{if(!k.has(u))delete o.pos[u]});if(!Object.keys(o.pos).length)delete o.pos}
function lkSwatches(kind,cur,opt){const hex=isHex(cur);
 return `<div class="tones" data-row="${kind}">`+(opt.none?`<button type="button" class="tone none${!cur?' on':''}" data-sw="${kind}" data-v="" title="No color" aria-label="No color"></button>`:'')+
  TONES.map(t=>`<button type="button" class="tone${cur===t[0]?' on':''}" data-sw="${kind}" data-v="${t[0]}" title="${t[0]}" aria-label="${t[0]}" style="background:${t[1]}"></button>`).join('')+
  `<button type="button" class="tone wheel${hex?' on':''}" title="Pick any color" aria-label="Pick any color" data-wheel="${kind}" data-hex="${hex?cur:''}"${hex?` style="--pick:${cur}"`:''}></button>`+
  (opt.match?`<button type="button" class="tone match${cur==='match'?' on':''}" data-sw="${kind}" data-v="match" style="--mg:${opt.match}"><i></i>Deck colors</button>`:'')+'</div>'}
const artBtn=(u,name,on,extra='')=>`<button type="button" data-cover="${esc(u)}" data-cname="${esc(name||'')}" aria-pressed="${!!on}" style="background-image:url('${esc(u)}')"${extra}><span>${esc(name||'')}</span></button>`;
function deckChoices(d){const seen=new Set(cmdrArts(d)),out=[];
 for(const e of d.cards){if(out.length>=8)break;const c=e.card;if(!c||!c.art||e.section==='cmdr'||seen.has(c.art)||isLand(c))continue;seen.add(c.art);out.push({u:c.art,n:c.name})}
 return out}
function lkHits(){if(!LKHITS)return'';if(LKHITS==='busy')return'<p class="sub">Searching…</p>';if(typeof LKHITS==='string')return`<p class="sub">${esc(LKHITS)}</p>`;
 return`<div class="arts">${LKHITS.map(h=>artBtn(h.u,h.n,LK.kind==='deck'?lkDeck()?.art===h.u:folderLook(LK.id).cover===h.u)).join('')}</div>`}
const lkSearch=`<form class="csearch" data-lksearch><input type="search" name="q" placeholder="Search any card for its art" aria-label="Search any card for its art"><button class="btn" type="submit">Search</button></form><div data-lkhits>${''}</div>`;
function folderTileLive(f){const ds=load().filter(d=>d.folder===f).sort((a,b)=>(b.at||0)-(a.at||0));return folderTile(f,ds,true)}
function lkDraw(){const O=$('cust');if(!O||!LK)return;const B=O.querySelector('.cbody');const st=B.scrollTop;
 if(LK.kind==='folder'){const f=LK.id,L=folderLook(f),ds=load().filter(d=>d.folder===f).sort((a,b)=>(b.at||0)-(a.at||0));
  O.querySelector('h2').textContent='Customize folder';
  const seen=new Set(),opts=[];ds.forEach(d=>{const u=dArt(d);if(u&&!seen.has(u)&&opts.length<8){seen.add(u);opts.push({u,n:d.name})}});
  const one=L.cover&&L.cover!=='mosaic';
  B.innerHTML=`<div class="live" id="lkLive"><div id="lkTile">${folderTileLive(f)}</div>${one?'<span class="tip">Drag the art to frame it</span>':''}</div>
   <section><h3>Folder cover</h3><p class="sub">The three newest decks inside, or one picture.</p>
    <div class="arts"><button type="button" class="mosb" data-cover="mosaic" aria-pressed="${!one}">${[0,1,2].map(k=>`<i style="${ds[k]&&dArt(ds[k])?`background-image:url('${esc(dArt(ds[k]))}')`:''}"></i>`).join('')}<span>Newest decks</span></button>${opts.map(o=>artBtn(o.u,o.n,L.cover===o.u)).join('')}</div>
    ${lkSearch}</section>
   <section><h3>Folder color</h3>${lkSwatches('ftint',L.tint,{none:true})}</section>`}
 else{const d=lkDeck();if(!d){lkClose();return}
  O.querySelector('h2').textContent='Customize tile';
  const cm=dCmdr(d).filter(e=>e.card.art),duo=cm.length>1,labs=labsOf(d),have=new Set(labs.map(l=>l.n.toLowerCase()));
  const pool=allLabels().filter(l=>!have.has(l.n.toLowerCase())).slice(0,40);
  B.innerHTML=`<div class="live" id="lkLive"><div id="lkTile">${deckTile(d,false,true)}</div><span class="tip">Drag the art to frame it</span></div>
   <section><h3>Cover art</h3><p class="sub">Your commander, a card from the deck, or any card.</p>
    <div class="arts">${duo?`<button type="button" class="duob${d.duo==='blend'?' blend':''}" data-cover="__duo" aria-pressed="${isDuo(d)}"><i class="a" style="background-image:url('${esc(cm[d.flip?1:0].card.art)}')"></i><i class="b" style="background-image:url('${esc(cm[d.flip?0:1].card.art)}')"></i>${DUOLINE}<span>Both commanders</span></button>`:''}${cm.map(e=>artBtn(e.card.art,e.card.name,d.art?d.art===e.card.art:!duo)).join('')}${deckChoices(d).map(o=>artBtn(o.u,o.n,d.art===o.u)).join('')}</div>
    ${lkSearch}</section>
   ${isDuo(d)?`<section><h3>Both commanders</h3><div class="row"><span class="seg2" role="group" aria-label="Style"><button type="button" data-duo="split" aria-pressed="${d.duo!=='blend'}">Split</button><button type="button" data-duo="blend" aria-pressed="${d.duo==='blend'}">Blend</button></span><button class="btn" type="button" data-flip>Flip sides</button></div></section>`:''}
   <section><h3>Tile color</h3><p class="sub">Tints the edge and the bottom of the tile.</p>${lkSwatches('tint',d.tint,{none:true,match:matchGrad(d)})}</section>
   <section><h3>Labels</h3><p class="sub">Up to three per deck. Labels you make show up as filters on your page.${labs.length>=3?' Remove one to add another.':''}</p>
    ${labs.length?`<div class="chips">${labs.map(l=>`<button class="lf on" type="button" data-lab="${esc(l.n)}" aria-label="Remove label ${esc(l.n)}" title="Remove"><i class="ldot" style="background:${labTone(l)}"></i>${esc(l.n)}<span class="lx" aria-hidden="true">✕</span></button>`).join('')}</div>`:''}
    <div class="newlab"><datalist id="nlList">${pool.map(l=>`<option value="${esc(l.n)}"></option>`).join('')}</datalist><div class="r"><input id="nlName" maxlength="18" placeholder="${labs.length?'Add another label':'Make a label'}" aria-label="New label name" list="nlList" autocomplete="off"${labs.length>=3?' disabled':''}><button class="btn" type="button" id="nlAdd"${labs.length>=3?' disabled':''}>Add</button></div>${lkSwatches('label',LKNEW,{})}</div></section>
   <section><div class="sw"><span><b>Favorite</b><small>Favorites get a foil finish that catches the light.</small></span><button class="tg2" type="button" role="switch" aria-checked="${!!d.fav}" aria-label="Favorite" data-favsw></button></div>
    <div class="sw${d.fav?'':' off'}"><span><b>Foil finish</b><small>${d.fav?'Turn off if you want a plain favorite.':'Star the deck first.'}</small></span><button class="tg2" type="button" role="switch" aria-checked="${isFoil(d)}" aria-label="Foil finish" data-foil${d.fav?'':' disabled'}></button></div></section>
   <section><div class="sw"><span><b>Pin to the top</b><small>Shows big. First in most sorts, or anywhere you put it in Your order. Up to two pinned decks per section.</small></span><button class="tg2" type="button" role="switch" aria-checked="${!!d.pin}" aria-label="Pin to the top" data-pin></button></div></section>`}
 const H=B.querySelector('[data-lkhits]');if(H)H.innerHTML=lkHits();
 B.scrollTop=st;lkBindLive()}
function lkRefresh(){const t=$('lkTile');if(t&&LK){if(LK.kind==='deck'){const d=lkDeck();if(d)t.innerHTML=deckTile(d,false,true)}else t.innerHTML=folderTileLive(LK.id);lkBindLive()}if(!deck)library()}
function lkBindLive(){const t=document.querySelector('#lkTile > div');if(!t)return;let st=null;
 t.onpointerdown=e=>{const r=t.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;let layer;
  if(LK.kind==='folder'){layer=t.querySelector('.mos.one i');if(!layer)return}
  else{const art=t.querySelector('.art');if(!art)return;const duo=art.classList.contains('duo');
   const side=duo?(fx<(art.classList.contains('split')?0.58-0.16*fy:0.5)?'a':'b'):'a';layer=art.querySelector('.'+side)}
  const u=layer.dataset.u;if(!u)return;const lr=layer.getBoundingClientRect(),n=natOf(u),s=Math.max(lr.width/n[0],lr.height/n[1]);
  const src=LK.kind==='deck'?lkDeck():folderLook(LK.id);
  st={u,x:e.clientX,y:e.clientY,p:posOf(src,u).slice(),ox:n[0]*s-lr.width,oy:n[1]*s-lr.height,layer,now:null};
  t.setPointerCapture(e.pointerId);$('lkLive').classList.add('moved')};
 t.onpointermove=e=>{if(!st)return;
  const nx=st.ox>1?st.p[0]-(e.clientX-st.x)/st.ox*100:st.p[0],ny=st.oy>1?st.p[1]-(e.clientY-st.y)/st.oy*100:st.p[1];
  st.now=[Math.round(Math.max(0,Math.min(100,nx))),Math.round(Math.max(0,Math.min(100,ny)))];
  st.layer.style.backgroundPosition=st.now[0]+'% '+st.now[1]+'%'};
 const end=()=>{if(!st)return;const s=st;st=null;if(!s.now)return;
  if(LK.kind==='deck')lkEditDeck(d=>{d.pos=d.pos||{};d.pos[s.u]=s.now;prunePos(d,[d.art,...cmdrArts(d)])});
  else{const L=folderLook(LK.id);L.pos={[s.u]:s.now};setFolderLook(LK.id,L)}
  if(!deck)library()};
 t.onpointerup=end;t.onpointercancel=end}
function lkOpen(kind,id){if(window.NoctemWheel)NoctemWheel.close();LK={kind,id};LKHITS=null;LKFOCUS=document.activeElement;
 let O=$('cust');if(!O){O=document.createElement('div');O.id='cust';O.innerHTML='<div class="bd" data-lkx></div><div class="pn" role="dialog" aria-modal="true" aria-labelledby="custT"><header><h2 id="custT"></h2><button class="btn sm ghost" type="button" data-lkx aria-label="Close">✕</button></header><div class="cbody"></div></div>';document.body.appendChild(O);lkBind(O)}
 O.classList.add('on');document.documentElement.classList.add('lk-open');lkDraw();O.querySelector('header [data-lkx]').focus()}
function lkClose(){if(window.NoctemWheel)NoctemWheel.close();const O=$('cust');if(O)O.classList.remove('on');document.documentElement.classList.remove('lk-open');LK=null;if(LKFOCUS&&document.contains(LKFOCUS))LKFOCUS.focus()}
function lkColour(kind,v){
 if(kind==='label'){LKNEW=v;const row=document.querySelector('#cust [data-row="label"]');if(row)lkMark(row,v);return}
 if(kind==='tint')lkEditDeck(d=>{if(v)d.tint=v;else delete d.tint});
 else if(kind==='ftint'){const L=folderLook(LK.id);L.tint=v||'';setFolderLook(LK.id,L)}
 const row=document.querySelector(`#cust [data-row="${kind}"]`);if(row)lkMark(row,v);lkRefresh()}
function lkMark(row,v){const hex=isHex(v);row.querySelectorAll('.tone').forEach(b=>b.classList.toggle('on',b.classList.contains('wheel')?hex:(b.dataset.v===(v||'')&&!hex)));const wb=row.querySelector('.wheel');if(wb&&hex){wb.style.setProperty('--pick',v);wb.dataset.hex=v}}
async function lkFind(q){q=q.trim();if(!q)return;LKHITS='busy';const H=document.querySelector('#cust [data-lkhits]');if(H)H.innerHTML=lkHits();
 try{const r=await sf('/cards/search?q='+encodeURIComponent(q)+'&unique=art&order=name');
  const hits=[];for(const c of (r&&r.data)||[]){const u=c.image_uris?.art_crop||c.card_faces?.[0]?.image_uris?.art_crop;if(u)hits.push({u,n:c.name});if(hits.length>=9)break}
  LKHITS=hits.length?hits:'No cards found.'}
 catch(e){LKHITS=/404|not found|no cards/i.test(String(e&&e.message))?'No cards found.':'Card search is not answering right now.'}
 const H2=document.querySelector('#cust [data-lkhits]');if(H2)H2.innerHTML=lkHits()}
function lkBind(O){
 O.addEventListener('submit',e=>{const f=e.target.closest('[data-lksearch]');if(!f)return;e.preventDefault();lkFind(f.q.value)});
 O.addEventListener('keydown',e=>{if(e.key==='Escape'&&!(window.NoctemWheel&&NoctemWheel.isOpen())){e.stopPropagation();lkClose()}
  if(e.key==='Enter'&&e.target.id==='nlName'){e.preventDefault();$('nlAdd').click()}});
 O.addEventListener('click',e=>{const t=e.target;
  if(t.closest('[data-lkx]')){lkClose();return}
  const wb=t.closest('[data-wheel]');if(wb){const kind=wb.dataset.wheel,cur=kind==='label'?LKNEW:kind==='tint'?lkDeck()?.tint:folderLook(LK.id).tint;
   NoctemWheel.open(wb,wb.dataset.hex||toneHex(cur)||'#a855f7',hex=>lkColour(kind,hex));return}
  const sw=t.closest('[data-sw]');if(sw){lkColour(sw.dataset.sw,sw.dataset.v);return}
  const cv=t.closest('[data-cover]');if(cv){const u=cv.dataset.cover;
   if(LK.kind==='folder'){const L=folderLook(LK.id);L.cover=u;setFolderLook(LK.id,L)}
   else lkEditDeck(d=>{const cm=cmdrArts(d);if(u==='__duo'||(cm.length===1&&u===cm[0])){delete d.art;delete d.cover}else{d.art=u;d.cover=cv.dataset.cname||''}prunePos(d,[d.art,...cm])});
   lkDraw();if(!deck)library();return}
  const du=t.closest('[data-duo]');if(du){lkEditDeck(d=>{if(du.dataset.duo==='blend')d.duo='blend';else delete d.duo});lkDraw();if(!deck)library();return}
  if(t.closest('[data-flip]')){lkEditDeck(d=>{if(d.flip)delete d.flip;else d.flip=true});lkRefresh();return}
  const lb=t.closest('[data-lab]');if(lb&&!lb.disabled){const n=lb.dataset.lab;lkEditDeck(d=>{const L=labsOf(d),i=L.findIndex(l=>l.n.toLowerCase()===n.toLowerCase());if(i>=0)L.splice(i,1);else if(L.length<3)L.push({n,t:lb.dataset.lt||'violet'});if(L.length)d.labels=L;else delete d.labels});lkDraw();if(!deck)library();return}
  if(t.closest('#nlAdd')){const i=$('nlName'),n=(i.value||'').trim().replace(/\s+/g,' ').slice(0,18);if(!n){i.focus();return}
   lkEditDeck(d=>{const L=labsOf(d);if(L.length>=3||L.some(l=>l.n.toLowerCase()===n.toLowerCase()))return;const ex=allLabels().find(l=>l.n.toLowerCase()===n.toLowerCase());L.push({n:ex?ex.n:n,t:ex?ex.t:LKNEW});d.labels=L});
   lkDraw();if(!deck)library();const ni=$('nlName');if(ni&&!ni.disabled)ni.focus();return}
  if(t.closest('[data-favsw]')){lkEditDeck(d=>{d.fav=!d.fav;delete d.foil});lkDraw();if(!deck)library();return}
  const fo=t.closest('[data-foil]');if(fo&&!fo.disabled){lkEditDeck(d=>{if(d.foil===false)delete d.foil;else d.foil=false});lkDraw();if(!deck)library();return}
  if(t.closest('[data-pin]')){const all=load(),d=all.find(x=>x.id===LK.id);if(!d)return;const on=!d.pin,now=Date.now();
   if(on)d.pin=now;else delete d.pin;d.lt=now;const cut=on?pinTrim(all,new Set([d.id]),now):0;store(all);if(cut)toast('Up to two pinned decks per section, so the oldest pin was removed');lkDraw();if(!deck)library();return}})}
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let FOILRAF=0;
document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||document.body.classList.contains('arr'))return;const t=e.target.closest&&e.target.closest('.decks2 .dk2.foiled');
 document.querySelectorAll('.dk2.lit').forEach(x=>{if(x!==t){x.classList.remove('lit');x.style.removeProperty('--rx');x.style.removeProperty('--ry')}});
 if(!t)return;cancelAnimationFrame(FOILRAF);FOILRAF=requestAnimationFrame(()=>{const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  t.style.setProperty('--mx',(x*100).toFixed(1)+'%');t.style.setProperty('--my',(y*100).toFixed(1)+'%');
  if(!RM.matches){t.style.setProperty('--rx',((0.5-y)*6).toFixed(2)+'deg');t.style.setProperty('--ry',((x-0.5)*8).toFixed(2)+'deg')}t.classList.add('lit')})},{passive:true});
function adoptSort(){const ps=LPV().sort;if(ps&&typeof ps.s==='string'&&SORTN[ps.s]&&(ps.d==='asc'||ps.d==='desc')&&(ps.s!==LIB.sort||ps.d!==LIB.dir)){LIB.sort=ps.s;LIB.dir=ps.d;try{localStorage.setItem(LIBK,JSON.stringify({sort:LIB.sort,dir:LIB.dir,view:LIB.view}))}catch{}return true}return false}
adoptSort();
document.addEventListener('tt-libprefs',()=>{adoptSort();if(!deck)library()});
