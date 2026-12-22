'use strict';
const $=s=>document.getElementById(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const human=s=>String(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let E=null,G=null,SNAP=null,VI=null,AI='Medium';let ME=0,OP=1,OPS=[1];
const KEY=p=>p===ME?'me':'o'+(OPS.indexOf(p)+1||1);
const SEAT=k=>k==='me'?ME:(OPS[(parseInt(String(k).slice(1))||1)-1]??OP);
const PLR=id=>G&&(G.players.find(x=>x.id===id)||G.players[id]);
const IMG={},BIG={};try{const m=JSON.parse(localStorage.getItem('tt-artmap')||'{}');for(const k in m)if(Array.isArray(m[k])){IMG[k]=m[k][0];BIG[k]=m[k][1]||m[k][0]}}catch{}
function imgRetry(i,fr){{const s0=i.getAttribute('src'),b=typeof artBack==='function'&&artBack(s0);if(b&&typeof artQueue==='function'&&s0.includes('/c/')){try{artQueue(decodeURIComponent(s0.split('/c/')[1].split('/')[1].split('?')[0]))}catch{}}if(b){i.dataset.r=0;i.removeAttribute('src');i.src=b;return}}const n=+(i.dataset.r||0),s=i.getAttribute('src');if(n<3&&s&&!s.startsWith('data:')){i.dataset.r=n+1;setTimeout(()=>{if(!i.isConnected)return;const nm=i.closest('.card,[data-name]'),k=nm&&(nm.dataset.n||nm.dataset.name),u=k&&IMG[k]&&s.includes('api.scryfall.com')?IMG[k]:s;i.removeAttribute('src');i.src=u},600*(n+1)+Math.random()*500);return}if(fr&&i.parentNode)i.parentNode.classList.add('noimg');i.remove()}
let imgOK=false,muted=false;

const ST=(()=>{try{return JSON.parse(localStorage.getItem('tt.play')||'{}')}catch{return{}}})();
let SPEED=ST.speed??1,ORDMODE=ST.order===false?'ask':typeof ST.order==='string'?ST.order:'remember',ORD=ST.ord||{},YIELD=ST.yield||{},autoPass=ST.auto??true,KEYS=Object.assign({pass:'space',end:'enter',fc:'control',lands:'q',undo:'z',menu:'m'},ST.keys||{}),REBIND=null,SLEEVE=ST.sleeve==='classic'?'classic':'noctem',PAYMODE=ST.pay==='hand'?'hand':'auto',HOLD=null,BARV=null,CASTCONF=['free','all','off'].includes(ST.cconf)?ST.cconf:'free',STOPS=ST.stops&&Array.isArray(ST.stops.me)&&Array.isArray(ST.stops.op)?ST.stops:{me:[],op:[]},CSTOP=typeof ST.cstop==='boolean'?ST.cstop:null,FC=false,fcHold=false,PASS=null,RA=false,lastEv=[],timer=0;
function save(){try{localStorage.setItem('tt.play',JSON.stringify({speed:SPEED,order:ORDMODE,ord:ORD,yield:YIELD,auto:autoPass,keys:KEYS,sleeve:SLEEVE,pay:PAYMODE,cconf:CASTCONF,stops:STOPS,cstop:CSTOP,perf:PERF.on}))}catch{}}

const P={me:{name:'You',life:40,cd:{},rc:'#b9a3d6',pg:'radial-gradient(circle at 35% 30%,#f2ead2,#6b5a7a 55%,#1b1220)'},
 o1:{name:'Opponent',life:40,cd:{},rc:'#5fc4a8',pg:'radial-gradient(circle at 35% 30%,#7fd0a0,#1f6a6f 60%,#0d2a35)',mc:'rgba(111,200,170,.3)'}};
const PAL={o2:{rc:'#e8a25a',pg:'radial-gradient(circle at 35% 30%,#f6c98a,#9a5a26 60%,#3a1c0c)',mc:'rgba(232,162,90,.3)'},o3:{rc:'#6aa6ea',pg:'radial-gradient(circle at 35% 30%,#a8cdf6,#2e5f9a 60%,#0e1f3a)',mc:'rgba(106,166,234,.3)'},o4:{rc:'#e06a8e',pg:'radial-gradient(circle at 35% 30%,#f3a6bd,#8e2f4f 60%,#36101e)',mc:'rgba(224,106,142,.3)'},o5:{rc:'#c9c26a',pg:'radial-gradient(circle at 35% 30%,#ece59e,#7c7428 60%,#2c290c)',mc:'rgba(201,194,106,.3)'}};
const seatP=k=>P[k]||(P[k]={name:'Opponent '+k.slice(1),life:P.me.life,cd:{},...(PAL[k]||PAL.o2)});
let ORDER=['me','o1'],OPPS=['o1'];
const S={cards:[],stack:[],spot:'o1',pin:false,mode:'',active:'me',phase:0,turn:0,over:false};
const CM=new Set(),INFO={};
const ZM={Battlefield:'bf',Hand:'hand',Graveyard:'gy',Exile:'exile',Command:'cmd',Stack:'stack',Library:'lib'};
const PH=['Untap','Upkeep','Draw','Main 1','Combat','Main 2','End'];
function cstop(){return CSTOP===null?!!(typeof rankedOf==='function'&&rankedOf()):CSTOP}
function compStop(mine){const p=String(G?.phase||'');return p==='Upkeep'?mine:/^Declare(Attackers|Blockers)$/.test(p)?(G.combat?.attackers||[]).length>0:p==='End'?!mine:false}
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
let PREV=new Map(),PREVLIFE={},SPOTK='';let LASTRES=null;
function seatsSync(){if(!G||!Array.isArray(G.players))return;const ops=G.players.map((x,i)=>x.id??i).filter(i=>i!==ME);
 if(ops.join()!==OPS.join()){OPS=ops;OPPS=ops.map((_,i)=>'o'+(i+1));ORDER=['me',...OPPS];OPPS.forEach(seatP);if(S.spot!=='me'&&!OPPS.includes(S.spot))S.spot='o1';const sb=$('seats');if(sb)sb.innerHTML=''}
 if(OPS.length>1&&G.active_player!=null&&G.active_player!==ME){const tk=G.turn_number+'|'+G.active_player;if(tk!==SPOTK){SPOTK=tk;const k=KEY(G.active_player);if(OPPS.includes(k))S.spot=k}}
 if(S.spot!=='me')OP=SEAT(S.spot)}
function oppTurn(short){if(OPS.length<2||!G)return"Opponent's turn";let n=P[KEY(G.active_player)]?.name||'';if(short){n=n.split(/[\s,]/)[0];if(n.length>10)n=''}return n?n+"'s turn":"Opponent's turn"}
function outWatch(){const out=!!(G&&!S.over&&Array.isArray(G.players)&&G.players.length>2&&(G.players.find(p=>p.id===ME)||{}).is_eliminated);document.documentElement.classList.toggle('tt-out',out);let el=document.getElementById('outPill');
 if(!out){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.id='outPill';el.innerHTML='<span>You’re out · watching the rest of the game</span><button type="button">Leave game</button>';el.querySelector('button').onclick=()=>{try{if(!window.MP_ROOM)localStorage.removeItem('tt.resume')}catch{}location.href=window.MP_ROOM?'/online':'/play'};document.body.append(el)}}
function spotTo(k){if(!OPPS.includes(k)||S.spot===k)return;S.spot=k;OP=SEAT(k);refresh()}
function build(){seatsSync();
 const cards=[],atk={},blk=G.combat?.blocker_to_attacker||{},NP=Math.max(1,G.players.length),prevTop=S.stack.at(-1);
 for(const a of G.combat?.attackers||[])atk[a.object_id]=a.defending_player!=null?KEY(a.defending_player):1;
 const order=new Map();G.battlefield.forEach((id,i)=>order.set(id,i));for(const p of G.players){p.hand.forEach((id,i)=>order.set(id,i));p.graveyard.forEach((id,i)=>order.set(id,i))}G.exile.forEach((id,i)=>order.set(id,i));G.command_zone.forEach((id,i)=>{order.set(id,i);CM.add(id)});
 for(const o of Object.values(G.objects)){const z=ZM[o.zone];learn(o);if(!z||z==='lib')continue;
  const cc=G.commander_cast_count||{};
  const cpn=z==='bf'&&!hiddenO(o)&&o.printed_ref&&o.base_printed_ref&&o.printed_ref.oracle_id!==o.base_printed_ref.oracle_id&&o.printed_ref.face_name&&o.printed_ref.face_name!==o.name?o.printed_ref.face_name:null;
  cards.push({id:'c'+o.id,oid:o.id,o,cp:cpn?o.name:null,name:hiddenO(o)?null:cpn||o.name,owner:KEY(o.owner),ctrl:KEY(o.controller),zone:z,tapped:!!o.tapped&&z==='bf',
   sick:z==='bf'&&isType(o,'Creature')&&o.entered_battlefield_turn!=null&&o.entered_battlefield_turn>=G.turn_number-((G.active_player-o.controller)%NP+NP)%NP&&!(o.keywords||[]).some(k=>/haste/i.test(JSON.stringify(k))),
   atk:atk[o.id]?(typeof atk[o.id]==='string'?atk[o.id]:o.controller===ME?'o1':'me'):null,blocking:String(o.id) in blk,cmdr:CM.has(o.id),casts:+(cc[o.id]??cc[String(o.id)]??0),dmg:o.damage_marked||0,tok:!!o.is_token,ord:order.get(o.id)??999})}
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
 for(const p of ORDER){seatP(p);P[p].life=PLR(SEAT(p))?.life??P[p].life;P[p].cd={}}
 for(const e of G.commander_damage||[]){const t=KEY(e.player),so=obj(e.commander);if(e.damage>0)P[t].cd[so?KEY(so.owner):'o1']=(P[t].cd[so?KEY(so.owner):'o1']||0)+e.damage}
 S.active=KEY(G.active_player);S.phase=phaseIx(G.phase);S.turn=Math.ceil(G.turn_number/Math.max(2,G.players.length));S.over=G.waiting_for.type==='GameOver'}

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
  let tried=0;const role=/ Role$/.test(nm)&&!d.dun&&!d.emb;if(role){try{const r=await fetch('https://api.scryfall.com/cards/search?unique=art&order=released&dir=desc&q='+encodeURIComponent('include:extras t:role'),{headers:{Accept:'application/json'}});if(r.ok){const j=await r.json(),want=nm.replace(/ Role$/,'').toLowerCase();for(const c of j.data||[]){const f=(c.card_faces||[]).find(f=>f.name.toLowerCase()===want),u=f&&(f.image_uris||c.image_uris);if(u){hit=[u.normal,u.large];break}}}}catch{}tried=1}if(!hit)for(const q of[base+pt+col,base+col,base]){tried++;try{const r=await fetch('https://api.scryfall.com/cards/search?unique=art&order=released&dir=desc&q='+encodeURIComponent(q),{headers:{Accept:'application/json'}});if(r.status===429){TOKQ.unshift([name,d]);await new Promise(r=>setTimeout(r,1500));tried=-1;break}if(r.ok){const j=await r.json();const c=(j.data||[]).find(c=>c.image_uris||c.card_faces?.[0]?.image_uris);if(c){const u=c.image_uris||c.card_faces[0].image_uris;hit=[u.normal,u.large];break}}}catch{}await new Promise(r=>setTimeout(r,120))}
  if(tried<0)continue;TOKART[name]=hit;if(hit){try{const keep={};for(const k in TOKART)if(TOKART[k])keep[k]=TOKART[k];localStorage.setItem('tt-tokart',JSON.stringify(keep))}catch{}}else console.warn('No token art found for',name)
  if(hit){for(const id in EL)if(EL[id].dataset.n===name)EL[id].dataset.n='~';if(G)render()}}
 tokBusy=false}
const backUrl=(n,big)=>{const f=BACKOF[n],u=f&&(big?BIG[f]||IMG[f]:IMG[f]);if(u&&u.includes('/front/'))return u.replace('/front/','/back/');return'https://api.scryfall.com/cards/named?exact='+encodeURIComponent(f||n)+'&format=image&face=back&version='+(big?'display':'grid')};
const ARTHOST='https://noctem-art.noctem.workers.dev';const OWNART=new Set();const FOILS={};
function foilOf(c){const s=c&&c.name&&!c.tok&&FOILS[c.owner];return!!(s&&(s.has(c.name)||s.has(c.name.split(' // ')[0])))}
function deckFoil(d){const s=new Set();for(const e of (d&&d.cards)||[]){if(e&&e.foil&&e.card&&e.card.name&&(e.section==='main'||e.section==='cmdr')){s.add(e.card.name);s.add(e.card.name.split(' // ')[0])}}return[...s].slice(0,250)}
function deckPrintings(d){const rows=[];for(const e of (d&&d.cards)||[]){if(!e||!e.card||e.section==='side'||e.section==='maybe')continue;const c=e.card,s=String(c.set||'').toLowerCase(),n=String(c.num||'');if(!c.name||!/^[a-z0-9]{2,8}$/.test(s)||!/^[^\/?#\s]{1,12}$/.test(n))continue;rows.push({section:e.section==='cmdr'?'Commander':'MainDeck',name:c.name,count:Math.min(99,Math.max(1,+e.qty||1)),printing:{set_code:s,collector_number:n}})}return rows.slice(0,400)}
function prUrl(c,big){const o=c&&c.o,p=o&&o.printing;if(!p||c.owner==='me'||c.tok||!c.name||typeof p.set_code!=='string'||typeof p.collector_number!=='string')return null;const s=p.set_code.toLowerCase(),n=p.collector_number;if(!/^[a-z0-9]{2,8}$/.test(s)||!/^[^\/?#\s]{1,12}$/.test(n))return null;const back=!!(o.transformed||BACKOF[c.name]),sz=big?'large':'normal';if(ARTON)return ARTHOST+'/s/'+sz+'/'+s+'/'+encodeURIComponent(n)+(back?'/back':'')+'.jpg';return 'https://api.scryfall.com/cards/'+s+'/'+encodeURIComponent(n)+'?format=image&version='+(big?'display':'grid')+(back?'&face=back':'')}
function cmdrArt(names){const o={};for(const n of names||[]){const k=IMG[n]?n:n.split(' // ')[0];if(IMG[k])o[n]=[IMG[k],BIG[k]||IMG[k]]}return o}
function applyCmdrArt(st){try{const m=st&&st.match;if(!m||!m.started||!m.decks)return;const ok=u=>typeof u==='string'&&(u.startsWith(ARTHOST+'/')||u.startsWith('https://cards.scryfall.io/')),ch=new Set();for(const k in m.decks){if(+k===st.you)continue;const a=m.decks[k]&&m.decks[k].cart;if(!a||typeof a!=='object')continue;for(const n in a){const v=a[n];if(!Array.isArray(v)||!ok(v[0])||OWNART.has(n))continue;if(IMG[n]!==v[0]){IMG[n]=v[0];BIG[n]=ok(v[1])?v[1]:v[0];ch.add(n)}}}if(!ch.size)return;for(const id in EL){const e=EL[id];if(e&&e.dataset&&ch.has(e.dataset.n))e.dataset.n='~'}if(typeof G!=='undefined'&&G&&typeof render==='function')render()}catch{}}let ARTON=true;
const SCRYIMG=/^https:\/\/cards\.scryfall\.io\/(small|normal|large|art_crop|border_crop|thumb|grid|display|art|crop)\/(front|back)\/[0-9a-f]\/[0-9a-f]\/([0-9a-f-]{36})\.(?:jpg|webp)/,SCRYNAMED=/^https:\/\/api\.scryfall\.com\/cards\/named\?exact=([^&]+)&format=image&version=(small|normal|large|art_crop|border_crop|thumb|grid|display|art|crop)$/,OLDSZ={thumb:'small',grid:'normal',display:'large',art:'art_crop',crop:'border_crop'},NEWSZ={small:'thumb',normal:'grid',large:'display',art_crop:'art',border_crop:'crop'};
function viaArt(u,n){if(typeof u!=='string')return u;if(!ARTON)return(window.TTImg&&TTImg.direct(u))||u;let m=SCRYIMG.exec(u);if(m)return`${ARTHOST}/p/${OLDSZ[m[1]]||m[1]}/${m[2]}/${m[3]}.jpg`+(n?'?n='+encodeURIComponent(n):'');m=SCRYNAMED.exec(u);if(m)return`${ARTHOST}/c/${OLDSZ[m[2]]||m[2]}/${m[1]}`;if(u===BACKURL)return ARTHOST+'/back.jpg';return u}
function artBack(u){if(typeof u!=='string'||!u.startsWith(ARTHOST+'/'))return null;const p=u.slice(ARTHOST.length).split('?')[0].split('/');if(p[1]==='p'&&p.length===5){const id=p[4].replace(/\.(jpg|webp)$/,'');return`https://cards.scryfall.io/${NEWSZ[p[2]]||p[2]}/${p[3]}/${id[0]}/${id[1]}/${id}.webp`}if(p[1]==='c'&&p.length===4)return`https://api.scryfall.com/cards/named?exact=${p[3]}&format=image&version=${NEWSZ[p[2]]||p[2]}`;if(p[1]==='s'&&(p.length===5||p.length===6)){const bk=p.length===6,num=p[4].replace(/\.jpg$/,'');return`https://api.scryfall.com/cards/${p[3]}/${num}?format=image&version=${NEWSZ[p[2]]||'grid'}${bk?'&face=back':''}`}if(p[1]==='back.jpg')return BACKURL;return null}
const url=(n,big)=>{const u=url0(n,big);return viaArt(u,u&&(u===IMG[n]||u===BIG[n])?n:null)};
const url0=(n,big)=>(BACKOF[n]||BACKN[n])&&!TOKART[n]&&!INFO[n]?.tok?backUrl(n,big):TOKART[n]?TOKART[n][big?1:0]:INFO[n]?.tok?'data:,':IMG[n]&&!big?IMG[n]:BIG[n]&&big?BIG[n]:'https://api.scryfall.com/cards/named?exact='+encodeURIComponent(n)+'&format=image&version='+(big?'display':'grid');
function faceHTML(name,extra='',src=null){
 if(!name)return backHTML;
 const d=INFO[name]||{k:'artifact',t:'',c:'',x:'',col:'',pt:null},cl=d.col.length>1?'M':(d.col||'C'),fr=d.k==='land'?'L':cl,a=ART[cl]||ART.C;
 if(imgOK&&(!d.tok||TOKART[name]))return `<div class="face${/\bBattle\b/.test(d.t||'')?' bat':''}"><div class="f real"><div class="nb"><b>${esc(name)}</b><span class="mc">${pips(d.c)}</span></div>`+
  `<div class="tl">${esc(d.t)}</div><div class="tx">${sym(d.x)}</div>${d.pt?`<div class="pt">${d.pt[0]}/${d.pt[1]}</div>`:''}`+
  `<img alt="" draggable="false" src="${src||url(name)}" onload="this.classList.add('ok');this.parentNode.classList.add('shown')" onerror="imgRetry(this,1)"></div>${extra}</div>`;
 return `<div class="face"><div class="f${d.tok?' tok':''}" style="--fr:${FR[fr]||FR.C}"><div class="nb"><b>${esc(name)}</b><span class="mc">${pips(d.c)}</span></div>`+
 `<div class="art" style="background:radial-gradient(circle at 30% 25%,${a[0]},${a[1]})"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" fill="rgba(255,255,255,.28)">${GL[d.k]||GL.artifact}</svg></div>`+
 `<div class="tl">${esc(d.t)}</div><div class="tx">${sym(d.x)}</div>${d.pt?`<div class="pt">${d.pt[0]}/${d.pt[1]}</div>`:''}`+
 `${imgOK?`<img alt="" draggable="false" src="${src||url(name)}" onload="this.classList.add('ok')" onerror="imgRetry(this)">`:''}</div>${extra}</div>`}
const abHTML=(name,text)=>faceHTML(name,`<div class="abl${String(text||'').length>170?' lg':''}"><b>Ability</b><span>${sym(selfName(text,name))}</span></div>`);
const BACKURL='https://backs.scryfall.io/normal/0/a/0aeebaf5-8c7d-4636-9e82-8c27447861f7.jpg';
const SLV='<div class="face"><div class="back"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="10.5" fill="none" stroke="#9b82ff" stroke-width="1.8"/><path d="M8 9a7 7 0 0 0 9 9" fill="none" stroke="#ebe6f7" stroke-width="1.8" stroke-linecap="round"/></svg></div></div>';let backHTML=SLV;
const CRES='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20200%20292%22%3E%3Crect%20width%3D%22200%22%20height%3D%22292%22%20rx%3D%2212%22%20fill%3D%22%238b78c0%22/%3E%3Crect%20x%3D%2210.5%22%20y%3D%2210%22%20width%3D%22179%22%20height%3D%22272%22%20rx%3D%227.5%22%20fill%3D%22%2317142a%22/%3E%3Cpath%20d%3D%22M38.8%2018.4H161.2A19%2019%200%200%200%20180.2%2037.4V140.5Q180.2%20146%20174.2%20146Q180.2%20146%20180.2%20151.5V254.6A19%2019%200%200%200%20161.2%20273.6H38.8A19%2019%200%200%200%2019.8%20254.6V151.5Q19.8%20146%2025.8%20146Q19.8%20146%2019.8%20140.5V37.4A19%2019%200%200%200%2038.8%2018.4Z%22%20fill%3D%22none%22%20stroke%3D%22%237a60b6%22%20stroke-width%3D%221.9%22%20stroke-linejoin%3D%22round%22/%3E%3Cpath%20d%3D%22M27.8%2020.4Q28.88%2025.2%2033.2%2026.4Q28.88%2027.6%2027.8%2032.4Q26.72%2027.6%2022.4%2026.4Q26.72%2025.2%2027.8%2020.4ZM172.2%2020.4Q173.28%2025.2%20177.6%2026.4Q173.28%2027.6%20172.2%2032.4Q171.12%2027.6%20166.8%2026.4Q171.12%2025.2%20172.2%2020.4ZM27.8%20259.6Q28.88%20264.4%2033.2%20265.6Q28.88%20266.8%2027.8%20271.6Q26.72%20266.8%2022.4%20265.6Q26.72%20264.4%2027.8%20259.6ZM172.2%20259.6Q173.28%20264.4%20177.6%20265.6Q173.28%20266.8%20172.2%20271.6Q171.12%20266.8%20166.8%20265.6Q171.12%20264.4%20172.2%20259.6Z%22%20fill%3D%22%239a6cf0%22/%3E%3Cpath%20d%3D%22M36.97%20108.17A69%2093%200%200%201%2084.48%2055.38M115.52%2055.38A69%2093%200%200%201%20163.03%20108.17M163.98%20180.84A69%2093%200%200%201%20117.86%20235.83M82.14%20235.83A69%2093%200%200%201%2036.02%20180.84M39.24%20133.64A62%2062%200%200%201%20142.68%20101.03M149.84%20109.12A62%2062%200%200%201%20161.54%20138.44M161.4%20154.63A62%2062%200%200%201%2058.11%20191.71M50.81%20183.74A62%2062%200%200%201%2038.6%20154.63M100%2072.6V92M100%20200V219.5M27.5%20146H45M155%20146H172.5%22%20fill%3D%22none%22%20stroke%3D%22%234a4670%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22/%3E%3Ccircle%20cx%3D%22146.44%22%20cy%3D%22104.92%22%20r%3D%224.2%22%20fill%3D%22%234a4670%22/%3E%3Ccircle%20cx%3D%2254.14%22%20cy%3D%22187.73%22%20r%3D%224.2%22%20fill%3D%22%234a4670%22/%3E%3Cpath%20d%3D%22M100.32%20102.8A44.2%2044.2%200%201%200%20142.8%20158.78A36.3%2036.3%200%201%201%20100.32%20102.8Z%22%20fill%3D%22%23d1bdf7%22/%3E%3Cpath%20d%3D%22M120.4%20116.8Q122.5%20126.16%20130.9%20128.5Q122.5%20130.84%20120.4%20140.2Q118.3%20130.84%20109.9%20128.5Q118.3%20126.16%20120.4%20116.8Z%22%20fill%3D%22%23a45cf2%22/%3E%3Cpath%20d%3D%22M100%2040.3Q102.06%2049.66%20110.3%2052Q102.06%2054.34%20100%2063.7Q97.94%2054.34%2089.7%2052Q97.94%2049.66%20100%2040.3ZM100%20228.3Q102.06%20237.66%20110.3%20240Q102.06%20242.34%20100%20251.7Q97.94%20242.34%2089.7%20240Q97.94%20237.66%20100%20228.3Z%22%20fill%3D%22%23cfc2f0%22/%3E%3C/svg%3E',CRESHTML=`<div class="face"><div class="back"><img class="bkimg" alt="" draggable="false" src="${CRES}"></div></div>`;
const setBacks=()=>{if(SLEEVE==='ring'){backHTML=SLV;return}if(SLEEVE!=='classic'){backHTML=CRESHTML;return}backHTML=`<div class="face"><div class="back"><img class="bkimg" alt="" draggable="false" src="${viaArt(BACKURL)}" onerror="if(!this.dataset.f&&this.src!==BACKURL){this.dataset.f=1;this.src=BACKURL}else this.remove()"></div></div>`};setBacks();

