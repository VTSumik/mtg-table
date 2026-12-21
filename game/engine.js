'use strict';
let VER=0,BUSY=0;
const ENG={w:null,mode:null,seq:0,pend:new Map(),core:null,ready:false,failed:false,info:null,onProgress:null,st:{calls:0,rt:0,work:0}};
function engTrail(t){const a=window.__engTrail||(window.__engTrail=[]);a.push(new Date().toISOString().slice(11,19)+' '+t);if(a.length>60)a.shift()}
function engReply(m){const p=ENG.pend.get(m.id);if(!p)return;if(p.codec){ENG.pend.delete(m.id);p.res(m);return}try{engTrail('< '+(m.error?'ERROR '+m.error:(m.r?.status||'ok')+(m.r?.rejection?' '+m.r.rejection.message:'')+(m.view?' waiting '+m.view.state.state.waiting_for.type:'')+(m.p?' '+JSON.stringify(m.p.action).slice(0,100):'')))}catch(e){}if(window.__engLog)console.log('ENG<',m.id,m.error?'ERROR '+m.error:(m.r?.status||'')+(m.r?.rejection?' '+m.r.rejection.message:'')+(m.view?' +view '+m.view.state.state.waiting_for.type:'')+(m.p?' p='+JSON.stringify(m.p.action).slice(0,80):''));ENG.pend.delete(m.id);const rt=performance.now()-p.t0;ENG.st.calls++;ENG.st.rt=rt;ENG.st.work=m.workMs||0;PERF.mark('trip',rt);p.res(m)}
function engBoot(onProgress){ENG.onProgress=onProgress;
 return new Promise(resolve=>{
  const local=async why=>{ENG.mode='page';ENG.why=why;try{const core=await import(new URL('../engine-core.js?v=33',document.baseURI).href);const info=await core.bootEngine(p=>onProgress(p));ENG.core=core;ENG.ready=true;ENG.info=info;resolve(info)}catch(e){ENG.failed=true;resolve({error:String(e.message||e)})}};
  if(/[?&]engine=page\b/.test(location.search))return local('requested by ?engine=page');
  let w;try{w=new Worker('../engine-worker.js?v=33',{type:'module'})}catch(e){return local('no module workers')}
  ENG.w=w;ENG.mode='background';let settled=false;
  w.onmessage=e=>{const m=e.data;if(m.type==='reply')return engReply(m);if(m.type==='progress')return onProgress(m);
   if(m.type==='ready'){settled=true;ENG.ready=true;ENG.info=m;resolve(m)}else if(m.type==='fail'){settled=true;ENG.failed=true;resolve({error:m.msg})}};
  w.onerror=ev=>{if(!settled){settled=true;try{w.terminate()}catch{}ENG.w=null;local('worker error: '+(ev.message||'unknown'))}else{ENG.failed=true;toast('The engine stopped — reload the page to continue');for(const p of ENG.pend.values())p.res({error:'engine stopped'});ENG.pend.clear()}}})}
function eng(op,data={}){const id=++ENG.seq,t0=performance.now();try{engTrail('> '+op+' '+JSON.stringify(data).slice(0,100))}catch(e){}if(window.__engLog)console.log('ENG>',id,op,JSON.stringify(data).slice(0,140));
 if(ENG.mode==='page'){const m={id,...ENG.core.handle({op,...data}),workMs:0};return new Promise(res=>{ENG.pend.set(id,{res,t0});setTimeout(()=>engReply(m),0)})}
 return new Promise(res=>{ENG.pend.set(id,{res,t0});ENG.w.postMessage({id,op,...data})})}
function chainArgs(d){if(d.actor===ME&&!window.MP_CONN&&!window.MP_ROOM&&!LOOP&&typeof OP==='number')d.chain=OPS.length>1?OPS.slice():OP;return d}
function takeView(m){if(!m||!m.view)return;if(m.costs!==undefined)window.HCOST=m.costs||{};SNAP=m.view;G=SNAP.state.state;VI=SNAP.viewerInteraction;VER++;if(m.readMs!=null)PERF.mark('read',m.readMs)}
async function doI(actor,sub){
 const st=actor===ME&&!LOOP?stepOf(sub):null;BUSY++;
 try{
  if(window.MP_CONN&&actor===ME)window.MP_CONN.send({type:'interaction',actor,sub});
  const m=await eng('i',chainArgs({actor,sub}));if(m.error)throw new Error(m.error);takeView(m);if(st&&m.r?.status==='applied')pushStep(st);return m.r
 }finally{BUSY--}}
async function doA(actor,action){
 BUSY++;
 try{
  if(window.MP_CONN&&actor===ME)window.MP_CONN.send({type:'action',actor,action});
  const m=await eng('a',chainArgs({actor,action}));if(m.error)throw new Error(m.error);takeView(m);return m.r
 }finally{BUSY--}}
function endInfo(k){let u=null;try{u=window.TTAccount&&TTAccount.user&&TTAccount.user()}catch{}const art=o=>{const c=S.cards.find(c=>c.cmdr&&c.owner===o&&c.name);return c&&typeof IMG!=='undefined'&&IMG[c.name]?(typeof viaArt==='function'?viaArt(IMG[c.name]):IMG[c.name]):''};
 return{round:S.turn,players:[{name:u&&(u.display||u.handle)||'You',life:P.me.life,col:P.me.rc,av:u&&(u.avatar||u.picture||u.photo)||P.me.av||'',art:art('me'),win:k==='win'},...OPPS.map(o=>{const w=G&&G.waiting_for&&G.waiting_for.data?G.waiting_for.data.winner:null;return{name:P[o].name||'Opponent',life:P[o].life,col:P[o].rc,av:P[o].av||'',art:art(o),win:w!=null?SEAT(o)===w:k==='loss'&&o==='o1'}})]}}
async function propose(level,player){const m=await eng('propose',{level,player});if(m.thinkMs!=null&&player!==ME)PERF.mark('ai',m.thinkMs,ENG.mode);if(m.error)throw new Error(m.error);return m.p}
async function opView(who=OP){const m=await eng('opview',{player:who});return m.error?null:m.opv}
const SOFT=2500;
async function aiFallback(who=OP){const s1=await opView(who);const v1=s1?.viewerInteraction,op=v1?.opportunities?.[0];if(!op)return false;
 if(op.response.type==='exactChoices'){const pc=op.response.data.choices.find(c=>surf(c,'action')[0]?.code==='passPriority');if(pc){const r=await doI(who,{interactionId:op.interactionId,response:{type:'choose',data:{choiceId:pc.id}}});if(r?.status==='applied'){lastEv=r.result?.events||[];return true}}}
 if(v1.availability?.type==='progressAvailable'){const r=await doI(who,v1.availability.data.witness);if(r?.status==='applied'){lastEv=r.result?.events||[];return true}}
 return false}
function snap(){}
let lastRender=0,lastTurnKey='';
function refresh(){const t0=performance.now();try{refresh0()}finally{PERF.mark('draw',performance.now()-t0)}}
function refresh0(){
 clearTimeout(timer);if(!SNAP)return;try{learnDungeons()}catch{}
 const before=G&&!LOOP?captureRects():{};
 snap();build();
 resumeSave();
 if(G.waiting_for.type!=='DeclareAttackers'&&G.waiting_for.type!=='DeclareBlockers'){RL=null;S.mode=''}
 if(!['select','sequence'].includes(VI?.waitingForKind?.code))PK=null;
 const quiet=!!LOOP||PASS?.mode==='hard'||SPEED===0;
 const now=performance.now();
 if(LOOP)loopFrame();else{loopFrame();render();lastRender=now;animateDiff(before,quiet)}
 lifeFx();comboWatch();try{outWatch()}catch{}
 const tk=G.turn_number+'|'+G.active_player;if(tk!==lastTurnKey&&!S.over){if(lastTurnKey)turnBanner(G.active_player===ME?'Your turn':oppTurn(1),G.active_player!==ME);lastTurnKey=tk}
 if(S.over){hud();marks();{const w=G.waiting_for.data?.winner,k=w===ME?'win':w==null?'draw':'loss';if(window.GLOG&&!window.GLOG.done&&window.TTGames){const g=window.GLOG;g.done=1;try{TTGames.record(g.id,{r:k==='win'?'w':k==='loss'?'l':'d',lvl:g.lvl,opp:g.opp,tn:S.turn,f:g.f,v:g.v});localStorage.removeItem('tt.glog')}catch(e){}}const fin=()=>{if(!(window.Entrance&&Entrance.finish&&Entrance.finish(k,endInfo(k),skyPos))){$('endT').textContent=k==='win'?'Victory':k==='draw'?'Draw':'Defeat';$('endS').textContent=`Round ${S.turn}`;$('end').classList.add('show')}};if(refresh0.fin)return;refresh0.fin=1;const oh=typeof oldMid==='function'&&!oldMid()&&S.cards.some(c=>c.owner!=='me'&&c.zone==='hand'&&c.name);if(oh)setTimeout(fin,1600);else fin()}return}
 if(LOOPASK&&isMine()){marks();return}LOOPASK=false;
 if(BUSY){hud();marks();return}
 if(isMine()){
  const pc=passChoice(),t=G.waiting_for.type,op=opps()[0];
  if(LOOP){timer=setTimeout(runLoop,20);return}
  if(LOOPHOLD&&t==='Priority'&&!LOOPASK){LOOP=LOOPHOLD;LOOPHOLD=null;drawLoopBtn();timer=setTimeout(runLoop,20);return}
  if(op&&t==='ChooseManaColor'&&G.pending_cast){const R=op.response,ex=R.type==='exactChoices',c=pickManaColour(ex?R.data.choices:R.data.candidates||[]);
   if(c){const T=R.data?.spec?.type;timer=setTimeout(()=>ex?choose(c,true):submit(T==='manaGroups'?{type:'manaGroups',data:{choiceIds:[c.id],count:1}}:{type:T,data:{choiceIds:[c.id]}}),0);return}}
  if(op&&t==='ManaSourceSelection'&&op.response.type==='exactChoices'&&!(G.waiting_for.data?.options||[]).some(o=>o&&o.penalty)){const ms=op.response.data.choices.filter(c=>surf(c,'action')[0]?.code==='activateManaSource');if(ms.length&&new Set(ms.map(c=>objRef(c)?.name)).size===1){timer=setTimeout(()=>choose(ms[0],true),0);return}}
  if(op&&t==='OrderTriggers'&&op.response.type==='schema'){const ids=trigOrder(op.response.data.candidates);if(ids){timer=setTimeout(()=>submit({type:'sequence',data:{choiceIds:ids}}),0);return}}
  if(op&&t==='OptionalEffectChoice'){const k=ctxName(),costs=/\bpay\b|\bsacrifice\b|\bdiscard\b/i.test(G.waiting_for.data?.description||''),a=k&&YIELD[k]&&!(costs&&YIELD[k]==='true')&&YIELD[k];if(a){const c=op.response.data.choices.find(c=>surf(c,'value').some(v=>v.role==='accept'&&v.value===a));if(c){toast(k+': answered '+(a==='true'?'yes':'no')+' from your saved answer');timer=setTimeout(()=>choose(c,true),40);return}}}
  if(op&&t==='ManaPayment'&&PAYHOLD!==VER&&G.pending_cast?.payment_mode?.type!=='Manual'){timer=setTimeout(autoPay,0);return}
  if(op&&op.response.type==='schema'){const sp=op.response.data.spec,cs=op.response.data.candidates,mx=sp.data?.constraint?.data?.max,mn=sp.data?.constraint?.data?.min;
   if(sp.type==='select'&&mx===0){timer=setTimeout(()=>submit({type:'select',data:{choiceIds:[]}}),0);return}
   if(sp.type==='select'&&mn!=null&&mn>=cs.length&&cs.length&&!(t==='DigChoice'&&G.waiting_for.data?.kept_destination==='Library'&&cs.length>1)){timer=setTimeout(()=>submit({type:'select',data:{choiceIds:cs.map(c=>c.id)}}),0);return}
   if(sp.type==='sequence'&&cs.length===1&&sp.data.min>=1){timer=setTimeout(()=>submit({type:'sequence',data:{choiceIds:[cs[0].id]}}),0);return}}
  if(op&&op.response.type==='exactChoices'&&t!=='Priority'&&op.response.data.choices.length===1){timer=setTimeout(()=>choose(op.response.data.choices[0],true),0);return}
  if(PASS&&PASS.turn===G.turn_number&&!(PASS.until!=null&&PASS.until<=4)&&t==='DeclareAttackers'&&G.active_player===ME&&op?.response?.data?.spec?.type==='relations'){timer=setTimeout(()=>submit({type:'relations',data:{relations:[]}}),0);return}
  if(pc&&t!=='ManaPayment'){
   if(PASS){if(G.turn_number!==PASS.turn||(PASS.until!=null&&phaseIx(G.phase)>=PASS.until))PASS=null;else if(PASS.mode==='soft'&&G.stack.length&&G.stack.at(-1).controller!==ME&&myPlays()){PASS=null;flash('Opponent acted, so passing stopped')}
    else{hudWait();timer=setTimeout(()=>{snap();if(isMine()&&passChoice())choose(passChoice(),true);else refresh()},60);return}}
   if(RA){const top=G.stack.at(-1),fresh=top&&top.controller!==ME&&!RA.ids.has(top.id);if(top&&!(fresh&&myPlays())){RA.ids.add(top.id);hudWait();timer=setTimeout(()=>{snap();const p=passChoice();if(isMine()&&p)choose(p,true);else refresh()},10);return}if(fresh)flash('Opponent responded, so resolving stopped');RA=false}
   if(autoPass&&!(FC||fcHold)&&!mustStop()){hudWait();timer=setTimeout(()=>{snap();if(isMine()&&passChoice())choose(passChoice(),true);else refresh()},(G.stack.length?260:50)*Math.max(SPEED,.25));return}}
  hud();marks();applyRelClasses();return}
 hud();marks();
 if(window.MP_ROOM){$('b1').textContent='Waiting for opponent…';$('b1').disabled=true;return}
 let aw=0;const awm=RA?120:G.stack.length>=3?300:1400;timer=setTimeout(function tk(){if(typeof FLYN!=='undefined'&&FLYN>0&&aw<awm&&typeof oldMid==='function'&&!oldMid()){aw+=60;timer=setTimeout(tk,60);return}aiStep()},aiDelay())}
let PAYHOLD=-1;
const TAPBODY=new Set(['TapForConvoke','TapForImprovise','TapForWaterbend']);
let PAYMSG='';
function pickManaColour(cs){const SY={W:'White',U:'Blue',B:'Black',R:'Red',G:'Green',C:'Colorless'},pool=(G.players[ME].mana_pool?.mana||[]).map(u=>u.color);
 const need=(G.pending_cast?.cost?.shards||[]).filter(sh=>{const i=pool.findIndex(c=>typeof sh==='string'&&sh.includes(c));if(i>=0){pool.splice(i,1);return false}return true});
 const sym=c=>surf(c,'mana')[0]?.symbols?.[0];
 return cs.find(c=>need.some(sh=>typeof sh==='string'&&sh.includes(SY[sym(c)])))||cs[0]}
async function autoPay(convoke){if(BUSY)return;if(G.waiting_for.type!=='ManaPayment')return refresh();
 let m;BUSY++;try{m=await eng('pay',{mode:convoke?'loop':'play'})}catch(e){m={error:String(e)}}finally{BUSY--}
 if(m.error){PAYHOLD=VER;PAYMSG='';toast('Auto-pay failed: '+m.error);return refresh()}
 takeView(m);
 if(G.waiting_for.type==='ManaPayment'){PAYHOLD=VER;PAYMSG=m.stop||''}else PAYMSG='';
 refresh()}
function hudWait(){const b1=$('b1');b1.className='btn';b1.textContent=waitLabel();b1.disabled=true;$('b2').style.display='none';$('pb').innerHTML=''}
function mustStop(){return stopHere()}
const SHOW=new Set(['SpellCast','AttackersDeclared','BlockersDeclared','DamageDealt','LifeChanged','TokenCreated','StackResolved','LandPlayed','CounterAdded','Destroyed','Sacrificed']);
function aiDelay(){if(LOOP||PASS?.mode==='hard')return 0;if(RA)return 0;if(G.stack.length>=3)return 120*SPEED;const big=(lastEv||[]).some(e=>SHOW.has(e.type)||e.type==='ZoneChanged'&&['Battlefield','Graveyard','Stack'].includes(e.data?.to));return big?(G.stack.length?450:280)*SPEED:0}

let RSV=0,RSV0=0;
function resumeSave(){if(window.MP_ROOM||!window.RESUME_META||LOOP)return;if(S.over){clearTimeout(RSV);RSV=0;try{localStorage.removeItem('tt.resume');localStorage.removeItem('tt.resume.meta')}catch{}return}
 if(RSV){if(Date.now()-RSV0>4000)return;clearTimeout(RSV)}else RSV0=Date.now();
 let tries=0;const go=async()=>{if(!G||S.over){RSV=0;return}if(BUSY&&++tries<12){RSV=setTimeout(go,200);return}RSV=0;try{const r=await eng('save');if(r&&r.json){const at=Date.now();localStorage.setItem('tt.resume',JSON.stringify({...window.RESUME_META,at,json:r.json}));localStorage.setItem('tt.resume.meta',JSON.stringify({opp:window.RESUME_META.opp,round:S.turn||1,at}))}}catch{}};RSV=setTimeout(go,1200)}
