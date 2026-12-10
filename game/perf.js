'use strict';
const PERF={on:!!ST.perf,last:{},avg:{},n:{},via:{},frames:0,fps:0,worst:0,lastT:0,longs:[],el:null,raf:0,tick:0,obs:null,
 mark(k,ms,via){this.last[k]=ms;this.n[k]=(this.n[k]||0)+1;this.avg[k]=this.avg[k]==null?ms:this.avg[k]*.85+ms*.15;if(via)this.via[k]=via}};
function perfStart(){if(PERF.raf)return;let e=$('perfHud');if(!e){e=document.createElement('div');e.id='perfHud';document.body.append(e)}e.style.display='';PERF.el=e;PERF.lastT=performance.now();PERF.frames=0;PERF.worst=0;
 document.addEventListener('visibilitychange',()=>{PERF.prev=0});
 const loop=t=>{PERF.frames++;const gap=t-(PERF.prev||t);PERF.prev=t;if(gap>100&&gap<15000&&!document.hidden)PERF.longs.push([t,gap]);
  if(t-PERF.lastT>=1000){PERF.fps=Math.round(PERF.frames*1000/(t-PERF.lastT));PERF.frames=0;PERF.lastT=t;perfDraw()}PERF.raf=requestAnimationFrame(loop)};PERF.raf=requestAnimationFrame(loop)}
function perfStop(){if(PERF.raf)cancelAnimationFrame(PERF.raf);PERF.raf=0;PERF.prev=0;try{PERF.obs?.disconnect()}catch{}PERF.obs=null;const e=$('perfHud');if(e)e.style.display='none'}
function perfDraw(){const now=performance.now();PERF.longs=PERF.longs.filter(x=>now-x[0]<10000);
 const lv=(v,ok,bad)=>v==null?'':v<=ok?'g':v>=bad?'r':'a',f=v=>v==null?'—':v<10?v.toFixed(1):Math.round(v),row=(l,v,c,sub='')=>`<div><span>${l}</span><b class="${c}">${v}</b>${sub?`<i>${sub}</i>`:''}</div>`;
 const L=PERF.last,A=PERF.avg,lmax=PERF.longs.reduce((m,x)=>Math.max(m,x[1]),0),mem=performance.memory?.usedJSHeapSize;
 const objs=G?Object.keys(G.objects||{}).length:0,toks=G?(G.battlefield||[]).filter(id=>G.objects[id]?.is_token).length:0;
 PERF.el.innerHTML=row('FPS',PERF.fps,lv(-PERF.fps,-55,-30))
  +row('Freezes (10s)',PERF.longs.length,PERF.longs.length?lv(lmax,100,500):'g',PERF.longs.length?`longest ${Math.round(lmax)} ms`:'none')
  +row('Engine read',f(L.read),lv(L.read,50,300),`avg ${f(A.read)} ms · ${ENG.mode==='background'?'background':'on page'}${ENG.info?.view==='lean'?' · fast':''}`)
  +row('Round trip',f(L.trip),lv(L.trip,120,500),`avg ${f(A.trip)} ms · click to new view`)
  +row('Screen update',f(L.draw),lv(L.draw,50,300),`avg ${f(A.draw)} ms`)
  +row('Opponent think',f(L.ai),lv(L.ai,500,2000),`${PERF.via.ai?PERF.via.ai+' · ':''}avg ${f(A.ai)} ms`)
  +row('Cards on page',document.querySelectorAll('.card').length,'g',`engine objects ${objs} · tokens ${toks}`)
  +(mem?row('Page memory',Math.round(mem/1048576)+' MB',lv(mem/1048576,300,700),'excludes the engine'):'')
  +row('Engine',ENG.failed?'stopped':!ENG.ready?'starting':ENG.mode==='background'?'background':'on page',ENG.failed?'r':!ENG.ready?'a':ENG.mode==='background'?'g':'a',`requests ${ENG.st.calls}${BUSY?' · busy':''}`)}
const KEYLBL={pass:'Pass priority once',end:'End turn (Shift: no matter what)',fc:'Full control on / off',lands:'Tap all lands (press twice)',bar:'Hide the phase bar',menu:'Open settings'};
const keyLabel=k=>!k?'Not set':k==='space'?'Space':k==='control'?'Ctrl':k==='enter'?'Enter':k.length===1?k.toUpperCase():k[0].toUpperCase()+k.slice(1);
let CONC=0;
function drawMenu(){const root=$('mn'),sc=root.querySelector('.nbody')?.scrollTop||0;root.innerHTML='<div class="nsh"><b>Settings</b><button type="button" data-x aria-label="Close"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="nbody"></div>';root.classList.add('nset');root.querySelector('[data-x]').onclick=()=>toggleSettings(false);
 const body=root.querySelector('.nbody');let m=body;let OPEN={};try{OPEN=JSON.parse(localStorage.getItem('tt.setOpen')||'{}')}catch(e){}
 const head=(t,def)=>{const d=document.createElement('details');d.className='nsec';const k=t.split(' ')[0];d.open=k in OPEN?OPEN[k]:def!==false;d.innerHTML=`<summary>${t}</summary>`;d.addEventListener('toggle',()=>{OPEN[k]=d.open;try{localStorage.setItem('tt.setOpen',JSON.stringify(OPEN))}catch(e){}});body.append(d);m=d};
 const add=(l,v,fn,cls)=>{const b=document.createElement('button');if(cls)b.className=cls;b.innerHTML=`<span>${l}</span><em>${v}</em>`;b.onclick=()=>{fn();save();if($('mn').style.display==='flex')drawMenu();if(G)refresh()};m.append(b)};
 head('Game');
 if(G&&!S.over&&!window.MP_SOLO){const rk=typeof rankedOf==='function'&&rankedOf();add(CONC>Date.now()?'Tap again to concede':'Concede',rk?'counts as a loss':'',async()=>{if(CONC<Date.now()){CONC=Date.now()+4000;return}CONC=0;toggleSettings(false);try{await doA(ME,{type:'Concede',data:{player_id:ME}});refresh()}catch(e){toast('Could not concede: '+(e.message||e))}},'conc')}
 add('New game','',()=>{try{localStorage.removeItem('tt.resume')}catch{}location.href=window.MP_ROOM?'/online':'/play'});
 head('Play');
 add('Full control',FC?'On':'Off',()=>{FC=!FC;fcbSync();fcNote()});
 add('Smart skip',autoPass?'On':'Off',()=>{autoPass=!autoPass;apbSync()});
 add('Pay mana',{auto:'Automatic',hand:'By hand'}[PAYMODE],()=>PAYMODE=PAYMODE==='auto'?'hand':'auto');
 add('Confirm before casting',{free:'Free spells only',all:'Every spell',off:'Never'}[CASTCONF],()=>CASTCONF={free:'all',all:'off',off:'free'}[CASTCONF]);
 add('Order my triggers',{remember:'Ask once, then remember',auto:'Automatic',ask:'Always ask'}[ORDMODE],()=>ORDMODE={remember:'auto',auto:'ask',ask:'remember'}[ORDMODE]);
 {const n=Object.keys(ORD).length;add('Saved trigger orders',n?`${n} · tap to clear`:'None',()=>{ORD={}})}
 {const n=Object.keys(YIELD).length;add('Saved yes/no answers',n?`${n} · tap to clear`:'None',()=>YIELD={})}
 add('Opponent speed',{1:'Normal',0.4:'Fast',0:'Instant'}[SPEED],()=>SPEED=SPEED===1?.4:SPEED===.4?0:1);
 head('Table',false);
 add('Sound',muted?'Off':'On',()=>$('snd').click());
 if(window.TTCursor&&matchMedia('(any-pointer: fine)').matches)add('Cursor',TTCursor.name(),()=>{TTCursor.cycle()});
 add('Card backs',{noctem:'Noctem sleeves',classic:'Classic Magic back'}[SLEEVE],()=>{SLEEVE=SLEEVE==='noctem'?'classic':'noctem';setBacks();for(const id in EL)EL[id].dataset.n='~';document.querySelectorAll('.pile').forEach(p=>p.dataset.k='');for(const id in SKE)SKE[id].dataset.k='';const oh=$('ohand');if(oh)oh.dataset.k=''});
 add('Hand cards shown',HANDCAP,()=>HANDCAP=HANDCAP===12?9:HANDCAP===9?16:12);
 add('Combos in my deck',CB?String(DC[ME].length):'—',()=>{toggleSettings(false);showCombos()});
 add('Performance overlay',PERF.on?'On':'Off',()=>{PERF.on=!PERF.on;PERF.on?perfStart():perfStop()});
 head('Keys',false);{const h=document.createElement('p');h.className='nhint';h.textContent='Tap one, then press the new key';m.append(h)}
 for(const a in KEYLBL)add(KEYLBL[a],REBIND===a?'Press a key…':keyLabel(KEYS[a]),()=>{REBIND=REBIND===a?null:a});
 add('Reset keys','',()=>{KEYS={pass:'space',end:'enter',fc:'control',lands:'q',bar:'l',menu:'m'};REBIND=null});
 head('Go to',false);
 const link=(l,href)=>{const x=document.createElement('a');x.href=href;x.innerHTML=`<span>${l}</span><em>›</em>`;m.append(x)};
 link('Your decks','/decks');link('Ranked','/ranked');link('Home','/');
 body.scrollTop=sc}
function size(){const W=innerWidth,H=innerHeight,ph=H<=540&&W>H;document.documentElement.classList.toggle('ph',ph);let seat,hw,cw;
 if(ph){seat=0;hw=Math.max(64,Math.min(W*.095,H*.24));const rowH=(H+14-hw*.8-46)/4;cw=Math.max(34,Math.min(W*.058,(rowH-10)/1.4))}
 else{seat=W<900?60:66;hw=Math.max(70,Math.min(W*.092,H*.155,170));cw=Math.max(36,Math.min(W*.062,(H-seat-40-hw*.9)/6.3,110))}
 const r=document.documentElement.style;r.setProperty('--cw',cw+'px');r.setProperty('--hw',hw+'px');r.setProperty('--seat',seat+'px');r.setProperty('--persp',Math.round(H*1.55)+'px');if(G)render()}
addEventListener('resize',size);
$('again').onclick=()=>location.reload();

