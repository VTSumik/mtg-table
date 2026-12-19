let RV=null,RVW=null,RVT=0,RVL=null,RVE=null;
const RVTYPES=/^(ChooseFromZoneChoice|SeparatePilesPartition|SeparatePilesChoice)$/;
function rvEl(){let e=$('rvp');if(!e){e=document.createElement('div');e.id='rvp';e.innerHTML='<div class="rvb"><div class="rvh"><div class="rvs"></div><div class="rvt"><b></b><i></i></div><button type="button" class="rvx" aria-label="Show the table">–</button></div><p class="rvr"></p><div class="rvc"></div><div class="rvf"><span class="rvw"></span><div class="rva"></div></div></div>';document.body.append(e);
 e.querySelector('.rvx').onclick=()=>e.classList.toggle('min');
 e.addEventListener('pointerover',ev=>{const c=ev.target.closest('[data-rn]');if(c&&ev.pointerType==='mouse')peekShow(c.dataset.rn)});
 e.addEventListener('pointerout',ev=>{if(ev.pointerType==='mouse'&&ev.target.closest('[data-rn]'))$('peek').classList.remove('show')})}return e}
function rvClose(){RV=null;const e=$('rvp');if(e)e.classList.remove('show','min','res');clearTimeout(RVT)}
function rvName(id){const o=obj(+id);return o&&o.name&&o.name!=='Hidden Card'?o.name:null}
function rvSrc(d){const o=d&&d.source_id!=null?obj(+d.source_id):null;return o&&!hiddenO(o)?o.name:(typeof ctxName==='function'?ctxName():'')}
function rvZone(z){z=String(z||'').toLowerCase();return/hand/.test(z)?'hand':/grave/.test(z)?'gy':/exile/.test(z)?'ex':/battle/.test(z)?'bf':/bottom|library/.test(z)?'lib':''}
const RVZN={hand:'Hand',gy:'Graveyard',ex:'Exile',bf:'Battlefield',lib:'Library'};
function rvDest(name,piles){const x=String(INFO[name]?.x||'').replace(/\n/g,' ');const W='(hand|graveyard|exile|battlefield|bottom|library)';
 if(piles){const m=x.match(new RegExp('put one pile (?:into|onto|on) [^.]*?'+W+'[^.]*?the other[^.]*?'+W,'i'));return m?{yes:rvZone(m[1]),no:rvZone(m[2])}:null}
 const a=x.match(new RegExp('put (?:that card|those cards|the chosen cards?|the chosen card|it|them|that one) (?:into|onto|on) [^.]*?'+W,'i')),b=x.match(new RegExp('(?:the rest|the other(?: cards?| ones?)?|all other cards) (?:into|onto|on) [^.]*?'+W,'i'));
 return a||b?{yes:a?rvZone(a[1]):'',no:b?rvZone(b[1]):''}:null}
function rvTag(z,owner){if(!z)return'';const who=z==='bf'||z==='ex'?'':owner===ME?'Your ':'Their ';return`<span class="rvg ${z}">${who}${RVZN[z].toLowerCase().replace(/^./,c=>who?c:c.toUpperCase())}</span>`}
function rvCard(id,name,cls='',extra=''){const nm=name||rvName(id);return`<div class="rvk${cls?' '+cls:''}" data-id="${id}"${nm?` data-rn="${esc(nm)}"`:''}><div class="rvm">${nm?faceHTML(nm):backHTML}</div>${extra}</div>`}
function rvShow(o){const e=rvEl();e.classList.remove('res');e.classList.toggle('pass',!!o.pass);const s=o.src||'';
 e.querySelector('.rvs').innerHTML=s?`<div class="rvm">${faceHTML(s)}</div>`:'';e.querySelector('.rvs').dataset.rn=s;
 e.querySelector('.rvt b').textContent=o.title;e.querySelector('.rvt i').textContent=o.sub||'';e.querySelector('.rvr').innerHTML=o.rule||'';e.querySelector('.rvc').innerHTML=o.body;e.querySelector('.rvw').innerHTML=o.wait||'';
 const A=e.querySelector('.rva');A.innerHTML='';(o.btns||[]).forEach(b=>A.append(b));e.classList.add('show');return e}
function rvWho(seat){return seat==null?'Your opponent':+seat===ME?'You':esc(plName(seat))}
function rvPick(type,cands,doConf,min,max){const wd=G.waiting_for.data||{},src=rvSrc(wd),cast=obj(+wd.source_id),caster=cast?.controller;
 const items=cands.map(c=>({c,id:+objRef(c)?.reference,name:refName(c)})).filter(x=>x.id);if(items.length!==cands.length||!items.length)return false;
 const owner=obj(items[0].id)?.owner;RV={type,doConf,min,max,items};
 if(type==='ChooseFromZoneChoice'){const dst=rvDest(src),theirs=caster!=null&&caster!==ME;
  const rule=(theirs?`${rvWho(caster)} cast ${esc(src||'this')}. `:'')+`Choose <em>${min===max?min:min+'–'+max}</em> card${max===1?'':'s'}.`+(dst&&dst.yes?` ${max===1?'It goes':'They go'} to ${dst.yes==='bf'||dst.yes==='ex'?'':owner===ME?'your ':'their '}<em>${RVZN[dst.yes].toLowerCase()}</em>`+(dst.no?`; the rest go to ${dst.no==='bf'||dst.no==='ex'?'':owner===ME?'your ':'their '}<em>${RVZN[dst.no].toLowerCase()}</em>.`:'.'):'');
  const draw=()=>{const n=picked.length,ok=n>=min&&n<=max;
   const body=`<div class="rvrow">${items.map(x=>{const on=picked.includes(x.c.id),z=dst?(on?dst.yes:n>=max?dst.no:''):'';return rvCard(x.id,x.name,on?'sel':'',z?rvTag(z,owner):`<span class="rvg">${on?'Chosen':'Choose'}</span>`)}).join('')}</div>`;
   const conf=btn(ok?'Confirm':`Confirm (${n}/${max})`,()=>{if(picked.length>=min&&picked.length<=max){rvClose();doConf()}},'go');conf.disabled=!ok;
   rvShow({src,title:src?(theirs?`${plName(caster)}'s ${src}`:src):'Choose',sub:theirs?'Their spell · you choose':'You choose',rule,body,wait:ok?'Ready':`Pick ${max-n} more`,btns:[conf]})};
  RV.draw=draw;draw();return true}
 if(type==='SeparatePilesPartition'){const dst=rvDest(src,true),ch=wd.chooser;
  const draw=()=>{const A=items.filter(x=>picked.includes(x.c.id)),B=items.filter(x=>!picked.includes(x.c.id));
   const pile=(L,k)=>`<div class="rvpile" data-k="${k}"><h4>Pile ${k} · ${L.length} card${L.length===1?'':'s'}</h4><div class="rvrow sm">${L.map(x=>rvCard(x.id,x.name)).join('')||'<span class="rve">Empty · click cards to move them here</span>'}</div></div>`;
   const who=rvWho(ch),fate=dst&&dst.yes?` for ${+ch===ME?'your':owner===+ch?'their':'the'} ${RVZN[dst.yes].toLowerCase()}`:'';
   rvShow({src,title:src||'Separate into piles',sub:'You split the piles',rule:`Click a card to move it to the other pile. Then <em>${who}</em> ${+ch===ME?'choose':'chooses'} one pile${fate}`+(dst&&dst.no?`; the other goes to ${RVZN[dst.no].toLowerCase()}.`:'.'),body:`<div class="rvpiles">${pile(A,1)}${pile(B,2)}</div>`,wait:`${who} ${+ch===ME?'choose':'will choose'} Pile 1 (${A.length}) or Pile 2 (${B.length})`,btns:[btn('Confirm piles',()=>{rvClose();doConf()},'go')]})};
  RV.draw=draw;draw();return true}
 return false}
function rvPileChoice(cs){const wd=G.waiting_for.data||{},cur=wd.current||{},src=rvSrc(wd),dst=rvDest(src,true);
 const ca=cs.find(c=>surf(c,'value').some(v=>v.role==='pile'&&v.value==='a')),cb=cs.find(c=>surf(c,'value').some(v=>v.role==='pile'&&v.value==='b'));if(!ca||!cb)return false;
 const L={a:(cur.pile_a||[]).map(Number),b:(cur.pile_b||[]).map(Number)},owner=obj((L.a[0]??L.b[0]))?.owner??ME;let pick=null;
 const draw=()=>{const tag=k=>pick?(dst?rvTag(pick===k?dst.yes:dst.no,owner):`<span class="rvg">${pick===k?'Chosen':'Not chosen'}</span>`):'';
  const pile=(k,n)=>`<div class="rvpile pick${pick===k?' sel':''}" data-p="${k}"><h4>Pile ${n} · ${L[k].length} card${L[k].length===1?'':'s'} ${tag(k)}</h4><div class="rvrow sm">${L[k].map(id=>rvCard(id)).join('')||'<span class="rve">Empty</span>'}</div></div>`;
  const nm=pick?L[pick].map(id=>rvName(id)||'a hidden card').join(', '):'';
  const go=btn(pick?`Take Pile ${pick==='a'?1:2} (${L[pick].length})`:'Choose a pile',()=>{if(pick){rvClose();choose(pick==='a'?ca:cb)}},'go');go.disabled=!pick;
  const e=rvShow({src,title:src||'Choose a pile',sub:'You choose a pile',rule:`Click the pile you want`+(dst?`: it goes to ${owner===ME?'your':'their'} <em>${RVZN[dst.yes].toLowerCase()}</em>, the other to ${dst.no==='ex'?'':owner===ME?'your ':'their '}<em>${RVZN[dst.no].toLowerCase()}</em>.`:'.'),body:`<div class="rvpiles">${pile('a',1)}${pile('b',2)}</div>`,wait:pick?(dst?`${esc(nm)} › ${RVZN[dst.yes].toLowerCase()}`:esc(nm)):'Click a pile',btns:[go]});
  e.querySelectorAll('.rvpile.pick').forEach(p=>p.onclick=()=>{pick=p.dataset.p;draw()})};
 RV={type:'SeparatePilesChoice',draw};$('b1').style.display='none';draw();return true}
function rvPassive(){const w=G.waiting_for,d=w.data||{},src=rvSrc(d),who=rvWho(d.player);let ids=[],piles=null;
 if(w.type==='ChooseFromZoneChoice')ids=(d.cards||[]).map(Number);else if(w.type==='SeparatePilesPartition')ids=(d.eligible||[]).map(Number);else{piles=[(d.current?.pile_a||[]).map(Number),(d.current?.pile_b||[]).map(Number)];ids=[...piles[0],...piles[1]]}
 let names=ids.map(id=>rvName(id));if(!piles&&RVL&&performance.now()-RVL.t<20000&&(names.every(n=>!n)||ids.every(i=>!i))&&RVL.names.length>=ids.length){const k=RVL.names.length-ids.length;ids=RVL.ids.slice(k);names=RVL.names.slice(k)}
 const key=w.type+':'+ids.join(',');if(RVW&&RVW.key===key)return;
 RVW={key,ids,names,src,type:w.type,t0:performance.now(),who,piles,owner:obj(ids[0])?.owner??(d.player!=null?(+d.player===ME?OP:ME):ME)};
 const act=w.type==='ChooseFromZoneChoice'?'is choosing':w.type==='SeparatePilesPartition'?'is splitting these into piles':'is choosing a pile';
 const body=piles?`<div class="rvpiles">${piles.map((L,i)=>`<div class="rvpile"><h4>Pile ${i+1} · ${L.length}</h4><div class="rvrow sm">${L.map(id=>rvCard(id)).join('')}</div></div>`).join('')}</div>`:`<div class="rvrow">${ids.map((id,i)=>rvCard(id,RVW.names[i],'',`<span class="rvg">Revealed</span>`)).join('')}</div>`;
 RV={type:'pass'};rvShow({pass:1,src,title:src||'Revealed',sub:`${who} ${act}`,rule:'',body,wait:`<span class="rvdot"></span>${who} ${act}…`,btns:[]})}
function rvResult(){const W=RVW;RVW=null;if(!W)return;const used=new Set(),all=Object.values(G.objects||{});const zs=W.ids.map((id,i)=>{const nm=W.names[i];if(!nm)return'';const o=all.find(o=>o.name===nm&&o.owner===W.owner&&!used.has(o.id)&&!W.ids.includes(o.id)&&o.zone!=='Stack')||all.find(o=>o.name===nm&&o.owner===W.owner&&!used.has(o.id)&&o.zone!=='Stack');if(!o)return W.owner!==ME?'hand':'';used.add(o.id);return rvZone(o.zone)});if(!zs.some(Boolean)){rvClose();return}
 const owner=W.owner;const body=`<div class="rvrow">${W.ids.map((id,i)=>rvCard(id,W.names[i],zs[i]==='hand'?'sel':'dimk',zs[i]?rvTag(zs[i],owner):'')).join('')}</div>`;
 const hand=W.ids.map((id,i)=>zs[i]==='hand'?W.names[i]:null).filter(Boolean);
 const e=rvShow({src:W.src,title:W.src||'Result',sub:`${W.who} chose`,rule:'',body,wait:hand.length?`${esc(hand.join(', '))} › ${owner===ME?'your':'their'} hand`:'',btns:[btn('OK',rvClose,'go')]});e.classList.add('res');RV={type:'res'};clearTimeout(RVT);RVT=setTimeout(()=>{if(RV&&RV.type==='res')rvClose()},4500)}
function rvTick(){if(!G)return;if(typeof lastEv!=='undefined'&&lastEv&&lastEv!==RVE){RVE=lastEv;for(const e of lastEv)if(e&&e.type==='CardsRevealed'){const d=e.data||{},n=(d.card_names||[]);if(n.length&&n.every(Boolean))RVL={ids:(d.card_ids||[]).map(Number),names:n.slice(),t:performance.now()}}}const w=G.waiting_for,t=w?.type,d=w?.data||{};
 if(t&&RVTYPES.test(t)&&d.player!=null&&+d.player!==ME){rvPassive();return}
 if(RVW){if(performance.now()-RVW.t0<700){const k=RVW;clearTimeout(RVT);RVT=setTimeout(()=>{if(RVW===k)rvResult()},700-(performance.now()-k.t0));return}rvResult();return}
 if(RV&&RV.type!=='res'&&!(t&&RVTYPES.test(t)&&isMine()))rvClose()}
document.addEventListener('click',e=>{const k=e.target.closest('#rvp .rvk');if(!k||!RV||!RV.items)return;const x=RV.items.find(x=>String(x.id)===k.dataset.id);if(!x)return;togglePick(x.c.id);RV.draw&&RV.draw()});
document.addEventListener('keydown',e=>{if(!RV||!$('rvp')?.classList.contains('show'))return;if(e.key==='Enter'){const b=$('rvp').querySelector('.rva .btn.go');if(b&&!b.disabled){e.preventDefault();b.click()}}});
