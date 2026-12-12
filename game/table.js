const cntLab=k=>{const m=/^([PM])(\d+)([PM])(\d+)$/.exec(k);return m?(m[1]==='P'?'+':'−')+m[2]+'/'+(m[3]==='P'?'+':'−')+m[4]:human(k)};
'use strict';
const EL={},STK={};
function el(c){let e=EL[c.id];if(!e){e=document.createElement('div');e.className='card';e.dataset.id=c.id;EL[c.id]=e;e.dataset.n=''}
 const n=c.name||'';if(e.dataset.n!==n||!e.firstChild){e.dataset.n=n;e.innerHTML=(c.name?faceHTML(c.name,'<div class="ov"><span class="kw"></span><b class="ptb"></b></div>'):backHTML)+'<i class="tokc">Token</i><i class="cnt2"></i>'}return e}
function sync(container,nodes){nodes.forEach((n,i)=>{if(container.children[i]!==n)container.insertBefore(n,container.children[i]||null)});while(container.children.length>nodes.length)container.lastChild.remove()}
const px=v=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v));
function units(n){if(!n.classList.contains('stack'))return n.classList.contains('tapped')?1.32:1;const cs=[...n.children].filter(e=>e.classList.contains('card')&&!e.classList.contains('hid')),tok=n.classList.contains('tok');let u=0;cs.forEach((e,i)=>{const t=e.classList.contains('tapped');u+=i===0?(t?1.32:1):(tok?.14:.26)+(t?.3:0)});return u||1}
function fit(row){const ns=[...row.children];if(!ns.length)return;const U=ns.reduce((a,n)=>a+units(n)+(n.classList.contains('tgap')?.55:0),0)+.16*(ns.length-1)+.3;const w=Math.min(px('--cw'),row.clientWidth/U);row.style.setProperty('--w',w+'px')}
const GROUP={},BORD={};
function visTop(pi){const v=G.players[pi].library.filter(id=>{const ob=G.objects[id];return ob&&!hiddenO(ob)});return v.length===1?v[0]:undefined}
function bordKey(n){if(n.dataset.stack)return n.dataset.stack;const c=S.cards.find(x=>x.id===n.dataset.id);return c&&D(c).k==='land'&&!(c.o.attachments||[]).length&&!Object.keys(c.o.counters||{}).length?'me'+c.name:n.dataset.id}
function bordApply(o,row,nodes){const ord=o==='me'&&BORD[row];if(!ord)return nodes;const ix=new Map(ord.map((k,i)=>[k,i])),keyed=nodes.map((n,i)=>[n,bordKey(n),i]);
 keyed.sort((a,b)=>(ix.has(a[1])?ix.get(a[1]):1e6+a[2])-(ix.has(b[1])?ix.get(b[1]):1e6+b[2]));nodes.forEach(n=>n.classList.remove('tgap'));return keyed.map(x=>x[0])}
const HS={mode:(()=>{try{return localStorage.getItem('tt.hsort')||'sorted'}catch(e){return'sorted'}})(),custom:null,seen:new Map(),batch:0,last:0,tail:0};
function mvOf(o){const mc=o&&o.mana_cost;if(!mc||mc.type==='NoCost')return 0;return(mc.generic||0)+(mc.shards||[]).filter(x=>!/X/.test(typeof x==='string'?x:JSON.stringify(x))).length}
function handOrder(h){
 {const cur=new Set(h.map(c=>c.oid));for(const k of[...HS.seen.keys()])if(!cur.has(k))HS.seen.delete(k);const first=HS.seen.size===0,fresh=h.filter(c=>!HS.seen.has(c.oid));
  if(fresh.length){HS.batch++;for(const c of fresh)HS.seen.set(c.oid,HS.batch);HS.last=!first&&fresh.length<=3?HS.batch:0}HS.tail=0}
 if(HS.custom){const ix=new Map(HS.custom.map((id,i)=>[id,i])),known=h.filter(c=>ix.has(c.oid)).sort((a,b)=>ix.get(a.oid)-ix.get(b.oid)),fresh=h.filter(c=>!ix.has(c.oid)),out=[...known,...fresh];HS.custom=out.map(c=>c.oid);return out}
 if(HS.mode==='drawn')return h;
 const srt=l=>l.map((c,i)=>[c,i]).sort(([a,i],[b,j])=>(D(a).k==='land'?0:1)-(D(b).k==='land'?0:1)||mvOf(a.o)-mvOf(b.o)||(a.name||'').localeCompare(b.name||'')||i-j).map(x=>x[0]);
 const isNew=c=>HS.last>0&&HS.seen.get(c.oid)===HS.last,nw=h.filter(isNew);if(!nw.length||nw.length===h.length)return srt(h);HS.tail=nw.length;return[...srt(h.filter(c=>!isNew(c))),...srt(nw)]}
function cycleSort(){if(HS.custom)HS.custom=null;else HS.mode=HS.mode==='drawn'?'sorted':'drawn';try{localStorage.setItem('tt.hsort',HS.mode)}catch(e){}toast(HS.mode==='drawn'?'Hand: in the order you drew it':'Hand: lands first, then by mana value · newest card last');render()}
function rows(o,fr,bk){
 const bf=inZ(o,'bf').filter(c=>!c.o.attached_to),front=[],back=[],tg={},groups={};
 const gk=c=>[c.name,c.tapped,c.atk||'',c.sick,c.blocking?1:0,c.o.power,c.o.toughness,JSON.stringify(c.o.counters||{}),c.tok].join('|');
 bf.filter(cre).forEach(c=>{const k=gk(c);if(!tg[k]){tg[k]=[];front.push(tg[k])}tg[k].push(c)});
 const fnodes=front.map(x=>{x.forEach(c=>GROUP[c.oid]=x.map(y=>y.oid));if(x.length===1)return el(x[0]);const k=o+'T'+gk(x[0]);let s=STK[k];if(!s){s=document.createElement('div');s.className='stack tok';s.dataset.stack=k;STK[k]=s}
  const nodes=x.slice(-4).map(c=>{const e=el(c);e.classList.remove('hid');return e});let b=s.querySelector('.cnt');if(!b){b=document.createElement('span');b.className='cnt'}b.textContent='×'+x.length;nodes.push(b);sync(s,nodes);return s});
 const loose=[],tgb={},bgrp=new Map();bf.filter(c=>!cre(c)).forEach(c=>{if(D(c).k==='land'){if(!(c.o.attachments||[]).length&&!Object.keys(c.o.counters||{}).length)(groups[c.name]=groups[c.name]||[]).push(c);else loose.push(c)}else if(c.tok&&!(c.o.attachments||[]).length&&!Object.keys(c.o.counters||{}).length){const k=c.name+'|'+c.tapped;if(!tgb[k]){tgb[k]=[];back.push(c);bgrp.set(c,tgb[k])}tgb[k].push(c)}else back.push(c)});
 const tr=c=>isType(c.o,'Artifact')?1:isType(c.o,'Enchantment')?2:isType(c.o,'Planeswalker')?3:isType(c.o,'Battle')?4:5;back.sort((a,b)=>tr(a)-tr(b)||a.name.localeCompare(b.name));
 const stacks=Object.entries(groups).sort((a,b)=>a[0].localeCompare(b[0])).map(([n,cs])=>{cs.forEach(c=>GROUP[c.oid]=cs.map(y=>y.oid));if(cs.length===1)return el(cs[0]);const k=o+n;let s=STK[k];if(!s){s=document.createElement('div');s.className='stack';s.dataset.stack=k;STK[k]=s}
  cs.sort((a,b)=>a.tapped-b.tapped);const nodes=cs.map(el);let b=s.querySelector('.cnt');if(!b){b=document.createElement('span');b.className='cnt'}b.textContent=`${cs.filter(c=>!c.tapped).length}/${cs.length}`;nodes.push(b);sync(s,nodes);return s});
 const withAtt=c=>{const e=el(c),att=(c.o.attachments||[]).map(id=>S.cards.find(x=>x.oid===id)).filter(Boolean);if(!att.length)return e;
  const k='A'+c.id;let s=STK[k];if(!s){s=document.createElement('div');s.className='stack att';s.dataset.stack=k;STK[k]=s}sync(s,[...att.map(el),e]);return s};
 for(const c of S.cards)if(EL[c.id]&&!(c.zone==='bf'&&cre(c)))EL[c.id].classList.remove('hid');
 sync(fr,bordApply(o,'mFront',fnodes.map(n=>n.classList&&n.classList.contains('card')?withAtt(S.cards.find(c=>c.id===n.dataset.id)):n)));
 const lands=[...stacks,...loose.map(withAtt)],others=back.map(c=>{const g=bgrp.get(c);if(!g||g.length<2)return withAtt(c);g.forEach(x=>GROUP[x.oid]=g.map(y=>y.oid));const k=o+'B'+c.name+'|'+c.tapped;let st=STK[k];if(!st){st=document.createElement('div');st.className='stack tok';st.dataset.stack=k;STK[k]=st}const nodes=g.slice(-4).map(x=>{const e=el(x);e.classList.remove('hid');return e});let b=st.querySelector('.cnt');if(!b){b=document.createElement('span');b.className='cnt'}b.textContent='×'+g.length;nodes.push(b);sync(st,nodes);return st});let prev=lands.length?0:-1;others.forEach((n,i)=>{const r=tr(back[i]);n.classList.toggle('tgap',r!==prev&&(prev!==-1||i>0));prev=r});lands.forEach(n=>n.classList.remove('tgap'));
 sync(bk,bordApply(o,'mBack',[...lands,...others]))}
function deckHTML(n,known,f){const t=Math.max(1,n*.19*(f||1)),k=Math.max(1,Math.min(22,Math.ceil(n/5))),st=t/k;let h='<div class="shad"></div>';for(let i=0;i<k;i++)h+=`<div class="lay" style="transform:translateZ(${(i*st).toFixed(2)}px)"></div>`;
 return h+`<div class="top${known?' known':''}" style="transform:translateZ(${t.toFixed(2)}px)"${known?` data-name="${esc(known)}" data-tip="Revealed · on top of the library"`:''}>${known?faceHTML(known)+'<i class="kt">Top card</i>':backHTML}</div>`}
function gyHTML(cards){const n=cards.length,k=Math.min(10,n);let h='';const gs=Math.max(.2,Math.min(.6,n*.19/Math.max(1,k)));for(let i=0;i<k-1;i++)h+=`<div class="lay g" style="transform:translateZ(${(i*gs).toFixed(2)}px) rotate(${(i%3-1)*1.5}deg)"></div>`;
 return h+`<div class="top" style="transform:translateZ(${((k-1)*gs).toFixed(2)}px)">${faceHTML(cards[n-1].name)}</div>`}
const DNAME={LostMineOfPhandelver:'Lost Mine of Phandelver',DungeonOfTheMadMage:'Dungeon of the Mad Mage',TombOfAnnihilation:'Tomb of Annihilation',Undercity:'Undercity',BaldursGateWilderness:"Baldur's Gate Wilderness"};
const DROOMS=(()=>{try{return JSON.parse(localStorage.getItem('tt-drooms')||'{}')}catch{return{}}})();
function learnDungeons(){const w=G.waiting_for;if(w.type!=='ChooseDungeon')return;let ch=false;for(const o of w.data?.options||[])if(o.dungeon&&o.rooms&&!DROOMS[o.dungeon]){DROOMS[o.dungeon]={name:o.name,rooms:o.rooms.map(r=>({i:r.index,n:r.name,t:r.text,x:r.marker?.x_permille,y:r.marker?.y_permille}))};if(o.name)DNAME[o.dungeon]=o.name;ch=true}if(ch)try{localStorage.setItem('tt-drooms',JSON.stringify(DROOMS))}catch{}}
function drawExtras(o,cz){let box=cz.querySelector('.cx');if(!box){box=document.createElement('div');box.className='cx';cz.append(box)}
 const pi=o==='me'?ME:OP,dp=G.dungeon_progress?.[pi]??G.dungeon_progress?.[String(pi)],items=[];
 if(dp&&dp.current_dungeon){const name=DROOMS[dp.current_dungeon]?.name||DNAME[dp.current_dungeon]||human(dp.current_dungeon),room=DROOMS[dp.current_dungeon]?.rooms?.find(r=>r.i===dp.current_room);
  if(!INFO[name]){INFO[name]={k:'dungeon',t:'Dungeon',c:'',x:'',col:'',pt:null,tok:true,dun:true};tokArt(name,INFO[name])}
  items.push({key:'d|'+name+'|'+dp.current_room,name,cls:'dg',tip:`${name} · ${room?room.n+(room.t?' — '+room.t:''):'room '+(dp.current_room+1)}`,mark:room&&room.x!=null?[room.x/10,room.y/10]:null,label:room?room.n:'Room '+(dp.current_room+1)})}
 if(oldMid())for(const c of S.cards)if(c.owner===o&&c.zone==='cmd'&&!c.cmdr)items.push({key:'e|'+c.id+'|'+c.name,name:c.name,cls:'em',tip:c.name,label:'Emblem'});
 const k=items.map(i=>i.key).join(',')+'|'+items.map(i=>TOKART[i.name]?1:0).join('');if(box.dataset.k===k)return;box.dataset.k=k;
 box.innerHTML=items.map(i=>`<div class="cxi ${i.cls}" data-name="${esc(i.name)}" data-tip="${esc(i.tip)}" title="${esc(i.tip)}"><div class="f">${faceHTML(i.name)}</div>${i.mark?`<i class="dmk" style="left:${i.mark[0]}%;top:${i.mark[1]}%"></i>`:''}<span>${esc(i.label)}</span></div>`).join('')}
let EMBAWAY=false;
function emblems(){let box=$('emb'),tg=$('embT');const list=oldMid()?[]:S.cards.filter(c=>c.zone==='cmd'&&!c.cmdr);
 if(!list.length){if(box)box.style.display='none';if(tg)tg.style.display='none';return}
 if(!box){box=document.createElement('div');box.id='emb';document.body.append(box);tg=document.createElement('button');tg.id='embT';tg.type='button';tg.onclick=()=>{EMBAWAY=!EMBAWAY;emblems()};document.body.append(tg);box.onclick=()=>{if(typeof openEmblems==='function')openEmblems()}}
 box.style.display='';tg.style.display='';box.classList.toggle('away',EMBAWAY);const n=list.length,cv=d=>`<svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,h=EMBAWAY?`<span>Emblems · ${n}</span>`+cv('M9 5l7 7-7 7'):cv('M15 5l-7 7 7 7');
 if(tg.dataset.h!==h){tg.dataset.h=h;tg.innerHTML=h;tg.setAttribute('aria-label',EMBAWAY?'Show emblems':'Hide emblems')}
 const mine=list.filter(c=>c.owner==='me'),theirs=list.filter(c=>c.owner!=='me'),ord=[...theirs,...mine],k=ord.map(c=>c.id+'|'+c.name+'|'+c.owner+'|'+(TOKART[c.name]?1:0)).join(',');if(box.dataset.k===k)return;box.dataset.k=k;
 const m=ord.length,tot=Math.min(m,4),s0=tot<=2?1:tot===3?.94:.88,W=box.offsetWidth||160;
 box.innerHTML=`<div class="elb">${m>1?'Emblems · '+m+' · view all':'Emblem'}</div>`+ord.map((c,i)=>{const d=m-1-i,sc=s0*Math.max(.58,1-d*.11),fx=Math.min(d,3)*W*.2*s0,who=c.owner==='me'?'Your':esc(P[c.owner]?.name||'Opponent')+"'s";return`<div class="cxi em eb ${c.owner==='me'?'me':'op'}${d>3?' deep':''}${d===0?' top':''}" style="z-index:${i};--sc:${sc.toFixed(3)};transform:translate(${fx.toFixed(1)}px,0) scale(${sc.toFixed(3)})" data-name="${esc(c.name)}" data-tip="${esc(c.name)}" title="${who} emblem · ${esc(c.name)}"><div class="f">${faceHTML(c.name)}</div><span>${c.owner==='me'?'Yours':esc(P[c.owner]?.name||'Opponent')}</span></div>`}).join('')}
function zoneCol(o,pz,cz){
 if(pz.dataset.o!==o){pz.dataset.o=o;pz.innerHTML='<div class="zg"><div class="zi lb"><div class="pile deck" data-z="lib"></div><div class="zl">Library</div></div><div class="zi ex"><div class="pile" data-z="exile"></div><div class="zl">Exile</div></div><div class="zi gy"><div class="pile gyp" data-z="gy"></div><div class="zl">Graveyard</div></div></div>'}
 if(cz.dataset.o!==o){cz.dataset.o=o;cz.innerHTML='<div class="zl">Command zone</div><div class="cmdz"><div class="cw"><div class="cs"></div><b class="txq z" title="Commander tax">0</b></div><div class="cw"><div class="cs"></div><b class="txq z" title="Commander tax (partner)">0</b></div></div>'}
 const cm=S.cards.filter(c=>c.owner===o&&c.cmdr).slice(0,2);const slots=cz.querySelectorAll('.cs');
 slots.forEach((sl,i)=>{const c=cm[i];if(c&&c.zone==='cmd'){const e=el(c);e.classList.remove('flier','tapped','play');sync(sl,[e])}else if(sl.firstChild&&!(c&&sl.firstChild.dataset.id===c.id&&c.zone==='cmd'))sl.innerHTML=''});
 drawExtras(o,cz);
 cz.querySelectorAll('.txq').forEach((q,i)=>{const v=cm[i]?2*cm[i].casts:0;if(q.textContent!==String(v)){q.textContent=v;q.classList.toggle('z',!v);if(v)q.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})}});
 const pi=o==='me'?ME:OP,libN=G.players[pi].library.length;if(KTOP[pi]&&objZone(KTOP[pi].oid)!=='Library')delete KTOP[pi];const vt=visTop(pi),kn=(vt!=null?G.objects[vt].name:'')||KTOP[pi]?.name||'',ct=o==='me'&&vt!=null&&castable(vt);
 const pile=(z,cards,label)=>{const e=pz.querySelector(`[data-z="${z}"]`),n=z==='lib'?libN:cards.length;const k=n+'|'+(cards.length?cards[cards.length-1].name:'')+'|'+imgOK+'|'+(z==='lib'?kn+ct+vt:'');if(z==='lib'){e.dataset.top=vt??'';e.classList.toggle('play',!!ct)}if(e.dataset.k===k)return;e.dataset.k=k;
  if(!n){e.innerHTML=`<div class="lab">${label}</div>`;return}
  e.innerHTML=z==='lib'?deckHTML(n,kn,o==='me'?1:.85):z==='gy'?gyHTML(cards):faceHTML(cards[cards.length-1].name)};
 pile('exile',inZ(o,'exile'),'Exile');pile('lib',[],'Library');pile('gy',inZ(o,'gy'),'Empty')}
function shields(box,p){if(box.dataset.p!==p){box.dataset.p=p;box.innerHTML=''}
 for(const[k,v]of Object.entries(P[p].cd)){if(!v)continue;let e=box.querySelector(`[data-cs="${k}"]`);
  if(!e){e=document.createElement('span');e.className=oldMid()?'cds':'xcm';e.dataset.cs=k;e.dataset.v='0';e.style.color=P[k].rc;e.title=`Commander damage from ${P[k].name} — 21 is lethal`;e.innerHTML='<i class="ms ms-commander" aria-hidden="true"></i><b>0</b>';box.append(e);e.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
  const old=+e.dataset.v;if(old!==v){e.dataset.v=v;tweenNum(e.querySelector('b'),old,v);e.classList.toggle('hot',v>=15);e.animate([{transform:'scale(1)'},{transform:'scale(1.28)',filter:'drop-shadow(0 0 8px currentColor)',offset:.35},{transform:'scale(1)'}],{duration:560,easing:'cubic-bezier(.2,.8,.2,1)'})}}}
function tweenNum(el,a,b,ms=480){const t0=performance.now();const st=t=>{const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);el.textContent=Math.round(a+(b-a)*e);if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)}
function seats(){const box=$('seats');if(!box.firstChild)box.innerHTML=OPPS.map(o=>`<div class="seat" data-seat="${o}"><div class="ring" style="--pg:${P[o].pg}"><b></b></div><div class="sinfo"><b>${esc(P[o].name)}</b><small class="s1"></small></div><div class="cdw"></div><span class="xcs"></span><span class="chip"></span></div>`).join('');
 for(const o of OPPS){const s=box.querySelector(`[data-seat="${o}"]`);s.classList.toggle('spot',S.spot===o);s.classList.toggle('act',S.active===o);
  tickNum(s.querySelector('.ring b'),P[o].life);const lands=inZ(o,'bf').filter(c=>D(c).k==='land').length;
  const sp=G.players[OP],hn=sp.hand.length,px=sp.poison_counters>0&&!oldMid()?`<span class="xc op psn" title="${esc(P[o].name)}: ${sp.poison_counters} poison · 10 is lethal"><i class="ms ms-p" aria-hidden="true"></i><b>${sp.poison_counters}</b></span>`:'',xs=s.querySelector('.xcs');
  s.querySelector('.s1').textContent=oldMid()?`Hand ${hn} · ${lands} land${lands===1?'':'s'}`:`${hn} in hand`;if(xs&&xs.dataset.h!==px){xs.dataset.h=px;xs.innerHTML=px}shields(s.querySelector('.cdw'),o)}}
const KWM=[[/flying/i,'fly'],[/haste/i,'haste'],[/first ?strike|double ?strike/i,'fs'],[/unblockable|can'?t be blocked/i,'unbl']];
const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const KW={fly:['Flying',ic('<path d="M3 13c4-1 6-4 9-8 1 4 0 8-3 11"/><path d="M12 5c2 3 5 6 9 8-4 1-7 0-9-2"/>')],haste:['Haste',ic('<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>')],fs:['First strike',ic('<path d="M5 19 17 7"/><path d="M14 4h6v6"/><path d="M4 16l4 4"/>')],unbl:["Can't be blocked",ic('<path d="M4 12h12"/><path d="M12 7l5 5-5 5"/><path d="M20 4v16" stroke-dasharray="2 3"/>')]};
function kwOf(c){const ks=(c.o.keywords||[]).map(k=>typeof k==='string'?k:JSON.stringify(k)).join(' ');return KWM.filter(([r])=>r.test(ks)).map(x=>x[1])}

let HANDCAP=12;
const REVSEEN=new WeakSet(),KTOP={},KHAND={},LIBK=/Shuffle|PutAtLibraryPosition|Scry|Surveil|Mill|Dig|Explore|RevealUntil|LookAt/;
const objZone=id=>{const o=G?.objects?.[id];return o?String(o.zone||''):''};
function revealFx(){const ev=lastEv||[];if(!ev.length||REVSEEN.has(ev))return;REVSEEN.add(ev);const fresh=new Set();let shown=null;
 ev.forEach((e,i)=>{if(!e)return;
  if(e.type==='CardsRevealed'){const d=e.data||{},ids=d.card_ids||[],names=(d.card_names||[]).filter(Boolean);
   ids.forEach((id,j)=>{const nm=(d.card_names||[])[j];if(!nm)return;if(objZone(id)==='Hand'&&d.player!==ME)KHAND[id]=nm;
    const put=ev.slice(i+1).find(x=>x&&x.type==='EffectResolved'&&x.data?.kind==='PutAtLibraryPosition');if(put&&objZone(id)==='Library'){const src=G.objects?.[put.data.source_id]?.name||'',tx=(INFO[src]?.x||'').toLowerCase();if(!(/bottom/.test(tx)&&!/top/.test(tx))){KTOP[d.player]={oid:id,name:nm};fresh.add(d.player)}}});
   if(names.length)shown={who:d.player,names}}
  else if(e.type==='ZoneChanged'&&e.data?.to==='Library'&&/Stack|Battlefield|Graveyard|Exile|Command/.test(String(e.data?.from||''))){const id=e.data.object_id,nm=e.data.record?.name||G.objects?.[id]?.name,pi=G.players.findIndex(p=>p.library?.includes(id)),put=ev.slice(i+1).find(x=>x&&x.type==='EffectResolved'),tx=(INFO[G.objects?.[put?.data?.source_id]?.name||'']?.x||'').toLowerCase();if(pi>=0&&nm&&nm!=='Hidden Card'&&/on top of/.test(tx)&&!/second|third|bottom|shuffle/.test(tx)){KTOP[pi]={oid:id,name:nm};fresh.add(pi)}}
  else if((e.type==='EffectResolved'&&LIBK.test(e.data?.kind||''))||(e.type==='PlayerPerformedAction'&&/Shuffl/.test(e.data?.action||''))){for(const k in KTOP)if(!fresh.has(+k))delete KTOP[k]}});
 if(shown&&!$('view').classList.contains('show'))revealPanel(shown.who,shown.names)}
function revealPanel(who,names){let b=$('rvl');if(!b){b=document.createElement('div');b.id='rvl';document.body.append(b)}
 const nm=who===ME?'You revealed':(whoLabel('o1')+' revealed'),n=names.length,sh=names.slice(-3);
 b.innerHTML=`<b>${esc(nm)}</b><div class="rr">${sh.map((x,i)=>`<div class="rc" style="--i:${i}">${faceHTML(x)}</div>`).join('')}${n>3?`<em>+${n-3}</em>`:''}</div>`;
 b.onclick=()=>{b.classList.remove('show');openView(nm,`${n} card${n>1?'s':''}`,names.map(x=>({name:x,read:()=>inspectX({dataset:{name:x,tip:x}})})),[btn('Done',closeView,'go')],'zone')};
 b.classList.remove('show');void b.offsetWidth;b.classList.add('show');clearTimeout(revealPanel.t);revealPanel.t=setTimeout(()=>b.classList.remove('show'),4500)}
function render(){try{revealFx()}catch{}

 for(const k in GROUP)delete GROUP[k];
 rows('me',$('mFront'),$('mBack'));rows(S.spot,$('oFront'),$('oBack'));
 zoneCol('me',$('mL'),$('mR'));zoneCol(S.spot,$('oR'),$('oL'));
 $('spotRing').style.setProperty('--pg',P[S.spot].pg);tickNum($('spotRing').querySelector('b'),P[S.spot].life);shields($('spotCdw'),S.spot);shields($('myCdw'),'me');counters($('oPlate'),S.spot==='me'?ME:OP);counters($('mMed'),ME);
 $('matO').style.setProperty('--mc',P[S.spot].mc);tickNum($('mLife'),P.me.life);
 seats();ohand();emblems();
 const h=handOrder(inZ('me','hand')),n=h.length,show=n>HANDCAP?(HS.tail&&HS.tail<HANDCAP-1?[...h.slice(0,HANDCAP-1-HS.tail),...h.slice(n-HS.tail)]:h.slice(0,HANDCAP-1)):h,m0=show.length+(n>HANDCAP?1:0),hw=px('--hw');const br=document.querySelector('.bar')?.getBoundingClientRect(),half=br&&br.width>4&&br.left>innerWidth/2?Math.max(hw*1.1,br.left-innerWidth/2-hw*(oldMid()?.62:.9)):innerWidth*.28;const sp=Math.min(hw*.72,(innerWidth*.56)/Math.max(m0,1),(2*half)/Math.max(m0-1,1));
 const st=Math.min(6,30/Math.max(m0-1,1)),arc=m=>{const a=m*st*Math.PI/180,R=sp/Math.sin(st*Math.PI/180);return[R*Math.sin(a),R*(1-Math.cos(a))]};
 show.forEach((c,i)=>{const m=i-(m0-1)/2,e=el(c),[x,y]=arc(m);e.style.setProperty('--x',x+'px');e.style.setProperty('--y',y+'px');e.style.setProperty('--r',m*st+'deg')});
 const nodes=show.map(el);
 if(n>HANDCAP){let mo=$('handMore');if(!mo){mo=document.createElement('div');mo.id='handMore';mo.className='card more';mo.innerHTML='<div class="face"><div class="back"></div><b></b></div>'}const m=m0-1-(m0-1)/2,[x,y]=arc(m);mo.style.setProperty('--x',x+'px');mo.style.setProperty('--y',y+'px');mo.style.setProperty('--r',m*st+'deg');mo.querySelector('b').textContent='+'+(n-show.length);nodes.push(mo)}
 {const lv=visTop(ME),ln=lv!=null?G.objects[lv].name:'';let tc=$('topc');
  if(ln){if(!tc){tc=document.createElement('div');tc.id='topc';tc.onclick=e=>{e.stopPropagation();openZone('me','lib',e)};tc.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();const x=tc.querySelector('[data-name]');if(x)inspectX(x)}}
   if(tc.dataset.n!==ln){tc.dataset.n=ln;tc.innerHTML=`<div class="tcf" data-name="${esc(ln)}" data-tip="Top of your library">${faceHTML(ln)}</div><i>Top of library</i>`}
   tc.classList.toggle('play',castable(lv));const fx=m0?arc(-(m0-1)/2)[0]:0;tc.style.setProperty('--x',(fx-hw*(m0?1.3:0))+'px');nodes.unshift(tc)}
  else if(tc)tc.remove()}
 let hs=$('hsort');if(!hs){hs=document.createElement('button');hs.id='hsort';hs.type='button';hs.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h10M4 12h7M4 17h4"/><path d="M18 5v14M15 16l3 3 3-3"/></svg><span></span>';hs.onclick=e=>{e.stopPropagation();cycleSort()}}
 hs.querySelector('span').textContent=HS.custom?'Custom':HS.mode==='drawn'?'As drawn':'Sorted';hs.title='Hand order: '+hs.querySelector('span').textContent+' · tap to change';
 {const lx=m0?arc(m0-1-(m0-1)/2)[0]:0;hs.style.setProperty('--x',(lx+hw*.62)+'px');hs.style.display=n>1?'':'none'}nodes.push(hs);
 sync($('hand'),nodes);
 const vh=$('vhb');vh.style.display=n>=8?'':'none';vh.textContent=$('view').classList.contains('show')&&VIEWMODE==='hand'?'Back to table':`View hand · ${n}`;
 for(const c of S.cards){const e=EL[c.id];if(!e)continue;const onb=c.zone==='bf';
  e.classList.toggle('tapped',c.tapped&&onb);{const ch=onb?[c.cp?c.cp.split(',')[0]+' · copy':'',...(c.o.chosen_attributes||[]).map(a=>typeof a.value==='string'?a.value:a.value?.type||a.value?.name||'')].filter(Boolean).join(' · '):'';let cz=e.querySelector('.chz');if(ch){if(!cz){cz=document.createElement('i');cz.className='chz';e.append(cz)}if(cz.textContent!==ch){cz.textContent=ch;cz.title='Chosen: '+ch}}else if(cz)cz.remove()}e.classList.toggle('atk',!!c.atk&&onb);e.classList.toggle('sick',c.sick);e.classList.toggle('cre',cre(c));e.classList.toggle('blkr',c.blocking&&onb);e.classList.toggle('tk',c.tok&&onb);
  const ov=e.querySelector('.ov');if(ov){ov.classList.toggle('on',onb);
   const pt=ov.querySelector('.ptb');if(cre(c)){const t=tf(c)-c.dmg,k=pw(c)+'/'+t;if(pt.textContent!==k){if(pt.textContent)pt.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});pt.textContent=k}pt.classList.toggle('hurt',c.dmg>0);pt.classList.toggle('up',pw(c)>(c.o.base_power??pw(c))||tf(c)>(c.o.base_toughness??tf(c)));pt.style.display=''}
   else if(onb&&(c.o.loyalty!=null||c.o.defense!=null)){pt.textContent=c.o.loyalty??c.o.defense;pt.style.display=''}else pt.style.display='none';
   const kw=ov.querySelector('.kw');if(kw.innerHTML)kw.innerHTML='';const fl=onb&&kwOf(c).includes('fly');if(e.classList.contains('flier')!==fl){e.classList.toggle('flier',fl);if(fl)e.style.setProperty('--fd',(-Math.random()*4).toFixed(2)+'s')}}
  const cn=e.querySelector('.cnt2');if(cn){const cs=onb?Object.entries(c.o.counters||{}).filter(([,v])=>v):[];const t=cs.map(([k,v])=>k==='P1P1'?'+'+v:k==='M1M1'?'−'+v:cntLab(k)+(v>1?' ×'+v:'')).join(' · ');if(cn.textContent!==t)cn.textContent=t;cn.style.display=t?'':'none'}}
 ['mFront','mBack','oFront','oBack'].forEach(i=>fit($(i)));
 document.body.className=(S.mode?'mode-'+S.mode:'')+(FC||fcHold?' fc':'')+(window.MP_SOLO?' solo':'');
 phaseBar();
 stackUI();drawPool()}
const SKE={};
let STKAWAY=false;
const tgtLabel=it=>(it.tgts||[]).map(t=>t.stk?t.name:t.player?(t.player==='me'?'You':P[t.player]?.name||'Opponent'):(t.name||'a hidden card')).join(', ');
const whoLabel=p=>p==='me'?'You':P[p]?.name||'Opponent';
const cleanTxt=t=>{const s0=String(t||'').replace(/^CR\s*\d+(\.\d+)?[a-z]?:\s*/i,''),s1=s0.replace(/\s*\([^()]*\)/g,'').trim();return s1||s0.replace(/\s*\(.*$/,'').trim()};
const TGTARROW='<svg class="tga" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
function stackUI(){requestAnimationFrame(placePB);const s=$('stk'),n=S.stack.length;const tg=$('stkT');tg.style.display=n?'':'none';{const cv=d=>`<svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,h=STKAWAY?cv('M15 5l-7 7 7 7')+`<span>Stack · ${n}</span>`:cv('M9 5l7 7-7 7');if(tg.dataset.h!==h){tg.dataset.h=h;tg.innerHTML=h;tg.setAttribute('aria-label',STKAWAY?'Show the stack':'Hide the stack')}}s.classList.toggle('away',STKAWAY);
 let lbl=s.querySelector('.lbl');if(n){if(!lbl){lbl=document.createElement('div');lbl.className='lbl';lbl.dataset.stk=1;s.prepend(lbl)}lbl.textContent=n>1?`Stack · ${n} · view all`:'Stack'}else if(lbl)lbl.remove();
 const live=new Set(S.stack.map(i=>i.id));for(const id in SKE)if(!live.has(id)){SKE[id].remove();delete SKE[id]}
 const dx=innerWidth*.012,dy=innerHeight*.022;
 const L=LASTRES,wt=G.waiting_for.type,lim=!!L&&performance.now()-L.t<120000&&(L.kind==='ab'?!['Priority','GameOver','TargetSelection','TriggerTargetSelection','ManaPayment','PayCost','OrderTriggers','MulliganDecision','DeclareAttackers','DeclareBlockers'].includes(wt)&&typeof ctxName==='function'&&ctxName()===L.name:wt!=='Priority'&&wt!=='GameOver'&&!S.cards.some(c=>c.oid===L.oid&&c.zone!=='stack')),lo=lim?1:0;
 S.stack.forEach((it,i)=>{let e=SKE[it.id];if(!e){e=document.createElement('div');e.className='sk'+(it.kind==='ab'?' ab':'');e.dataset.stk=1;e.dataset.oid=it.oid;SKE[it.id]=e;s.append(e);if(it.kind==='ab'&&!oldMid()&&!(document.documentElement.classList.contains('stg')&&!document.documentElement.classList.contains('g3'))){const g=(G.stack||[]).find(x=>x.id===it.oid),a=g&&g.source_id!=null&&faceRect(g.source_id);if(a)requestAnimationFrame(()=>{try{if(e.isConnected)wispFx(a,rect(e))}catch{}})}}
  const art=!!it.name&&(!INFO[it.name]?.tok||!!TOKART[it.name]),key=(it.hid?'?':it.name)+'|'+it.kind+'|'+it.text+'|'+art;if(e.dataset.k!==key){e.dataset.k=key;e.innerHTML=it.hid?backHTML:it.kind==='ab'?(art?abHTML(it.name,cleanTxt(it.text)):`<div class="face"><div class="f real noimg"><div class="nb"><b>${esc(it.name||'Ability')}</b></div></div><div class="abl"><b>${esc(it.name||'Ability')}</b><span>${sym(selfName(cleanTxt(it.text),it.name))}</span></div></div>`):faceHTML(it.name)}
  e.classList.toggle('me',it.ctrl==='me');e.classList.toggle('op',it.ctrl!=='me')
  const tl=it.hid?`${whoLabel(it.ctrl)==='You'?'You are':whoLabel(it.ctrl)+' is'} casting…`:tgtLabel(it);let tc=e.querySelector('.skt');
  if(tl){if(!tc){tc=document.createElement('div');tc.className='skt';e.append(tc)}const txt=it.hid?tl:'→ '+tl;if(tc.dataset.t!==txt){tc.dataset.t=txt;tc.title=it.hid?tl:'Targets '+tl;tc.innerHTML=(it.hid?'':TGTARROW)+`<span>${esc(tl)}</span>`}}else if(tc)tc.remove();
  const k=n-1-i+lo,W=e.offsetWidth||80,ph=document.documentElement.classList.contains('ph'),nw=!oldMid(),ff=ph?.6:.5,fc=nw?5:ph?3:2;let fx,fy;if(nw){const tot=Math.min(n+lo,4),s0=tot<=2?1:tot===3?.94:.88,sc=s0*Math.max(.58,1-k*.11);fx=-(Math.min(k,3)*W*.2*s0);fy=0;e.style.setProperty('--sc',sc.toFixed(3));e.style.transform=`translate(${fx.toFixed(1)}px,0) scale(${sc.toFixed(3)})`}else{fx=k===0?0:k<fc?-k*W*ff:-(fc-1)*ff*W+Math.min(4,k-fc+1)*3;fy=k<fc?0:-Math.min(4,k-fc+1)*dy*.55;e.style.transform=`translate(${fx}px,${fy}px)${k?' scale(.9)':''}`}e.classList.toggle('fan',k>0&&k<fc);e.style.zIndex=i;e.classList.toggle('top',i===n-1&&!lo);e.classList.toggle('deep',nw?k>3:n-1-i>6);e.classList.toggle('back',k>=fc)});
 let lg=s.querySelector('.sk.limbo');
 if(lim){if(!lg){lg=document.createElement('div');lg.dataset.stk=1;s.append(lg)}lg.className='sk top limbo'+(L.kind==='ab'?' ab':'')+(L.ctrl==='me'?' me':' op');lg.style.zIndex=n+1;const lk=L.name+'|'+L.kind+'|'+(L.text||'')+'|'+n;if(lg.dataset.k!==lk){lg.dataset.k=lk;lg.innerHTML=(L.kind==='ab'?abHTML(L.name,cleanTxt(L.text)):faceHTML(L.name))+`<div class="skt"><span>${n?`Resolving now · ${n} behind`:'Resolving · waiting on a choice'}</span></div>`}if(!n)tg.style.display='none'}else if(lg)lg.remove();
 targets();sxSync()}
let SX=null,SXF=null;
function sxFocus(id){if(SXF===id)return;SXF=id;sxMark();targets();const r=id&&document.querySelector(`#stkx .sxr[data-sid="${id}"]`);if(r)r.scrollIntoView({block:'start',behavior:'smooth'})}
function sxMark(){document.querySelectorAll('#stkx .sxr.foc,#stkx .sxr.tg').forEach(r=>r.classList.remove('foc','tg'));if(!SXF)return;const r=document.querySelector(`#stkx .sxr[data-sid="${SXF}"]`);if(r)r.classList.add('foc');const it=S.stack.find(x=>x.id===SXF);for(const t of it?.tgts||[])if(t.stk){const q=document.querySelector(`#stkx .sxr[data-sid="${t.stk}"]`);if(q)q.classList.add('tg')}}
function sxEl(){let e=$('stkx');if(!e){e=document.createElement('div');e.id='stkx';e.innerHTML='<div class="sxh"><div><b></b><small></small></div><button type="button" class="sxc" aria-label="Close">×</button></div><div class="sxl"></div><div class="sxf"></div>';document.body.append(e);
  e.querySelector('.sxc').onclick=()=>sxClose(true);sxDrag(e.querySelector('.sxl'));
  e.addEventListener('pointerover',ev=>{const r=ev.target.closest('.sxr');if(!r||ev.pointerType!=='mouse')return;if(r.dataset.name)peekShow(r.dataset.name);if(r.dataset.sid)sxFocus(r.dataset.sid)});e.addEventListener('pointerout',ev=>{if(ev.pointerType==='mouse')$('peek').classList.remove('show')});e.addEventListener('pointerleave',()=>sxFocus(null));
  e.addEventListener('click',ev=>{const r=ev.target.closest('.sxr[data-sid]');if(r&&SX&&SX.mode==='view')sxFocus(SXF===r.dataset.sid?null:r.dataset.sid)})}return e}
function sxRow(o){const mini=o.hid||!o.name?backHTML:faceHTML(o.name);
 return `<div class="sxr ${o.ctrl==='me'?'me':'op'}${o.cls?' '+o.cls:''}"${o.sid?` data-sid="${o.sid}"`:''}${o.cid?` data-cid="${o.cid}"`:''}${o.name&&!o.hid?` data-name="${esc(o.name)}"`:''}><span class="sxn">${o.n}</span><div class="sxm">${mini}</div><div class="sxt"><b>${esc(o.hid?'Hidden spell':o.name||'')}</b><i class="${o.ctrl==='me'?'me':'op'}">${esc(whoLabel(o.ctrl))} · ${o.kind==='ab'?'Ability':'Spell'}</i>${o.text?`<p>${sym(selfName(cleanTxt(o.text),o.hid?'':o.name))}</p>`:''}${o.tl?`<u>${TGTARROW}<span>${esc(o.tl)}</span></u>`:''}</div>${o.drag?'<span class="sxg" aria-hidden="true">⋮⋮</span>':''}</div>`}
function sxStackRows(pickBy){const n=S.stack.length;return S.stack.slice().reverse().map((it,i)=>{const cid=pickBy&&pickBy[it.oid];return sxRow({sid:it.id,n:i+1+(SX?.off||0),name:it.name||'Ability',hid:it.hid,kind:it.kind,ctrl:it.ctrl,text:it.kind==='ab'?it.text:(INFO[it.name]?.t||''),tl:it.hid?'':tgtLabel(it),cid,cls:pickBy?(cid?'pick':'dim'):(SX?.mode==='order'?'dim':'')})}).join('')}
function sxRender(){if(!SX)return;const e=sxEl(),L=e.querySelector('.sxl'),F=e.querySelector('.sxf'),n=S.stack.length;F.innerHTML='';
 if(SX.mode==='order'){const k=SX.rows.length;SX.off=k;e.querySelector('b').textContent='Order your triggers';e.querySelector('small').textContent=`Tap one to move it to the top · drag to reorder`;
  L.innerHTML=SX.rows.map((r,i)=>sxRow({n:i+1,name:r.name,kind:'ab',ctrl:'me',text:r.text,cid:r.cid,drag:true,cls:'drag'})).join('')+(n?`<div class="sxd">Already on the stack</div>`+sxStackRows():'');
  const c=btn('Confirm order',()=>sxConfirm(),'go');F.append(c)}
 else if(SX.mode==='pick'){SX.off=0;e.querySelector('b').textContent='Choose from the stack';e.querySelector('small').textContent='Tap a highlighted spell or ability';L.innerHTML=sxStackRows(SX.by);
  L.querySelectorAll('.sxr.pick').forEach(r=>r.onclick=()=>togglePick(r.dataset.cid));if(typeof pkSync==='function'&&PK)pkSync()}
 else{SX.off=0;e.querySelector('b').textContent=`Stack · ${n}`;e.querySelector('small').textContent=n>1?'The top one resolves first · tap one to see what it targets':'';L.innerHTML=sxStackRows();sxMark();
  if(document.documentElement.classList.contains('ph'))for(const id of ['b2','b1']){const b=$(id);if(b&&b.offsetParent!==null&&getComputedStyle(b).display!=='none'&&/Resolve/.test(b.textContent)){const c=btn(b.textContent,()=>b.click(),id==='b1'?'go':'');F.append(c)}}
  if(document.documentElement.classList.contains('ph'))F.prepend(btn('Close',()=>sxClose(true),'dec'))}
 e.classList.toggle('ordering',SX.mode==='order');e.classList.add('show');document.body.classList.add('sx-on')}
function sxOpen(mode,data){SX=Object.assign({mode},data||{});sxRender()}
function sxClose(user){if(!SX)return;if(user&&SX.mode==='order')return;SX=null;SXF=null;const e=$('stkx');if(e)e.classList.remove('show','ordering');document.body.classList.remove('sx-on');$('peek').classList.remove('show')}
function sxSync(){if(!SX)return;if(SX.mode==='view'&&!S.stack.length)return sxClose();if(SX.mode==='order'&&G?.waiting_for?.type!=='OrderTriggers')return sxClose();if(SX.mode==='pick'&&!PK)return sxClose();if(SX.mode!=='order'||!$('stkx')?.querySelector('.sxr.lift'))sxRender()}
function sxRenumber(){const L=$('stkx').querySelector('.sxl');const ids=[...L.querySelectorAll('.sxr.drag')].map((r,i)=>{r.querySelector('.sxn').textContent=i+1;return r.dataset.cid});if(SX&&SX.mode==='order')SX.rows.sort((a,b)=>ids.indexOf(a.cid)-ids.indexOf(b.cid))}
function sxConfirm(){if(!SX||SX.mode!=='order')return;const ids=SX.rows.map(r=>r.cid).reverse();SX=null;$('stkx').classList.remove('show','ordering');document.body.classList.remove('sx-on');submit({type:'sequence',data:{choiceIds:ids}})}
function sxFlip(L,fn,skip){const rows=[...L.querySelectorAll('.sxr')],r0=new Map(rows.map(r=>[r,r.getBoundingClientRect().top]));fn();for(const r of rows){if(r===skip)continue;const dy=r0.get(r)-r.getBoundingClientRect().top;if(Math.abs(dy)>1)r.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}}
function sxPing(r){r.classList.remove('moved');void r.offsetWidth;r.classList.add('moved');setTimeout(()=>r.classList.remove('moved'),700)}
function sxDrag(L){let d=null;
 let moved=false;L.addEventListener('click',e=>{if(moved){moved=false;return}const r=e.target.closest('.sxr.drag');if(!r||e.target.closest('.sxg'))return;const first=L.querySelector('.sxr.drag');if(first&&first!==r){sxFlip(L,()=>L.insertBefore(r,first));sxRenumber();sxPing(r);sfx('tap')}});
 L.addEventListener('pointerdown',e=>{const r=e.target.closest('.sxr.drag');if(!r||e.target.closest('button'))return;if(e.pointerType!=='mouse'&&!e.target.closest('.sxg'))return;d={r,y:e.clientY,on:false,id:e.pointerId};try{r.setPointerCapture(e.pointerId)}catch{}});
 L.addEventListener('pointermove',e=>{if(!d)return;if(!d.on&&Math.abs(e.clientY-d.y)<5)return;d.on=true;moved=true;d.r.classList.add('lift');e.preventDefault();
  const sib=[...L.querySelectorAll('.sxr.drag')].filter(x=>x!==d.r);let before=null;for(const s of sib){const b=s.getBoundingClientRect();if(e.clientY<b.top+b.height/2){before=s;break}}
  if(before){if(d.r.nextElementSibling!==before){sxFlip(L,()=>L.insertBefore(d.r,before),d.r);d.mv=true}}else{const last=sib[sib.length-1];if(last&&last.nextElementSibling!==d.r){sxFlip(L,()=>last.after(d.r),d.r);d.mv=true}}});
 const end=()=>{if(!d)return;d.r.classList.remove('lift');if(d.mv)sxPing(d.r);try{d.r.releasePointerCapture(d.id)}catch{}d=null;sxRenumber()};
 L.addEventListener('pointerup',end);L.addEventListener('pointercancel',end)}
const ARW={};
const arcD=(p0,p2)=>{const d=Math.hypot(p2[0]-p0[0],p2[1]-p0[1]),mx=(p0[0]+p2[0])/2,my=Math.min(p0[1],p2[1])-Math.min(d*.2,innerHeight*.14);return `M${p0[0]} ${p0[1]}Q${mx} ${my} ${p2[0]} ${p2[1]}`};
let RIBN=0;
function ribGrad(g,p0,p2){const l=g.querySelector('linearGradient');if(!l)return;l.setAttribute('x1',p0[0]);l.setAttribute('y1',p0[1]);l.setAttribute('x2',p2[0]);l.setAttribute('y2',p2[1])}
function ribbon(p0,p2,col){const ns='http://www.w3.org/2000/svg',dd=arcD(p0,p2),g=document.createElementNS(ns,'g'),id='rg'+(++RIBN);g.dataset.col=col;g.setAttribute('class','rib');g.style.setProperty('--rc',col);
 g.innerHTML=`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--rc)" stop-opacity="0"/><stop offset=".3" style="stop-color:var(--rc)" stop-opacity=".75"/><stop offset="1" style="stop-color:var(--rc)" stop-opacity="1"/></linearGradient></defs><path d="${dd}" stroke="url(#${id})" stroke-opacity=".3" stroke-width="13" fill="none" filter="url(#gl)" stroke-linecap="round"/><path d="${dd}" stroke="url(#${id})" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${dd}" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/><path class="pulse" d="${dd}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8" filter="url(#gl2)"/><g class="tip"><circle r="9" style="fill:var(--rc)" opacity=".4" filter="url(#gl)"/><path d="M-14 -7.5 L3 0 L-14 7.5 L-9.5 0Z" fill="#fff" style="stroke:var(--rc)" stroke-width="1.6" stroke-linejoin="round"/></g>`;
 ribGrad(g,p0,p2);placeTip(g,dd);return g}
function placeTip(g,dd){const q=g.querySelector(':scope>path'),L=q.getTotalLength(),a=q.getPointAtLength(L),b=q.getPointAtLength(Math.max(0,L-6));g.querySelector('.tip').setAttribute('transform',`translate(${a.x} ${a.y}) rotate(${Math.atan2(a.y-b.y,a.x-b.x)*180/Math.PI})`);const pu=g.querySelector('.pulse');pu.style.strokeDasharray=`46 ${L+46}`;pu.style.setProperty('--L',-(L+92)+'px')}
function setRibbon(g,p0,p2){const dd=arcD(p0,p2);g.querySelectorAll(':scope>path').forEach(q=>q.setAttribute('d',dd));ribGrad(g,p0,p2);placeTip(g,dd)}
function impact(p,col){const r=document.createElement('div');r.className='ring2';r.style.cssText=`left:${p[0]}px;top:${p[1]}px;border-color:${col}`;document.body.append(r);r.animate([{width:'12px',height:'12px',opacity:.9},{width:'90px',height:'90px',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>r.remove()}
function drawIn(g,p2){g.querySelectorAll(':scope>path:not(.pulse)').forEach(q=>{const L=q.getTotalLength();q.animate([{strokeDasharray:`0 ${L}`},{strokeDasharray:`${L} 0`}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})});const t=g.querySelector('.tip');t.style.opacity=0;setTimeout(()=>{t.style.opacity=1;if(p2)impact(p2,g.dataset.col)},220)}
const rect=e=>e.getBoundingClientRect(),ctr=r=>[r.left+r.width/2,r.top+r.height/2];
const seatEl=p=>document.querySelector(`[data-seat="${p}"]`);
const CTR=[['energy','Energy','#f0c75a','<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'],['poison_counters','Poison','#7fd08a','<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/>']];
function counters(plate,pid){const ob=plate&&plate.querySelector('.ctrs');if(ob)ob.remove();return;const pl=G.players.find(p=>p.id===pid);let box=plate.querySelector('.ctrs');
 if(!box){box=document.createElement('div');box.className='ctrs';plate.append(box)}
 const html=pl?CTR.filter(([k])=>pl[k]>0).map(([k,n,c,svg])=>`<span class="ctr" style="color:${c}" title="${n}: ${pl[k]}"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${svg}</svg><b>${pl[k]}</b><span class="sr">${n}</span></span>`).join(''):'';
 if(box.innerHTML!==html){const was=box.dataset.v,now=CTR.map(([k])=>pl?.[k]||0).join(',');box.innerHTML=html;if(was&&was!==now)box.animate([{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:220});box.dataset.v=now}}
const TICK=new Map();let LOOPEND=0;
function untick(el){const t=TICK.get(el);if(t&&t.raf)cancelAnimationFrame(t.raf);TICK.delete(el)}
function tickNum(el,v,fmt){if(!el)return;fmt=fmt||(x=>String(x));let t=TICK.get(el);
 const live=LOOP||performance.now()-LOOPEND<1500;
 if(!t||typeof v!=='number'||(!live&&!t.raf)){if(t&&t.raf)cancelAnimationFrame(t.raf);TICK.set(el,{shown:v,target:v,raf:0,fmt});el.textContent=fmt(v);return}
 t.fmt=fmt;if(v===t.target){if(!t.raf)el.textContent=fmt(t.shown);return}
 t.target=v;t.per=Math.max(10,650/Math.abs(v-t.shown));
 if(!t.raf){t.last=performance.now();const step=now=>{const n=Math.floor((now-t.last)/t.per);
   if(n>0){t.last+=n*t.per;const d=t.target-t.shown;t.shown+=Math.sign(d)*Math.min(Math.abs(d),n);el.textContent=t.fmt(t.shown)}
   t.raf=t.shown!==t.target?requestAnimationFrame(step):0};t.raf=requestAnimationFrame(step)}}
const ringEl=p=>p==='me'?$('mMed').querySelector('.ring'):$('spotRing');
const faceOf=c=>EL[c.id]&&EL[c.id].isConnected&&EL[c.id].offsetParent?EL[c.id].querySelector('.face'):null;
const rOf=c=>{const f=faceOf(c)||(c.zone==='bf'&&[...document.querySelectorAll('.card')].find(x=>x.dataset.n===c.name&&x.offsetParent&&S.cards.find(y=>y.id===x.dataset.id)?.zone==='bf')?.querySelector('.face'));if(f)return rect(f);return c.owner==='me'?rect($('mMed')):rect(seatEl(c.owner))};
const unrot=e=>{const r=rect(e),w=e.offsetWidth,h=e.offsetHeight,[x,y]=ctr(r);return{left:x-w/2,top:y-h/2,width:w,height:h}};
const tgtPoint=t=>t.player?ctr(rect(ringEl(t.player))):t.stk?(SKE[t.stk]?ctr(rect(SKE[t.stk])):[innerWidth-40,innerHeight*.3]):ctr(rOf(t));
const tKey=t=>t.player?'p'+t.player:t.stk?'k'+t.stk:'o'+t.oid;
function targets(){const live=new Set(),now=performance.now();
 const foc=S.stack.find(x=>x.id===SXF);for(const it of (foc?[foc]:S.stack.slice(document.documentElement.classList.contains('ph')?-3:-2)).filter(Boolean)){const e=SKE[it.id];if(!e)continue;const r=unrot(e),top=it===S.stack[S.stack.length-1],p0=top?[r.left-16,r.top+r.height*.4]:[r.left+r.width*.5,r.top-6],col=it.ctrl==='me'?'#1e90ff':'#ff4500';
  for(const t of it.tgts||[]){if(!t.stk&&!t.player&&t.zone&&t.zone!=='bf')continue;if(t.stk){const j=S.stack.findIndex(x=>x.id===t.stk);if(SX||j<0||S.stack.length-1-j>=(document.documentElement.classList.contains('ph')?3:2))continue}const k=it.id+'|'+tKey(t),p2=tgtPoint(t);live.add(k);let g=ARW[k];
   if(!g){const h=HANDOFF[tKey(t)];delete HANDOFF[tKey(t)];
    if(h&&now-h.t<6000){g=ARW[k]=h.g&&h.g.isConnected?h.g:ribbon(h.p0,p2,AIMC);if(!g.isConnected)$('fx').append(g);
     requestAnimationFrame(()=>g.style.setProperty('--rc',col));const a=h.p0,t0=now;g._tw=t0+260;
     const step=()=>{const f=Math.min(1,(performance.now()-t0)/260),ez=1-(1-f)**3,q=tgtPoint(t);setRibbon(g,[a[0]+(p0[0]-a[0])*ez,a[1]+(p0[1]-a[1])*ez],q);if(f<1&&g.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)}
    else{g=ARW[k]=ribbon(p0,p2,col);$('fx').append(g);drawIn(g,p2)}}
   else if(!(g._tw>now))setRibbon(g,p0,p2)}}
 for(const id in ARW)if(!live.has(id)){const g=ARW[id];delete ARW[id];g.animate([{opacity:1},{opacity:0}],{duration:200}).onfinish=()=>g.remove()}
 if(typeof relArrows==='function')relArrows()}
const MC={White:'w',Blue:'u',Black:'b',Red:'r',Green:'g',Colorless:'c'};
function manaCls(s){s=String(s);return MC[s]||({white:'w',blue:'u',black:'b',red:'r',green:'g',colorless:'c'})[s.toLowerCase()]||s.toLowerCase()}
function manaNote(m){const TY=['Creature','Artifact','Enchantment','Instant','Sorcery','Planeswalker','Land','Battle','Legendary','Commander'],parts=[];
 const lab=x=>{if(x==null)return'';if(typeof x==='string')return human(x);const k=x.type||Object.keys(x)[0];const v=x.type?x.data:x[k];const val=v==null?'':typeof v==='string'?v:Array.isArray(v)?v.join(', '):Object.values(v).filter(y=>typeof y==='string').join(', ');return human(k).replace(/^Only For /,'Only for ')+(val?': '+human(val):'')};
 for(const r of m.restrictions||[]){const js=JSON.stringify(r),ty=TY.filter(t=>js.includes(t)),ab=/Abilit|Activat/i.test(js),sp=/Spell|Cast/i.test(js)||!ab;
  if(ty.length)parts.push('Can only pay for '+ty.map(t=>t.toLowerCase()).join(' or ')+(ab&&sp?' spells or abilities':ab?' abilities':' spells'));else if(ab&&!/Spell/i.test(js))parts.push('Can only pay for abilities');else parts.push(lab(r))}
 for(const g of m.grants||[]){const js=JSON.stringify(g);if(/Counter/i.test(js))parts.push("The spell it pays for can't be countered");else if(/Haste/i.test(js))parts.push('The creature it pays for gains haste');else parts.push(lab(g))}
 if(m.expiry)parts.push('Lasts until '+human(typeof m.expiry==='string'?m.expiry:m.expiry.type||'').toLowerCase());
 const src=obj(m.source_id);return(src&&!hiddenO(src)?src.name+': ':'')+parts.join(' · ')}
const MNAME={w:'White',u:'Blue',b:'Black',r:'Red',g:'Green',c:'Colorless'};
function drawPool(){const groups=new Map();for(const m of G.players[ME].mana_pool?.mana||[]){const k=MC[m.color]||manaCls(typeof m.color==='string'?m.color:m.color?.type||'c'),kk='wubrgc'.includes(k)&&k.length===1?k:'c',sp=(m.restrictions||[]).length||(m.grants||[]).length||m.expiry;
  const key=kk+'|'+(sp?JSON.stringify([m.restrictions,m.grants,m.expiry]):'');let g=groups.get(key);if(!g){g={k:kk,n:0,sp:!!sp,m,src:new Map()};groups.set(key,g)}g.n++;
  const so=obj(m.source_id),sn=so&&!hiddenO(so)?so.name:'';if(sn)g.src.set(sn,(g.src.get(sn)||0)+1)}
 const html=[...groups.values()].sort((a,b)=>a.sp-b.sp||'wubrgc'.indexOf(a.k)-'wubrgc'.indexOf(b.k)).map(g=>{const from=[...g.src].map(([n,c])=>n+(c>1?' ×'+c:'')).join(', '),note=g.sp?manaNote(g.m).replace(/^[^:]*: /,''):'';
  return `<button type="button" class="mp ${g.k}${g.sp?' sp':''}" data-t="${esc(MNAME[g.k]+' mana ×'+g.n)}" data-f="${esc(from)}" data-n="${esc(note)}"><i class="ms ms-${g.k}"></i>${g.n>1?`<b>${g.n}</b>`:''}</button>`}).join('');
 const pool=$('pool');if(pool.parentElement!==document.body)document.body.append(pool);if(pool.dataset.h!==html){pool.dataset.h=html;pool.innerHTML=html;const t=$('mtip');if(t)t.classList.remove('show')}
 if(!pool._tip){pool._tip=1;const show=b=>{let t=$('mtip');if(!t){t=document.createElement('div');t.id='mtip';document.body.append(t)}t.innerHTML=`<b>${b.dataset.t}</b>${b.dataset.f?`<span>From ${b.dataset.f}</span>`:''}${b.dataset.n?`<em>${b.dataset.n}</em>`:''}`;t.classList.add('show');const r=b.getBoundingClientRect();t.style.left=Math.max(8,Math.min(innerWidth-t.offsetWidth-8,r.left+r.width/2-t.offsetWidth/2))+'px';t.style.top=(r.top-t.offsetHeight-10)+'px'},hide=()=>{const t=$('mtip');if(t)t.classList.remove('show')};
  pool.addEventListener('pointerover',e=>{const b=e.target.closest('.mp');if(b&&e.pointerType==='mouse')show(b)});pool.addEventListener('pointerout',e=>{if(e.pointerType==='mouse')hide()});
  pool.addEventListener('click',e=>{const b=e.target.closest('.mp');if(!b)return;const t=$('mtip');t&&t.classList.contains('show')&&t.dataset.for===b.dataset.t+b.dataset.n?hide():(show(b),$('mtip').dataset.for=b.dataset.t+b.dataset.n)});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#pool'))hide()})}}

let actx;
function sfx(t){if(muted)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const a=actx,n=a.currentTime,o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);
 const Q={slam:['sine',150,45,.5,.22],land:['sine',110,60,.3,.15],tap:['triangle',900,700,.08,.05],orb:['sine',520,980,.12,.18],hit:['sawtooth',120,40,.18,.25],draw:['triangle',300,520,.06,.12],stk:['sine',660,440,.1,.12]}[t];
 o.type=Q[0];o.frequency.setValueAtTime(Q[1],n);o.frequency.exponentialRampToValueAtTime(Q[2],n+Q[4]);g.gain.setValueAtTime(Q[3],n);g.gain.exponentialRampToValueAtTime(.001,n+Q[4]);o.start(n);o.stop(n+Q[4]+.02)}catch(e){}}
function banner(t,red){const b=$('banner');b.textContent=t||'';b.classList.toggle('show',!!t);b.classList.toggle('r',!!red)}
const flash=(t,ms=1600)=>{banner(t);setTimeout(()=>{if($('banner').textContent===t)banner('')},ms)};
function shock(r,big){const[x,y]=ctr(r);const g=document.createElement('div');g.className='ring2';g.style.left=x+'px';g.style.top=y+'px';document.body.append(g);
 g.animate([{width:r.width*.9+'px',height:r.width*.9+'px',opacity:.7},{width:r.width*2+'px',height:r.width*2+'px',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>g.remove();
 if(big)$('board').animate([{translate:'0 0'},{translate:'0 2px'},{translate:'0 0'}],{duration:200,easing:'ease-out'})}
function pop(target,txt,good){const[x,y]=ctr(rect(target));const p=document.createElement('div');p.className='pop'+(good?' g':'');p.textContent=txt;p.style.left=x+'px';p.style.top=y+'px';document.body.append(p);
 p.animate([{opacity:0,translate:'0 0',scale:.5},{opacity:1,translate:'0 -26px',scale:1.2,offset:.25},{opacity:0,translate:'0 -60px',scale:1}],{duration:900,easing:'ease-out'}).onfinish=()=>p.remove()}
const FLYQ={},FLYH={};
const fez=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,FK={low:{lf:.1,l0:18,l1:60,bp:.04,d:.85},fall:{lf:0,l0:0,l1:0,bp:0,d:.9,tl:1.2,q:0,ef:t=>.5*t*t+.5*fez(t)},toss:{lf:.1,l0:16,l1:60,bp:0,d:.8,tl:1.5,q:.02},calm:{lf:.08,l0:10,l1:50,bp:0,d:1.15,tl:.4,q:0},hop:{lf:.3,l0:40,l1:90,bp:.05,d:.8,q:.02},mill:{lf:.4,l0:70,l1:120,bp:.14,d:1.7,q:.02,fl:1},search:{lf:.45,l0:80,l1:130,bp:.16,d:1.6,q:.02,fl:1},shove:{lf:.04,l0:0,l1:26,bp:0,d:.6,tl:2.2,q:.02,ef:t=>t*t*(.55+.45*t)}};
async function flyFaceOld(html,W,fromR,toR,o={}){
 const flip=!!o.flip,mode=o.mode||'arc',dur=(o.dur||({lift:560,direct:430,arc:600,pop:420}[mode]))*Math.max(.5,Math.min(1,SPEED+.3));
 const H=W*1.4,f=document.createElement('div');f.className='fly';f.style.cssText=`width:${W}px;height:${H}px;--w:${W}px`;
 f.innerHTML=`<div class="in"><div>${html}</div><div class="bk">${backHTML}</div></div>`;
 const im=imgOK?[...f.querySelectorAll('img')]:[];if(im.length){f.style.visibility='hidden';document.body.append(f);await Promise.race([Promise.all(im.map(i=>i.decode().then(()=>i.classList.add('ok')).catch(()=>{}))),sleep(160)]);f.style.visibility=''}else document.body.append(f);
 const[x0,y0]=ctr(fromR),[x1,y1]=ctr(toR),s0=fromR.width/W,s1=toR.width/W,T=(x,y,sc,r=0)=>`translate(${x-W/2}px,${y-H/2}px) rotate(${r}deg) scale(${sc})`;
 const sh=(b,y)=>`drop-shadow(0 ${y}px ${b}px rgba(0,0,0,.55))`;
 if(flip)f.firstChild.animate([{transform:'rotateY(180deg)'},{transform:'rotateY(180deg)',offset:.2},{transform:'rotateY(0)'}],{duration:dur,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
 let k,ease='cubic-bezier(.45,0,.2,1)';
 if(mode==='lift'){const up=Math.min(170,innerHeight*.18);k=[{transform:T(x0,y0,s0),filter:sh(4,3)},{transform:T(x0+(x1-x0)*.08,y0-up,Math.max(s0,s1)*1.1,(x1>x0?3:-3)),filter:sh(18,22),offset:.32},{transform:T(x1,y1,s1),filter:sh(10,10)}];ease='cubic-bezier(.3,0,.15,1)'}
 else if(mode==='direct'){k=[{transform:T(x0,y0,s0),filter:sh(14,16)},{transform:T(x0+(x1-x0)*.55,y0+(y1-y0)*.5,(s0+s1)/2*1.04),filter:sh(16,18),offset:.5},{transform:T(x1,y1,s1),filter:sh(3,2)}];ease='cubic-bezier(.5,0,.25,1)'}
 else{k=[{transform:T(x0,y0,s0)},{transform:T((x0+x1)/2,Math.min(y0,y1)-H*.35,Math.max(s0,s1)*1.12),offset:.5},{transform:T(x1,y1,s1)}]}
 return f.animate(k,{duration:dur,easing:ease}).finished.then(()=>f.remove())}
async function flyFace(html,W,fromR,toR,o={}){if(oldMid())return flyFaceOld(html,W,fromR,toR,o);
 const flip=o.flip,K=FK[o.kind]||{},H=W*1.4,f=document.createElement('div'),lim=(v,a,b)=>Math.max(a,Math.min(b,v));f.className='fly'+(o.dim?' dim':'');f.style.cssText=`width:${W}px;height:${H}px;--w:${W}px`;
 f.innerHTML=`<i class="fsh"></i><div class="in"><div>${html}</div><div class="bk">${backHTML}</div></div>`;
 const im=imgOK?[...f.querySelectorAll('img')]:[];if(im.length){f.style.visibility='hidden';document.body.append(f);await Promise.race([Promise.all(im.map(i=>i.decode().then(()=>i.classList.add('ok')).catch(()=>{}))),sleep(160)]);f.style.visibility=''}else document.body.append(f);
 if(o.id&&FLYH[o.id]){FLYH[o.id].remove();delete FLYH[o.id]}
 const[x0,y0]=ctr(fromR),[x1,y1]=ctr(toR),ori=R=>R.width>R.height*1.05?{r:90,sx:R.height/W,sy:R.width/H}:{r:0,sx:R.width/W,sy:R.height/H},A=ori(fromR),B=ori(toR),dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy),lift=lim(d*(K.lf??.24),K.l0??36,K.l1??170),cx=x0+dx*.5,cy=Math.min(y0,y1)-lift+Math.abs(dy)*.12,tilt=lim(dx/55,-7,7)*(K.tl??1),bp=K.bp??.07,ef=K.ef||(t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2),sp=Math.max(.5,Math.min(1,SPEED+.3)),dur=(o.dur||lim(260+d*.3,340,560)*(K.d??1))*sp,T=(x,y,sx,sy,r=0)=>`translate(${(x-W/2).toFixed(2)}px,${(y-H/2).toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`,k=[],n=40;
 for(let i=0;i<=n;i++){const e=ef(i/n),u=1-e,b=Math.sin(Math.PI*e),m=1+bp*b;k.push({transform:T(u*u*x0+2*u*e*cx+e*e*x1,u*u*y0+2*u*e*cy+e*e*y1,(A.sx+(B.sx-A.sx)*e)*m,(A.sy+(B.sy-A.sy)*e)*m,A.r+(B.r-A.r)*e+tilt*b)})}
 const inn=f.querySelector('.in');if(flip==='down')inn.animate([{transform:'rotateY(0)'},{transform:'rotateY(180deg)',offset:.6},{transform:'rotateY(180deg)'}],{duration:dur,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});else if(flip)inn.animate(K.fl?[{transform:'rotateY(180deg)'},{transform:'rotateY(180deg)',offset:.08},{transform:'rotateY(0)',offset:.62},{transform:'rotateY(0)'}]:[{transform:'rotateY(180deg)'},{transform:'rotateY(0)',offset:.6},{transform:'rotateY(0)'}],{duration:dur,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
 if(lift>30)f.firstChild.animate([{opacity:.3,transform:'translateY(8px)'},{opacity:.55,transform:'translateY(26px) scale(1.06)',offset:.5},{opacity:.3,transform:'translateY(8px)'}],{duration:dur,easing:'ease-in-out'});
 await f.animate(k,{duration:dur,easing:'linear',fill:'forwards'}).finished;
 if(o.id&&o.more&&o.more()){FLYH[o.id]=f;setTimeout(()=>{if(FLYH[o.id]===f){f.remove();delete FLYH[o.id]}},700)}else f.remove()}
function pileEl(o,z){const col=o==='me'?$('mL'):$('oR');return col.querySelector(`[data-z="${z}"]`)}
function captureRects(){const R={};for(const c of S.cards){const f=faceOf(c);if(f)R[c.oid]=rect(f)}for(const id in SKE){const e=SKE[id];if(e.isConnected)R['s'+e.dataset.oid]=unrot(e)}return R}
function ohRect(i){const b=$('ohand'),e=b&&b.querySelector('.oh'),w=e&&e.offsetWidth||px('--cw')*1.25,n=b?b.children.length:0,sp=parseFloat(b&&b.style.getPropertyValue('--sp'))||.44,x=innerWidth/2+(i==null?0:(i-(n-1)/2)*w*sp),h=w*1.4,t=-w*.62;return{left:x-w/2,top:t,width:w,height:h,right:x+w/2,bottom:t+h,x:x-w/2,y:t}}
const evHas=(id,a,b)=>(typeof lastEv!=='undefined'&&lastEv||[]).some(e=>e&&e.type==='ZoneChanged'&&e.data&&e.data.object_id===id&&e.data.from===a&&e.data.to===b);
const faceRect=oid=>{const c=S.cards.find(x=>x.oid===oid),el=c&&EL[c.id];return el&&el.isConnected&&el.offsetParent?rect(el.querySelector('.face')||el):null},evT=(t,id)=>(typeof lastEv!=='undefined'&&lastEv||[]).some(e=>e&&e.type===t&&e.data&&(e.data.object_id===id||e.data.permanent_id===id));
function ringFx(r,col='rgba(200,185,255,.8)'){const[x,y]=ctr(r),g=document.createElement('div'),S0=Math.max(r.width,60);g.style.cssText=`position:fixed;left:${x-S0/2}px;top:${y-S0/2}px;width:${S0}px;height:${S0}px;border-radius:50%;border:2px solid ${col};pointer-events:none;z-index:56`;document.body.append(g);g.animate([{transform:'scale(.7)',opacity:.75},{transform:'scale(1.9)',opacity:0}],{duration:540,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>g.remove()}
function wispFx(a,b,delay=0){const w=document.createElement('div');w.className='wsp';document.body.append(w);const[x0,y0]=ctr(a),[x1,y1]=ctr(b),cx=(x0+x1)/2,cy=Math.min(y0,y1)-90,k=[];for(let i=0;i<=24;i++){const t=i/24,e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,u=1-e;k.push({transform:`translate(${(u*u*x0+2*u*e*cx+e*e*x1).toFixed(1)}px,${(u*u*y0+2*u*e*cy+e*e*y1).toFixed(1)}px) scale(${(.6+.6*Math.sin(Math.PI*e)).toFixed(2)})`,opacity:i<24?1:0})}w.animate(k,{duration:460,delay,easing:'linear',fill:'both'}).onfinish=()=>w.remove()}
function nether(v){const w=20,h=28,cv=document.createElement('canvas');cv.width=w;cv.height=h;v.append(cv);const cx=cv.getContext('2d'),im=cx.createImageData(w,h),PAL=[[20,5,48],[52,14,116],[88,30,184],[124,56,228],[166,108,255],[214,184,255]],t0=performance.now();let live=true;
 (function dr(){if(!live)return;const t=(performance.now()-t0)/1000;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x-9.5,dy=(y-13.5)*.8,a=Math.atan2(dy,dx),d=Math.hypot(dx,dy);let n=Math.sin(a*2+d*.55-t*2.6)+Math.sin(x*.55+t*1.3+Math.sin(y*.45-t*1.1)*1.5)*.7+Math.sin(y*.5-t*1.6+Math.sin(x*.5+t*.8)*1.3)*.7;n=(n+2.4)/4.8;const f=Math.max(0,Math.min(4.999,n*5)),i=f|0,k=f-i,A=PAL[i],B=PAL[i+1],o=(y*w+x)*4;im.data[o]=A[0]+(B[0]-A[0])*k;im.data[o+1]=A[1]+(B[1]-A[1])*k;im.data[o+2]=A[2]+(B[2]-A[2])*k;im.data[o+3]=255}cx.putImageData(im,0,0);requestAnimationFrame(dr)})();return()=>{live=false}}
function portalFx(r){return new Promise(ok=>{const v=document.createElement('div');v.className='vdp';v.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;document.body.append(v);const stop=nether(v);v.animate([{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'scale(1)'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'});setTimeout(()=>{ok();v.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.14)'}],{duration:640,delay:260,easing:'ease-out',fill:'forwards'}).onfinish=()=>{stop();v.remove()}},760)})}
function flashRect(r,delay=0,col='#efe6ff',al=.85){const d=document.createElement('div');d.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:8px;background:${col};pointer-events:none;z-index:56;opacity:0`;document.body.append(d);d.animate([{opacity:0},{opacity:al,offset:.3},{opacity:0}],{duration:460,delay,easing:'ease-out'}).onfinish=()=>d.remove()}
function pileFly(r,html){const W=r.width,f=document.createElement('div');f.className='fly';f.style.cssText=`width:${W}px;height:${W*1.4}px;--w:${W}px`;f.innerHTML=`<div class="in"><div>${html}</div></div>`;f.style.transformOrigin='0 0';document.body.append(f);return f}
function shuffleFx(p){const pile=pileEl(p,'lib');if(!pile)return;const r=rect(pile),W=r.width,sy=Math.min(1,r.height/(W*1.4)),T=(x,y,ro)=>`translate(${(r.left+x).toFixed(1)}px,${(r.top+y).toFixed(1)}px) rotate(${ro}deg) scale(1,${sy.toFixed(4)})`;
 for(let i=0;i<6;i++){const f=pileFly(r,backHTML),sg=i%2?1:-1;f.animate([{transform:T(0,0,0)},{transform:T(sg*W*.42,-6,sg*7),offset:.28},{transform:T(sg*W*.42,-6,sg*7),offset:.4},{transform:T(0,-4,0),offset:.72},{transform:T(0,0,0)}],{duration:760,delay:i*26,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'}).onfinish=()=>f.remove()}}
function peekFx(p,top,bot){const pile=pileEl(p,'lib');if(!pile)return;const r=rect(pile),W=r.width,H=W*1.4,up=p==='me'?-1:1,sy=Math.min(1,r.height/H),T=(x,y,sc)=>`translate(${(r.left+x).toFixed(1)}px,${(r.top+y).toFixed(1)}px) scale(${sc},${(sc>1.1?sc:sc*sy).toFixed(4)})`,n=Math.min(3,top+bot);
 for(let i=0;i<n;i++){const f=pileFly(r,backHTML),down=i>=Math.min(top,n);f.animate(down?[{transform:T(0,0,1),opacity:1},{transform:T(W*.9,up*H*.55,1.22),opacity:1,offset:.3},{transform:T(W*.9,up*H*.55,1.22),opacity:1,offset:.6},{transform:T(0,H*.42,.97),opacity:1,offset:.88},{transform:T(0,H*.2,.97),opacity:0}]:[{transform:T(0,0,1)},{transform:T(W*.9,up*H*.55,1.22),offset:.3},{transform:T(W*.9,up*H*.55,1.22),offset:.6},{transform:T(0,-5,1),offset:.92},{transform:T(0,0,1)}],{duration:1150,delay:i*150,easing:'cubic-bezier(.3,0,.2,1)',fill:'both'}).onfinish=()=>f.remove()}}
function flickerFx(oid){const c=S.cards.find(x=>x.oid===oid),el=c&&EL[c.id];if(!el||!el.isConnected)return;const f=el.querySelector('.face')||el,r=rect(f);f.animate([{opacity:1},{opacity:0,offset:.22},{opacity:0,offset:.72},{opacity:1}],{duration:1150,easing:'ease-in-out'});flashRect(r,0);flashRect(r,740);setTimeout(()=>{try{shock(rect(f),false)}catch{}},830);
 const pile=pileEl(c.owner,'exile');if(pile&&c.name){const g=pileFly(rect(pile),faceHTML(c.name)),pr=rect(pile);g.style.transform=`translate(${pr.left}px,${pr.top}px) scale(1,${Math.min(1,pr.height/(pr.width*1.4)).toFixed(4)})`;g.animate([{opacity:0},{opacity:1,offset:.26},{opacity:1,offset:.7},{opacity:0}],{duration:1150,easing:'ease-in-out',fill:'both'}).onfinish=()=>g.remove()}}
const MFXSEEN=new WeakSet();
function motionFx(){const ev=typeof lastEv!=='undefined'&&lastEv||[];if(!ev.length||MFXSEEN.has(ev)||oldMid())return;MFXSEEN.add(ev);const flk=new Set(),done=new Set();let wn=0;
 ev.forEach((e,i)=>{if(!e||!e.data)return;const d=e.data;
  const id=d.object_id??d.permanent_id??d.source_id,once=k=>{if(done.has(k))return false;done.add(k);return true};
  if(e.type==='CounterAdded'){const r=faceRect(id);if(r&&once('c'+id)){flashRect(r,0,'#efe6ff',.42);ringFx(r)}}
  else if(/^(PermanentPhasedOut|PermanentPhasedIn|Transformed|TurnedFaceUp|TurnedFaceDown|Flipped)$/.test(e.type)){const r=faceRect(id);if(r&&once('f'+id)){flashRect(r,0,'#efe6ff',.7);if(e.type!=='PermanentPhasedOut')ringFx(r)}}
  else if(e.type==='AbilityTriggered'){const a=faceRect(d.source_id??d.object_id),t=document.querySelector('#stk .sk.top')||document.querySelector('#stk .sk');if(a&&t&&wn<4)wispFx(a,rect(t),70*wn++)}
  else if(e.type==='SpellCopied'||e.type==='CardCopyCreated'){const t=document.querySelector('#stk .sk.top');if(t&&once('cp'))flashRect(rect(t),0,'#efe6ff',.7)}
  else if(e.type==='PlayerPerformedAction'){const a=String(d.action||''),p=KEY(d.player_id);if(/shuffl/i.test(a))setTimeout(()=>shuffleFx(p),480);else if(/scry/i.test(a))peekFx(p,d.scry_top_count||0,d.scry_bottom_count||0)}
  else if(e.type==='ZoneChanged'&&d.to==='Exile'){const back=d.from==='Battlefield'&&ev.slice(i+1).some(x=>x&&x.type==='ZoneChanged'&&x.data&&x.data.object_id===d.object_id&&x.data.from==='Exile'&&x.data.to==='Battlefield');if(back){if(!flk.has(d.object_id)){flk.add(d.object_id);flickerFx(d.object_id)}}else{const o=obj(d.object_id),pile=pileEl(KEY(o?.owner??0),'exile');if(pile)flashRect(rect(pile),480)}}})}
function animateDiff(before,quiet){
 if(quiet){PREV=new Map(S.cards.map(c=>[c.oid,c.zone]));return}
 const moves=[],mills=[],HC=document.documentElement.classList,ob=$('ohand');let od=0;
 if(HC.contains('stg')&&!HC.contains('g3')){PREV=new Map(S.cards.map(c=>[c.oid,c.zone]));return}
 for(const c of S.cards){const was=PREV.get(c.oid);if(was===c.zone)continue;
  if(was===undefined&&!PREV.size)continue;
  let from=before[c.oid]||before['s'+c.oid];
  if(!from){if(c.zone==='hand'){const p=pileEl(c.owner,'lib');from=p?rect(p):null}else if(was==='hand'&&c.owner!=='me'){from=oldMid()?rect(seatEl(c.owner).querySelector('.ring')):ohRect()}}
  let to=null,hideEl=null;
  if(c.zone==='stack'){const s=SKE['s'+c.oid];if(s){to=oldMid()?unrot(s):rect(s);hideEl=s}}
  else if(c.zone==='gy'||c.zone==='exile'){const p=pileEl(c.owner,c.zone);to=p?rect(p):null}
  else if(c.zone==='hand'&&c.owner!=='me'){if(oldMid()||!ob)to=rect(seatEl(c.owner).querySelector('.ring'));else{const n=ob.children.length,j=Math.max(0,n-1-od++);to=ohRect(j);hideEl=ob.children[j]||null}}
  else{const f=faceOf(c);if(f){to=rect(f);hideEl=EL[c.id]}}
  if(!to)continue;
  if(c.zone==='bf'&&was==='gy'&&!oldMid()&&hideEl&&!from){const he=hideEl,gp=pileEl(c.owner,'gy');he.style.visibility='hidden';if(gp)flashRect(rect(gp),0,'#05030a',.8);portalFx(to).then(()=>{he.style.visibility='';const fc=he.querySelector('.face')||he;fc.animate([{opacity:0},{opacity:1}],{duration:520,easing:'ease-out'});setTimeout(()=>{try{shock(rect(fc),true);sfx('slam')}catch{}},380)});continue}
  let k2=null;if(!from&&was===undefined&&c.zone==='bf'&&!oldMid()&&evHas(c.oid,'Library','Battlefield')){const lp=pileEl(c.owner,'lib');if(lp){from=rect(lp);k2='search'}}
  if(c.zone==='hand'&&c.owner==='me'&&was===undefined&&evHas(c.oid,'Library','Hand')&&!(lastEv||[]).some(e=>e&&e.type==='CardDrawn'&&e.data&&e.data.object_id===c.oid))k2='search';
  if(c.zone==='gy'&&was==='stack'&&(lastEv||[]).some(e=>e&&e.type==='StackResolved'&&e.data&&e.data.object_id===c.oid&&e.data.outcome&&e.data.outcome!=='Resolved'))k2='shove';
  if(c.zone==='gy'&&was==='bf'&&from&&!oldMid()&&evT('PermanentSacrificed',c.oid)){k2='toss';flashRect(from,0,'#e8c46e',.7)}
  let gold=false;if(!oldMid()){if(was==='cmd'&&from)ringFx(from,'rgba(232,196,110,.9)');if(c.zone==='cmd'){k2='calm';gold=true}}
  if(!from&&was===undefined&&(c.zone==='gy'||c.zone==='exile')){const lp=pileEl(c.owner,'lib');if(lp){mills.push({c,from:rect(lp),to,lp});continue}}
  if(!from){if(c.zone==='bf'&&hideEl){if(!oldMid()){flashRect(to,0,'#efe6ff',.6);ringFx(to)}hideEl.querySelector('.face').animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1.06)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})}continue}
  moves.push({c,was,from,to,hideEl,k2,gold})}
 if(!oldMid())for(const e of(typeof lastEv!=='undefined'&&lastEv||[])){if(!e||!e.data||(e.type!=='Attached'&&e.type!=='ControllerChanged'))continue;const id=e.data.object_id??e.data.attachment_id??e.data.source_id,c=S.cards.find(x=>x.oid===id);if(!c||c.zone!=='bf'||PREV.get(id)!=='bf'||moves.some(m=>m.c===c))continue;const r0=before[id],fc=faceOf(c),r1=fc&&rect(fc);if(!r0||!r1)continue;const[a,b]=ctr(r0),[x,y]=ctr(r1);if(Math.hypot(x-a,y-b)<30)continue;moves.push({c,was:'bf',from:r0,to:r1,hideEl:EL[c.id],k2:e.type==='Attached'?'low':'calm'})}
 for(const [oid,was] of PREV){if(was==='lib'||S.cards.some(c=>c.oid===oid))continue;const r=before[oid];if(!r)continue;const p=pileEl(KEY(obj(oid)?.owner??0),'lib');if(p){const o=obj(oid),nm=!oldMid()&&o&&o.name&&(was!=='hand'||KEY(o.owner??0)==='me')?o.name:null;moves.push({c:{name:nm,owner:'me'},was,from:r,to:rect(p),hideEl:null,down:!!nm})}}
 PREV=new Map(S.cards.map(c=>[c.oid,c.zone]));
 if(mills.length){const by=new Map();for(const m of mills)by.set(m.lp,(by.get(m.lp)||0)+1);for(const[lp,n]of by){try{pop(lp,'−'+n,false)}catch{}}
  const slow=mills.length<=15&&!oldMid(),om=oldMid();mills.slice(0,om?14:slow?15:24).forEach((m,i)=>setTimeout(()=>{flyFace(m.c.name?faceHTML(m.c.name):backHTML,Math.max(m.to.width,40),m.from,m.to,{mode:'arc',kind:slow?'mill':'hop',flip:true});sfx('draw')},i*(om?85:slow?260:45)))}
 if(moves.length>10&&oldMid())return;
 const step=moves.length>10?Math.min(48,900/moves.length):0;
 for(const[i,m]of moves.entries()){if(i>=36)break;const {c,was,from,to,hideEl}=m;if(hideEl)hideEl.style.visibility='hidden';
  const W=c.zone==='hand'&&c.owner==='me'?px('--hw'):Math.max(to.width,40),kind=c.zone==='gy'?(was==='bf'?'fall':was==='hand'?'toss':was==='stack'?'calm':undefined):c.zone==='bf'&&was==='hand'&&c.name&&D(c).k==='land'?'low':undefined;
  const kd=m.k2||kind;
  const face=c.name&&!(c.zone==='hand'&&c.owner!=='me')?faceHTML(c.name):backHTML;
  const go=()=>sleep(i*step).then(()=>flyFace(face,W,from,to,{mode:c.zone==='stack'?'lift':c.zone==='bf'&&was==='stack'?'direct':'arc',kind:kd,dim:kd==='fall'||kd==='shove',id:c.id,more:()=>FLYQ[c.id]!==pr,flip:m.down?'down':m.k2==='search'&&c.zone==='bf'?true:(was===undefined&&c.zone==='hand')||(was==='hand'&&c.owner!=='me'&&!!c.name&&!oldMid())})).then(()=>{if(m.gold)ringFx(to,'rgba(232,196,110,.9)');if(hideEl){hideEl.style.visibility='';if(c.zone==='bf'){const big=D(c).k!=='land';sfx(big?'slam':'land');shock(to,big)}if(c.zone==='stack')sfx('stk')}}),q=c.id?FLYQ[c.id]:null,pr=q?q.then(go,go):go();if(c.id){FLYQ[c.id]=pr;pr.then(()=>{if(FLYQ[c.id]===pr)delete FLYQ[c.id]},()=>{if(FLYQ[c.id]===pr)delete FLYQ[c.id]})}}
 if(moves.some(m=>m.c.zone==='hand'))sfx('draw');
 motionFx()}
function lifeFx(){for(const p of ORDER){const v=P[p].life,o=PREVLIFE[p];if(o!=null&&o!==v){const r=ringEl(p);if(!LOOP)pop(r,(v>o?'+':'')+(v-o),v>o);if(v<o){r.classList.remove('hit');void r.offsetWidth;r.classList.add('hit');sfx('hit')}}PREVLIFE[p]=v}}
function turnBanner(t,opp){const b=$('tban');
 if(!oldMid()){const i=t.lastIndexOf(' '),l=i>0?t.slice(0,i):'',r=i>0?t.slice(i+1):t,g=$('phg'),mid=document.querySelector('.mid');b.innerHTML=`<b class="tbl">${esc(l)}</b><b class="tbr">${esc(r)}</b>`;b.classList.add('tb2');if(g){const q=g.getBoundingClientRect();b.style.top=(q.top+q.height/2)+'px'}
  if(mid){mid.classList.add('tbn');mid.classList.toggle('tbo',!!opp);clearTimeout(turnBanner.t);turnBanner.t=setTimeout(()=>mid.classList.remove('tbn','tbo'),1450)}
  b.classList.toggle('opp',!!opp);b.classList.remove('go');void b.offsetWidth;b.classList.add('go');try{BootFX.set('flash',.6);BootFX.cue('mat',opp?1:0)}catch{sfx('slam')}return}
 if(b.classList.contains('tb2')){b.classList.remove('tb2');b.style.top='';b.innerHTML='<b></b>'}
 b.querySelector('b').textContent=t;b.classList.toggle('opp',!!opp);b.classList.remove('go');void b.offsetWidth;b.classList.add('go');sfx('slam')}


const PHS=['Untap','Upkeep','Draw','Main 1','Combat','Main 2','End'],PHX=['Un','Up','Dr','M1','Cmb','M2','End'];
function phaseBar(){const el=$('phases'),act=S.active==='me'?'me':'op',view=BARV||act,live=view===act,st=STOPS[view],skip=PASS&&PASS.turn===G?.turn_number?PASS.until??7:-1;
 const num=v=>typeof v==='number'?v:Array.isArray(v)?v.length:0,storm=G?num(G.spells_cast_this_turn):0,chips=[],ph=oldMid(),side={me:[],op:[]};
 if(ph&&storm>0)chips.push(`<span class="pc st" title="Spells cast this turn: ${storm}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg><em>Storm</em><b>${storm}</b></span>`);
 if(G)for(const[pid,cls,who]of[[ME,'me','You'],[OP,'op',P.o1?.name||'Opponent']]){const pl=G.players.find(x=>x.id===pid)||G.players[pid];if(!pl)continue;
  if(pl.poison_counters>0){chips.push(`<span class="pc ${cls}${pl.poison_counters>=7?' hot':''}" title="${esc(who)}: ${pl.poison_counters} poison · 10 is lethal"><i class="ms ms-p" aria-hidden="true"></i><b>${pl.poison_counters}</b></span>`);side[cls].push(`<span class="xc ${cls} psn" title="${esc(who)}: ${pl.poison_counters} poison · 10 is lethal"><i class="ms ms-p" aria-hidden="true"></i><b>${pl.poison_counters}</b></span>`)}
  if(pl.energy>0){chips.push(`<span class="pc ${cls}" title="${esc(who)}: ${pl.energy} energy"><i class="ms ms-e" aria-hidden="true"></i><b>${pl.energy}</b></span>`);side[cls].push(`<span class="xc ${cls} nrg" title="${esc(who)}: ${pl.energy} energy"><i class="ms ms-e" aria-hidden="true"></i><b>${pl.energy}</b></span>`)}}
 plateLook();
 const key=[act,view,S.phase,S.turn,st.join(),skip,HOLD?.ph,chips.join(''),ph,storm].join('|');if(el.dataset.k===key)return;el.dataset.k=key;
 const pps=PHS.map((p,i)=>`<button type="button" data-ph="${i}" class="pp${live&&i===S.phase?' on':''}${live&&i<S.phase?' past':''}${st.includes(i)?' stp':''}${live&&skip>=0&&i>S.phase&&i<=Math.min(skip,6)?' skp':''}"><span class="l">${p}</span><span class="s">${PHX[i]}</span></button>`),who=`<b>${view==='me'?'Your turn':"Opponent's turn"}</b>`,sub=live?'Round '+S.turn:'editing stops';
 if(ph)el.innerHTML=`<button type="button" class="pw" data-who title="Switch between your turn's stops and the opponent's">${who}<small>${sub}</small></button><div class="ptk">`+pps.join('')+
  `</div>${chips.length?`<div class="pcs">${chips.join('')}</div>`:''}<button type="button" class="pe" data-end>${act==='me'?'End turn':'Skip turn'}</button>`;
 else el.innerHTML=`<div class="phs l"><div class="ptk">${pps.slice(0,4).join('')}</div><div class="phz"></div><div class="phb"><div class="xcs">${side.op.join('')}</div><button type="button" class="pw" data-who title="Switch between your turn's stops and the opponent's">${who}</button></div></div><div class="phg" id="phg"></div>`+
  `<div class="phs r"><div class="ptk">${pps.slice(4).join('')}<span class="pp stm${storm>0?'':' z'}" title="Spells cast this turn: ${storm}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg><span class="l">Storm</span><b>${storm}</b></span></div><div class="phz"></div><div class="phb"><span class="rnd">${sub}</span>${act==='me'?'':'<button type="button" class="pe" data-end>Skip turn</button>'}<div class="xcs">${side.me.join('')}</div></div></div>`;
 el.classList.toggle('sp2',!ph);el.classList.toggle('opp',view!=='me');el.classList.toggle('edit',!live);midFit()}
function oldMid(){const c=document.documentElement.classList;return c.contains('ph')||!c.contains('nt')}
function midFit(){const mid=document.querySelector('.mid'),root=document.documentElement;if(!mid)return;if(oldMid()||!$('phg')){for(const k of['mll','mlr']){const e=$(k);if(e)e.remove()}return}
 for(const k of['l','r'])if(!$('ml'+k)){const m=document.createElement('div');m.className='ml '+k;m.id='ml'+k;m.innerHTML='<i></i>';mid.append(m)}
 const fit=()=>{const g=$('phg');if(!g)return;const md=mid.getBoundingClientRect(),R=Math.max(15,Math.min(48,md.height*.45));root.style.setProperty('--mo',R+'px');root.style.setProperty('--vy',Math.round(md.top+md.height/2)+'px');
  const gr=g.getBoundingClientRect(),cx=gr.left+gr.width/2,a=$('oPlate').getBoundingClientRect(),b=$('mMed').getBoundingClientRect(),k=mid.offsetWidth/Math.max(1,md.width),x0=a.right+8,x1=cx-R-7,x2=cx+R+7,x3=b.left-8,l=$('mll'),r=$('mlr');if(!l||!r)return;
  l.style.left=(x0-md.left)*k+'px';l.style.width=Math.max(0,x1-x0)*k+'px';r.style.left=(x2-md.left)*k+'px';r.style.width=Math.max(0,x3-x2)*k+'px';if(window.skyFit)skyFit()};
 fit();requestAnimationFrame(fit)}
addEventListener('resize',()=>{clearTimeout(midFit.t);midFit.t=setTimeout(()=>{const e=$('phases');if(e)e.dataset.k='';if(typeof G!=='undefined'&&G)phaseBar();else midFit()},180)});
function phasePop(btnEl,ph){let m=$('phpop');if(!m){m=document.createElement('div');m.id='phpop';document.body.append(m)}
 const act=S.active==='me'?'me':'op',view=BARV||act,live=view===act,has=STOPS[view].includes(ph),who=view==='me'?'your':"the opponent's";m.innerHTML='';
 const add=(label,sub,fn,cls)=>{const b=document.createElement('button');b.type='button';if(cls)b.className=cls;b.innerHTML=`<b>${label}</b><small>${sub}</small>`;b.onclick=()=>{m.classList.remove('show');fn()};m.append(b)};
 if(live&&ph>S.phase)add(ph===6?'Skip to the end step':'Skip to '+PHS[ph],'Pass everything until then, this turn only',()=>skipTo(ph),'go');
 if(live&&ph===S.phase&&act==='me')add('End turn','Pass everything for the rest of this turn',()=>endTurn(),'go');
 add(has?'Remove this stop':'Always stop here',has?`Stop pausing at ${who} ${PHS[ph]}`:`Pause at ${who} ${PHS[ph]} every turn`,()=>{const i=STOPS[view].indexOf(ph);i>=0?STOPS[view].splice(i,1):STOPS[view].push(ph);save();$('phases').dataset.k='';phaseBar();if(G)refresh()});
 m.classList.add('show');const r=btnEl.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';m.style.top=(r.top-h-10>8?r.top-h-10:r.bottom+10)+'px'}
function skipTo(ph){if(!G)return;PASS={mode:'soft',turn:G.turn_number,until:ph};HOLD={turn:G.turn_number,ph};flash('Skipping to '+PHS[ph]+' · stops if the opponent does something you can answer');$('phases').dataset.k='';refresh()}
function plateLook(){try{const u=window.TTAccount&&TTAccount.user&&TTAccount.user();if(u)P.me.av=u.avatar||u.picture||''}catch{}
 for(const[id,k]of[['mMed','me'],['oPlate','o1']]){const pl=$(id);if(!pl)continue;let a=pl.querySelector('.pav');if(!a){a=document.createElement('span');a.className='pav';pl.prepend(a)}
  const av=P[k]?.av||'',nm=k==='me'?(P.me.av?'':'You'):(P[k]?.name||'Opponent'),sig=av+'|'+nm;if(a.dataset.s!==sig){a.dataset.s=sig;a.style.backgroundImage=av?`url("${av.replace(/"/g,'%22')}")`:'';a.textContent=av?'':String(nm).trim().slice(0,2).toUpperCase();a.title=k==='me'?'You':nm}
  const r=pl.querySelector('.ring'),life=P[k]?.life??40;if(r){r.classList.toggle('low',life<=10&&life>5);r.classList.toggle('crit',life<=5)}}}
function ohand(){let box=$('ohand');if(!box){box=document.createElement('div');box.id='ohand';document.body.append(box);box.addEventListener('click',e=>{const x=e.target.closest('[data-name]');if(x)inspectX(x)})}
 const who=S.spot&&S.spot!=='me'?S.spot:'o1',cs=S.cards.filter(c=>c.zone==='hand'&&c.owner===who).map(c=>c.name||!KHAND[c.oid]?c:{...c,name:KHAND[c.oid]}),n=cs.length,key=who+'|'+cs.map(c=>c.name||'?').join('|');for(const id in KHAND)if(objZone(+id)!=='Hand')delete KHAND[id];if(box.dataset.k===key)return;box.dataset.k=key;
 const wide=!oldMid(),sp=wide?Math.min(.72,5.04/Math.max(n,1)):Math.min(.44,7/Math.max(n,1));box.style.setProperty('--sp',sp);
 box.innerHTML=cs.map((c,i)=>`<div class="oh${c.name?' rev':''}" style="--i:${(i-(n-1)/2).toFixed(2)}"${c.name?` data-name="${esc(c.name)}" data-tip="Revealed · in ${esc(P[who]?.name||'the opponent')}'s hand"`:''}>${c.name?faceHTML(c.name):backHTML}</div>`).join('')}

let BARX=0;
function barFit(){const bar=document.querySelector('.bar');if(!bar)return;requestAnimationFrame(()=>{const r=bar.getBoundingClientRect();document.documentElement.style.setProperty('--barh',Math.round(r.height+30)+'px');if(G&&!oldMid()&&Math.abs(r.left-BARX)>6){BARX=r.left;try{render()}catch(e){}}})}
function placePB(){const pb=$('pb');if(!pb)return;if(!pb._home)pb._home={p:pb.parentElement,n:pb.nextSibling};
 const sk=$('stk'),has=!!(S&&S.stack&&S.stack.length)&&!STKAWAY,r=sk.getBoundingClientRect(),ph=document.documentElement.classList.contains('ph'),on=pb.children.length>0&&has&&oldMid();
 pb.classList.toggle('col',[...pb.children].some(b=>b.classList.contains('btn')&&(b.textContent||'').trim().length>24));barFit();
 if(!on){pb.classList.remove('flt');pb.style.right='';pb.style.top='';pb.style.maxHeight='';if(pb.parentElement!==pb._home.p)pb._home.p.insertBefore(pb,pb._home.n&&pb._home.n.parentElement===pb._home.p?pb._home.n:null);return}
 if(pb.parentElement!==document.body)document.body.append(pb);pb.classList.add('flt');
 if(has&&ph){pb.style.right=Math.round(innerWidth-r.left+10)+'px';pb.style.top=Math.round(r.top)+'px'}
 else if(has){pb.style.right=Math.max(10,Math.round(innerWidth-r.right))+'px';pb.style.top=Math.round(r.bottom+38)+'px'}
 else{pb.style.right='14px';pb.style.top=Math.round(r.top)+'px'}
 const lim=innerHeight-pb.getBoundingClientRect().top-px('--hw')*.55-70;pb.style.maxHeight=Math.max(90,lim)+'px'}
if($('pb')){new MutationObserver(()=>placePB()).observe($('pb'),{childList:true});addEventListener('resize',()=>placePB())}
if(window.ResizeObserver&&document.querySelector('.bar'))new ResizeObserver(()=>barFit()).observe(document.querySelector('.bar'));
