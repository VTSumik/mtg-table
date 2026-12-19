'use strict';
const IMGC=(()=>{try{return JSON.parse(localStorage.getItem('tt.imgc')||'{}')}catch{return{}}})();
const ik=n=>String(n||'').toLowerCase().split(' // ')[0].trim();
const BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
function cardImg(n){return IMGC[ik(n)]||BLANK}
function imgTag(n,cls=''){return `<img loading="lazy" alt="${esc(n)}" data-iname="${esc(n)}"${cls?` class="${cls}"`:''} src="${cardImg(n)}">`}
function saveIMGC(){try{const k=Object.keys(IMGC);if(k.length>1500)k.slice(0,k.length-1500).forEach(x=>delete IMGC[x]);localStorage.setItem('tt.imgc',JSON.stringify(IMGC))}catch{}}
let hydrating=null;
async function hydrateImages(){if(hydrating)return hydrating;hydrating=(async()=>{
 for(let round=0;round<3;round++){const need=[...new Set([...document.querySelectorAll('img[data-iname]')].map(i=>i.dataset.iname).filter(n=>!IMGC[ik(n)]&&!hydrateImages.bad.has(ik(n))))];if(!need.length)break;
  for(let s=0;s<need.length;s+=75){const chunk=need.slice(s,s+75);try{const r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:chunk.map(name=>({name:name.split(' // ')[0]}))})});
    for(const c of r.data||[]){const u=img(c);if(!u)continue;IMGC[ik(c.name)]=u;(c.card_faces||[]).forEach(f=>IMGC[ik(f.name)]=IMGC[ik(f.name)]||u)}
    for(const n of chunk)if(!IMGC[ik(n)])hydrateImages.bad.add(ik(n))}catch(e){}
   document.querySelectorAll('img[data-iname]').forEach(i=>{const u=IMGC[ik(i.dataset.iname)];if(u&&i.src!==u)i.src=u});await sleep(110)}}
 saveIMGC()})().finally(()=>hydrating=null);return hydrating}
hydrateImages.bad=new Set();
function inl(t){
 const keep=[];const hold=h=>'\u0000'+(keep.push(h)-1)+'\u0000';
 t=t.replace(/`([^`]+)`/g,(m,c)=>hold(`<code>${esc(c)}</code>`))
  .replace(/\[\[([^\]]+)\]\]/g,(m,n)=>hold(`<a class="cref" data-card="${esc(n.trim())}" href="https://scryfall.com/search?q=!%22${encodeURIComponent(n.trim())}%22" target="_blank" rel="noopener">${esc(n.trim())}</a>`))
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,(m,a,u)=>hold(`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(a)}</a>`))
  .replace(/\{([WUBRGCXSTQE0-9]{1,2}(?:\/[WUBRGP])?)\}/gi,(m,s)=>hold(manaHTML(m)||esc(m)));
 t=esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>').replace(/~~([^~]+)~~/g,'<s>$1</s>');
 return t.replace(/\u0000(\d+)\u0000/g,(m,i)=>keep[+i])}
function md(src){const out=[];let list=null,quote=[];
 const close=()=>{if(list){out.push(`</${list}>`);list=null}if(quote.length){out.push(`<blockquote>${quote.map(inl).join('<br>')}</blockquote>`);quote=[]}};
 for(const line of String(src||'').replace(/\r/g,'').split('\n')){
  const h=line.match(/^(#{1,4})\s+(.*)/),ul=line.match(/^\s*[-*+]\s+(.*)/),ol=line.match(/^\s*\d+[.)]\s+(.*)/),q=line.match(/^>\s?(.*)/),sp=line.match(/^:::\s*spoiler\s*(.*)$/i);
  if(q){if(list){out.push(`</${list}>`);list=null}quote.push(q[1]);continue}
  if(ul||ol){const k=ul?'ul':'ol';if(quote.length)close();if(list!==k){if(list)out.push(`</${list}>`);out.push(`<${k}>`);list=k}out.push(`<li>${inl((ul||ol)[1])}</li>`);continue}
  close();
  if(sp){out.push(`<details class="spoil"><summary>${inl(sp[1]||'Show')}</summary>`);continue}
  if(/^:::\s*$/.test(line)){out.push('</details>');continue}
  if(/^\s*(-{3,}|\*{3,})\s*$/.test(line)){out.push('<hr>');continue}
  if(h){const n=h[1].length+1;out.push(`<h${n}>${inl(h[2])}</h${n}>`);continue}
  if(line.trim())out.push(`<p>${inl(line)}</p>`)}
 close();const opened=out.filter(x=>x.startsWith('<details')).length-out.filter(x=>x==='</details>').length;for(let i=0;i<opened;i++)out.push('</details>');
 return out.join('')}
const PT=[['H','Heading','line','## '],['B','Bold','wrap','**'],['I','Italic','wrap','*'],['S','Strikethrough','wrap','~~'],['“”','Quote','line','> '],['•','Bulleted list','line','- '],['1.','Numbered list','line','1. '],['—','Divider','insert','\n---\n'],['🔗','Link','link'],['🂠','Card: shows a preview on hover','card'],['▸','Spoiler (fold-out section)','spoiler']];
function primerHTML(){const ed=UI.primerEdit,mode=UI.pmode||'split';
 const view=deck.primer?`<article class="pmd">${md(deck.primer)}</article>`:`<div class="pempty"><p>No primer yet.</p><p class="sub">Explain how the deck wins, what to mulligan for and the lines to know. Type [[Card Name]] to show a card.</p>${UI.pub?'':'<button class="btn go" data-primer="edit">Write a primer</button>'}</div>`;
 if(!ed)return `<div class="phead"><button class="btn sm ghost" data-tab="deck"><svg class="arw al" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back to the deck list</button><span style="flex:1"></span>${deck.primer&&!UI.pub?'<button class="btn sm" data-primer="edit">Edit primer</button>':''}</div>${view}`;
 return `<div class="phead"><div class="seg">${[['write','Write'],['split','Split'],['preview','Preview']].map(([k,n])=>`<button data-pmode="${k}" class="${mode===k?'on':''}">${n}</button>`).join('')}</div><button class="btn sm ghost" data-pfull>${UI.pfull?'Exit full screen':'Full screen'}</button><span style="flex:1"></span><button class="btn sm ghost" data-primer="cancel">Cancel</button><button class="btn sm go" data-primer="done">Save primer</button></div>
 <div class="pbar" role="toolbar" aria-label="Formatting">${PT.map((b,i)=>`<button data-pt="${i}" title="${b[1]}" aria-label="${b[1]}">${b[0]}</button>`).join('')}<span class="psep"></span>${'WUBRGC'.split('').map(c=>`<button data-pm="${c}" title="Mana symbol {${c}}" aria-label="Mana symbol ${c}"><i class="ms ms-${c.toLowerCase()} ms-cost"></i></button>`).join('')}</div>
 <div class="pedit ${mode}"><textarea id="primerTxt" class="ptxt" spellcheck="true" placeholder="## How it wins&#10;Type [[Card Name]] to show a card, {G} for mana symbols.">${esc(UI.pdraft??deck.primer??'')}</textarea><article class="pmd" id="pprev">${md(UI.pdraft??deck.primer??'')}</article></div>`}
function ptool(i){const ta=$('primerTxt');if(!ta)return;const b=PT[i],v=ta.value,s=ta.selectionStart,e=ta.selectionEnd,sel=v.slice(s,e);let ins,cs,ce;
 if(b[2]==='wrap'){ins=b[3]+(sel||b[1].toLowerCase())+b[3];cs=s+b[3].length;ce=cs+(sel||b[1].toLowerCase()).length}
 else if(b[2]==='line'){const ls=v.lastIndexOf('\n',s-1)+1,lines=v.slice(ls,e).split('\n').map((l,k)=>(b[3]==='1. '?(k+1)+'. ':b[3])+l).join('\n');ta.setRangeText(lines,ls,e,'end');return pchange()}
 else if(b[2]==='insert'){ins=b[3];cs=ce=s+ins.length}
 else if(b[2]==='link'){ins=`[${sel||'text'}](https://)`;cs=s+ins.length-9;ce=s+ins.length-1}
 else if(b[2]==='card'){ins=`[[${sel||'Card Name'}]]`;cs=s+2;ce=cs+(sel||'Card Name').length}
 else{ins=`\n:::spoiler ${sel||'Title'}\n\n:::\n`;cs=s+12;ce=cs+(sel||'Title').length}
 ta.setRangeText(ins,s,e,'end');ta.setSelectionRange(cs,ce);pchange()}
function pchange(){const ta=$('primerTxt');ta.focus();UI.pdraft=ta.value;clearTimeout(pchange.t);pchange.t=setTimeout(()=>{const p=$('pprev');if(p)p.innerHTML=md(ta.value)},120)}
let popT=0,popOn=null;
document.addEventListener('mouseover',e=>{const pop=$('cardPop');if(!pop)return;let a=e.target.closest('[data-card]'),own=null,res=null;
 if(!a){const r=e.target.closest('.split #list [data-i]');if(r&&deck?.cards[+r.dataset.i]?.card){a=r;own=deck.cards[+r.dataset.i].card}}
 if(!a){const sc=e.target.closest('.split .sc');if(sc&&UI.sres?.cards){const c=UI.sres.cards[+sc.querySelector('[data-sadd]').dataset.sadd];if(c){a=sc;own={name:c.name,img:img(c,'large')||img(c)};res=1}}}
 if(a&&a===popOn)return;popOn=a;
 if(!a){if(!e.target.closest('#cardPop')){pop.classList.remove('show');clearTimeout(popT)}return}
 clearTimeout(popT);const wait=res?260:(pop.classList.contains('show')?0:60);popT=setTimeout(()=>{if(own){const u=res?own.img:(own.big||own.img);preload(u).then(()=>{if(popOn===a)pop.innerHTML=`<img alt="${esc(own.name)}" src="${esc(u)}">`})}else{pop.innerHTML=imgTag(a.dataset.card);if(!IMGC[ik(a.dataset.card)])hydrateImages()}const r0=a.getBoundingClientRect(),r=a.closest('.compact')?{left:r0.left,right:r0.right,top:r0.top,bottom:r0.top+28,height:28,width:r0.width}:r0,w=250,h=348,barT=(()=>{const t=document.querySelector('.dls .bar')?.getBoundingClientRect().top;return t>200&&t<innerHeight&&r.bottom<=t?t:innerHeight})(),topMin=(parseFloat(getComputedStyle(document.body).paddingTop)||76)+8,inList=own&&!res&&$('list'),inRes=res&&$('sres'),LR=inList?$('list').getBoundingClientRect():null,sideRoom=inList?'L':inRes?'R':r.left-w-16>8?'l':r.right+w+16<innerWidth?'r':'';let x,y;if(sideRoom){x=sideRoom==='R'?$('sres').getBoundingClientRect().right+14:sideRoom==='L'?LR.left-w-14:sideRoom==='l'?r.left-w-14:r.right+14;y=Math.max(topMin,Math.min(Math.max(r.top+r.height/2-h/2,topMin),barT-h-10))}else{x=Math.min(innerWidth-w-12,Math.max(12,r.left+r.width/2-w/2));y=r.bottom+h+10<barT?r.bottom+8:Math.max(topMin,r.top-h-8)};
  pop.style.left=x+'px';pop.style.top=y+'px';pop.classList.add("show")},wait)});
document.addEventListener('scroll',()=>$('cardPop')?.classList.remove('show'),{passive:true});
const edhSlug=n=>n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9\s-]/g,'').trim().replace(/\s+/g,'-');
function cmdSlug(){const cm=deck.cards.filter(e=>e.section==='cmdr'&&e.card).map(e=>edhSlug(e.card.name.split(' // ')[0]));return cm.length?cm.sort().join('-'):''}
const BRKSLUG={1:'exhibition',2:'core',3:'upgraded',4:'optimized',5:'cedh'};
const recBracket=()=>UI.recBr??(isNx(deck)?Math.min(5,stats().bracket+1):(deck.bracket||stats().bracket));
function pickName(o){return typeof o==='string'?o:o&&(o.name||o.card_name||o.cardname)}
async function deckRecs(){
 const cmdrs=deck.cards.filter(e=>e.section==='cmdr'&&e.card).map(e=>e.card.name),cards=deck.cards.filter(e=>e.section==='main'&&e.card).map(e=>e.card.name);
 const r=await fetch('https://edhrec.com/api/recs/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({commanders:cmdrs,cards,name:''})});
 if(!r.ok)throw new Error('recs '+r.status);const j=await r.json();
 const ins=(j.inRecs||j.in_recs||j.recs||[]).map(o=>({name:pickName(o),score:o.score,type:o.primary_type||o.type})).filter(o=>o.name),outs=(j.outRecs||j.out_recs||[]).map(o=>({name:pickName(o),score:o.score})).filter(o=>o.name);
 if(!ins.length)throw new Error('recs empty');
 const by=new Map();for(const c of ins){const k=c.type||'Cards';if(!by.has(k))by.set(k,[]);by.get(k).push(c)}
 return{src:'deck',lists:[{h:'Top picks for this list',cards:ins.slice(0,30)},...[...by].map(([h,cards])=>({h,cards}))],cuts:outs}}
async function pageRecs(br){
 const slug=cmdSlug(),tries=[br?`${slug}/${BRKSLUG[br]}`:null,slug].filter(Boolean);let last;
 for(const t of tries){try{const r=await fetch(`https://json.edhrec.com/pages/commanders/${t}.json`);if(!r.ok){last='EDHREC answered '+r.status;continue}const j=await r.json();
   const seen=new Set(),lists=(j.container?.json_dict?.cardlists||[]).map(l=>({h:l.header,cards:(l.cardviews||[]).filter(c=>!seen.has(c.name)&&seen.add(c.name))})).filter(l=>l.cards.length);
   const decks=j.num_decks_avg||j.container?.json_dict?.card?.num_decks||0;
   if(lists.reduce((a,l)=>a+l.cards.length,0)<20&&t!==slug)continue;
   const rank=h=>/new cards/i.test(h)?2:/high synergy|top cards|game changers/i.test(h)?0:1;lists.sort((x,y)=>rank(x.h)-rank(y.h));
   return{src:t===slug?'all':'bracket',lists,decks}}catch(e){last=e.message}}
 throw new Error(last||'blocked')}
async function loadRecs(){const slug=cmdSlug();if(!slug){UI.rec={err:'Set a commander first.'};render();return}
 const br=recBracket();UI.rec={loading:true,slug,br};render();
 let R=null;if(!UI.recNoDeck){try{R=await deckRecs()}catch(e){}}
 if(!R){try{R=await pageRecs(br)}catch(e){UI.rec={slug,br,err:'Couldn\'t load EDHREC from this browser ('+(e.message||'blocked')+').'};if(UI.tab==='recs')render();return}}
 UI.rec={slug,br,...R};if(UI.tab==='recs')render()}
const recKey=n=>String(n||'').split(' // ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
function recsHTML(){const R=UI.rec||{},slug=R.slug||cmdSlug(),link=slug?`<a href="https://edhrec.com/commanders/${slug}" target="_blank" rel="noopener">edhrec.com</a>`:'EDHREC';
 const head=`<div class="phead"><button class="btn sm ghost" data-tab="deck"><svg class="arw al" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back to the deck list</button><h2 style="flex:1;margin:0 0 0 8px">Recommendations</h2>`;
 if(R.loading||!R.lists&&!R.err)return head+'</div><p class="sub">Loading from EDHREC…</p>';
 if(R.err)return head+`</div><p class="sub">${esc(R.err)} ${slug?`Try ${link} directly.`:''}</p>`;
 const have=new Set(deck.cards.map(e=>recKey(cardName(e)))),cat=UI.recCat||'all',view=UI.recView||'grid';
 const shown=new Set(),lists=R.lists.filter(l=>cat==='all'||l.h===cat).map(l=>({h:l.h,cards:l.cards.filter(c=>{const k=recKey(c.name);return !have.has(k)&&(cat!=='all'||!shown.has(k))&&shown.add(k)})})).filter(l=>l.cards.length),n=shown.size;
 const card=c=>{const pct=c.inclusion&&c.potential_decks?Math.round(c.inclusion/c.potential_decks*100):null,syn=c.synergy!=null?Math.round(c.synergy*100):null,stat=[pct!=null?pct+'% of decks':'',syn?(syn>0?'+':'')+syn+'% synergy':''].filter(Boolean).join(' · ');
  const btns=`<button class="btn sm go" data-addrec="${esc(c.name)}" data-to="main">Add to deck</button><button class="btn sm" data-addrec="${esc(c.name)}" data-to="side">Sideboard</button><button class="btn sm" data-addrec="${esc(c.name)}" data-to="maybe">Considering</button>`;
  return view==='grid'?`<div class="rcard">${imgTag(c.name)}<div class="rmeta"><b>${esc(c.name)}</b><small>${stat}</small></div><div class="racts">${btns}</div></div>`
   :`<div class="rrow">${imgTag(c.name)}<div class="rmeta"><a class="cref" data-card="${esc(c.name)}">${esc(c.name)}</a><small>${stat}</small></div><div class="racts">${btns}</div></div>`};
 return head+`<label class="lbl tl2">Power <select class="sel" id="recSrc"><option value="deck"${!UI.recNoDeck?' selected':''}>Match this list</option>${[1,2,3,4,5].map(b=>`<option value="${b}"${UI.recNoDeck&&recBracket()===b?' selected':''}>Bracket ${b} · ${BRK[b]}</option>`).join('')}<option value="0"${UI.recNoDeck&&UI.recBr===0?' selected':''}>Every bracket</option></select></label><label class="lbl tl2">Show <select class="sel" id="recCat"><option value="all">All categories</option>${R.lists.map(l=>`<option${cat===l.h?' selected':''}>${esc(l.h)}</option>`).join('')}</select></label><div class="seg">${[['grid','Images'],['list','List']].map(([k,t])=>`<button data-recview="${k}" class="${view===k?'on':''}">${t}</button>`).join('')}</div></div>
 <p class="sub">${n} cards from ${link} that aren't in this deck yet, ${R.src==='deck'?'picked for this exact list':R.src==='bracket'?`from bracket ${R.br} ${BRK[R.br]} decks with this commander`:`from all decks with this commander${R.br?` (too few bracket ${R.br} decks to filter by)`:''}`}.</p>
 ${R.cuts&&R.cuts.length?`<details class="spoil"><summary>EDHREC would cut (${R.cuts.length})</summary><p class="sub">${R.cuts.slice(0,25).map(c=>`<a class="cref" data-card="${esc(c.name)}">${esc(c.name)}</a>`).join(', ')}</p></details>`:''}${lists.map(l=>`<h3 class="rh">${esc(l.h)} <span class="mono">${l.cards.length}</span></h3><div class="${view==='grid'?'rgrid':'rlist'}">${l.cards.map(card).join('')}</div>`).join('')}`}
let CB=null;
async function loadCombosDeck(){if(CB)return CB;const r=await fetch('../engine/combos.json');if(!r.ok)throw new Error('combo list not found ('+r.status+')');CB=await r.json();return CB}
async function findCombos(){UI.cmb={loading:true};render();
 try{const d=await loadCombosDeck(),cmdKeys=new Set(deck.cards.filter(e=>e.section==='cmdr'&&e.card).map(e=>ckey(e.card.name))),have=new Set(deck.cards.filter(inPlay).flatMap(e=>e.card?[ckey(e.card.name),ckey(e.card.name.split(' // ')[1]||'')]:[ckey(e.asked)]).filter(Boolean)),maybe=new Set(deck.cards.filter(e=>!inPlay(e)&&e.card).map(e=>ckey(e.card.name)));
  const ci=new Set(deck.cards.filter(e=>e.section==='cmdr'&&e.card).flatMap(e=>e.card.ci));
  const inDeck=[],near=[];
  for(const c of d.combos){const names=c[1].map(k=>d.cards[k]),miss=names.filter(n=>!have.has(ckey(n)));
   const cmdOk=names.every((n,j)=>!(c[2]&(1<<j))||cmdKeys.has(ckey(n)));if(!cmdOk&&miss.length===0)continue;
   if(miss.length===0)inDeck.push(c);else if(miss.length===1&&cmdOk&&names.length>1&&near.length<400)near.push({c,miss:miss[0]})}
  const need=[...new Set(near.map(x=>x.miss))],idOf={};
  for(let s=0;s<need.length&&s<300;s+=75){try{const r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:need.slice(s,s+75).map(name=>({name}))})});for(const c of r.data||[])idOf[ckey(c.name)]={ci:c.color_identity||[],legal:c.legalities?.commander}}catch(e){}await sleep(110)}
  const fits=x=>{const k=idOf[ckey(x.miss)];return k&&k.legal!=='banned'&&(!ci.size||k.ci.every(c=>ci.has(c)))};
  UI.cmb={inDeck,near:near.filter(fits).slice(0,60),maybe,ci:[...ci],d}}
 catch(e){UI.cmb={err:e.message||'Couldn\'t load combos'}}
 if(UI.tab==='combos')render()}
function comboHTML(c,d,miss,maybe){const names=c[1].map(k=>d.cards[k]);
 return `<div class="cmb${miss?'':' ready'}"><div class="cards">${names.map(n=>`<a class="cref${ckey(n)===ckey(miss)?' lack':''}" data-card="${esc(n)}" href="https://commanderspellbook.com/combo/${esc(c[0])}/" target="_blank" rel="noopener">${imgTag(n)}<span>${esc(n)}</span></a>`).join('')}</div>
  <div class="cmeta"><b>${c[3].map(i=>esc(d.feats[i])).join(' · ')}</b>${c[4].length?`<small>Also needs: ${c[4].map(i=>esc(d.tpls[i])).join(', ')}</small>`:''}<small>${c[1].length} cards${c[7]?` · ${c[7]} mana to start`:''} · <a href="https://commanderspellbook.com/combo/${esc(c[0])}/" target="_blank" rel="noopener">steps on Commander Spellbook</a></small>
  ${miss?`<div class="racts"><span class="sub" style="margin-right:auto">Missing <b>${esc(miss)}</b>${maybe.has(ckey(miss))?' (in your Considering)':''}</span><button class="btn sm" data-addrec="${esc(miss)}" data-to="maybe">Add to Considering</button></div>`:''}</div></div>`}
function combosHTML(){const C=UI.cmb||{},ci=(C.ci||[]).join('').toLowerCase()||'c';
 const head=`<div class="phead"><button class="btn sm ghost" data-tab="deck"><svg class="arw al" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back to the deck list</button><h2 style="flex:1;margin:0 0 0 8px">Combos</h2><a class="btn sm ghost" href="https://commanderspellbook.com/search/?q=${encodeURIComponent('coloridentity='+ci)}" target="_blank" rel="noopener">Every combo in your colors ↗</a></div>`;
 if(C.loading||!C.inDeck&&!C.err)return head+'<p class="sub">Checking the deck against Commander Spellbook…</p>';
 if(C.err)return head+`<p class="sub">${esc(C.err)}. The combo list comes with the engine build; it may not be published yet.</p>`;
 return head+`<p class="sub">From Commander Spellbook. Infinite combos and wins only.</p>
 <h3 class="rh">In this deck <span class="mono">${C.inDeck.length}</span></h3>${C.inDeck.length?C.inDeck.map(c=>comboHTML(c,C.d,null,C.maybe)).join(''):'<p class="sub">No complete combos found.</p>'}
 <h3 class="rh">One card away <span class="mono">${C.near.length}</span></h3><p class="sub">Combos your deck could have by adding one card that fits your commander's colors.</p>${C.near.length?C.near.map(x=>comboHTML(x.c,C.d,x.miss,C.maybe)).join(''):'<p class="sub">None.</p>'}`}
async function packShare(){const data=JSON.stringify({n:deck.name,b:deck.bracket||0,p:deck.primer||'',t:deck.themes||[],l:exportText()});
 const cs=new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'));const buf=new Uint8Array(await new Response(cs).arrayBuffer());
 let bin='';for(const x of buf)bin+=String.fromCharCode(x);return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function unpackShare(s){const bin=atob(s.replace(/-/g,'+').replace(/_/g,'/')),buf=Uint8Array.from(bin,c=>c.charCodeAt(0));
 const ds=new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(ds).text())}
async function sharedDeck(code){deck=null;document.title='Shared deck · Noctem Tabletop';let d;try{d=await unpackShare(code)}catch(e){$('app').innerHTML='<div class="wrap"><div class="empty" style="margin-top:40px">This share link is damaged or incomplete.</div></div>';return}
 const items=parse(d.l).filter(i=>i.name),n=items.filter(i=>i.section==='main'||i.section==='cmdr'||i.section==='cmdr-guess').reduce((a,i)=>a+i.qty,0);
 $('app').innerHTML=`<div class="wrap"><div class="libhead"><div><div class="lbl">Shared with you</div><h1>${esc(d.n||'A deck')}</h1><p style="color:var(--mute);margin:6px 0 0">${n} cards${d.b?` · bracket ${d.b}`:''}</p></div><button class="btn go" id="shSave">Add to my decks</button><a class="btn" href="/decks" style="color:var(--ink)">Not now</a></div><div class="prog" id="prog" style="display:none"><i></i></div><pre class="shlist">${esc(d.l)}</pre></div>`;
 $('shSave').onclick=async()=>{const b=$('shSave'),pg=$('prog'),bar=pg.firstElementChild;b.disabled=true;b.textContent='Looking up cards…';pg.style.display='block';
  try{const cards=await resolve(items,p=>bar.style.width=Math.round(p*100)+'%');cards.forEach(e=>{if(e.section==='cmdr-guess')e.section=e.card&&canLead(e.card)?'cmdr':'main';takeGlobal(e)});
   const nd={id:'d'+Date.now(),name:d.n||'Shared deck',cards,at:Date.now(),bracket:d.b||undefined,primer:d.p||'',themes:d.t||[]};const all=load();all.unshift(nd);store(all);location.hash='d='+nd.id}
  catch(err){toast(err.message||'Lookup failed');b.disabled=false;b.textContent='Add to my decks';pg.style.display='none'}}}
function takeGlobal(e){if(e.gtags&&e.gtags.length&&e.card){const n=e.card.name;GT[n]=[...new Set([...(GT[n]||[]),...e.gtags])];saveGT()}delete e.gtags}
const money=v=>'$'+(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const enc=encodeURIComponent;
function buyLinks(n){n=String(n).split(' // ')[0];return[['TCGplayer',`https://www.tcgplayer.com/search/magic/product?productLineName=magic&q=${enc(n)}`],['Card Kingdom',`https://www.cardkingdom.com/catalog/search?search=header&filter%5Bname%5D=${enc(n)}`]]}
const tcgMass=es=>'https://www.tcgplayer.com/massentry?productline=Magic&c='+enc(es.filter(e=>e.card).map(e=>`${e.qty} ${e.card.name.split(' // ')[0]}`).join('||'));
async function updatePrices(force){if(!deck)return;if(!force&&deck.priceAt&&Date.now()-deck.priceAt<3*864e5)return;const es=deck.cards.filter(e=>e.card);
 try{for(let s=0;s<es.length;s+=75){const ch=es.slice(s,s+75),r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:ch.map(e=>({id:e.card.id}))})}),by={};(r.data||[]).forEach(c=>by[c.id]=c);
   ch.forEach(e=>{const c=by[e.card.id];if(c){e.card.usdN=+(c.prices?.usd||0)||0;e.card.usdF=+(c.prices?.usd_foil||c.prices?.usd_etched||0)||0;e.card.usd=(e.foil?e.card.usdF:e.card.usdN)||e.card.usdN||e.card.usdF}});await sleep(110)}
  deck.priceAt=Date.now();saveNow();if(force)toast('Prices updated');if(UI.tab==='deck'){const y=scrollY;render();scrollTo(0,y)}}catch(e){if(force)toast('Couldn\'t update prices')}}
function pricesHTML(){const sum=f=>deck.cards.filter(f).reduce((a,e)=>a+(e.card?.usd||0)*e.qty,0),top=deck.cards.filter(e=>inPlay(e)&&e.card?.usd).sort((a,b)=>b.card.usd*b.qty-a.card.usd*a.qty).slice(0,10);
 const free=deck.cards.filter(e=>inPlay(e)&&e.card&&!e.card.usd).length;
 return `<section class="sec" data-sec="prices"><h2>Prices</h2><p class="sub">TCGplayer market prices from Scryfall${deck.priceAt?`, updated ${new Date(deck.priceAt).toLocaleDateString()}`:''}. <button class="btn sm ghost" data-prices>Update now</button></p>
  <div class="prgrid"><div><div class="lbl">The deck</div><b class="big">${money(sum(inPlay))}</b>${free?`<small>${free} card${free>1?'s':''} without a price</small>`:''}</div><div><div class="lbl">Sideboard</div><b>${money(sum(e=>e.section==='side'))}</b></div><div><div class="lbl">Considering</div><b>${money(sum(e=>e.section==='maybe'))}</b></div>
  <div><div class="lbl">Buy the deck</div><a class="btn sm" href="${tcgMass(deck.cards.filter(inPlay))}" target="_blank" rel="noopener">TCGplayer ↗</a> <button class="btn sm ghost" data-ck="all">Card Kingdom</button></div></div>
  ${top.length?`<div class="lbl" style="margin-top:16px">Most expensive</div><div class="ptop">${top.map(e=>`<a class="cref" data-card="${esc(e.card.name)}">${esc(e.card.name)}</a><span>${money(e.card.usd*e.qty)}</span>`).join('')}</div>`:''}</section>`}
function ckBuy(es){navigator.clipboard.writeText(es.filter(e=>e.card).map(e=>`${e.qty} ${e.card.name.split(' // ')[0]}`).join('\n')).then(()=>toast('List copied. Paste it into Card Kingdom\'s deck builder'),()=>{});open('https://www.cardkingdom.com/builder','_blank','noopener')}
