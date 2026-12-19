'use strict';
const BNP=/[?&]bnp=1\b/.test(location.search);
if(BNP)document.documentElement.classList.add('bnp');
const BN_MOVE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/></svg>';
function bnArts(d){const cm=cmdrArts(d);if(isDuo(d)){const[a,b]=d.flip?[cm[1],cm[0]]:cm;return{kind:d.duo==='blend'?'blend':'split',a,b}}return{kind:'one',a:d.art||cm[0]||''}}
const bnKey=A=>A.kind==='one'?(A.a||''):A.a+'|'+A.b;
function bn3(v){const a=Array.isArray(v)?v:[],c=(x,lo,hi,df)=>{x=+x;return isFinite(x)?Math.max(lo,Math.min(hi,x)):df};return[c(a[0],0,100,50),c(a[1],0,100,25),c(a[2],1,2.5,1)]}
function bnFrames(d){const A=bnArts(d),o=d.bn&&d.bn.k===bnKey(A)?d.bn:null,g=(s,w)=>bn3(o&&o[s]&&o[s][w]);return{A,d:{a:g('d','a'),b:g('d','b')},m:{a:g('m','a'),b:g('m','b')}}}
const bnVars=(F,w)=>`--bp:${F.d[w][0]}% ${F.d[w][1]}%;--bz:${F.d[w][2]};--bpm:${F.m[w][0]}% ${F.m[w][1]}%;--bzm:${F.m[w][2]}`;
function bannerBG(d){const F=bnFrames(d),A=F.A;if(!A.a)return'<div class="bg"></div>';
 const lay=w=>`<span class="L${w}"><i class="b${w}" data-w="${w}" style="background-image:url('${esc(A[w])}');${bnVars(F,w)}"></i></span>`;
 return`<div class="bg ${A.kind}"><div class="lay">${lay('a')}${A.kind!=='one'?lay('b'):''}${A.kind==='split'?`<span class="bline bd">${DUOLINE.replace('x1="58" y1="-2" x2="42"','x1="74" y1="-2" x2="58"').replace('x1="58" y1="-2" x2="42"','x1="74" y1="-2" x2="58"')}</span><span class="bline bm">${DUOLINE}</span>`:''}</div></div>`}
const bnCanFrame=d=>!UI.pub&&!BNP&&!!bnArts(d).a;

let BNF=null;
function bnStart(){if(BNF||!deck||!bnCanFrame(deck))return;const ban=document.querySelector('.banner');if(!ban)return;
 const F=bnFrames(deck),onPhone=matchMedia('(max-width:600px)').matches;BNF={F,dev:onPhone?'m':'d',w:'a',ban,phone:null,drag:null,onPhone};
 ban.classList.add('framing');document.body.classList.add('bnfr-on');
 const hit=document.createElement('div');hit.className='bnhit';hit.innerHTML='<span class="bntip">Drag the art to frame it</span>';ban.appendChild(hit);
 const bar=document.createElement('div');bar.className='bnbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Frame the banner');
 bar.innerHTML=`<span class="bnh">Frame banner</span>
  <div class="bnseg${onPhone?' hide':''}" data-g="dev"><button type="button" data-dev="d">Computer</button><button type="button" data-dev="m">Phone</button></div>
  ${F.A.kind!=='one'?`<div class="bnseg" data-g="w"><button type="button" data-w="a" aria-pressed="true">Left art</button><button type="button" data-w="b" aria-pressed="false">Right art</button></div>`:''}
  <label class="bnz">Zoom<input type="range" min="1" max="2.5" step="0.01" value="1" aria-label="Zoom"></label>
  <button type="button" class="btn sm ghost" data-bn="reset">Reset</button><button type="button" class="btn sm ghost" data-bn="cancel">Cancel</button><button type="button" class="btn sm go" data-bn="done">Done</button>`;
 document.body.appendChild(bar);BNF.hit=hit;BNF.bar=bar;
 bar.addEventListener('click',bnBarClick);bar.querySelector('.bnz input').addEventListener('input',e=>{const f=bnCur();f[2]=+e.target.value;bnPaint()});
 hit.addEventListener('pointerdown',bnDown);addEventListener('keydown',bnKeyDown,true);
 bnSync();bnPaint()}
const bnCur=()=>BNF.F[BNF.dev][BNF.w];
function bnLayers(){const r=[...BNF.ban.querySelectorAll('.bg .lay i')],fr=bnIfr();if(fr)r.push(...fr.contentDocument.querySelectorAll('.banner .bg .lay i'));return r}
function bnPaint(){const F=BNF.F;
 BNF.ban.querySelectorAll('.bg .lay i').forEach(i=>i.setAttribute('style',i.getAttribute('style').replace(/--bp:[^;]*;--bz:[^;]*;--bpm:[^;]*;--bzm:[^;]*/,bnVars(F,i.dataset.w))));
 {const fr=bnIfr();if(fr)fr.contentDocument.querySelectorAll('.banner .bg .lay i').forEach(i=>{const f=F.m[i.dataset.w];if(!f)return;i.style.setProperty('--bpm',f[0]+'% '+f[1]+'%');i.style.setProperty('--bzm',f[2])})}
 bnLayers().forEach(i=>i.classList.toggle('act',F.A.kind!=='one'&&i.dataset.w===BNF.w))}
function bnSync(){const b=BNF.bar;b.querySelectorAll('[data-dev]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.dev===BNF.dev));b.querySelectorAll('[data-w]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.w===BNF.w));b.querySelector('.bnz input').value=bnCur()[2]}
function bnIfr(){const fr=BNF&&BNF.phone&&BNF.phone.querySelector('iframe');try{return fr&&fr.contentDocument&&fr.contentDocument.querySelector('.banner')?fr:null}catch(e){return null}}
function bnFit(){const fr=bnIfr();if(!fr||!BNF.phone)return;const ban=fr.contentDocument.querySelector('.banner'),r=ban.getBoundingClientRect(),hit=BNF.phone.querySelector('.bnhit');
 const h=Math.min(Math.ceil(r.bottom)+24,innerHeight-190,844);BNF.phone.querySelector('.bnpf').style.height=h+'px';hit.style.top=r.top+'px';hit.style.height=Math.min(r.height,h-r.top)+'px';hit.hidden=false;BNF.phone.classList.add('ready');bnPaint()}
function bnPhone(on){if(on&&!BNF.phone){const p=document.createElement('div');p.className='bnphone';
  const src=location.pathname+'?bnp=1#d='+encodeURIComponent(deck.id);
  p.innerHTML=`<div class="bnpf"><iframe title="Phone preview of this deck page" src="${esc(src)}" scrolling="no" tabindex="-1"></iframe><div class="bnhit" hidden><span class="bntip">Drag to frame it for phones</span></div><div class="bnload">Loading the phone view…</div></div><p class="bnpn">Your deck page on a phone</p>`;
  const bd=document.createElement('div');bd.className='bnbd';document.body.appendChild(bd);document.body.appendChild(p);BNF.phone=p;BNF.bd=bd;p.querySelector('.bnhit').addEventListener('pointerdown',bnDown);BNF.ban.classList.add('dimmed');
  const fr=p.querySelector('iframe');let tries=0;const wait=()=>{if(!BNF||BNF.phone!==p)return;if(bnIfr()){setTimeout(bnFit,250);setTimeout(bnFit,900);return}if(++tries<80)setTimeout(wait,100)};fr.addEventListener('load',wait);wait()}
 if(!on&&BNF.phone){BNF.phone.remove();BNF.bd.remove();BNF.phone=BNF.bd=null;BNF.ban.classList.remove('dimmed')}}
function bnBarClick(e){const t=e.target.closest('button');if(!t)return;
 if(t.dataset.dev){BNF.dev=t.dataset.dev;bnPhone(BNF.dev==='m');bnSync();bnPaint();return}
 if(t.dataset.w){BNF.w=t.dataset.w;bnSync();bnPaint();return}
 const k=t.dataset.bn;if(k==='reset'){BNF.F[BNF.dev][BNF.w]=[50,25,1];bnSync();bnPaint()}else if(k==='cancel')bnEnd(false);else if(k==='done')bnEnd(true)}
function bnKeyDown(e){if(!BNF)return;if(e.key==='Escape'){e.stopPropagation();e.preventDefault();bnEnd(false)}}
function bnBox(hit){if(hit.closest('.bnphone')){const fr=bnIfr();if(!fr)return null;const o=fr.getBoundingClientRect(),lay=fr.contentDocument.querySelector('.banner .bg .lay'),sh=r=>({left:r.left+o.left,top:r.top+o.top,width:r.width,height:r.height});return{L:sh(lay.getBoundingClientRect()),part:w=>sh(lay.querySelector('.L'+w).getBoundingClientRect())}}
 const lay=hit.parentElement.querySelector('.lay');return{L:lay.getBoundingClientRect(),part:w=>lay.querySelector('.L'+w).getBoundingClientRect()}}
function bnDown(e){if(e.button>0)return;e.preventDefault();const B=bnBox(e.currentTarget);if(!B)return;const L=B.L;
 if(BNF.F.A.kind!=='one'){const x=(e.clientX-L.left)/L.width,y=(e.clientY-L.top)/L.height,ph=!!e.currentTarget.closest('.bnphone')||BNF.onPhone,edge=BNF.F.A.kind==='split'?(ph?.58:.74)-.16*y:(ph?.5:.6);const w=x<edge?'a':'b';if(w!==BNF.w){BNF.w=w;bnSync();bnPaint()}}
 const R=B.part(BNF.w);
 const f=bnCur(),u=BNF.F.A[BNF.w],[iw,ih]=natOf(u),s=Math.max(R.width/iw,R.height/ih)*f[2],ox=Math.max(1,iw*s-R.width),oy=Math.max(1,ih*s-R.height);
 BNF.drag={x:e.clientX,y:e.clientY,f0:f.slice(),ox:iw*s-R.width>2?ox:0,oy:ih*s-R.height>2?oy:0,id:e.pointerId,el:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.classList.add('grab');
 e.currentTarget.onpointermove=bnMove;e.currentTarget.onpointerup=e.currentTarget.onpointercancel=bnUp}
function bnMove(e){const g=BNF&&BNF.drag;if(!g||e.pointerId!==g.id)return;const f=bnCur();
 if(g.ox)f[0]=Math.max(0,Math.min(100,g.f0[0]-(e.clientX-g.x)/g.ox*100));if(g.oy)f[1]=Math.max(0,Math.min(100,g.f0[1]-(e.clientY-g.y)/g.oy*100));bnPaint()}
function bnUp(e){const g=BNF&&BNF.drag;if(!g)return;g.el.classList.remove('grab');g.el.onpointermove=g.el.onpointerup=g.el.onpointercancel=null;BNF.drag=null}
function bnEnd(save){if(!BNF)return;const F=BNF.F;removeEventListener('keydown',bnKeyDown,true);bnPhone(false);BNF.bar.remove();BNF.hit.remove();BNF.ban.classList.remove('framing');document.body.classList.remove('bnfr-on');BNF=null;
 if(save){const r=v=>v.map(x=>Math.round(x*100)/100),one=F.A.kind==='one';deck.bn={k:bnKey(F.A),d:one?{a:r(F.d.a)}:{a:r(F.d.a),b:r(F.d.b)},m:one?{a:r(F.m.a)}:{a:r(F.m.a),b:r(F.m.b)}};change();toast('Banner framed')}
 else render()}
document.addEventListener('click',e=>{if(e.target.closest('[data-bnframe]')){e.preventDefault();bnStart()}});
