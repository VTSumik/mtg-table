'use strict';
let UI={flip:new Set(),view:'text',group:'type',sort:'mv',sel:-1,hover:-1,filter:null,hand:[],handFrom:0,tab:'deck',addTo:'main',rec:null};
async function openDeck(d,pub){deck=d;UI={...UI,pub:pub||null,flip:new Set(),sres:null,view:d.view||(matchMedia('(max-width:700px)').matches?'compact':'text'),group:d.group||'type',sort:d.sort||'mv',sel:-1,hover:-1,filter:null,hand:[],tab:'deck',rec:null};document.title=d.name+' · Noctem Tabletop';render();
 try{if(await refreshCards(deck)){saveNow();render()}}catch(e){}
 loadTokens();updatePrices()}
function listKey(d){const m=new Map();for(const e of d.cards||[])if(e.card&&(e.section==='main'||e.section==='cmdr')){const k=e.section[0]+e.card.name;m.set(k,(m.get(k)||0)+(e.qty||1))}let h=0;for(const k of [...m.keys()].sort()){const s=k+'*'+m.get(k);for(let i=0;i<s.length;i++)h=(Math.imul(h,31)+s.charCodeAt(i))|0}return(h>>>0).toString(36)+'.'+m.size}
const pwFresh=d=>!!(d&&d.pw&&d.pw.k===listKey(d)&&(!isNx(d)||d.pw.nb!=null));
function stats(){const main=deck.cards.filter(inPlay),cm=main.filter(e=>e.section==='cmdr'&&e.card),lib=main.filter(e=>e.section!=='cmdr');
 const total=main.reduce((n,e)=>n+e.qty,0),libN=lib.reduce((n,e)=>n+e.qty,0),ci=new Set(cm.flatMap(e=>e.card.ci));
 const nonland=lib.filter(e=>e.card&&!isLand(e.card)),lands=lib.filter(e=>e.card&&isLand(e.card)).reduce((n,e)=>n+e.qty,0);
 const nlN=nonland.reduce((n,e)=>n+e.qty,0),avg=nlN?nonland.reduce((n,e)=>n+e.card.cmc*e.qty,0)/nlN:0;
 const role={};for(const r of ROLES)role[r.k]=lib.filter(e=>rolesOf(e).includes(r.k)).reduce((n,e)=>n+e.qty,0);
 if(isNx(deck)&&window.NOCTEM&&typeof noctemRules==='function'){const R=noctemRules(),pw=pwFresh(deck)?deck.pw:null,rf=R.tier,ent=l=>{const k=new Set(l.map(c=>ckey(c.name)));return main.filter(e=>e.card&&k.has(ckey(e.card.name)))};
  const auto=pw?Math.max(+pw.nb||rf,rf):rf,min=pw?Math.max(rf,+pw.nf||1,+pw.nb||1):rf,bracket=Math.max(deck.nbracket||auto,min);
  return{main,cm,lib,total,libN,ci,nonland,lands,avg,role,gc:ent(R.ecl),fm:ent(R.fast),bracket,auto,min,rf,pw,cedh:bracket===5,noctem:R}}
 const gc=main.filter(e=>e.card&&isGC(e.card)),fm=gc.filter(e=>PBLN.fm.has(ckey(e.card.name)));
 const rf=gc.length>6||fm.length>3?5:gc.length>3||fm.length?4:gc.length?3:1,guess=Math.max(rf,2),pw=pwFresh(deck)?deck.pw:null;
 const auto=pw?Math.max(+pw.b||guess,rf):guess,min=pw?Math.max(rf,+pw.f||1,+pw.b||1):rf,bracket=Math.max(deck.bracket||auto,min);
 return{main,cm,lib,total,libN,ci,nonland,lands,avg,role,gc,fm,bracket,auto,min,rf,pw,cedh:!!pw&&pw.t==='cEDH'}}
function warnings(S){const w=[],miss=deck.cards.filter(e=>!e.card);
 if(miss.length)w.push(['bad',`<b>${miss.length} not found on Scryfall:</b> ${miss.map(e=>esc(e.asked)).join(', ')}. Check the spelling.`]);
 const F=fmtOf(deck);
 if(!isCmdrF(F))return warnings60(S,F,w);
 if(!S.cm.length)w.push(['warn','<b>No commander set.</b> Pick a legendary creature and choose "Make commander".']);
 {const pi=pairIssue(deck);if(pi)w.push(['bad',`<b>Commanders don't pair:</b> ${esc(pi)}`])}
 const noMax=S.cm.some(e=>/no maximum deck size/i.test(e.card.oracle||'')||/^whtz, the bibliophile/i.test(e.card.name||''));
 if(noMax?S.total<100:S.total!==100)w.push(['warn',noMax?`<b>${S.total} cards</b> including the commander. Your commander removes the maximum, but you still need at least 100.`:`<b>${S.total} cards</b> including the commander. Commander decks are exactly 100.`]);
 if(S.cm.length){const off=S.lib.filter(e=>e.card&&e.card.ci.some(c=>!S.ci.has(c)));if(off.length)w.push(['warn',`<b>Outside your commander's colours:</b> ${off.map(e=>esc(e.card.name)).join(', ')}`])}
 const dup=S.main.filter(e=>e.card&&e.qty>1&&!/basic/i.test(e.card.type)&&!/any number of cards named/i.test(e.card.oracle));if(dup.length)w.push(['warn',`<b>Singleton:</b> more than one copy of ${dup.map(e=>esc(e.card.name)).join(', ')}`]);
 const bans=S.main.filter(e=>e.card&&legalIn(e.card,F)==='banned');if(bans.length)w.push(['warn',`<b>Banned in ${DFMT[F].n}:</b> ${bans.map(e=>esc(e.card.name)).join(', ')}`]);
 if(F==='noctem'&&window.NOCTEM&&NOCTEM.cedhBuild){const why=NOCTEM.cedhBuild(S.cm.map(e=>e.card.name),deck.cards.filter(e=>e.section==='main'&&e.card).map(e=>({name:e.card.name,type:e.card.type,qty:e.qty})));if(why)w.push(['warn',`<b>This is a cEDH Dack build:</b> ${esc(why)}. Built this way, Dack plays in Noctem cEDH (Bracket 5), not Noctem Commander.`])}
 if(F==='noctem'&&window.NOCTEM){const nl=S.cm.filter(e=>e.card&&!NOCTEM.canLead(e.card.name));if(nl.length)w.push(['warn',`<b>Can't lead a Noctem Commander deck:</b> ${nl.map(e=>esc(e.card.name)).join(', ')}. ${nl.length===1?'It is':'They are'} a commander in Noctem cEDH only, and fine in the 99.`])}
 if(F==='noctem'){if(S.gc.length>NE_LIMIT[S.bracket])w.push(['warn',`<b>${S.gc.length} Eclipses:</b> bracket ${S.bracket} allows ${NE_LIMIT[S.bracket]===0?'none':'up to '+NE_LIMIT[S.bracket]}.`]);if(S.fm.length>NF_LIMIT[S.bracket])w.push(['warn',`<b>${S.fm.length} fast mana Eclipse${S.fm.length===1?'':'s'}:</b> bracket ${S.bracket} allows ${NF_LIMIT[S.bracket]===0?'none':'up to '+NF_LIMIT[S.bracket]}.`]);if(S.noctem&&S.noctem.lotusBad)w.push(['bad',`<b>Jeweled Lotus:</b> in Noctem every commander has to cost 5 or more to play it, and ${S.noctem.lotusBad.map(esc).join(' and ')} ${S.noctem.lotusBad.length===1?'costs':'cost'} less.`])}
 if(F!=='noctem'&&S.gc.length>GC_LIMIT[S.bracket])w.push(['warn',`<b>${S.gc.length} Game Changers:</b> bracket ${S.bracket} allows ${GC_LIMIT[S.bracket]===0?'none':'up to '+GC_LIMIT[S.bracket]}.`]);
 if(F!=='noctem'&&S.fm.length>FM_LIMIT[S.bracket])w.push(['warn',`<b>${S.fm.length} fast-mana Game Changer${S.fm.length===1?'':'s'}:</b> bracket ${S.bracket} allows ${FM_LIMIT[S.bracket]===0?'none':'up to '+FM_LIMIT[S.bracket]} from the Permanent Fast Mana category.`]);
 const un=S.main.filter(e=>e.card&&e.card.released>TODAY);if(un.length)w.push(['info',`<b>Not released yet:</b> ${un.map(e=>esc(e.card.name)).join(', ')}. Fine for casual games.`]);
 return w}
const TYPEICON={Commander:'ms-commander',Creatures:'ms-creature',Planeswalkers:'ms-planeswalker',Battles:'ms-battle',Instants:'ms-instant',Sorceries:'ms-sorcery',Artifacts:'ms-artifact',Enchantments:'ms-enchantment',Lands:'ms-land'};
const RAR=['mythic','rare','uncommon','common'],RARN={mythic:'Mythic',rare:'Rare',uncommon:'Uncommon',common:'Common'};
const colourKey=c=>{const cs=(c.colors&&c.colors.length?c.colors:c.ci)||[];return cs.length===0?(isLand(c)?7:6):cs.length>1?5:'WUBRG'.indexOf(cs[0])};
const COLG=['White','Blue','Black','Red','Green','Multicolor','Colorless','Lands'];
function groupKeys(x){const e=x.e,c=e.card;if(x.e.section==='cmdr')return['Commander'];if(!c)return['Not found'];
 switch(UI.group){
  case 'mv':return[isLand(c)?'Lands':'Mana value '+(c.cmc>=7?'7+':Math.round(c.cmc))];
  case 'color':return[COLG[colourKey(c)]];
  case 'rarity':return[RARN[c.rarity]||'Special'];
  case 'tag':{const t=shownTags(e);return t.length?t:['No tag']}
  case 'none':return['All cards'];
  default:return[typeOf(e)]}}
function groupOrder(){switch(UI.group){
  case 'mv':return['Commander','Not found',...[0,1,2,3,4,5,6].map(n=>'Mana value '+n),'Mana value 7+','Lands'];
  case 'color':return['Commander','Not found',...COLG];
  case 'rarity':return['Commander','Not found',...RAR.map(r=>RARN[r]),'Special'];
  case 'tag':return null;
  case 'none':return['Commander','Not found','All cards'];
  default:return['Commander','Not found',...GROUPS.map(g=>g[0]),'Other']}}
function sorter(){const nm=x=>x.e.card?.name||x.e.asked,mv=x=>x.e.card?.cmc||0;
 const by={name:(a,b)=>nm(a).localeCompare(nm(b)),mv:(a,b)=>mv(a)-mv(b)||nm(a).localeCompare(nm(b)),
  color:(a,b)=>(a.e.card?colourKey(a.e.card):9)-(b.e.card?colourKey(b.e.card):9)||mv(a)-mv(b)||nm(a).localeCompare(nm(b)),
  rarity:(a,b)=>RAR.indexOf(a.e.card?.rarity)-RAR.indexOf(b.e.card?.rarity)||nm(a).localeCompare(nm(b)),
  price:(a,b)=>(b.e.card?.usd||0)-(a.e.card?.usd||0)||nm(a).localeCompare(nm(b))};return by[UI.sort]||by.mv}
function groups(){const list=deck.cards.map((e,i)=>({e,i})).filter(x=>inPlay(x.e)),G=new Map();
 for(const x of list){if(UI.filter&&!rolesOf(x.e).includes(UI.filter))continue;for(const k of groupKeys(x)){if(!G.has(k))G.set(k,[]);G.get(k).push(x)}}
 let order=groupOrder();if(!order){const rest=[...G.keys()].filter(k=>!['Commander','Not found','No tag'].includes(k)).sort((a,b)=>G.get(b).length-G.get(a).length);order=['Commander','Not found',...rest,'No tag']}
 return order.filter(k=>G.has(k)).map(k=>({k,items:G.get(k).sort(sorter()),n:G.get(k).reduce((n,x)=>n+x.e.qty,0)}))}
function cardName(e){return e.card?e.card.name:e.asked}
let LCI=null;
function pairKind(c){const o=String(c.oracle||''),t=String(c.type||''),nm=String(c.name||'').split(' // ')[0];
 const pw=(o.match(/(?:^|\n)Partner with ([^\n(]+?)\s*(?:\(|\n|$)/)||[])[1],pg=pw?null:(o.match(/(?:^|\n)Partner(?:\u2014([^\n(]+?))?\s*(?:\(|\n|$)/)||null);
 return{nm,pw:pw?pw.trim().toLowerCase():null,pg:pg?(pg[1]||'').trim().toLowerCase():null,ff:/(?:^|\n)Friends forever\b/.test(o),bgc:/(?:^|\n)Choose a Background\b/i.test(o),bg:/\bBackground\b/.test(t)&&/\bEnchantment\b/.test(t),dc:/(?:^|\n)Doctor's companion\b/.test(o),doc:/\bTime Lord\b/.test(t)&&/\bDoctor\b/.test(t)}}
function pairOk(a,b){const A=pairKind(a),B=pairKind(b),bare=c=>!String(c.oracle||'').trim()&&!/\bBackground\b/.test(String(c.type||''));if(bare(a)||bare(b))return true;
 if(A.pw||B.pw)return !!(A.pw&&B.pw&&A.pw===B.nm.toLowerCase()&&B.pw===A.nm.toLowerCase());
 if(A.pg!==null&&B.pg!==null&&A.pg===B.pg)return true;
 if(A.ff&&B.ff)return true;
 if((A.bgc&&B.bg)||(B.bgc&&A.bg))return true;
 if((A.dc&&B.doc)||(B.dc&&A.doc))return true;
 return false}
function pairIssue(d){const cm=(d&&d.cards||[]).filter(e=>e.section==='cmdr'&&e.card);if(cm.length<2)return '';if(cm.length>2)return 'A deck can have two commanders at most.';
 return pairOk(cm[0].card,cm[1].card)?'':`${cm[0].card.name} and ${cm[1].card.name} can't lead together. Two commanders need Partner, Friends forever, Choose a Background with a Background, or Doctor's companion with a Doctor.`}
function noctemIssue(d,e){if(!d||fmtOf(d)!=='noctem'||!window.NOCTEM||!e||!e.card)return '';const c=e.card,k=ckey(c.name);
 if(e.section==='cmdr'&&!NOCTEM.canLead(c.name))return 'A commander in Noctem cEDH only. Fine in the 99.';
 if(k==='jeweled lotus'&&e.section!=='cmdr'){const cheap=d.cards.filter(x=>x.section==='cmdr'&&x.card&&(x.card.cmc||0)<5);if(cheap.length)return `Not legal here: in Noctem, Jeweled Lotus needs every commander to cost 5 or more, and ${cheap.map(x=>x.card.name).join(' and ')} ${cheap.length===1?'costs':'cost'} less.`}
 return ''}
function cardIssue(e){if(!inPlay(e))return null;if(!e.card)return{k:'bad',m:'Not found on Scryfall. Check the spelling.'};const c=e.card;
 const F=fmtOf(deck);
 if(!isCmdrF(F)){const L=legalIn(c,F),nm=DFMT[F]?DFMT[F].n:'';
  if(L==='banned')return{k:'bad',m:`Banned in ${nm}.`};
  if(c.released>TODAY)return{k:'soon',m:'Not legal yet: this card hasn\'t been officially released.'};
  if(L==='not_legal')return{k:'bad',m:`Not legal in ${nm}.`};
  if(e.section!=='side'&&e.qty>(L==='restricted'?1:4)&&!/basic/i.test(c.type)&&!/any number of cards named/i.test(c.oracle||''))return{k:'bad',m:L==='restricted'?'Restricted: one copy only.':'Four copies at most.'};
  return null}
 if(legalIn(c,F)==='banned')return{k:'bad',m:`Banned in ${DFMT[F].n}.`};
 {const nm=noctemIssue(deck,e);if(nm)return{k:'bad',m:nm}}
 if(e.section==='cmdr'){const pi=pairIssue(deck);if(pi)return{k:'bad',m:pi}}
 if(e.section!=='cmdr'&&LCI&&LCI.size&&c.ci.some(x=>!LCI.has(x)))return{k:'bad',m:'Outside your commander\'s colors.'};
 if(e.qty>1&&!/basic/i.test(c.type)&&!/any number of cards named/i.test(c.oracle||''))return{k:'bad',m:'Commander is singleton: only one copy allowed.'};
 if(c.released>TODAY)return{k:'soon',m:'Not legal yet: this card hasn\'t been officially released.'};
 if(c.legal==='not_legal')return{k:'bad',m:'Not legal in Commander.'};
 return null}
function warnings60(S,F,w){
 const name=DFMT[F]?DFMT[F].n:'this format',side=deck.cards.filter(e=>e.section==='side');
 if(!F)w.push(['warn','<b>No format picked.</b> Choose one from the Format chip so the deck can be checked and played in ranked.']);
 if(S.cm.length)w.push(['warn',`<b>${name} has no commander.</b> Move ${S.cm.map(e=>esc(e.card.name)).join(', ')} into the deck.`]);
 if(S.total<60)w.push(['warn',`<b>${S.total} cards.</b> ${name} decks need at least 60.`]);
 const sideN=side.reduce((n,e)=>n+e.qty,0);if(sideN>15)w.push(['warn',`<b>${sideN} sideboard cards.</b> The limit is 15.`]);
 const all=new Map();for(const e of [...S.main,...side])if(e.card)all.set(e.card.name,(all.get(e.card.name)||0)+e.qty);
 const many=[...all].filter(([n,q])=>{const c=deck.cards.find(e=>e.card&&e.card.name===n).card;return !/basic/i.test(c.type)&&!/any number of cards named/i.test(c.oracle||'')&&q>(legalIn(c,F)==='restricted'?1:4)});
 if(many.length)w.push(['warn',`<b>Too many copies</b> (4 at most, 1 if restricted): ${many.map(([n,q])=>esc(n)+' ×'+q).join(', ')}`]);
 if(F){const cards=[...S.main,...side].filter(e=>e.card);
  const out=e=>!(e.card.released>TODAY);
  const ban=cards.filter(e=>out(e)&&legalIn(e.card,F)==='banned');if(ban.length)w.push(['bad',`<b>Banned in ${name}:</b> ${ban.map(e=>esc(e.card.name)).join(', ')}`]);
  const nl=cards.filter(e=>out(e)&&legalIn(e.card,F)==='not_legal');if(nl.length)w.push(['bad',`<b>Not legal in ${name}:</b> ${nl.map(e=>esc(e.card.name)).join(', ')}`]);}
 const un=S.main.filter(e=>e.card&&e.card.released>TODAY);if(un.length)w.push(['info',`<b>Not released yet:</b> ${un.map(e=>esc(e.card.name)).join(', ')}. Fine for casual games.`]);
 return w}
const ECLMARK='<svg class="gcm" width="18" height="18" viewBox="1.5 .6 29 29" role="img" aria-label="Eclipse"><path d="M16 2 26.2 6.5v7.7c0 6.7-4.4 11.6-10.2 13.9C10.2 25.8 5.8 20.9 5.8 14.2V6.5L16 2Z" fill="url(#ec-bg)"/><circle cx="16" cy="16.6" r="9" fill="url(#ec-cor)" clip-path="url(#ec-clip)"/><circle cx="16" cy="16.6" r="5" fill="#040208" stroke="#fff4c4" stroke-width=".9"/><path fill="#fffbeb" d="M19.9 9.3l1.02 2.38 2.38 1.02-2.38 1.02-1.02 2.38-1.02-2.38-2.38-1.02 2.38-1.02z"/><path d="M16 3.4 18.9 8.6 16 7.3 13.1 8.6Z" fill="url(#ec-gold)"/><path d="M16 2 26.2 6.5v7.7c0 6.7-4.4 11.6-10.2 13.9C10.2 25.8 5.8 20.9 5.8 14.2V6.5L16 2Z" fill="none" stroke="url(#ec-gold)" stroke-width="2" stroke-linejoin="round"/></svg>';
const isMark=c=>fmtOf(deck)==='noctem'&&window.NOCTEM?NOCTEM.isEclipse(c,isGC):isGC(c);
const markOf=()=>fmtOf(deck)==='noctem'?ECLMARK:GCMARK;
const GCMARK='<img class="gcm" src="/shared/gc-icon.webp" width="18" height="18" alt="Game Changer" decoding="async">';
function chipsHTML(e){if(deck.showTags===false)return'';const t=tagsOf(e);const h=[...t.deck.map(x=>`<span class="tg d">${esc(x)}</span>`),...t.global.map(x=>`<span class="tg g">${esc(x)}</span>`)].join('');return h?`<span class="tgs">${h}</span>`:''}
function rowHTML(x){const e=x.e,is=cardIssue(e);return `<button class="rw${UI.sel===x.i?' sel':''}${is?' iss-'+is.k:''}" data-i="${x.i}"${is?` title="${esc(is.m)}"`:''}>${is?`<i class="isd" aria-label="${esc(is.m)}"></i>`:''}<span class="q">${e.qty}</span><span class="n">${esc(cardName(e))}</span>${deck.showPrice?`<span class="pz">${e.card?.usd?money(e.card.usd*e.qty):'—'}</span>`:''}<span class="mc">${e.card?manaHTML(e.card.mc):''}</span><span class="fx">${e.foil?FOILIC:''}${isMark(e.card)?markOf():''}</span>${UI.pub?'':`<span class="rx" data-drop="${x.i}" role="button" aria-label="Remove one ${esc(cardName(e))}"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg></span>`}${chipsHTML(e)}</button>`}
function dropOne(i){const e=deck.cards[i];if(!e)return;const n=cardName(e),snap={...e};e.qty--;const gone=e.qty<=0;if(gone){deck.cards.splice(i,1);UI.flip=new Set()}UI.sel=-1;change();toast(gone?'Removed '+n:n+': '+e.qty+' left',()=>{if(gone)deck.cards.splice(Math.min(i,deck.cards.length),0,snap);else e.qty++;UI.flip=new Set();change()})}
function foilD(){return (-(performance.now()%11000)/1000).toFixed(2)+'s'}
function tileHTML(x){const e=x.e,fl=e.card?.back&&UI.flip.has(x.i),is=cardIssue(e);return `<button class="tl${UI.sel===x.i?' sel':''}${is?' iss-'+is.k:''}${e.foil?' foil':''}"${e.foil?` style="--fd:${foilD()}"`:''} data-i="${x.i}" aria-label="${esc(cardName(e))}${is?'. '+esc(is.m):''}"${is?` title="${esc(is.m)}"`:''}>${e.card?`<img loading="lazy" alt="" src="${esc(fl?e.card.back:e.card.img)}">`:`<span class="miss">${esc(e.asked)}<br>not found</span>`}${`<span class="qb">${e.foil?FOILIC:''}x${e.qty}</span>`}${isMark(e.card)?`<span class="gcb">${markOf()}</span>`:''}${e.card?.back?`<span class="flip" data-flip="${x.i}" role="button" aria-label="Flip ${esc(cardName(e))}" title="Flip card">${FLIPSVG}</span>`:''}<span class="dots" data-dctx="${x.i}" role="button" aria-label="More options for ${esc(cardName(e))}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="5.5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="18.5" r="2"/></svg></span></button>`}
function groupHTML(g,head){const body=UI.view==='text'?g.items.map(rowHTML).join(''):UI.view==='stacks'?`<div class="stk">${g.items.map(tileHTML).join('')}</div>`:`<div class="tiles">${g.items.map(tileHTML).join('')}</div>`;return `<div class="grp">${head}${body}</div>`}
function headHTML(k,n){const ic=UI.group==='type'&&TYPEICON[k]?`<i class="ms ${TYPEICON[k]}" aria-hidden="true"></i>`:'';return `<div class="gh"><button class="ghb" data-gmenu="${esc(k)}" aria-haspopup="menu">${ic}${esc(k)} <span>(${n})</span><i class="car">▾</i></button></div>`}
function listHTML(){LCI=isCmdrF(fmtOf(deck))?new Set(deck.cards.filter(e=>e.section==='cmdr'&&e.card).flatMap(e=>e.card.ci)):null;const gs=groups(),side=deck.cards.map((e,i)=>({e,i})).filter(x=>x.e.section==='side'),maybe=deck.cards.map((e,i)=>({e,i})).filter(x=>x.e.section==='maybe');
 const wrap=UI.view==='stacks'?'stacks':UI.view==='grid'?'gridv':UI.view==='compact'?'gridv compact':'textv';
 let html=gs.length?`<div class="${wrap}"><div class="cols">${gs.map(g=>groupHTML(g,headHTML(g.k,g.n))).join('')}</div></div>`:`<div class="empty">${UI.filter?'No cards with that role. <button class="btn sm" data-clear>Show all</button>':'This deck is empty. Search above to add cards.'}</div>`;
 for(const[nm,list,k]of[['Sideboard',side,'side'],['Considering',maybe,'maybe']]){if(!list.length)continue;const n=list.reduce((a,x)=>a+x.e.qty,0);
  html+=`<div class="extra"><div class="xh"><b>${nm}</b><span class="mono">${n}</span><small>${k==='maybe'?'not in the deck: cards you\'re weighing':isCmdrF(fmtOf(deck))?'not in the 100':'up to 15, swapped in between games'}</small></div><div class="${wrap}"><div class="cols">${groupHTML({items:list.sort(sorter())},'')}</div></div></div>`}
 return html}
function sideHTML(){const cov=UI.sel<0&&UI.hover<0&&!isCmdrF(fmtOf(deck))?deck.cards.findIndex(x=>x.card&&x.card.name===deck.cover):-1;
 const i=UI.sel>=0?UI.sel:UI.hover>=0?UI.hover:cov,e=deck.cards[i];
 const fl=e?.card?.back&&UI.flip.has(UI.sel>=0?UI.sel:UI.hover);const pv=e&&e.card?`<div class="peek${e.foil?' foil':''}"${e.foil?` style="--fd:${foilD()}"`:''}><img alt="${esc(e.card.name)}" src="${esc(fl?(e.card.backBig||e.card.back):(e.card.big||e.card.img))}">${e.card.back?`<button class="flip big" data-flip="${UI.sel>=0?UI.sel:UI.hover}" aria-label="Flip card" title="Flip card">${FLIPSVG}</button>`:''}</div>`:`<div class="peek">Hover a card to see it here. Click one for its options.</div>`;
 const s=deck.cards[UI.sel];if(!s)return pv;
 const c=s.card,rs=rolesOf(s),t=tagsOf(s);
 return pv+`<div class="pin"><div class="nm">${esc(cardName(s))}</div>${c?`<button class="btn sm go" data-details="${UI.sel}">Card details · rules & rulings</button>`:''}${c?`<div style="color:var(--mute);font-size:12.5px">${esc(c.type)}${isMark(c)?` · <span style="color:var(--amber)">${fmtOf(deck)==='noctem'?'Eclipse':'Game Changer'}</span>`:''}</div><div class="setl">${setIcon(c.set,c.rarity)}<span>${esc(c.set_name||c.set.toUpperCase())}</span><small>${esc((c.set||'').toUpperCase())} · ${esc(c.num||'')}${c.rarity?' · '+c.rarity:''}</small></div><div class="buy">${c.usd?`<b>${money(c.usd)}</b><small>TCGplayer market</small>`:'<small>No price on Scryfall</small>'}</div><div class="row r2">${buyLinks(c.name).map(([n,u])=>`<a class="btn sm ghost" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div>`:''}
  <div class="row rq"><button class="btn sm" data-a="minus" aria-label="One fewer">−1</button><button class="btn sm" data-a="plus" aria-label="One more">+1</button>${c?`<button class="btn sm" data-a="art">Printing</button>`:''}<button class="btn sm" data-a="del">Remove</button></div>
  ${c&&(isCmdrF(fmtOf(deck))&&canLead(c)||s.section==='cmdr')?`<button class="btn sm wide" data-a="cmdr">${s.section==='cmdr'?'Move to the 99':'Make commander'}</button>`:''}
  <label class="lbl pinin" style="display:flex;align-items:center;gap:8px;margin-top:2px">In <select class="sel" data-a="move">${[['main','the deck'],['side','Sideboard'],['maybe','Considering']].map(([k,n])=>`<option value="${k}"${(s.section==='cmdr'?'main':s.section)===k?' selected':''}>${n}</option>`).join('')}</select></label>
  <div class="lbl" style="margin-top:4px">Tags</div>
  <div class="roles">${t.deck.map(x=>`<button class="tg d" data-untag="d:${esc(x)}" title="Remove deck tag">${esc(x)} ×</button>`).join('')}${t.global.map(x=>`<button class="tg g" data-untag="g:${esc(x)}" title="Remove global tag (all decks)">${esc(x)} ×</button>`).join('')}</div>
  <div class="tagadd"><input class="tagin" data-tagin="d" placeholder="+ Deck tag" aria-label="Add a deck tag" enterkeyhint="done"><input class="tagin" data-tagin="g" placeholder="+ Global tag" aria-label="Add a global tag, for every deck" enterkeyhint="done"></div>
  ${c&&!isLand(c)?`<div class="lbl" style="margin-top:4px">Auto tags · tap or click to change</div><div class="roles">${ROLES.map(r=>`<button class="rtag${rs.includes(r.k)?'':' off'}" style="color:${r.c}" data-role="${r.k}" aria-pressed="${rs.includes(r.k)}">${r.n}</button>`).join('')}</div>`:''}</div>`}
const NBRULES={1:{ecl:0,fm:0,mld:0,et:0,combo:0,note:'Battlecruiser: low-pressure games, wins you can see coming. Around eight turns.'},2:{ecl:3,fm:0,mld:0,et:0,combo:0,note:'Clash: consistent plans and regular interaction. Around seven turns.'},3:{ecl:6,fm:3,mld:1,et:1,combo:1,note:'High-Power: explosive games and abrupt wins. Around five turns.'},4:{ecl:Infinity,fm:Infinity,mld:1,et:1,combo:1,note:'Unlimited: every tool allowed, short of cEDH. Games can end on any turn.'},5:{ecl:Infinity,fm:Infinity,mld:1,et:1,combo:1,note:'cEDH: tournament-level decks, played for the win.'}};
const BRULES={1:{mld:0,et:0,combo:0,note:'Exhibition: theme and flavour first. Around nine turns before anyone loses.'},2:{mld:0,et:0,combo:0,note:'Battlecruiser: low-pressure, wins telegraphed over several turns. Around eight turns.'},3:{mld:0,et:0,combo:0,note:'Clash: consistent plans and regular disruption. Around seven turns.'},4:{mld:0,et:1,combo:1,note:'High-Power: explosive, abrupt wins. Around five turns.'},5:{mld:1,et:1,combo:1,note:'Unlimited: no restrictions, games can end on any turn. The cEDH badge is earned separately, when the power calculator measures a deck at cEDH level.'}};
function bracketTip(S,top){if(isNx(deck))return bracketTipN(S,top);const R=BRULES[S.bracket],lim=GC_LIMIT[S.bracket],row=(ok,t)=>`<li class="${ok===1?'ok':ok?'mid':'no'}">${t}</li>`;
 return `<span class="tt btt${top?' down':''}"><strong>Bracket ${S.bracket} · ${BRK[S.bracket]}</strong><span class="bnote">${R.note}</span>${S.min>1?`<span class="bnote bmin">Can't go below bracket ${S.min}: ${S.pw&&S.min>S.rf?`the power calculator measures it at bracket ${S.pw.b}${S.pw.t?' · '+esc(S.pw.t):''}.`:'its Game Changers set the minimum.'} ${S.min<5?' You can still raise it.':''}</span>`:''}<ul>
  ${row(lim===Infinity?1:lim?'mid':0,`${lim===Infinity?'Any number of':lim?'Up to '+lim:'No'} Game Changers ${GCMARK} <em>(${S.gc.length} here)</em>`)}
  ${S.bracket===3||S.bracket===4?row(S.bracket===4?'mid':0,`${S.bracket===4?'Up to three of them':'None'} from Permanent Fast Mana <em>(${S.fm.length} here)</em>`):''}
  ${S.gc.length?`<li class="gcl">${S.gc.map(e=>esc(e.card.name)).join(' · ')}</li>`:''}
  ${row(R.mld,R.mld?'Mass land denial allowed':'No mass land denial')}${row(R.et,R.et?'Extra turns allowed':'At most one extra-turn card')}${row(R.combo,R.combo===1?'Two-card combos allowed':'No two-card combos that loop, lock or win')}</ul>
  ${top?'':'<span class="bnote">Change it with the Bracket menu at the top of the page.</span>'}</span>`}
function bracketTipN(S,top){const R=NBRULES[S.bracket],row=(ok,t)=>`<li class="${ok===1?'ok':ok?'mid':'no'}">${t}</li>`;
 return `<span class="tt btt${top?' down':''}"><strong>Bracket ${S.bracket} · ${NBRK[S.bracket]}</strong><span class="bnote">${R.note}</span>${S.min>1?`<span class="bnote bmin">Can't go below bracket ${S.min}: ${S.pw&&S.min>S.rf?`the power calculator measures it at bracket ${S.pw.nb} · ${NBRK[S.pw.nb]}.`:'the Noctem rules set the minimum.'} ${S.min<5?' You can still raise it.':''}</span>`:''}<ul>
  ${row(R.ecl===Infinity?1:R.ecl?'mid':0,`${R.ecl===Infinity?'Any number of':R.ecl?'Up to '+R.ecl:'No'} Eclipses ${ECLMARK} <em>(${S.gc.length} here)</em>`)}
  ${S.bracket===2||S.bracket===3?row(S.bracket===3?'mid':0,`${S.bracket===3?'Up to three of them':'None'} fast mana <em>(${S.fm.length} here)</em>`):''}
  ${S.gc.length?`<li class="gcl">${S.gc.map(e=>esc(e.card.name)).join(' · ')}</li>`:''}
  ${row(R.mld,R.mld?'Mass land destruction allowed':'No mass land destruction')}${row(R.et,R.et?'Extra turns allowed':'At most one extra-turn card')}${row(R.combo,R.combo===1?'Two-card combos allowed':'No two-card combos that loop, lock or win')}</ul>
  ${top?'':'<span class="bnote">Change it with the Bracket menu at the top of the page.</span>'}</span>`}
function footHTML(S){const by={};for(const e of S.lib){const k=typeOf(e);(by[k]=by[k]||[]).push(e)}
 const order=[...GROUPS.map(g=>g[0]),'Other','Not found'].filter(k=>by[k]);
 return order.map(k=>{const es=by[k],n=es.reduce((a,e)=>a+e.qty,0),sub={};
  for(const e of es){const st=(e.card?.type.split('//')[0].split('—')[1]||'').trim();const keys=k==='Lands'?[st||'Other']:k==='Creatures'?st.split(/\s+/).filter(Boolean):[st.split(' ')[0]].filter(Boolean);for(const key of keys)sub[key]=(sub[key]||0)+e.qty}
  const lines=Object.entries(sub).sort((a,b)=>k==='Creatures'?a[0].localeCompare(b[0]):b[1]-a[1]).map(([a,b])=>`<span>${esc(a)}</span><b>${b}</b>`).join('');
  return `<span class="ft" tabindex="0"><i class="ms ${TYPEICON[k]||'ms-ability-transform'}" aria-hidden="true"></i><b>${n}</b><span class="sr">${esc(k)}</span><span class="tt"><strong>${esc(k)} (${n})</strong><span class="ttl">${lines||'<span>—</span><b></b>'}</span></span></span>`}).join('')}
const TOKIMG=(()=>{try{return JSON.parse(localStorage.getItem('tt.tokimg3')||'{}')}catch{return{}}})();
const tokInfo=id=>{const v=TOKIMG[id];return typeof v==='string'?{f:v,b:'',sub:[]}:v};
function deckTokens(){const m=new Map(),add=(p,from)=>{const k=dedupe(p.name);if(!m.has(k))m.set(k,{...p,name:k,from})};
 for(const e of deck.cards)if(inPlay(e))for(const p of e.card?.parts||[])add(p,cardName(e));
 for(const t of [...m.values()]){const info=tokInfo(t.id);if(info?.sub)for(const sp of info.sub)add(sp,t.name.split(' // ')[0])}
 return[...m.values()]}
async function loadTokens(){for(let pass=0;pass<2;pass++){const need=deckTokens().filter(t=>!TOKIMG[t.id]);if(!need.length)break;
  try{for(let s=0;s<need.length;s+=75){const r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:need.slice(s,s+75).map(t=>({id:t.id}))})});
    for(const c of r.data||[]){const f=c.card_faces||[],tx=[c.oracle_text||'',...f.map(x=>x.oracle_text||'')].join(' ').toLowerCase(),sub=(c.all_parts||[]).filter(p=>isTokenPart(p,c.name)&&tx.includes(dedupe(p.name).split(' // ')[0].toLowerCase())).map(p=>({id:p.id,name:dedupe(p.name)}));
     TOKIMG[c.id]={f:img(c)||'',b:!c.image_uris&&f[1]?.image_uris?.normal||'',sub}}
    await sleep(110)}
   localStorage.setItem('tt.tokimg3',JSON.stringify(TOKIMG))}catch(e){break}}
 paintTokens()}
function paintTokens(){const box=$('toks');if(!box||!deck)return;const ts=deckTokens(),fl=UI.tokFlip||(UI.tokFlip=new Set());
 box.innerHTML=ts.length?`<div class="tokgrid">${ts.map(t=>{const info=tokInfo(t.id),src=info?(fl.has(t.id)&&info.b?info.b:info.f):'';
  return `<figure class="tok"><div class="tokimg">${src?`<img loading="lazy" alt="${esc(t.name)}" src="${esc(src)}">`:`<div class="tl"><span class="miss" style="color:var(--mute)">${esc(t.name)}</span></div>`}${info?.b?`<button class="flip" data-tokflip="${esc(t.id)}" aria-label="Flip ${esc(t.name)}" title="Flip">${FLIPSVG}</button>`:''}</div><figcaption>${esc(t.name)}<small>from ${esc(t.from)}</small></figcaption></figure>`}).join('')}</div>`:'<p class="sub">No card in the deck makes tokens, emblems or dungeons.</p>'}
