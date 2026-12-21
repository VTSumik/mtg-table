'use strict';
let CB=null;const DC={0:[],1:[]},ANN=new Set();
const ckey=n=>String(n||'').split(' // ')[0].toLowerCase();
let CBW=null,CBQ=0;const CBP=new Map(),DCT={};
function loadCombos(){return new Promise(res=>{try{CB=null;if(CBW)CBW.terminate();const w=CBW=new Worker('/game/combo-worker.js?v=1');
 w.onmessage=e=>{const m=e.data;if('ready' in m){if(m.ready)CB={combos:{},cards:{},feats:{}};res(m.ready);return}const f=CBP.get(m.id);if(!f)return;CBP.delete(m.id);if(CB){Object.assign(CB.combos,m.combos);Object.assign(CB.cards,m.cards);Object.assign(CB.feats,m.feats)}f(m.idx)};
 w.onerror=()=>res(0);w.postMessage({load:new URL('/engine/combos.json',location.href).href})}catch{res(0)}})}
function dcSet(i,main,cmd){DC[i]=[];if(!CBW||!CB)return;const id=++CBQ;DCT[i]=id;CBP.set(id,idx=>{if(DCT[i]===id)DC[i]=idx});CBW.postMessage({id,main:[...(main||[])],cmd:[...(cmd||[])]})}
const comboNames=c=>c[1].map(k=>CB.cards[k]);
const comboText=c=>c[3].map(k=>CB.feats[k]).join(' · ');
function piecesWhere(g,p,withHand){const s=new Set();for(const o of Object.values(g.objects)){if(!o.name||o.name==='Hidden Card')continue;
 if((o.zone==='Battlefield'&&o.controller===p)||(o.zone==='Command'&&o.owner===p)||(withHand&&o.zone==='Hand'&&o.owner===p))s.add(ckey(o.name))}return s}
function comboWatch(){if(!CB)return;
 for(const p of [ME,...OPS]){if(!DC[p])continue;const on=piecesWhere(G,p,false);
  for(const ci of DC[p]){const c=CB.combos[ci];if(ANN.has(p+':'+c[0]))continue;if(c[1].every(k=>on.has(ckey(CB.cards[k])))){ANN.add(p+':'+c[0]);
}}}}
function completesHumanCombo(name,g){const key=ckey(name),on=piecesWhere(g,ME,false);
 return DC[ME].some(ci=>{const ks=CB.combos[ci][1].map(k=>ckey(CB.cards[k]));return ks.includes(key)&&ks.every(k=>k===key||on.has(k))})}
function counterFits(desc,topObj){desc=desc||'';if(!/counter target/i.test(desc)||/mana value/i.test(desc))return false;const ts=topObj?types(topObj):[];
 if(/counter target spell/i.test(desc))return true;if(/noncreature/i.test(desc))return!ts.includes('Creature');
 if(/instant or sorcery|instant, or sorcery/i.test(desc))return ts.includes('Instant')||ts.includes('Sorcery')||(/enchantment/i.test(desc)&&ts.includes('Enchantment'));
 if(/creature spell/i.test(desc))return ts.includes('Creature');return false}
async function aiSteer(who=OP){const wt=G.waiting_for.type,top=G.stack.at(-1);
 if(!/PayCost|Discard|Search|Dig|Tutor|Library/i.test(wt)&&!(CB&&DC[ME].length&&wt==='Priority'&&top&&top.controller===ME))return false;
 const s1=await opView(who);if(!s1)return false;
 const G1=s1.state.state,v1=s1.viewerInteraction;if(!(v1&&v1.canSubmit&&v1.authorizedSubmitters.includes(who)))return false;
 const op=v1.opportunities[0];if(!op)return false;const t=G1.waiting_for.type,o1=id=>G1.objects[id]||G1.objects[String(id)];
 const send=async resp=>{try{const r=await doI(who,{interactionId:op.interactionId,response:resp});if(r?.status==='applied'){lastEv=r.result?.events||[];return true}}catch{}return false};
 if(op.response.type==='schema'&&op.response.data.spec.type==='select'&&/PayCost|Discard/i.test(t)){const cs=op.response.data.candidates,need=G1.waiting_for.data?.count??op.response.data.spec.data?.constraint?.data?.max??1;
  const by={};cs.forEach(c=>{const r=objRef(c);const n=r?.name||'';(by[n]=by[n]||[]).push(c)});
  const groups=Object.values(by).sort((a,b)=>b.length-a.length);let pick=[];
  if(groups[0]&&groups[0].length>=need)pick=groups[0].slice(0,need);else{const lands=cs.filter(c=>{const r=objRef(c),o=r&&o1(+r.reference);return o&&types(o).includes('Land')});pick=[...lands,...cs.filter(c=>!lands.includes(c))].slice(0,need)}
  if(pick.length&&await send({type:'select',data:{choiceIds:pick.map(c=>c.id)}}))return true}
 if(CB&&DC[who]&&DC[who].length&&op.response.type==='schema'&&op.response.data.spec.type==='select'&&/Search|Dig|Tutor|Library/i.test(t)){
  const sp=op.response.data.spec.data,mx=sp.constraint?.data?.max??1,mn=sp.constraint?.data?.min??0;
  if(mx>=1&&mn<=1){const have=piecesWhere(G1,who,true),want=new Map();
   for(const ci of DC[who].slice(0,200)){const c=CB.combos[ci],ks=c[1].map(k=>ckey(CB.cards[k])),miss=ks.filter(k=>!have.has(k));
    if(miss.length===1)want.set(miss[0],(want.get(miss[0])||0)+10+c[5]/1000);else if(miss.length===2)miss.forEach(m=>want.set(m,(want.get(m)||0)+1))}
   let best=null,bs=0;for(const c of op.response.data.candidates){const r=objRef(c);if(!r)continue;const sc=want.get(ckey(r.name))||0;if(sc>bs){bs=sc;best=c}}
   if(best&&await send({type:'select',data:{choiceIds:[best.id]}}))return true}}
 if(CB&&DC[ME].length&&t==='Priority'&&op.response.type==='exactChoices'&&G1.stack.length){const top=G1.stack.at(-1);
  if(top.controller===ME&&top.kind?.type==='Spell'){const so=o1(top.id);
   if(so&&so.name&&completesHumanCombo(so.name,G1)){const c=op.response.data.choices.find(ch=>{if(surf(ch,'action')[0]?.code!=='castSpell'||surf(ch,'value').some(v=>v.value==='manual'))return false;
     const r=objRef(ch),ob=r&&o1(+r.reference);return ob&&(ob.abilities||[]).some(ab=>ab.effect?.type==='Counter'&&counterFits(ab.description,so))});
    if(c&&await send({type:'choose',data:{choiceId:c.id}})){flash(`Opponent responds to your combo piece`);return true}}}}
 return false}
function showCombos(){if(!CB){toast('Combo data arrives with the next weekly build');return}
 const on=piecesWhere(G,ME,true),list=DC[ME];
 openView('Combos in your deck',`${list.length} found · data from Commander Spellbook`,[],[btn('Done',closeView,'go')],'zone');
 const R=$('viewRow');R.innerHTML=`<div class="cbl">${list.length?list.map(ci=>{const c=CB.combos[ci],ns=comboNames(c),have=ns.filter(n=>on.has(ckey(n))).length;
  return `<div class="cb${have===ns.length?' ready':''}"><b>${ns.map(n=>`<span class="${on.has(ckey(n))?'h':''}">${esc(n)}</span>`).join(' + ')}</b><small>${esc(comboText(c))}${c[4].length?' · also needs '+esc(c[4].map(k=>CB.tpls[k].toLowerCase()).join(', ')):''} · <a href="https://commanderspellbook.com/combo/${esc(c[0])}/" target="_blank" rel="noopener">how it works</a></small></div>`}).join(''):'<p class="vempty">No known combos — this deck may win another way</p>'}</div>`}
let stuck=0;
let AIBUSY=false,AIPASS='';const AIPS=new Set();
function aiSig(who=OP){try{if(!G||G.waiting_for.type!=='Priority'||!G.stack||!G.stack.length)return '';const top=G.stack.at(-1),o=obj(top.source_id??top.id),pl=G.players.find(x=>x.id===who)||G.players[who];if(!pl)return '';
 const life=pl.life>10?'hi':pl.life,open=(G.battlefield||[]).filter(id=>{const b=G.objects[id]||G.objects[String(id)];return b&&b.controller===who&&!b.tapped}).length,pool=pl.mana_pool?.mana?.length||0;
 return [who,G.turn_number,top.controller,o?.name||top.source_id||'',(pl.hand||[]).length,(pl.hand||[]).join(','),open,pool,life].join('|')}catch{return ''}}
function aiSeat(){if(OPS.length<2)return OP;const wd=G.waiting_for&&G.waiting_for.data,wp=wd&&typeof wd.player==='number'?wd.player:null;if(wp!=null&&wp!==ME)return wp;const a=(VI&&VI.authorizedSubmitters||[]).find(x=>x!==ME);if(a!=null)return a;if(typeof G.priority_player==='number'&&G.priority_player!==ME)return G.priority_player;return OP}
async function aiStep(){
 if(window.MP_ROOM)return;
 if(window.Entrance&&Entrance.gliding&&Entrance.gliding())return;
 if(AIBUSY||BUSY||!SNAP)return;if(isMine()||G.waiting_for.type==='GameOver')return refresh();
 AIBUSY=true;let soft=0;
 try{
  const who=aiSeat(),sig=aiSig(who);
  if(sig&&(AIPASS===sig||AIPS.has(sig))){let r0=null;try{r0=await doA(who,{type:'PassPriority'})}catch{}if(r0?.status==='applied'){lastEv=r0.result?.events||[];stuck=0;return}AIPASS='';AIPS.delete(sig)}
  if(await aiSteer(who)){stuck=0;AIPASS='';return}
  soft=setTimeout(()=>{if(!isMine())$('b1').textContent=thinkLabel()},SOFT);
  let p=null;try{p=await propose(AI,who)}catch(e){toast('AI error: '+(e.message||e))}
  clearTimeout(soft);
  if(!p){if(await aiFallback(who)){stuck=0;return}if(++stuck>8){toast('Engine is waiting on something neither side can answer ('+G.waiting_for.type+').');stuck=0}return}
  stuck=0;AIPASS=sig&&p.action&&p.action.type==='PassPriority'&&(p.actor??who)===who?sig:'';if(AIPASS){if(AIPS.size>80)AIPS.clear();AIPS.add(AIPASS)}let r=null;try{r=await doA(p.actor??who,p.action)}catch(e){r={status:'error',rejection:{message:String(e.message||e)}}}
  if(r?.status!=='applied'){if(!(await aiFallback(who)))toast('AI move rejected'+(r?.rejection?.message?': '+r.rejection.message:''))}else lastEv=r.result?.events||[]
 }finally{clearTimeout(soft);AIBUSY=false;refresh()}}
