'use strict';
const SRC='<span class="srcb" aria-label="TCGplayer">TCG</span>';
const FOILIC='<svg class="foilic" viewBox="0 0 24 24" aria-label="Foil" role="img"><path d="M12 2C12.9 8 16 11.1 22 12 16 12.9 12.9 16 12 22 11.1 16 8 12.9 2 12 8 11.1 11.1 8 12 2Z" fill="url(#foilg)"/></svg>';
const FLIPSVG='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4"/></svg>';
let CTX=null;
function ctxShow(x,y,model){CTX=model;let M=$('ctx');if(!M){M=document.createElement('div');M.id='ctx';M.className='ctx';M.setAttribute('role','menu');document.body.appendChild(M)}
 const it=(k,l,extra='')=>`<button role="menuitem" data-cx="${k}"${extra}>${l}</button>`,link=(u,l)=>`<a role="menuitem" href="${u}" target="_blank" rel="noopener">${l} ↗</a>`;let h='';
 if(model.kind==='s'||model.kind==='n'){const c=model.card,n=dedupe(c.name),lead=canLead({type:c.type_line||c.type||'',oracle:c.oracle_text||c.oracle||''});
  const where=deck.cards.map((e,k)=>({e,k})).filter(x=>x.e.card&&dedupe(x.e.card.name)===n),bn={main:'main deck',cmdr:'command zone',side:'sideboard',maybe:'Considering'};
  h=`<div class="cxh"><b>${esc(n)}</b><small>${esc(c.type_line||c.type||'')}${c.prices?.usd?' · $'+(+c.prices.usd).toFixed(2):''}${where.length?' · in '+where.map(x=>bn[x.e.section]).join(', '):''}</small></div>${where.length?where.map(x=>it('rm:'+x.k,'Remove from '+bn[x.e.section],'class="red"')).join('')+'<hr>':''}${model.kind==='s'?it('pr','Choose printing')+'<hr>':''}${it('to:main','Add to main deck')}${it('to:side','Add to sideboard')}${it('to:maybe','Add to Considering')}${lead?'<hr>'+it('to:cmdr','Set as commander'):''}<hr>${it('copy','Copy name')}${link(c.scryfall_uri||`https://scryfall.com/search?q=!%22${enc(n)}%22`,'View on Scryfall')}<hr>${buyLinks(n).map(([a,u])=>link(u,'Buy on '+a)).join('')}`}
 else if(model.kind==='d'){const e=deck.cards[model.i],c=e.card,n=cardName(e);
  const K=k=>`<span class="keys">${kcaps(k)}</span>`;
  h=`<div class="cxh"><b>${esc(n)}</b><small>${esc(c?.set_name||c?.type||'')}${e.foil?' · Foil':''}${c?.usd?' · '+money(c.usd):''}</small></div><div class="cxg"><div>${it('plus','Add one'+K('Alt+1'))}${e.qty>1?it('minus','Remove one'+K('Alt+2')):''}${it('qty','Set quantity…')}${it('del','Remove'+(e.qty>1?' all':'')+K('Del'),'class="red"')}<hr>
   ${e.section!=='main'&&e.section!=='cmdr'?it('mv:main','Move to main deck'+K('Alt+5')):''}${e.section!=='side'?it('mv:side','Move to sideboard'+K('Alt+3')):''}${e.section!=='maybe'?it('mv:maybe','Move to Considering'+K('Alt+4')):''}</div>
   <div>${c?it('details','Card details & rulings'+K('D')):''}${c?it('art','Switch printing'+K('P')):''}${c&&window.TTPrints?it('defp',TTPrints.isDefault(c)&&!!TTPrints.get(c.name).foil===!!e.foil?'Clear default printing':'Set as default printing'):''}${c&&c.fin?.some(f=>f!=='nonfoil')&&c.fin.includes('nonfoil')?it('foil',e.foil?'Make non-foil':'Make foil'):''}${c?it('cheap','Use cheapest printing'):''}${c?.back?it('flip','Flip card'):''}${c&&(canLead(c)||e.section==='cmdr')?it('cmdr',e.section==='cmdr'?'Move to the 99':'Set as commander'):''}${c?it('img','Set as deck cover'):''}<hr>${it('copy','Copy name')}${c?link(`https://scryfall.com/card/${c.set}/${enc(c.num)}`,'View on Scryfall'):''}${c?link(buyLinks(n)[0][1],'Buy on TCGplayer'):''}</div></div>`}
 else if(model.kind==='q'){const e=deck.cards[model.i];h=`<div class="cxh"><b>${esc(cardName(e))}</b><small>How many copies</small></div><div class="qstep"><button data-cx="minus" aria-label="One fewer">−</button><output>${e.qty}</output><button data-cx="plus" aria-label="One more">+</button></div>${it('del','Remove from deck','class="red"')}`}
 else if(model.kind==='g'){const es=model.items.map(x=>x.e),tot=es.reduce((a,e)=>a+(e.card?.usd||0)*e.qty,0);
  h=`<div class="cxh"><b>${esc(model.k)}</b><small>${es.reduce((a,e)=>a+e.qty,0)} cards · ${money(tot)}</small></div>${it('gcopy','Copy section to clipboard')}<a role="menuitem" href="${tcgMass(es)}" target="_blank" rel="noopener">Buy all on TCGplayer ↗</a>${it('gck','Buy all on Card Kingdom')}`}
 if(UI.pub){h=h.replace(/<button role="menuitem" data-cx="([^"]+)"[^>]*>[\s\S]*?<\/button>/g,(m,k)=>['copy','gcopy','gck','details','flip'].includes(k)||/^ck/.test(k)?m:'').replace(/<div class="cxg"><div><\/div><\/div>/g,'').replace(/(<hr>\s*)+/g,'<hr>').replace(/^(<div class="cxh">[\s\S]*?<\/div>)<hr>/,'$1').replace(/<hr>$/,'')}
 M.innerHTML=h;M.querySelectorAll('.cxg>div').forEach(d=>{if(!d.querySelector('[role=menuitem]'))d.remove()});M.querySelectorAll('.cxg').forEach(g=>{g.classList.toggle('one',g.children.length<2);const f=g.firstElementChild;if(f&&f.firstElementChild?.tagName==='HR')f.firstElementChild.remove()});M.classList.add('show');const r=M.getBoundingClientRect();M.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';M.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px';M.querySelector('[role=menuitem]')?.focus()}
const ctxHide=()=>{const was=CTX;$('ctx')?.classList.remove('show');CTX=null;if(was?.kind==='q'&&deck){const y=scrollY;render();scrollTo(0,y)}};
document.addEventListener('contextmenu',e=>{if(!deck)return;const sc=e.target.closest('.sc'),d=e.target.closest('#list [data-i]'),rc=e.target.closest('[data-addrec]')?.closest('.rcard,.rrow');
 if(sc&&UI.sres?.cards){e.preventDefault();const i=+sc.querySelector('[data-sadd]').dataset.sadd;ctxShow(e.clientX,e.clientY,{kind:'s',card:UI.sres.cards[i]})}
 else if(d){e.preventDefault();ctxShow(e.clientX,e.clientY,{kind:'d',i:+d.dataset.i})}
 else if(rc){e.preventDefault();const n=rc.querySelector('[data-addrec]').dataset.addrec;ctxShow(e.clientX,e.clientY,{kind:'n',card:{name:n}})}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')ctxHide()});
document.addEventListener('click',e=>{document.querySelectorAll('details.more[open]').forEach(d=>{if(!d.contains(e.target))d.removeAttribute('open')})});
addEventListener('scroll',e=>{if(!(e.target.closest&&e.target.closest('#ctx')))ctxHide()},{passive:true,capture:true});
async function ctxAct(k){const m=CTX;if(UI.pub&&!['copy','gcopy','gck','details','art','flip','qty'].includes(k)&&!/^ck/.test(k)){ctxHide();pubRevert();return}if(!(m?.kind==='q'&&(k==='plus'||k==='minus')))ctxHide();if(!m)return;
 if(m.kind==='s'||m.kind==='n'){let c=m.card;const n=dedupe(c.name);
  if(k==='copy'){navigator.clipboard.writeText(n).then(()=>toast('Copied '+n));return}
  if(k==='pr'&&m.kind==='s'&&UI.sres?.cards){const i=UI.sres.cards.indexOf(c);if(i<0)return;openPrints({card:c,foil:!!c._foil},(nc,foil)=>{if(UI.sres?.cards?.[i]&&dedupe(UI.sres.cards[i].name)===n){UI.sres.cards[i]={...nc,_foil:!!foil};paintSearch()}});return}
  if(k.startsWith('rm:')){const i=+k.slice(3);if(deck.cards[i]){deck.cards.splice(i,1);UI.sel=-1;UI.flip=new Set();toast('Removed '+n);change()}return}
  if(k.startsWith('to:')){const to=k.slice(3);if(m.kind==='n'){await addCard(n,to==='cmdr'?'main':to);if(to==='cmdr'){const e=deck.cards.find(x=>x.card?.name===n&&x.section!=='cmdr');if(e){toast(setCommander(deck.cards,e).text);change()}}return}
   if(to==='cmdr'){if(deck.cards.some(x=>x.section==='cmdr'&&x.card?.name===n)){toast(n.split(' // ')[0]+' is already your commander');return}addEntry(c,n,'main',1);const e=deck.cards.find(x=>x.card?.name===n&&x.section==='main');if(e){if(e.qty>1){e.qty--;const ne={...e,qty:1};deck.cards.push(ne);toast(setCommander(deck.cards,ne).text)}else toast(setCommander(deck.cards,e).text);change()}return}
   addEntry(c,n,to,UI.sres?.qty||1)}return}
 if(m.kind==='g'){const es=m.items.map(x=>x.e);if(k==='gcopy')navigator.clipboard.writeText(es.map(e=>`${e.qty} ${cardName(e)}`).join('\n')).then(()=>toast(`Copied ${m.k}`));if(k==='gck')ckBuy(es);return}
 const e=deck.cards[m.i];if(!e)return;
 if(m.kind==='q'&&(k==='plus'||k==='minus')){if(k==='plus')e.qty++;else e.qty--;if(e.qty<=0){deck.cards.splice(m.i,1);UI.sel=-1;change();return}CTX=m;$('ctx').classList.add('show');$('ctx').querySelector('output').textContent=e.qty;saveSoon();document.querySelectorAll(`#list [data-i="${m.i}"] .qb`).forEach(b=>b.textContent='x'+e.qty);document.querySelectorAll(`#list .rw[data-i="${m.i}"] .q`).forEach(b=>b.textContent=e.qty);return}
 if(k==='plus')e.qty++;else if(k==='minus'){e.qty--;if(e.qty<=0){deck.cards.splice(m.i,1);UI.sel=-1}}else if(k==='del'){deck.cards.splice(m.i,1);UI.sel=-1}
 else if(k.startsWith('mv:'))e.section=k.slice(3);
 else if(k==='cmdr'){if(e.section==='cmdr')e.section='main';else toast(setCommander(deck.cards,e).text)}
 else if(k==='qty'){const r=$('ctx').getBoundingClientRect();setTimeout(()=>ctxShow(r.left,r.top,{kind:'q',i:m.i}),0);return}
 else if(k==='foil'){e.foil=!e.foil;e.card.usd=(e.foil?e.card.usdF:e.card.usdN)||e.card.usd;toast(e.foil?'Foil':'Non-foil')}
 else if(k==='cheap'){useCheapest(e);return}
 else if(k==='defp'&&window.TTPrints&&e.card){const nm=e.card.name.split(' // ')[0];if(TTPrints.isDefault(e.card)&&!!TTPrints.get(e.card.name).foil===!!e.foil){TTPrints.clear(e.card.name);toast('Default printing cleared for '+nm)}else{TTPrints.set(e.card.name,e.card.id,!!e.foil);toast(`${e.card.set_name||'This printing'}${e.foil?' (foil)':''} is now your default for ${nm}`)}return}
 else if(k==='details'){cardDetails(m.i);return}else if(k==='art'){openPrints(e);return}else if(k==='flip'){UI.flip.has(m.i)?UI.flip.delete(m.i):UI.flip.add(m.i);rerenderList();return}
 else if(k==='img'){deck.art=e.card.art;deck.cover=e.card.name;toast('Deck cover set')}else if(k==='copy'){navigator.clipboard.writeText(cardName(e)).then(()=>toast('Copied '+cardName(e)));return}
 change()}
const SHUT=new Set((()=>{try{return JSON.parse(localStorage.getItem('tt.shut')||'[]')}catch{return[]}})());
function applyShut(){document.querySelectorAll('#ana > .sec').forEach(sec=>{const h=sec.querySelector('h2');if(!h)return;const k=sec.dataset.sec||h.textContent.trim();sec.dataset.sec=k;sec.classList.toggle('shut',SHUT.has(k));h.setAttribute('role','button');h.setAttribute('tabindex','0');h.setAttribute('aria-expanded',!SHUT.has(k))})}
document.addEventListener('click',e=>{const dl=e.target.closest('[data-shut]');if(dl){const k=dl.dataset.shut;SHUT.has(k)?SHUT.delete(k):SHUT.add(k);try{localStorage.setItem('tt.shut',JSON.stringify([...SHUT]))}catch{}const y=scrollY;render();scrollTo(0,y);return}
 const h=e.target.closest('#ana > .sec > h2');if(!h)return;const sec=h.parentElement,k=sec.dataset.sec;SHUT.has(k)?SHUT.delete(k):SHUT.add(k);try{localStorage.setItem('tt.shut',JSON.stringify([...SHUT]))}catch{}applyShut()});
function scanStart(){const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.capture='environment';inp.onchange=()=>{if(inp.files[0])scanImage(inp.files[0])};inp.click()}
let TESS=null;
function loadTess(){return TESS||(TESS=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=()=>ok(window.Tesseract);s.onerror=()=>{TESS=null;no(new Error('Couldn\'t load the text reader'))};document.head.appendChild(s)}))}
async function scanImage(file){let O=$('scan');if(!O){O=document.createElement('div');O.id='scan';O.className='ovl';document.body.appendChild(O)}
 const url=URL.createObjectURL(file);const set=(msg,body='')=>{O.innerHTML=`<div class="dlg" role="dialog" aria-label="Scan a card"><div class="dh"><b>Scan a card</b><button class="btn sm ghost" data-scx aria-label="Close">✕</button></div><div class="scanb"><img class="shot" alt="Your photo" src="${url}"><div><p class="sub" id="scanMsg">${msg}</p>${body}</div></div><div class="df"><span></span><button class="btn sm" data-rescan>Take another photo</button></div></div>`;O.classList.add('show')};
 O.onclick=e=>{if(e.target===O||e.target.closest('[data-scx]')){O.classList.remove('show');return}if(e.target.closest('[data-rescan]')){O.classList.remove('show');scanStart();return}
  const a=e.target.closest('[data-scadd]');if(a){O.classList.remove('show');addCard(a.dataset.scadd,a.dataset.to)}};
 set('Reading the card name…');
 try{const T=await loadTess();const im=new Image();im.src=url;await im.decode();
  const W=1200,H=Math.round(im.height*W/im.width),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.filter='grayscale(1) contrast(1.4)';g.drawImage(im,0,0,W,H);
  const top=document.createElement('canvas');top.width=W;top.height=Math.round(H*.3);top.getContext('2d').drawImage(cv,0,0);
  const w=await T.createWorker('eng');let lines=[];
  for(const c of[top,cv]){const r=await w.recognize(c);lines.push(...r.data.text.split('\n'));if(lines.filter(l=>/[a-z]{3}/i.test(l)).length>=3)break}
  await w.terminate();
  const cand=[...new Set(lines.map(l=>l.replace(/[^A-Za-z',\- ]+/g,' ').replace(/\s+/g,' ').trim()).filter(l=>l.length>=3&&l.length<=40&&/[a-z]{3}/i.test(l)))].slice(0,8);
  const found=[];for(const l of cand){try{const c=await sf('/cards/named?fuzzy='+enc(l));if(c?.object==='card'&&!found.some(f=>f.name===c.name))found.push(c)}catch(e){}if(found.length>=3)break;await sleep(110)}
  if(!found.length){set('Couldn\'t read a card name. Try again with the card filling the photo, the name in focus and no glare.');return}
  set(found.length===1?'Found this card:':'Which one is it?',`<div class="scanr">${found.map(c=>`<div><img alt="${esc(c.name)}" src="${esc(img(c)||'')}"><b>${esc(dedupe(c.name))}</b><span><button class="btn sm go" data-scadd="${esc(dedupe(c.name))}" data-to="main">Add to deck</button><button class="btn sm" data-scadd="${esc(dedupe(c.name))}" data-to="maybe">Considering</button></span></div>`).join('')}</div>`)}
 catch(e){set(esc(e.message||'Scanning failed')+'. You can still type the name.')}}
const FMTS=[['commander','Commander'],['noctem','Noctem Commander'],['anything','Noctem Anything Goes'],['duel','Duel Commander'],['oathbreaker','Oathbreaker'],['vintage','Vintage'],['legacy','Legacy'],['modern','Modern'],['pioneer','Pioneer'],['standard','Standard'],['pauper','Pauper'],['predh','PreDH'],['paupercommander','Pauper EDH']];
const symText=t=>esc(t||'').replace(/\{([^}]+)\}/g,m=>manaHTML(m)).replace(/\n/g,'</p><p>').replace(/\(([^)]*)\)/g,'<span class="rem">($1)</span>');
let CD={i:-1,face:0,order:[]};
function detailOrder(){return groups().flatMap(g=>g.items.map(x=>x.i)).concat(deck.cards.map((e,i)=>({e,i})).filter(x=>!inPlay(x.e)).map(x=>x.i)).filter((v,k,a)=>a.indexOf(v)===k)}
async function cardDetails(i){const e=deck.cards[i];if(!e?.card)return;CD={i,face:UI.flip.has(i)?1:0,order:detailOrder()};
 let O=$('cdet');if(!O){O=document.createElement('div');O.id='cdet';O.className='ovl cdo';document.body.appendChild(O)}
 O.dataset.ci='';O.innerHTML=`<div class="cdlg" role="dialog" aria-label="Card details"><div class="cdload">Loading ${esc(e.card.name)}…</div></div>`;O.classList.add('show');
 const id=e.card.id,K=CDCACHE[id]||(CDCACHE[id]={c:sf('/cards/'+id),r:sf(`/cards/${id}/rulings`).then(x=>x.data||[]).catch(()=>[]),p:sf('/cards/search?unique=prints&order=released&q='+enc(e.card.oracle_id?'oracleid:'+e.card.oracle_id:'!"'+e.card.name.split(' // ')[0]+'"')).then(x=>(x.data||[]).slice(0,24)).catch(()=>[])});
 let c;try{c=await K.c;if(!c||c.object==='error')throw 0}catch(err){delete CDCACHE[id];if(CD.i===i)O.querySelector('.cdlg').innerHTML=`<div class="cdload">Couldn't load this card from Scryfall. <button class="btn sm" data-cdx>Close</button></div>`;return}
 if(CD.i!==i)return;CD.c=c;CD.rul=null;CD.prints=null;paintDetails();
 K.r.then(r=>{if(CD.i===i&&CD.c){CD.rul=r;paintDetails()}});K.p.then(p=>{if(CD.i===i&&CD.c){CD.prints=p;paintDetails()}})}
const CDCACHE={};
function cdWarm(i){const e=deck.cards[i];if(!e?.card||CDCACHE[e.card.id])return;const id=e.card.id;CDCACHE[id]={c:sf('/cards/'+id),r:sf(`/cards/${id}/rulings`).then(x=>x.data||[]).catch(()=>[]),p:sf('/cards/search?unique=prints&order=released&q='+enc(e.card.oracle_id?'oracleid:'+e.card.oracle_id:'!"'+e.card.name.split(' // ')[0]+'"')).then(x=>(x.data||[]).slice(0,24)).catch(()=>[])};CDCACHE[id].c.catch(()=>delete CDCACHE[id])}
async function downloadCard(c,face){const u=(face?.image_uris||c.image_uris||{}).png||(face?.image_uris||c.image_uris||{}).large,base=(face?.name||c.name).replace(/[^\w\- ,']+/g,'');if(!u)return;let name=base+'.png';
 try{const r=await fetch(u);if(!r.ok)throw 0;const b=await r.blob();name=base+(/webp/.test(b.type)?'.webp':/jpe?g/.test(b.type)?'.jpg':'.png');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Downloaded '+name)}
 catch(e){open(u,'_blank','noopener');toast('Opened the full-size image. Long-press or right-click to save it')}}
const ptColour=cs=>{cs=cs||[];if(cs.length>1)return'#c9a44c';return{W:'#e9e1c4',U:'#3f7fc4',B:'#5b4f5e',R:'#c4473a',G:'#3f8a4c'}[cs[0]]||'#9aa1a8'};
const nxBox=(n,gc)=>{const r=window.NOCTEM&&NOCTEM.notes?NOCTEM.notes(n,gc):null;return r?`<section class="nxnote" aria-label="Noctem Commander notes"><header><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>Noctem Commander<span class="tag">${r.back?'Back from the banlist':'Noctem rule'}</span></header><ul>${r.lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul><a href="/brackets">See why on the Brackets page ›</a></section>`:''};
function paintDetails(){const O=$('cdet'),c=CD.c,e=deck.cards[CD.i];if(!O||!c||!e)return;const faces=c.card_faces&&!c.image_uris?c.card_faces:null,F=faces?faces[CD.face]:c;
 const faceInfo=f=>`<div class="cdface"><div class="cdtitle"><h2>${esc(f.name)}</h2><span class="cdcost">${manaHTML(f.mana_cost||'')}</span></div><div class="cdtype">${esc(f.type_line||'')}</div>
  ${f.oracle_text?`<div class="cdoracle"><p>${symText(f.oracle_text)}</p></div>`:''}
  ${f.power!=null?`<div class="cdpt"><span class="ptbox" style="--ptc:${ptColour(f.colors||c.colors)}" aria-label="Power ${esc(f.power)}, toughness ${esc(f.toughness)}">${esc(f.power)}/${esc(f.toughness)}</span></div>`:f.loyalty!=null?`<div class="cdpt"><span class="ptbox loy" aria-label="Loyalty ${esc(f.loyalty)}">${esc(f.loyalty)}</span></div>`:f.defense!=null?`<div class="cdpt">Defense ${esc(f.defense)}</div>`:''}
  ${f.flavor_text?`<div class="cdflav">${esc(f.flavor_text).replace(/\n/g,'<br>')}</div>`:''}</div>`;
 const imgOf=f=>(f.image_uris||c.image_uris||{}).large||(f.image_uris||c.image_uris||{}).normal||'';
 const pos=CD.order.indexOf(CD.i),prev=CD.order[pos-1],next=CD.order[pos+1],L=Object.assign({},c.legalities||{});if(window.NOCTEM){L.noctem=NOCTEM.legal(c.name,L.commander);if(NOCTEM.agLegal)L.anything=NOCTEM.agLegal(c.name,L.commander)}
 const legal=v=>v==='legal'?'<i class="lg ok" aria-label="Legal">✓</i>':v==='restricted'?'<i class="lg rs" aria-label="Restricted">R</i>':v==='banned'?'<i class="lg bn" aria-label="Banned">✕</i>':'<i class="lg no" aria-label="Not legal">—</i>';
 const usd=c.prices?.usd||c.prices?.usd_foil;
 const keepY=O.querySelector('.cdlg')?.scrollTop||0,keepR=O.querySelector('.cdr')?.scrollTop||0;
 O.innerHTML=`<div class="cdlg" role="dialog" aria-label="Details for ${esc(c.name)}">
 <header class="cdh" style="--art:url('${esc((c.image_uris||faces?.[0]?.image_uris||{}).art_crop||'')}')"><div class="cdnav"><button class="btn sm ghost" data-cdgo="${prev??''}"${prev==null?' disabled':''} aria-label="Previous card"><svg class="arw al" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Prev</button><button class="btn sm ghost" data-cdgo="${next??''}"${next==null?' disabled':''} aria-label="Next card">Next<svg class="arw ar" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><span class="sub" style="margin:0 0 0 6px">${pos+1} of ${CD.order.length}</span></div><button class="btn sm ghost" data-cdx aria-label="Close">✕</button></header>
 <div class="cdbody"><aside class="cdl"><div class="cdimg"><img alt="${esc(F.name)}" src="${esc(imgOf(F))}">${faces?`<button class="flip big" data-cdflip aria-label="Show the other face" title="Show the other face">${FLIPSVG}</button>`:''}</div>
  <div class="setl big">${setIcon(c.set,c.rarity)}<span>${esc(c.set_name)}</span><small>${esc(c.set.toUpperCase())} · ${esc(c.collector_number)} · ${esc(c.rarity)}</small></div>
  ${c.artist?`<button class="cdartist" data-artist="${esc(c.artist)}" title="See every card illustrated by ${esc(c.artist)}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>${esc(c.artist)}</button>`:''}
  <div class="cdprice">${usd?`<b>${money(+usd)}</b><small>TCGplayer market${c.prices?.usd_foil&&c.prices?.usd?` · foil ${money(+c.prices.usd_foil)}`:''}</small>`:'<small>No price on Scryfall</small>'}</div>
  <div class="cdbuy">${buyLinks(c.name).map(([n,u])=>`<a class="btn sm ghost" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div>
  <button class="btn sm ghost cddl" data-dl aria-label="Download this card's image">Download image</button><div class="cdlinks"><a href="${esc(c.scryfall_uri)}" target="_blank" rel="noopener">Scryfall ↗</a><a href="https://edhrec.com/cards/${edhSlug(c.name.split(' // ')[0])}" target="_blank" rel="noopener">EDHREC ↗</a>${c.related_uris?.gatherer?`<a href="${esc(c.related_uris.gatherer)}" target="_blank" rel="noopener">Gatherer ↗</a>`:''}</div></aside>
 <main class="cdr">${faces?`<div class="seg cdtabs">${faces.map((f,k)=>{const nm=f.flavor_name||f.name,dup=faces.filter(g=>(g.flavor_name||g.name)===nm).length>1;return `<button data-cdface="${k}" class="${k===CD.face?'on':''}">${esc(dup?(k?'Back':'Front')+(faces[0].flavor_name?'':' face'):nm)}</button>`}).join('')}</div>`:''}${!faces&&!c.oracle_text&&Array.isArray(c.card_faces)?c.card_faces.map(faceInfo).join(''):faceInfo(F)}
  ${nxBox(c.name,!!c.game_changer)}
  <section class="cds"><h3>In this deck</h3><div class="cdin">${(()=>{const is=cardIssue(e);return`<span class="chip">${e.qty}× in ${({main:'the deck',cmdr:'the command zone',side:'the Sideboard',maybe:'Considering'})[e.section]}</span>${fmtOf(deck)==='noctem'&&window.NOCTEM?(NOCTEM.isEclipse(c,isGC)?`<span class="chip gc">${ECLMARK} Eclipse</span>`:''):c.game_changer?`<span class="chip gc">${GCMARK} Game Changer</span>`:''}${is?`<span class="chip ${is.k}">${esc(is.m)}</span>`:'<span class="chip okc">Legal here</span>'}`})()}</div></section>
  <section class="cds"><h3>Tags</h3>${(()=>{const t=tagsOf(e);return `<div class="cdtags">${t.deck.map(x=>`<button class="tg d" data-cduntag="d:${esc(x)}" title="Remove deck tag">${esc(x)} ×</button>`).join('')}${t.global.map(x=>`<button class="tg g" data-cduntag="g:${esc(x)}" title="Remove global tag (every deck)">${esc(x)} ×</button>`).join('')}${deck.autoTags===false?'':t.auto.map(x=>`<span class="tg a" title="Auto tag from the card's text">${esc(x)}</span>`).join('')}
   <input class="tagin cdtagin" data-cdtag="d" placeholder="+ Deck tag" aria-label="Add a deck tag" enterkeyhint="done"><input class="tagin cdtagin" data-cdtag="g" placeholder="+ Global tag" aria-label="Add a global tag" enterkeyhint="done"></div><p class="sub" style="margin:6px 0 0">Deck tags stay in this deck. Global tags follow the card into every deck.</p>`})()}</section>
  <section class="cds"><h3>Rulings${CD.rul?` <span class="mono">${CD.rul.length}</span>`:''}</h3>${!CD.rul?'<p class="sub cdwait">Loading rulings…</p>':CD.rul.length?`<ol class="rulings">${CD.rul.map(r=>`<li><time>${new Date(r.published_at+'T12:00').toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}</time><p>${symText(r.comment)}</p><small>${r.source==='wotc'?'Wizards of the Coast':'Scryfall'}</small></li>`).join('')}</ol>`:'<p class="sub">No official rulings for this card.</p>'}</section>
  <section class="cds"><h3>Formats</h3><div class="legals">${FMTS.map(([k,n])=>`<span class="${k==='commander'?'main ':''}lg-${L[k]||'not_legal'}">${legal(L[k])}${n}</span>`).join('')}</div></section>
  ${!CD.prints?'<section class="cds"><h3>Printings</h3><p class="sub cdwait">Loading printings…</p></section>':CD.prints.length>1?`<section class="cds"><h3>Printings <span class="mono">${CD.prints.length}${CD.prints.length===24?'+':''}</span></h3><div class="cdprints">${CD.prints.map(p=>`<button class="${p.id===e.card.id?'on':''}" data-cdprint="${esc(p.id)}" title="${esc(p.set_name)} · ${esc(p.collector_number)}${p.prices?.usd?' · $'+p.prices.usd:''}"><img loading="lazy" alt="${esc(p.set_name)}" src="${esc(img(p)||'')}"><small>${esc(p.set.toUpperCase())}${p.prices?.usd?' · $'+(+p.prices.usd).toFixed(2):''}</small></button>`).join('')}</div><p class="sub" style="margin:6px 0 0">Click a printing to use it in this deck.</p></section>`:''}
 </main></div></div>`;
 O.onchange=ev=>{const inp=ev.target.closest('[data-cdtag]');if(inp&&addTag(e,inp.dataset.cdtag,inp.value)){inp.value='';const k=inp.dataset.cdtag;setTimeout(()=>{paintDetails();rerenderList();$('cdet').querySelector(`[data-cdtag="${k}"]`)?.focus()},0)}};
 O.onkeydown=ev=>{const inp=ev.target.closest('[data-cdtag]');if(ev.key==='Enter'&&inp){ev.preventDefault();if(addTag(e,inp.dataset.cdtag,inp.value)){inp.value='';const k=inp.dataset.cdtag;setTimeout(()=>{paintDetails();rerenderList();$('cdet').querySelector(`[data-cdtag="${k}"]`)?.focus()},0)}}};
 O.onclick=ev=>{const t=ev.target;if(t===O||t.closest('[data-cdx]')){O.classList.remove('show');return}
  const ut=t.closest('[data-cduntag]');if(ut){const[k,...r]=ut.dataset.cduntag.split(':');dropTag(e,k,r.join(':'));paintDetails();rerenderList();return}
  const ar=t.closest('[data-artist]');if(ar){O.classList.remove('show');const q=`a:"${ar.dataset.artist}"`;const box=$('q');if(box)box.value=q;runSearch(q,'released');return}
  if(t.closest('[data-dl]')){downloadCard(c,faces?faces[CD.face]:null);return}
  const go=t.closest('[data-cdgo]');if(go&&go.dataset.cdgo!==''){cardDetails(+go.dataset.cdgo);return}
  if(t.closest('[data-cdflip]')){CD.face=1-CD.face;paintDetails();return}
  const fc=t.closest('[data-cdface]');if(fc){CD.face=+fc.dataset.cdface;paintDetails();return}
  const pr=t.closest('[data-cdprint]');if(pr){const p=(CD.prints||[]).find(x=>x.id===pr.dataset.cdprint);if(p){e.card={...slim(p),oracle:e.card.oracle||slim(p).oracle};saveSoon();CD.c={...CD.c,...p};paintDetails();rerenderList();toast('Printing changed to '+p.set_name)}return}};
 if(O.dataset.ci==String(CD.i)){const g=O.querySelector('.cdlg'),r=O.querySelector('.cdr');if(g)g.scrollTop=keepY;if(r)r.scrollTop=keepR}O.dataset.ci=CD.i;
 hydrateSetIcons()}
document.addEventListener('keydown',e=>{const O=$('cdet');if(!O||!O.classList.contains('show'))return;
 if(e.key==='Escape')O.classList.remove('show');
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const pos=CD.order.indexOf(CD.i),n=CD.order[pos+(e.key==='ArrowRight'?1:-1)];if(n!=null){e.preventDefault();cardDetails(n)}}});
document.addEventListener('click',e=>{const l=e.target.closest('label');if(!l||e.target.closest('.fsel,#fsm'))return;const sel=l.querySelector('select.fhid');if(sel){e.preventDefault();e.stopPropagation();
 const kids=[...l.childNodes].map(n=>{if(n.nodeType===3){const rg=document.createRange();rg.selectNodeContents(n);return rg.getBoundingClientRect()}return n.getBoundingClientRect?n.getBoundingClientRect():null}).filter(r=>r&&r.width);
 if(!kids.some(r=>e.clientX>=r.left-4&&e.clientX<=r.right+4&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4))return;const b=sel.nextElementSibling;if(b?.classList.contains('fsel'))openFsel(sel,b)}},true);
function upgradeSelects(root){root.querySelectorAll('select.sel:not([data-up]),select.mini:not([data-up])').forEach(sel=>{sel.dataset.up='1';
 const b=document.createElement('button');b.type='button';b.className='fsel '+(sel.classList.contains('mini')?'mini':'')+(sel.classList.contains('op')?' op':'');b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-label',sel.getAttribute('aria-label')||sel.closest('label')?.textContent.trim()||'Choose');
 const sync=()=>{b.innerHTML=`<span>${esc(sel.selectedOptions[0]?.textContent||'')}</span><i aria-hidden="true"></i>`};sync();sel.addEventListener('change',sync);
 sel.classList.add('fhid');sel.tabIndex=-1;sel.after(b);
 b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();openFsel(sel,b)}})}
function openFsel(sel,b){let M=$('fsm');if(M&&M._sel===sel&&M.classList.contains('show')){M.classList.remove('show');return}
 if(!M){M=document.createElement('div');M.id='fsm';M.className='fsm';M.setAttribute('role','listbox');document.body.appendChild(M)}
 M._sel=sel;M.innerHTML=[...sel.options].map((o,k)=>`<button type="button" role="option" data-k="${k}" class="${o.selected?'on':''}" aria-selected="${o.selected}"${o.disabled?` disabled aria-disabled="true"${o.title?` title="${esc(o.title)}"`:''}`:''}>${esc(o.textContent)}</button>`).join('');
 const r=b.getBoundingClientRect();M.style.minWidth=Math.max(r.width,140)+'px';M.classList.add('show');const h=M.offsetHeight,w=M.offsetWidth;
 M.style.left=Math.min(r.left,innerWidth-w-8)+'px';M.style.top=(r.bottom+6+h<innerHeight||r.top<h+6?r.bottom+6:r.top-h-6)+'px';
 M.querySelector('.on')?.scrollIntoView({block:'nearest'});M.querySelector('.on,button:not(:disabled)')?.focus({preventScroll:true});
 M.onclick=ev=>{const o=ev.target.closest('[data-k]');if(!o||o.disabled)return;ev.stopPropagation();sel.selectedIndex=+o.dataset.k;sel.dispatchEvent(new Event('change',{bubbles:true}));M.classList.remove('show');b.focus()};
 M.onkeydown=ev=>{const bs=[...M.querySelectorAll('button:not(:disabled)')],i=bs.indexOf(document.activeElement);if(ev.key==='ArrowDown'){ev.preventDefault();bs[Math.min(bs.length-1,i+1)].focus()}else if(ev.key==='ArrowUp'){ev.preventDefault();bs[Math.max(0,i-1)].focus()}else if(ev.key==='Escape'){M.classList.remove('show');b.focus()}}}
document.addEventListener('click',e=>{const M=$('fsm');if(M&&!e.target.closest('#fsm'))M.classList.remove('show')});
addEventListener('scroll',e=>{const M=$('fsm');if(M&&!(e.target.closest&&e.target.closest('#fsm')))M.classList.remove('show')},{passive:true,capture:true});
function fitSide(){const bar=document.querySelector('.dls .bar'),barTop=bar?Math.min(bar.getBoundingClientRect().top,innerHeight):innerHeight;
 const split=$('body')?.classList.contains('split');
 document.documentElement.style.setProperty('--barh',(bar?bar.offsetHeight:64)+'px');
 for(const el of [$('side')]){if(!el)continue;
  if(el.offsetParent===null){continue}const top=Math.max(el.getBoundingClientRect().top,0);el.style.maxHeight=Math.max(240,barTop-top-14)+'px'}
 }
let fitRaf=0;addEventListener('scroll',()=>{cancelAnimationFrame(fitRaf);fitRaf=requestAnimationFrame(fitSide)},{passive:true});
addEventListener('resize',fitSide);
let SLOCK=false;
const navH=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tt-nav-h'))||92;
const navOff=()=>{const n=document.querySelector('.tt-nav');return n&&getComputedStyle(n).position==='absolute'?0:navH()+4};
function snapY(){const t=document.querySelector('.tools');return t?Math.max(0,Math.round(scrollY+t.getBoundingClientRect().top-navOff())):scrollY}
function searchLive(){const b=$('body');return !!(UI.sres&&deck&&UI.tab==='deck'&&b&&b.isConnected&&b.classList.contains('split')&&!b.classList.contains('gone')&&innerWidth>700)}
function lockSearch(){const on=searchLive();
 document.documentElement.classList.toggle('slock',on);
 if(!on){SLOCK=false;backBtn();return}
 if(!SLOCK){SLOCK=true;scrollTo(0,snapY())}
 fitSplit();backBtn()}
function fitSplit(){const r=$('sres'),bar=document.querySelector('.dls .bar'),t=document.querySelector('.tools');if(!r||!bar||!t||!document.documentElement.classList.contains('slock'))return;
 const off=t.getBoundingClientRect().top-navOff();
 const box=bar.closest('.dls')||bar.parentElement,cs=getComputedStyle(box),end=box.getBoundingClientRect().bottom-(parseFloat(cs.paddingBottom)||0)-(parseFloat(cs.borderBottomWidth)||0),h=r.getBoundingClientRect().height+innerHeight-end+off-6;document.documentElement.style.setProperty('--sph',Math.max(Math.min(260,Math.round(innerHeight*.45)),Math.round(h))+'px')}
function backBtn(){let B=$('sback');const on=document.documentElement.classList.contains('slock');
 if(!B){if(!on)return;B=document.createElement('button');B.id='sback';B.type='button';B.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';B.onclick=()=>scrollTo({top:snapY(),behavior:'smooth'});document.body.appendChild(B)}
 const d=on?snapY()-scrollY:0,show=on&&Math.abs(d)>48;
 B.classList.toggle('show',show);B.classList.toggle('down',d>0);B.setAttribute('aria-label',d>0?'Back down to your search':'Back up to your search');B.title=B.getAttribute('aria-label');B.tabIndex=show?0:-1}
const slockOn=()=>SLOCK||document.documentElement.classList.contains('slock');
addEventListener('scroll',()=>{if(slockOn())requestAnimationFrame(()=>{if(!searchLive())lockSearch();else backBtn()})},{passive:true});
addEventListener('hashchange',()=>setTimeout(()=>{if(slockOn()&&!searchLive())lockSearch()},0));
addEventListener('resize',()=>{if(UI.sres)lockSearch()});
const KEYS=[['/','Search for a card'],['Alt+1','Add one copy'],['Alt+2','Remove one copy'],['Alt+3','Move to sideboard'],['Alt+4','Move to Considering'],['Alt+5','Move to main deck'],['Del','Remove the card'],['D','Card details & rulings'],['P','Switch printing'],['F','Flip a double-faced card'],['C','Copy the card name'],['V','Cycle the view'],['ArrowLeft ArrowRight','Previous / next card in details'],['Esc','Close panels and menus'],['?','Show these shortcuts']];
function kcaps(k){const A={ArrowLeft:'<svg class="arw al" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',ArrowRight:'<svg class="arw ar" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'};return k.split(/\+(?=.)/).map(x=>`<kbd>${A[x]||esc(x)}</kbd>`).join('<i>+</i>')}
function keysOpen(){let O=$('keys');if(!O){O=document.createElement('div');O.id='keys';O.className='ovl';document.body.appendChild(O)}
 O.innerHTML=`<div class="dlg" role="dialog" aria-label="Keyboard shortcuts"><div class="dh"><b>Keyboard shortcuts</b><button class="btn sm ghost" data-kx aria-label="Close">✕</button></div><p class="sub" style="margin:0 0 12px">Card shortcuts work on the card under your pointer, or the one you clicked.</p><div class="keyl">${KEYS.map(([k,d])=>`<span class="keys">${k.split(' ').map(kcaps).join(' ')}</span><span>${esc(d)}</span>`).join('')}</div></div>`;
 O.classList.add('show');O.onclick=e=>{if(e.target===O||e.target.closest('[data-kx]'))O.classList.remove('show')}}
document.addEventListener('keydown',e=>{if(!deck||UI.tab!=='deck')return;const t=e.target;if(t.closest&&t.closest('input,textarea,select,[contenteditable]'))return;
 if(document.querySelector('.ovl.show')&&e.key!=='Escape')return;
 const k=e.key,i=UI.sel>=0?UI.sel:UI.hover,c=deck.cards[i],act=a=>{e.preventDefault();CTX={kind:'d',i};ctxAct(a)};
 if(k==='/'){e.preventDefault();$('q')?.focus();return}
 if(k==='?'){e.preventDefault();keysOpen();return}
 if(k==='Escape'){ctxHide();$('fsm')?.classList.remove('show');document.querySelectorAll('.ovl.show').forEach(o=>o.classList.remove('show'));if(UI.sel>=0){UI.sel=-1;rerenderList()}return}
 if(k==='v'||k==='V'){if(e.ctrlKey||e.metaKey)return;const vs=['text','compact','grid','stacks'];UI.view=deck.view=vs[(vs.indexOf(UI.view)+1)%vs.length];change();toast('View: '+({text:'Text',compact:'Image grid compact',grid:'Image grid',stacks:'Image stacks'})[UI.view]);return}
 if(!c)return;
 if(e.altKey&&/^Digit[1-5]$/.test(e.code)){act({Digit1:'plus',Digit2:'minus',Digit3:'mv:side',Digit4:'mv:maybe',Digit5:'mv:main'}[e.code]);return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='Delete'||k==='Backspace'){act('del');return}
 if(k==='d'||k==='D'){act('details');return}
 if((k==='p'||k==='P')&&c.card){act('art');return}
 if((k==='f'||k==='F')&&c.card?.back){act('flip');return}
 if(k==='c'||k==='C'){act('copy');return}});
const XF={
 moxfield:{n:'Moxfield',f:(e,h)=>`${e.qty} ${xname(e)}${e.card?` (${e.card.set.toUpperCase()}) ${e.card.num}`:''}${e.foil?' *F*':''}`,heads:{cmdr:'',main:'',side:'SIDEBOARD:',maybe:'MAYBEBOARD:'}},
 arena:{n:'Arena',f:e=>`${e.qty} ${xname(e,1)}${e.card?` (${e.card.set.toUpperCase()}) ${e.card.num}`:''}`,heads:{cmdr:'Commander',main:'Deck',side:'Sideboard',maybe:null}},
 mtgo:{n:'MTGO',f:e=>`${e.qty} ${xname(e,1)}`,heads:{cmdr:'',main:'',side:'',maybe:null},mtgo:1},
 plain:{n:'plain text',f:e=>`${e.qty} ${xname(e)}`,heads:{cmdr:'',main:'',side:'Sideboard',maybe:'Considering'}}};
function xname(e,front){const n=e.card?e.card.name:e.asked;return front?n.split(' // ')[0]:n}
function exportAs(k){const F=XF[k],part=sec=>deck.cards.filter(e=>e.section===sec);
 if(F.mtgo){const main=[...part('cmdr'),...part('main')].map(F.f),side=[...part('side')].map(F.f);return main.join('\n')+(side.length?'\n\n'+side.join('\n'):'')}
 const out=[];for(const sec of['cmdr','main','side','maybe']){const es=part(sec);if(!es.length||F.heads[sec]===null)continue;out.push((F.heads[sec]?F.heads[sec]+'\n':'')+es.map(F.f).join('\n'))}
 return out.join('\n\n')}
function exportOpen(){let O=$('xpo');if(!O){O=document.createElement('div');O.id='xpo';O.className='ovl';document.body.appendChild(O)}let cur='moxfield';
 const offArena=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card&&e.card.games?.length&&!e.card.games.includes('arena'));
 const paint=()=>{O.innerHTML=`<div class="dlg xdlg" role="dialog" aria-label="Export"><div class="dh"><b>Export</b><button class="btn sm ghost" data-xx aria-label="Close">✕</button></div>
  <div class="xbody"><div><div class="lbl" style="margin-bottom:6px">Deck list · ${XF[cur].n} format</div><textarea id="xTxt" class="xtxt" readonly spellcheck="false">${esc(exportAs(cur))}</textarea>
   ${cur==='arena'&&offArena.length?`<details class="xwarn"><summary>${offArena.length} card${offArena.length>1?'s aren\'t':' isn\'t'} on Arena</summary><p>${offArena.map(e=>esc(e.card.name)).join(', ')}</p></details>`:''}</div>
   <div class="xbtns">${Object.entries(XF).map(([k,F])=>`<button class="btn sm${k===cur?' on':''}" data-xf="${k}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>Copy for ${F.n}</button>`).join('')}</div></div>
  <div class="df"><span class="sub" style="margin:0">Foils are marked *F* for Moxfield.</span><button class="btn go" data-xdl>Download for ${XF[cur].n}</button></div></div>`;
  O.classList.add('show')};
 paint();
 O.onclick=e=>{const t=e.target;if(t===O||t.closest('[data-xx]')){O.classList.remove('show');return}
  const b=t.closest('[data-xf]');if(b){cur=b.dataset.xf;paint();navigator.clipboard.writeText(exportAs(cur)).then(()=>toast(`Copied for ${XF[cur].n}`),()=>{$('xTxt').select();toast('Selected. Press Ctrl+C to copy')});return}
  if(t.closest('[data-xdl]')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportAs(cur).replace(/\n/g,'\r\n')],{type:'text/plain'}));a.download=`${(deck.name||'deck').replace(/[^\w\- ]+/g,'').trim()} (${XF[cur].n}).txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}};
 O.onkeydown=e=>{if(e.key==='Escape')O.classList.remove('show')}}
let QRLIB=null;
function loadQR(){return QRLIB||(QRLIB=new Promise((ok,no)=>{if(window.qrcode)return ok(window.qrcode);const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';s.onload=()=>ok(window.qrcode);s.onerror=()=>{QRLIB=null;no(new Error('QR library didn\'t load'))};document.head.appendChild(s)}))}
async function shareOpen(){let O=$('shr');if(!O){O=document.createElement('div');O.id='shr';O.className='ovl';document.body.appendChild(O)}
 const S=stats(),pips=[...'WUBRG'].filter(c=>S.ci.has(c)).map(c=>`<i class="ms ms-${c.toLowerCase()} ms-cost"></i>`).join('');
 O.innerHTML=`<div class="dlg shdlg" role="dialog" aria-label="Share"><div class="dh"><b>Share</b><button class="btn sm ghost" data-sx aria-label="Close">✕</button></div>
  <p class="sub" id="shLead" style="margin:0 0 14px">Send this link or QR code. Whoever opens it gets a copy of the deck, primer and themes.</p>
  <div class="qrbox" id="qrBox"><span class="sub">Making the code…</span></div>
  <h3 class="shname">${esc(deck.name)}</h3><div class="pips shpips">${pips}</div><input class="tagin shurl" id="shUrl" readonly aria-label="Share link">
  <div class="df"><span class="sub" id="shNote" style="margin:0"></span><span><button class="btn" data-scopy>Copy link</button> <button class="btn go" data-sdl disabled>Download QR</button></span></div></div>`;
 O.classList.add('show');
 O.onclick=e=>{const t=e.target;if(t===O||t.closest('[data-sx]')){O.classList.remove('show');return}
  if(t.closest('[data-scopy]'))navigator.clipboard.writeText($('shUrl').value).then(()=>toast('Link copied'),()=>{$('shUrl').select();toast('Selected. Press Ctrl+C to copy')});
  if(t.closest('[data-sdl]')&&O._png){const a=document.createElement('a');a.href=O._png;a.download=(deck.name||'deck').replace(/[^\w\- ]+/g,'').trim()+' QR.png';a.click()}};
 O.onkeydown=e=>{if(e.key==='Escape')O.classList.remove('show')};
 let url,short=false;const me=window.TTAccount&&TTAccount.user&&TTAccount.user(),sent=(()=>{try{return JSON.parse(localStorage.getItem('tt.decksync')||'{}').sent||{}}catch{return{}}})();
 if(me&&me.handle&&typeof visOf==='function'&&visOf(deck)!=='private'&&sent[deck.id]){url=location.origin+'/decks?u='+encodeURIComponent(me.handle)+'&d='+encodeURIComponent(deck.id);short=true;$('shLead').textContent='Send this link or QR code. Whoever opens it sees your deck and can copy it.'}
 else{try{url=location.href.split('#')[0]+'#share='+await packShare()}catch(e){$('qrBox').innerHTML='<span class="sub">This browser can\'t make share links.</span>';return}}
 $('shUrl').value=url;if(!short)$('shNote').textContent=me&&me.handle?(visOf(deck)==='private'?'Private decks share as a long link. Make it unlisted for a short link.':'Short link available once this deck finishes syncing.'):'Sign in for a short link and a simpler QR code.';
 try{const qrcode=await loadQR(),qr=qrcode(0,'L');qr.addData(url);qr.make();const n=qr.getModuleCount(),cell=Math.max(2,Math.floor(300/(n+8))),pad=cell*4,W=n*cell+pad*2;
  const cv=document.createElement('canvas');cv.width=cv.height=W;const g=cv.getContext('2d');g.fillStyle='#f4f1fa';g.fillRect(0,0,W,W);g.fillStyle='#4b2a9e';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))g.fillRect(pad+c*cell,pad+r*cell,cell,cell);
  O._png=cv.toDataURL('image/png');$('qrBox').innerHTML=`<img alt="QR code for the share link" src="${O._png}">`;O.querySelector('[data-sdl]').disabled=false;
}
 catch(e){$('qrBox').innerHTML=`<span class="sub">${esc(e.message||'Couldn\'t make the QR code')}. The link still works.</span>`}}
function bracketSection(){return `<details class="pbx"><summary>Bracket rules <small>the minimum from WotC's rules</small></summary><div id="pbk"><p class="sub">Checking…</p></div></details>`}
async function paintBracket(){const box=$('pbk');if(!box)return;const NX=isNx(deck)&&typeof noctemBracket==='function',R=NX?await noctemBracket():await phaseBracket();if(!$('pbk'))return;const S=stats(),dec=(NX?deck.nbracket:deck.bracket)||S.bracket;
 const verdict=dec<R.tier?`<div class="w bad"><b>Declared Bracket ${dec}, but the rules put this deck at Bracket ${R.tier} or higher.</b></div>`:`<div class="w info"><b>Declared Bracket ${dec} fits.</b> The rules put this deck at Bracket ${R.tier} or higher.</div>`;
 const combo=m=>`<li><a class="cref" data-card="${esc(m.names[0])}" href="https://commanderspellbook.com/combo/${esc(m.id)}/" target="_blank" rel="noopener">${esc(m.names.join(' + '))}</a> <small>${esc(m.what)}${m.need?` · ${m.need} mana to start`:''}</small></li>`;
 box.innerHTML=`<div class="pbtier"><span class="lbl">Minimum bracket</span><b>${R.tier}</b><span>${brkN(R.tier)}</span></div>${verdict}
  ${R.why.length?R.why.map(w=>`<div class="pbr"><div class="pbh"><span class="pbt">B${w.t}+</span><b>${/game changer/i.test(w.r.k)?GCMARK+' ':/eclipse/i.test(w.r.k)?ECLMARK+' ':''}${esc(w.r.k)}: ${w.r.n}</b></div><p class="sub">${esc(w.r.line)}</p>${w.r.cards?`<p class="pbc">${w.r.cards.map(n=>`<a class="cref" data-card="${esc(n)}">${esc(n)}</a>`).join(' · ')}</p>`:''}${w.r.combos?`<ul class="pbl">${w.r.combos.map(combo).join('')}${w.r.more?`<li><small>and ${w.r.more} more</small></li>`:''}</ul>`:''}</div>`).join(''):`<p class="sub">Nothing in the list raises the bracket above ${NX?1:2}.</p>`}
  ${R.comboErr?`<p class="sub">Combos weren't checked: ${esc(R.comboErr)}.</p>`:''}<p class="sub" style="margin:10px 0 0">Card lists: ${NX?'the Noctem list and ':''}WotC Bracket Rules, updated ${esc(PBL.v.slice(0,10))}; land denial and extra-turn cards follow Scryfall’s tags. Combos: Commander Spellbook.</p>`}
