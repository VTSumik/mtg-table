'use strict';
let byRef={},picked=[],rel={},PK=null,RL=null,PROMPT=null,VIEWMODE=null;
const surf=(c,t)=>c.surfaces.filter(s=>s.type===t).map(s=>s.data);
const objRef=c=>surf(c,'object')[0];
const opps=()=>VI?.opportunities||[];
const plName=seat=>+seat===ME?'You':(P[KEY(+seat)]?.name||'Opponent');
const plTag=seat=>`<i class="pld" style="--pc:${P[KEY(+seat)]?.rc||'#b9a3d6'}"></i><span>${esc(plName(seat))}</span>`;
const isMine=()=>!!(VI&&VI.canSubmit&&VI.authorizedSubmitters.includes(ME));
function symHTML(mc){const t=costStr(mc);if(!t)return'{0}';const m=t.match(/^\d+/),rest=m?t.slice(m[0].length):t;return(m?`<i class="ms ms-${m[0]} ms-cost sy"></i>`:'')+[...rest].map(ch=>`<i class="ms ms-${manaCls(ch)} ms-cost sy"></i>`).join('')}
function qty(q){return q?.type==='Fixed'?q.value:q?.value??'X'}
function costText(c){if(!c)return'';switch(c.type){case'Mana':return symHTML(c.cost);case'Waterbend':return'Waterbend '+symHTML(c.cost);case'Tap':return'<i class="ms ms-tap ms-cost sy"></i>';case'Untap':return'<i class="ms ms-untap ms-cost sy"></i>';
 case'PayLife':return`Pay ${qty(c.amount)} life`;case'PayEnergy':return`Pay ${qty(c.amount)} energy`;case'Loyalty':return(c.amount>0?'+':'')+c.amount;
 case'Sacrifice':{const n=c.count??1,t=c.target||c.filter;return t?.type==='SelfRef'?'Sacrifice this':`Sacrifice ${n>1?n+' ':'a'} ${human((t?.type_filters||[]).filter(x=>typeof x==='string').join(' ')||'permanent').toLowerCase()}`}
 case'Discard':return`Discard ${qty(c.count)} card${qty(c.count)==1?'':'s'}`;case'Exile':return`Exile ${c.count} card${c.count==1?'':'s'}${c.zone?' from your '+String(c.zone).toLowerCase():''}`;
 case'ReturnToHand':return`Return ${c.count} to hand`;case'Mill':return`Mill ${c.count}`;case'RemoveCounter':return`Remove ${c.count} counter${c.count==1?'':'s'}`;case'Exert':return'Exert';
 case'Composite':return(c.costs||[]).map(costText).join(', ');case'OneOf':return(c.costs||[]).map(costText).join(' or ');case'Unimplemented':return esc(c.description||'?');default:return human(c.type)}}
function optCostInfo(){const w=G.waiting_for;if(w.type!=='OptionalCostChoice')return null;const d=w.data||{},pc=d.pending_cast||{},src=obj(pc.card_id??pc.ability?.source_id);
 let kind=d.origin&&d.origin!=='Other'?d.origin:'';if(!kind&&src){const ks=(src.keywords||[]).map(k=>typeof k==='string'?k:Object.keys(k)[0]);kind=['Buyback','Kicker','Multikicker','Entwine','Bargain','Casualty','Replicate','Conspire','Gift','Squad','Offspring'].find(k=>ks.includes(k))||''}
 const ac=d.cost||{},costs=ac.type==='Optional'||ac.type==='Required'?[ac.data?.cost??ac.data]:(ac.data?.costs??ac.data??[]);return{kind,costs:Array.isArray(costs)?costs:[costs],src}}
const CASTV={Normal:'Cast normally',Flashback:'Flashback',Escape:'Escape (exile other cards from graveyard)',Harmonize:'Harmonize',Jumpstart:'Jump-start',Retrace:'Retrace',Disturb:'Disturb',Unearth:'Unearth',Embalm:'Embalm',Eternalize:'Eternalize',Overload:'Overload',Evoke:'Evoke',Dash:'Dash',Blitz:'Blitz',Madness:'Madness',Miracle:'Miracle',Prowl:'Prowl',Spectacle:'Spectacle',Surge:'Surge',Emerge:'Emerge',Foretell:'Foretell',Plot:'Plot',Adventure:'Adventure',Bestow:'Bestow',Morph:'Face down',Disguise:'Disguise',Mutate:'Mutate',Sneak:'Sneak',Warp:'Warp',Freerunning:'Freerunning',Impending:'Impending'};
const PTITLE={ChooseOneOfBranch:'Choose one',ReplacementChoice:'Use this effect?',DiscardToHandSize:'Discard down to your hand size',TargetSelection:'Choose a target',TriggerTargetSelection:'Choose a target',PayCost:'Pay the cost',SearchChoice:'Search your library',EffectZoneChoice:'Choose for this effect',ChooseXValue:'Choose a value for X',OptionalEffectChoice:'Use this effect?',OptionalCostChoice:'Pay the extra cost?'};
const capFirst=s=>{s=String(s||'');return s?s[0].toUpperCase()+s.slice(1):s};
function optTexts(){const wd=G.waiting_for.data;if(!wd||typeof wd!=='object')return null;const pick=a=>Array.isArray(a)&&a.length?a.map(x=>typeof x==='string'?x:x&&typeof x==='object'?(x.description||x.name||x.label||x.text||x.source_name||''):''):null;
 for(const k of Object.keys(wd))if(/descriptions$/i.test(k)){const r=pick(wd[k]);if(r&&r.some(Boolean))return r}
 for(const k of['branches','options','modes','choices','effects']){const r=pick(wd[k]);if(r&&r.some(Boolean))return r}return null}
function optTarget(){const pt=G.waiting_for.data?.parent_targets;if(!Array.isArray(pt)||pt.length!==1)return'';const t=pt[0];if(t&&t.Object!=null){const o=obj(t.Object);return o&&!hiddenO(o)?o.name:''}if(t&&t.Player!=null)return plName(t.Player);return''}
function optLabel(i){const ts=optTexts(),d=ts&&ts[i];if(!d)return'';const tg=d.split(/\s+/).length<=2?optTarget():'';return esc(capFirst(d.replace(/~/g,ctxName()||'this')))+(tg?' '+esc(tg==='You'?'you':tg):'')}
function promptTitle(t){if(t==='ChooseOneOfBranch'){const ts=optTexts();if(ts&&ts.length>=2&&ts.length<=3&&ts.every(d=>d&&d.split(/\s+/).length<=3))return esc(capFirst(ts.join(' or ')))+'?'}return PTITLE[t]||human(t)}
function choiceLabel(c,withObj){
 {const oc=optCostInfo(),pv=surf(c,'value').find(v=>v.role==='pay');if(oc&&pv){const i=+pv.value,k=oc.kind||'extra cost';return i<oc.costs.length?`Pay ${k.toLowerCase()} — ${costText(oc.costs[i])}`:`Don't pay ${k.toLowerCase()}`}}
 const a=surf(c,'action')[0],vals=surf(c,'value'),mana=surf(c,'mana')[0],pl=surf(c,'player')[0],ob=objRef(c);let t='';
 {const wd=G.waiting_for.data,rv=vals.find(v=>v.role==='roomIndex'),dv=vals.find(v=>v.role==='dungeon');
  if(rv){const r=(wd?.options||[]).find(o=>String(o.index)===String(rv.value));return r?`<b>${esc(r.name)}</b>${r.text?' — '+esc(r.text):''}`:'Room '+rv.value}
  if(dv){const d=(wd?.options||[]).find(o=>String(o.dungeon).toLowerCase()===String(dv.value).toLowerCase());return esc(d?.name||DNAME[dv.value[0].toUpperCase()+dv.value.slice(1)]||human(dv.value))}}
 if(G.waiting_for.type==='ReplacementChoice'){const ix=vals.find(v=>/index/i.test(v.role));const cd=G.waiting_for.data?.candidates||[];if(ix){const i=+ix.value;if(cd.length>1&&cd[i])return esc(cd[i].description||cd[i].source_name);if(cd.length===1)return i===0?'Yes — '+esc(cd[0].description||cd[0].source_name):'No';return i===0?'Yes':'No'}}
 if(a){t={passPriority:'Pass',playLand:'Play land',castSpell:'Cast',tapLandForMana:'Tap for mana',activateAbility:'Activate',cancelCast:'Cancel',mulliganDecision:'',decideOptionalEffect:'',tapForConvoke:'Convoke for',tapForImprovise:'Improvise for',untapLandForMana:'Untap',spendPoolMana:'Use floating mana'}[a.code]??(/^(choose|decide|select)/.test(a.code)&&vals.length?'':human(a.code))}
 for(const v of vals){if(v.role==='paymentMode')t+=v.value==='manual'?' (pay by hand)':'';else if(v.role==='mulligan')t=v.value==='mulligan'?'Mulligan':'Keep hand';else if(v.role==='accept')t=v.value==='true'?'Yes':'No';
  else if(v.role==='abilityIndex'&&ob){const o=obj(+ob.reference),ab=o?.abilities?.[+v.value];t=(ab?.description?esc(ab.description).replace(/~/g,esc(o.name.split(',')[0])):'Ability '+(+v.value+1))}else if(v.role==='mode')t=v.value;else if(v.role==='castingVariant'){t=CASTV[v.value]||human(v.value)}else if(v.role==='face'){if(v.value!=='Current')t+=(t?' · ':'')+human(v.value)+' face'}
  else if(/index$/i.test(v.role)||v.role==='modeIndex'||v.role==='triggerIndex'){if(!t&&/^(option|branch|choice|mode)index$/i.test(v.role))t=optLabel(+v.value)}else if(v.value==='true'||v.value==='false'){t+=(t?' ':'')+(v.value==='true'?'Yes':'No')}else t+=(t?' · ':'')+(/^\d+$/.test(v.value)?human(v.role)+' '+v.value:human(v.value))}
 if(mana)t=(t||'Pay')+' '+(mana.symbols.length?'':'generic')+mana.symbols.map(s=>`<i class="ms ms-${manaCls(s)} ms-cost sy"></i>`).join('');
 if(pl)t+=(t?' ':'')+plTag(pl.seat);
 if(ob&&(withObj||!t))t+=(t?' ':'')+esc(ob.name);if(t)return t;{const st=stkTgt(c);if(st)return esc((st.hid?'Hidden spell':st.name||'Ability')+(st.kind==='ab'?' ability':'')+' · '+whoLabel(st.ctrl)+(!st.hid&&typeof tgtLabel==='function'&&tgtLabel(st)?' › '+tgtLabel(st):''))}{const o=opps()[0],list=o?(o.response.type==='exactChoices'?o.response.data.choices:o.response.data.candidates)||[]:[],i=list.indexOf(c);return i>=0&&list.length>1?'Option '+(i+1):'Choose'}}
function ctxName(){const d=G.waiting_for.data;if(!d||typeof d!=='object')return'';let id=null;
 (function walk(x,depth){if(id!=null||!x||typeof x!=='object'||depth>3)return;for(const [k,v] of Object.entries(x)){if((k==='source_id'||k==='object_id'||k==='card_id')&&typeof v==='number'){id=v;return}walk(v,depth+1)}})(d,0);
 const o=id!=null&&obj(id);return o&&!hiddenO(o)?o.name:''}
const cardEl=ref=>{const c=S.cards.find(x=>x.oid===+ref);return c&&EL[c.id]&&EL[c.id].isConnected?EL[c.id]:SKE['s'+ref]};
function marks(){
 document.documentElement.classList.toggle('blkdrag',!!(RL&&RL.block&&G&&isMine()));
 document.querySelectorAll('.card.play,.card.pick,.card.sel,.sk.pick,.card.can,.card.bsel').forEach(e=>e.classList.remove('play','pick','sel','can','bsel'));
 byRef={};if(!isMine())return;const op=opps()[0];if(!op)return;
 const list=op.response.type==='exactChoices'?op.response.data.choices:op.response.data.candidates;
 for(const c of list){const r=objRef(c);if(!r)continue;(byRef[r.reference]=byRef[r.reference]||[]).push(c)}
 const prio=G.waiting_for.type==='Priority';
 for(const [ref,cs] of Object.entries(byRef)){const e=cardEl(ref);if(!e)continue;
  if(prio){if(cs.some(c=>{const a=surf(c,'action')[0]?.code;return a&&a!=='tapLandForMana'}))e.classList.add('play')}
  else if(RL){if(RL.edges.some(x=>x.sourceId===cs[0].id))e.classList.add(rel[cs[0].id]?'sel':'can');else if(RL.bsel){const eb=RL.edges.find(x=>x.sourceId===RL.bsel);if(eb&&cs.some(c=>eb.targetIds.includes(c.id)))e.classList.add('pick')}}
  else if(!PK||!PK.cands||PK.cands.some(x=>x.id===cs[0].id))e.classList.add(picked.includes(cs[0].id)?'sel':'pick')}
 if(RL&&RL.bsel){const c=RL.byId[RL.bsel];const r=c&&objRef(c);const e=r&&cardEl(r.reference);if(e)e.classList.add('bsel')}
 document.querySelectorAll('.pile.play').forEach(p=>p.classList.remove('play'));
 if(prio)for(const ref of Object.keys(byRef)){const c=S.cards.find(x=>x.oid===+ref);if(!c||!['gy','exile'].includes(c.zone)||!castable(+ref))continue;const z=pileEl(c.owner,c.zone);if(z)z.classList.add('play')}
 {const lp=pileEl('me','lib'),tv=lp&&lp.dataset.top,ok=!!(prio&&tv&&castable(+tv));if(lp)lp.classList.toggle('play',ok);const tc=$('topc');if(tc)tc.classList.toggle('play',ok)}}
function castable(id){return(byRef[id]||[]).some(c=>{const a=surf(c,'action')[0]?.code;return a&&a!=='tapLandForMana'&&a!=='passPriority'})}

async function submit(resp,interactionId){
 if(BUSY)return;if(G?.waiting_for.type==='OrderTriggers'&&resp.type==='sequence'){const o=opps()[0];if(o?.response.type==='schema')rememberOrder(o.response.data.candidates,resp.data.choiceIds)}const id=interactionId||opps()[0]?.interactionId;closeUI();
 let r;try{r=await doI(ME,{interactionId:id,response:resp})}catch(e){toast('Engine said no: '+(e.message||e));refresh();return}
 if(r&&r.status&&r.status!=='applied'){toast('Not accepted: '+(r.rejection?.message||JSON.stringify(r).slice(0,200)));try{takeView(await eng('view'))}catch(e){}}
 lastEv=r?.result?.events||[];refresh()}
const COLK={White:'w',Blue:'u',Black:'b',Red:'r',Green:'g',Colorless:'c'};
function colorLabel(k,name){return `<i class="ms ms-${k} ms-cost sy"></i> ${esc(name||MNAME[k]||'')}`}
let CNAMES=null;function cardNames(){if(!CNAMES)CNAMES=fetch(new URL('../engine/card-names.json',document.baseURI)).then(r=>r.json()).catch(()=>[]);return CNAMES}
function freeSpell(name){const d=INFO[name];if(!d||!/instant|sorcery/.test(d.k))return false;return !/[1-9WUBRGCSX]/i.test(String(d.c||'').replace(/[{}]/g,''))||/without paying (its|their) mana cost|rather than pay/i.test(d.x||'')}
function castAsk(c){if(surf(c,'action')[0]?.code!=='castSpell')return false;const r=objRef(c),name=r&&(r.name&&r.name!=='Hidden Card'?r.name:obj(+r.reference)?.name);if(!name)return false;
 return FC||fcHold||CASTCONF==='all'||(CASTCONF==='free'&&freeSpell(name))?name:false}
function choose(c,auto,sure){const nm=!auto&&!sure&&castAsk(c);
 if(nm){$('menu').style.display='none';const b1=$('b1'),b2=$('b2'),pb=$('pb');b1.style.display='none';b2.style.display='none';pb.innerHTML='';setStatus('Cast '+esc(nm)+'?',freeSpell(nm)?'It is free, so there is no payment step to back out of':'Full control: confirm each spell');
  pb.append(btn('Cancel',()=>{$('peek').classList.remove('show');refresh()},'dec'),btn('Cast it',()=>{$('peek').classList.remove('show');choose(c,false,true)},'go'));peekShow(nm);sfx('tap');return}
 submit({type:'choose',data:{choiceId:c.id}})}
async function engineFor(){if(BUSY)return;
 try{if(VI.availability.type==='progressAvailable'&&G.waiting_for.type!=='Priority'){closeUI();const r=await doI(ME,VI.availability.data.witness);lastEv=r?.result?.events||[];return refresh()}
  const p=await propose(AI,ME);if(p){closeUI();const r=await doA(p.actor??ME,p.action);lastEv=r?.result?.events||[];return refresh()}
  toast('Engine has no suggestion here')}catch(e){toast(String(e.message||e))}}
async function cancelCast(){if(BUSY)return;let r;try{r=await doA(ME,{type:'CancelCast'})}catch(e){r={error:String(e.message||e)}}if(r&&(r.error||r.status&&r.status!=='applied'))toast("Can't cancel here");closeUI();refresh()}
function myPlays(){const cs=opps()[0]?.response?.data?.choices||[];return cs.some(c=>{const a=surf(c,'action')[0]?.code;return a==='castSpell'||a==='activateAbility'||a==='playLand'})}
function stopHere(){const top=G.stack.at(-1),mine=G.active_player===ME,ph=phaseIx(G.phase),plays=myPlays();
 if(top){if(top.controller===ME)return /untap/i.test(S.stack.at(-1)?.text||'')&&(opps()[0]?.response?.data?.choices||[]).some(c=>surf(c,'action')[0]?.code==='tapLandForMana');return plays||cstop()}
 if(HOLD){if(HOLD.turn!==G.turn_number)HOLD=null;else if(HOLD.ph===ph){return true}}
 if(((G.players.find(x=>x.id===ME)||G.players[ME])?.mana_pool?.mana||[]).length)return true;
 if(cstop()&&compStop(mine))return true;
 if((mine?STOPS.me:STOPS.op).includes(ph))return true;
 if(mine&&ph===3&&!PASS)return true;
 if(!plays)return false;
 if(mine)return ph===3||ph===5;
 return ph===4&&(G.combat?.attackers||[]).length>0}
function endTurn(hard){HOLD=null;PASS={mode:hard?'hard':'soft',turn:G.turn_number};flash(G.active_player===ME?'Ending your turn':'Skipping to your turn · stops if they do something you can answer');refresh()}
function passChoice(){const op=opps()[0];if(!op||op.response.type!=='exactChoices')return null;return op.response.data.choices.find(c=>surf(c,'action')[0]?.code==='passPriority')}
function closeUI(){aimStop();$('peek').classList.remove('show');if(SX&&SX.mode!=='view')sxClose();PROMPT=null;$('pb').innerHTML='';$('pb').classList.remove('xpb');$('menu').style.display='none';picked=[];rel={};if(VIEWMODE&&VIEWMODE!=='hand'&&VIEWMODE!=='zone')closeView()}
function btn(label,fn,cls=''){const b=document.createElement('button');b.className='btn '+cls;b.innerHTML=label;b.onclick=fn;return b}
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',5000)}
function showMenu(cs,ev){const m=$('menu');const manual=c=>surf(c,'value').some(v=>v.role==='paymentMode'&&v.value==='manual');
 const seen=new Set(),list=[];for(const c of [...cs.filter(c=>!manual(c)),...(FC||PAYMODE==='hand'?cs.filter(manual):[])]){const l=choiceLabel(c);if(seen.has(l))continue;seen.add(l);list.push([c,l,manual(c)])}
 if(!list.length)return;if(list.length===1){m.style.display='none';return choose(list[0][0])}
 m.innerHTML='';list.forEach(([c,l,man])=>{const b=document.createElement('button');b.innerHTML=l;if(man)b.style.color='var(--mute)';b.onclick=()=>{m.style.display='none';choose(c)};m.append(b)});
 m.style.display='flex';const r=m.getBoundingClientRect();m.style.left=Math.min(ev.clientX,innerWidth-r.width-10)+'px';m.style.top=Math.max(10,Math.min(ev.clientY-r.height-10,innerHeight-r.height-10))+'px'}
const primaryOf=cs=>cs.find(c=>['castSpell','playLand'].includes(surf(c,'action')[0]?.code)&&!surf(c,'value').some(v=>v.value==='manual'));
function membersFor(c){return(GROUP[c.oid]||[c.oid])}
function onCardClick(c,ev){
 if(!isMine())return;const t=G.waiting_for.type,op=opps()[0];if(!op)return;
 let ids=c.zone==='bf'?membersFor(c):[c.oid];
 if(t==='Priority'||op.response.type==='exactChoices'){
  const tp=id=>!!obj(id)?.tapped,same=ids.filter(id=>byRef[id]&&tp(id)===tp(c.oid));
  let ref=(byRef[c.oid]&&ids.length===1?c.oid:null)??same.find(id=>byRef[id].some(x=>surf(x,'action')[0]?.code!=='tapLandForMana'))??same[0]??(byRef[c.oid]?c.oid:null)??ids.find(id=>byRef[id]&&!tp(id))??ids.find(id=>byRef[id]);
  const cs=byRef[ref];if(!cs)return;
  if(QHELD&&cs.some(x=>surf(x,'action')[0]?.code==='tapLandForMana'))return tapAllNamed(c.name);
  const man=x=>surf(x,'value').some(v=>v.role==='paymentMode'&&v.value==='manual'),hand=cs.filter(man);
  if(PAYMODE==='hand'&&hand.length===1&&cs.length<=2){sfx('tap');return choose(hand[0])}
  const vis=cs.filter(x=>!man(x));
  if(vis.length===1&&cs.length<=2){sfx('tap');return choose(vis[0])}return showMenu(cs,ev)}
 const spec=op.response.data.spec;
 if(spec.type==='relations')return relClick(ids,ev);
 if(spec.type==='select'||spec.type==='sequence'){const ref=ids.find(id=>byRef[id]&&!byRef[id].some(x=>picked.includes(x.id)))??ids.find(id=>byRef[id]);if(ref!=null){sfx('tap');togglePick(byRef[ref][0].id)}}}

const NOISE=[/\s*·?\s*click highlighted cards/gi,/\s*·?\s*cards on the table work too/gi,/You have priority[^·<]*/gi,/Click creatures to attack[^·<]*/gi,/Click your creature, then the attacker it blocks/gi,/Click a highlighted card/gi,/Drag them in the stack panel · the top one resolves first/gi,/Click in order\s*/gi,/type your answer, then Confirm/gi];
function setStatus(h,sub){let s=String(sub||'');for(const r of NOISE)s=s.replace(r,'');s=s.replace(/^[\s·—-]+|[\s·—-]+$/g,'').replace(/(\s·\s){2,}/g,' · ');$('status').innerHTML=h+(s?`<small>${s}</small>`:'');$('status').classList.toggle('idle',/^(Your turn|Opponent's turn)$/.test(h)&&!/full control/.test(s))}
function waitLabel(){return LOOP?'Looping…':PASS?(PASS.until!=null?'Skipping to '+PH[PASS.until]:PASS.mode==='hard'?'Passing turn ⏩':'Passing turn'):G.active_player===ME?'Resolving…':oppTurn()}
let KEEPC=null;
function hud(){
 if(typeof rvTick==='function')rvTick();
 if(KEEPC&&!S.stack.length)KEEPC=null;
 const b1=$('b1'),b2=$('b2');b1.onclick=null;b2.onclick=null;b2.style.display='none';b2.classList.remove('dup');b1.style.display='';b1.className='btn go';b1.disabled=false;$('pb').innerHTML='';
 const my=S.active==='me';
 if(S.over){const w=G.waiting_for.data?.winner;setStatus(w===ME?'You win':w==null?'Draw':'You lose');b1.textContent='Game over';b1.disabled=true;return}
 if(!isMine()){setStatus(my?'Your turn':oppTurn(),`Round ${S.turn} · ${PH[S.phase]}`);b1.className='btn';b1.textContent=waitLabel();b1.disabled=true;return}
 const op=opps()[0],t=G.waiting_for.type;
 if(!op){setStatus(promptTitle(t));b1.textContent='Continue';b1.onclick=engineFor;return}
 if(t==='Priority'){const p=passChoice(),top=G.stack.at(-1);
  const n=G.stack.length;setStatus(n?`${esc(S.stack.at(-1).name)}${S.stack.at(-1).kind==='ab'?' ability':''} on the stack`:my?'Your turn':oppTurn(),n?'You have priority — respond, or resolve':`Round ${S.turn} · ${PH[S.phase]}${FC||fcHold?' · full control':''}`);
  const ph=S.phase;b1.textContent=n?'Resolve':my?(ph===3?'To combat':ph>=5?'End turn':'Next'):'Next';b1.onclick=()=>{if(!n&&my&&ph>=5)return endTurn();p&&choose(p)};
  if(n>1){b2.style.display='';b2.textContent=`Resolve all ${n}`;b2.onclick=()=>{RA={ids:new Set(G.stack.map(x=>x.id))};p&&choose(p,true)}}
  else if(!n&&!(my&&ph>=5)){b2.style.display='';b2.textContent=my?'End turn':'Skip their turn';b2.classList.toggle('dup',true);b2.onclick=()=>endTurn()}
  const loose=op.response.data.choices.filter(c=>!objRef(c)&&c!==p);loose.forEach(c=>$('pb').append(btn(choiceLabel(c),()=>choose(c))));return}
 b1.className='btn';b1.style.display='';
 drawPrompt(op,t)}
function drawPrompt(op,t){
 const b1=$('b1'),b2=$('b2'),pb=$('pb'),cz=t==='CommanderZoneChoice'?G.waiting_for.data:null,czn=cz&&obj(cz.commander_id)?.name,src=ctxName()||czn||'',title=cz?`Move ${esc(czn||'your commander')} to the command zone?`+(cz.current_zone?` · it's going to your ${esc(human(String(cz.current_zone)).toLowerCase())}`:''):promptTitle(t)+(src?' · '+esc(src):'');
 if(src&&!/Target|Attack|Block|Mulligan|ManaPayment/.test(t)&&!S.stack.some(x=>x.name===src)&&!S.cards.some(c=>(c.zone==='bf'||c.zone==='cmd')&&c.name===src))peekShow(src);
 if(op.response.type==='exactChoices'){const cs=op.response.data.choices;
  if(t==='RevealChoice'&&G.waiting_for.data?.cardinality==='AnyNumber'&&(G.waiting_for.data.cards||[]).length>1)return drawRevealAny(src);
  if(t==='ManaSourceSelection'){const code=c=>surf(c,'action')[0]?.code,use=cs.filter(c=>code(c)==='activateManaSource'),back=cs.find(c=>code(c)==='backToManaPayment'),pen=(G.waiting_for.data?.options||[]).find(o=>o&&o.penalty)?.penalty;
   if(use.length&&back&&pen){const nm=objRef(use[0])?.name||'This mana source';setStatus(esc(nm),pen==='Sacrifices'?'This mana costs a sacrifice · use it?':'This mana has an extra cost · use it?');b1.style.display='none';b2.style.display='none';pb.innerHTML='';
    const ops=G.waiting_for.data?.options||[],MT={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G',Colorless:'C'},kOf=i=>MT[ops[i]?.mana_type]||null,verb=pen==='Sacrifices'?'Sacrifice':'Use';
    if(use.length===1){pb.append(btn(verb+' '+nm,()=>choose(use[0],true),'dec'),btn('Pay another way',()=>choose(back,true),'go'));return}
    if(use.length===ops.length&&use.every((c,i)=>kOf(i))&&new Set(use.map((c,i)=>kOf(i))).size===use.length){const o={};use.forEach((c,i)=>o[kOf(i)]=()=>choose(c,true));let el=null;try{const r=objRef(use[0])?.reference;el=r!=null?cardEl(r):null}catch(e){}
     if(manaWheel({el,title:verb+' '+nm,opts:o,count:1,colorless:!!o.C,cancel:()=>choose(back,true)})){setStatus(esc(nm),pen==='Sacrifices'?'Pick a colour to sacrifice it for · middle to pay another way':'Pick a colour · middle to pay another way');return}}
    const CN={W:'white',U:'blue',B:'black',R:'red',G:'green',C:'colourless'};
    const uniq=new Set(use.map((c,i)=>kOf(i))).size===use.length&&use.every((c,i)=>kOf(i));
    use.forEach((c,i)=>pb.append(btn(uniq?verb+' for '+CN[kOf(i)]+' mana':verb+' '+(objRef(c)?.name||nm)+(use.length>1?' ('+(i+1)+')':''),()=>choose(c,true),'dec')));pb.append(btn('Pay another way',()=>choose(back,true),'go'));return}}
  if(t==='MulliganDecision'){const hand=G.players[ME].hand.map(obj),md=G.waiting_for.data||{},me=(md.pending||[]).find(p=>p.player===ME)||{},mc=me.mulligan_count|0,fr=md.free_first_mulligan?1:0,bot=Math.max(0,mc-fr),nb=Math.max(0,mc+1-fr),mt=mc===0?'':mc===1&&fr?'Free mulligan · keep all '+hand.length+' · ':'Mulligan '+mc+' · down to '+Math.max(0,hand.length-bot)+' · ';setStatus('Opening hand','Keep or mulligan');b1.style.display='none';
   openView('Opening hand',mt+(G.active_player===ME?'You go first · ':'Opponent goes first · ')+(bot?'Keep, then put '+bot+' on the bottom?':'Keep this hand?'),hand.map(o=>({name:o?.name})),cs.slice().sort((a,b)=>/Keep/.test(choiceLabel(a))-/Keep/.test(choiceLabel(b))).map(c=>{const l=choiceLabel(c),k=/Keep/.test(l);return btn(k?`Keep ${Math.max(0,hand.length-bot)}`:/Mulligan/.test(l)?(mc===0&&fr?'Free mulligan':`Mulligan to ${Math.max(0,hand.length-nb)}`):l,()=>!k&&window.MULL&&/Mulligan/.test(l)?MULL.out(()=>choose(c)):choose(c),k?'go':'')}),'prompt');{const R=$('viewRow'),vs=[...R.querySelectorAll('.vc')],n=vs.length;R.classList.add('fan');vs.forEach((e,i)=>{const u=i-(n-1)/2;e.style.setProperty('--i',i);e.style.setProperty('--vr',(u*2.6).toFixed(2)+'deg');e.style.setProperty('--vy',`calc(var(--w)*${(u*u*.015).toFixed(4)})`)});if(window.Entrance)Entrance.hand();if(window.MULL)MULL.deal()}return}
  if(t==='ManaPayment'){const code=c=>surf(c,'action')[0]?.code,fin=cs.find(c=>code(c)==='passPriority'),cancel=cs.find(c=>code(c)==='cancelCast'),sp=obj(G.stack.at(-1)?.source_id??G.stack.at(-1)?.id),mc=G.pending_cast?.cost||sp?.mana_cost,cost=mc&&mc.type!=='NoCost'?symHTML(mc):'',need=mc?(mc.generic||0)+(mc.shards||[]).length:0,pool=G.players[ME].mana_pool?.mana?.length||0;
   const bodies=cs.some(c=>code(c)==='tapForConvoke'||code(c)==='tapForImprovise');
   setStatus(`Pay ${cost}${sp&&!hiddenO(sp)?' · '+esc(sp.name):src?' · '+esc(src):''}`,(need?`${Math.min(pool,need)} of ${need} ready · `:pool?`${pool} floating mana will be used · `:'')+(PAYMSG?esc(PAYMSG):bodies?(G.waiting_for.data?.convoke_mode==='Improvise'?'tap mana sources, or artifacts to improvise':'tap lands, or creatures to convoke'):'tap lands or mana sources'));
   b1.className='btn go';b1.textContent='Confirm';b1.onclick=()=>fin&&choose(fin);b2.style.display='';b2.className='btn dec';b2.textContent=bodies?'Auto-pay (convoke too)':'Auto-pay';b2.onclick=()=>autoPay(true);
   if(cancel)pb.append(btn('Cancel spell',()=>choose(cancel)));if(src)peekShow(src);return}
  if(t==='SeparatePilesChoice'&&typeof rvPileChoice==='function'&&rvPileChoice(cs))return;
  if(t==='OptionalCostChoice'){const oc=optCostInfo(),pays=cs.filter(c=>surf(c,'value').some(v=>v.role==='pay')),cancel=cs.find(c=>surf(c,'action')[0]?.code==='cancelCast');
   if(oc&&oc.costs.length===1&&pays.length===2){const yes=pays.find(c=>surf(c,'value').some(v=>v.value==='0')),no=pays.find(c=>c!==yes),k=oc.kind||'Additional cost';
    setStatus(`${esc(k)} ${costText(oc.costs[0])}?`,oc.src?esc(oc.src.name):'');b1.className='btn go';b1.innerHTML='Pay '+esc(k.toLowerCase());b1.onclick=()=>choose(yes);b2.style.display='';b2.className='btn dec';b2.textContent="Don't pay";b2.onclick=()=>choose(no);
    if(cancel)pb.append(btn('Cancel spell',()=>choose(cancel)));return}}
  if(t==='OptionalEffectChoice'){const yes=cs.find(c=>surf(c,'value').some(v=>v.role==='accept'&&v.value==='true')),no=cs.find(c=>surf(c,'value').some(v=>v.role==='accept'&&v.value==='false'))||cs.find(c=>c!==yes&&!surf(c,'action').some(a=>/LandForMana|Mana/.test(a.code||'')));
   const costly=/\bpay\b|\bsacrifice\b|\bdiscard\b/i.test(G.waiting_for.data?.description||'');setStatus(src?esc(src):'Optional effect',`Use it?${src?(costly?'':` · <a href="#" id="ay">always yes</a>`)+` · <a href="#" id="an">always no</a>`:''}`);
   b1.className='btn go';b1.textContent='Confirm';b1.onclick=()=>yes&&choose(yes);b2.style.display='';b2.className='btn dec';b2.textContent='Decline';b2.onclick=()=>no&&choose(no);
   const ay=$('ay'),an=$('an');if(ay)ay.onclick=e=>{e.preventDefault();YIELD[src]='true';save();yes&&choose(yes,true)};if(an){an.onclick=e=>{e.preventDefault();YIELD[src]='false';save();no&&choose(no,true)}}return}
  if(t==='CopyRetarget'){const code=c=>surf(c,'action')[0]?.code,keep=cs.find(c=>code(c)==='keepAllCopyTargets'),none=cs.find(c=>surf(c,'value').some(v=>v.role==='target'&&v.value==='none')),pls=cs.filter(c=>surf(c,'player').length),wd=G.waiting_for.data||{},
    off=cs.filter(c=>{const r=objRef(c)?.reference;return r!=null&&!cardEl(r)&&G.objects?.[r]?.zone!=='Battlefield'}),cn=G.objects?.[wd.copy_id]?.name||'',many=(wd.target_slots||[]).length>1;
   setStatus(cn?'Copy of '+esc(cn):'Copy',many?`Target ${(wd.current_slot||0)+1} of ${wd.target_slots.length} · click a new one or keep it`:'Click a new target, or keep the same one');
   if(keep&&cn&&KEEPC===cn){b1.style.display='none';setStatus('Copy of '+esc(cn),'Keeping targets for every copy');setTimeout(()=>{if(G.waiting_for.type==='CopyRetarget')choose(keep)},60);return}
   if(keep||none){b1.style.display='';b1.className='btn go';b1.textContent=many?'Keep all targets':'Keep target';b1.onclick=()=>choose(keep||none)}else b1.style.display='none';
   if(keep&&cn)pb.append(btn('Keep for every copy',()=>{KEEPC=cn;choose(keep)}));
   if(many&&none&&keep)pb.append(btn('Keep this one',()=>choose(none)));
   pls.forEach(c=>pb.append(btn('Target '+plTag(surf(c,'player')[0].seat).replace('>You<','>you<'),()=>choose(c),'pl')));
   if(off.length)pb.append(btn('Other targets…',()=>openView('Choose a new target','',off.map(c=>({name:refName(c),click:()=>choose(c)})),[],'prompt')));
   return}
  const cards=cs.filter(c=>objRef(c)&&!cardEl(objRef(c).reference)),btns=cs.filter(c=>!cards.includes(c));
  if(cards.length){setStatus(title,'Choose a card');b1.style.display='none';openView(title,'',cards.map(c=>({name:refName(c),click:()=>choose(c)})),[...btns.map(c=>btn(choiceLabel(c,true),()=>choose(c)))],'prompt');return}
  setStatus(title,btns.some(c=>objRef(c))?'Click a highlighted card':'');b1.style.display='none';btns.filter(c=>!objRef(c)).forEach(c=>pb.append(btn(choiceLabel(c),()=>choose(c))));return}
 const spec=op.response.data.spec,cands=op.response.data.candidates;
 if(spec.type==='text'){const d=spec.data||{},ct=G.waiting_for.data?.choice_type,src=ctxName(),n=Math.max(1,d.count||1),chosen=[];b1.style.display='none';
  const ctl=typeof ct==='string'?ct:ct&&typeof ct==='object'?(ct.type||Object.keys(ct)[0]||''):'';const noun=human(ctl).toLowerCase();setStatus(ctl?(n>1?`Choose ${n} · ${noun}`:/s$/.test(noun)?'Choose '+noun:`Choose ${/^[aeiou]/.test(noun)?'an':'a'} ${noun}`):title,(src?esc(src)+' · ':'')+(d.allowArbitrary||!cands.length?'type your answer, then Confirm':'pick one'));if(src)peekShow(src);
  const COLS={White:'w',Blue:'u',Black:'b',Red:'r',Green:'g'},send=vals=>submit({type:'text',data:{values:vals}});
  cands.forEach(c=>{const v=surf(c,'value')[0]?.value??'';const isPl=/player|opponent/i.test(ctl)&&/^\d+$/.test(String(v))&&G.players?.[+v];const b=btn(isPl?plTag(v):COLK[v]?colorLabel(COLK[v],v):esc(v),()=>{if(n===1)return send([v]);const i=chosen.indexOf(v);i>=0?chosen.splice(i,1):chosen.length<n&&chosen.push(v);b.classList.toggle('sel',chosen.includes(v));if(chosen.length===n)send(chosen.slice())},isPl?'pl':COLK[v]?'mc':'');pb.append(b)});
  if(d.allowArbitrary||!cands.length){const inp=document.createElement('input');inp.className='tin';inp.maxLength=d.maxLen||256;inp.placeholder=ctl?human(ctl):'Type a name';const isName=/CardName/i.test(ctl);
   if(isName){inp.placeholder='Type a card name';const box=document.createElement('div');box.className='nsug';
    const go=async()=>{const all=await cardNames(),q=inp.value.trim().toLowerCase();const hit=all.find(x=>x.toLowerCase()===q);if(hit)return send([hit]);if(!all.length&&q)return send([inp.value.trim()]);toast('Pick a card from the list so the name is exact')};
    inp.oninput=async()=>{const all=await cardNames(),q=inp.value.trim().toLowerCase();box.innerHTML='';if(q.length<2)return;const a=all.filter(x=>x.toLowerCase().startsWith(q)),b2=a.length<8?all.filter(x=>!x.toLowerCase().startsWith(q)&&x.toLowerCase().includes(q)):[];[...a,...b2].slice(0,8).forEach(nm=>{const b=btn(esc(nm),()=>send([nm]));b.onmouseenter=()=>peekShow(nm);box.append(b)})};
    pb.append(inp,btn('Confirm',go,'go'),box);inp.onkeydown=e=>{if(e.key==='Enter')go()};cardNames()}
   else{pb.append(inp,btn('Confirm',()=>{const v=inp.value.trim();if(v)send([v])},'go'));inp.onkeydown=e=>{if(e.key==='Enter'&&inp.value.trim())send([inp.value.trim()])}}
   setTimeout(()=>inp.focus(),30)}
  return}
 if(spec.type==='select'&&/^(Scry|Surveil)Choice$/.test(G.waiting_for.type)&&cands.every(c=>objRef(c)))return drawTB(G.waiting_for.type==='SurveilChoice',cands);
 if(spec.type==='select'&&G.waiting_for.type==='DigChoice'){const dg=G.waiting_for.data||{};if(dg.kept_destination==='Library'&&dg.rest_destination==='Library'&&!dg.up_to&&dg.keep_count===cands.length&&cands.length>1&&cands.every(c=>objRef(c)))return drawTB(false,cands,true)}
 if(spec.type==='select'||spec.type==='sequence')return drawPick(title,spec,cands);
 if(spec.type==='relations')return drawRel(title,spec,cands);
 if(spec.type==='number'&&t==='PayAmountChoice'&&G.waiting_for.data?.resource?.type==='LoopCollapse'){const d=spec.data,ax=G.waiting_for.data.resource.data?.axis||'';b1.style.display='none';
  setStatus('Loop result',`How many times should the loop count? You agreed to up to ${d.max}.${ax?' ('+esc(human(ax)).toLowerCase()+')':''}`);
  [...new Set([10,20,50,100,d.max].filter(n=>n>=d.min&&n<=d.max))].forEach(n=>pb.append(btn(n===d.max?`All ${n}`:String(n),()=>submit({type:'number',data:{value:n}}),n===Math.min(20,d.max)?'go':'')));return}
 if(spec.type==='number'){const d=spec.data,isX=/XValue/.test(t);b1.style.display='none';
  let cap=d.max,held=0;if(isX){const TY=['Creature','Artifact','Enchantment','Instant','Sorcery','Planeswalker','Land','Battle'],kind=INFO[src]?.k||'';
   for(const m of G.players[ME].mana_pool?.mana||[]){const rs=JSON.stringify(m.restrictions||[]);if(rs==='[]')continue;const men=TY.filter(x=>rs.includes(x));if(men.length&&kind&&!men.some(x=>x.toLowerCase()===kind))held++}
   cap=Math.max(d.min,d.max-held)}
  let v=isX?d.min:d.max;
  const pay=btn('',()=>{submit({type:'number',data:{value:v}})},'go xpay');let upd=()=>pay.textContent=isX?`Pay · X = ${v}`:`Choose ${v}`;upd();
  const step=(l,n)=>btn(l,()=>{v=Math.max(d.min,Math.min(cap,v+n));upd()},'xs');
  setStatus(isX?'Select a value for X'+(src?' · '+esc(src):''):title,isX?`Your mana covers X up to ${cap}`+(held?` · ${held} mana can't pay for this spell`:''):`From ${d.min} to ${d.max}`);
  {const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,row=document.createElement('div'),xv=document.createElement('span');row.className='xrow';xv.className='xv';const u0=upd;upd=()=>{u0();xv.textContent=(isX?'X = ':'')+v};
   const sm=step(ic('M6 12h12'),-1),sp=step(ic('M6 12h12M12 6v12'),1);sm.classList.add('ic');sp.classList.add('ic');sm.setAttribute('aria-label','One less');sp.setAttribute('aria-label','One more');
   row.append(step('−5',-5),sm,xv,sp,step('+5',5));if(isX){const mx=btn('Max',()=>{v=cap;upd()},'xs');mx.classList.add('mx');row.append(mx)}upd();
   pb.classList.add('xpb');pb.append(row,pay);if(isX)pb.append(btn('Cancel',cancelCast,'dec'))}if(src)peekShow(src);return}
 if(spec.type==='manaGroups')return drawMana(title,spec,cands);
 if(spec.type==='shortcut'){submit({type:'shortcut',data:{decision:{type:'decline'},pins:[]}});return}
 if(spec.type==='shortcutReply'){setStatus('Opponent proposes a loop shortcut');b1.className='btn go';b1.textContent='Accept';b1.onclick=()=>submit({type:'shortcutReply',data:{reply:{type:'accept'}}});return}
 setStatus(title,'');b1.className='btn go';b1.textContent='Continue';b1.onclick=engineFor}
function refName(c){const r=objRef(c);if(!r)return'';if(r.name&&r.name!=='Hidden Card')return r.name;const o=obj(+r.reference);return o&&!hiddenO(o)?o.name:''}
function manaWorth(name){const x=INFO[name]?.x||'';let best=1;for(const m of x.matchAll(/add ((?:\{[^}]+\})+)/gi))best=Math.max(best,(m[1].match(/\{/g)||[]).length);if(/add (two|three|four|X) mana|for each/i.test(x))best=Math.max(best,2);return best}
function drawPick(title,spec,cands,all){
 const seq=spec.type==='sequence',d=spec.data;let min,max,pre=null;const allC=cands,ek=G.waiting_for.type==='EffectZoneChoice'&&G.waiting_for.data?.effect_kind;
 if(!seq&&!all&&(ek==='Untap'||ek==='Tap')){const inf=c=>objRef(c),good=cands.filter(c=>{const r=inf(c);return r&&(ek==='Untap'?r.controller===ME&&r.tapped:r.controller!==ME&&!r.tapped)});
  if(good.length&&good.length<cands.length)cands=good;
  if(ek==='Untap'&&good.length){const mx=spec.data?.constraint?.data?.max??good.length;pre=good.slice().sort((a,b)=>manaWorth(inf(b).name)-manaWorth(inf(a).name)).slice(0,mx).map(c=>c.id)}}
 if(seq&&G.waiting_for.type==='OrderTriggers'){const tr=G.waiting_for.data?.triggers||[];PK=null;closeView();$('b1').style.display='none';setStatus('Order your triggers','Drag them in the stack panel · the top one resolves first');
  const rows=cands.map((c,i)=>{const ix=+(surf(c,'value')[0]?.value??i),t=tr[ix]||{};return{cid:c.id,name:t.source_name||refName(c),text:t.description||''}}).reverse();return sxOpen('order',{rows})}
 if(seq){min=d.includeAll?cands.length:d.min;max=d.includeAll?cands.length:d.max}else{const c=d.constraint;min=c?.data?.min??0;max=c?.data?.max??cands.length}
 const wf=G.waiting_for,wd=wf.data||{};let group=1;
 if(seq&&max===1&&/Target/.test(wf.type)&&Array.isArray(wd.target_slots)&&wd.selection){const cur=wd.selection.current_slot|0,key=x=>JSON.stringify((x?.legal_targets||[]).map(y=>JSON.stringify(y)).sort());
  for(let j=cur+1;j<wd.target_slots.length&&wd.target_slots[j].optional&&key(wd.target_slots[j])===key(wd.target_slots[cur]);j++)group++}
 const curSlot=wd.selection?.current_slot;
 if(TQ&&performance.now()-TQ.t>8000)TQ=null;
 if(TQ&&TQ.src===wd.source_id&&TQ.sent===curSlot)return;
 if(TQ){const q=TQ;TQ=null;if(q.src===wd.source_id&&/Target/.test(wf.type)&&q.left>0){
  const nx=q.q.shift(),c=nx!=null&&cands.find(c=>String(objRef(c)?.reference)===String(nx));
  if(c){TQ=q.q.length||q.left>1?{...q,left:q.left-1,sent:curSlot,t:performance.now()}:{src:q.src,left:0,q:[],sent:curSlot,t:performance.now()};setTimeout(()=>submit({type:'sequence',data:{choiceIds:[c.id]}}),0);return}
  if(nx==null&&min===0){TQ={src:q.src,left:0,q:[],sent:curSlot,t:performance.now()};setTimeout(()=>submit({type:'sequence',data:{choiceIds:[]}}),0);return}}}
 if(group>1)max=group;
 const doConf=()=>{const ch=picked.map(id=>cands.find(c=>c.id===id));if(/Target/.test(wf.type)&&!doConf.ok&&typeof targetWarn==='function'&&targetWarn(ch,wd,()=>{doConf.ok=1;doConf()},()=>{picked=[];pkSync()}))return;AIMKEEP=/Target/.test(wf.type);
  if(group>1&&ch.length){TQ={src:wd.source_id,q:ch.slice(1).map(c=>objRef(c)?.reference),left:group-1,sent:curSlot,t:performance.now()};return submit({type:'sequence',data:{choiceIds:[ch[0].id]}})}
  submit(seq?{type:'sequence',data:{choiceIds:picked}}:{type:'select',data:{choiceIds:picked}})};
 PK={seq,min,max,cands,conf:null,need:wf.type==='PayCost'&&min===0&&wd.count===1};if(pre)picked=pre.slice(0,max);const moreB=cands!==allC?[btn('Show all '+allC.length,()=>{closeUI();drawPick(title,spec,allC,true)})]:[];
 if(/^(ChooseFromZoneChoice|SeparatePilesPartition)$/.test(wf.type)&&typeof rvPick==='function'&&rvPick(wf.type,cands,doConf,min,max)){$('b1').style.display='none';return}
 const off=cands.filter(c=>{const r=objRef(c);if(!r||cardEl(r.reference))return false;const o=obj(+r.reference);return!(o&&o.zone==='Battlefield')}),nonObj=cands.filter(c=>!objRef(c));
 {const sn=ctxName();if(sn&&!/Target/.test(wf.type)&&!S.stack.some(x=>x.name===sn)&&!S.cards.some(c=>c.zone==='bf'&&c.name===sn))peekShow(sn)}
 const sub=pre?`Your best ${picked.length} picked · tap to change, then Confirm`:group>1?`Click every target you want (up to ${group}), then Confirm`:(seq?'Click in order':'Choose')+(min===max?` ${min}`:` ${min}–${max}`);
 const allB=!seq&&max>=cands.length&&cands.length>1?[btn('All',()=>{picked=cands.map(c=>c.id);pkSync()})]:[];
 const nb=nonObj.map(c=>{const b=btn(choiceLabel(c),()=>togglePick(c.id));b.dataset.cid=c.id;return b});
 setStatus(title,sub+(off.length&&off.length<cands.length?' · cards on the table work too':off.length?'':' · click highlighted cards'));
 const handC=cands.filter(c=>{const r=objRef(c),o=r&&obj(+r.reference);return o&&o.zone==='Hand'&&o.owner===ME}).length;
 const browse=off.length>0||handC>8;
 const vTitle=title.split(' · ')[0]==='Search Choice'?'Search your library'+(title.includes(' · ')?' · '+title.split(' · ')[1]:''):title;
 PK.reopen=()=>{const conf=btn('Confirm',doConf,'go');PK.conf=conf;const cx=wf.type==='TargetSelection'?[btn('Cancel cast',cancelCast,'dec')]:wf.type==='PayCost'&&typeof canUndo==='function'&&canUndo()?[btn('Cancel',()=>undoLast(),'dec')]:[];const nb2=nonObj.map(c=>{const b=btn(choiceLabel(c),()=>togglePick(c.id));b.dataset.cid=c.id;return b}),all2=!seq&&max>=cands.length&&cands.length>1?[btn('All',()=>{picked=cands.map(c=>c.id);pkSync()})]:[];
  openView(vTitle,sub,cands.filter(c=>objRef(c)).map(c=>({name:refName(c),cid:c.id,click:()=>togglePick(c.id)})),[...nb2,...all2,...moreB,...cx,conf],'prompt');pkSync()};
 const by={};for(const c of cands){const r=objRef(c),st=r?null:stkTgt(c);if(r&&S.stack.some(x=>x.oid===+r.reference))by[+r.reference]=c.id;else if(st)by[st.oid]=c.id}
 if(Object.keys(by).length&&S.stack.length>1)sxOpen('pick',{by});
 if(browse){$('b1').style.display='none';PK.reopen()}
 else{closeView();const b1=$('b1');b1.style.display='';b1.className='btn go';b1.onclick=doConf;PK.conf=b1;[...nb,...allB,...moreB].forEach(b=>$('pb').append(b));if(wf.type==='TargetSelection')$('pb').append(btn('Cancel cast',cancelCast,'dec'));if(wf.type==='PayCost'&&typeof canUndo==='function'&&canUndo())$('pb').append(btn('Cancel',()=>undoLast(),'dec'));aimStart();pkSync()}}
let AIM=null,AIMKEEP=false,CUR=null,TQ=null;const AIMR={},HANDOFF={},AIMC='#ffb74d';
function ctxId(){const d=G.waiting_for.data;if(!d||typeof d!=='object')return null;let id=null;
 (function walk(x,depth){if(id!=null||!x||typeof x!=='object'||depth>4)return;for(const [k,v] of Object.entries(x)){if((k==='source_id'||k==='card_id'||k==='object_id')&&typeof v==='number'){id=v;return}walk(v,depth+1)}})(d,0);return id}
function aimSrcRect(){const d=G.waiting_for.data||{},id=typeof d.source_id==='number'?d.source_id:typeof d.pending_cast?.object_id==='number'?d.pending_cast.object_id:ctxId(),e=id!=null&&(faceOf({id:EL[id]?id:''})||cardEl(id));
 const dk=document.documentElement.matches('.nt:not(.ph)')&&!oldMid(),sk=document.querySelector('#stk .si:last-child, #stk > :last-child')||$('stk'),sr=sk&&sk.getBoundingClientRect();
 const r=(e&&e.isConnected&&e.getBoundingClientRect())||(sr&&sr.width?sr:null);
 return r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:dk?{x:innerWidth*.9,y:innerHeight*.5}:{x:innerWidth/2,y:innerHeight-120}}
function aimStart(){if(!/^(TargetSelection|TriggerTargetSelection|MultiTargetSelection|EquipTarget)$/.test(G.waiting_for.type)){aimStop();return}AIM={src:aimSrcRect(),pt:null,ver:VER};aimDraw()}
function aimStop(){const keep=AIMKEEP;AIMKEEP=false;const p0=AIM?[AIM.src.x,AIM.src.y]:null;AIM=null;
 for(const k in AIMR){const g=AIMR[k];delete AIMR[k];if(keep&&p0){HANDOFF[k]={p0,g,t:performance.now()};setTimeout(()=>settle(k),1600)}else g.remove()}if(CUR){CUR.remove();CUR=null}}
function settle(k){const h=HANDOFF[k];if(!h||!h.g)return;delete HANDOFF[k];const g=h.g;g.style.setProperty('--rc','#1e90ff');setTimeout(()=>g.animate([{opacity:1},{opacity:0}],{duration:450}).onfinish=()=>g.remove(),550)}
function aimTargetAt(x,y){const e=document.elementFromPoint(x,y)?.closest('.card.pick, .card.sel');if(!e)return null;const r=(e.querySelector('.face')||e).getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,hit:true}}
function aimDraw(){if(!AIM)return;if(AIM.ver!==VER||!/Target/.test(G.waiting_for.type)||!isMine()){aimStop();return}
 AIM.src=aimSrcRect();const p0=[AIM.src.x,AIM.src.y],live=new Set();
 for(const id of picked){const c=PK?.cands.find(x=>x.id===id),ref=c&&objRef(c)?.reference;if(ref==null)continue;const sc=S.cards.find(x=>x.oid===+ref);if(!sc)continue;
  let e=EL[sc.id];if(!e||!e.isConnected||!e.offsetParent)e=[...document.querySelectorAll('.card')].find(x=>x.dataset.n===sc.name&&x.offsetParent&&EL[x.dataset.id]&&S.cards.find(y=>y.id===x.dataset.id)?.zone===sc.zone);if(!e)continue;
  const k='o'+ref,r=(e.querySelector('.face')||e).getBoundingClientRect(),p2=[r.left+r.width/2,r.top+r.height/2];live.add(k);
  let g=AIMR[k];if(!g){g=AIMR[k]=ribbon(p0,p2,AIMC);$('fx').append(g);drawIn(g)}else setRibbon(g,p0,p2)}
 for(const k in AIMR)if(!live.has(k)){AIMR[k].remove();delete AIMR[k]}
 const snap=AIM.pt&&aimTargetAt(AIM.pt.x,AIM.pt.y),onSel=snap&&[...live].length&&document.elementFromPoint(AIM.pt.x,AIM.pt.y)?.closest('.card.sel');
 if(!AIM.pt||onSel){if(CUR){CUR.remove();CUR=null}return}
 const end=snap?[snap.x,snap.y]:[AIM.pt.x,AIM.pt.y];if(!CUR){CUR=ribbon(p0,end,AIMC);CUR.classList.add('cur');$('fx').append(CUR)}else setRibbon(CUR,p0,end);CUR.classList.toggle('hit',!!snap)}
document.addEventListener('pointermove',e=>{if(!AIM)return;AIM.pt={x:e.clientX,y:e.clientY};if(!AIM.raf)AIM.raf=requestAnimationFrame(()=>{if(AIM){AIM.raf=0;aimDraw()}})},{passive:true});
function togglePick(id){if(!PK)return;if(PK.cands&&PK.cands.length&&!PK.cands.some(x=>x.id===id))return;const i=picked.indexOf(id);if(i>=0)picked.splice(i,1);else{if(picked.length>=PK.max){if(PK.max===1)picked=[];else return}picked.push(id)}
 if(PK.max===1&&picked.length===1&&PK.conf&&(PK.min===1||/Target/.test(G.waiting_for.type))){pkSync();return PK.conf.click()}pkSync()}
function pkSync(){document.querySelectorAll('#pb [data-cid],#view [data-cid],#stkx [data-cid]').forEach(x=>{const i=picked.indexOf(x.dataset.cid);x.classList.toggle('sel',i>=0);x.querySelector('em')?.remove();if(i>=0&&PK.seq&&x.classList.contains('vc'))x.insertAdjacentHTML('beforeend',`<em>${i+1}</em>`)});
 if(AIM)requestAnimationFrame(aimDraw);const c=PK.conf;if(!c)return;c.disabled=picked.length<PK.min||picked.length>PK.max;c.textContent=PK.min===0&&!picked.length&&!PK.need?'Choose none':`Confirm${PK.max>1?` (${picked.length})`:''}`;if(PK.need&&!picked.length)c.disabled=true;marks()}
function drawRel(title,spec,cands){
 const d=spec.data,byId=Object.fromEntries(cands.map(c=>[c.id,c])),block=/Block/i.test(G.waiting_for.type);RL={edges:d.edges,byId,min:d.min,max:d.max,block,bsel:null};
 S.mode=block?'blk':'atk';
 const b1=$('b1'),b2=$('b2');b1.style.display='';b2.style.display='';
 const sync_=()=>{if(window.PILES&&PILES.dirty())render();const n=Object.keys(rel).length;b1.className=block?'btn blkb':'btn atkb';b1.textContent=n?(block?`Confirm ${n} block${n>1?'s':''}`:`Attack with ${n}`):(block?'No blocks':'No attacks');
  const multi=!block&&d.edges.some(e=>e.targetIds.length>1);setStatus(block?'Declare blockers':'Declare attackers',block?(RL.bsel?(rel[RL.bsel]?'Click another attacker to switch · click your creature again to remove the block':'Now click the attacker it blocks'):'Click or drag your creature onto the attacker it blocks'):RL.bsel?'Click what it attacks: the player, a planeswalker or a battle':multi?'Click a creature to attack · click it again to aim it somewhere else':'Click creatures to attack');marks();applyRelClasses()};
 b1.onclick=()=>{submit({type:'relations',data:{relations:Object.entries(rel).map(([s,t])=>({sourceId:s,targetId:t,group:null}))}})};
 b2.className='btn';b2.textContent=block?'Clear':'Attack all';b2.onclick=()=>{if(block)rel={};else for(const e of d.edges)rel[e.sourceId]=relDef(e);sync_()};
 RL.sync=sync_;sync_()}
function relClick(ids,ev){const srcC=id=>(byRef[id]||[]).find(c=>RL.edges.some(e=>e.sourceId===c.id));
 const mine=ids.map(srcC).filter(Boolean);
 if(!RL.block){
  if(!mine.length){if(!RL.bsel)return;const e=RL.edges.find(x=>x.sourceId===RL.bsel),tc=ids.flatMap(id=>byRef[id]||[]).find(c=>e&&e.targetIds.includes(c.id));if(tc)return relAim(tc.id);return flash("That can't be attacked")}
  const c0=mine[0],e0=RL.edges.find(e=>e.sourceId===c0.id),multi=e0.targetIds.length>1,on=rel[c0.id]!=null,armed=RL.bsel&&mine.some(c=>c.id===RL.bsel);
  if(!on){for(const c of mine){const e=RL.edges.find(x=>x.sourceId===c.id);rel[c.id]=relDef(e)}RL.bsel=multi?c0.id:null;RL.grp=mine.map(c=>c.id)}
  else if(multi&&!armed){RL.bsel=c0.id;RL.grp=mine.map(c=>c.id)}
  else{for(const c of mine)delete rel[c.id];RL.bsel=null;RL.grp=null}
  sfx('tap');return RL.sync()}
 if(mine.length){const c=mine[0],e=RL.edges.find(x=>x.sourceId===c.id),one=e.targetIds.length===1;
  if(RL.bsel===c.id){if(rel[c.id])delete rel[c.id];RL.bsel=null}
  else if(rel[c.id]){if(one)delete rel[c.id];else RL.bsel=c.id}
  else if(one){rel[c.id]=relDef(e);RL.bsel=null}
  else RL.bsel=c.id;
  sfx('tap');return RL.sync()}
 if(RL.bsel){const tc=ids.map(id=>(byRef[id]||[])[0]).find(Boolean);const e=RL.edges.find(x=>x.sourceId===RL.bsel);if(tc&&e.targetIds.includes(tc.id)){rel[RL.bsel]=tc.id;RL.bsel=null;sfx('tap');RL.sync()}else flash("That creature can't block that attacker")}}
function applyRelClasses(){if(!RL)return;for(const [src,tg] of Object.entries(rel)){const c=RL.byId[src],r=c&&objRef(c),e=r&&cardEl(r.reference);if(e)e.classList.add(RL.block?'blkr':'atk')};const rp=!!(RL.bsel&&!RL.block&&relPlayerTarget());for(const k of OPPS){const ring=typeof ringEl==='function'&&ringEl(k);if(ring)ring.classList.toggle('rpick',rp)}relArrows()}
function relAim(tid){const ids=RL.grp&&RL.grp.includes(RL.bsel)?RL.grp:[RL.bsel];for(const id of ids){const e=RL.edges.find(x=>x.sourceId===id);if(e&&e.targetIds.includes(tid))rel[id]=tid}RL.bsel=null;RL.grp=null;sfx('tap');RL.sync()}
function relSeatT(e,seat){return e&&e.targetIds.find(t=>{const c=RL.byId[t];return c&&!objRef(c)&&surf(c,'player').some(p=>p.seat===seat)})||null}
function relDef(e){return(OPS.length>1&&relSeatT(e,OP))||e.targetIds[0]}
function relPlayerTarget(seat){if(!RL||!RL.bsel)return null;const e=RL.edges.find(x=>x.sourceId===RL.bsel);if(seat!=null)return relSeatT(e,seat);return e&&e.targetIds.find(t=>{const c=RL.byId[t];return c&&!objRef(c)&&surf(c,'player').some(p=>p.seat!==ME)})||null}
const RELA={};let RELPT=null;
function relEl(tid){const c=RL.byId[tid];if(!c)return null;const r=objRef(c);if(r){const e=cardEl(r.reference);return e&&e.isConnected&&e.offsetParent?(e.querySelector('.face')||e):null}const p=surf(c,'player')[0];return p&&typeof ringEl==='function'?ringEl(KEY(p.seat)):null}
function relArrows(){const live=new Set(),pt=el=>{const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
 if(RL&&G&&isMine()&&/Declare/.test(G.waiting_for.type)){const col=RL.block?'#3b9dff':'#ff5a36';
  for(const [src,tg] of Object.entries(rel)){if(RELPT&&(RL.bsel===src||(RL.grp&&RL.grp.includes(RL.bsel)&&RL.grp.includes(src))))continue;const a=relEl(src),b=relEl(tg);if(!a||!b)continue;const k=src+'>'+tg,p0=pt(a),p2=pt(b);live.add(k);let g=RELA[k];if(!g){g=RELA[k]=ribbon(p0,p2,col);$('fx').append(g);drawIn(g)}else setRibbon(g,p0,p2)}
  if(RL.bsel&&RELPT){const a=relEl(RL.bsel);if(a){const h=document.elementFromPoint(RELPT[0],RELPT[1]),tg=h&&(h.closest('.card.pick')||h.closest('.rpick')),p2=tg?pt(tg.querySelector('.face')||tg):RELPT,p0=pt(a);live.add('cur');let g=RELA.cur;if(!g){g=RELA.cur=ribbon(p0,p2,col);g.style.pointerEvents='none';$('fx').append(g)}else setRibbon(g,p0,p2)}}}
 if(G&&G.combat){const C=G.combat,many=G.players.length>2,face=id=>{const e=cardEl(id);return e&&e.isConnected&&e.offsetParent&&!e.classList.contains('sk')?(e.querySelector('.face')||e):null},draw=(k,a,b,col)=>{const p0=pt(a),p2=pt(b);live.add(k);let g=RELA[k];if(!g){g=RELA[k]=ribbon(p0,p2,col);g.style.pointerEvents='none';$('fx').append(g);drawIn(g)}else setRibbon(g,p0,p2)};
  for(const [b,v] of Object.entries(C.blocker_to_attacker||{}))for(const at of [].concat(v)){const a=face(b),t=face(at);if(a&&t)draw('b'+b+'>'+at,a,t,'#3b9dff')}
  for(const a of C.attackers||[]){const T=a.attack_target||{},pl=T.type==='Player';if(pl&&!many)continue;const s=face(a.object_id),t=pl?(typeof ringEl==='function'?ringEl(KEY(T.data)):null):face(T.data);if(s&&t)draw('a'+a.object_id+'>'+T.type+T.data,s,t,'#ff5a36')}}
 for(const k in RELA)if(!live.has(k)){RELA[k].remove();delete RELA[k]}}
document.addEventListener('pointermove',e=>{if(!RL||!RL.bsel){if(RELPT){RELPT=null;relArrows()}return}RELPT=[e.clientX,e.clientY];requestAnimationFrame(relArrows)},{passive:true});
let RDRAG=null;
const relSrcOf=c=>(c.zone==='bf'?membersFor(c):[c.oid]).map(id=>(byRef[id]||[]).find(x=>RL.edges.some(ed=>ed.sourceId===x.id))).find(Boolean);
document.addEventListener('pointerdown',e=>{RDRAG=null;if(!RL||!RL.block||e.button>0||!G||!isMine())return;const ce=e.target.closest('.card');if(!ce||!ce.dataset.id||ce.closest('#hand'))return;const c=byEl(ce);if(!c)return;let src=relSrcOf(c);if(!src){const tids=(c.zone==='bf'?membersFor(c):[c.oid]).flatMap(id=>(byRef[id]||[]).map(x=>x.id)),on=Object.keys(rel).filter(k=>tids.includes(rel[k]));if(on.length===1){const ed=RL.edges.find(x=>String(x.sourceId)===on[0]);if(ed)src={id:ed.sourceId}}}if(src)RDRAG={id:src.id,x:e.clientX,y:e.clientY,on:false}});
document.addEventListener('pointermove',e=>{if(!RDRAG||RDRAG.on||!RL)return;if(Math.hypot(e.clientX-RDRAG.x,e.clientY-RDRAG.y)<10)return;RDRAG.on=true;clearTimeout(lp);RL.bsel=RDRAG.id;RELPT=[e.clientX,e.clientY];RL.sync()},{passive:true});
document.addEventListener('pointerup',e=>{const d=RDRAG;RDRAG=null;if(!d||!d.on||!RL)return;dragFired=true;setTimeout(()=>dragFired=false,60);
 const h=document.elementFromPoint(e.clientX,e.clientY),ce=h&&h.closest('.card'),c=ce&&ce.dataset.id?byEl(ce):null,ed=RL.edges.find(x=>x.sourceId===d.id);
 if(c&&ed){const tc=(c.zone==='bf'?membersFor(c):[c.oid]).map(id=>(byRef[id]||[]).find(x=>ed.targetIds.includes(x.id))).find(Boolean);if(tc){rel[d.id]=tc.id;sfx('tap')}else if(!relSrcOf(c))flash("That creature can't block that attacker")}
 RL.bsel=null;RELPT=null;RL.sync()});
document.addEventListener('pointercancel',()=>{if(RDRAG&&RDRAG.on&&RL){RL.bsel=null;RELPT=null;RL.sync()}RDRAG=null});
document.addEventListener('click',e=>{if(!RL||RL.block||!RL.bsel)return;const ring=e.target.closest&&e.target.closest('.rpick');if(!ring)return;const sk=ring.closest('[data-seat]')?.dataset.seat,t=relPlayerTarget(sk?SEAT(sk):OPS.length>1?OP:null)||relPlayerTarget();if(t){e.stopPropagation();e.preventDefault();relAim(t)}},true);

function drawMana(title,spec,cands){const d=spec.data,ex=d.escape,opts=cands.filter(c=>c.id!==ex),groups=d.groups||[{group:0}],pick={};
 const grp=c=>surf(c,'mana')[0]?.index??0;
 const lab=c=>{const m=surf(c,'mana')[0],v=surf(c,'value')[0];if(v&&v.value==='life')return'Pay 2 life';const sy=m?.symbols||[],s=sy.map(s=>`<i class="ms ms-${manaCls(s)} ms-cost sy"></i>`).join(' ');return sy.length===1&&MNAME[manaCls(sy[0])]?colorLabel(manaCls(sy[0])):s||choiceLabel(c)};
 const send=ids=>{submit({type:'manaGroups',data:{choiceIds:ids,count:1}})};
 const bs=opts.map(c=>{const b=btn(lab(c),()=>{if(groups.length<=1)return send([c.id]);pick[grp(c)]=c.id;bs.forEach(x=>x.classList.toggle('go',Object.values(pick).includes(x.dataset.cid)));if(Object.keys(pick).length>=groups.length)send(Object.values(pick))},'mc');b.dataset.cid=c.id;return b});
 setStatus(/Color/.test(G.waiting_for.type)?'Choose a color'+(ctxName()?' · '+esc(ctxName()):''):title,groups.length>1?`One for each of ${groups.length} symbols`:'pick one');
 $('b1').style.display='none';bs.forEach(b=>$('pb').append(b));if(ex)$('pb').append(btn('Cancel',()=>send([ex]),'dec'))}
function drawLoopOffer(spec){const d=spec.data,c=d.count,fixed=c?.type==='fixed';let v=Math.min(fixed?(c.data.suggested||c.data.max):100,20);const mn=fixed?c.data.min:1,mx=fixed?c.data.max:1e6;
 const pv=(d.preview||[]).at(-1),per=pv?.entries?.length?pv.entries.map(e=>`${e.amount>0?'+':''}${e.amount} ${e.family}`).join(' · '):'';
 const cl=opps()[0]?.response.data.candidates||[];
 const pins=(d.points||[]).filter(p=>!p.readOnly).map(p=>{let ids=p.candidateIds;if(p.kind==='mayChoice'){const y=ids.find(id=>{const x=cl.find(q=>q.id===id);return x&&x.surfaces.some(s=>s.type==='value'&&(s.data.value==='true'||/yes|accept/i.test(s.data.value)))});ids=[y||ids[0]]}else ids=ids.slice(0,Math.max(p.min,1));return{group:p.group,choiceIds:ids,amounts:[]}});
 const send=async dec=>{if(BUSY)return;closeUI();let r;try{r=await doI(ME,{interactionId:opps()[0].interactionId,response:{type:'shortcut',data:{decision:dec,pins}}})}catch(e){r={status:String(e)}}
  if(r&&r.status!=='applied')toast("The engine couldn't take this loop as offered — tap Not now, then use ⟳ Repeat loop");else lastEv=r?.result?.events||[];refresh()};
 const mega=btn('',()=>send({type:'fixed',data:{iterations:v}}),'mega');let upd=()=>mega.textContent=`⟳ Instant × ${v}`;upd();
 const step=(l,n)=>btn(l,()=>{v=Math.max(mn,Math.min(mx,n==='max'?mx:v+n));upd()},'xs');
 setStatus('Loop found',(per?`Each repeat: ${esc(per)} · `:'')+(LOOPK?'Instant: the engine skips ahead, new tokens appear at the end of this step · Play it out: repeats it for real, tokens appear as it goes':'Instant: the engine skips ahead — new tokens appear at the end of this step, after you pick how many'));$('b1').style.display='none';
 const real=LOOPK?btn('',()=>{const steps=loopSteps();LOOP={orders:loopOrders(),steps,i:0,iter:0,max:v,miss:0,askHidden:LOOPASKH,ooo:[]};closeUI();drawLoopBtn();refresh()},'go'):null;const updR=()=>{if(real)real.textContent=`▶ Play it out × ${v}`};const upd0=upd;upd=()=>{upd0();updR()};updR();
 $('pb').append(step('−10',-10),step('−',-1),mega,...(real?[real]:[]),step('+',1),step('+10',10),step('Max','max'),btn('Not now',()=>submit({type:'shortcut',data:{decision:{type:'decline'},pins:[]}}),'dec'))}

let VPEEK=null;
function viewPeek(on){const root=document.documentElement,id=opps()[0]?.interactionId||'x';VPEEK=on?id:null;root.classList.toggle('vpeek',!!on);let k=$('vpk');if(on&&!k){k=document.createElement('button');k.id='vpk';k.type='button';k.innerHTML='<svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Back to choosing</span>';k.onclick=()=>viewPeek(false);document.body.append(k)}if(on)sfx('tap')}
function openView(title,sub,items,buttons,mode){if(items.some(it=>it.click)&&mode!=='hand'&&mode!=='zone'&&!/^Opening hand/.test(title)){const pk=btn('View table',()=>viewPeek(true),'pk');pk.title='Hide this to look at your hand and the board, then come back';buttons=[...buttons,pk];document.documentElement.classList.toggle('vpeek',VPEEK!=null&&VPEEK===(opps()[0]?.interactionId||'x'))}else document.documentElement.classList.remove('vpeek');const R=$('viewRow'),plain=items.length>0&&items.every(it=>!it.click&&!it.read),sig=plain?(mode||'zone')+'|'+title+'|'+items.map(it=>(it.name||'')+':'+(it.cid||'')+':'+(it.oid??'')+(it.on?'+':'')).join(','):'';
 if(sig&&R.dataset.sig===sig&&VIEWMODE===(mode||'zone')&&$('view').classList.contains('show')){$('viewS').innerHTML=sub||'';const B=$('viewBtns');B.innerHTML='';buttons.forEach(b=>B.append(b));return}
 R.dataset.sig=sig;VIEWMODE=mode||'zone';$('viewT').textContent=title;$('viewS').innerHTML=sub||'';R.classList.remove('fan','scr','tbr','fit');R.scrollLeft=0;
 R.innerHTML=items.length?'':'<p class="vempty">Empty</p>';const n=items.length;R.toggleAttribute('data-many',n>9);
 items.forEach((it,i)=>{const d=document.createElement('div');d.className='vc'+(it.on?' on':'');d.style.zIndex=i;if(it.cid)d.dataset.cid=it.cid;if(it.oid!=null)d.dataset.oid=it.oid;
  d.innerHTML=it.name?faceHTML(it.name):backHTML;if(it.name)d.dataset.name=it.name;if(it.cls)d.classList.add(it.cls);if(it.cap){const q=document.createElement('span');q.className='vcap';q.textContent=it.cap;d.append(q)}let held=false,ht=0;
  if(it.read){d.addEventListener('pointerdown',()=>{held=false;clearTimeout(ht);ht=setTimeout(()=>{held=true;it.read()},450)});const stop=()=>clearTimeout(ht);d.addEventListener('pointerup',stop);d.addEventListener('pointercancel',stop);d.addEventListener('pointerleave',stop);d.addEventListener('contextmenu',ev=>{ev.preventDefault();clearTimeout(ht);held=true;it.read()})}
  const go=it.click||it.read;if(go){d.onclick=ev=>{if(held){held=false;return}go(ev)};d.style.cursor='pointer'}R.append(d)});
 viewFirst();const B=$('viewBtns');B.innerHTML='';buttons.forEach(b=>B.append(b));$('view').classList.add('show');
 {let q=$('viewQ');if(n>8&&mode!=='tb'){if(!q){q=document.createElement('input');q.id='viewQ';q.type='search';q.placeholder='Search cards';q.setAttribute('aria-label','Search cards');q.autocomplete='off';$('viewS').after(q);
   q.oninput=()=>{const v=q.value.trim().toLowerCase();for(const e of $('viewRow').children){if(!e.classList.contains('vc'))continue;const nm=(e.dataset.name||'').toLowerCase(),ty=(INFO[e.dataset.name]?.t||INFO[e.dataset.name]?.type||'').toLowerCase();e.style.display=!v||nm.includes(v)||ty.includes(v)?'':'none'}viewFirst();const R=$('viewRow'),sl=$('viewSl');const fan=R.classList.contains('fan');R.classList.remove('scr','fit');R.scrollLeft=0;requestAnimationFrame(()=>{if(!fan&&R.scrollWidth>R.clientWidth+4){R.classList.add('scr');R.classList.toggle('fit',R.scrollWidth<=R.clientWidth+4)}R.scrollLeft=0;sl.max=Math.max(0,R.scrollWidth-R.clientWidth);sl.value=0;sl.parentElement.style.visibility=+sl.max>4?'visible':'hidden'})};
   q.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){q.value='';q.oninput()}}}
  q.value='';q.style.display=''}else if(q){q.value='';q.style.display='none'}}
 requestAnimationFrame(()=>{const sl=$('viewSl');if(!R.classList.contains('fan')&&R.scrollWidth>R.clientWidth+4){R.classList.add('scr');R.classList.toggle('fit',R.scrollWidth<=R.clientWidth+4);R.scrollLeft=0}sl.max=Math.max(0,R.scrollWidth-R.clientWidth);sl.value=R.scrollLeft;sl.parentElement.style.visibility=+sl.max>4?'visible':'hidden'});render()}
function viewFirst(){let f=false;for(const e of $('viewRow').children){if(!e.classList.contains('vc'))continue;const on=!f&&e.style.display!=='none';e.classList.toggle('v1',on);if(on)f=true}}
function focusView(){const R=$('viewRow'),c=rect(R),mid=c.left+c.width/2;let best=null,bd=1e9;for(const e of R.children){if(!e.classList.contains('vc'))continue;const r=rect(e),d=Math.abs(r.left+r.width/2-mid);if(d<bd){bd=d;best=e}}
 R.querySelectorAll('.vc.focus').forEach(e=>e!==best&&e.classList.remove('focus'));if(best&&+$('viewSl').max>4)best.classList.add('focus')}
function closeView(){const wz=VIEWMODE==='zone'||VIEWMODE==='hand'||VIEWMODE==='emb',back=wz&&VPEEK!=null&&VPEEK===(opps()[0]?.interactionId||'x');document.documentElement.classList.remove('vpeek');$('view').classList.remove('show');$('viewBtns').innerHTML='';$('viewRow').innerHTML='';$('viewRow').dataset.sig='';VIEWMODE=null;if(!G)return;if(back&&!closeView.busy&&typeof refresh==='function'){closeView.busy=1;try{refresh()}finally{closeView.busy=0}}else render()}
function viewHand(){if(VIEWMODE==='hand')return closeView();if(PK&&PK.reopen&&isMine()&&G.waiting_for.type!=='Priority'&&opps()[0]?.response?.type==='schema'){return PK.reopen()}const hand=G.players[ME].hand;openView('Your hand',`${hand.length} cards`,hand.map(id=>{const o=obj(id);return{name:o?.name,on:!!(byRef[id]||[]).some(c=>{const a=surf(c,'action')[0]?.code;return a&&a!=='tapLandForMana'}),
  click:ev=>{if(!byRef[id])return;closeView();const c=S.cards.find(x=>x.oid===id);onCardClick(c,{clientX:innerWidth/2,clientY:innerHeight*.6})}}}),[btn('Done',closeView,'go')],'hand')}
function openZone(o,z,ev){if(z==='lib'){const pi=SEAT(o),t=visTop(pi),nm=t!=null?G.objects[t].name:KTOP[pi]?.name;if(!nm)return;if(o==='me'&&t!=null&&castable(t))return onCardClick({id:'c'+t,oid:t,o:G.objects[t],name:nm,owner:'me',ctrl:'me',zone:'lib'},ev||{clientX:innerWidth/2,clientY:innerHeight*.6});return inspectX({dataset:{name:nm,tip:'Top card of '+(o==='me'?'your library':whoLabel(o)+"'s library")}})}const cs=inZ(o,z),who=o==='me'?'Your':"Opponent's",nc=cs.filter(c=>castable(c.oid)).length;
 openView(`${who} ${z==='gy'?'graveyard':'exile'}`,`${cs.length} card${cs.length===1?'':'s'}`+(nc?` · ${nc} you can cast or use (glowing)`:''),cs.slice().reverse().map(c=>({name:c.name,oid:c.oid,read:()=>inspect(c),on:castable(c.oid),click:castable(c.oid)?ev=>{closeView();onCardClick(c,{clientX:ev.clientX||innerWidth/2,clientY:ev.clientY||innerHeight*.6})}:null})),[btn('Done',closeView,'go')],'zone');if(typeof zoneCosts==='function')zoneCosts()}
function openEmblems(){if(VIEWMODE==='emb')return closeView();const l=S.cards.filter(c=>c.zone==='cmd'&&!c.cmdr);if(!l.length)return;const mine=l.filter(c=>c.owner==='me'),th=l.filter(c=>c.owner!=='me'),bits=[];if(mine.length)bits.push(mine.length+' yours');if(th.length)bits.push(th.length+(opps().length>1?' opponents\'':' opponent\'s'));openView('Emblems',bits.join(' · '),[...mine,...th].map(c=>({name:c.name,cap:c.owner==='me'?'Yours':P[c.owner]?.name||'Opponent',cls:c.owner==='me'?'eme':'eop',read:()=>inspect(c)})),[btn('Done',closeView,'go')],'emb')}
function openStack(){if(!S.stack.length)return;if(SX&&SX.mode==='view')return sxClose();if(!SX)sxOpen('view')}
function peekShow(name,at){const p=$('peek');p.innerHTML=faceHTML(name);const near=window.NT_PEEK==='near'&&at&&at.isConnected&&at.closest('.board')&&!document.documentElement.classList.contains('ph');p.classList.toggle('near',!!near);if(near){const r=at.getBoundingClientRect(),W=Math.round(Math.min(380,Math.max(250,innerHeight*.3))),H=W*1.4,g=16;let x=r.right+g;if(x+W>innerWidth-10)x=r.left-g-W;if(x<10)x=Math.max(10,Math.min(innerWidth-W-10,r.left+r.width/2-W/2));const y=Math.max(10,Math.min(innerHeight-H-10,r.top+r.height/2-H/2));p.style.setProperty('--px',x+'px');p.style.setProperty('--py',y+'px');p.style.setProperty('--pw',W+'px')}p.classList.add('show')}

{const h0=hud;hud=function(){h0.apply(this,arguments);if(hud.q)return;hud.q=requestAnimationFrame(()=>{hud.q=0;const b=document.querySelector('.bar')?.getBoundingClientRect(),l=b?Math.round(b.left):0;if(G&&!S.over&&Math.abs(l-(hud.l||0))>8){hud.l=l;render()}})}}

function drawRevealAny(src){const ids=G.waiting_for.data.cards.slice(),fake=ids.map(id=>({id:'rv'+id}));PK={seq:false,min:0,max:ids.length,cands:fake,conf:null};picked=fake.map(c=>c.id);
 const go=()=>{const cards=picked.map(x=>+x.slice(2));closeView();doA(ME,{type:'SelectCards',data:{cards}})};
 const conf=btn('Confirm','','go');conf.onclick=go;PK.conf=conf;$('b1').style.display='none';
 setStatus('Reveal cards'+(src?' · '+esc(src):''),'Choose any number, then Confirm');
 openView('Reveal cards'+(src?' · '+esc(src):''),'Choose any number, then Confirm',ids.map(id=>({name:obj(id)?.name||'',cid:'rv'+id,click:()=>togglePick('rv'+id)})),[btn('All',()=>{picked=fake.map(c=>c.id);pkSync()}),btn('None',()=>{picked=[];pkSync()}),conf],'prompt');pkSync()}
function drawTB(sv,cands,look){const n=cands.length,low=sv?'Graveyard':'Bottom';let top=cands.map(c=>c.id),bot=[];
 const nm=id=>refName(cands.find(c=>c.id===id));
 const done=()=>{closeView();submit({type:'select',data:{choiceIds:top.slice()}})};
 const conf=btn('Done','','go');conf.onclick=done;
 const flip=btn(sv?'All to graveyard':'All to bottom',()=>{if(top.length){bot=bot.concat(top);top=[]}else{top=top.concat(bot);bot=[]}draw()});
 openView(look?'Look at the top '+n:(sv?'Surveil ':'Scry ')+n,'',[],look?[conf]:[flip,conf],'prompt');
 const R=$('viewRow');R.classList.add('tbr');$('viewSl').parentElement.style.visibility='hidden';
 const W=document.createElement('div');W.className=look?'tbw look':'tbw';R.innerHTML='';R.append(W);
 const lane=(k,lab,hint)=>{const l=document.createElement('div');l.className='tbl tb-'+k;l.dataset.k=k;l.innerHTML=`<div class="tbh"><b>${lab}</b><span>${hint}</span></div><div class="tbc"></div>`;W.append(l);return l.querySelector('.tbc')};
 const T=lane('top','Top of library','Left card is drawn first'),B=lane('bot',sv?'Graveyard':'Bottom of library',sv?'These go to your graveyard':'These go under your library');if(look)B.parentElement.style.display='none';
 const move=(id,k,i)=>{top=top.filter(x=>x!==id);bot=bot.filter(x=>x!==id);const a=k==='top'?top:bot;a.splice(i==null?a.length:Math.min(i,a.length),0,id);draw()};
 function card(id,k,i){const d=document.createElement('div');d.className='vc tbv';d.dataset.name=nm(id);d.innerHTML=faceHTML(nm(id));
  if(k==='top'&&top.length>1){const e=document.createElement('em');e.textContent=i+1;d.append(e)}
  let st=null,gh=null,lt=0;
  d.addEventListener('contextmenu',ev=>{ev.preventDefault();peekShow(nm(id));setTimeout(()=>$('peek').classList.remove('show'),2200)});
  d.addEventListener('pointerdown',ev=>{if(ev.button)return;st={x:ev.clientX,y:ev.clientY,id:ev.pointerId};clearTimeout(lt);lt=setTimeout(()=>{if(st&&!gh){st.held=true;peekShow(nm(id))}},450)});
  d.addEventListener('pointermove',ev=>{if(!st||st.id!==ev.pointerId)return;const dx=ev.clientX-st.x,dy=ev.clientY-st.y;
   if(!gh&&Math.hypot(dx,dy)>8){clearTimeout(lt);$('peek').classList.remove('show');d.setPointerCapture(ev.pointerId);const r=d.getBoundingClientRect();gh=d.cloneNode(true);gh.classList.add('tbg');gh.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:9999;pointer-events:none`;document.body.append(gh);st.ox=st.x-r.left;st.oy=st.y-r.top;d.classList.add('tbx')}
   if(gh){gh.style.left=ev.clientX-st.ox+'px';gh.style.top=ev.clientY-st.oy+'px';W.querySelectorAll('.tbl').forEach(l=>l.classList.toggle('tbo',hit(l,ev)))}});
  const end=ev=>{clearTimeout(lt);if(!st)return;const s=st;st=null;if(s.held){$('peek').classList.remove('show');return}
   if(!gh){if(ev.type==='pointerup'){if(look)move(id,'top',0);else move(id,k==='top'?'bot':'top')}return}
   gh.remove();gh=null;d.classList.remove('tbx');W.querySelectorAll('.tbl').forEach(l=>l.classList.remove('tbo'));
   const l=[...W.querySelectorAll('.tbl')].find(l=>hit(l,ev));if(!l||ev.type!=='pointerup')return draw();
   const cs=[...l.querySelectorAll('.tbv:not(.tbx)')];let ix=cs.findIndex(c=>{const r=c.getBoundingClientRect();return ev.clientX<r.left+r.width/2});if(ix<0)ix=cs.length;move(id,l.dataset.k,ix)};
  d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);return d}
 const hit=(l,ev)=>{const r=l.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom};
 function draw(){T.innerHTML='';B.innerHTML='';top.forEach((id,i)=>T.append(card(id,'top',i)));bot.forEach((id,i)=>B.append(card(id,'bot',i)));
  if(!top.length)T.innerHTML='<p class="tbe">Nothing on top</p>';if(!bot.length)B.innerHTML=`<p class="tbe">Tap or drag a card here</p>`;
  $('viewS').textContent=look?'Put them back in any order · drag to reorder, or tap a card to put it on top':(sv?`${top.length} on top · ${bot.length} to graveyard`:`${top.length} on top · ${bot.length} on bottom`)+' · tap a card to move it, drag to reorder';
  flip.textContent=top.length?(sv?'All to graveyard':'All to bottom'):'All to top'}
 draw()}
let LASTCOL=null;
function wheelOff(){const w=document.getElementById('mwheel');if(w)w.remove();document.removeEventListener('keydown',wheelKey,true)}
let WK=null;function wheelKey(e){if(!WK)return;if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toUpperCase();if(e.key==='Escape'&&WK.cancel){e.preventDefault();e.stopPropagation();return WK.cancel()}if(e.key==='Backspace'&&WK.undo){e.preventDefault();e.stopPropagation();return WK.undo()}if(WK.has[k]){e.preventDefault();e.stopPropagation();WK.pick(k)}}
function manaWheel({title,opts,count=1,cancel,colorless,el}){wheelOff();const ok=Object.keys(opts).filter(k=>opts[k]);if(!ok.length)return false;
 const keys=colorless||opts.C?['W','U','B','R','G','C']:['W','U','B','R','G'],GL={W:'#f6e9a8',U:'#6fb6ff',B:'#b48cff',R:'#ff7a5c',G:'#55d38a',C:'#cfc7ff'},MS={W:'w',U:'u',B:'b',R:'r',G:'g',C:'c'},NM={W:'white',U:'blue',B:'black',R:'red',G:'green',C:'colourless'};
 const w=document.createElement('div');w.id='mwheel';const n=keys.length,st=2*Math.PI/n,gp=.012,arc=(r0,r1,a0,a1)=>{const p=(r,a)=>[150+r*Math.sin(a),150-r*Math.cos(a)],[x0,y0]=p(r1,a0),[x1,y1]=p(r1,a1),[x2,y2]=p(r0,a1),[x3,y3]=p(r0,a0);return`M${x0},${y0}A${r1},${r1} 0 0 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 0 0 ${x3},${y3}Z`};
 let svg='';keys.forEach((k,i)=>{const a0=i*st-st/2+gp,a1=(i+1)*st-st/2-gp,m=(a0+a1)/2,x=150+100*Math.sin(m),y=150-100*Math.cos(m);svg+=`<g class="seg${opts[k]?'':' off'}${LASTCOL===k&&opts[k]?' last':''}" data-k="${k}" style="--gc:${GL[k]}"><path d="${arc(58,146,a0,a1)}"/><foreignObject x="${x-24}" y="${y-24}" width="48" height="48"><div xmlns="http://www.w3.org/1999/xhtml" class="mwi"><i class="ms ms-${MS[k]}"></i></div></foreignObject></g>`});
 w.innerHTML=`<svg viewBox="0 0 300 300">${svg}</svg><div class="hub${cancel?' can':''}"><b>${esc(title||'Choose a colour')}</b><span class="hs">${count>1?`0 of ${count}`:cancel?'tap to cancel':'pick a colour'}</span><div class="pips"></div></div>`;
 document.body.append(w);const picks=[],hs=w.querySelector('.hs'),pp=w.querySelector('.pips'),paint=()=>{pp.innerHTML=picks.map(p=>`<i class="ms ms-${MS[p]}" style="color:${GL[p]}"></i>`).join('');hs.textContent=count>1?`${picks.length} of ${count}`:cancel?'tap to cancel':'pick a colour'};
 const pick=k=>{if(!opts[k])return;LASTCOL=k;sfx('tap');if(count<=1){wheelOff();WK=null;return opts[k]([k])}picks.push(k);paint();if(picks.length>=count){const p=picks.slice();wheelOff();WK=null;opts[k](p)}};
 WK={has:Object.fromEntries(ok.map(k=>[k,1])),pick,cancel:cancel?()=>{wheelOff();WK=null;cancel()}:null,undo:count>1?()=>{picks.pop();paint()}:null};
 w.querySelectorAll('.seg').forEach(g=>{g.onclick=e=>{e.stopPropagation();pick(g.dataset.k)};g.oncontextmenu=e=>{e.preventDefault();if(count>1&&picks.length){picks.pop();paint()}}});
 if(cancel)w.querySelector('.hub').onclick=e=>{e.stopPropagation();WK&&WK.cancel&&WK.cancel()};
 const src=(el&&el.isConnected&&el.offsetParent?el:null)||title&&[...document.querySelectorAll('#mFront .card,#mBack .card,.card')].find(c=>c.dataset.n===title&&c.offsetParent&&!c.closest('#viewRow'));let x=innerWidth/2,y=innerHeight*.5;if(src){const r=(src.querySelector('.face')||src).getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}
 const R=150;x=Math.max(R+10,Math.min(innerWidth-R-10,x));y=Math.max(R+10,Math.min(innerHeight-R-10,y));w.style.left=x+'px';w.style.top=y+'px';requestAnimationFrame(()=>w.classList.add('show'));
 document.addEventListener('keydown',wheelKey,true);return true}
{const c0=closeUI;closeUI=function(){wheelOff();WK=null;return c0.apply(this,arguments)}}
{const d0=drawMana;drawMana=function(title,spec,cands){const d=spec.data,ex=d.escape,opts=cands.filter(c=>c.id!==ex),groups=d.groups||[{group:0}],grp=c=>surf(c,'mana')[0]?.index??0,K={w:'W',u:'U',b:'B',r:'R',g:'G',c:'C'};
  const col=c=>{const m=surf(c,'mana')[0],v=surf(c,'value')[0];if(v&&v.value==='life')return null;const sy=m?.symbols||[];return sy.length===1?K[manaCls(sy[0])]||null:null};
  if(!opts.length||opts.some(c=>!col(c)))return d0.apply(this,arguments);
  const byG={};opts.forEach(c=>{(byG[grp(c)]=byG[grp(c)]||{})[col(c)]=c});const gl=groups.map(g=>g.group??0),send=ids=>submit({type:'manaGroups',data:{choiceIds:ids,count:1}});
  const any=new Set(opts.map(col));if(groups.length<=1&&any.size===1){return send([opts[0].id])}
  const o={};any.forEach(k=>o[k]=ks=>{if(groups.length<=1)return send([byG[gl[0]]?.[ks[0]]?.id??opts.find(c=>col(c)===ks[0]).id]);send(ks.map((kk,i)=>(byG[gl[i]]||{})[kk]?.id??(byG[gl[i]]&&Object.values(byG[gl[i]])[0]?.id)))});
  const nm=ctxName();setStatus('Choose a colour'+(nm?' · '+esc(nm):''),groups.length>1?`One for each of ${groups.length} symbols`:'');$('b1').style.display='none';
  const sid=ctxId();let sel=null;try{sel=sid!=null?cardEl(sid):null}catch(e){}if(!manaWheel({el:sel,title:nm||'Choose a colour',opts:o,count:Math.max(1,groups.length),cancel:ex?()=>send([ex]):null}))return d0.apply(this,arguments)}}

function stkTgt(c){const lt=G?.waiting_for?.data?.selection?.current_legal_targets,o=opps()[0],list=o?(o.response.type==='exactChoices'?o.response.data.choices:o.response.data.candidates)||[]:[];if(!Array.isArray(lt)||lt.length!==list.length)return null;const t=lt[list.indexOf(c)],id=t&&typeof t==='object'?(t.Object??t.object):null;return id==null?null:S.stack.find(x=>x.oid===+id)||null}
