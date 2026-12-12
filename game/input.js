'use strict';
let QHELD=false,lastQ=0;
async function tapLands(names){if(!isMine()||BUSY)return;const wt=G.waiting_for.type;BUSY++;let m;try{m=await eng('tapAll',{names})}finally{BUSY--}
 if(m.error)return toast(m.error);
 const st=m.tapped&&wt==='Priority'&&!LOOP?{t:wt,k:'tapAll',s:[],r:[],v:names,d:G.stack.length,tn:G.turn_number,ph:G.phase,b:boardSig(),act:1}:null;takeView(m);if(st)pushStep(st);
 if(m.tapped)sfx('tap');refresh()}
const tapAllNamed=name=>tapLands([name]);

let lp=null,lpFired=false,drag=null,dragFired=false;
const byEl=e=>S.cards.find(c=>c.id===e.dataset.id);
const canDrag=c=>c&&c.owner==='me'&&c.zone==='hand'&&isMine()&&byRef[c.oid]&&primaryOf(byRef[c.oid]);
document.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('pointerdown',e=>{const ce=e.target.closest('#hand .card');if(!ce||e.button>0||!ce.dataset.id)return;drag={ce,c:byEl(ce),x0:e.clientX,y0:e.clientY,on:false,vx:0,lx:e.clientX}});
document.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
 if(!drag.on){if(Math.hypot(dx,dy)<9)return;if(!drag.c||drag.c.owner!=='me'){drag=null;return}drag.play=!!canDrag(drag.c);drag.on=true;clearTimeout(lp);
  const W=px('--hw')*1.05,f=document.createElement('div');f.className='fly drag';f.style.cssText=`width:${W}px;height:${W*1.4}px;--w:${W}px`;f.innerHTML=`<div class="in"><div>${faceHTML(drag.c.name)}</div></div>`;document.body.append(f);drag.f=f;drag.W=W;drag.ce.style.visibility='hidden';document.body.classList.add('dragging');sfx('draw')}
 drag.tx=e.clientX;drag.ty=e.clientY;if(drag.px==null){drag.px=drag.tx;drag.py=drag.ty;drag.rz=0;drag.rx=0;const d=drag,step=()=>{if(drag!==d||!d.f.isConnected)return;const ex=d.tx-d.px,ey=d.ty-d.py;d.px+=ex*.34;d.py+=ey*.34;d.rz+=(Math.max(-16,Math.min(16,ex*.22))-d.rz)*.22;d.rx+=(Math.max(-14,Math.min(14,-ey*.2))-d.rx)*.22;d.f.style.transform=`translate(${d.px-d.W/2}px,${d.py-d.W*.7}px) perspective(700px) rotateX(${d.rx}deg) rotate(${d.rz}deg)`;requestAnimationFrame(step)};requestAnimationFrame(step)}
 document.body.classList.toggle('drop-ok',!!drag.play&&e.clientY<innerHeight-px('--hw')*.85)});
const endDrag=e=>{if(!drag)return;const d=drag;drag=null;if(!d.on)return;dragFired=true;setTimeout(()=>dragFired=false,60);document.body.classList.remove('dragging','drop-ok');
 const line=innerHeight-px('--hw')*.85,ok=e.type==='pointerup'&&d.play&&e.clientY<line;
 if(e.type==='pointerup'&&e.clientY>=line&&Math.abs(e.clientX-d.x0)>px('--hw')*.3){
  const rx=e.clientX-innerWidth/2,all=handOrder(inZ('me','hand')).map(c=>c.oid),shown=[...$('hand').children].filter(n=>n.classList.contains('card')&&n.dataset.id&&n!==d.ce);
  const at=shown.filter(n=>parseFloat(n.style.getPropertyValue('--x'))<rx).length,rest=all.filter(id=>id!==d.c.oid);rest.splice(at,0,d.c.oid);HS.custom=rest;
  d.f.remove();d.ce.style.visibility='';sfx('draw');render();return}
 if(ok){const pr=primaryOf(byRef[d.c.oid]||[]);d.f.remove();d.ce.style.visibility='';if(pr)choose(pr)}
 else{const tr=rect(d.ce.querySelector('.face'));d.f.animate([{transform:d.f.style.transform},{transform:`translate(${tr.left+tr.width/2-d.W/2}px,${tr.top+tr.height/2-d.W*.7}px) scale(${tr.width/d.W})`}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'}).finished.then(()=>{d.f.remove();d.ce.style.visibility=''})}};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
let bd=null;
document.addEventListener('pointerdown',e=>{if(e.button>0)return;const ce=e.target.closest('#mFront .card,#mBack .card');if(!ce)return;const row=ce.closest('#mFront,#mBack');let node=ce;while(node.parentElement!==row)node=node.parentElement;bd={node,row,x0:e.clientX,y0:e.clientY,on:false}});
document.addEventListener('pointermove',e=>{if(!bd)return;const dx=e.clientX-bd.x0,dy=e.clientY-bd.y0;
 if(!bd.on){if(Math.hypot(dx,dy)<10)return;if(Math.abs(dy)>Math.abs(dx)){bd=null;return}bd.on=true;clearTimeout(lp);const rr=bd.row.getBoundingClientRect(),nr=bd.node.getBoundingClientRect();bd.lo=rr.left-nr.left+4;bd.hi=rr.right-nr.right-4;bd.node.classList.add('bdrag');document.body.classList.add('bdragging')}
 bd.node.style.transform=`translateX(${Math.max(bd.lo,Math.min(bd.hi,dx))}px)`});
const endBd=e=>{if(!bd)return;const b=bd;bd=null;if(!b.on)return;dragFired=true;setTimeout(()=>dragFired=false,60);b.node.classList.remove('bdrag');document.body.classList.remove('bdragging');b.node.style.transform='';
 if(e.type!=='pointerup')return;const sib=[...b.row.children].filter(n=>n!==b.node),x=e.clientX,at=sib.filter(n=>{const r=n.getBoundingClientRect();return r.left+r.width/2<x}).length;
 const keys=sib.map(bordKey);keys.splice(at,0,bordKey(b.node));if(keys.join('|')===[...b.row.children].map(bordKey).join('|'))return;BORD[b.row.id]=keys;sfx('tap');render()};
document.addEventListener('pointerup',endBd);document.addEventListener('pointercancel',endBd);
document.addEventListener('pointerdown',e=>{const c=e.target.closest('.card');if(!c||!c.dataset.id)return;lpFired=false;clearTimeout(lp);lp=setTimeout(()=>{lpFired=true;inspect(byEl(c))},520)});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,()=>clearTimeout(lp)));
function inspectX(x){$('inspCard').innerHTML=faceHTML(x.dataset.name);const A=$('inspActs');A.innerHTML='';const p=document.createElement('p');p.className='sm';p.textContent=x.dataset.tip||x.dataset.name;A.append(p,btn('Close',()=>$('insp').classList.remove('show')));$('insp').classList.add('show')}
document.addEventListener('click',e=>{const x=e.target.closest('.cxi[data-name]');if(x)inspectX(x)});
function inspectStk(sk){const id=Object.keys(SKE).find(k=>SKE[k]===sk),it=S.stack.find(i=>String(i.id)===String(id));if(!it||it.hid||!it.name)return false;inspectX({dataset:{name:it.name,tip:it.kind==='ab'&&it.text?it.text:it.name}});return true}
document.addEventListener('pointerdown',e=>{const sk=e.target.closest('#stk .sk');if(!sk)return;lpFired=false;clearTimeout(lp);lp=setTimeout(()=>{if(inspectStk(sk))lpFired=true},520)});
document.addEventListener('contextmenu',e=>{const x=e.target.closest('.cxi[data-name]');if(x){e.preventDefault();return inspectX(x)}const sk=e.target.closest('#stk .sk');if(sk){e.preventDefault();clearTimeout(lp);inspectStk(sk);return}const c=e.target.closest('.card');if(c&&c.dataset.id){e.preventDefault();clearTimeout(lp);inspect(byEl(c))}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu'))$('menu').style.display='none';if(!e.target.closest('#mn,#mnb,#nbtn'))toggleSettings(false)},true);
document.addEventListener('click',e=>{if(lpFired){lpFired=false;return}if(dragFired){dragFired=false;return}if(!G)return;
 if(e.target.closest('#handMore'))return viewHand();
 if(e.target.closest('[data-stk]')){const sk=e.target.closest('.sk');if(sk&&isMine()&&byRef[sk.dataset.oid]&&G.waiting_for.type!=='Priority')return onCardClick({oid:+sk.dataset.oid,zone:'stack'},e);return openStack()}
 const pile=e.target.closest('.pile');if(pile){const o=pile.closest('.zs').dataset.o;return openZone(o,pile.dataset.z,e)}
 const ring=e.target.closest('.ring,[data-seat]');if(ring&&isMine()&&G.waiting_for.type!=='Priority'){const who=ring.closest('#mMed')?ME:OP;const op=opps()[0];const list=op?.response.data.candidates||op?.response.data.choices||[];const c=list.find(c=>surf(c,'player')[0]?.seat===who);if(c){if(op.response.type==='exactChoices')return choose(c);if(RL)return;return togglePick(c.id)}}
 const ce=e.target.closest('.card');if(!ce||!ce.dataset.id||S.over)return;const c=byEl(ce);if(!c)return;onCardClick(c,e)});
function inspect(c){if(!c||(c.zone==='hand'&&c.owner!=='me')||!c.name)return;$('inspCard').innerHTML=faceHTML(c.name);const A=$('inspActs');A.innerHTML='';
 const cs=isMine()?(byRef[c.oid]||[]):[],man=x=>surf(x,'value').some(v=>v.role==='paymentMode'&&v.value==='manual'),bare=l=>l.replace(' (pay by hand)',''),go=x=>()=>{$('insp').classList.remove('show');choose(x)},base=cs.filter(x=>!man(x)),seen=new Set();
 (base.length?base:cs).forEach(x=>{const l=bare(choiceLabel(x));if(seen.has(l))return;seen.add(l);const tw=cs.find(y=>man(y)&&bare(choiceLabel(y))===l&&y!==x);const b=btn(l,go(x),'go');if(tw&&(FC||PAYMODE==='hand')){const r=document.createElement('div');r.className='irow';const h=btn('Pay by hand',go(tw),'xs');r.append(b,h);A.append(r)}else A.append(b)});
 const o=c.o,info=[];if(c.cp)info.push(c.cp+' · currently a copy of '+c.name);if(o)for(const a of o.chosen_attributes||[]){const v=typeof a.value==='string'?a.value:a.value?.type||a.value?.name;if(v)info.push('Chosen '+human(a.type||'').toLowerCase()+': '+v)}if(c.zone==='bf'&&o){if(o.damage_marked)info.push(`${o.damage_marked} damage`);Object.entries(o.counters||{}).forEach(([k,v])=>v&&info.push(`${cntLab(k)} counter${v>1?'s ×'+v:''}`))}
 if(o&&c.zone==='bf'&&!cs.length){const why=a=>JSON.stringify(a.cost||'').includes('"Tap"')&&o.summoning_sick?'Summoning sick':JSON.stringify(a.cost||'').includes('"Tap"')&&o.tapped?'Tapped':c.owner==='me'?'Not available right now':'';(o.abilities||[]).filter(a=>a.kind==='Activated'&&a.description).slice(0,6).forEach(a=>{const b=btn(a.description,()=>{},'');b.disabled=true;const w=why(a);if(w){const i=document.createElement('i');i.className='why';i.textContent=w;b.append(i)}A.append(b)})}
 if(info.length){const p=document.createElement('p');p.className='sm';p.textContent=info.join(' · ');A.append(p)}
 A.append(btn('Close',()=>$('insp').classList.remove('show')));$('insp').classList.add('show')}
$('insp').addEventListener('click',e=>{if(e.target.id==='insp')$('insp').classList.remove('show')});
let VFT=0;const vfClear=()=>$('viewRow').querySelectorAll('.vc.focus').forEach(e=>e.classList.remove('focus'));
$('viewRow').addEventListener('scroll',()=>{$('viewSl').value=$('viewRow').scrollLeft;if($('viewRow').matches(':hover')&&!$('viewRow').dataset.sl)return;focusView();clearTimeout(VFT);VFT=setTimeout(vfClear,700)},{passive:true});
$('viewRow').addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('.vc')){clearTimeout(VFT);vfClear()}});
$('viewSl').addEventListener('input',e=>{const R=$('viewRow');R.dataset.sl='1';clearTimeout(R._sl);R._sl=setTimeout(()=>delete R.dataset.sl,300);R.scrollLeft=+e.target.value});
$('viewRow').addEventListener('wheel',e=>{e.preventDefault();$('viewRow').scrollLeft+=e.deltaY+e.deltaX},{passive:false});
$('vhb').onclick=viewHand;
$('stkT').onclick=()=>{STKAWAY=!STKAWAY;stackUI()};
let pt=null;
document.addEventListener('mouseover',e=>{const c=e.target.closest('.card,.sk,.vc');clearTimeout(pt);if(!c||c.closest('#hand')||c.classList.contains('vc')||(c.classList.contains('sk')&&typeof oldMid==='function'&&!oldMid())){$('peek').classList.remove('show');return}
 let name=null;if(c.classList.contains('sk')){const it=S.stack.find(i=>i.oid===+c.dataset.oid);name=it&&!it.hid?it.name:null}else{const k=byEl(c);name=k&&k.name;if(k&&k.zone==='hand'&&k.owner!=='me')return}
 if(!name)return;pt=setTimeout(()=>peekShow(name),300)});
document.addEventListener('mouseout',e=>{if(e.target.closest('.card,.sk')){clearTimeout(pt);$('peek').classList.remove('show')}});
const keyName=e=>e.key===' '?'space':String(e.key||'').toLowerCase();
function fcNote(){let n=$('fcn');if(!n){n=document.createElement('div');n.id='fcn';document.body.append(n)}n.className=FC?'on':'';n.innerHTML=`<b>Full control ${FC?'on':'off'}</b><small>${FC?'The game stops every time you get priority, and asks before each spell':'Smart skip is back in charge'}</small>`;n.classList.add('show');clearTimeout(fcNote.t);fcNote.t=setTimeout(()=>n.classList.remove('show'),1900)}
function toggleSettings(force){const m=$('mn'),on=force!=null?force:m.style.display!=='flex';m.style.display=on?'flex':'none';if(on)drawMenu();else REBIND=null}
let FCARM=false;
document.addEventListener('keydown',e=>{const k=keyName(e);
 if(k!==KEYS.fc)FCARM=false;
 if(REBIND){e.preventDefault();e.stopPropagation();if(k!=='escape'){for(const a in KEYS)if(KEYS[a]===k&&a!==REBIND)KEYS[a]='';KEYS[REBIND]=k;save()}REBIND=null;drawMenu();return}
 if(e.target.closest&&e.target.closest('input,select,textarea'))return;
 if(k===KEYS.fc){if(!e.repeat)FCARM=true;return}
 if(k==='escape'){if(document.documentElement.classList.contains('vpeek'))return viewPeek(false);if(typeof RL!=='undefined'&&RL&&RL.bsel){RL.bsel=null;RL.grp=null;RL.sync();return}if($('mn').style.display==='flex')return toggleSettings(false);if(G&&isMine()&&(G.pending_cast||['TargetSelection','ChooseXValue','ManaPayment'].includes(G.waiting_for.type)))cancelCast();$('insp').classList.remove('show');if(VIEWMODE==='hand'||VIEWMODE==='zone')closeView();return}
 if(k===KEYS.menu){toggleSettings();return}
 if(!G||S.over)return;
 if(k===KEYS.pass){e.preventDefault();const p=passChoice();if(isMine()&&p&&G.waiting_for.type==='Priority')choose(p);return}
 if(k===KEYS.end){e.preventDefault();endTurn(e.shiftKey);return}
 if(k===KEYS.lands&&!e.repeat){const now=Date.now();if(now-lastQ<380){tapLands(null);lastQ=0}else lastQ=now;QHELD=true;return}
 if(k===KEYS.undo&&!e.repeat&&!e.ctrlKey&&!e.metaKey){e.preventDefault();undoLast();return}});
document.addEventListener('keyup',e=>{const k=keyName(e);if(k===KEYS.lands)QHELD=false;if(k===KEYS.fc&&FCARM){FCARM=false;if(!REBIND&&!(e.target.closest&&e.target.closest('input,select,textarea'))){FC=!FC;fcbSync();fcNote()}}});
window.addEventListener('blur',()=>{FCARM=false});
document.addEventListener('pointerdown',()=>{FCARM=false},true);document.addEventListener('wheel',()=>{FCARM=false},{passive:true,capture:true});
addEventListener('blur',()=>{fcHold=false;QHELD=false});
function fcbSync(){const b=$('fcb');b.textContent=FC?'Full control on':'Full control off';b.classList.toggle('on',FC);b.setAttribute('aria-pressed',FC);if(G)refresh()}
$('fcb').onclick=()=>{FC=!FC;fcbSync()};
{const nb=document.createElement('button');nb.id='nbtn';nb.type='button';nb.title='Settings';nb.setAttribute('aria-label','Settings');nb.innerHTML='<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="10.5" fill="none" stroke="#9b82ff" stroke-width="1.8"/><path d="M8 9a7 7 0 0 0 9 9" fill="none" stroke="#ebe6f7" stroke-width="1.8" stroke-linecap="round"/></svg>';nb.onclick=()=>toggleSettings();document.body.append(nb)}
$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'Sound off':'Sound on'};
$('apb').onclick=()=>{autoPass=!autoPass;save();apbSync();if(G)refresh()};
function apbSync(){const b=$('apb');b.classList.toggle('on',autoPass);b.textContent=autoPass?'Smart skip on':'Smart skip off';b.title=autoPass?'On: the game only stops when you have something to do. Tap a phase to add your own stop.':'Off: the game stops every time you get priority'}
$('phases').addEventListener('click',e=>{if(!G)return;const pop=$('phpop');
 if(e.target.closest('[data-who]')){const act=S.active==='me'?'me':'op';BARV=(BARV||act)==='me'?'op':'me';if(BARV===act)BARV=null;if(pop)pop.classList.remove('show');$('phases').dataset.k='';phaseBar();return}
 if(e.target.closest('[data-end]')){if(pop)pop.classList.remove('show');endTurn();return}
 const b=e.target.closest('[data-ph]');if(b){e.stopPropagation();phasePop(b,+b.dataset.ph)}});
document.addEventListener('pointerdown',e=>{const pop=$('phpop');if(pop&&pop.classList.contains('show')&&!e.target.closest('#phpop,#phases [data-ph]'))pop.classList.remove('show')});
$('mnb').onclick=()=>{const m=$('mn'),on=m.style.display!=='flex';m.style.display=on?'flex':'none';if(on)drawMenu()};
{const lock=()=>{try{const o=screen.orientation;if(o&&o.lock)o.lock('landscape').catch(()=>{})}catch{}};lock();document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement)lock()});document.addEventListener('pointerup',lock,{passive:true});
 const r=document.createElement('div');r.id='rot';r.innerHTML='<div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M3 9a9 9 0 0 1 3-5M21 15a9 9 0 0 1-3 5"/></svg><b>Turn your phone sideways</b><small>The table plays in landscape</small></div>';document.body.append(r)}
{let dip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e});
 const standalone=()=>matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone,mobile=()=>matchMedia('(hover:none) and (pointer:coarse)').matches;
 const goFull=async()=>{try{await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch{}try{await screen.orientation.lock('landscape')}catch{}};
 const install=async box=>{const p=box.querySelector('p');if(!dip){p.textContent='Open the browser menu (the three dots) and choose "Install app" or "Add to Home screen".';return false}
  dip.prompt();const r=await dip.userChoice.catch(()=>null);dip=null;if(r&&r.outcome==='accepted'){p.textContent='Installed. Next time, open Noctem Tabletop from your home screen. For now you can carry on here in full screen.';return true}return false};
 const rot=$('rot');if(rot){const b=document.createElement('button');b.type='button';b.textContent='Go full screen';b.onclick=goFull;rot.firstChild.append(b)}
 const ask=()=>{if(!mobile()||standalone()||document.fullscreenElement)return;try{if(localStorage.getItem('tt.appask'))return;localStorage.setItem('tt.appask','1')}catch{}
  const d=document.createElement('div');d.id='appask';d.innerHTML='<div><b>Play full screen</b><p>The table is built for a sideways, full screen. Install Noctem Tabletop to get that every time, or go full screen just for this game.</p><button type="button" data-a="install" class="go">Install the app</button><button type="button" data-a="full">Full screen this time</button><button type="button" data-a="no" class="q">Not now</button></div>';
  document.body.append(d);d.addEventListener('click',async e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;if(a==='install'){const ok=await install(d);const ib=d.querySelector('[data-a="install"]');if(ib)ib.remove();if(!ok)return;return}if(a==='full')await goFull();d.remove()})};
 const iv=setInterval(()=>{if(typeof G!=='undefined'&&G&&!$('intro').classList.contains('show')&&G.waiting_for&&G.waiting_for.type==='Priority'&&!$('view').classList.contains('show')){clearInterval(iv);setTimeout(ask,1200)}},800)}

['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
let UNDO=[],UNDOING=0,UNDOT=null;
const UNDO_SAFE=new Set(['PermanentTapped','PermanentUntapped','AbilityActivated','ManaAdded','ManaAbilityProduced','TappedForMana','ManaSpent','ManaRemoved','ManaPoolChanged']);
function midCast(){return!!G&&(!!G.pending_cast||['TargetSelection','ChooseXValue','ManaPayment','ManaSourceSelection','ChooseManaColor'].includes(G.waiting_for.type))}
function myTappedIds(){return(G.battlefield||[]).filter(id=>{const o=G.objects[id];return o&&o.controller===ME&&o.tapped})}
const isLandId=id=>((G.objects[id]?.card_types?.core_types)||[]).includes('Land');
function subObj(x){const id=x?.response?.data?.choiceId;if(id==null)return null;const op=opps()[0];const l=op?(op.response.type==='exactChoices'?op.response.data.choices:op.response.data.candidates)||[]:[];const c=l.find(c=>c.id===id);const r=c&&objRef(c);return r?+r.reference:null}
function untapChoice(id){return(byRef[id]||[]).find(c=>surf(c,'action')[0]?.code==='untapLandForMana')}
function anyUntap(){for(const id in byRef)if(untapChoice(+id))return+id;return null}
function undoWrap(fn){return async function(actor,x){
 if(actor!==ME||LOOP||UNDOING||!G||window.MP_ROOM)return fn(actor,x);
 const pre=new Set(myTappedIds());let ck=false,json=null;BUSY++;
 try{try{ck=!!(await eng('ckSave')).saved}catch(e){}
  const so=subObj(x);if(so!=null&&G.objects[so]&&!isLandId(so)&&G.objects[so].controller===ME&&!window.MP_SOLO&&ME===0){try{const j=await eng('save');if(j&&j.json)json=j.json}catch(e){}}}finally{BUSY--}
 const r=await fn(actor,x);
 if(r&&r.status&&r.status!=='applied')return r;
 const ev=(r?.result?.events||[]).map(e=>e.type),newly=myTappedIds().filter(id=>!pre.has(id));
 if((ev.length&&ev.every(t=>UNDO_SAFE.has(t)))||midCast()||(ck&&G.waiting_for.type==='PayCost'&&isMine())){UNDO.forEach(e=>e.ck=false);UNDO.push({ck,json:newly.some(id=>!isLandId(id))?json:null,lands:newly.filter(isLandId)})}else UNDO=[];
 undoSync();return r}}
doA=undoWrap(doA);doI=undoWrap(doI);
function canUndo(){if(!G||S.over||!isMine()||LOOP)return false;const e=UNDO.at(-1);return!!(e&&(e.ck||e.json||e.lands.some(id=>untapChoice(id))))||midCast()||anyUntap()!=null}
async function undoLast(){if(BUSY||!canUndo())return;
 const e=UNDO.at(-1);
 if(e&&e.ck&&!window.MP_ROOM){UNDOING++;let m=null;try{m=await eng('rollback')}catch(x){}finally{UNDOING--}
  if(m&&m.rolledBack){takeView(m);UNDO.pop();closeUI();refresh();sfx('tap');return}}
 if(e&&e.json&&!window.MP_ROOM){UNDOING++;let m=null;try{m=await eng('load',{json:e.json})}catch(x){}finally{UNDOING--}
  if(m&&!m.error){takeView(m);UNDO.pop();closeUI();refresh();sfx('tap');return}}
 if(e)for(const id of[...e.lands].reverse()){const u=untapChoice(id);if(u){UNDOING++;try{await choose(u,true,true)}finally{UNDOING--}e.lands=e.lands.filter(x=>x!==id);if(!e.lands.length&&!e.ck)UNDO.pop();return}}
 if(e&&!e.lands.length)UNDO.pop();
 if(midCast())return cancelCast();
 const id=anyUntap();if(id!=null){UNDOING++;try{await choose(untapChoice(id),true,true)}finally{UNDOING--}}}
function undoSync(){let b=$('ub');if(!b){const box=document.querySelector('.bar .btns');if(!box)return;b=document.createElement('button');b.id='ub';b.className='btn ub';b.type='button';b.title='Undo your last action';b.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><span>Undo</span>';b.onclick=e=>{e.stopPropagation();undoLast()};box.prepend(b)}
 if(G&&(!isMine()||S.over)&&!midCast())UNDO=[];
 if(G&&UNDOT!==G.turn_number+'|'+G.phase){UNDOT=G.turn_number+'|'+G.phase;if(!midCast())UNDO=UNDO.filter(()=>false)}
 b.style.display=canUndo()?'':'none'}
{const h1=hud;hud=function(){h1.apply(this,arguments);try{undoSync()}catch(e){}}}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!(e.target.closest&&e.target.closest('input,textarea,select'))){e.preventDefault();undoLast()}});
{const mk=marks;marks=function(){const r=mk.apply(this,arguments);try{undoSync()}catch(e){}return r}}

window.HCOST=window.HCOST||{};
const SHARDC={White:'w',Blue:'u',Black:'b',Red:'r',Green:'g',Colorless:'c',Snow:'s',X:'x'};
function costKey(c){if(!c)return null;if(c.type==='NoCost')return '0|';if(c.type!=='Cost')return null;return (c.generic||0)+'|'+[...(c.shards||[])].map(String).sort().join(',')}
function costTotal(c){return c&&c.type==='Cost'?(c.generic||0)+(c.shards||[]).filter(s=>s!=='X').length:0}
function shardCls(s){s=String(s);if(SHARDC[s])return SHARDC[s];const m=s.match(/^(Phyrexian)?(White|Blue|Black|Red|Green|Colorless|Two)(White|Blue|Black|Red|Green)?(Phyrexian)?$/);if(!m)return null;return (m[2]==='Two'?'2':SHARDC[m[2]])+(m[3]?SHARDC[m[3]]:'')+(m[1]||m[4]?'p':'')}
function costPips(c){if(c.type!=='Cost')return '<i class="ms ms-cost ms-0"></i>';const sh=c.shards||[];let h='';if((c.generic||0)>0||!sh.length)h+=`<i class="ms ms-cost ms-${Math.min(20,c.generic||0)}"></i>`;for(const s of sh){const k=shardCls(s);h+=k?`<i class="ms ms-cost ms-${k}"></i>`:''}return h}
function costMarks(){if(typeof S==='undefined'||!S||!S.cards)return;const seen=new Set();
 for(const c of S.cards){if(c.owner!=='me'||(c.zone!=='hand'&&c.zone!=='cmd'))continue;const e=EL[c.id];if(!e||!e.isConnected)continue;const now=window.HCOST[c.oid],was=c.o&&c.o.mana_cost,kn=costKey(now),kw=costKey(was);
  let b=e.querySelector('.dcost');if(kn==null||kw==null||kn===kw){if(b)b.remove();continue}
  const host=e.querySelector('.face')||e;if(!b||b.parentElement!==host){if(b)b.remove();b=document.createElement('span');b.className='dcost';host.append(b)}
  b.classList.toggle('cz',c.zone==='cmd');if(b.dataset.k!==kn){b.dataset.k=kn;b.innerHTML=costPips(now);b.classList.toggle('up',costTotal(now)>costTotal(was));b.setAttribute('aria-label','Costs '+(costTotal(now))+' now')}seen.add(b)}
 document.querySelectorAll('.dcost').forEach(b=>{if(!seen.has(b)&&!b.closest('#viewRow'))b.remove()})}
function viewCostMarks(){document.querySelectorAll('#viewRow .vc[data-oid]').forEach(e=>{const id=+e.dataset.oid,now=window.HCOST[id],was=G.objects&&G.objects[id]&&G.objects[id].mana_cost,kn=costKey(now),kw=costKey(was);let b=e.querySelector('.dcost');
  if(kn==null||kw==null||kn===kw||costAlt(id,now,was)){if(b)b.remove();return}const host=e.querySelector('.face')||e;if(!b){b=document.createElement('span');b.className='dcost';host.append(b)}b.innerHTML=costPips(now);b.classList.toggle('up',costTotal(now)>costTotal(costBase(id,now,was)))})}
const ALTKW={Graveyard:['Flashback','Escape','Disturb','Harmonize','JumpStart','Retrace'],Exile:['Foretell','Warp','Plot']};
function altMana(v){if(!v||typeof v!=='object')return null;if(v.type==='Cost')return v;if(v.type==='Mana')return v.data||v.cost||null;if(v.type==='NonMana'){const d=v.data||{},m=d.type==='Composite'?(d.costs||[]).find(x=>x.type==='Mana'):null;return m?(m.cost||m.data):{type:'Cost',generic:0,shards:[]}}return null}
function costBase(id,now,was){const o=G.objects&&G.objects[id],ks=o&&ALTKW[o.zone];if(!ks)return was;let best=was;
 for(const k of o.keywords||[]){if(!k||typeof k!=='object')continue;for(const n of ks){if(!(n in k))continue;const m=altMana(k[n]);if(!m)continue;if(costKey(m)===costKey(now))return null;best=m}}
 return best}
function costAlt(id,now,was){return costBase(id,now,was)===null}
function inspectCost(c){const A=$('inspActs'),host=$('inspCard').querySelector('.face');if(!c||c.oid==null||!host||c.owner!=='me')return;const now=window.HCOST[c.oid],o=G.objects&&G.objects[c.oid],was=o&&o.mana_cost,kn=costKey(now),kw=costKey(was);
 if(kn==null||kw==null||kn===kw||costAlt(c.oid,now,was))return;const base=costBase(c.oid,now,was),up=costTotal(now)>costTotal(base),d=Math.abs(costTotal(now)-costTotal(base));
 const b=document.createElement('span');b.className='dcost'+(up?' up':'');b.innerHTML=costPips(now);host.append(b);
 const p=document.createElement('p');p.className='sm costnow'+(up?' up':'');p.innerHTML='Costs <span class="cp">'+costPips(now)+'</span> right now'+(d?' · '+d+(up?' more':' less')+(up&&c.zone==='cmd'?' from commander tax':''):'');A.prepend(p)}
async function zoneCosts(){try{const m=await eng('costs',{wide:true});if(m&&m.costs){Object.assign(window.HCOST,m.costs);viewCostMarks()}}catch(e){}}
{const mk2=marks;marks=function(){const r=mk2.apply(this,arguments);try{costMarks()}catch(e){}return r}}

const WARN_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 22 20.4H2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.6v5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.15" fill="currentColor"/></svg>';
function warnOff(){try{return localStorage.getItem('tt.warn')==='0'}catch(e){return false}}
function warnClose(){const w=$('warn');if(w)w.classList.remove('show')}
function warnShow(list,goLabel,onGo,onBack){let w=$('warn');if(!w){w=document.createElement('div');w.id='warn';w.innerHTML='<div class="wbox" role="alertdialog" aria-labelledby="warnT"><div class="wic">'+WARN_ICON+'</div><h3 id="warnT"></h3><div class="wls"></div><div class="wbt"></div></div>';document.body.append(w)}
 w.querySelector('h3').textContent=list.length>1?'Check this first':list[0].t;
 w.querySelector('.wls').innerHTML=list.map(x=>'<p>'+(list.length>1?'<b>'+esc(x.t)+'.</b> ':'')+esc(x.s)+'</p>').join('');
 const bt=w.querySelector('.wbt');bt.innerHTML='';
 bt.append(btn('Go back',()=>{warnClose();try{onBack&&onBack()}catch(e){}},'go'),btn(goLabel,()=>{warnClose();onGo()},'dec'));
 w.classList.add('show');try{sfx('tap')}catch(e){}}
function wTrigs(o){return(o.trigger_definitions||[]).map(t=>t.definition||t)}
function wCounters(o){const c=o.counters;if(!c)return 0;if(Array.isArray(c))return c.reduce((n,x)=>n+(Array.isArray(x)?+x[1]||0:+x.count||0),0);return Object.values(c).reduce((n,x)=>n+(+x||0),0)}
function wShards(mc){return mc&&mc.type==='Cost'?(mc.shards||[]).map(x=>typeof x==='string'?x:JSON.stringify(x)):[]}
function wMV(mc){return mc&&mc.type==='Cost'?(mc.generic||0)+wShards(mc).filter(x=>x!=='X').length:0}
function wScope(def,src,caster){const c=def.valid_target&&def.valid_target.controller;if(c==='Opponent')return src.controller!==caster;if(c==='You')return src.controller===caster;return true}
function castWarnings(oid){const o=obj(oid),out=[];if(!o)return out;
 const eff=(window.HCOST&&window.HCOST[oid])||o.mana_cost,sh=wShards(eff),gen=eff&&eff.type==='Cost'?eff.generic||0:0;
 const hard=gen+sh.filter(x=>x!=='X'&&!/Phyrexian/.test(x)).length,phy=sh.some(x=>/Phyrexian/.test(x)),hasX=sh.includes('X');
 for(const id of G.battlefield||[]){const b=obj(id);if(!b)continue;
  for(const d of wTrigs(b)){const ef=d.execute&&d.execute.effect;if(d.mode!=='SpellCast'||!ef||ef.type!=='Counter'||(ef.target&&ef.target.type)!=='TriggeringSource'||!wScope(d,b,ME))continue;
   const whose=b.controller===ME?'Your ':"Opponent's ";
   if(d.condition&&d.condition.type==='ManaSpentCondition'&&/no mana/i.test(d.condition.text||'')&&!d.valid_card){
    if(hard>0)continue;
    out.push({t:b.name+' will counter this',s:whose+b.name+' counters any spell cast without spending mana. '+o.name+(hasX?' is safe only if you pay mana for X.':phy?' is safe only if you pay mana instead of life.':' costs no mana right now.')})}
   else if(!d.condition&&d.valid_card&&Array.isArray(d.valid_card.properties)&&d.valid_card.properties.length===1&&d.valid_card.properties[0].type==='Cmc'&&d.valid_card.properties[0].comparator==='EQ'&&/CountersOn/.test(JSON.stringify(d.valid_card.properties[0].value))&&(d.valid_card.type_filters||[]).every(f=>f==='Card')){
    const n=wCounters(b),mv=wMV(o.base_mana_cost||o.mana_cost);if(hasX||mv!==n)continue;
    out.push({t:b.name+' will counter this',s:whose+b.name+' has '+n+' counter'+(n===1?'':'s')+' and counters every spell with mana value '+n+'. '+o.name+' has mana value '+mv+'.'})}}}
 try{autoTargetWarnings(o,out)}catch(e){}
 return out}
function wardText(k){const w=k.Ward||{};if(w.type==='Mana')return'pay {'+(costStr(w.data)||'0').split('').join('}{')+'}';if(w.type==='PayLife')return'pay '+w.data+' life';return'pay its ward cost'}
function wCounterer(src){return!!src&&(src.abilities||[]).some(a=>a&&a.effect&&a.effect.type==='Counter')}
function wFilterHit(f,src,t){if(!f)return false;if(f.type==='SelfRef')return src.id===t.id;if(f.type!=='Typed')return false;
 if(f.controller==='You'&&src.controller!==t.controller)return false;if(f.controller==='Opponent'&&src.controller===t.controller)return false;
 const core=(t.card_types&&t.card_types.core_types)||[];for(const x of f.type_filters||[]){if(x==='Card'||x==='Permanent')continue;if(typeof x==='string'){if(!core.includes(x))return false}else if(x&&typeof x.Non==='string'){if(core.includes(x.Non))return false}else return false}
 for(const pr of f.properties||[]){if(pr.type==='HasColor'){if(!(t.color||[]).includes(pr.color))return false}else return false}
 return true}
function wUncounterable(t){for(const s of t.static_definitions||[])if(s.mode==='CantBeCountered'&&s.affected&&s.affected.type==='SelfRef')return t.name;
 for(const id of G.battlefield||[]){const b=obj(id);if(!b)continue;for(const s of b.static_definitions||[])if(s.mode==='CantBeCountered'&&s.affected&&s.affected.type!=='SelfRef'&&wFilterHit(s.affected,b,t))return b.name}
 return null}
function wSrc(wd){const pc=(wd&&wd.pending_cast)||G.pending_cast||{};for(const id of [wd&&wd.source_id,pc.object_id,pc.source_id,pc.id])if(id!=null&&obj(id))return obj(id);return null}
function wOne(t,src,auto,out){const cn=wCounterer(src),sn=src?src.name:'this',only=auto?' It is the only legal target, so it is picked for you.':'';
 if(cn&&t.zone==='Stack'){const why=wUncounterable(t);
  if(why)out.push({t:t.name+" can't be countered",s:(why===t.name?sn+' would do nothing to it.':why+' stops it from being countered, so '+sn+' would do nothing to it.')+only});
  else if(t.controller===ME)out.push({t:'That is your own spell',s:sn+' would counter your '+t.name+'.'+only})}
 if(t.zone==='Battlefield'&&t.controller!==ME){const k=(t.keywords||[]).find(k=>k&&typeof k==='object'&&k.Ward);
  if(k)out.push({t:t.name+' has ward',s:'After you target it you must '+wardText(k)+', or '+sn+' is countered.'+only})}}
function targetWarnings(ch,wd){const out=[],src=wSrc(wd),seen=new Set();
 for(const c of ch||[]){const r=c&&objRef(c),t=r&&obj(+r.reference);if(!t||seen.has(t.id))continue;seen.add(t.id);wOne(t,src,false,out)}
 return out}
function autoTargetWarnings(o,out){const ab=(o.abilities||[])[0],ef=ab&&ab.effect,tg=ef&&ef.target;if(!tg)return;
 const parts=tg.type==='And'?(tg.filters||[]):[tg],typed=parts.filter(f=>f.type==='Typed');
 if(ef.type==='Counter'&&parts.some(f=>f.type==='StackSpell')){
  const L=(G.stack||[]).filter(it=>it.kind&&it.kind.type==='Spell').map(it=>obj(it.id)).filter(t=>t&&t.id!==o.id&&typed.every(f=>wFilterHit(f,o,t)));
  if(L.length===1)wOne(L[0],o,true,out);
  else if(L.length>1&&L.every(t=>wUncounterable(t)))out.push({t:"Nothing here can be countered",s:'Every spell '+o.name+' could target is protected from being countered.'})}
 else if(ef.type!=='Counter'&&tg.type==='Typed'&&(tg.type_filters||[]).length){
  const hid=t=>t.controller!==ME&&(t.keywords||[]).some(k=>k==='Hexproof'||k==='Shroud')||(t.keywords||[]).includes('Shroud');
  const L=(G.battlefield||[]).map(id=>obj(id)).filter(t=>t&&wFilterHit(tg,o,t)&&!hid(t));
  if(L.length===1)wOne(L[0],o,true,out)}}
function targetWarn(ch,wd,onGo,onBack){if(warnOff()||LOOP)return false;let l=[];try{l=targetWarnings(ch,wd)}catch(e){}if(!l.length)return false;warnShow(l,'Target anyway',onGo,onBack);return true}
{const ch0=choose;choose=function(c,auto,sure){
 if(!auto&&!choose.ok&&!warnOff()&&!LOOP){let l=[];try{if(surf(c,'action')[0]?.code==='castSpell'){const r=objRef(c);if(r)l=castWarnings(+r.reference)}}catch(e){}
  if(l.length){$('menu').style.display='none';warnShow(l,'Cast anyway',()=>{choose.ok=1;try{ch0(c,false,true)}finally{choose.ok=0}},()=>refresh());return}}
 return ch0(c,auto,sure)}}

function otherSide(n){return FRONTOF[n]||BACKOF[n]||null}
function flipAdd(name){const o=otherSide(name);if(!o)return;let cur=name;$('inspActs').prepend(btn('Other side',()=>{cur=cur===name?o:name;$('inspCard').innerHTML=faceHTML(cur)}))}
{const i0=inspect;inspect=function(c){const r=i0.apply(this,arguments);try{if(c&&c.name&&$('insp').classList.contains('show')){flipAdd(c.name);inspectCost(c)}}catch(e){}return r}}
{const x0=inspectX;inspectX=function(x){const r=x0.apply(this,arguments);try{if(x&&x.dataset&&x.dataset.name)flipAdd(x.dataset.name)}catch(e){}return r}}
