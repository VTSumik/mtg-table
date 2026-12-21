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
const MP_OFF={pay:'Auto-pay',tapAll:'Tap all',loop:'The loop runner',rollback:'Undo'};
function eng(op,data={}){if(window.MP_ROOM&&MP_OFF[op])return Promise.resolve({error:MP_OFF[op]+' isn’t available in online games yet'});const id=++ENG.seq,t0=performance.now();try{engTrail('> '+op+' '+JSON.stringify(data).slice(0,100))}catch(e){}if(window.__engLog)console.log('ENG>',id,op,JSON.stringify(data).slice(0,140));
 if(ENG.mode==='page'){const m={id,...ENG.core.handle({op,...data}),workMs:0};return new Promise(res=>{ENG.pend.set(id,{res,t0});setTimeout(()=>engReply(m),0)})}
 return new Promise(res=>{ENG.pend.set(id,{res,t0});ENG.w.postMessage({id,op,...data})})}
function takeView(m){if(!m||!m.view)return;if(m.costs!==undefined)window.HCOST=m.costs||{};SNAP=m.view;G=SNAP.state.state;VI=SNAP.viewerInteraction;VER++;notePfx(VI);if(m.readMs!=null)PERF.mark('read',m.readMs)}
let ENG_PFX=null;
function notePfx(o){if(!o)return;const m=JSON.stringify(o).match(/wasm-[0-9a-f]+(?=\.)/);if(m)ENG_PFX=m[0];cacheFp(o)}
const FPC=new Map();
const choicesOf=op=>{const d=op&&op.response&&op.response.data;return d?[...(d.choices||[]),...(d.candidates||[])]:[]};
const fpOf=c=>portable(JSON.stringify(c.surfaces||Object.fromEntries(Object.entries(c).filter(([k])=>k!=='id'))));
function cacheFp(vi){for(const op of vi&&vi.opportunities||[])for(const c of choicesOf(op))if(c&&c.id){FPC.set(c.id,fpOf(c));if(FPC.size>6000)FPC.delete(FPC.keys().next().value)}}
function fpFor(sub){const out={};for(const id of new Set(JSON.stringify(sub).match(/wasm-[0-9a-f]+(?:\.\w+)+/g)||[])){const f=FPC.get(id);if(f)out[portable(id)]=f}return out}
async function remapSub(actor,sub,fp){
 const ids=Object.keys(fp||{}).filter(k=>k[0]!=='_');if(!ids.length)return null;
 const v=await eng('opview',{player:actor});const vi=v&&v.opv&&v.opv.viewerInteraction;if(!vi)return null;notePfx(vi);
 for(const op of vi.opportunities||[]){const byFp=new Map();for(const c of choicesOf(op))byFp.set(fpOf(c),c.id);
  const map={};let ok=true;for(const id of ids){const n=byFp.get(fp[id]);if(!n){ok=false;break}map[id]=n}
  if(!ok)continue;
  let t=JSON.stringify(portable(sub));for(const id of ids)t=t.split('"'+id+'"').join('"'+map[id]+'"');
  const out=JSON.parse(t);out.interactionId=op.interactionId;return out}
 return null}
const portable=x=>x==null?x:JSON.parse(JSON.stringify(x).replace(/wasm-[0-9a-f]+(?=\.)/g,'wasm-*'));
const localize=x=>x==null||!ENG_PFX?x:JSON.parse(JSON.stringify(x).replace(/wasm-\*(?=\.)/g,ENG_PFX));

function mpRoute(actor){return !!(window.MP_ROOM&&window.MP_CONN&&(actor===ME||(window.MP_SOLO&&actor===OP)))}
let MP_WAIT=0,MP_WAITT=0;
function mpSent(actor){if(actor!==ME)return;MP_WAIT=Date.now();clearTimeout(MP_WAITT);MP_WAITT=setTimeout(()=>{if(MP_WAIT){MP_WAIT=0;refresh()}},5000)}
function mpEchoed(){if(MP_WAIT){MP_WAIT=0;clearTimeout(MP_WAITT)}}
const simNow=()=>!!(VI&&VI.waitingForKind&&VI.waitingForKind.simultaneous);
let MP_PENDING=[];
const mpId=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
async function mpLocal(op,actor,payload){
 const fp=op==='i'?fpFor(payload):null;
 let m;BUSY++;
 try{m=await eng(op,op==='i'?{actor,sub:payload}:{actor,action:payload})}finally{BUSY--}
 if(m.error)throw new Error(m.error);
 if(!m.r||m.r.status!=='applied')return m.r;
 takeView(m);
 const cid=mpId(),msg={type:'mpAction',op,cid,...(op==='i'?{sub:portable(payload),fp}:{action:portable(payload)}),...(actor===OP?{actor:'opp'}:{})};
 MP_PENDING.push({cid,msg});window.MP_CONN.send(msg);
 return m.r}
async function doI(actor,sub){
 if(mpRoute(actor)&&!simNow())return mpLocal('i',actor,sub);
 if(mpRoute(actor)){
  const fp=fpFor(sub);if(simNow())fp._sim=1;
  window.MP_CONN.send({type:'mpAction',op:'i',cid:mpId(),sub:portable(sub),fp,...(actor===OP?{actor:'opp'}:{})});
  mpSent(actor);return {status:'applied'};
 }
 const st=actor===ME&&!LOOP?stepOf(sub):null;BUSY++;
 try{const m=await eng('i',{actor,sub});if(m.error)throw new Error(m.error);takeView(m);if(st&&m.r?.status==='applied')pushStep(st);return m.r}finally{BUSY--}}

async function doA(actor,action){
 if(mpRoute(actor)&&!simNow())return mpLocal('a',actor,action);
 if(mpRoute(actor)){
  window.MP_CONN.send({type:'mpAction',op:'a',cid:mpId(),action:portable(action),...(actor===OP?{actor:'opp'}:{})});
  mpSent(actor);return {status:'applied'};
 }
 BUSY++;
 try{const m=await eng('a',{actor,action});if(m.error)throw new Error(m.error);takeView(m);return m.r}finally{BUSY--}}

async function applyMpBatch(evs){
 if(!ENG_PFX){const v=await opView();notePfx(v&&v.viewerInteraction)}
 let i=0;
 while(i<evs.length){
  const items=evs.slice(i).map(ev=>({op:ev.op,actor:ev.actor,...(ev.op==='i'?{sub:localize(ev.sub)}:{action:localize(ev.action)})}));
  let m;BUSY++;try{m=await eng('batch',{items})}finally{BUSY--}
  if(m.error){console.warn('Room moves:',m.error);return}
  takeView(m);i+=m.done;
  if(i<evs.length){const ev=evs[i];let ok=false;
   if(ev.op==='i'&&ev.fp){const sub2=await remapSub(ev.actor,ev.sub,ev.fp);if(sub2){BUSY++;let m2;try{m2=await eng('i',{actor:ev.actor,sub:sub2})}finally{BUSY--}if(m2&&m2.r&&m2.r.status==='applied'){takeView(m2);ok=true}}}
   if(!ok)console.warn('Room move',ev.seq,'not applied:',m.r?.rejection?.message||m.r?.status);
   i++}}}
async function applyMpAction(ev){
 BUSY++;
 try{
  if(!ENG_PFX){const v=await opView();notePfx(v&&v.viewerInteraction)}
  let m=await eng(ev.op,ev.op==='i'?{actor:ev.actor,sub:localize(ev.sub)}:{actor:ev.actor,action:localize(ev.action)});
  if(ev.op==='i'&&m&&m.r&&m.r.status!=='applied'&&ev.fp){const sub2=await remapSub(ev.actor,ev.sub,ev.fp);if(sub2)m=await eng('i',{actor:ev.actor,sub:sub2})}
  if(m&&!m.error)takeView(m);
  if(m&&m.r&&m.r.status!=='applied'&&window.__mpLog!==false)console.warn('Room move',ev.seq,'not applied:',m.r.rejection?.message||m.r.status);
 }finally{BUSY--}}

async function propose(level,player){const m=await eng('propose',{level,player});if(m.thinkMs!=null&&player===OP)PERF.mark('ai',m.thinkMs,ENG.mode);if(m.error)throw new Error(m.error);return m.p}
async function opView(){const m=await eng('opview',{player:OP});if(!m.error&&m.opv)notePfx(m.opv.viewerInteraction);return m.error?null:m.opv}
const SOFT=2500;
async function aiFallback(){const s1=await opView();const v1=s1?.viewerInteraction,op=v1?.opportunities?.[0];if(!op)return false;
 if(op.response.type==='exactChoices'){const pc=op.response.data.choices.find(c=>surf(c,'action')[0]?.code==='passPriority');if(pc){const r=await doI(OP,{interactionId:op.interactionId,response:{type:'choose',data:{choiceId:pc.id}}});if(r?.status==='applied'){lastEv=r.result?.events||[];return true}}}
 if(v1.availability?.type==='progressAvailable'){const r=await doI(OP,v1.availability.data.witness);if(r?.status==='applied'){lastEv=r.result?.events||[];return true}}
 return false}
function snap(){}
let lastRender=0,lastTurnKey='';
function refresh(){const t0=performance.now();try{refresh0()}finally{PERF.mark('draw',performance.now()-t0)}}
function refresh0(){
 clearTimeout(timer);if(!SNAP)return;
 if(window.MP_ROOM&&MP_WAIT){hudWait();return}
 try{learnDungeons()}catch{}
 const before=G&&!LOOP?captureRects():{};
 snap();build();
 if(G.waiting_for.type!=='DeclareAttackers'&&G.waiting_for.type!=='DeclareBlockers'){RL=null;S.mode=''}
 if(!['select','sequence'].includes(VI?.waitingForKind?.code))PK=null;
 const quiet=!!LOOP||PASS?.mode==='hard'||SPEED===0;
 const now=performance.now();
 if(LOOP)loopFrame();else{loopFrame();render();lastRender=now;animateDiff(before,quiet)}
 lifeFx();comboWatch();try{outWatch()}catch{}
 const tk=G.turn_number+'|'+G.active_player;if(tk!==lastTurnKey&&!S.over){if(lastTurnKey&&!(window.MP_SOLO&&G.active_player!==ME))turnBanner(G.active_player===ME?'Your turn':oppTurn(1),G.active_player!==ME);lastTurnKey=tk}
 if(S.over){hud();marks();$('endT').textContent=G.waiting_for.data?.winner===ME?'Victory':G.waiting_for.data?.winner==null?'Draw':'Defeat';if(window.MP_ENDHTML)$('endS').innerHTML=window.MP_ENDHTML;else $('endS').textContent=`Round ${S.turn}`;$('end').classList.add('show');return}
 if(LOOPASK&&isMine()){marks();return}LOOPASK=false;
 if(BUSY){hud();marks();return}
 if(isMine()){
  const pc=passChoice(),t=G.waiting_for.type,op=opps()[0];
  if(LOOP){timer=setTimeout(runLoop,20);return}
  if(op&&t==='ChooseManaColor'&&G.pending_cast){const R=op.response,ex=R.type==='exactChoices',c=pickManaColour(ex?R.data.choices:R.data.candidates||[]);
   if(c){const T=R.data?.spec?.type;timer=setTimeout(()=>ex?choose(c,true):submit(T==='manaGroups'?{type:'manaGroups',data:{choiceIds:[c.id],count:1}}:{type:T,data:{choiceIds:[c.id]}}),0);return}}
  if(op&&t==='ManaSourceSelection'&&op.response.type==='exactChoices'&&!(G.waiting_for.data?.options||[]).some(o=>o&&o.penalty)){const ms=op.response.data.choices.filter(c=>surf(c,'action')[0]?.code==='activateManaSource');if(ms.length&&new Set(ms.map(c=>objRef(c)?.name)).size===1){timer=setTimeout(()=>choose(ms[0],true),0);return}}
  if(op&&t==='OrderTriggers'&&op.response.type==='schema'){const ids=trigOrder(op.response.data.candidates);if(ids){timer=setTimeout(()=>submit({type:'sequence',data:{choiceIds:ids}}),0);return}}
  if(op&&t==='OptionalEffectChoice'){const k=ctxName(),costs=/\bpay\b|\bsacrifice\b|\bdiscard\b/i.test(G.waiting_for.data?.description||''),a=k&&YIELD[k]&&!(costs&&YIELD[k]==='true')&&YIELD[k];if(a){const c=op.response.data.choices.find(c=>surf(c,'value').some(v=>v.role==='accept'&&v.value===a));if(c){toast(k+': answered '+(a==='true'?'yes':'no')+' from your saved answer');timer=setTimeout(()=>choose(c,true),40);return}}}
  if(op&&t==='ManaPayment'&&PAYHOLD!==VER&&G.pending_cast?.payment_mode?.type!=='Manual'&&!window.MP_ROOM){timer=setTimeout(autoPay,0);return}
  if(op&&op.response.type==='schema'){const sp=op.response.data.spec,cs=op.response.data.candidates,mx=sp.data?.constraint?.data?.max,mn=sp.data?.constraint?.data?.min;
   if(sp.type==='select'&&mx===0){timer=setTimeout(()=>submit({type:'select',data:{choiceIds:[]}}),0);return}
   if(sp.type==='select'&&mn!=null&&mn>=cs.length&&cs.length&&!(t==='DigChoice'&&G.waiting_for.data?.kept_destination==='Library'&&cs.length>1)){timer=setTimeout(()=>submit({type:'select',data:{choiceIds:cs.map(c=>c.id)}}),0);return}
   if(sp.type==='sequence'&&cs.length===1&&sp.data.min>=1){timer=setTimeout(()=>submit({type:'sequence',data:{choiceIds:[cs[0].id]}}),0);return}}
  if(op&&op.response.type==='exactChoices'&&t!=='Priority'&&op.response.data.choices.length===1){timer=setTimeout(()=>choose(op.response.data.choices[0],true),0);return}
  if(PASS&&PASS.turn===G.turn_number&&!(PASS.until!=null&&PASS.until<=4)&&t==='DeclareAttackers'&&G.active_player===ME&&op?.response?.data?.spec?.type==='relations'){timer=setTimeout(()=>submit({type:'relations',data:{relations:[]}}),0);return}
  if(pc&&t!=='ManaPayment'){
   if(PASS){if(G.turn_number!==PASS.turn||(PASS.until!=null&&phaseIx(G.phase)>=PASS.until))PASS=null;else if(PASS.mode==='soft'&&G.stack.length&&G.stack.at(-1).controller!==ME&&myPlays()){PASS=null;flash('Opponent acted, so passing stopped')}
    else{hudWait();timer=setTimeout(()=>{snap();if(isMine()&&passChoice())choose(passChoice(),true);else refresh()},60);return}}
   if(RA){const top=G.stack.at(-1),fresh=top&&top.controller!==ME&&!RA.ids.has(top.id);if(top&&!(fresh&&myPlays())){RA.ids.add(top.id);hudWait();timer=setTimeout(()=>{snap();const p=passChoice();if(isMine()&&p)choose(p,true);else refresh()},30+90*SPEED);return}if(fresh)flash('Opponent responded, so resolving stopped');RA=false}
   if(autoPass&&!(FC||fcHold)&&!mustStop()){hudWait();timer=setTimeout(()=>{snap();if(isMine()&&passChoice())choose(passChoice(),true);else refresh()},(G.stack.length?260:50)*Math.max(SPEED,.25));return}}
  hud();marks();applyRelClasses();return}
 hud();marks();
 if(window.MP_ROOM){
  if(window.MP_SOLO){if(G.active_player!==ME)$('b1').textContent='Skipping to your turn…';timer=setTimeout(goldfishStep,120);return}
  $('b1').textContent='Waiting for opponent…';$('b1').disabled=true;return}
 timer=setTimeout(aiStep,aiDelay())}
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
function aiDelay(){if(LOOP||PASS?.mode==='hard')return 0;const big=(lastEv||[]).some(e=>SHOW.has(e.type)||e.type==='ZoneChanged'&&['Battlefield','Graveyard','Stack'].includes(e.data?.to));return big?(G.stack.length?450:280)*SPEED:0}

let GF_SEQ=-1,GF_BUSY=false,GF_STUCK=false;
async function goldfishStep(){
 if(!window.MP_SOLO||GF_BUSY||BUSY||!SNAP||isMine()||G.waiting_for.type==='GameOver')return;
 const key=VER+'|'+MP_SEQ;if(GF_SEQ===key)return;
 GF_BUSY=true;GF_SEQ=key;
 try{
  if(await aiFallback()){GF_STUCK=false;return}
  let p=null;try{p=await propose('VeryEasy',OP)}catch(e){}
  if(p){await doA(OP,p.action);GF_STUCK=false;return}
  if(!GF_STUCK){GF_STUCK=true;toast('The goldfish is stuck on: '+G.waiting_for.type)}
 }finally{GF_BUSY=false}}
