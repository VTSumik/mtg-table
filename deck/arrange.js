'use strict';
const GRIPIC='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
const isOrd=v=>typeof v==='number'&&isFinite(v);
const fOrd=f=>{const o=folderLook(f).ord;return isOrd(o)?o:null};
function byOrd(a,b){const x=a.o,y=b.o;
 if(x!==null&&y!==null)return x-y||a.t-b.t;
 if(x!==null)return y===null&&b.kind==='f'?1:-1;
 if(y!==null)return a.kind==='f'?-1:1;
 if(a.kind!==b.kind)return a.kind==='f'?-1:1;
 return a.kind==='f'?a.f.localeCompare(b.f):(b.d.at||0)-(a.d.at||0)}
function mixItems(decks,folders){const it=[...folders.map((f,i)=>({kind:'f',k:'f:'+f,f,o:fOrd(f),t:i})),...decks.map((d,i)=>({kind:'d',k:'d:'+d.id,d,o:isOrd(d.ord)?d.ord:null,t:i}))];
 return it.sort(byOrd)}
const cmpDeckOrd=(a,b)=>byOrd({kind:'d',d:a,o:isOrd(a.ord)?a.ord:null,t:0},{kind:'d',d:b,o:isOrd(b.ord)?b.ord:null,t:0});
function arrItems(decks,folders){if(LIB.sort==='custom')return mixItems(decks,folders);
 const ds=libListBase(decks).map(d=>({kind:'d',k:'d:'+d.id,d,o:isOrd(d.ord)?d.ord:null})),fs=folders.map(f=>({kind:'f',k:'f:'+f,f,o:fOrd(f)}));
 return [...ds.filter(x=>x.d.pin),...fs,...ds.filter(x=>!x.d.pin)]}
function arrGroups(){const all=load();
 if(LIB.folder)return [{id:'',s:null,items:arrItems(all.filter(d=>d.folder===LIB.folder),[])}];
 const S=secList(),ids=new Set(S.map(s=>s.id)),decks=all.filter(d=>!d.folder),folders=folderList(all);
 return [{id:'',s:null},...S.map(s=>({id:s.id,s}))].map(G=>Object.assign(G,{items:arrItems(decks.filter(d=>dSec(d,ids)===G.id),folders.filter(f=>fSec(f,ids)===G.id))}))}
function arrChips(ar,name){return `<span class="achips"><button class="no" type="button" data-apos="${esc(ar.k)}" title="Move to position" aria-label="Position ${ar.n}. Move ${esc(name)} to another position">${ar.n}</button><span class="gp agrip">${GRIPIC}Drag</span></span>`}
function arrBox(G){let n=0;const multi=G.items.length>1;
 return `<div class="decks2 mixed ordered arrgrid arrbox" data-sec="${esc(G.id)}"${G.s?` aria-label="Section ${esc(G.s.n)}"`:''}>${G.items.map(it=>{if(it.kind==='f'){const ds=load().filter(d=>d.folder===it.f).sort((a,b)=>(b.at||0)-(a.at||0));return folderTile(it.f,ds,false,{k:it.k,n:++n})}
  return deckTile(it.d,!!it.d.pin&&multi,false,{k:it.k,n:++n})}).join('')}</div>`}
function arrHTML(){const G=arrGroups(),secs=G.length>1;
 return `<div class="arrbar" role="status"><span>Drag tiles to put ${LIB.folder?'decks':'decks and folders'} in your own order${secs?' or into another section':''}, or tap a number to send one to a spot. <span class="akeys">Arrow keys work too.</span></span><button class="btn go" type="button" data-adone>Done</button></div>
  <div id="arrList">${G.map(g=>g.s?`<section class="dsec" data-sec="${esc(g.id)}">${secHead(g.s,{d:g.items.filter(x=>x.kind==='d'),f:g.items.filter(x=>x.kind==='f')},true)}${arrBox(g)}</section>`:secs?`<div class="dsmain">${arrBox(g)}</div>`:arrBox(g)).join('')}</div>`}
const aBoxes=()=>[...document.querySelectorAll('#arrList .arrbox')];
const aKids=b=>[...b.children].filter(c=>c.classList.contains('ai')&&!c.classList.contains('lift'));
function arrApply(mk){const G=arrGroups(),gi=new Map();G.forEach(g=>g.items.forEach(x=>gi.set(x.k,{x,g:g.id})));
 const deckOrd={},foldOrd={},deckSec={},foldSec={};let changed=false;
 aBoxes().forEach(b=>{const sid=b.dataset.sec||'',g=G.find(z=>z.id===sid);if(!g)return;
  const keys=aKids(b).map(c=>c.dataset.k).filter(k=>gi.has(k)),seq=keys.map(k=>gi.get(k).x);
  keys.forEach(k=>{const r=gi.get(k);if(r.g!==sid){changed=true;if(r.x.kind==='d')deckSec[r.x.d.id]=sid;else foldSec[r.x.f]=sid}});
  const prev=g.items.filter(x=>keys.includes(x.k)).map(x=>x.k).join('|');if(prev===keys.join('|')&&keys.length===g.items.length)return;
  if(prev===keys.join('|')&&LIB.sort==='custom'&&seq.every(x=>x.o!==null))return;
  const put=(x,o)=>{if(x.kind==='d')deckOrd[x.d.id]=o;else foldOrd[x.f]=o};let done=false;const i=keys.indexOf(mk);
  if(LIB.sort==='custom'&&i>=0&&seq.every((x,n)=>n===i||x.o!==null)&&seq.length>1){const prv=seq[i-1],nxt=seq[i+1];
   const lo=prv?prv.o:nxt.o-2048,hi=nxt?nxt.o:prv.o+2048,mid=(lo+hi)/2;if(hi-lo>1e-6&&mid>lo&&mid<hi){put(seq[i],mid);done=true}}
  if(!done)seq.forEach((x,n)=>{const o=(n+1)*1024;if(x.o!==o)put(x,o)});changed=true});
 if(!changed)return false;
 const all=load(),now=Date.now(),ids=new Set(secList().map(s=>s.id));let ch=false,unpinned=false;
 all.forEach(d=>{let t=false;if(d.id in deckOrd){d.ord=deckOrd[d.id];t=true}
  if(d.id in deckSec){const sid=deckSec[d.id];if(sid)d.sec=sid;else delete d.sec;t=true;
   if(d.pin&&!d.folder&&all.filter(x=>x!==d&&x.pin&&!x.folder&&dSec(x,ids)===sid&&!(x.id in deckSec)).length>=PINMAX){delete d.pin;unpinned=true}}
  if(t){d.lt=now;ch=true}});
 if(ch)store(all);
 const fs=new Set([...Object.keys(foldOrd),...Object.keys(foldSec)]);
 if(fs.size)saveLibPrefs(v=>{v.folders=v.folders||{};fs.forEach(f=>{const o=Object.assign({},v.folders[f]||{});if(f in foldOrd)o.ord=foldOrd[f];if(f in foldSec){if(foldSec[f])o.sec=foldSec[f];else delete o.sec}v.folders[f]=o})});
 if(unpinned)toast('That section already has two pinned decks, so this one is no longer pinned');
 if(LIB.sort!=='custom'){LIB.sort='custom';LIB.dir='asc';saveLib()}
 return true}
function arrRedraw(focusK){library();if(focusK){const el=document.querySelector(`#arrList [data-k="${CSS.escape(focusK)}"]`);if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});if(!RM.matches)el.animate([{boxShadow:'0 0 0 2px #b9a8ff'},{boxShadow:'0 0 0 2px transparent'}],{duration:900})}}}
function arrMoveTo(k,idx){const el=document.querySelector(`#arrList [data-k="${CSS.escape(k)}"]`);if(!el)return;const b=el.parentElement,ks=aKids(b).filter(c=>c!==el);
 const j=Math.max(0,Math.min(ks.length,idx));if(j<ks.length)ks[j].before(el);else if(ks.length)ks[ks.length-1].after(el);
 if(arrApply(k))arrRedraw(k);else arrRedraw(k)}
function arrAskPos(btn){const k=btn.dataset.apos,el=btn.closest('.ai'),rows=aKids(el.parentElement),now=rows.indexOf(el)+1;
 const inp=document.createElement('input');inp.type='number';inp.className='noin';inp.min=1;inp.max=rows.length;inp.value=now;inp.inputMode='numeric';inp.setAttribute('aria-label',`Move to position, 1 to ${rows.length}`);
 btn.replaceWith(inp);inp.focus();inp.select();let done=false;
 const fin=ok=>{if(done)return;done=true;const v=parseInt(inp.value,10);if(!ok||!v||v===now){arrRedraw(k);return}arrMoveTo(k,v-1)};
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fin(true)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fin(false)}});
 inp.addEventListener('blur',()=>fin(true))}
function setArrange(on){LIB.arr=!!on;if(LIB.arr&&LIB.view==='list'){LIB.view='cards';saveLib()}SECED=null;document.body.classList.toggle('arr',LIB.arr);library();if(!on){const b=$('arrBtn');if(b)b.focus()}}
let ADRAG=null,ARAF=0;
function aFlip(fn){const els=aBoxes().flatMap(b=>[...b.children]).filter(el=>el!==ADRAG.tile&&el!==ADRAG.ph),before=new Map(els.map(el=>[el,el.getBoundingClientRect()]));fn();if(RM.matches)return;
 els.forEach(el=>{const a=before.get(el),b=el.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;if(dx||dy)el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'})})}
function aFollow(){if(!ADRAG)return;const b=ADRAG.box.getBoundingClientRect();ADRAG.tile.style.transform=`translate(${ADRAG.x-ADRAG.gx-b.left}px,${ADRAG.y-ADRAG.gy-b.top}px) scale(${ADRAG.sc})`}
function aRenumber(){aBoxes().forEach(b=>{let n=0;[...b.children].forEach(el=>{if(ADRAG&&el===ADRAG.tile)return;if(!(el.classList.contains('ai')||(ADRAG&&el===ADRAG.ph)))return;n++;const no=(ADRAG&&el===ADRAG.ph?ADRAG.tile:el).querySelector('.no');if(no)no.textContent=n})})}
function aPlace(box,target,after){const ph=ADRAG.ph;
 if(target?(after?target.nextElementSibling===ph:target.previousElementSibling===ph):ph.parentElement===box)return;
 aFlip(()=>{if(!target)box.appendChild(ph);else if(after)target.after(ph);else target.before(ph);aRenumber()});ADRAG.at=performance.now();ADRAG.last=target||box;ADRAG.sx=ADRAG.x;ADRAG.sy=ADRAG.y}
function aHover(){const tile=ADRAG.tile,ph=ADRAG.ph,x=ADRAG.x,y=ADRAG.y,el=document.elementFromPoint(x,y),over=el&&el.closest('.arrbox > .ai');
 if(ADRAG.last&&over!==ADRAG.last)ADRAG.last=null;
 if(performance.now()-ADRAG.at<120)return;
 if(ADRAG.sx!=null&&Math.hypot(x-ADRAG.sx,y-ADRAG.sy)<24)return;
 if(over&&over!==tile){if(over===ADRAG.last)return;const r=over.getBoundingClientRect(),ix=Math.min(48,r.width*.22),iy=Math.min(36,r.height*.22);
  if(x<r.left+ix||x>r.right-ix||y<r.top+iy||y>r.bottom-iy)return;const box=over.parentElement;
  if(ph.parentElement===box){const a=[...box.children].filter(c=>c!==tile);aPlace(box,over,a.indexOf(ph)<a.indexOf(over))}else aPlace(box,over,x>r.left+r.width/2);return}
 if(over)return;
 const boxes=aBoxes();let box=el&&el.closest('.arrbox'),head=false;
 if(!box&&el){const sc=el.closest('.dsec');if(sc){box=sc.querySelector('.arrbox');head=!!el.closest('.dsh')}}
 if(!box&&boxes.length){const t0=boxes[0].getBoundingClientRect().top,last=boxes[boxes.length-1];if(y<t0)box=boxes[0],head=true;else if(y>last.getBoundingClientRect().bottom)box=last}
 if(!box)return;const kids=aKids(box);
 if(!kids.length){aPlace(box,null,false);return}
 const f=kids[0].getBoundingClientRect(),l=kids[kids.length-1];
 if(head||y<f.top+8)aPlace(box,kids[0],false);else if(y>l.getBoundingClientRect().bottom||(ph.parentElement!==box&&!(el&&el.closest('.aph'))))aPlace(box,l,true)}
function aTick(){if(!ADRAG)return;const m=90,h=innerHeight;
 if(ADRAG.y<m)scrollBy(0,-Math.ceil((m-ADRAG.y)/6));else if(ADRAG.y>h-m)scrollBy(0,Math.ceil((ADRAG.y-(h-m))/6));
 aHover();aFollow();ARAF=requestAnimationFrame(aTick)}
function aDrop(){if(!ADRAG)return;cancelAnimationFrame(ARAF);const t=ADRAG.tile,ph=ADRAG.ph,box=ADRAG.box,k=t.dataset.k,b0=t.getBoundingClientRect();
 ph.replaceWith(t);t.removeAttribute('style');t.classList.remove('lift');box.style.zIndex='';ADRAG=null;const b1=t.getBoundingClientRect();
 if(!RM.matches&&b1.width){t.classList.add('settle');t.animate([{transformOrigin:'0 0',transform:`translate(${b0.left-b1.left}px,${b0.top-b1.top}px) scale(${b0.width/b1.width},${b0.height/b1.height})`},{transformOrigin:'0 0',transform:'none'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'}).finished.then(()=>t.classList.remove('settle'))}
 if(arrApply(k))setTimeout(()=>{if(!ADRAG)arrRedraw(k)},240)}
document.addEventListener('pointerdown',e=>{if(!LIB.arr||deck||ADRAG||e.button>0||e.target.closest('button,input'))return;
 const t=e.target.closest('.arrbox > .ai');if(!t)return;if(e.pointerType!=='mouse'&&!e.target.closest('.gp'))return;const box=t.parentElement;
 e.preventDefault();box.setPointerCapture(e.pointerId);const r=t.getBoundingClientRect(),cs=getComputedStyle(t),big=t.classList.contains('pin')&&r.width>420;
 const ph=document.createElement('div');ph.className='aph';ph.setAttribute('aria-hidden','true');
 ph.style.gridColumn=`${cs.gridColumnStart} / ${cs.gridColumnEnd}`;ph.style.gridRow=`${cs.gridRowStart} / ${cs.gridRowEnd}`;ph.style.height=r.height+'px';
 const gh=t.cloneNode(true);gh.removeAttribute('tabindex');gh.removeAttribute('data-k');gh.querySelectorAll('[id],[tabindex]').forEach(n=>{n.removeAttribute('id');n.removeAttribute('tabindex')});gh.classList.remove('ai','lift');gh.classList.add('aghost');ph.appendChild(gh);
 t.before(ph);const sc=big?Math.max(.42,330/r.width):1.03,gx=e.clientX-r.left,gy=e.clientY-r.top;
 Object.assign(t.style,{position:'absolute',left:'0',top:'0',width:r.width+'px',height:r.height+'px',margin:'0',transition:'none',transformOrigin:`${gx}px ${gy}px`});
 box.style.zIndex='60';box.appendChild(t);ADRAG={box,tile:t,ph,gx,gy,sc,x:e.clientX,y:e.clientY,at:0};t.classList.add('lift');aFollow();ARAF=requestAnimationFrame(aTick)});
document.addEventListener('pointermove',e=>{if(!ADRAG)return;ADRAG.x=e.clientX;ADRAG.y=e.clientY},{passive:true});
document.addEventListener('pointerup',aDrop);document.addEventListener('pointercancel',aDrop);
document.addEventListener('click',e=>{if(!LIB.arr||deck)return;const t=e.target;if(!t.closest('#arrList')||t.closest('[data-apos],input'))return;if(t.closest('a,[data-lfolder],[data-lfav],[data-lmenu],[data-lfmenu]')){e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('click',e=>{if(deck)return;const t=e.target;
 if(t.closest('#arrBtn')){setArrange(!LIB.arr);return}
 if(t.closest('[data-adone]')){setArrange(false);return}
 const pb=t.closest('[data-apos]');if(pb){arrAskPos(pb);return}});
document.addEventListener('keydown',e=>{if(deck||!LIB.arr)return;
 if(e.key==='Escape'&&!$('cust')?.classList.contains('on')){setArrange(false);return}
 if(!/^Arrow/.test(e.key))return;const t=e.target.closest&&e.target.closest('.arrbox > .ai');if(!t||e.target!==t)return;
 e.preventDefault();const rows=aKids(t.parentElement),i=rows.indexOf(t),j=i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1);
 if(j<0||j>=rows.length)return;arrMoveTo(t.dataset.k,j)});
