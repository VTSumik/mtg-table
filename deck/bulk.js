const BULK_TABS=[['cmdr','Commander'],['main','Deck'],['side','Sideboard'],['maybe','Considering']];
const bkey=n=>String(n||'').toLowerCase().split(' // ')[0].trim();
const bname=e=>e.card?e.card.name:e.asked;
function bulkItems(text,sec){return parse(text).map(it=>{if(it.section==='main'||it.section==='cmdr-guess')it.section=sec;return it})}
function bulkMatch(items,strict){const used=new Set(),pool=deck.cards.map((e,i)=>({e,i}));
 const fit=(it,e)=>{if(bkey(bname(e))!==bkey(it.name))return false;if(!strict||!it.set)return true;return !!e.card&&e.card.set===it.set&&(!it.num||String(e.card.num)===String(it.num))&&!!e.foil===!!it.foil};
 const out=items.map(it=>({it,e:null}));
 [true,false].forEach(same=>out.forEach(m=>{if(m.e)return;const p=pool.find(p=>!used.has(p.i)&&(!same||p.e.section===m.it.section)&&fit(m.it,p.e));if(p){used.add(p.i);m.e=p.e}}));
 return{out,used}}
function bulkLine(m,showP){const it=m.it,e=m.e,c=e&&e.card;
 const set=it.set||(showP&&c?c.set:null),num=it.set?it.num:(showP&&c?c.num:null),foil=it.foil||(showP&&!it.set&&e&&e.foil);
 const name=c&&bkey(c.name)===bkey(it.name)?c.name:it.name;
 return `${it.qty} ${name}${showP&&set?` (${set.toUpperCase()})${num?' '+num:''}`:''}${showP&&foil?' *F*':''}${(it.tags||[]).map(t=>' #'+t.replace(/\s+/g,'_')).join('')}${(it.gtags||[]).map(t=>' #!'+t.replace(/\s+/g,'_')).join('')}`}
function bulkDeckText(sec,showP){return deck.cards.filter(e=>e.section===sec).sort((a,b)=>bname(a).localeCompare(bname(b),undefined,{numeric:true})).map(e=>bulkLine({it:{qty:e.qty,name:bname(e),set:null,num:null,foil:false,tags:e.tags||[],gtags:[]},e},showP)).join('\n')}
function openBulk(start){if(!deck||UI.pub)return;const O=$('prints');let showP=true,tab=start||'main',busy=false;
 const txt={};BULK_TABS.forEach(([k])=>txt[k]=bulkDeckText(k,showP));
 const count=k=>bulkItems(txt[k],k).reduce((n,i)=>n+(+i.qty||0),0);
 const dirty=()=>BULK_TABS.some(([k])=>txt[k]!==bulkDeckText(k,showP));
 O.innerHTML=`<div class="pbox bulk" role="dialog" aria-label="Bulk edit"><div class="phd"><h2>Bulk edit<i class="hsep" aria-hidden="true">›</i><span>${esc(deck.name||'Untitled deck')}</span></h2><button class="btn sm ghost" data-bkx aria-label="Close">✕</button></div>
  <div class="bktabs" role="tablist">${BULK_TABS.map(([k,n])=>`<button type="button" role="tab" data-bkt="${k}"><span>${n}</span><b></b></button>`).join('')}<label class="bkopt"><input type="checkbox" id="bkP" checked> Show printings</label></div>
  <textarea id="bkTx" class="bktx" spellcheck="false" autocomplete="off" aria-label="Card list"></textarea>
  <div class="bkerr" id="bkErr" hidden></div>
  <div class="pft"><span class="bkhelp">One card per line: <code>1 Sol Ring (CMM) 400 *F* #ramp</code>. Leave the set off and your default printing is used.</span><span style="flex:1"></span><button class="btn sm ghost" data-bkx>Cancel</button><button class="btn sm go" data-bks>Save changes</button></div></div>`;
 O.classList.add('show');const T=$('bkTx');
 const paint=()=>{O.querySelectorAll('[data-bkt]').forEach(b=>{const on=b.dataset.bkt===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.querySelector('b').textContent=count(b.dataset.bkt)})};
 const show=()=>{T.value=txt[tab];paint();T.focus();T.setSelectionRange(T.value.length,T.value.length);T.scrollTop=T.scrollHeight};
 const close=()=>{O.classList.remove('show');O.onclick=O.onkeydown=null};
 const ask=async()=>{if(!dirty()||await askConfirm('Throw away your bulk edit changes?','Discard',1))close()};
 T.oninput=()=>{txt[tab]=T.value;paint();$('bkErr').hidden=true};
 const all=()=>BULK_TABS.flatMap(([k])=>bulkItems(txt[k],k));
 const reprint=()=>{const {out}=bulkMatch(all(),!showP),by={};BULK_TABS.forEach(([k])=>by[k]=[]);
  out.forEach(m=>(by[m.it.section]||by.main).push(bulkLine({it:{...m.it,set:showP?m.it.set:null,num:showP?m.it.num:null,foil:showP?m.it.foil:false},e:m.e},showP)));
  BULK_TABS.forEach(([k])=>{txt[k]=by[k].join('\n')})};
 O.onclick=async e=>{const t=e.target;if(t===O||t.closest('[data-bkx]')){ask();return}
  const tb=t.closest('[data-bkt]');if(tb){tab=tb.dataset.bkt;show();return}
  if(t.closest('[data-bks]')&&!busy)save()};
 O.onchange=e=>{if(e.target.id==='bkP'){showP=e.target.checked;reprint();show()}};
 O.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ask()}else if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();if(!busy)save()}};
 async function save(){if(!dirty()){close();return}busy=true;const btn=O.querySelector('[data-bks]');btn.disabled=true;btn.textContent='Saving…';
  try{const items=all().filter(i=>i.qty>0&&i.name),{out}=bulkMatch(items,showP),fresh=out.filter(m=>!m.e);
   let made=[];if(fresh.length){made=await resolve(fresh.map(m=>m.it),()=>{})}
   const bad=made.map((r,i)=>[r,fresh[i]]).filter(([r])=>!r.card).map(([,m])=>m.it);
   if(bad.length){$('bkErr').hidden=false;$('bkErr').innerHTML=`<b>${bad.length} card${bad.length===1?'':'s'} not found.</b> Fix ${bad.length===1?'it':'them'} or remove the line, then save again: ${bad.map(i=>`<span>${esc(i.name)}${i.set?' ('+esc(i.set.toUpperCase())+')':''}</span>`).join('')}`;return}
   const kept=new Set();out.forEach(m=>{if(!m.e)return;const e=m.e;kept.add(e);e.qty=m.it.qty;e.section=m.it.section;e.tags=m.it.tags&&m.it.tags.length?m.it.tags:undefined;if(!e.tags)delete e.tags;if(showP&&m.it.set!==null)e.foil=m.it.foil&&e.card&&(e.card.finishes||['nonfoil','foil']).some(f=>f!=='nonfoil')?true:undefined;else if(m.it.foil)e.foil=true;if(!e.foil)delete e.foil;if(e.card&&e.foil!==undefined)e.card.usd=(e.foil?e.card.usdF:e.card.usdN)||e.card.usd;if(m.it.gtags&&m.it.gtags.length){e.gtags=m.it.gtags;takeGlobal(e)}});
   const add=made.map(n=>{if(n.gtags&&n.gtags.length)takeGlobal(n);else delete n.gtags;if(!n.tags)delete n.tags;if(n.foil&&n.card)n.card.usd=n.card.usdF||n.card.usd;return n});
   const before=deck.cards.length;deck.cards=[...deck.cards.filter(e=>kept.has(e)),...add];UI.sel=-1;
   const gone=before-kept.size;close();change();
   toast([add.length&&`${add.length} added`,gone&&`${gone} removed`].filter(Boolean).join(', ')||'Deck updated')}
  catch(err){toast('Could not save: '+(err.message||err))}
  finally{busy=false;if(btn.isConnected){btn.disabled=false;btn.textContent='Save changes'}}}
 show()}
