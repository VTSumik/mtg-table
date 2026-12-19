'use strict';
const VIS={public:{n:'Public',d:'Shown on your profile for everyone.',ic:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'},
 unlisted:{n:'Unlisted',d:'Not on your profile, but you can still share its link.',ic:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>'},
 private:{n:'Private',d:'Only you can see this deck.',ic:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'}};
const visOf=d=>VIS[d.vis]?d.vis:d.pub===false?'private':'public';
function setVis(d,k){d.vis=k;d.pub=k==='public'}
const tileBr=d=>{if(isAG(d))return 0;const nx=isNx(d),own=+(nx?d.nbracket:d.bracket)||0,pw=typeof pwFresh==='function'&&pwFresh(d)?d.pw:null,calc=pw?Math.max(+(nx?pw.nb:pw.b)||0,+(nx?pw.nf:pw.f)||0):0;return Math.max(own,calc)||0};
const BRKICO='<svg class="brk-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20 6v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3.5z"/><path d="M9 12.2 12 9.5l3 2.7" stroke-linecap="round"/></svg>';
const FOLDIC='<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2.5h7A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/></svg>';
const STAR=on=>`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>`;
const DOTS='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="5.5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="18.5" r="2"/></svg>';
const LIBK='tt.lib';
const LIB=(()=>{let s={};try{s=JSON.parse(localStorage.getItem(LIBK)||'{}')}catch{}return{q:'',folder:'',f:{},sort:s.sort||'recent',dir:s.dir||(s.sort&&s.sort!=='recent'?'asc':'desc'),view:s.view||'cards'}})();
const saveLib=()=>{try{localStorage.setItem(LIBK,JSON.stringify({sort:LIB.sort,dir:LIB.dir,view:LIB.view}))}catch{}
 if(typeof saveLibPrefs==='function'){const cur=(LPV().sort)||{};if(cur.s!==LIB.sort||cur.d!==LIB.dir)saveLibPrefs(v=>{v.sort={s:LIB.sort,d:LIB.dir}})}};
function folderList(all){let f=[];try{f=JSON.parse(localStorage.getItem('tt.folders')||'[]')}catch{}return[...new Set([...f,...all.map(d=>d.folder).filter(Boolean)])].sort((a,b)=>a.localeCompare(b))}
function saveFolders(f){try{localStorage.setItem('tt.folders',JSON.stringify([...new Set(f)]))}catch{}}
const dCmdr=d=>d.cards.filter(e=>e.section==='cmdr'&&e.card);
const dCI=d=>[...new Set(dCmdr(d).flatMap(e=>e.card.ci))];
const dCount=d=>d.cards.filter(e=>e.section==='main'||e.section==='cmdr').reduce((a,e)=>a+e.qty,0);
const dPrice=d=>d.cards.filter(e=>e.section==='main'||e.section==='cmdr').reduce((a,e)=>a+(e.card?.usd||0)*e.qty,0);
const dArt=d=>d.art||dCmdr(d)[0]?.card.art||'';
const pipsOf=cs=>[...'WUBRG'].filter(c=>cs.includes(c)).map(c=>`<i class="ms ms-${c.toLowerCase()} ms-cost"></i>`).join('');
function ago(t){if(!t)return'';const s=(Date.now()-t)/1000,rt=new Intl.RelativeTimeFormat(undefined,{numeric:'auto'});
 for(const[u,n]of[['year',31536e3],['month',2592e3],['week',604800],['day',86400],['hour',3600],['minute',60]])if(s>=n)return rt.format(-Math.floor(s/n),u);return'just now'}
const fActive=()=>Object.entries(LIB.f).some(([k,v])=>!['brop','colm'].includes(k)&&v&&(!Array.isArray(v)||v.length));
function libList(all){const q=LIB.q.toLowerCase().trim(),F=LIB.f,wide=!!q||fActive();
 let L=all.filter(d=>{if(!wide&&(d.folder||'')!==LIB.folder)return false;if(wide&&LIB.folder&&d.folder!==LIB.folder)return false;
  const cm=dCmdr(d).map(e=>e.card.name).join(' ');
  if(q&&!(d.name+' '+cm+' '+(d.themes||[]).join(' ')+' '+labsOf(d).map(l=>l.n).join(' ')).toLowerCase().includes(q))return false;
  if(F.label&&!labsOf(d).some(l=>l.n.toLowerCase()===F.label))return false;
  if(F.name&&!d.name.toLowerCase().includes(F.name.toLowerCase()))return false;
  if(F.cmdr&&!cm.toLowerCase().includes(F.cmdr.toLowerCase()))return false;
  if(F.theme&&!(d.themes||[]).includes(F.theme))return false;
  if(F.vis&&visOf(d)!==F.vis)return false;
  if(F.fav&&!d.fav)return false;
  if(F.fmt&&fmtOf(d)!==(F.fmt==='none'?'':F.fmt))return false;
  if(F.br){const b=tileBr(d),v=+F.br;if(F.brop==='<='?!(b&&b<=v):F.brop==='>='?!(b>=v):b!==v)return false}
  if(F.cols&&F.cols.length){const ci=dCI(d);if(F.colm==='exact'?F.cols.length!==ci.length||F.cols.some(c=>!ci.includes(c)):F.colm==='within'?ci.some(c=>!F.cols.includes(c)):F.cols.some(c=>!ci.includes(c)))return false}
  return true});
 return libListBase(L)}
function libListBase(L){const ci=d=>dCI(d).map(c=>'WUBRG'.indexOf(c)).sort().join('');
 const by={name:(a,b)=>a.name.localeCompare(b.name),colour:(a,b)=>ci(a).length-ci(b).length||ci(a).localeCompare(ci(b)),bracket:(a,b)=>tileBr(a)-tileBr(b),recent:(a,b)=>(a.at||0)-(b.at||0),price:(a,b)=>dPrice(a)-dPrice(b),cards:(a,b)=>dCount(a)-dCount(b)};
 const out=LIB.sort==='custom'?L.slice().sort(cmpDeckOrd):(()=>{const f=by[LIB.sort]||by.recent,s=LIB.dir==='desc'?-1:1;return L.slice().sort((a,b)=>s*f(a,b)||a.name.localeCompare(b.name))})();
 return LIB.sort!=='custom'?[...out.filter(d=>d.pin),...out.filter(d=>!d.pin)]:out}
const SORTN={custom:'your order',name:'name',colour:'color',bracket:'bracket',recent:'last update',price:'price',cards:'card count'};
function deckTile(d,big,live,ar){const v=visOf(d),tv=deckTint(d),cm=dCmdr(d),fo=isFoil(d),labs=labsOf(d),cmName=cm.map(e=>e.card.name).join(' & ');
 const cls=['dk2',d.fav?'fav':'',fo?'foiled':'',tv?'tinted':'',big?'pin':''].filter(Boolean).join(' '),tag=live?'div':'a';
 return `<div class="${cls}${ar?' ai':''}" data-did="${esc(d.id)}"${ar?` data-k="${esc(ar.k)}" tabindex="0" aria-label="${esc(d.name)}, number ${ar.n}. Use arrow keys to move"`:''}${tv?` style="--tc:${tv.tc};--tg:${tv.tg}"`:''}><${tag} class="dk2a"${live?'':` href="#d=${encodeURIComponent(d.id)}" aria-label="${esc(d.name)}"`}>${deckArtHTML(d)}${tv?'<div class="tint"></div>':''}${fo?'<div class="fl"></div><div class="glint"></div>':''}${big?`<span class="pinned ptag">${PINIC}Pinned</span>`:''}
  <div class="dtop">${big?`<span class="pinned">${PINIC}Pinned</span>`:''}${d.primer?'<span class="pbadge">Primer</span>':''}<b>${esc(d.name)}</b>${big&&cmName&&cmName!==d.name?`<span class="cm">${esc(cmName)}</span>`:''}${labs.length?`<div class="labels">${labs.map(labHTML).join('')}</div>`:''}</div>
  <div class="bot"><span class="pips">${pipsOf(dCI(d))}</span>${!isCmdrF(fmtOf(d))?`<span class="brk ftag">${esc(fmtOf(d)?DFMT[fmtOf(d)].n:'No format')}</span>`:''}${isAG(d)?'<span class="brk ftag" title="Noctem Anything Goes">Anything Goes</span>':''}${isCmdrF(fmtOf(d))&&tileBr(d)?`<span class="brk" title="Bracket ${tileBr(d)}">${BRKICO}${tileBr(d)}</span>`:''}${v!=='public'?`<span class="vtag">${VIS[v].ic}${VIS[v].n}</span>`:''}<span class="when">${esc(ago(d.at))}</span></div></${tag}>${tv?'<div class="ring"></div>':''}
  ${ar?arrChips(ar,d.name):live?'':`<button class="fv" data-lfav="${esc(d.id)}" aria-label="${d.fav?'Remove from favorites':'Add to favorites'}" title="${d.fav?'Favorite':'Add to favorites'}">${STAR(d.fav)}</button>
  <button class="dots" data-lmenu="${esc(d.id)}" aria-label="Options for ${esc(d.name)}">${DOTS}</button>`}</div>`}
function folderTile(f,ds,live,ar){const L=folderLook(f),c=toneHex(L.tint),one=L.cover&&L.cover!=='mosaic',arts=ds.slice(0,3).map(dArt);
 const mos=one?`<span class="mos one"><i data-u="${esc(L.cover)}" style="${bgAt(L,L.cover)}"></i></span>`:`<span class="mos">${[0,1,2].map(k=>`<i style="${arts[k]?`background-image:url('${esc(arts[k])}')`:''}"></i>`).join('')}</span>`;
 const inner=`${mos}<span class="fn">${FOLDIC}<b>${esc(f)}</b><small>${ds.length} deck${ds.length===1?'':'s'}</small></span>`;
 return `<div class="fd2w${c?' tinted':''}${ar?' ai':''}"${ar?` data-k="${esc(ar.k)}" tabindex="0" aria-label="Folder ${esc(f)}, number ${ar.n}. Use arrow keys to move"`:''}${c?` style="--fc:${c}"`:''}>${ar?`<div class="fd2">${inner}</div>${arrChips(ar,'folder '+f)}`:live?`<div class="fd2">${inner}</div>`:`<button class="fd2" data-lfolder="${esc(f)}">${inner}</button><button class="dots" data-lfmenu="${esc(f)}" aria-label="Options for folder ${esc(f)}">${DOTS}</button>`}</div>`}
function deckRow(d){const v=visOf(d);
 return `<div class="lr"><button class="fv${d.fav?' on':''}" data-lfav="${esc(d.id)}" aria-label="${d.fav?'Remove from favorites':'Add to favorites'}">${STAR(d.fav)}</button>
  <a class="nm" href="#d=${encodeURIComponent(d.id)}">${d.pin?`<span class="lpin" title="Pinned">${PINIC}</span>`:''}${esc(d.name)}${v!=='public'?`<span class="vtag">${VIS[v].n}</span>`:''}${d.primer?'<span class="vtag pr">Primer</span>':''}${labsOf(d).map(l=>`<span class="vtag lt"><i class="ldot" style="background:${labTone(l)}"></i>${esc(l.n)}</span>`).join('')}</a>
  <span class="pips">${pipsOf(dCI(d))}</span><span class="c-br">${!isCmdrF(fmtOf(d))?`<span class="brk ftag">${esc(fmtOf(d)?DFMT[fmtOf(d)].n:'No format')}</span>`:isAG(d)?'<span class="brk ftag" title="Noctem Anything Goes">Anything Goes</span>':tileBr(d)?`<span class="brk" title="Bracket ${tileBr(d)}">${BRKICO}${tileBr(d)}</span>`:'—'}</span><span class="c-n mono">${dCount(d)}</span><span class="c-t">${esc(ago(d.at))}</span>
  <button class="dots" data-lmenu="${esc(d.id)}" aria-label="Options for ${esc(d.name)}">${DOTS}</button></div>`}
function folderRow(f,ds){const t=Math.max(0,...ds.map(d=>d.at||0));
 return `<div class="lr fr"><span class="fic">${FOLDIC}</span><button class="nm" data-lfolder="${esc(f)}">${esc(f)} <small>(${ds.length})</small></button><span></span><span></span><span></span><span class="c-t">${t?esc(ago(t)):''}</span><button class="dots" data-lfmenu="${esc(f)}" aria-label="Options for folder ${esc(f)}">${DOTS}</button></div>`}
function library(){document.title='Decks · Noctem Tabletop';const all=load(),folders=folderList(all);
 if(LIB.folder&&!folders.includes(LIB.folder))LIB.folder='';
 const L=libList(all),wide=!!LIB.q.trim()||fActive(),showF=!LIB.folder&&!wide?folders:[],inF=f=>all.filter(d=>d.folder===f).sort((a,b)=>(b.at||0)-(a.at||0));
 const sortMenu=`<details class="more lsort"><summary class="btn sm ghost"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/></svg>Sort</summary><div class="menu"><div class="mh">Sort by</div>${Object.entries({custom:'Your order',name:'Name',colour:'Color',bracket:'Bracket',recent:'Recently updated',price:'Price',cards:'Card count'}).map(([k,n])=>`<label><input type="radio" name="lsort" value="${k}"${LIB.sort===k?' checked':''}> ${n}</label>`).join('')}<hr><div class="mh">Direction</div>${[['asc','Ascending'],['desc','Descending']].map(([k,n])=>`<label><input type="radio" name="ldir" value="${k}"${LIB.dir===k?' checked':''}> ${n}</label>`).join('')}</div></details>`;
 const arr=!!LIB.arr&&!wide;document.body.classList.toggle('arr',arr);
 const nF=Object.entries(LIB.f).filter(([k,v])=>v&&(!Array.isArray(v)||v.length)&&!['brop','colm'].includes(k)).length;
 const items=LIB.view==='list'
  ?`<div class="ltab"><div class="lr lh"><span></span><span>Name</span><span>Colors</span><span class="c-br">Bracket</span><span class="c-n">Cards</span><span class="c-t">Updated</span><span></span></div>${showF.map(f=>folderRow(f,inF(f))).join('')+L.map(deckRow).join('')}</div>`
  :!LIB.folder&&!wide?secCards(L,showF,inF)
  :`${showF.length?`<div class="fgrid">${showF.map(f=>folderTile(f,inF(f))).join('')}</div>`:''}<div class="decks2${LIB.sort==='custom'?' ordered':''}">${L.map(d=>deckTile(d,!!d.pin&&!wide&&L.length>1)).join('')}</div>`;
 const LBL=allLabels(all),lbar=LBL.length?`<div class="labelbar" role="group" aria-label="Labels"><span>Labels</span><button class="lf" type="button" data-llab="" aria-pressed="${!LIB.f.label}">All <b>${all.length}</b></button>${LBL.map(l=>`<button class="lf" type="button" data-llab="${esc(l.n.toLowerCase())}" aria-pressed="${LIB.f.label===l.n.toLowerCase()}"><i class="ldot" style="background:${labTone(l)}"></i>${esc(l.n)} <b>${l.c}</b></button>`).join('')}</div>`:'';
 $('app').innerHTML=`<div class="wrap"><div class="libhead"><div style="flex:1">${LIB.folder?`<button class="crumb" data-lfolder="">${'<svg class="arw al" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'}All decks</button>`:`<div class="lbl">Your decks · ${all.length}</div>`}<h1>${LIB.folder?`<span class="fh">${FOLDIC}</span>${esc(LIB.folder)}`:'Decks'}</h1></div>
  <div class="lacts"><button class="btn" id="mkEmpty">New deck</button><button class="btn" id="mkNew">Import a list</button>${LIB.folder?`<button class="btn ghost" data-lfmenu="${esc(LIB.folder)}">Folder options</button>`:`<button class="btn ghost" id="mkFolder">${FOLDIC}New folder</button>`}</div></div>
  <div class="newbox${all.length?'':' show'}" id="newbox"><div class="lbl" style="margin-bottom:8px">Paste a deck link or a decklist</div>
  <textarea id="paste" spellcheck="false" placeholder="https://moxfield.com/decks/…&#10;&#10;or a list:&#10;1 Sol Ring&#10;1 Demonic Tutor&#10;...&#10;&#10;1 Witherbloom, the Balancer"></textarea>
  <p style="color:var(--mute);font-size:13px;margin:8px 0 12px">Paste a Moxfield or Archidekt deck link to import it straight in. Exported lists from Moxfield, Archidekt and MTG Arena work too: the commander is the line under a "Commander" heading, or the last short block after a blank line.</p>
  <div style="display:flex;gap:10px"><button class="btn go" id="imp">Import</button><button class="btn ghost" id="impX">Cancel</button></div><div class="prog" id="prog"><i></i></div></div>
  ${all.length?`<div class="libtools"><label class="search"><input id="libQ" placeholder="Search decks: name, commander or theme" value="${esc(LIB.q)}" aria-label="Search your decks"${arr?' disabled':''}></label>
   <button class="btn sm ghost${nF?' on':''}" id="libF"${arr?' disabled':''}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filters${nF?` · ${nF}`:''}</button>${sortMenu}
   <button class="btn sm ghost${arr?' on':''}" id="arrBtn" type="button" aria-pressed="${arr}"${wide?' disabled title="Clear search and filters to arrange"':''}><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>Arrange</button>
   <div class="seg lview" role="group" aria-label="Library view">${[['cards','Cards'],['list','List']].map(([k,n])=>`<button data-lview="${k}" class="${LIB.view===k?'on':''}" aria-pressed="${LIB.view===k}">${n}</button>`).join('')}</div></div>
   ${arr?arrHTML():`${lbar}<p class="lsum">Showing ${L.length} of ${LIB.folder?inF(LIB.folder).length:all.length} decks${showF.length?` and ${showF.length} folder${showF.length===1?'':'s'}`:''}, ${LIB.sort==='custom'?'in your order':`sorted by ${SORTN[LIB.sort]} ${LIB.dir==='asc'?'ascending':'descending'}`}.${nF||LIB.q?' <button data-lclear>Clear search and filters</button>':''}</p>
   ${L.length||showF.length?items:`<div class="empty">${wide?'No decks match.':LIB.folder?'This folder is empty. Move decks here from their ⋮ menu.':'No decks outside folders.'}</div>`}`}`
  :`<div class="empty">No decks yet. Paste a list above, or start an empty deck and search for cards.</div>`}</div>`;
 $('mkNew').onclick=()=>{$('newbox').classList.add('show');$('paste').focus()};
 const lq=$('libQ');if(lq){lq.oninput=()=>{LIB.q=lq.value;const p=lq.selectionStart;library();const n=$('libQ');n.focus();n.setSelectionRange(p,p)};$('libF').onclick=libFilters}
 if($('mkFolder'))$('mkFolder').onclick=()=>folderNew().then(f=>{if(f){LIB.folder=f;library()}});
 $('impX').onclick=()=>$('newbox').classList.remove('show');
 $('mkEmpty').onclick=e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();LCTX={newDeck:1};
  lctxShow(r.right,r.bottom+6,`<div class="cxh"><b>New deck</b><small>Which format?</small></div>${Object.entries(DFMT).map(([k,o])=>`<button role="menuitem" data-li="new:${k}">${o.n}</button>`).join('')}`)};
 $('imp').onclick=async()=>{const lk=($('paste').value.match(/https?:\/\/[^\s]+/)||[])[0];let items,srcName='';
  if(lk&&/^https?:\/\/(www\.)?(moxfield\.com\/decks\/|archidekt\.com\/(api\/)?decks\/\d)/i.test(lk)){const b=$('imp');b.disabled=true;b.textContent='Fetching deck…';
   try{const r=await TTAccount.api('GET','/import?url='+encodeURIComponent(lk));items=(r.items||[]).map(i=>({qty:i.qty,name:i.name,set:i.set||null,num:i.num||null,section:i.section,foil:!!i.foil,tags:[],gtags:[]}));srcName=r.name||''}
   catch(err){toast(err.status?err.message:'Couldn’t reach the server. Check your connection, or paste the list instead.');b.disabled=false;b.textContent='Import';return}
   b.disabled=false;b.textContent='Import'}
  else if(lk){toast(/tappedout|deckstats|mtggoldfish|scryfall|edhrec/i.test(lk)?'Links from that site can’t be imported yet. Open the deck there, export the card list, and paste it here.':'Paste a Moxfield or Archidekt link, or the card list.');return}
  else items=parse($('paste').value).filter(i=>i.name);
  if(!items||!items.length){toast('Paste a list first');return}
  const b=$('imp'),pg=$('prog'),bar=pg.firstElementChild;b.disabled=true;b.textContent='Looking up cards…';pg.style.display='block';bar.style.width='2%';
  try{const cards=await resolve(items,p=>bar.style.width=Math.round(p*100)+'%');cards.forEach(e=>{if(e.section==='cmdr-guess')e.section=e.card&&canLead(e.card)?'cmdr':'main'});
   const cm=cards.find(e=>e.section==='cmdr'&&e.card),d={id:'d'+Date.now(),name:srcName||(cm?cm.card.name.split(',')[0]:'New deck'),cards,at:Date.now(),folder:LIB.folder||undefined};
   const all=load();all.unshift(d);if(!store(all)){toast('This browser is out of storage space, so the deck could not be saved');return}location.hash='d='+d.id}
  catch(err){toast(err.message||'Lookup failed');b.disabled=false;b.textContent='Import';pg.style.display='none'}}}
document.addEventListener('change',e=>{if(deck)return;const r=e.target.closest('input[name=lsort],input[name=ldir]');if(!r)return;
 if(r.name==='lsort'){LIB.sort=r.value;LIB.dir=r.value==='recent'||r.value==='price'||r.value==='bracket'?'desc':'asc'}else LIB.dir=r.value;saveLib();library()});
document.addEventListener('click',e=>{if(deck)return;const t=e.target;
 const v=t.closest('[data-lview]');if(v){LIB.view=v.dataset.lview;saveLib();library();return}
 if(t.closest('[data-lclear]')){LIB.q='';LIB.f={};library();return}
 const ll=t.closest('[data-llab]');if(ll){LIB.f.label=ll.dataset.llab||'';library();return}
 const fv=t.closest('[data-lfav]');if(fv){e.preventDefault();const all=load(),d=all.find(x=>x.id===fv.dataset.lfav);if(d){d.fav=!d.fav;delete d.foil;d.lt=Date.now();store(all);library()}return}
 const fo=t.closest('[data-lfolder]');if(fo){LIB.folder=fo.dataset.lfolder;LIB.q='';scrollTo(0,0);library();return}
 const dm=t.closest('[data-lmenu]');if(dm){e.preventDefault();const r=dm.getBoundingClientRect();libMenu(r.right,r.bottom+4,dm.dataset.lmenu);return}
 const fm=t.closest('[data-lfmenu]');if(fm){e.preventDefault();const r=fm.getBoundingClientRect();folderMenu(r.right,r.bottom+4,fm.dataset.lfmenu);return}
 const li=t.closest('#lctx [data-li]');if(li){libAct(li.dataset.li);return}
 if(!t.closest('#lctx'))$('lctx')?.classList.remove('show')});
addEventListener('scroll',()=>{if(!deck)$('lctx')?.classList.remove('show')},{passive:true});
let LCTX=null;
function lctxShow(x,y,html){let M=$('lctx');if(!M){M=document.createElement('div');M.id='lctx';M.className='ctx';M.setAttribute('role','menu');document.body.appendChild(M)}
 M.innerHTML=html;M.classList.add('show');const r=M.getBoundingClientRect();M.style.left=Math.max(8,Math.min(x-r.width,innerWidth-r.width-8))+'px';M.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px'}
function libMenu(x,y,id){const d=load().find(z=>z.id===id);if(!d)return;LCTX={id};const v=visOf(d),it=(k,l,c='')=>`<button role="menuitem" data-li="${k}"${c?` class="${c}"`:''}>${l}</button>`;
 lctxShow(x,y,`<div class="cxh"><b>${esc(d.name)}</b><small>${esc(isCmdrF(fmtOf(d))?(dCmdr(d).map(e=>e.card.name).join(' & ')||'No commander'):(fmtOf(d)?DFMT[fmtOf(d)].n:'No format set'))}</small></div>${it('open','Open')}${it('look','Customize tile')}${it('fav',d.fav?'Remove from favorites':'Add to favorites')}<hr>
  ${Object.entries(VIS).map(([k,o])=>it('vis:'+k,`${o.ic} ${o.n}${k===v?' <span class="keys">✓</span>':''}`)).join('')}<hr>${it('move',d.folder?'Move to another folder':'Move to folder')}${d.folder?it('unfile','Take out of “'+esc(d.folder)+'”'):''}${it('dup','Duplicate')}<hr>${it('del','Delete deck','red')}`)}
function folderMenu(x,y,f){LCTX={folder:f};const it=(k,l,c='')=>`<button role="menuitem" data-li="${k}"${c?` class="${c}"`:''}>${l}</button>`;
 lctxShow(x,y,`<div class="cxh"><b>${esc(f)}</b><small>Folder</small></div>${it('fopen','Open')}${it('flook','Customize folder')}${it('frename','Rename')}${it('fdel','Delete folder (keeps the decks)','red')}`)}
async function libAct(k){const m=LCTX;$('lctx')?.classList.remove('show');if(!m)return;if(m.sec!=null){secAct(k,m.sec);return}const all=load();
 if(m.newDeck){const f=k.slice(4);if(!DFMT[f])return;const d={id:'d'+Date.now(),name:'New '+DFMT[f].n+' deck',format:f,cards:[],at:Date.now(),folder:LIB.folder||undefined};all.unshift(d);store(all);location.hash='d='+d.id;return}
 if(m.folder!=null){const f=m.folder;
  if(k==='fopen'){LIB.folder=f;library();return}
  if(k==='flook'){lkOpen('folder',f);return}
  if(k==='frename'){const n=await askName('Rename folder','Folder name',f);if(!n||n===f)return;if(folderList(all).includes(n)){toast('There is already a folder called '+n);return}
   all.forEach(d=>{if(d.folder===f){d.folder=n;d.at=Date.now()}});store(all);saveFolders(folderList([]).map(x=>x===f?n:x));renameFolderLook(f,n);if(LIB.folder===f)LIB.folder=n;library();return}
  if(k==='fdel'){if(!await askConfirm(`Delete the folder "${f}"? Its decks move back to the main list.`,'Delete folder',1))return;all.forEach(d=>{if(d.folder===f){delete d.folder;d.at=Date.now()}});store(all);saveFolders(folderList([]).filter(x=>x!==f));dropFolderLook(f);if(LIB.folder===f)LIB.folder='';library();return}
  return}
 const d=all.find(z=>z.id===m.id);if(!d)return;
 if(k==='open'){location.hash='d='+encodeURIComponent(d.id);return}
 if(k==='look'){lkOpen('deck',d.id);return}
 if(k==='fav'){d.fav=!d.fav;delete d.foil;d.lt=Date.now()}
 else if(k.startsWith('vis:')){setVis(d,k.slice(4));d.at=Date.now();toast(VIS[d.vis].n)}
 else if(k==='move'){const f=await pickFolder(d.folder);if(f===null)return;if(f)d.folder=f;else delete d.folder;d.at=Date.now();toast(f?'Moved to '+f:'Taken out of the folder')}
 else if(k==='unfile'){delete d.folder;d.at=Date.now()}
 else if(k==='dup'){const nd={...JSON.parse(JSON.stringify(d)),id:'d'+Date.now(),name:d.name+' (copy)',at:Date.now()};['hist','hstart','created'].forEach(x=>delete nd[x]);all.unshift(nd)}
 else if(k==='del'){if(!await askConfirm(`Delete "${d.name}"? This can't be undone.`,'Delete deck',1))return;store(all.filter(z=>z.id!==d.id));library();return}
 store(all);library()}
function askName(title,label,val){return new Promise(res=>{let O=$('askn');if(!O){O=document.createElement('div');O.id='askn';O.className='ovl';document.body.appendChild(O)}
 O.innerHTML=`<div class="dlg" role="dialog" aria-label="${esc(title)}"><div class="dh"><b>${esc(title)}</b><button class="btn sm ghost" data-ax aria-label="Close">✕</button></div><input class="tagin" id="asknI" maxlength="40" aria-label="${esc(label)}" placeholder="${esc(label)}"><div class="df"><span></span><span><button class="btn ghost" data-ax>Cancel</button> <button class="btn go" data-ok>Save</button></span></div></div>`;
 O.classList.add('show');const i=$('asknI');i.value=val||'';i.focus();i.select();
 const done=v=>{O.classList.remove('show');res(v==null?null:String(v).trim().replace(/\s+/g,' ').slice(0,40)||null)};
 O.onclick=e=>{if(e.target===O||e.target.closest('[data-ax]'))done(null);else if(e.target.closest('[data-ok]'))done(i.value)};
 i.onkeydown=e=>{if(e.key==='Enter')done(i.value);if(e.key==='Escape')done(null)}})}
function askConfirm(msg,ok,danger){return new Promise(res=>{let O=$('askc');if(!O){O=document.createElement('div');O.id='askc';O.className='ovl';document.body.appendChild(O)}
 O.innerHTML=`<div class="dlg cfm" role="alertdialog" aria-label="Confirm"><p class="cfmt">${esc(msg)}</p><div class="df"><span></span><span><button class="btn ghost" data-no>Cancel</button> <button class="btn${danger?' danger':' go'}" data-yes>${esc(ok||'OK')}</button></span></div></div>`;
 O.classList.add('show');const done=v=>{O.classList.remove('show');O.onclick=O.onkeydown=null;res(v)};
 O.onclick=e=>{if(e.target===O||e.target.closest('[data-no]'))done(false);else if(e.target.closest('[data-yes]'))done(true)};
 O.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();done(false)}};O.querySelector('[data-yes]').focus()})}
async function folderNew(){const n=await askName('New folder','Folder name');if(!n)return null;const f=folderList(load());if(!f.includes(n))saveFolders([...f,n]);return n}
function pickFolder(cur){return new Promise(res=>{let O=$('pickf');if(!O){O=document.createElement('div');O.id='pickf';O.className='ovl';document.body.appendChild(O)}
 const fs=folderList(load());
 O.innerHTML=`<div class="dlg" role="dialog" aria-label="Move to folder"><div class="dh"><b>Move to folder</b><button class="btn sm ghost" data-px aria-label="Close">✕</button></div><div class="thl">
  <label><input type="radio" name="pf" value=""${!cur?' checked':''}> No folder</label>${fs.map(f=>`<label><input type="radio" name="pf" value="${esc(f)}"${cur===f?' checked':''}> ${FOLDIC} ${esc(f)}</label>`).join('')}</div>
  <div class="tagadd" style="margin-top:10px"><input class="tagin" id="pfNew" maxlength="40" placeholder="Or a new folder…" aria-label="New folder name"></div>
  <div class="df"><span></span><span><button class="btn ghost" data-px>Cancel</button> <button class="btn go" data-pok>Move</button></span></div></div>`;
 O.classList.add('show');
 const done=v=>{O.classList.remove('show');res(v)};
 O.onclick=e=>{if(e.target===O||e.target.closest('[data-px]')){done(null);return}if(!e.target.closest('[data-pok]'))return;
  const nw=$('pfNew').value.trim().replace(/\s+/g,' ').slice(0,40);if(nw){saveFolders([...folderList(load()),nw]);done(nw);return}
  done(O.querySelector('input[name=pf]:checked')?.value||'')};
 $('pfNew').onkeydown=e=>{if(e.key==='Enter')O.querySelector('[data-pok]').click()}})}
function libFilters(){let O=$('lfil');if(!O){O=document.createElement('div');O.id='lfil';O.className='ovl';document.body.appendChild(O)}const F=LIB.f;
 const cks=`<div class="cks">${'WUBRG'.split('').map(c=>`<label class="ctog" title="${COL[c]}"><input type="checkbox" data-lc="${c}"${(F.cols||[]).includes(c)?' checked':''} aria-label="${COL[c]}"><i class="ms ms-${c.toLowerCase()} ms-cost"></i></label>`).join('')}</div>`;
 O.innerHTML=`<div class="dlg wide" role="dialog" aria-label="Filters"><div class="dh"><b>Filters</b><button class="btn sm ghost" data-fx aria-label="Close">✕</button></div><div class="advg">
  <div class="fld"><span>Deck name</span><input class="tagin" id="lfName" value="${esc(F.name||'')}"></div>
  <div class="fld"><span>Commander</span><input class="tagin" id="lfCm" value="${esc(F.cmdr||'')}"></div>
  <div class="fld"><span>Format</span><select class="sel" id="lfFmt"><option value="">All formats</option>${Object.entries(DFMT).map(([k,o])=>`<option value="${k}"${F.fmt===k?' selected':''}>${o.n}</option>`).join('')}<option value="none"${F.fmt==='none'?' selected':''}>No format set</option></select></div>
  <div class="fld"><span>Theme</span><select class="sel" id="lfTh"><option value="">All themes</option>${THEMES.map(t=>`<option${F.theme===t?' selected':''}>${esc(t)}</option>`).join('')}</select></div>
  <div class="fld"><span>Bracket</span><div class="opr" style="grid-template-columns:110px 1fr"><select class="sel" id="lfBo">${[['=','Equals'],['<=','At most'],['>=','At least']].map(([k,n])=>`<option value="${k}"${(F.brop||'=')===k?' selected':''}>${n}</option>`).join('')}</select><select class="sel" id="lfBr"><option value="">Any bracket</option>${[1,2,3,4,5].map(b=>`<option value="${b}"${F.br==b?' selected':''}>${b} · ${BRK[b]}</option>`).join('')}</select></div></div>
  <div class="fld"><span class="fl2">Colors <select class="mini" id="lfCm2" aria-label="How colors must match"><option value="has"${F.colm!=='exact'&&F.colm!=='within'?' selected':''}>includes these</option><option value="exact"${F.colm==='exact'?' selected':''}>exactly these</option><option value="within"${F.colm==='within'?' selected':''}>fits within these</option></select></span>${cks}</div>
  <div class="fld"><span>Visibility</span><select class="sel" id="lfVis"><option value="">Any</option>${Object.entries(VIS).map(([k,o])=>`<option value="${k}"${F.vis===k?' selected':''}>${o.n}</option>`).join('')}</select></div>
  <div class="fld w2"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="lfFav"${F.fav?' checked':''}> Favorites only</label></div>
 </div><div class="df"><button class="btn ghost" data-freset>Reset</button><span><button class="btn ghost" data-fx>Cancel</button> <button class="btn go" data-fgo>Save filters</button></span></div></div>`;
 O.classList.add('show');upgradeSelects(O);$('lfName').focus();
 O.onclick=e=>{if(e.target===O||e.target.closest('[data-fx]')){O.classList.remove('show');return}
  if(e.target.closest('[data-freset]')){LIB.f={};O.classList.remove('show');library();return}
  if(!e.target.closest('[data-fgo]'))return;
  LIB.f={fmt:$('lfFmt').value,name:$('lfName').value.trim(),cmdr:$('lfCm').value.trim(),theme:$('lfTh').value,br:$('lfBr').value,brop:$('lfBo').value,cols:[...O.querySelectorAll('[data-lc]:checked')].map(i=>i.dataset.lc),colm:$('lfCm2').value,vis:$('lfVis').value,fav:$('lfFav').checked,label:LIB.f.label||''};
  O.classList.remove('show');library()};
 O.onkeydown=e=>{if(e.key==='Escape')O.classList.remove('show');if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox')O.querySelector('[data-fgo]').click()}}
const GT=(()=>{try{return JSON.parse(localStorage.getItem('tt.gtags')||'{}')}catch{return{}}})();
const saveGT=()=>{try{localStorage.setItem('tt.gtags',JSON.stringify(GT))}catch{}};
const ROLEN=Object.fromEntries(ROLES.map(r=>[r.k,r.n]));
function tagsOf(e){const n=e.card?.name||e.asked;return{deck:e.tags||[],global:GT[n]||[],auto:e.card&&!isLand(e.card)?rolesOf(e).map(k=>ROLEN[k]):[]}}
function shownTags(e){const t=tagsOf(e);return[...new Set([...t.deck,...t.global,...(deck.autoTags===false?[]:t.auto)])]}
const THEMES=`+1/+1 Counters|-1/-1 Counters|Abzan (WBG)|Affinity|Aggression (WBRG)|Aggro|Aikido|Altruism (WURG)|Aristocrats|Artifacts|Artifice (WUBR)|Attractions|Auras|Azorius (WU)|Bant (GWU)|Battlecruiser|Birthing Pod / Pod|Blink / Flicker|Blue Moon|Boros (RW)|Budget|Burn|Cascade|Casual|cEDH|Chaos|Chaos (UBRG)|Clones|Coin Flips|Colorless|Combo|Competitive|Control|Cycling|Death & Taxes|Defender|Delver|Devotion|Dimir (UB)|Discard|Discover|Donation|Dredge|Dungeons|Eggs|Enchantments|Energy|Equipment|Esper (WUB)|Extra Combats|Extra Turns|Farm|Five Color (WUBRG)|Flying|Formula X-1|Goad|Golgari (BG)|Goodstuff|Grixis (UBR)|Group Hug|Group Slug|Growth (WUBG)|Gruul (RG)|Hatebears|Help Wanted|Historic|Infect|Izzet (UR)|Jank|Jeskai (URW)|Jund (BRG)|Kindred|Land Destruction|Lands Matter|Legends Matter|Life Bargain|Life Gain|Mardu (RWB)|Maverick|Midrange|Mill|Miracles|Modified|Modular|Monarch|Mono Black|Mono Blue|Mono Green|Mono Red|Mono White|Morph|Mutate|Naya (RGW)|Orzhov (WB)|Pillowfort|Poison|Primer|Prison|Rakdos (BR)|Ramp|Reanimator|Rock|Rule Zero|Selesnya (GW)|Simic (GU)|Snow|Spellslinger|Stax|Stoneblade|Storm|Sultai (BGU)|Super Friends|Tempo|Temur (GUR)|Thieves|Tokens|Toolbox|Tron|Turbo|Unmaintained|Vehicles|Voltron|Vorthos|Webcam Friendly|Wheels|X Spells|Zoo`.split('|');
const MCOL={W:'#f3ecd0',U:'#7fb3f0',B:'#a99bb5',R:'#f08a6c',G:'#7fcf8f'};
function themeDot(t){const m=t.match(/\(([WUBRG]+)\)$/)||(/^Mono (\w+)/.test(t)?[0,{White:'W',Blue:'U',Black:'B',Red:'R',Green:'G'}[t.split(' ')[1]]]:null);
 if(m&&m[1]){const cs=[...m[1]].map(c=>MCOL[c]);return cs.length===1?cs[0]:`conic-gradient(${cs.map((c,i)=>`${c} ${i/cs.length*360}deg ${(i+1)/cs.length*360}deg`).join(',')})`}
 let h=0;for(const ch of t)h=(h*31+ch.charCodeAt(0))%360;return `hsl(${h} 70% 68%)`}
const pill=t=>`<span class="bau"><i style="background:${themeDot(t)}"></i>${esc(t)}</span>`;
function themePick(){const cur=new Set(deck.themes||[]);let O=$('thm');if(!O){O=document.createElement('div');O.id='thm';O.className='ovl';document.body.appendChild(O)}
 O.innerHTML=`<div class="dlg" role="dialog" aria-label="Select themes"><div class="dh"><b>Select themes</b><button class="btn sm ghost" data-thx aria-label="Close">✕</button></div>
  <input id="thq" class="tagin" placeholder="Search themes" aria-label="Search themes" style="margin:0 0 10px">
  <div class="thl" id="thl">${THEMES.map(t=>`<label data-th="${esc(t.toLowerCase())}"><input type="checkbox" value="${esc(t)}"${cur.has(t)?' checked':''}>${pill(t)}</label>`).join('')}</div>
  <div class="df"><span class="sub" id="thn">${cur.size} chosen</span><button class="btn go" data-thsave>Save</button></div></div>`;
 O.classList.add('show');const q=$('thq');q.focus();
 q.oninput=()=>{const v=q.value.toLowerCase().trim();O.querySelectorAll('[data-th]').forEach(l=>l.style.display=!v||l.dataset.th.includes(v)?'':'none')};
 O.onchange=()=>{$('thn').textContent=O.querySelectorAll('input:checked').length+' chosen'};
 O.onclick=e=>{if(e.target===O||e.target.closest('[data-thx]')){O.classList.remove('show');return}
  if(e.target.closest('[data-thsave]')){deck.themes=[...O.querySelectorAll('input:checked')].map(i=>i.value);O.classList.remove('show');change()}};
 q.onkeydown=e=>{if(e.key==='Escape')O.classList.remove('show')}}
