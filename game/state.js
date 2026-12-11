'use strict';
const $=s=>document.getElementById(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const human=s=>String(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let E=null,G=null,SNAP=null,VI=null,AI='Medium';let ME=0,OP=1;
const KEY=p=>p===ME?'me':'o1';
const IMG={},BIG={};
let imgOK=false,muted=false;

const ST=(()=>{try{return JSON.parse(localStorage.getItem('tt.play')||'{}')}catch{return{}}})();
let SPEED=ST.speed??1,ORDMODE=ST.order===false?'ask':typeof ST.order==='string'?ST.order:'remember',ORD=ST.ord||{},YIELD=ST.yield||{},autoPass=ST.auto??true,KEYS=Object.assign({pass:'space',end:'enter',fc:'control',lands:'q',undo:'z',menu:'m'},ST.keys||{}),REBIND=null,SLEEVE=ST.sleeve==='classic'?'classic':'noctem',PAYMODE=ST.pay==='hand'?'hand':'auto',HOLD=null,BARV=null,CASTCONF=['free','all','off'].includes(ST.cconf)?ST.cconf:'free',STOPS=ST.stops&&Array.isArray(ST.stops.me)&&Array.isArray(ST.stops.op)?ST.stops:{me:[],op:[]},FC=false,fcHold=false,PASS=null,RA=false,lastEv=[],timer=0;
function save(){try{localStorage.setItem('tt.play',JSON.stringify({speed:SPEED,order:ORDMODE,ord:ORD,yield:YIELD,auto:autoPass,keys:KEYS,sleeve:SLEEVE,pay:PAYMODE,cconf:CASTCONF,stops:STOPS,perf:PERF.on}))}catch{}}

const P={me:{name:'You',life:40,cd:{},rc:'#b9a3d6',pg:'radial-gradient(circle at 35% 30%,#f2ead2,#6b5a7a 55%,#1b1220)'},
 o1:{name:'Opponent',life:40,cd:{},rc:'#5fc4a8',pg:'radial-gradient(circle at 35% 30%,#7fd0a0,#1f6a6f 60%,#0d2a35)',mc:'rgba(111,200,170,.3)'}};
const ORDER=['me','o1'],OPPS=['o1'];
const S={cards:[],stack:[],spot:'o1',pin:false,mode:'',active:'me',phase:0,turn:0,over:false};
const CM=new Set(),INFO={};
const ZM={Battlefield:'bf',Hand:'hand',Graveyard:'gy',Exile:'exile',Command:'cmd',Stack:'stack',Library:'lib'};
const PH=['Untap','Upkeep','Draw','Main 1','Combat','Main 2','End'];
function phaseIx(p){p=String(p);if(/Untap/.test(p))return 0;if(/Upkeep/.test(p))return 1;if(/Draw/.test(p))return 2;if(/PostCombat|Main2|SecondMain/.test(p))return 5;if(/PreCombat|^Main1|FirstMain/.test(p))return 3;if(/Combat|Attack|Block|Damage/.test(p))return 4;return 6}
const obj=id=>G.objects[id]||G.objects[String(id)];
const types=o=>o?.card_types?.core_types||[];
const isType=(o,t)=>types(o).includes(t);
const hiddenO=o=>!o||o.name==='Hidden Card'||!o.name||(o.face_down&&o.controller!==ME);
const SH={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G',Colorless:'C',X:'X',Snow:'S'};
function costStr(mc){if(!mc||mc.type==='NoCost')return'';let s=mc.generic?String(mc.generic):'';for(const sh of mc.shards||[]){const k=typeof sh==='string'?sh:JSON.stringify(sh);let l=SH[k];if(!l){const m=Object.keys(SH).find(n=>k.includes(n));l=m?SH[m]:'?'}s+=l}return s}
const BACKOF={},FRONTOF={},BACKN={};
function learnFaces(o){const b=o.back_face&&o.back_face.name,dn=!!(o.transformed||o.modal_back_face);if(dn)BACKN[o.name]=1;if(!b||b===o.name)return;
 if(dn){BACKOF[o.name]=b;FRONTOF[b]=o.name}else if(!BACKN[o.name]){BACKOF[b]=o.name;FRONTOF[o.name]=b}}
function learn(o){if(!o||hiddenO(o))return;try{learnFaces(o)}catch(e){}if(INFO[o.name])return;const ct=o.card_types||{},core=ct.core_types||[];
 const k=core.includes('Land')?'land':core.includes('Creature')?'creature':(core[0]||'artifact').toLowerCase();
 const col=(o.color||[]).map(c=>SH[c]||'').join('');
 INFO[o.name]={k,t:[...(ct.supertypes||[]),...core].join(' ')+((ct.subtypes||[]).length?' — '+ct.subtypes.join(' '):''),c:costStr(o.mana_cost),x:(o.abilities||[]).map(a=>a.description).filter(Boolean).join('\n'),pt:o.power!=null&&core.includes('Creature')?[o.base_power??o.power,o.base_toughness??o.toughness]:null,col,tok:!!(o.is_token||o.is_emblem),emb:!!o.is_emblem};if(o.is_token||o.is_emblem)tokArt(o.name,INFO[o.name])}
const D=c=>INFO[c.name]||{k:'artifact',t:'',c:'',x:'',col:'',pt:null};
const cre=c=>c.zone==='bf'&&isType(c.o,'Creature');
const pw=c=>c.o?.power??0,tf=c=>c.o?.toughness??0;
const inZ=(o,z)=>S.cards.filter(c=>(z==='bf'?c.ctrl:c.owner)===o&&c.zone===z);
const nm=p=>p==='me'?'You':P[p].name;
let PREV=new Map(),PREVLIFE={};let LASTRES=null;
function build(){
 const cards=[],atk={},blk=G.combat?.blocker_to_attacker||{},NP=Math.max(1,G.players.length),prevTop=S.stack.at(-1);
 for(const a of G.combat?.attackers||[])atk[a.object_id]=1;
 const order=new Map();G.battlefield.forEach((id,i)=>order.set(id,i));for(const p of G.players){p.hand.forEach((id,i)=>order.set(id,i));p.graveyard.forEach((id,i)=>order.set(id,i))}G.exile.forEach((id,i)=>order.set(id,i));G.command_zone.forEach((id,i)=>{order.set(id,i);CM.add(id)});
 for(const o of Object.values(G.objects)){const z=ZM[o.zone];learn(o);if(!z||z==='lib')continue;
  const cc=G.commander_cast_count||{};
  const cpn=z==='bf'&&!hiddenO(o)&&o.printed_ref&&o.base_printed_ref&&o.printed_ref.oracle_id!==o.base_printed_ref.oracle_id&&o.printed_ref.face_name&&o.printed_ref.face_name!==o.name?o.printed_ref.face_name:null;
  cards.push({id:'c'+o.id,oid:o.id,o,cp:cpn?o.name:null,name:hiddenO(o)?null:cpn||o.name,owner:KEY(o.owner),ctrl:KEY(o.controller),zone:z,tapped:!!o.tapped&&z==='bf',
   sick:z==='bf'&&isType(o,'Creature')&&o.entered_battlefield_turn!=null&&o.entered_battlefield_turn>=G.turn_number-((G.active_player-o.controller)%NP+NP)%NP&&!(o.keywords||[]).some(k=>/haste/i.test(JSON.stringify(k))),
   atk:atk[o.id]?(o.controller===ME?'o1':'me'):null,blocking:String(o.id) in blk,cmdr:CM.has(o.id),casts:+(cc[o.id]??cc[String(o.id)]??0),dmg:o.damage_marked||0,tok:!!o.is_token,ord:order.get(o.id)??999})}
 cards.sort((a,b)=>a.ord-b.ord);S.cards=cards;
 S.stack=G.stack.map(it=>{const spell=it.kind?.type==='Spell',src=obj(spell?it.id:it.source_id)||obj(it.source_id);const ab=it.kind?.data?.ability;
  let vn=null,vt=null;const sn=it.kind?.data?.source_name;
  if(!spell&&sn&&(!src||hiddenO(src)||!sn.startsWith(src.name))){const ci=sn.indexOf(': '),dn=ci>0?sn.slice(0,ci):'';
   if(dn&&typeof DNAME!=='undefined'&&Object.values(DNAME).includes(dn)){vn=dn;vt=sn.slice(ci+2);if(!INFO[dn]){INFO[dn]={k:'dungeon',t:'Dungeon',c:'',x:'',col:'',pt:null,tok:true,dun:true};try{tokArt(dn,INFO[dn])}catch{}}}
   else{vn='';vt=sn+(ab?.effect?.type==='VentureInto'?' · venture into the dungeon':'')}}
  const js=JSON.stringify(ab?.targets??it.kind?.data?.targets??''),tgts=[];
  for(const m of js.matchAll(/"(Object|Player)":(\d+)/g)){if(m[1]==='Object'){const c=cards.find(x=>x.oid===+m[2]&&x.zone!=='stack');if(c){if(!tgts.includes(c))tgts.push(c)}else{const se=G.stack.find(x=>x.id===+m[2]);if(se&&se.id!==it.id&&!tgts.some(t=>t.stk==='s'+se.id)){const so=obj(se.kind?.type==='Spell'?se.id:se.source_id);tgts.push({stk:'s'+se.id,name:so&&!hiddenO(so)?so.name+(se.kind?.type==='Spell'?'':' ability'):'a hidden spell'})}}}else if(!tgts.some(t=>t.player===KEY(+m[2])))tgts.push({player:KEY(+m[2])})}
  const tgt=tgts[0]||null;
  return{id:'s'+it.id,oid:it.id,hid:vn!=null?false:spell?(!src||hiddenO(src)):!!(src&&hiddenO(src)),name:vn!=null?vn:src&&!hiddenO(src)?src.name:spell?'Hidden card':'',kind:spell?'sp':'ab',text:vt!=null?vt:ab?.description||human(ab?.effect?.type||''),ctrl:KEY(it.controller??src?.controller),tgt,tgts,harm:tgt?(tgt.player?tgt.player!==KEY(it.controller):tgt.ctrl!==KEY(it.controller)):true}});
 if(prevTop&&!prevTop.hid&&prevTop.name&&!S.stack.some(x=>x.oid===prevTop.oid))LASTRES={name:prevTop.name,oid:prevTop.oid,ctrl:prevTop.ctrl,kind:prevTop.kind,text:prevTop.text,t:performance.now()};
 {const oi=typeof OP==='number'&&OP!==ME?OP:G.players.findIndex((x,i)=>i!==ME);for(const p of ORDER){P[p].life=G.players[p==='me'?ME:oi]?.life??P[p].life;P[p].cd={}}}
 for(const e of G.commander_damage||[]){const t=KEY(e.player),so=obj(e.commander);if(e.damage>0)P[t].cd[so?KEY(so.owner):'o1']=(P[t].cd[so?KEY(so.owner):'o1']||0)+e.damage}
 S.active=KEY(G.active_player);S.phase=phaseIx(G.phase);S.turn=Math.ceil(G.turn_number/2);S.over=G.waiting_for.type==='GameOver'}

const FR={W:'linear-gradient(#efe6c8,#c9bd96)',B:'linear-gradient(#4a4150,#221c27)',U:'linear-gradient(#3b7fbe,#1b4774)',G:'linear-gradient(#3f8a52,#1f5530)',R:'linear-gradient(#c45a3c,#7a2416)',M:'linear-gradient(#d9b558,#8a6a22)',C:'linear-gradient(#aab3bb,#636c74)',L:'linear-gradient(#93785a,#55412e)'};
const ART={W:['#fbefc4','#b89e5f'],B:['#6d4c80','#140c1a'],U:['#6fb6e4','#123a62'],G:['#8bc977','#1d4824'],R:['#ffb07a','#6a1a10'],M:['#f0d58a','#5f3d6a'],C:['#d5dbe0','#4b535a']};
const GL={creature:'<path d="M50 30a11 11 0 1 1 0 22a11 11 0 1 1 0-22zM26 92c2-20 12-32 24-32s22 12 24 32z"/>',land:'<path d="M0 100L28 52l14 20 20-34 38 62z"/>',artifact:'<circle cx="50" cy="56" r="22" fill="none" stroke="#fff" stroke-width="8"/>',enchantment:'<path d="M50 24l8 22h22l-18 13 7 22-19-13-19 13 7-22-18-13h22z"/>',instant:'<path d="M58 18L30 62h18l-8 36 30-48H52z"/>',sorcery:'<path d="M58 18L30 62h18l-8 36 30-48H52z"/>',planeswalker:'<circle cx="50" cy="50" r="18"/>'};
const pips=s=>[...(s||'')].map(ch=>`<i class="p p-${ch}">${ch}</i>`).join('');
const symCls=a=>{const u=a.toUpperCase();return u==='T'?'tap':u==='Q'?'untap':u.replace(/\//g,'').toLowerCase()};
const sym=t=>esc(t).replace(/\{([\w\/]+)\}/g,(m,a)=>`<i class="ms ms-cost ms-${symCls(a)}${/\//.test(a)&&!/\/P$/i.test(a)?' ms-split':''} sy"></i>`).replace(/\n/g,'<br>');
const selfName=(t,n)=>n?String(t||'').replace(/~/g,n):String(t||'');
const TOKART=(()=>{try{const o=JSON.parse(localStorage.getItem('tt-tokart')||'{}');for(const k in o)if(!o[k])delete o[k];return o}catch{return{}}})(),TOKQ=[];let tokBusy=false;
let TOKDB=null;fetch('../engine/tokens.json').then(r=>r.ok?r.json():null).then(j=>{TOKDB=j?.t||{};let hit=false;for(const n in INFO)if(INFO[n].tok&&!TOKART[n]){delete TOKART[n];tokArt(n,INFO[n]);hit=hit||!!TOKART[n]}if(hit&&G)render()}).catch(()=>{TOKDB={}});
function tokPick(name,d){const rows=TOKDB&&TOKDB[name];if(!rows||!rows.length)return null;const pt=d.pt?d.pt.map(String):null,col=[...(d.col||'')].sort().join('');
 const score=r=>(pt&&r[0]===pt[0]&&r[1]===pt[1]?2:0)+([...(r[2]||'')].sort().join('')===col?1:0);let best=rows[0];for(const r of rows)if(score(r)>score(best))best=r;return[best[3],best[4]]}
function tokArt(name,d){if(TOKART[name])return;const p=tokPick(name,d);if(p){TOKART[name]=p;for(const id in EL)if(EL[id].dataset.n===name)EL[id].dataset.n='~';return}if(!TOKDB||TOKART[name]!==undefined||TOKQ.some(x=>x[0]===name))return;TOKQ.push([name,d]);tokPump()}
async function tokPump(){if(tokBusy)return;tokBusy=true;
 while(TOKQ.length){const[name,d]=TOKQ.shift();const nm=name.replace(/"/g,''),base=d.dun?`include:extras t:dungeon !"${nm}"`:d.emb?`include:extras t:emblem "${nm.replace(/\s*emblem\s*/i,' ').trim()}"`:`include:extras t:token !"${nm}"`,col=d.dun||d.emb?'':d.col?' c='+d.col.toLowerCase():' c:c',pt=d.dun||d.emb?'':d.pt?` pow=${d.pt[0]} tou=${d.pt[1]}`:'';let hit=null;
  let tried=0;for(const q of[base+pt+col,base+col,base]){tried++;try{const r=await fetch('https://api.scryfall.com/cards/search?unique=art&order=released&dir=desc&q='+encodeURIComponent(q),{headers:{Accept:'application/json'}});if(r.status===429){TOKQ.unshift([name,d]);await new Promise(r=>setTimeout(r,1500));tried=-1;break}if(r.ok){const j=await r.json();const c=(j.data||[]).find(c=>c.image_uris||c.card_faces?.[0]?.image_uris);if(c){const u=c.image_uris||c.card_faces[0].image_uris;hit=[u.normal,u.large];break}}}catch{}await new Promise(r=>setTimeout(r,120))}
  if(tried<0)continue;TOKART[name]=hit;if(hit){try{const keep={};for(const k in TOKART)if(TOKART[k])keep[k]=TOKART[k];localStorage.setItem('tt-tokart',JSON.stringify(keep))}catch{}}else console.warn('No token art found for',name)
  if(hit){for(const id in EL)if(EL[id].dataset.n===name)EL[id].dataset.n='~';if(G)render()}}
 tokBusy=false}
const backUrl=(n,big)=>{const f=BACKOF[n],u=f&&(big?BIG[f]||IMG[f]:IMG[f]);if(u&&u.includes('/front/'))return u.replace('/front/','/back/');return'https://api.scryfall.com/cards/named?exact='+encodeURIComponent(f||n)+'&format=image&face=back&version='+(big?'large':'normal')};
const url=(n,big)=>(BACKOF[n]||BACKN[n])&&!TOKART[n]&&!INFO[n]?.tok?backUrl(n,big):TOKART[n]?TOKART[n][big?1:0]:INFO[n]?.tok?'data:,':IMG[n]&&!big?IMG[n]:BIG[n]&&big?BIG[n]:'https://api.scryfall.com/cards/named?exact='+encodeURIComponent(n)+'&format=image&version='+(big?'large':'normal');
function faceHTML(name,extra=''){
 if(!name)return backHTML;
 const d=INFO[name]||{k:'artifact',t:'',c:'',x:'',col:'',pt:null},cl=d.col.length>1?'M':(d.col||'C'),fr=d.k==='land'?'L':cl,a=ART[cl]||ART.C;
 if(imgOK&&(!d.tok||TOKART[name]))return `<div class="face"><div class="f real"><div class="nb"><b>${esc(name)}</b><span class="mc">${pips(d.c)}</span></div>`+
  `<div class="tl">${esc(d.t)}</div><div class="tx">${sym(d.x)}</div>${d.pt?`<div class="pt">${d.pt[0]}/${d.pt[1]}</div>`:''}`+
  `<img alt="" draggable="false" src="${url(name)}" onload="this.classList.add('ok');this.parentNode.classList.add('shown')" onerror="this.parentNode.classList.add('noimg');this.remove()"></div>${extra}</div>`;
 return `<div class="face"><div class="f${d.tok?' tok':''}" style="--fr:${FR[fr]||FR.C}"><div class="nb"><b>${esc(name)}</b><span class="mc">${pips(d.c)}</span></div>`+
 `<div class="art" style="background:radial-gradient(circle at 30% 25%,${a[0]},${a[1]})"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" fill="rgba(255,255,255,.28)">${GL[d.k]||GL.artifact}</svg></div>`+
 `<div class="tl">${esc(d.t)}</div><div class="tx">${sym(d.x)}</div>${d.pt?`<div class="pt">${d.pt[0]}/${d.pt[1]}</div>`:''}`+
 `${imgOK?`<img alt="" draggable="false" src="${url(name)}" onload="this.classList.add('ok')" onerror="this.remove()">`:''}</div>${extra}</div>`}
const abHTML=(name,text)=>faceHTML(name,`<div class="abl${String(text||'').length>170?' lg':''}"><b>Ability</b><span>${sym(selfName(text,name))}</span></div>`);
const BACKURL='https://backs.scryfall.io/large/0/a/0aeebaf5-8c7d-4636-9e82-8c27447861f7.jpg';
const SLV='<div class="face"><div class="back"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="10.5" fill="none" stroke="#9b82ff" stroke-width="1.8"/><path d="M8 9a7 7 0 0 0 9 9" fill="none" stroke="#ebe6f7" stroke-width="1.8" stroke-linecap="round"/></svg></div></div>';let backHTML=SLV;
const setBacks=()=>{if(SLEEVE!=='classic'){backHTML=SLV;return}backHTML=`<div class="face"><div class="back"><img class="bkimg" alt="" draggable="false" src="${BACKURL}" onerror="this.remove()"></div></div>`};

