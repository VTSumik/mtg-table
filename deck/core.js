'use strict';
const $=s=>document.getElementById(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const API='https://api.scryfall.com';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const TODAY=new Date().toISOString().slice(0,10);
function toast(t,undo){const e=$('toast');e.textContent=t;e.classList.toggle('act',!!undo);if(undo){const b=document.createElement('button');b.type='button';b.textContent='Undo';b.onclick=()=>{clearTimeout(e._t);e.classList.remove('show','act');undo()};e.appendChild(b)}e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show','act'),undo?5000:1900)}
function parse(text){
 const lines=text.replace(/\r/g,'').split('\n'),out=[];let sec='main',blocks=[[]];
 for(let raw of lines){let l=raw.trim();
  if(!l){if(blocks[blocks.length-1].length)blocks.push([]);continue}
  if(/^\/\//.test(l)){l=l.replace(/^\/\/\s*/,'')}
  const h=l.replace(/:$/,'').toLowerCase();
  if(['commander','commanders','command zone'].includes(h)){sec='cmdr';continue}
  if(['deck','main','mainboard','main deck','companion'].includes(h)){sec='main';continue}
  if(['sideboard','side'].includes(h)){sec='side';continue}
  if(['maybeboard','considering','maybe'].includes(h)){sec='maybe';continue}
  if(h==='tokens'){sec='skip';continue}
  if(sec==='skip')continue;
  const m=l.match(/^(?:SB:\s*)?(\d+)\s*x?\s+(.+)$/i)||[null,'1',l];
  const tg=(m[2].match(/\s#!?[^\s#]+/g)||[]).map(t=>t.trim());
  const foil=/\s\*[FE]\*(\s|$)/i.test(m[2]);
  let qty=+m[1],rest=m[2].replace(/\s+\*[A-Z]+\*$/,'').replace(/\s+#.*$/,'').replace(/\s+\*[A-Z]+\*$/,'').trim(),set=null,num=null;
  const sm=rest.match(/^(.*?)\s+\(([A-Za-z0-9]{2,6})\)(?:\s+([A-Za-z0-9★\-]+))?$/);
  if(sm){rest=sm[1].trim();set=sm[2].toLowerCase();num=sm[3]||null}
  rest=rest.replace(/\s+\/\s+/,' // ');
  const it={qty,name:rest,set,num,section:/^SB:/i.test(l)?'side':sec,foil,tags:tg.filter(t=>!t.startsWith('#!')).map(t=>t.slice(1).replace(/_/g,' ')),gtags:tg.filter(t=>t.startsWith('#!')).map(t=>t.slice(2).replace(/_/g,' '))};out.push(it);blocks[blocks.length-1].push(it)}
 if(!out.some(i=>i.section==='cmdr')){const b=blocks.filter(x=>x.length);const last=b[b.length-1];if(b.length>1&&last.length<=2&&last.every(i=>i.qty===1&&i.section==='main'))last.forEach(i=>i.section='cmdr-guess');else{const n=out.filter(i=>i.section==='main').reduce((a,i)=>a+i.qty,0),f=b[0]?.[0];if(f&&f.qty===1&&f.section==='main'&&n>=98&&n<=102)f.section='cmdr-guess'}}
 return out}
async function sf(path,opt){for(let t=0;t<3;t++){const r=await fetch(API+path,{headers:{'Accept':'application/json',...(opt&&opt.body?{'Content-Type':'application/json'}:{})},...opt});if(r.status===429){await sleep(600*(t+1));continue}return r.ok||r.status===404?r.json():Promise.reject(new Error('Scryfall '+r.status))}throw new Error('Scryfall is busy, try again in a moment')}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function img(c,size='normal'){return (c.image_uris||(c.card_faces&&c.card_faces[0].image_uris)||{})[size]||''}
const dedupe=n=>{const p=String(n||'').split(' // ');return p.length===2&&p[0]===p[1]?p[0]:n};
const isTokenPart=(p,nm)=>p.name!==nm&&(p.component==='token'||/\b(token|emblem|dungeon)\b/i.test(p.type_line||'')||/^card(\s*\/\/\s*card)?$/i.test((p.type_line||'').trim()));
function slim(c){const f=c.card_faces||[];return{pv:3,rarity:c.rarity||'',games:c.games||[],usd:+(c.prices?.usd||c.prices?.usd_foil||c.prices?.usd_etched||0)||0,usdN:+(c.prices?.usd||0)||0,usdF:+(c.prices?.usd_foil||c.prices?.usd_etched||0)||0,fin:c.finishes||['nonfoil'],artist:c.artist||'',parts:(c.all_parts||[]).filter(p=>isTokenPart(p,c.name)).map(p=>({id:p.id,name:dedupe(p.name)})),id:c.id,oracle_id:c.oracle_id||(c.card_faces||[])[0]?.oracle_id||'',name:dedupe(c.name),mc:c.mana_cost??f.map(x=>x.mana_cost||'').filter(Boolean).join(' // '),prod:c.produced_mana||[],gc:!!c.game_changer,art:(c.image_uris||(f[0]&&f[0].image_uris)||{}).art_crop||'',colors:c.colors||(f[0]&&f[0].colors)||[],flavor:c.flavor_name||(c.card_faces&&c.card_faces[0].flavor_name)||'',type:c.type_line||(c.card_faces&&c.card_faces[0].type_line)||'',cmc:c.cmc||0,ci:c.color_identity||[],
 set:c.set,set_name:c.set_name,num:c.collector_number,released:c.released_at,img:img(c),big:img(c,'large'),back:!c.image_uris&&f[1]?.image_uris?.normal||'',backBig:!c.image_uris&&f[1]?.image_uris?.large||'',
 legal:(c.legalities||{}).commander,lg:(L=>({c:L.commander,s:L.standard,pi:L.pioneer,m:L.modern,l:L.legacy,v:L.vintage,pa:L.pauper}))(c.legalities||{}),oracle:(c.oracle_text||(c.card_faces||[]).map(f=>f.oracle_text).join('\n')||'')}}
async function rescue(name){
 let r=await sf('/cards/search?q='+encodeURIComponent('"'+name+'"')+'&unique=prints&include_extras=true&order=released');
 if(r&&r.data){const k=norm(name);const hit=r.data.find(c=>norm(c.flavor_name||'')===k||(c.card_faces||[]).some(f=>norm(f.flavor_name||'')===k))||r.data.find(c=>norm(c.name)===k);if(hit)return hit}
 r=await sf('/cards/named?fuzzy='+encodeURIComponent(name));return r&&r.object==='card'?r:null}
async function resolve(items,onProg){
 const ids=items.map(i=>i.set&&i.num?{set:i.set,collector_number:i.num}:{name:i.name});const found=new Array(items.length).fill(null);let done=0;
 for(let s=0;s<ids.length;s+=75){const chunk=ids.slice(s,s+75);const r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:chunk})});
  const byName={},bySet={};(r.data||[]).forEach(c=>{byName[norm(c.name)]=c;(c.card_faces||[]).forEach(f=>byName[norm(f.name)]=byName[norm(f.name)]||c);bySet[c.set+'|'+c.collector_number]=c});
  chunk.forEach((id,j)=>{const i=s+j;found[i]=id.set?bySet[id.set+'|'+id.collector_number]||null:byName[norm(id.name)]||byName[norm(id.name.split(' // ')[0])]||null});
  done+=chunk.length;onProg(done/ids.length*.8);await sleep(110)}
 const miss=items.map((it,i)=>found[i]?null:i).filter(i=>i!==null);
 for(const[k,i]of miss.entries()){try{found[i]=await rescue(items[i].name)}catch(e){}onProg(.8+.2*(k+1)/miss.length);await sleep(110)}
 return items.map((it,i)=>({qty:it.qty,asked:dedupe(it.name.split(' // ')[0]),section:it.section,foil:it.foil&&found[i]&&(found[i].finishes||[]).some(f=>f!=='nonfoil')?true:undefined,tags:it.tags&&it.tags.length?it.tags:undefined,gtags:it.gtags,card:found[i]?((c,f)=>{if(f)c.usd=c.usdF||c.usd;return c})(slim(found[i]),it.foil):null}))}
const load=()=>{try{const all=JSON.parse(localStorage.getItem('tt.decks')||'[]');all.forEach(d=>d.cards.forEach(e=>{if(e.card)e.card.name=dedupe(e.card.name)}));return all}catch(e){return[]}};
const CACHEK=[['tt.sfc.v1','tt.imgc','tt.tokimg2','tt.tokimg3','tt.sets2'],['tt.resume']];
const store=v=>{const t=JSON.stringify(v);for(let i=0;i<=CACHEK.length;i++){try{localStorage.setItem('tt.decks',t);return true}catch(e){if(i<CACHEK.length)CACHEK[i].forEach(k=>{try{localStorage.removeItem(k)}catch{}})}}return false};
let deck=null,saveT=0;
function saveNow(){if(!deck||UI.pub)return;const all=load(),i=all.findIndex(d=>d.id===deck.id);deck.at=Date.now();if(i>=0)all[i]=deck;else all.unshift(deck);if(!store(all))toast('Could not save in this browser')}
let savePending=false;
function pubRevert(){if(!UI.pubOrig)return;const KEEP=['view','group','sort','showPrice','showTags','autoTags','sLegal'],o=JSON.parse(UI.pubOrig),strip=x=>JSON.stringify({...x,...Object.fromEntries(KEEP.map(k=>[k,null])),at:0});KEEP.forEach(k=>{if(deck[k]!==undefined)o[k]=deck[k]});const changed=strip(o)!==strip(deck);deck=o;if(changed&&Date.now()-(pubRevert.t||0)>4000){pubRevert.t=Date.now();toast(`This is @${UI.pub.handle}'s deck, so it can't be changed. Use Copy to my decks to make your own version.`)}clearTimeout(pubRevert.r);pubRevert.r=setTimeout(()=>{if(UI.pub)render()},0)}
function saveSoon(){if(UI.pub){pubRevert();return}savePending=true;clearTimeout(saveT);saveT=setTimeout(()=>{savePending=false;saveNow()},400)}
function goPlaytest(){if(!deck)return;saveNow();try{if(UI.hand&&UI.hand.length)sessionStorage.setItem('tt.ptHand:'+deck.id,JSON.stringify(UI.hand));if(UI.pub||!load().some(d=>d.id===deck.id))sessionStorage.setItem('tt.ptDeck',JSON.stringify(deck))}catch(e){}location.href='/playtest#'+encodeURIComponent(deck.id)}
function flushSave(){if(savePending){clearTimeout(saveT);savePending=false;saveNow()}}
addEventListener('pagehide',flushSave);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave()});
const canLead=c=>/legendary/i.test(c.type)&&/creature/i.test(c.type)||/can be your commander/i.test(c.oracle)||/legendary/i.test(c.type)&&/background/i.test(c.type);
const GROUPS=[['Creatures',/creature/i],['Planeswalkers',/planeswalker/i],['Battles',/battle/i],['Instants',/instant/i],['Sorceries',/sorcery/i],['Artifacts',/artifact/i],['Enchantments',/enchantment/i],['Lands',/land/i]];
const typeOf=e=>{if(!e.card)return'Not found';const t=front(e.card);if(/land/i.test(t))return'Lands';if(/creature/i.test(t))return'Creatures';for(const[g,r]of GROUPS)if(r.test(t))return g;return'Other'};
function manaHTML(mc){if(!mc)return'';return mc.split(' // ')[0].replace(/\{([^}]+)\}/g,(m,s)=>{let k=s.toLowerCase().replace('/','');k={t:'tap',q:'untap',e:'e',chaos:'chaos',pw:'planeswalker'}[k]||k;
  if(/^(\d{1,2}|x|y|z)$/.test(k))return `<i class="ms ms-c ms-cost mnum${s.length>1&&/\d\d/.test(s)?' mn2':''}" data-n="${esc(s.toUpperCase())}" title="{${esc(s)}}" aria-label="{${esc(s)}}"></i>`;
  return `<i class="ms ms-${esc(k)} ms-cost" title="{${esc(s)}}" aria-label="{${esc(s)}}"></i>`})}
const COL={W:'White',U:'Blue',B:'Black',R:'Red',G:'Green',C:'Colorless'};
const BRK={1:'Exhibition',2:'Core',3:'Upgraded',4:'Optimized',5:'cEDH'};
const DFMT={
 commander:{n:'Commander',cmdr:true,lg:'c'},
 standard:{n:'Standard',lg:'s'},pioneer:{n:'Pioneer',lg:'pi'},modern:{n:'Modern',lg:'m'},
 legacy:{n:'Legacy',lg:'l'},vintage:{n:'Vintage',lg:'v'},pauper:{n:'Pauper',lg:'pa'}};
const fmtOf=d=>DFMT[d&&d.format]?d.format:(d&&d.cards&&(d.cards.some(e=>e.section==='cmdr')||d.cards.filter(e=>e.section==='main'||e.section==='cmdr').reduce((a,e)=>a+(e.qty||1),0)>=90)?'commander':'');
const legalIn=(c,f)=>!c||!DFMT[f]?undefined:f==='commander'?c.legal:c.lg?c.lg[DFMT[f].lg]:undefined;
const GC_LIMIT={1:0,2:0,3:3,4:Infinity,5:Infinity};
const BAND={lands:[35,37],ramp:[10,14],draw:[8,10],removal:[4,7],wipe:[1,3]};
const pct=x=>Math.round(x*100)+'%';
async function refreshCards(d){const need=d.cards.filter(e=>e.card&&(!(e.card.pv>=3)||e.card.mc===undefined||e.card.art===undefined||e.card.rarity===undefined||e.card.back===undefined||e.card.games===undefined));if(!need.length)return false;
 for(let s=0;s<need.length;s+=75){const chunk=need.slice(s,s+75);const r=await sf('/cards/collection',{method:'POST',body:JSON.stringify({identifiers:chunk.map(e=>({id:e.card.id}))})});
  const by={};(r.data||[]).forEach(c=>by[c.id]=c);chunk.forEach(e=>{const c=by[e.card.id];if(c)e.card={...slim(c),oracle:e.card.oracle||slim(c).oracle}});await sleep(110)}
 return true}
function route(){flushSave();document.body.classList.remove('pub-ro');const sp=new URLSearchParams(location.search),pu=sp.get('u'),pd=sp.get('d');if(pu&&pd){publicDeck(pu,pd);return}const sh=location.hash.match(/^#share=(.+)$/);if(sh){sharedDeck(sh[1]);return}const m=location.hash.match(/^#d=(.+)$/);if(m){const d=load().find(x=>x.id===decodeURIComponent(m[1]));if(d){openDeck(d);return}}deck=null;UI.pub=null;library()}
async function publicDeck(handle,id){deck=null;UI.pub=null;document.title='Loading deck… · Noctem Tabletop';
 $('app').innerHTML='<div class="wrap"><div class="empty" style="margin-top:40px">Loading deck…</div></div>';
 try{
  const j=await TTAccount.api('GET','/d/'+encodeURIComponent(handle.toLowerCase())+'/'+encodeURIComponent(id));
  if(!j||!j.deck)throw new Error('Deck not found');
  if(j.isOwner&&load().some(d=>d.id===j.id)){location.replace('/decks#d='+encodeURIComponent(j.id));return}
  UI.pubOrig=JSON.stringify(j.deck);
  UI.pub={handle:j.owner.handle,display:j.owner.display||'@'+j.owner.handle,views:j.views||0,hearts:j.hearts||0,hearted:!!j.hearted,isOwner:!!j.isOwner,id:j.id};
  document.body.classList.add('pub-ro');
  openDeck(j.deck,UI.pub);
 }catch(e){
  $('app').innerHTML=`<div class="wrap"><div class="empty" style="margin-top:40px">${esc(e.message||'Could not load this deck.')}<p style="margin-top:14px"><a class="btn sm" href="/decks">Back to decks</a></p></div></div>`;
 }}
addEventListener('hashchange',route);
