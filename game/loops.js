'use strict';
const HIST=[];let LOOPK=0,LOOP=null,LOOPHOLD=null,LOOPASKH=false;
function sigC(c){return c?c.surfaces.map(x=>x.type==='action'?x.data.code:x.type==='object'?'o:'+x.data.name:x.type==='player'?'p:'+(x.data.seat===ME?'me':'op'):x.type==='value'?'v:'+x.data.role+'='+x.data.value:x.type==='mana'?'m:'+x.data.symbols.join(''):'').filter(Boolean).join('|'):''}
const normSig=c=>sigC(c).replace(/\|?v:triggerIndex=\d+/g,'').replace(/paymentMode=autoExceptSacrificialMana/,'paymentMode=auto');
function handSig(){const P=G.players.find(x=>x.id===ME)||G.players[ME];return (P?.hand||[]).map(id=>obj(id)?.name||'?').sort().join('|')}
function boardSig(){return G.battlefield.map(obj).filter(o=>o&&o.controller===ME&&!o.is_token).map(o=>o.name).sort().join('|')}
function copyRank(list,c){const r=objRef(c);if(!r)return 0;const k=normSig(c);return Math.max(0,list.filter(x=>normSig(x)===k).map(x=>+(objRef(x)?.reference??0)).sort((a,b)=>b-a).indexOf(+r.reference))}
const ACT=/^(castSpell|activateAbility|playLand)/;
function stepOf(sub){if(!G)return null;const t=G.waiting_for.type;if(ENGINE_LOOP.includes(t))return null;
 const op=opps().find(o=>o.interactionId===sub.interactionId)||opps()[0];if(!op)return null;
 const R=sub.response,list=op.response.type==='exactChoices'?op.response.data.choices:op.response.data.candidates||[],byId=id=>list.find(c=>c.id===id);
 const base={t,d:G.stack.length,tn:G.turn_number,ph:G.phase,b:boardSig(),hs:handSig()};let k,ids=[],v;
 if(R.type==='choose'){k='choose';ids=[R.data.choiceId]}
 else if(R.type==='select'||R.type==='sequence'){k=R.type;ids=R.data.choiceIds||[]}
 else if(R.type==='manaGroups'){k='mana';ids=R.data.choiceIds||[]}
 else if(R.type==='number'){k='number';v=R.data.value}
 else if(R.type==='text'){k='text';v=R.data.values}
 else if(R.type==='relations'){k='rel';v=(R.data.relations||[]).length}
 else return null;
 const picks=ids.map(byId).filter(Boolean);
 const hid=picks.map(c=>objRef(c)?.zone==='library'?1:0);
 const pay=t==='ManaPayment'||t==='ManaSourceSelection'||(t==='ChooseManaColor'&&!!G.pending_cast);
 return{...base,pay:pay?1:undefined,k,s:picks.map(normSig),r:picks.map(c=>copyRank(list,c)),h:hid.some(x=>x)?hid:undefined,v,act:picks.some(c=>ACT.test(normSig(c)))?1:0}}
const stepKey=s=>[s.t,s.k,s.s.map((x,i)=>s.h&&s.h[i]?x.replace(/o:[^|]*/g,'o:*'):x).join(','),JSON.stringify(s.v??''),s.d].join('#');
function pushStep(st){st.key=stepKey(st);HIST.push(st);if(HIST.length>300)HIST.shift();if(st.t!=='OrderTriggers'&&!st.pay)findLoop()}
const seqH=()=>HIST.filter(x=>x.t!=='OrderTriggers'&&!x.pay);
function findLoop(){LOOPK=0;const H=seqH(),n=H.length;
 for(let k=2;k<=40&&2*k<=n;k++){let ok=true;for(let i=1;i<=k;i++)if(H[n-i].key!==H[n-i-k].key){ok=false;break}if(!ok)continue;
  const two=H.slice(-2*k);if(!two.every(x=>x.tn===two[0].tn&&x.ph===two[0].ph))continue;
  if(!H.slice(-k).some(x=>x.act))continue;
  if(H[n-k].b!==H[n-2*k].b||H[n-k].hs!==H[n-2*k].hs)continue;
  LOOPK=k;break}
 drawLoopBtn()}
const trigNames=cs=>cs.map(c=>objRef(c)?.name||choiceLabel(c));
const trigKey=cs=>trigNames(cs).slice().sort().join(' + ');
function orderBy(cs,names){const left=[...cs],out=[];for(const n of names){const i=left.findIndex(c=>(objRef(c)?.name||choiceLabel(c))===n);if(i>=0)out.push(left.splice(i,1)[0].id)}return[...out,...left.map(c=>c.id)]}
const trigFull=cs=>cs.map(c=>{const t=G?.waiting_for?.data?.triggers?.[+surf(c,'value')[0]?.value];return(objRef(c)?.name||choiceLabel(c))+'|'+(t?.description||'')});
function trigOrder(cs){const saved=ORD[trigKey(cs)],same=new Set(trigFull(cs)).size<2;
 if(same)return cs.map(c=>c.id);
 if(FC)return null;
 if(saved&&ORDMODE!=='ask'&&new Set(trigNames(cs)).size===cs.length){flash('Your saved trigger order');return orderBy(cs,saved)}
 if(ORDMODE==='auto')return cs.map(c=>c.id);
 return null}
function rememberOrder(cs,ids){if(ORDMODE==='auto'||new Set(trigNames(cs)).size<cs.length)return;ORD[trigKey(cs)]=ids.map(id=>cs.find(c=>c.id===id)).filter(Boolean).map(c=>objRef(c)?.name||choiceLabel(c));save()}
const loopSteps=()=>seqH().slice(-LOOPK).map(({b,key,...x})=>x);
function loopOrders(){const o={...ORD};for(const x of HIST.slice(-6*Math.max(LOOPK,1)))if(x.t==='OrderTriggers'){const names=x.s.map(g=>(g.match(/o:([^|]*)/)||[])[1]||g);o[names.slice().sort().join(' + ')]=names}return o}
const LOOPROWS=[
 ['Opponent life',()=>G.players.find(p=>p.id===OP)?.life],['Your life',()=>G.players.find(p=>p.id===ME)?.life],
 ['Energy',()=>G.players.find(p=>p.id===ME)?.energy],['Opponent poison',()=>G.players.find(p=>p.id===OP)?.poison_counters],
 ['Spells this turn',()=>G.spells_cast_this_turn],['Your tokens',()=>G.battlefield.filter(id=>{const o=G.objects[id];return o&&o.is_token&&o.controller===ME}).length],
 ['Cards in your library',()=>{const l=G.players.find(p=>p.id===ME)?.library;return Array.isArray(l)?l.length:l}],
 ['Opponent library',()=>{const l=G.players.find(p=>p.id===OP)?.library;return Array.isArray(l)?l.length:l}]];
function loopFrame(){let P_=$('loopP');
 if(!LOOP){if(P_&&P_.classList.contains('show')){P_.classList.remove('show');document.body.classList.remove('looping')}return}
 if(!P_){P_=document.createElement('div');P_.id='loopP';P_.setAttribute('role','status');document.body.append(P_)}
 const vals=LOOPROWS.map(([n,f])=>{try{return f()}catch{return undefined}});
 if(!LOOP.base)LOOP.base=vals.slice();
 if(!P_.classList.contains('show')){P_.innerHTML=`<div class="lpH"><span class="lbl">Looping</span><b id="lpR"></b></div><div class="lpRows" id="lpRows"></div><button class="btn" id="lpStop">Stop loop</button>`;
  $('lpStop').onclick=requestStop;P_.classList.add('show');document.body.classList.add('looping')}
 {const s_=$('lpStop');if(s_)s_.textContent=LOOP.finishing?'Finishing this round… tap to stop now':'Stop loop'}
 const of=LOOP.max<1e8?' of '+LOOP.max:'';tickNum($('lpR'),LOOP.iter,x=>`Round ${x}${of}`);
 const rows=$('lpRows');LOOPROWS.forEach(([n],k)=>{const v=vals[k],b=LOOP.base[k];if(typeof v!=='number'||v===b)return;
  let r=rows.querySelector(`[data-k="${k}"]`);if(!r){r=document.createElement('div');r.className='lpRow';r.dataset.k=k;r.innerHTML=`<span>${n}</span><span class="d"></span><b></b>`;rows.append(r)}
  tickNum(r.querySelector('b'),v);const d=v-b;r.querySelector('.d').textContent=(d>0?'+':'')+d;r.classList.toggle('up',d>0)});
 tickNum($('spotRing')?.querySelector('b'),P[S.spot]?.life);tickNum($('mLife'),P.me?.life);
 for(const o of OPPS){const r=document.querySelector(`#seats [data-seat="${o}"] .ring b`);if(r)tickNum(r,P[o].life)}
 counters($('oPlate'),S.spot==='me'?ME:OP);counters($('mMed'),ME)}
function drawLoopBtn(){const b=$('lp');
 if(!LOOP&&LOOPHOLD){b.style.display='';untick(b);b.textContent='■ Stop loop · paused for your choice';b.onclick=()=>{LOOPHOLD=null;stopLoop('Loop stopped')};return}
 if(LOOP){b.style.display='';const mx=LOOP.max<1e8?' / '+LOOP.max:'';tickNum(b,LOOP.iter,x=>`■ ${LOOP?.finishing?'Finishing round':'Stop loop'} · ${x}${mx}`);b.onclick=requestStop}
 else{untick(b);if(LOOPK){b.style.display='';b.textContent='⟳ Repeat loop';b.onclick=askLoop}else b.style.display='none'}}
let LOOPASK=false;
function askLoop(){clearTimeout(timer);LOOPASK=true;closeUI();const go=n=>()=>{LOOPASK=false;LOOP={orders:loopOrders(),steps:loopSteps(),i:0,iter:0,max:n,miss:0,askHidden:LOOPASKH,ooo:[]};closeUI();drawLoopBtn();refresh()};
 setStatus('Repeat this loop',`${LOOPK} actions per loop, copied from what you just did twice`);$('b1').style.display='none';
 if(loopSteps().some(x=>x.h)){const hb=btn('',()=>{LOOPASKH=!LOOPASKH;lab()},'dec sm'),lab=()=>{hb.textContent=LOOPASKH?'Scry and surveil: ask me each round':'Scry and surveil: repeat my pick'};lab();$('pb').append(hb)}
 [['× 10',10],['× 50',50],['× 100',100],['Until I stop',1e9]].forEach(([l,n])=>$('pb').append(btn(l,go(n),'mega sm')));$('pb').append(btn('Cancel',()=>{LOOPASK=false;refresh()},'dec'))}
function stopLoop(msg,silent){LOOPEND=performance.now();LOOPHOLD=null;if(silent){LOOP=null;LOOPK=0;HIST.length=0;drawLoopBtn();return}LOOP=null;LOOPK=0;HIST.length=0;drawLoopBtn();if(msg)toast(msg);else flash('Loop done');refresh()}
function applyStep(st,op){if(G.waiting_for.type!==st.t)return false;
 const list=op.response.type==='exactChoices'?op.response.data.choices:op.response.data.candidates,used=[];
 const find=sg=>list.find(c=>!used.includes(c.id)&&sigC(c)===sg);
 if(st.k==='choose'){const c=find(st.s[0]);if(!c)return false;submit({type:'choose',data:{choiceId:c.id}});return true}
 if(st.k==='number'){const d=op.response.data.spec.data;submit({type:'number',data:{value:Math.max(d.min,Math.min(d.max,st.v))}});return true}
 if(['select','sequence','mana'].includes(st.k)){for(const sg of st.s){const c=find(sg);if(!c)return false;used.push(c.id)}
  submit(st.k==='mana'?{type:'manaGroups',data:{choiceIds:used,count:1}}:{type:st.k,data:{choiceIds:used}});return true}
 return false}
const ENGINE_LOOP=['LoopShortcut','RespondToShortcut','PayAmountChoice'];
function whyBlocked(at){const st=LOOP.steps[at??LOOP.i],n=LOOP.iter,after=`Loop ended after ${n} round${n===1?'':'s'}: `,sg=st?.s?.[0]||'',nm=(sg.match(/o:([^|]+)/)||[])[1];
 if(nm&&/^(activateAbility|castSpell|playLand)/.test(sg)){const where=/^activateAbility/.test(sg)?'bf':'hand',here=Object.values(G.objects||{}).some(o=>o&&o.name===nm&&o.controller===ME&&(where==='bf'?G.battlefield.includes(o.id):G.players.find(p=>p.id===ME)?.hand?.includes(o.id)));
  if(/^activateAbility/.test(sg))return after+(here?`${nm}'s ability can't be paid for anymore`:`${nm} isn't on the battlefield anymore`);
  if(/^castSpell/.test(sg))return after+(here?`${nm} can't be paid for anymore`:`${nm} isn't in your hand anymore`);}
 if(nm)return after+`${nm} isn't a choice anymore`;
 return `Loop stopped: step ${(at??LOOP.i)+1} of ${LOOP.steps.length} isn't possible anymore`}
async function requestStop(){if(!LOOP)return;
 if(!LOOP.finishing&&LOOP.i!==0){LOOP.finishing=true;LOOP.max=LOOP.iter+1;drawLoopBtn();loopFrame();return}
 if(LOOP.i===0)return stopLoop('Loop stopped');
 const end=async()=>{if(BUSY){setTimeout(end,40);return}let m=null;BUSY++;try{m=await eng('rollback',{})}catch(e){}finally{BUSY--}
  if(m&&!m.error)takeView(m);stopLoop(m&&m.rolledBack?'Loop stopped — the unfinished round was undone':'Loop stopped')};
 LOOP.stopNow=true;end()}
async function runLoop(){if(!LOOP||BUSY)return;if(!isMine())return refresh();
 if(G.waiting_for.type==='LoopShortcut'){submit({type:'shortcut',data:{decision:{type:'decline'},pins:[]}});return}
 if(ENGINE_LOOP.includes(G.waiting_for.type)){stopLoop(null,true);return refresh()}
 if(LOOP.stopNow)return;if(LOOP.iter>=LOOP.max&&LOOP.i===0)return stopLoop(null);
 BUSY++;let m;try{m=await eng('loop',{steps:LOOP.steps,i:LOOP.i,miss:LOOP.miss,maxIter:Math.max(1,LOOP.max-LOOP.iter),level:AI,opp:OP,budget:LOOP.iter||LOOP.i?900:300,ooo:LOOP.ooo||[],askHidden:!!LOOP.askHidden,ckHeld:!!LOOP.ckHeld,view:!LOOP.iter&&!LOOP.i,autoOrder:true,orders:LOOP.orders||ORD,yields:YIELD,declineEngine:true,paid:LOOP.paid||[]})}finally{BUSY--}
 if(m.error){stopLoop('Loop stopped: '+m.error);return}
 if(m.view)takeView(m);if(m.loopMs!=null)PERF.mark('loop',m.loopMs);if(window.__engLog)console.log('LOOPTRACE',m.stop,(m.trace||[]).join(' '));
 if(!LOOP||LOOP.stopNow)return refresh();
 const undone=m.rolledBack?' The unfinished round was undone.':'';
 LOOP.i=m.i;LOOP.miss=m.miss;LOOP.iter+=m.iter;LOOP.paid=m.paid;LOOP.ooo=m.ooo||[];LOOP.ckHeld=!!m.ckHeld;drawLoopBtn();
 if(m.stop==='ask'){LOOP.ckHeld=false;LOOPHOLD=LOOP;LOOP=null;drawLoopBtn();flash('Loop paused for your choice. It carries on once you answer');return refresh()}
 if(!m.stop&&!m.view){loopFrame();clearTimeout(timer);timer=setTimeout(runLoop,0);return}
 if(m.stop==='finished')return stopLoop(LOOP.finishing?`Loop stopped after ${LOOP.iter} round${LOOP.iter===1?'':'s'}`:null);
 if(m.stop==='engine-loop'){stopLoop('Loop paused: the opponent has a decision to make.');return}
 if(m.stop==='over'){LOOP=null;drawLoopBtn();return refresh()}
 if(m.stop==='blocked'||m.stop==='nothing')return stopLoop(whyBlocked(m.blockedAt)+(m.rolledBack?'. The unfinished round was undone.':''));
 if(m.stop==='opponent'){stopLoop(`Loop paused: your opponent ${m.responded||'responded'} — your move. Nothing was undone.`);return}
 if(m.stop==='waiting'){stopLoop('Loop paused: the opponent has a decision to make.'+undone);return}
 if(m.stop==='pay'){stopLoop((m.payWhy?`Loop paused: ${m.payWhy}.`:'Loop paused: choose how to pay for this one.')+undone);return}
 if(m.stop==='library'){stopLoop('Loop paused: your library is empty — another draw would lose the game.'+undone);return}
 refresh()}

