'use strict';
const PERF={on:!!ST.perf,last:{},avg:{},n:{},via:{},frames:0,fps:0,worst:0,lastT:0,longs:[],el:null,raf:0,tick:0,obs:null,
 mark(k,ms,via){this.last[k]=ms;this.n[k]=(this.n[k]||0)+1;this.avg[k]=this.avg[k]==null?ms:this.avg[k]*.85+ms*.15;if(via)this.via[k]=via}};
const PSTG='captureRects build learnDungeons loopFrame render layRead revealFx preArt rows stackD seats ohand emblems zoneCol shields counters drawExtras stackUI sxSync sxRender targets drawPool phaseBar barFit animateDiff lifeFx comboWatch marks hud drawPrompt drawPick drawRel relArrows drawMana applyRelClasses pkSync'.split(' ');
function perfWrap(){if(PERF.wrapped)return;PERF.wrapped=1;PERF.st={};PERF.stk=[];PERF.slow=[];PERF.top=null;
 for(const n of PSTG){const f=window[n];if(typeof f!=='function')continue;window[n]=function(){if(!PERF.raf)return f.apply(this,arguments);const fr={c:0},t=performance.now();PERF.stk.push(fr);try{return f.apply(this,arguments)}finally{const d=performance.now()-t;PERF.stk.pop();PERF.st[n]=(PERF.st[n]||0)+d-fr.c;const up=PERF.stk[PERF.stk.length-1];if(up)up.c+=d}}}
 PERF.hookSend=()=>{const ss=window.srvSubmit;if(typeof ss!=='function'||ss.__p)return;const w2=function(type,data){try{let w='';try{w=G.waiting_for.type}catch{}PERF.act=(data?.action?.type||data?.submission?.type||type)+' › '+w+' · '+new Date().toLocaleTimeString([], {hour12:false})}catch{}return ss.apply(this,arguments)};w2.__p=1;window.srvSubmit=w2};PERF.hookSend();
 try{PERF.lf=[];PERF.lfTop=null;const sh=u=>String(u||'').split('/').pop().split('?')[0];new PerformanceObserver(l=>{if(!PERF.raf||document.hidden)return;for(const e of l.getEntries()){if(e.duration<80)continue;const sc=[...(e.scripts||[])].sort((a,b)=>b.duration-a.duration),js=sc.reduce((x,y)=>x+y.duration,0),fl=sc.reduce((x,y)=>x+(y.forcedStyleAndLayoutDuration||0),0),lay=e.styleAndLayoutStart?e.startTime+e.duration-e.styleAndLayoutStart:0,t=sc[0];const o={t:performance.now(),ms:e.duration,txt:'code '+Math.round(js)+(fl>=1?' (forced layout '+Math.round(fl)+')':'')+' · layout+paint '+Math.round(lay)+(e.duration-js-lay>=5?' · other '+Math.round(e.duration-js-lay):'')+(t?' · top '+(t.sourceFunctionName||t.invokerType||'?')+' '+sh(t.sourceURL)+' '+Math.round(t.duration):'')};PERF.lf.push(o);if(!PERF.lfTop||o.ms>PERF.lfTop.ms)PERF.lfTop=o}}).observe({type:'long-animation-frame',buffered:false})}catch{}
 const m=PERF.mark;PERF.mark=function(k,ms,via){if(k==='draw'&&PERF.raf){const st=PERF.st;PERF.st={};if(ms>=40){let w='',sk=0,bf=0;try{w=G.waiting_for.type;sk=S.stack.length;bf=S.cards.filter(c=>c.zone==='bf').length}catch{}const sum=Object.values(st).reduce((x,y)=>x+y,0);if(ms-sum>=1)st.other=ms-sum;const e={t:performance.now(),ms,txt:Object.entries(st).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]+' '+Math.round(x[1])).join(' · ')+' › '+w+' · stack '+sk+' · board '+bf};PERF.slow.push(e);if(!PERF.top||ms>PERF.top.ms)PERF.top=e}}if(k==='srv'&&PERF.raf&&ms>=60&&(!PERF.srvTop||ms>PERF.srvTop.ms)){let sk=0,bf=0;try{sk=S.stack.length;bf=S.cards.filter(c=>c.zone==='bf').length}catch{}PERF.srvTop={ms,txt:(PERF.act||'?')+' · stack '+sk+' · board '+bf+' · '+Math.round(PERF.last.json||0)+' KB'}}return m.call(this,k,ms,via)}}
function perfStart(){if(PERF.raf)return;perfWrap();let e=$('perfHud');if(!e){e=document.createElement('div');e.id='perfHud';document.body.append(e)}e.style.display='';PERF.el=e;PERF.lastT=performance.now();PERF.frames=0;PERF.worst=0;
 document.addEventListener('visibilitychange',()=>{PERF.prev=0});
 const loop=t=>{PERF.frames++;const gap=t-(PERF.prev||t);PERF.prev=t;if(gap>100&&gap<15000&&!document.hidden)PERF.longs.push([t,gap]);
  if(t-PERF.lastT>=1000){PERF.fps=Math.round(PERF.frames*1000/(t-PERF.lastT));PERF.frames=0;PERF.lastT=t;perfDraw()}PERF.raf=requestAnimationFrame(loop)};PERF.raf=requestAnimationFrame(loop)}
function perfStop(){if(PERF.raf)cancelAnimationFrame(PERF.raf);PERF.raf=0;PERF.prev=0;try{PERF.obs?.disconnect()}catch{}PERF.obs=null;const e=$('perfHud');if(e)e.style.display='none'}
function perfDraw(){const now=performance.now();try{PERF.hookSend&&PERF.hookSend()}catch{}PERF.longs=PERF.longs.filter(x=>now-x[0]<10000);
 const lv=(v,ok,bad)=>v==null?'':v<=ok?'g':v>=bad?'r':'a',f=v=>v==null?'—':v<10?v.toFixed(1):Math.round(v),row=(l,v,c,sub='')=>`<div><span>${l}</span><b class="${c}">${v}</b>${sub?`<i>${sub}</i>`:''}</div>`;
 const L=PERF.last,A=PERF.avg,lmax=PERF.longs.reduce((m,x)=>Math.max(m,x[1]),0),mem=performance.memory?.usedJSHeapSize;
 const objs=G?Object.keys(G.objects||{}).length:0,toks=G?(G.battlefield||[]).filter(id=>G.objects[id]?.is_token).length:0;
 PERF.el.innerHTML=row('FPS',PERF.fps,lv(-PERF.fps,-55,-30))
  +row('Freezes (10s)',PERF.longs.length,PERF.longs.length?lv(lmax,100,500):'g',PERF.longs.length?`longest ${Math.round(lmax)} ms`:'none')
  +row('Engine read',f(L.read),lv(L.read,50,300),`avg ${f(A.read)} ms · ${ENG.mode==='background'?'background':'on page'}${ENG.info?.view==='lean'?' · fast':''}`)
  +row('Round trip',f(L.trip),lv(L.trip,120,500),`avg ${f(A.trip)} ms · click to new view`)
  +(L.ping!=null?row('· server work',f(L.srv),lv(L.srv,80,300),`avg ${f(A.srv)} ms · round trip minus the two below`)+row('· network',f(L.ping),lv(L.ping,60,200),`avg ${f(A.ping)} ms · empty ping there and back`)+row('· unpack',f(L.myun),lv(L.myun,20,80),`avg ${f(A.myun)} ms · ${f(L.wire)} KB arrives, ${f(L.json)} KB opened`):'')
  +(PERF.srvTop?row('· slowest move',f(PERF.srvTop.ms),lv(PERF.srvTop.ms,80,300),PERF.srvTop.txt):'')
  +row('Screen update',f(L.draw),lv(L.draw,50,300),`avg ${f(A.draw)} ms`)
  +(()=>{PERF.slow=(PERF.slow||[]).filter(x=>now-x.t<60000);const w=PERF.slow.reduce((m,x)=>!m||x.ms>m.ms?x:m,null),g=PERF.top;return(w?row('· slowest (60s)',f(w.ms),lv(w.ms,50,300),w.txt):'')+(g?row('· slowest (game)',f(g.ms),lv(g.ms,50,300),g.txt):'')})()
  +(()=>{PERF.lf=(PERF.lf||[]).filter(x=>now-x.t<60000);const w=PERF.lf.reduce((m,x)=>!m||x.ms>m.ms?x:m,null),g=PERF.lfTop;return(w?row('Long frame (60s)',f(w.ms),lv(w.ms,100,300),w.txt):'')+(g?row('Long frame (game)',f(g.ms),lv(g.ms,100,300),g.txt):'')})()
  +row('Opponent think',f(L.ai),lv(L.ai,500,2000),`${PERF.via.ai?PERF.via.ai+' · ':''}avg ${f(A.ai)} ms`)
  +row('Cards on page',document.querySelectorAll('.card').length,'g',`engine objects ${objs} · tokens ${toks}`)
  +(mem?row('Page memory',Math.round(mem/1048576)+' MB',lv(mem/1048576,300,700),'excludes the engine'):'')
  +row('Engine',ENG.failed?'stopped':!ENG.ready?'starting':ENG.mode==='background'?'background':'on page',ENG.failed?'r':!ENG.ready?'a':ENG.mode==='background'?'g':'a',`requests ${ENG.st.calls}${BUSY?' · busy':''}`)}
const KEYLBL={pass:'Pass priority once',end:'End turn (Shift: no matter what)',fc:'Full control on / off',lands:'Tap all lands (press twice)',undo:'Undo last action (or Ctrl+Z)',menu:'Open settings'};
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
 add('Competitive stops',cstop()?'On':'Off',()=>{CSTOP=!cstop()});
 {const h=document.createElement('p');h.className='nhint';h.textContent=cstop()?'On: stops at your upkeep, both combats, their end step, and every spell or ability they put on the stack, even when you have nothing to play. Pausing no longer tells anyone what\u2019s in your hand.':'Off: you only stop when you have something to play.';m.append(h)}
 add('Pay mana',{auto:'Automatic',hand:'By hand'}[PAYMODE],()=>PAYMODE=PAYMODE==='auto'?'hand':'auto');
 add('Confirm before casting',{free:'Free spells only',all:'Every spell',off:'Never'}[CASTCONF],()=>CASTCONF={free:'all',all:'off',off:'free'}[CASTCONF]);
 add('Order my triggers',{remember:'Ask once, then remember',auto:'Automatic',ask:'Always ask'}[ORDMODE],()=>ORDMODE={remember:'auto',auto:'ask',ask:'remember'}[ORDMODE]);
 {const n=Object.keys(ORD).length;add('Saved trigger orders',n?`${n} · tap to clear`:'None',()=>{ORD={}})}
 {const n=Object.keys(YIELD).length;add('Saved yes/no answers',n?`${n} · tap to clear`:'None',()=>YIELD={})}
 add('Opponent speed',{1:'Normal',0.4:'Fast',0:'Instant'}[SPEED],()=>SPEED=SPEED===1?.4:SPEED===.4?0:1);
 head('Table',false);
 add('Sound',muted?'Off':'On',()=>$('snd').click());
 if(window.TTCursor&&matchMedia('(any-pointer: fine)').matches)add('Cursor',TTCursor.name(),()=>{TTCursor.cycle()});
 add('Card backs',{noctem:'Noctem',classic:'Classic Magic back'}[SLEEVE],()=>{SLEEVE=SLEEVE==='noctem'?'classic':'noctem';setBacks();for(const id in EL)EL[id].dataset.n='~';document.querySelectorAll('.pile').forEach(p=>p.dataset.k='');for(const id in SKE)SKE[id].dataset.k='';const oh=$('ohand');if(oh)oh.dataset.k=''});
 add('Hand cards shown',HANDCAP,()=>HANDCAP=HANDCAP===12?9:HANDCAP===9?16:12);
 add('Combos in my deck',CB?String(DC[ME].length):'—',()=>{toggleSettings(false);showCombos()});
 add('Performance overlay',PERF.on?'On':'Off',()=>{PERF.on=!PERF.on;PERF.on?perfStart():perfStop()});
 head('Keys',false);{const h=document.createElement('p');h.className='nhint';h.textContent='Tap one, then press the new key';m.append(h)}
 for(const a in KEYLBL)add(KEYLBL[a],REBIND===a?'Press a key…':keyLabel(KEYS[a]),()=>{REBIND=REBIND===a?null:a});
 add('Reset keys','',()=>{KEYS={pass:'space',end:'enter',fc:'control',lands:'q',undo:'z',menu:'m'};REBIND=null});
 body.scrollTop=sc}
function size(){const W=innerWidth,H=innerHeight,ph=H<=540&&W>H;document.documentElement.classList.toggle('ph',ph);let seat,hw,cw;
 if(ph){seat=0;hw=Math.max(64,Math.min(W*.095,H*.24));const rowH=(H+14-hw*.8-46)/4;cw=Math.max(34,Math.min(W*.058,(rowH-10)/1.4))}
 else{seat=W<900?60:66;hw=Math.max(70,Math.min(W*.092,H*.155));cw=Math.max(36,Math.min(W*.062,(H-seat-40-hw*.9)/6.3))}
 const r=document.documentElement.style;r.setProperty('--cw',cw+'px');r.setProperty('--hw',hw+'px');r.setProperty('--seat',seat+'px');r.setProperty('--persp',Math.round(H*1.55)+'px');r.setProperty('--perspD',Math.round(H*10)+'px');if(G)render()}
addEventListener('resize',size);
$('again').onclick=()=>location.reload();

