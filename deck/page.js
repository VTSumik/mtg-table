'use strict';
const inDeck=e=>e.card&&(e.section==='main'||e.section==='cmdr'||e.section==='side');
function illegalCards(d){const F=fmtOf(d);if(!F)return[];return d.cards.filter(e=>inDeck(e)&&!(e.card.released>TODAY)&&(/^(banned|not_legal)$/.test(legalIn(e.card,F)||'')||!!noctemIssue(d,e)||(e.section==='cmdr'&&isCmdrF(F)&&!!pairIssue(d))))}
function unreleasedCards(d){return d.cards.filter(e=>inDeck(e)&&e.card.released>TODAY)}
function render(){if(!deck)return;const S=stats(),cm=S.cm,art=deck.art||cm[0]?.card.art||'',FMT=fmtOf(deck),ILL=illegalCards(deck),SOON=unreleasedCards(deck),SIDE=deck.cards.filter(e=>e.section==='side').reduce((n,e)=>n+e.qty,0);
 $('app').innerHTML=`<section class="banner">${bannerBG(deck)}${bnCanFrame(deck)?`<button type="button" class="bnfr" data-bnframe title="Move and zoom the banner art">${BN_MOVE}<span>Frame banner</span></button>`:''}<div class="in">
  <div class="meta"><div class="lbl">${UI.pub?`Deck by <a class="pub-own" href="/u/${encodeURIComponent(UI.pub.handle)}">@${esc(UI.pub.handle)}</a> · `:'Deck · '}${isAG(deck)?`Noctem Anything Goes${S.cm.length?'':' · no commander yet'}`:isCmdrF(FMT)?`Bracket ${S.bracket} ${brkN(S.bracket)}${S.cm.length?'':' · no commander yet'}`:FMT?DFMT[FMT].n:'No format yet'}</div>
  ${UI.pub?`<h1 class="dname" id="dname">${esc(deck.name)}</h1>`:`<textarea class="dname${(deck.name||'').length>34?' long':''}" id="dname" rows="1" spellcheck="false" maxlength="120" aria-label="Deck name">${esc(deck.name)}</textarea>`}
  <div class="chips"><label class="chip${ILL.length?' bad':''}" title="${ILL.length?esc(ILL.length+' not legal in '+(DFMT[FMT]||{}).n+': '+[...new Set(ILL.map(e=>e.card.name))].join(', ')):'Which rules this deck is checked and played by'}">Format <select class="sel" id="dfmt" style="padding:1px 4px;border:0;background:none">${FMT?'':'<option value="" selected>Pick one</option>'}${Object.entries(DFMT).map(([k,o])=>`<option value="${k}"${k===FMT?' selected':''}>${o.n}</option>`).join('')}</select>${ILL.length?`<b class="fbad">${ILL.length} not legal</b>`:''}${SOON.length?`<b class="fsoon" title="${esc('Not released yet: '+SOON.map(e=>e.card.name).join(', ')+'. Fine for casual games; legal once the set comes out.')}">${SOON.length} not out yet</b>`:''}</label>${isCmdrF(FMT)?`<span class="chip${S.total!==100?' warn':''}"><b class="mono">${S.total}</b> cards</span>`:`<span class="chip${S.total<60||SIDE>15?' warn':''}"><b class="mono">${S.total}</b> main · <b class="mono">${SIDE}</b> side</span>`}<span class="chip"><b class="mono">${S.avg.toFixed(2)}</b> avg mana value</span>
   ${!isCmdrF(FMT)?'':isAG(deck)?(S.pw&&S.pw.p!=null?`<span class="chip" title="Noctem Anything Goes has no brackets. This is the power calculator's score">${BRKICO}Power ${S.pw.p.toFixed(1)}</span>`:''):`<span class="ft"><label class="chip">${BRKICO}Bracket <select class="sel" id="brk" style="padding:1px 4px;border:0;background:none">${[1,2,3,4,5].map(b=>`<option value="${b}"${b===S.bracket?' selected':''}${b<S.min&&!UI.pub?` disabled title="Locked: this deck needs bracket ${S.min} or higher"`:''}>${b} · ${brkN(b)}${b===S.auto&&!UI.pub?' (auto)':''}</option>`).join('')}</select></label>${bracketTip(S,1)}</span>${S.cedh&&!isNx(deck)?`<span class="chip cedhb" title="${S.pw&&S.pw.p!=null&&(!isNx(deck)||S.pw.nb===5)?`The power calculator measures this deck at cEDH level (${S.pw.p.toFixed(1)} power)`:'The Noctem rules place this deck in cEDH'}">${BRKICO}cEDH</span>`:''}`}
   ${UI.pub?'':(()=>{const v=visOf(deck);return `<details class="more vis"><summary class="chip" title="Who can see this deck">${VIS[v].ic}${VIS[v].n}<i class="car">▾</i></summary><div class="menu">${Object.entries(VIS).map(([k,o])=>`<button data-vis="${k}" class="${k===v?'on':''}"><span class="vi">${o.ic}</span><span><b>${o.n}</b><small>${o.d}</small></span></button>`).join('')}</div></details>`})()}
   ${deck.folder&&!UI.pub?`<button class="chip fchip" data-more="folder" title="Move to another folder">${FOLDIC}${esc(deck.folder)}</button>`:''}</div>
  ${UI.pub?(deck.desc?`<p class="ddesc" id="ddesc">${esc(deck.desc)}</p>`:''):`<input class="ddesc" id="ddesc" value="${esc(deck.desc||'')}" placeholder="Add a short description…" maxlength="160" aria-label="Deck description">`}
  <div class="baus sm">${(deck.themes||[]).slice(0,4).map(pill).join('')}${(deck.themes||[]).length>4?`<button class="bau" data-themes title="${esc(deck.themes.slice(4).join(', '))}">+${deck.themes.length-4}</button>`:''}${UI.pub?'':`<button class="bau add" data-themes title="Click to add themes" aria-label="Add themes">${deck.themes?.length?'+':'+ Add themes'}</button>`}</div></div>
  <div class="acts">${UI.pub?`<button class="btn pub-hrt${UI.pub.hearted?' on':''}" id="pubHeart" title="${UI.pub.hearted?'Remove heart':'Heart this deck'}"><svg viewBox="0 0 24 24" fill="${UI.pub.hearted?'currentColor':'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg><span>${UI.pub.hearts}</span></button><span class="chip pub-vw" title="Views"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>${UI.pub.views}</span><button class="btn" id="pubCopy">Copy to my decks</button>`:''}<button class="btn go" id="play">Play this deck</button>${UI.pub?'':'<button class="btn" id="nxBuild" type="button" title="Open the builder (B)">Build</button>'}<button class="btn" id="playtest">Playtest</button>${UI.pub&&!deck.primer?'':`<button class="btn pbtn${UI.tab==='primer'?' on':''}" data-tab="primer"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/></svg>Primer</button>`}<button class="btn" id="share">Share</button>
   <details class="more"><summary class="btn">More</summary><div class="menu">${UI.pub?`${isCmdrF(FMT)?'<button data-tab="combos">Combos <small>Commander Spellbook</small></button><hr>':''}<button data-more="export">Export</button><button data-more="hist">History</button><a href="/decks">All decks</a>`:`${isCmdrF(FMT)?'<button data-tab="recs">Recommendations <small>EDHREC</small></button><button data-tab="combos">Combos <small>Commander Spellbook</small></button><hr>':''}<button data-more="fav">${deck.fav?'Remove from favorites':'Add to favorites'}</button><button data-more="folder">${deck.folder?'Move to another folder…':'Move to folder'}</button><hr><button data-more="export">Export</button><button data-more="dup">Duplicate deck</button><button data-more="hist">History</button><hr><button data-more="usedef">Use my default printings</button><button data-more="defs">Default printings</button><hr><a href="/decks">All decks</a><button data-more="keys">Keyboard shortcuts <small>?</small></button><button data-more="del" style="color:var(--red)">Delete deck</button>`}</div></details></div></div></section>
  ${UI.tab==='primer'?`<div class="ana pv${UI.primerEdit&&UI.pfull?' full':''}">${primerHTML()}</div>`:UI.tab==='recs'?`<div class="ana pv">${recsHTML()}</div>`:UI.tab==='combos'?`<div class="ana pv">${combosHTML()}</div>`:UI.tab==='tools'?`<div class="ana pv"><div class="phead"><button class="btn sm ghost" data-tab="deck">${'Back to the deck list'}</button></div>${trainerSection()}${simSection()}</div>`:`
 <div class="tools">${UI.pub?'':`<div class="search"><label><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" placeholder="Find and add cards to ${({main:'your deck',side:'the sideboard',maybe:'Considering'})[UI.addTo]}" type="search" name="q" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Find and add cards, or search Scryfall"><span id="shint" class="shint"></span><button class="ib" data-scan title="Scan a card with your camera" aria-label="Scan a card with your camera"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><rect x="8" y="8" width="8" height="8" rx="1.5"/></svg></button></label><div class="sugg" id="sugg" role="listbox"></div></div>
  <details class="more smenu"><summary class="btn sm ghost" aria-label="Search options" title="Search options">⋯</summary><div class="menu"><div class="mh">Add to</div>${[['main','Main deck'],['side','Sideboard'],['maybe','Considering']].map(([k,n])=>`<label><input type="radio" name="addTo" value="${k}"${UI.addTo===k?' checked':''}> ${n}</label>`).join('')}<hr><div class="mh">Options</div><label><input type="checkbox" id="sLegal"${deck.sLegal===false?'':' checked'}> Only Commander-legal cards</label><hr><button data-adv>Advanced search</button><button data-tips>Search tips</button><a href="https://scryfall.com/docs/syntax" target="_blank" rel="noopener">Scryfall syntax help ↗</a></div></details>`}
  <label class="lbl tl2">View <select class="sel" id="view">${[['text','Text'],['compact','Image grid compact'],['grid','Image grid'],['stacks','Image stacks']].map(([k,n])=>`<option value="${k}"${UI.view===k?' selected':''}>${n}</option>`).join('')}</select></label>
  <label class="lbl tl2">Group <select class="sel" id="grp">${[['type','Type'],['mv','Mana value'],['color','Color'],['rarity','Rarity'],['tag','Tag'],['none','No grouping']].map(([k,n])=>`<option value="${k}"${UI.group===k?' selected':''}>${n}</option>`).join('')}</select></label>
  <label class="lbl tl2">Sort <select class="sel" id="srt">${[['mv','Mana value'],['name','Name'],['color','Color'],['rarity','Rarity'],['price','Price']].map(([k,n])=>`<option value="${k}"${UI.sort===k?' selected':''}>${n}</option>`).join('')}</select></label>
  ${UI.pub?'':'<button type="button" class="btn sm ghost" data-bulk title="Edit the whole list as text">Bulk edit</button>'}
  <details class="more"><summary class="btn sm ghost">View options</summary><div class="menu"><label><input type="checkbox" id="optPrice"${deck.showPrice?' checked':''}> Show prices in the list</label><label><input type="checkbox" id="optShow"${deck.showTags===false?'':' checked'}> Show tags in the list</label><label><input type="checkbox" id="optAuto"${deck.autoTags===false?'':' checked'}> Auto tags from card text</label></div></details>
  ${UI.filter?`<button class="chip" data-clear style="cursor:pointer">${esc(ROLES.find(r=>r.k===UI.filter)?.n||'Lands')} only · show all</button>`:''}</div>
 <nav class="gjump" id="gjump" aria-label="Jump to a section"></nav>
 <section class="dls"><div class="dlh${SHUT.has('decklist')?' shut':''}"><h2 data-shut="decklist" role="button" tabindex="0" aria-expanded="${!SHUT.has('decklist')}">Deck list <span>${S.total} cards${SHUT.has('decklist')?` · ${money(S.main.reduce((a,e)=>a+(e.card?.usd||0)*e.qty,0))} · ${S.gc.length} Game Changers`:''}</span></h2></div>
 <div class="body${UI.sres?' split':''}${SHUT.has('decklist')?' gone':''}" id="body"><aside class="side" id="side">${sideHTML()}</aside><div class="sres" id="sres"></div><div class="main" id="list">${listHTML()}</div></div>
 ${SHUT.has('decklist')?'':`<div class="bar"><div class="in"><span class="fcnt"><b>${S.total}</b> main deck</span>${isAG(deck)?`<span class="ft fbr"><span>${DFMT.anything.n}${S.pw&&S.pw.p!=null?` <b><span class="par">(</span>Power ${S.pw.p.toFixed(1)}<span class="par">)</span></b>`:''}</span></span>`:isCmdrF(fmtOf(deck))?`<span class="ft fbr" tabindex="0">${BRKICO}<span>${DFMT[fmtOf(deck)].n} <b><span class="par">(</span>Bracket ${S.bracket}<span class="par">)</span></b></span><i class="car">▾</i>${bracketTip(S)}</span>`:`<span class="ft fbr"><span>${esc(fmtOf(deck)?DFMT[fmtOf(deck)].n:'No format yet')}</span></span>`}<span class="fprice" title="TCGplayer market prices via Scryfall">${money(S.main.reduce((a,e)=>a+(e.card?.usd||0)*e.qty,0))}</span><span class="ftypes">${footHTML(S)}</span></div></div>`}</section>
 <div class="ana" id="ana">${analysisHTML(S)}
 ${pricesHTML()}<section class="sec"><h2>Tokens</h2><p class="sub">Tokens, emblems, dungeons and helper cards this deck uses.</p><div id="toks"></div></section></div>`}<div id="cardPop" class="cpop" aria-hidden="true"></div>`;
 wire();paintJump();paintTokens();paintSearch();applyShut();paintBracket();paintTrainer();paintSim();paintPower();warmImages();hydrateSetIcons();fitSide();upgradeSelects(document);if(UI.tab!=='deck')hydrateImages()}
function paintJump(){const el=$('gjump');if(!el||!deck)return;if(!UI.sres)UI.mview='res';const b=$('body');if(b)b.classList.toggle('mdeck',!!UI.sres&&UI.mview==='deck');
 const n=deck.cards.filter(inPlay).reduce((a,e)=>a+e.qty,0);
 el.innerHTML=UI.sres?`<button type="button" data-mview="res" class="${UI.mview==='deck'?'':'on'}">Results</button><button type="button" data-mview="deck" class="${UI.mview==='deck'?'on':''}">Your deck <span>${n}</span></button>`
  :`<button type="button" data-gj="" aria-label="Back to top"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>`+groups().map(g=>`<button type="button" data-gj="${esc(g.k)}">${esc(g.k)} <span>${g.n}</span></button>`).join('')}
function rerenderList(){paintJump();const st=$('side')?.scrollTop||0;$('list').innerHTML=listHTML();$('side').innerHTML=sideHTML();$('side').scrollTop=st;hydrateSetIcons();upgradeSelects($('side'));fitSide()}
function change(){const keep=[...document.querySelectorAll('details.more[open]')].map(d=>d.querySelector('summary')?.textContent);saveSoon();const y=scrollY,st=$('side')?.scrollTop||0,ls=$('list')?.scrollTop||0,rs=$('sres')?.scrollTop||0;render();scrollTo(0,y);if($('side'))$('side').scrollTop=st;if($('list'))$('list').scrollTop=ls;if($('sres'))$('sres').scrollTop=rs;document.querySelectorAll('details.more').forEach(d=>{if(keep.includes(d.querySelector('summary')?.textContent))d.setAttribute('open','')})}
function wire(){
 if(UI.pub){if($('dfmt'))$('dfmt').disabled=true;if($('brk'))$('brk').disabled=true}
 {const dn=$('dname'),fit=()=>{if(dn.tagName!=='TEXTAREA')return;dn.classList.toggle('long',dn.value.length>34);dn.style.height='auto';dn.style.height=dn.scrollHeight+'px'};fit();requestAnimationFrame(fit);dn.oninput=e=>{const v=e.target.value.replace(/[\r\n]+/g,' ');if(v!==e.target.value)e.target.value=v;deck.name=v;saveSoon();fit()};dn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();dn.blur()}}}
 if($('ddesc'))$('ddesc').oninput=e=>{deck.desc=e.target.value;saveSoon()};
 if($('brk'))$('brk').onchange=e=>{const v=Math.max(+e.target.value,stats().min),bk=isNx(deck)?'nbracket':'bracket';if(v===stats().auto)delete deck[bk];else deck[bk]=v;UI.rec=null;change()};
 if(!UI.pub&&!BNP&&!pwFresh(deck)){clearTimeout(window.__pwBg);window.__pwBg=setTimeout(()=>{if(deck&&!UI.pub&&!pwFresh(deck)&&deck.cards.filter(e=>e.section==='main'&&e.card).reduce((a,e)=>a+e.qty,0)>=30)powerCalc()},1500)}
 $('dfmt').onchange=e=>{deck.format=e.target.value||undefined;UI.rec=null;if(!isCmdrF(deck.format)&&(UI.tab==='recs'||UI.tab==='combos'))UI.tab='deck';change();if(UI.sres&&UI.sres.raw)runSearch(UI.sres.raw);
  const n=illegalCards(deck).length,nm=(DFMT[fmtOf(deck)]||{}).n;
  toast(n?`${nm}: ${n} card${n===1?' isn\u2019t':'s aren\u2019t'} legal here. They\u2019re outlined in red.`:`${nm}: every card is legal.`)};
 $('play').onclick=()=>{saveNow();try{localStorage.setItem('tt.pick',deck.id)}catch(e){}location.href='/play'};
 if($('playtest'))$('playtest').onclick=goPlaytest;
 $('share').onclick=()=>shareOpen();
 if($('pubHeart'))$('pubHeart').onclick=async()=>{if(!TTAccount.user()){toast('Sign in to heart decks');return}
  try{const r=await TTAccount.api('POST','/d/'+encodeURIComponent(UI.pub.handle)+'/'+encodeURIComponent(UI.pub.id)+'/heart');
   UI.pub.hearted=!!r.hearted;UI.pub.hearts=r.hearts;const b=$('pubHeart');b.classList.toggle('on',UI.pub.hearted);b.querySelector('svg').setAttribute('fill',UI.pub.hearted?'currentColor':'none');b.querySelector('span').textContent=UI.pub.hearts}
  catch(e){toast(e.message||'Could not update heart')}};
 if($('pubCopy'))$('pubCopy').onclick=()=>{const nd={...JSON.parse(JSON.stringify(deck)),id:'d'+Date.now(),name:deck.name,at:Date.now()};delete nd.folder;['hist','hstart','created'].forEach(x=>delete nd[x]);const all=load();all.unshift(nd);store(all);toast('Saved to your decks');location.href='/decks#d='+encodeURIComponent(nd.id)};
 if(UI.tab!=='deck'){const t=$('primerTxt');if(t){t.oninput=pchange;t.onkeydown=e=>{if(!(e.ctrlKey||e.metaKey))return;const k={b:1,i:2,k:8}[e.key.toLowerCase()];if(k){e.preventDefault();ptool(k)}}}
  const rc=$('recCat');if(rc)rc.onchange=e=>{UI.recCat=e.target.value;render()};
  const rs=$('recSrc');if(rs)rs.onchange=e=>{const v=e.target.value;UI.recNoDeck=v!=='deck';UI.recBr=v==='deck'?undefined:+v;UI.recCat='all';loadRecs()};return}
 $('grp').onchange=e=>{UI.group=deck.group=e.target.value;change()};
 $('srt').onchange=e=>{UI.sort=deck.sort=e.target.value;saveSoon();rerenderList()};
 $('view').onchange=e=>{UI.view=deck.view=e.target.value;change()};
 $('optPrice').onchange=e=>{deck.showPrice=e.target.checked;change()};
 $('optShow').onchange=e=>{deck.showTags=e.target.checked;change()};
 $('optAuto').onchange=e=>{deck.autoTags=e.target.checked;change()};
 searchWire()}
document.addEventListener('click',e=>{if(!deck)return;const t=e.target;
 const gj=t.closest('[data-gj]');if(gj){if(!gj.dataset.gj){scrollTo({top:0,behavior:'smooth'});const l=$('list');if(l)l.scrollTop=0;return}const h=[...document.querySelectorAll('#list [data-gmenu]')].find(b=>b.dataset.gmenu===gj.dataset.gj);if(h)h.closest('.grp').scrollIntoView({block:'start',behavior:'smooth'});return}
 const mv=t.closest('[data-mview]');if(mv){UI.mview=mv.dataset.mview;paintJump();scrollTo({top:Math.min(scrollY,$('body').getBoundingClientRect().top+scrollY-130)});return}
 const tab=t.closest('[data-tab]');if(tab){t.closest('details')?.removeAttribute('open');const k=tab.dataset.tab;UI.tab=UI.tab===k&&k==='primer'?'deck':k;UI.primerEdit=false;UI.pdraft=undefined;
  if(UI.tab==='recs'&&!(UI.rec&&UI.rec.slug===cmdSlug()&&UI.rec.lists))loadRecs();else if(UI.tab==='combos'&&!UI.cmb?.inDeck)findCombos();else render();scrollTo(0,0);return}
 const vs=t.closest('[data-vis]');if(vs){t.closest('details')?.removeAttribute('open');setVis(deck,vs.dataset.vis);toast(VIS[deck.vis].n+': '+VIS[deck.vis].d);change();return}
 const pr=t.closest('[data-primer]');if(pr){const k=pr.dataset.primer;if(k==='done'){deck.primer=(UI.pdraft??deck.primer??'').trim();saveNow();toast('Primer saved')}
  UI.primerEdit=k==='edit';UI.pdraft=undefined;if(!UI.primerEdit)UI.pfull=false;render();if(UI.primerEdit)$('primerTxt')?.focus();return}
 const pm=t.closest('[data-pmode]');if(pm){UI.pdraft=$('primerTxt')?.value;UI.pmode=pm.dataset.pmode;render();$('primerTxt')?.focus();return}
 if(t.closest('[data-pfull]')){UI.pdraft=$('primerTxt')?.value;UI.pfull=!UI.pfull;render();return}
 const ptb=t.closest('[data-pt]');if(ptb){ptool(+ptb.dataset.pt);return}
 const pmb=t.closest('[data-pm]');if(pmb){const ta=$('primerTxt');ta.setRangeText('{'+pmb.dataset.pm+'}',ta.selectionStart,ta.selectionEnd,'end');pchange();return}
 const cx=t.closest('[data-cx]');if(cx){ctxAct(cx.dataset.cx);return}
 const wasC=$('ctx')?.classList.contains('show')?CTX:null;if(!t.closest('#ctx'))ctxHide();
 const dr=t.closest('[data-drop]');if(dr){e.preventDefault();e.stopPropagation();dropOne(+dr.dataset.drop);return}
 const sd=t.closest('[data-sdec]');if(sd&&UI.sres){const c=UI.sres.cards[+sd.dataset.sdec],n=dedupe(c.name),to=UI.sres.to||UI.addTo||'main';let i=deck.cards.findIndex(x=>x.card&&x.card.name===n&&x.section===to);if(i<0&&to==='main')i=deck.cards.findIndex(x=>x.card&&x.card.name===n&&x.section==='cmdr');if(i>=0)dropOne(i);return}
 const dd=t.closest('[data-dctx]');if(dd){e.preventDefault();e.stopPropagation();if(wasC?.kind==='d'&&wasC.i===+dd.dataset.dctx)return;const r=dd.getBoundingClientRect();ctxShow(r.left,r.bottom+4,{kind:'d',i:+dd.dataset.dctx});return}
 const qb=t.closest('.tl .qb');if(qb){e.preventDefault();e.stopPropagation();const i=+qb.closest('[data-i]').dataset.i;if(wasC?.kind==='q'&&wasC.i===i)return;const r=qb.getBoundingClientRect();ctxShow(r.left-40,r.bottom+4,{kind:'q',i});return}
 const sx=t.closest('[data-sctx]');if(sx){if(wasC?.kind==='s'&&wasC.card===UI.sres.cards[+sx.dataset.sctx])return;const r=sx.getBoundingClientRect();ctxShow(r.left,r.bottom+4,{kind:'s',card:UI.sres.cards[+sx.dataset.sctx]});return}
 const tfp=t.closest('[data-tokflip]');if(tfp){e.preventDefault();e.stopPropagation();const id=tfp.dataset.tokflip,fl=UI.tokFlip||(UI.tokFlip=new Set());fl.has(id)?fl.delete(id):fl.add(id);paintTokens();return}
 const fp=t.closest('[data-flip]');if(fp){e.preventDefault();e.stopPropagation();const i=+fp.dataset.flip;UI.flip.has(i)?UI.flip.delete(i):UI.flip.add(i);rerenderList();return}
 const gm=t.closest('[data-gmenu]');if(gm){const g=groups().find(x=>x.k===gm.dataset.gmenu);if(g){const r=gm.getBoundingClientRect();ctxShow(r.left,r.bottom+4,{kind:'g',k:g.k,items:g.items})}return}
 if(t.closest('[data-scan]')){e.preventDefault();scanStart();return}
 if(t.closest('[data-prices]')){updatePrices(true);return}
 const ck=t.closest('[data-ck]');if(ck){ckBuy(deck.cards.filter(inPlay));return}
 const dt=t.closest('[data-details]');if(dt){cardDetails(+dt.dataset.details);return}
 if(t.closest('[data-themes]')){themePick();return}
 if(t.closest('[data-bulk]')){openBulk();return}
 if(t.closest('[data-adv]')){t.closest('details')?.removeAttribute('open');advOpen();return}
 if(t.closest('[data-tips]')){t.closest('details')?.removeAttribute('open');tipsOpen();return}
 if(t.closest('[data-sclose]')){UI.sres=null;UI.sfull=false;$('body')?.classList.remove('sfull');paintSearch();return}
 if(t.closest('[data-sfull]')){UI.sfull=!UI.sfull;$('body')?.classList.toggle('sfull',UI.sfull);paintSearch();return}
 const sa=t.closest('[data-sadd]');if(sa&&UI.sres){const c=UI.sres.cards[+sa.dataset.sadd];addEntry(c,dedupe(c.name),UI.sres.to||UI.addTo||'main',UI.sres.qty||1);return}
 const rv=t.closest('[data-recview]');if(rv){UI.recView=rv.dataset.recview;render();return}
 const mo=t.closest('[data-more]');if(mo){t.closest('details')?.removeAttribute('open');const k=mo.dataset.more;
  if(k==='hist'){openHistory();return}
  if(k==='keys')keysOpen();
  if(k==='fav'){deck.fav=!deck.fav;toast(deck.fav?'Added to favorites':'Removed from favorites');change()}
  if(k==='folder'){pickFolder(deck.folder).then(f=>{if(f===null)return;if(f)deck.folder=f;else delete deck.folder;toast(f?'Moved to '+f:'Taken out of the folder');change()})}
  if(k==='export')exportOpen();
  if(k==='copy')navigator.clipboard.writeText(exportText()).then(()=>toast('List copied'),()=>toast('Copy blocked by the browser'));
  if(k==='download'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportText()],{type:'text/plain'}));a.download=(deck.name||'deck').replace(/[^\w\- ]+/g,'')+'.txt';a.click()}
  if(k==='usedef'){useDefaults();return}
  if(k==='defs'){openDefaults();return}
  if(k==='dup'){saveNow();const nd={...JSON.parse(JSON.stringify(deck)),id:'d'+Date.now(),name:deck.name+' (copy)',at:Date.now()};['hist','hstart','created'].forEach(x=>delete nd[x]);const all=load();all.unshift(nd);store(all);location.hash='d='+nd.id;toast('Duplicated')}
  if(k==='del'){const id=deck.id;askConfirm(`Delete "${deck.name}"? This can't be undone.`,'Delete deck',1).then(ok=>{if(!ok)return;store(load().filter(d=>d.id!==id));location.hash=''})}
  return}
 const ar=t.closest('[data-addrec]');if(ar){e.preventDefault();addCard(ar.dataset.addrec,ar.dataset.to||'maybe');return}
 const row=t.closest('[data-i]');if(row&&$('list')?.contains(row)){const i=+row.dataset.i;UI.sel=UI.sel===i?-1:i;rerenderList();return}
 const a=t.closest('button[data-a]');if(a){const s=deck.cards[UI.sel];if(!s)return;const k=a.dataset.a;
  if(k==='plus')s.qty++;else if(k==='minus'){s.qty--;if(s.qty<=0){deck.cards.splice(UI.sel,1);UI.sel=-1}}else if(k==='del'){deck.cards.splice(UI.sel,1);UI.sel=-1}
  else if(k==='cmdr'){if(s.section==='cmdr')s.section='main';else toast(setCommander(deck.cards,s).text)}
  else if(k==='art'){openPrints(s);return}
  change();return}
 const ut=t.closest('#side [data-untag]');if(ut){const s=deck.cards[UI.sel],[kind,...rest]=ut.dataset.untag.split(':');dropTag(s,kind,rest.join(':'));change();return}
 const r=t.closest('[data-role]');if(r){const s=deck.cards[UI.sel];const cur=new Set(rolesOf(s));cur.has(r.dataset.role)?cur.delete(r.dataset.role):cur.add(r.dataset.role);s.roles=[...cur];change();return}
 const f=t.closest('[data-filter]');if(f){UI.filter=f.dataset.filter==='lands'?null:f.dataset.filter;render();scrollTo({top:$('list').getBoundingClientRect().top+scrollY-140,behavior:'smooth'});return}
 if(t.closest('[data-clear]')){UI.filter=null;change();return}
 const h=t.closest('[data-hand]');if(h&&h.dataset.hand==='playtest'){goPlaytest();return}if(h){const pool=[];for(const x of deck.cards)if(x.section==='main')for(let k=0;k<x.qty;k++)pool.push(cardName(x));
  for(let k=pool.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[pool[k],pool[j]]=[pool[j],pool[k]]}
  if(h.dataset.hand==='new'){UI.deckOrder=pool;UI.hand=pool.slice(0,7);UI.handFrom=7}else{const o=UI.deckOrder||pool;if(UI.handFrom<o.length)UI.hand.push(o[UI.handFrom++])}
  const y=scrollY;render();scrollTo(0,y);return}});
document.addEventListener('change',e=>{if(!deck)return;const m=e.target.closest('select[data-a="move"]');if(!m)return;const s=deck.cards[UI.sel];if(!s)return;s.section=m.value==='main'&&s.section==='cmdr'?'cmdr':m.value;change()});
function addTag(s,kind,raw){const v=String(raw||'').trim().replace(/^#!?/,'');if(!v||!s)return false;
 if(kind==='d')s.tags=[...new Set([...(s.tags||[]),v])];else{const n=cardName(s);GT[n]=[...new Set([...(GT[n]||[]),v])];saveGT()}saveSoon();return true}
function dropTag(s,kind,tag){if(kind==='d')s.tags=(s.tags||[]).filter(x=>x!==tag);else{const n=cardName(s);GT[n]=(GT[n]||[]).filter(x=>x!==tag);if(!GT[n].length)delete GT[n];saveGT()}saveSoon()}
document.addEventListener('change',e=>{if(!deck)return;const inp=e.target.closest('#side [data-tagin]');if(!inp)return;if(addTag(deck.cards[UI.sel],inp.dataset.tagin,inp.value)){inp.value='';setTimeout(change,0)}});
document.addEventListener('keydown',e=>{if(!deck||e.key!=='Enter')return;const inp=e.target.closest('#side [data-tagin]');if(inp){e.preventDefault();const k=inp.dataset.tagin;if(addTag(deck.cards[UI.sel],k,inp.value)){inp.value='';setTimeout(()=>{change();$('side')?.querySelector(`[data-tagin="${k}"]`)?.focus()},0)}}});
document.addEventListener('click',e=>{if(!deck||UI.sel<0||UI.tab!=='deck')return;const t=e.target;
 if(t.closest('#side,#list [data-i],#ctx,#fsm,.ovl,.more,.tools,.banner,.sres,.dlh,.bar,button,a,input,select,label'))return;
 UI.sel=-1;rerenderList()});
const IMGOK=new Set();function preload(u){if(!u||IMGOK.has(u))return Promise.resolve();return new Promise(r=>{const im=new Image();im.onload=im.onerror=()=>{IMGOK.add(u);r()};im.src=u})}
let hovTok=0;
function peekTo(i){const e=deck.cards[i],pk=document.querySelector('#side .peek');if(!pk||!e?.card)return false;
 if(!!e.foil!==pk.classList.contains('foil')){if(e.foil)pk.style.setProperty('--fd',foilD());pk.classList.toggle('foil',!!e.foil)}
 const fl=e.card.back&&UI.flip.has(i),u=fl?(e.card.backBig||e.card.back):(e.card.big||e.card.img),tok=++hovTok;
 let a=pk.querySelector('img.pa'),b=pk.querySelector('img.pb');
 if(!a){pk.innerHTML=`<img class="pa on" alt=""><img class="pb" alt="">`;a=pk.querySelector('img.pa');b=pk.querySelector('img.pb')}
 const cur=a.classList.contains('on')?a:b,nxt=cur===a?b:a;if(cur.getAttribute('src')===u)return true;
 const show=()=>{if(tok!==hovTok)return;nxt.src=u;nxt.alt=e.card.name;nxt.classList.add('on');cur.classList.remove('on')};
 IMGOK.has(u)?show():(preload(u).then(show),cur.style.opacity=cur.style.opacity);return true}
document.addEventListener('mouseover',e=>{if(!deck||UI.sel>=0)return;const row=e.target.closest('#list [data-i]');if(!row)return;const i=+row.dataset.i;if(i===UI.hover)return;UI.hover=i;clearTimeout(UI.warmT);UI.warmT=setTimeout(()=>{if(UI.hover===i)cdWarm(i)},600);
 if(!peekTo(i)&&$('side')){$('side').innerHTML=sideHTML();hydrateSetIcons();upgradeSelects($('side'))}});
function warmImages(){}
