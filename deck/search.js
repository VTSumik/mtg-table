'use strict';
const BOARDS={sb:'side',side:'side',sideboard:'side',maybe:'maybe',maybeboard:'maybe',consider:'maybe',considering:'maybe',main:'main',deck:'main'};
function parseAdd(raw){let v=raw.trim(),to=null,qty=1;const b=v.match(/^(\w+):\s*/);if(b&&BOARDS[b[1].toLowerCase()]){to=BOARDS[b[1].toLowerCase()];v=v.slice(b[0].length)}
 const q=v.match(/^(\d{1,2})x?\s+(.+)$/i);if(q){qty=Math.max(1,+q[1]);v=q[2]}return{q:v.trim(),to,qty}}
const isSyntax=v=>/(^|\s)-?[a-z]+[:<>=!]|[<>]=?\s*\d|"\s*$/i.test(v)||/\b(or|and)\b/.test(v)&&/[:()]/.test(v);
function fullQuery(q){if(fmtOf(deck)==='noctem'&&window.NOCTEM)q=NOCTEM.eclipseQuery(q);const f=[q];if(/(^|\s)(a|artist):/i.test(q))return q;if(deck.sLegal!==false&&!/\bf(ormat)?:|\blegal:/i.test(q))f.push(fmtOf(deck)==='noctem'&&window.NOCTEM?NOCTEM.query():isAG(deck)?'(f:commander or banned:commander) -!"Chaos Orb" -!"Falling Star" -!"Shahrazad"':'f:commander');
 if(!/\bid(entity)?[:<>=]|\bci[:<>=]|\bc(olor)?i?d?[:<>=]/i.test(q)&&deck.cards.some(e=>e.section==='cmdr'&&e.card)){const ci=[...new Set(deck.cards.filter(e=>e.section==='cmdr'&&e.card).flatMap(e=>e.card.ci))].join('').toLowerCase()||'c';f.push('id<='+ci)}
 return window.TTPrints?TTPrints.withRule(f.join(' ')):f.join(' ')}
async function runSearch(raw,order){const p=parseAdd(raw);if(!p.q)return;UI.sres={loading:true,raw,...p};paintSearch();
 const qs=fullQuery(p.q);
 try{const r=await sf(`/cards/search?unique=${/(^|\s)(a|artist):/i.test(qs)?'art':'cards'}&order=${order||UI.sorder||'edhrec'}&q=`+encodeURIComponent(qs));
  if(r.object==='error'){UI.sres={...p,raw,qs,cards:[],err:r.details||'No cards found.'};paintSearch();return}
  let cards=(r.data||[]).slice(0,120),total=r.total_cards||0;
  if(fmtOf(deck)==='noctem'&&window.NOCTEM&&/(^|[\s(])is:(gamechanger|gc|eclipse)(?=$|[\s)])/i.test(p.q)){const keep=cards.filter(c=>NOCTEM.isEclipse(c,sGC));total=Math.max(keep.length,total-(cards.length-keep.length));cards=keep}
  if(window.TTPrints){try{await TTPrints.swap(cards,sfIds)}catch(e){}}
  UI.sres={...p,raw,qs,cards,total};paintSearch()}
 catch(e){UI.sres={...p,raw,qs,cards:[],err:/400/.test(e.message)?'Scryfall couldn\'t read that search. Check the syntax (Tips).':e.message}};paintSearch()}
const sGC=c=>!!c&&(isGC(c)||!!c.game_changer);
function sMark(c){const nx=fmtOf(deck)==='noctem'&&window.NOCTEM,on=nx?NOCTEM.isEclipse(c,sGC):sGC(c);return on&&typeof GCMARK!=='undefined'?`<span class="gcb" title="${nx?'Eclipse':'Game Changer'}">${nx?ECLMARK:GCMARK}</span>`:''}
function paintSearch(){if(typeof paintJump==='function')paintJump();requestAnimationFrame(()=>{fitSide();lockSearch();const b=$('sres');if(b){upgradeSelects(b);const so=$('sord');if(so&&!so._w){so._w=1;so.addEventListener('change',e=>{UI.sorder=e.target.value;runSearch(UI.sres.raw)})}}});const box=$('sres');if(!box)return;const R=UI.sres,opening=R&&!box.classList.contains('show');if(opening&&innerWidth<=700)requestAnimationFrame(()=>{const b=$('body');if(b){const tb=document.querySelector('.tools'),ts=tb&&getComputedStyle(tb),gjm=document.getElementById('gjump'),off=ts&&ts.position==='sticky'?tb.offsetHeight+Math.max(0,parseFloat(ts.top)||0)+(gjm?gjm.offsetHeight:0)+8:84;scrollTo({top:scrollY+b.getBoundingClientRect().top-off,behavior:'smooth'})}});$('body')?.classList.toggle('split',!!R);$('body')?.classList.toggle('sfull',!!(R&&UI.sfull));if(!R){box.innerHTML='';box.classList.remove('show');return}box.classList.add('show');
 if(R.empty){box.innerHTML=`<div class="srh"><b>Search</b><span style="flex:1"></span><button class="btn sm ghost" data-sclose aria-label="Close search">✕</button></div><div class="sempty"><p>Type a card name, or a Scryfall search like <code>t:creature o:draw mv&lt;=2</code>, then press Enter.</p><p>Results show here with your deck beside them. Use the ⋮ button on a result for more options.</p><p><button class="btn sm" data-adv>Advanced search</button> <button class="btn sm ghost" data-tips>Search tips</button></p></div>`;return}
 const to=R.to||UI.addTo||'main',bn={main:'the deck',side:'the Sideboard',maybe:'Considering'}[to];
 const head=`<div class="srh"><b>${R.loading?'Searching…':R.err?'Nothing found':`${R.total>R.cards.length?R.cards.length+' of '+R.total:R.cards.length} card${R.cards.length===1?'':'s'}`}</b><code>${esc(R.qs||R.q)}</code><span style="flex:1"></span>
  <label class="lbl tl2">Sort <select class="sel" id="sord">${[['edhrec','EDHREC rank'],['name','Name'],['cmc','Mana value'],['usd','Price'],['released','Newest']].map(([k,n])=>`<option value="${k}"${(UI.sorder||'edhrec')===k?' selected':''}>${n}</option>`).join('')}</select></label>
  <button class="btn sm ghost" data-sfull title="${UI.sfull?'Show your deck beside the results':'Hide your deck and give the results the full width'}">${UI.sfull?'Show deck ▸':'◂ Hide deck'}</button><button class="btn sm ghost" data-sclose aria-label="Close results">✕</button></div><p class="sub" style="margin:0 0 10px">Select a card to add ${R.qty>1?R.qty+'× ':''}to ${bn}. Use ⋮ for more.</p>`;
 if(R.loading||R.err){box.innerHTML=head+(R.err?`<p class="sub">${esc(R.err)}</p>`:'');return}
 const have=new Set(deck.cards.map(e=>e.card?.name)),cnt=n=>deck.cards.reduce((a,e)=>a+(e.card&&e.card.name===n&&(e.section===to||(to==='main'&&e.section==='cmdr'))?e.qty:0),0);
 box.innerHTML=head+`<div class="sgrid">${R.cards.map((c,i)=>{const k=UI.pub?0:cnt(dedupe(c.name));return `<div class="sc${have.has(dedupe(c.name))?' in':''}${k?' has':''}"><button class="sa" data-sadd="${i}" title="Add ${esc(c.name)}"><img loading="lazy" alt="${esc(c.name)}" src="${esc(img(c)||'')}"></button>${sMark(c)}${k?`<span class="stp"><button type="button" data-sdec="${i}" aria-label="Remove one ${esc(c.name)}"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg></button><output aria-label="${k} in ${bn}">${k}</output><button type="button" data-sadd="${i}" aria-label="Add one ${esc(c.name)}"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg></button></span>`:have.has(dedupe(c.name))?'<span class="qb">in deck</span>':''}<button class="dots" data-sctx="${i}" aria-label="More options for ${esc(c.name)}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="5.5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="18.5" r="2"/></svg></button><b aria-hidden="true">+</b>${deck.showPrice&&c.prices?.usd?`<span class="pr">$${(+c.prices.usd).toFixed(2)}</span>`:''}</div>`}).join('')}</div>`}
function searchWire(){const q=$('q'),box=$('sugg');if(!q||!box)return;let t=0,res=[],on=-1,ask=0,moved=false,pasted=false;
 const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim(),exact=v=>{const k=norm(v);return res.findIndex(n=>norm(n)===k||norm(n.split(' // ')[0])===k)};
 const show=()=>{box.innerHTML=res.map((n,k)=>`<button role="option" data-n="${esc(n)}" class="${k===on?'on':''}">${esc(n)}</button>`).join('');box.classList.toggle('show',res.length>0)};
 q.oninput=()=>{clearTimeout(t);const p=parseAdd(q.value);if(p.q.length<2||isSyntax(p.q)){res=[];on=-1;show();$('shint').textContent=isSyntax(p.q)?'Enter to search Scryfall':'';return}$('shint').textContent='';
  moved=false;const fetchS=async(tries)=>{const me=++ask;try{const r=await sf('/cards/autocomplete?q='+encodeURIComponent(p.q));if(me!==ask)return;res=(r.data||[]).slice(0,10);const x=exact(p.q);on=x;show()}catch(e){if(me===ask&&tries>0)setTimeout(()=>{if(me===ask)fetchS(tries-1)},350)}};
  t=setTimeout(()=>fetchS(1),pasted?0:150);pasted=false};
 q.onpaste=()=>{pasted=true};
 const pick=n=>{const p=parseAdd(q.value);addCard(n,p.to,p.qty)};
 q.onkeydown=e=>{if(e.key==='ArrowDown'){moved=true;on=Math.min(res.length-1,on+1);show();e.preventDefault()}else if(e.key==='ArrowUp'){moved=true;on=Math.max(0,on-1);show();e.preventDefault()}
  else if(e.key==='Enter'){e.preventDefault();if(!q.value.trim()){UI.sres={empty:true,q:''};paintSearch();return}const pq=parseAdd(q.value).q,x=exact(pq);if(!isSyntax(pq)&&((moved&&res[on])||x>=0))pick(moved&&res[on]?res[on]:res[x]);else{clearTimeout(t);ask++;res=[];show();runSearch(q.value)}}else if(e.key==='Escape'){res=[];show()}};
 box.onclick=e=>{const b=e.target.closest('[data-n]');if(b)pick(b.dataset.n)};
 q.onblur=()=>setTimeout(()=>{box.classList.remove('show')},150);
 const so=$('sord');if(so)so.onchange=e=>{UI.sorder=e.target.value;runSearch(UI.sres.raw)};
 $('sLegal').onchange=e=>{deck.sLegal=e.target.checked;saveSoon();if(UI.sres?.raw)runSearch(UI.sres.raw)};
 document.querySelectorAll('input[name=addTo]').forEach(r=>r.onchange=()=>{UI.addTo=r.value;q.placeholder='Find and add cards to '+({main:'your deck',side:'the sideboard',maybe:'Considering'})[r.value];})}
function addEntry(c,name,to,qty){const have=deck.cards.find(e=>e.card&&e.card.name===name&&(e.section===to||(to==='main'&&e.section==='cmdr')));
 const many=c=>/basic/i.test(c.type||c.type_line||'')||/any number of cards named/i.test(c.oracle||c.oracle_text||'');
 if(have){if(many(have.card)){have.qty+=qty;toast(`${qty>1?qty+' more':'Another'} ${name}`);change()}else toast(name+' is already there');return}
 const sc=slim(c);if(qty>1&&!many(sc)&&to!=='maybe'){qty=1;toast('Commander is singleton: added one')}
 if(c._foil)sc.usd=sc.usdF||sc.usd;deck.cards.push({qty,asked:name,section:to,card:sc,...(c._foil?{foil:true}:{})});if(UI.tab==='deck'&&!UI.sres)UI.sel=deck.cards.length-1;toast(`Added ${qty>1?qty+'× ':''}${name}${to==='maybe'?' to Considering':to==='side'?' to the Sideboard':''}`);change();loadTokens()}
async function sfIds(ids){const r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:ids.map(id=>({id}))})});return r&&r.data||[]}
async function cardFor(name){const P=window.TTPrints,pref=P&&P.get(name);
 if(pref){try{const c=await sf('/cards/'+encodeURIComponent(pref.id));if(c&&c.object==='card'){c._foil=pref.foil;return c}}catch(e){}}
 if(P&&P.prefer()){try{const r=await sf('/cards/search?unique=cards&q='+encodeURIComponent('!"'+name.split(' // ')[0]+'" '+P.prefer()));if(r&&r.data&&r.data[0])return r.data[0]}catch(e){}}
 return sf('/cards/named?exact='+encodeURIComponent(name))}
async function addCard(name,to,qty){to=to||UI.addTo||'main';qty=qty||1;const q=$('q');if(q){q.value='';$('sugg').classList.remove('show');const h=$('shint');if(h)h.textContent=''}
 try{const c=await cardFor(name);if(!c||c.object!=='card'){toast('Scryfall has no card called '+name);return}addEntry(c,name,to,qty)}
 catch(e){toast(e.message||'Scryfall lookup failed')}}
async function loadSets(){try{const c=JSON.parse(localStorage.getItem('tt.sets2')||'null');if(c&&Date.now()-c.at<7*864e5)return c.list}catch{}
 try{const r=await sf('/sets');const list=(r.data||[]).filter(x=>!x.digital&&x.card_count>0&&!['token','memorabilia','minigame'].includes(x.set_type)).map(x=>({code:x.code,name:x.name,icon:x.icon_svg_uri||''}));localStorage.setItem('tt.sets2',JSON.stringify({at:Date.now(),list}));return list}catch{return[]}}
let SETICON={};loadSets().then(l=>l.forEach(x=>SETICON[x.code]=x.icon));
const SVGTXT={};
const setIcon=(code,rar)=>`<span class="sico rr r-${esc(rar||'common')}" data-seticon="${esc(code)}" aria-hidden="true">${SVGTXT[code]||''}</span>`;
async function hydrateSetIcons(){for(const el of document.querySelectorAll('[data-seticon]:empty')){const code=el.dataset.seticon,url=SETICON[code]||`https://svgs.scryfall.io/sets/${code}.svg`;
  if(SVGTXT[code]===undefined){SVGTXT[code]='';try{const r=await fetch(url);const ct=r.headers.get('content-type')||'';if(!r.ok||!/svg/.test(ct))throw 0;
    const doc=new DOMParser().parseFromString(await r.text(),'image/svg+xml'),svg=doc.documentElement;
    if(svg.nodeName!=='svg'||doc.querySelector('parsererror'))throw 0;
    svg.querySelectorAll('script,style,foreignObject,a,image,use[href^="http"]').forEach(n=>n.remove());
    [...svg.querySelectorAll('*')].concat(svg).forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||a.name==='style'||a.name==='class')n.removeAttribute(a.name)}));
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.removeAttribute('width');svg.removeAttribute('height');
    SVGTXT[code]=new XMLSerializer().serializeToString(svg)}catch(e){SVGTXT[code]=''}}
  document.querySelectorAll(`[data-seticon="${CSS.escape(code)}"]:empty`).forEach(x=>{if(SVGTXT[code])x.innerHTML=SVGTXT[code];else x.classList.add('noico')})}}
function advOpen(){let O=$('adv');if(!O){O=document.createElement('div');O.id='adv';O.className='ovl';document.body.appendChild(O)}
 const ops=id=>`<select class="sel" id="${id}o">${[['=','Equals'],['<','Less than'],['<=','At most'],['>','Greater than'],['>=','At least'],['!=','Not']].map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><input class="tagin" id="${id}" inputmode="numeric">`;
 const cols=id=>`<div class="cks">${'WUBRGC'.split('').map(c=>`<label class="ctog" title="${COL[c]}"><input type="checkbox" data-${id}="${c}" aria-label="${COL[c]}"><i class="ms ms-${c.toLowerCase()} ms-cost"></i></label>`).join('')}</div>`;
 const opsel=id=>`<select class="sel op" id="${id}o" aria-label="Comparison">${[['=','='],['<','<'],['<=','≤'],['>','>'],['>=','≥'],['!=','≠']].map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>`;
 const num=(id,l)=>`<div class="fld"><span>${l}</span><div class="opr">${opsel(id)}<input class="tagin" id="${id}" inputmode="numeric" aria-label="${l}"></div></div>`;
 O.innerHTML=`<div class="dlg wide" role="dialog" aria-label="Advanced search"><div class="dh"><b>Advanced search</b><button class="btn sm ghost" data-ax aria-label="Close">✕</button></div><div class="advg">
  <div class="fld"><span>Card name</span><input class="tagin" id="aName"></div>
  <div class="fld"><span>Type</span><input class="tagin" id="aType" placeholder="creature elf"></div>
  <div class="fld w2"><span>Rules text <small>matched as a phrase · ~ means this card</small></span><input class="tagin" id="aText" placeholder="draw a card"></div>
  <div class="fld"><span class="fl2">Colors <select class="mini" id="aColM" aria-label="How colors must match"><option value=":">has all of these</option><option value="=">exactly these</option><option value="<=">at most these</option></select></span>${cols('col')}</div>
  <div class="fld"><span>Color identity <small>fits within</small></span>${cols('ci')}</div>
  <div class="nums w2">${num('aMv','Mana value')}${num('aPow','Power')}${num('aTou','Toughness')}${num('aLoy','Loyalty')}</div>
  <div class="fld"><span>Mana cost</span><input class="tagin" id="aCost" placeholder="{2}{G}"></div>
  <div class="fld"><span>Set</span><div class="combo" id="setCombo"><button type="button" class="sel cbtn" id="aSetBtn" aria-haspopup="listbox" aria-expanded="false">Any set</button><input type="hidden" id="aSet" value=""><div class="cpanel" id="setPanel" hidden><input class="tagin" id="setQ" placeholder="Search set / expansion" aria-label="Search sets" autocomplete="off"><div class="clist" id="setList" role="listbox"></div></div></div></div>
  <div class="fld"><span>Rarity <small>pick any</small></span><div class="chipset" id="aRar"><label class="rchip" title="Common"><input type="checkbox" value="c"><svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="url(#rar-common)"/><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/></svg><span>Common</span></label><label class="rchip" title="Uncommon"><input type="checkbox" value="u"><svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="url(#rar-uncommon)"/><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/></svg><span>Uncommon</span></label><label class="rchip" title="Rare"><input type="checkbox" value="r"><svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="url(#rar-rare)"/><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/></svg><span>Rare</span></label><label class="rchip" title="Mythic"><input type="checkbox" value="m"><svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="url(#rar-mythic)"/><path d="M12 2 21 9.5 12 22 3 9.5Z" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/></svg><span>Mythic</span></label></div></div>
  <div class="fld"><span>${isNx(deck)?'Eclipses':'Game Changers'}</span><div class="seg gseg" id="aGc" data-v="">${[['','Either'],['is:gamechanger','Only'],['-is:gamechanger','None']].map(([v,n],k)=>`<button type="button" data-gc="${v}" class="${k?'':'on'}">${n}</button>`).join('')}</div></div>
 </div><div class="df"><span class="sub" style="margin:0">Turns into Scryfall syntax in the box.</span><span><button class="btn ghost" data-ax>Cancel</button> <button class="btn go" data-ago>Search</button></span></div></div>`;
 let SETS=[];const paintSets=()=>{const v=($('setQ')?.value||'').toLowerCase().trim(),L=$('setList');if(!L)return;const hit=SETS.filter(x=>!v||x.name.toLowerCase().includes(v)||x.code===v).slice(0,200);
  L.innerHTML=(v?'':'<button type="button" role="option" data-set="">Any set</button>')+hit.map(x=>`<button type="button" role="option" data-set="${esc(x.code)}">${x.icon?`<img class="sico" alt="" loading="lazy" src="${esc(x.icon)}">`:'<i class="sico"></i>'}<span>${esc(x.name)}</span><small>${esc(x.code.toUpperCase())}</small></button>`).join('')+(hit.length?'':'<p class="sub" style="padding:8px">No set matches.</p>')};
 loadSets().then(list=>{SETS=list.slice().sort((a,b)=>a.name.localeCompare(b.name));paintSets()});
 const panel=()=>$('setPanel'),openSets=on=>{panel().hidden=!on;$('aSetBtn').setAttribute('aria-expanded',on);if(on){$('setQ').value='';paintSets();const b=$('aSetBtn').getBoundingClientRect();panel().classList.toggle('up',innerHeight-b.bottom<320&&b.top>320);$('setQ').focus({preventScroll:true});panel().scrollIntoView({block:'nearest'})}};
 $('aSetBtn').onclick=e=>{e.stopPropagation();openSets(panel().hidden)};$('setQ').oninput=paintSets;
 $('setList').onclick=e=>{const b=e.target.closest('[data-set]');if(!b)return;e.stopPropagation();$('aSet').value=b.dataset.set;$('aSetBtn').innerHTML=b.dataset.set?`${b.querySelector('img')?.outerHTML||''}<span>${esc(b.querySelector('span').textContent)}</span>`:'Any set';openSets(false)};
 $('setQ').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();$('setList').querySelector('[data-set]:not([data-set=""])')?.click()}if(e.key==='Escape'){e.stopPropagation();openSets(false)}};
 O.classList.add('show');upgradeSelects(O);$('aName').focus();
 O.onclick=e=>{const g=e.target.closest('[data-gc]');if(g){$('aGc').dataset.v=g.dataset.gc;$('aGc').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===g));return}
  if(!e.target.closest('#setCombo')&&$('setPanel'))$('setPanel').hidden=true;if(e.target===O||e.target.closest('[data-ax]')){O.classList.remove('show');return}if(!e.target.closest('[data-ago]'))return;
  const v=id=>$(id).value.trim(),qw=t=>/\s/.test(t)?`"${t}"`:t,parts=[];
  if(v('aName'))parts.push(v('aName').split(/\s+/).map(w=>w).join(' '));
  if(v('aText')){const t=v('aText').replace(/^"|"$/g,'');parts.push('o:'+qw(t))}
  if(v('aType'))v('aType').split(/\s+/).forEach(w=>parts.push('t:'+w));
  const col=[...O.querySelectorAll('[data-col]:checked')].map(i=>i.dataset.col).join('');if(col)parts.push('c'+$('aColM').value+col.toLowerCase());
  const ci=[...O.querySelectorAll('[data-ci]:checked')].map(i=>i.dataset.ci).join('');if(ci)parts.push('id<='+ci.toLowerCase());
  for(const[id,k]of[['aMv','mv'],['aPow','pow'],['aTou','tou'],['aLoy','loy']])if(v(id))parts.push(k+$(id+'o').value+v(id));
  if(v('aCost'))parts.push('m:'+v('aCost').replace(/\s+/g,''));if(v('aSet'))parts.push('s:'+v('aSet'));const rs=[...O.querySelectorAll('#aRar input:checked')].map(i=>'r:'+i.value);if(rs.length)parts.push(rs.length>1?'('+rs.join(' or ')+')':rs[0]);const gc=$('aGc').dataset.v;if(gc)parts.push(gc);
  if(!parts.length){toast('Fill in at least one field');return}
  const q=parts.join(' ');O.classList.remove('show');const box=$('q');box.value=q;runSearch(q)};
 O.onkeydown=e=>{if(e.key==='Escape')O.classList.remove('show');if(e.key==='Enter'&&e.target.tagName==='INPUT')O.querySelector('[data-ago]').click()}}
function tipsOpen(){let O=$('tips');if(!O){O=document.createElement('div');O.id='tips';O.className='ovl';document.body.appendChild(O)}
 O.innerHTML=`<div class="dlg" role="dialog" aria-label="Search tips"><div class="dh"><b>Search tips</b><button class="btn sm ghost" data-tx aria-label="Close">✕</button></div><div class="tipb">
  <h4>Scryfall search syntax works here</h4><p>Type a name to get suggestions, or a search like <code>t:creature o:"draw a card" mv&lt;=2</code> and press Enter for a grid of matches. <a href="https://scryfall.com/docs/syntax" target="_blank" rel="noopener">Scryfall's syntax guide</a> has everything.</p>
  <p>A few useful ones: <code>t:</code> type, <code>o:</code> rules text, <code>mv&lt;=3</code> mana value, <code>c:bg</code> colors, <code>id&lt;=bg</code> fits a Golgari deck, <code>is:gamechanger</code>, <code>otag:ramp</code> (Scryfall's own card tags), <code>-</code> in front to exclude.</p>
  <h4>Add straight to a board</h4><p>Start with <code>sb:</code>, <code>side:</code> or <code>sideboard:</code> for the Sideboard, or <code>maybe:</code>, <code>consider:</code> or <code>considering:</code> for Considering. Example: <code>maybe: Rhystic Study</code>.</p>
  <h4>Add with a quantity</h4><p>A number first adds that many: <code>12 Forest</code>. Commander is singleton, so this only stacks for basics and "any number" cards.</p>
  <h4>Filters</h4><p>Searches only show cards that fit your commander's colors, and Commander-legal cards (turn that off in the ⋯ menu). Write your own <code>f:</code> or <code>id:</code> to override either.</p></div>
  <div class="df"><span></span><button class="btn go" data-tx>Close</button></div></div>`;
 O.classList.add('show');O.onclick=e=>{if(e.target===O||e.target.closest('[data-tx]'))O.classList.remove('show')};O.onkeydown=e=>{if(e.key==='Escape')O.classList.remove('show')}}
function exportText(){const tagStr=e=>{const t=tagsOf(e);return[...t.deck.map(x=>' #'+x.replace(/\s+/g,'_')),...t.global.map(x=>' #!'+x.replace(/\s+/g,'_'))].join('')};
 const L=e=>`${e.qty} ${e.card?e.card.name+` (${e.card.set.toUpperCase()}) ${e.card.num}`:e.asked}${tagStr(e)}`,part=(h,sec)=>{const es=deck.cards.filter(e=>e.section===sec);return es.length?`${h}\n${es.map(L).join('\n')}`:''};
 return[part('Commander','cmdr'),part('Deck','main'),part('Sideboard','side'),part('Considering','maybe')].filter(Boolean).join('\n\n')}
function analysisHTML(S){
 const libN=S.libN||1;
 const cv=[0,1,2,3,4,5,6,7].map(v=>{const at=S.nonland.filter(e=>Math.min(7,Math.floor(e.card.cmc))===v);return{v,n:at.reduce((n,e)=>n+e.qty,0),cr:at.filter(e=>/creature/i.test(front(e.card))).reduce((n,e)=>n+e.qty,0)}}),mx=Math.max(1,...cv.map(c=>c.n));
 const curve=`<div class="curve">${cv.map(c=>`<div class="c"><small>${c.n||''}</small><div class="b" style="height:${c.n/mx*100}%"><i style="height:${c.n?c.cr/c.n*100:0}%"></i></div><small>${c.v===7?'7+':c.v}</small></div>`).join('')}</div>
  <div class="legend"><span><i style="background:#6b56c9"></i>Creatures</span><span><i style="background:var(--acc)"></i>Other spells</span><span>Average mana value <b class="mono">${S.avg.toFixed(2)}</b></span><span><b class="mono">${S.lands}</b> lands</span></div>`;
 const pip={},src={};let pips=0,srcs=0;
 for(const e of S.lib){if(!e.card)continue;for(const m of (e.card.mc||'').matchAll(/\{([^}]+)\}/g))for(const c of 'WUBRG')if(m[1].includes(c)){pip[c]=(pip[c]||0)+e.qty;pips+=e.qty}
  if(e.card.prod&&e.card.prod.length&&(isLand(e.card)||rolesOf(e).includes('ramp'))){srcs+=e.qty;for(const c of e.card.prod)src[c]=(src[c]||0)+e.qty}}
 const cols=[...'WUBRG'].filter(c=>S.ci.size?S.ci.has(c):pip[c]);
 const colour=cols.length?`<div class="colours">${cols.map(c=>`<div class="col"><i class="ms ms-${c.toLowerCase()} ms-cost" style="font-size:22px"></i><div class="pct">${pips?pct((pip[c]||0)/pips):'0%'}</div><small>of colored symbols in costs</small><div class="mbar"><i style="width:${srcs?(src[c]||0)/srcs*100:0}%;background:var(--lav)"></i></div><small>${src[c]||0} of ${srcs} mana sources make ${COL[c]}</small></div>`).join('')}</div>`:'<p class="sub">Add cards to see color balance.</p>';
 const N=Math.max(S.libN,1),cedh=S.cedh;
 const card=(k,label,colr,n)=>{const b=!cedh&&BAND[k],hi=Math.max(40,n+4),inR=b?n>=b[0]&&n<=b[1]:true,tone=inR?'var(--lav)':'var(--amber)';
  return `<button class="rc" data-filter="${k}" aria-label="Show ${esc(label)} cards"><div class="top2"><span class="ttl"><i style="width:10px;height:10px;border-radius:3px;background:${colr};display:inline-block"></i>${esc(label)}</span><span class="cnt" style="color:${tone}">${n}</span></div>
  ${b?`<div class="band"><i style="left:${b[0]/hi*100}%;width:${(b[1]-b[0])/hi*100}%"></i><b style="left:${Math.min(99,n/hi*100)}%;background:${tone}"></b></div><small style="color:var(--faint);font-size:12px">Typical ${b[0]}–${b[1]}${inR?'':n<b[0]?' · on the low side':' · on the high side'}</small>`:''}
  ${k!=='lands'?`<div class="odds"><div><b>${pct(atLeastOne(N,n,7))}</b><small>opening hand</small></div><div><b>${pct(atLeastOne(N,n,9))}</b><small>by turn 3</small></div><div><b>${pct(1-Math.pow(1-atLeastOne(N,n,7),2))}</b><small>with a mulligan</small></div></div>`:''}</button>`};
 const roles=`<div class="rolegrid">${card('lands','Lands','#4a4260',S.lands)}${ROLES.map(r=>card(r.k,r.n,r.c,S.role[r.k])).join('')}</div>`;
 const lim=isAG(deck)?Infinity:(isNx(deck)?NE_LIMIT:GC_LIMIT)[S.bracket],gcTone=S.gc.length>lim?'var(--amber)':'var(--lav)';
 const gc=`<div style="display:flex;align-items:baseline;gap:14px"><span style="font-family:var(--disp);font-size:30px;font-weight:600;color:${gcTone}">${S.gc.length}</span><span style="color:var(--mute)">${isAG(deck)?'no limit in Anything Goes':lim===Infinity?`no limit in bracket ${S.bracket}`:lim===0?`bracket ${S.bracket} allows none`:`bracket ${S.bracket} allows up to ${lim}`}</span></div>
  ${S.gc.length?`<div class="gclist">${S.gc.map(e=>`<span class="chip">${esc(e.card.name)}</span>`).join('')}</div>`:''}`;
 const hand=UI.hand.length?`<div class="hand">${UI.hand.map(n=>{const e=deck.cards.find(x=>cardName(x)===n);return e&&e.card?`<img alt="${esc(n)}" src="${esc(e.card.img)}" loading="lazy">`:`<div class="tl"><span class="miss">${esc(n)}</span></div>`}).join('')}</div>`:'';
 const w=warnings(S);
 const mlands=S.lib.filter(e=>e.card&&isLand(e.card)),accel=S.lib.filter(e=>e.card&&!isLand(e.card)&&(e.card.prod||[]).length&&(e.card.cmc<=1||/exile .{0,40}from your hand: add/i.test(e.card.oracle||'')));
 const nL=mlands.reduce((a,e)=>a+e.qty,0),nA=accel.reduce((a,e)=>a+e.qty,0),hyp=(K,n,k)=>{let p=0;for(let x=k;x<=Math.min(K,n);x++)p+=comb(K,x)*comb(N-K,n-x)/comb(N,n);return p};
 const screw=1-hyp(nL+nA,9,3),flood=hyp(nL,10,6);
 const colsOf=e=>{const c=e.card;if(isFetch(c)){const o=c.oracle||'',basic=/basic land/i.test(o),types=['Plains','Island','Swamp','Mountain','Forest'].filter(t=>o.includes(t)),out=new Set();for(const l of mlands)if(basic?/basic/i.test(l.card.type):types.some(t=>l.card.type.includes(t)))(l.card.prod||[]).forEach(x=>out.add(x));return out}return new Set(c.prod||[])};
 const srcBy={};for(const e of [...mlands,...accel])for(const c of colsOf(e))srcBy[c]=(srcBy[c]||0)+e.qty;
 const need=c=>Math.round(8+14*((pip[c]||0)/Math.max(1,pips)));
 const lb=`<div class="lbx"><div class="lbo"><div><b class="${screw>0.25?'warn':''}">${pct(screw)}</b><span>Mana screw</span><small>fewer than 3 mana sources by turn 3</small></div><div><b class="${flood>0.15?'warn':''}">${pct(flood)}</b><span>Mana flood</span><small>6+ lands by turn 4</small></div><div><b>${nL} + ${nA}</b><span>Lands + fast mana</span><small>dorks and 0–1 mana rocks count as sources</small></div></div>
  <div class="lbc">${cols.map(c=>{const have=srcBy[c]||0,want=need(c),ok=have>=want;return `<div class="lcol ${ok?'ok':'low'}"><i class="ms ms-${c.toLowerCase()} ms-cost"></i><b>${have}<small>/${want}</small></b><span>${pips?pct((pip[c]||0)/pips):'0%'} of symbols</span><em>${ok?(have-want?`${have-want} extra`:'enough'):`add ${want-have}`}</em></div>`}).join('')}</div></div>`;
 return `${isCmdrF(fmtOf(deck))?powerSection():''}${w.length?`<section class="sec"><h2>Deck check</h2><div class="warns">${w.map(([k,t])=>`<div class="w ${k}">${t}</div>`).join('')}</div></section>`:''}
 <section class="sec"><h2>What the deck does</h2><p class="sub">Chance to see at least one in your opening hand, by turn 3, and with a free mulligan. Click a box to show those cards.</p>${roles}</section>
 ${historyHTML()}<section class="sec" data-sec="mana"><h2>Mana</h2><div class="manag"><div><div class="lbl">Curve</div>${curve}</div><div><div class="lbl">Landbase</div>${lb}</div></div></section>
 <section class="sec"><h2>Sample hand</h2><div style="display:flex;gap:10px;margin-bottom:14px"><button class="btn sm" data-hand="playtest">Playtest</button><button class="btn sm" data-hand="new">${UI.hand.length?'New hand':'Deal a hand'}</button>${UI.hand.length?'<button class="btn sm" data-hand="draw">Draw a card</button>':''}<span class="sub" style="margin:0 0 0 auto">${(7*S.lands/N).toFixed(1)} lands in an average opening hand</span></div>${hand}</section>`}
async function useCheapest(e){try{const r=await sf('/cards/search?unique=prints&q='+enc((e.card.oracle_id?'oracleid:'+e.card.oracle_id:'!"'+e.card.name.split(' // ')[0]+'"')+' game:paper'));let best=null;
 for(const c of r.data||[])for(const[k,f]of[['usd',0],['usd_foil',1]]){const v=+c.prices?.[k];if(v&&(!best||v<best.v))best={c,f,v}}
 if(!best){toast('No prices to compare');return}e.card={...slim(best.c),oracle:e.card.oracle||slim(best.c).oracle};e.foil=!!best.f;e.card.usd=best.v;toast(`Cheapest: ${best.c.set_name}${best.f?' foil':''} · ${money(best.v)}`);change()}catch(err){toast('Couldn\'t look up prices')}}
async function openPrints(ent,onPick){const O=$('prints');let all=[],q='';const ord=(e=>e.oracle_id?'oracleid:'+e.oracle_id:'!"'+e.name.split(' // ')[0]+'"')(ent.card);
 O.innerHTML=`<div class="pbox" role="dialog" aria-label="Switch printing for ${esc(ent.card.name)}"><div class="phd"><h2>Switch printing <span>for ${esc(ent.card.name)}</span></h2><button class="btn sm ghost" data-px aria-label="Close">✕</button></div>
  <div class="plist" id="pL"><p class="sub" style="padding:20px">Loading printings…</p></div>
  <div class="pft"><label class="pfilt"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg><input id="pF" placeholder="Filter sets" aria-label="Filter printings by set"></label><span class="sub" id="pS" style="margin:0"></span><span style="flex:1"></span><button class="btn sm ghost" data-px>Cancel</button><button class="btn sm go" data-pcheap>Use cheapest</button></div></div>`;
 O.classList.add('show');
 const price=v=>v?money(+v):'—';
 const paint=()=>{const v=q.toLowerCase().trim(),L=all.filter(c=>!v||c.set_name.toLowerCase().includes(v)||c.set===v||(c.collector_number+'').includes(v));
  $('pS').textContent=`${L.length} of ${all.length} printing${all.length===1?'':'s'}`;
  $('pL').innerHTML=L.map(c=>{const nf=c.finishes?.includes('nonfoil'),fo=c.finishes?.some(f=>f!=='nonfoil'),cur=c.id===ent.card.id;
   return `<div class="prow${cur?' cur':''}"><div class="pimg${cur&&ent.foil?' foil':''}"><img loading="lazy" alt="${esc(c.set_name)}" src="${esc(img(c)||'')}"></div><div class="pinfo">
    <div class="pt"><b>${esc(c.set_name)}</b><span class="yr">${(c.released_at||'').slice(0,4)}</span>${window.TTPrints?`<button type="button" class="pdef${TTPrints.isDefault(c)?' on':''}" data-pdef="${esc(c.id)}" aria-pressed="${TTPrints.isDefault(c)}" title="${TTPrints.isDefault(c)?'Your default printing. Click to clear it':'Make this your default printing'}"><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9Z"/></svg>${TTPrints.isDefault(c)?'Default':'Make default'}</button>`:''}</div>
    <div class="pm">${setIcon(c.set,c.rarity)}<span>${esc(c.rarity[0].toUpperCase()+c.rarity.slice(1))} · ${esc(c.set.toUpperCase())} (${esc(c.collector_number)})</span></div>
    <div class="pcols">${nf?`<div class="pc"><span class="pv" title="TCGplayer market price, via Scryfall">${SRC}${price(c.prices?.usd)}</span><button class="btn sm${cur&&!ent.foil?' on':' go'}" data-pick="${esc(c.id)}" data-foil="0">${cur&&!ent.foil?'Selected':'Select'}</button></div>`:''}${fo?`<div class="pc"><span class="pv fp" title="TCGplayer market price for the foil, via Scryfall">${SRC}${FOILIC}${price(c.prices?.usd_foil||c.prices?.usd_etched)}</span><button class="btn sm fbtn${cur&&ent.foil?' on':''}" data-pick="${esc(c.id)}" data-foil="1">${FOILIC}${cur&&ent.foil?'Selected foil':'Select foil'}</button></div>`:''}</div></div></div>`}).join('')||'<p class="sub" style="padding:20px">No printing matches.</p>';hydrateSetIcons()};
 const choose=(c,foil)=>{if(onPick){O.classList.remove('show');onPick(c,foil);toast(`${c.set_name}${foil?' (foil)':''}`);return}ent.card={...slim(c),oracle:ent.card.oracle||slim(c).oracle};ent.foil=!!foil;ent.card.usd=(foil?ent.card.usdF:ent.card.usdN)||ent.card.usdN||ent.card.usdF;saveSoon();O.classList.remove('show');change();toast(`${c.set_name}${foil?' (foil)':''}`)};
 O.oninput=e=>{if(e.target.id==='pF'){q=e.target.value;paint()}};
 O.onclick=e=>{const t=e.target;if(t===O||t.closest('[data-px]')){O.classList.remove('show');return}
  const pd=t.closest('[data-pdef]');if(pd&&window.TTPrints){const c=all.find(x=>x.id===pd.dataset.pdef);if(c){if(TTPrints.isDefault(c)){TTPrints.clear(c.name);toast('Default printing cleared')}else{TTPrints.set(c.name,c.id,false);toast(`${c.set_name} is now your default for ${c.name.split(' // ')[0]}`)}paint();if(typeof render==='function'&&!onPick)render()}return}
  const pk=t.closest('[data-pick]');if(pk){choose(all.find(x=>x.id===pk.dataset.pick),pk.dataset.foil==='1');return}
  if(t.closest('[data-pcheap]')){let best=null;for(const c of all){for(const[k,f]of[['usd',0],['usd_foil',1],['usd_etched',1]]){const v=+c.prices?.[k];if(v&&(!best||v<best.v))best={c,f,v}}}if(best)choose(best.c,best.f);else toast('No prices to compare')}};
 try{let url='/cards/search?q='+encodeURIComponent(ord+' game:paper')+'&unique=prints&include_extras=true&order=released&dir=desc';
  for(let k=0;k<6&&url;k++){const r=await sf(url);all=all.concat(r.data||[]);url=r.has_more?r.next_page.replace(API,''):null;if(url)await sleep(110)}
  if(!all.length)throw new Error('No printings found');paint();$('pF').focus({preventScroll:true});$('pL').querySelector('.cur')?.scrollIntoView({block:'center'})}
 catch(err){$('pL').innerHTML=`<p class="sub" style="padding:20px">${esc(err.message||'Could not load printings')}</p>`}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('prints').classList.contains('show'))$('prints').classList.remove('show')});
TTDecks.ready.then(route);
document.addEventListener('tt-decks-changed',e=>{if(e.detail&&e.detail.kind==='changed'&&!deck&&!UI.pub&&!document.querySelector('.modal.show,.sheet.show'))library()});


async function useDefaults(){const P=window.TTPrints;if(!P||!deck)return;const es=deck.cards.filter(e=>e.card);let n=0,r=0;
 const put=(e,c,foil)=>{e.card={...slim(c),oracle:e.card.oracle||slim(c).oracle};e.foil=!!foil&&(c.finishes||[]).some(f=>f!=='nonfoil');e.card.usd=(e.foil?e.card.usdF:e.card.usdN)||e.card.usdN||e.card.usdF};
 const want=es.filter(e=>{const p=P.get(e.card.name);return p&&(p.id!==e.card.id||!!p.foil!==!!e.foil)});
 if(want.length){toast('Switching to your default printings…');const got={},ids=[...new Set(want.map(e=>P.get(e.card.name).id))];
  for(let s=0;s<ids.length;s+=75){(await sfIds(ids.slice(s,s+75))).forEach(c=>got[c.id]=c);await sleep(110)}
  want.forEach(e=>{const p=P.get(e.card.name),c=got[p.id];if(c){put(e,c,p.foil);n++}})}
 const rule=P.prefer(),rest=rule?es.filter(e=>!P.get(e.card.name)):[];
 if(rest.length){toast(`Applying "${P.rules[P.rule()]}" to ${rest.length} more card${rest.length===1?'':'s'}…`);
  for(const e of rest){try{const res=await sf('/cards/search?unique=cards&q='+encodeURIComponent('!"'+e.card.name.split(' // ')[0]+'" '+rule));const c=res&&res.data&&res.data[0];if(c&&c.id!==e.card.id){put(e,c,false);r++}}catch(err){}await sleep(110)}}
 if(n+r)change();
 toast(n+r?`Switched ${n+r} card${n+r===1?'':'s'}${r?`: ${n} to your defaults, ${r} by your rule`:' to your default printings'}`:'Every card already uses your default printings')}
async function openDefaults(){const P=window.TTPrints,O=$('prints');if(!P||!O)return;let L=P.list();
 const head=()=>`${L.length} card${L.length===1?'':'s'}`;
 O.innerHTML=`<div class="pbox" role="dialog" aria-label="Default printings"><div class="phd"><h2>Default printings <span id="dfN">${head()}</span></h2><button class="btn sm ghost" data-px aria-label="Close">✕</button></div>
  <div class="hfil"><label class="dfrule">Cards with no default <select class="sel" id="dfRule">${Object.entries(P.rules).map(([k,v])=>`<option value="${k}"${P.rule()===k?' selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="plist" id="dfL"><p class="sub" style="padding:20px">${L.length?'Loading…':'No defaults yet. Open a card\'s menu and choose Set as default printing, or use the star in Switch printing.'}</p></div>
  ${deck&&!UI.pub?'<div class="pft"><span style="flex:1"></span><button class="btn sm go" data-dfuse>Use them in this deck</button></div>':''}</div>`;
 O.classList.add('show');if(typeof upgradeSelects==='function')upgradeSelects(O);
 O.onclick=e=>{const t=e.target;if(t===O||t.closest('[data-px]')){O.classList.remove('show');return}
  if(t.closest('[data-dfuse]')){O.classList.remove('show');useDefaults();return}
  const cl=t.closest('[data-dfclear]');if(cl){P.clear(cl.dataset.dfclear);L=P.list();cl.closest('.dfrow').remove();$('dfN').textContent=head();if(!L.length)$('dfL').innerHTML='<p class="sub" style="padding:20px">No defaults left.</p>';return}};
 O.onchange=e=>{if(e.target.id==='dfRule'){P.setRule(e.target.value);toast(e.target.value?`New cards use: ${P.rules[e.target.value]}`:'New cards use Scryfall\u2019s pick')}};
 if(!L.length)return;
 const got={};try{const ids=L.map(x=>x.id);for(let s=0;s<ids.length;s+=75){(await sfIds(ids.slice(s,s+75))).forEach(c=>got[c.id]=c);if(s+75<ids.length)await sleep(110)}}catch(err){}
 const rows=L.map(x=>({x,c:got[x.id]})).sort((a,b)=>(a.c?a.c.name:a.x.key).localeCompare(b.c?b.c.name:b.x.key));
 $('dfL').innerHTML=rows.map(({x,c})=>`<div class="dfrow"><div class="pimg${x.foil?' foil':''}">${c?`<img loading="lazy" alt="${esc(c.name)}" src="${esc(img(c,'small')||img(c)||'')}">`:''}</div><div class="dfinfo"><b>${esc(c?c.name.split(' // ')[0]:x.key)}</b><small>${c?`${esc(c.set_name)} · ${esc(c.set.toUpperCase())} (${esc(c.collector_number)})`:'Printing not found'}${x.foil?' · Foil':''}</small></div><button class="btn sm ghost" data-dfclear="${esc(c?c.name:x.key)}">Clear</button></div>`).join('')}
