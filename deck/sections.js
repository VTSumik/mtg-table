'use strict';
const SECMAX=24;
const SECTONE={W:'#ede8dc',U:'#60a5fa',B:'#a98fd6',R:'#ff6b6b',G:'#10b981',C:'#b8b3c7'};
const SECDN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const SECPLUS='<svg class="dsplus" width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M5 1h2v10H5zM1 5h10v2H1z"/></svg>';
const PINMAX=2;
const pinAt=d=>typeof d.pin==='number'?d.pin:0;
function pinTrim(all,keep,now){const ids=new Set(secList().map(s=>s.id)),spot=x=>x.folder?'f:'+x.folder:'s:'+dSec(x,ids),by={};
 all.forEach(d=>{if(d.pin)(by[spot(d)]=by[spot(d)]||[]).push(d)});let n=0;
 Object.values(by).forEach(a=>{if(a.length<=PINMAX)return;a.sort((x,y)=>(keep&&keep.has(y.id))-(keep&&keep.has(x.id))||pinAt(y)-pinAt(x));a.slice(PINMAX).forEach(d=>{delete d.pin;d.lt=now;n++})});return n}
const secClean=s=>({id:String(s.id),n:String(s.n||'Section').trim().slice(0,40)||'Section',p:[...'WUBRGC'].filter(c=>String(s.p||'').includes(c)).join(''),o:typeof s.o==='number'&&isFinite(s.o)?s.o:0});
function secList(){const v=LPV(),a=Array.isArray(v.secs)?v.secs:[];return a.filter(s=>s&&typeof s.id==='string'&&s.id).map(secClean).sort((a,b)=>a.o-b.o).slice(0,SECMAX)}
const dSec=(d,ids)=>d.sec&&ids.has(d.sec)?d.sec:'';
const fSec=(f,ids)=>{const s=folderLook(f).sec;return s&&ids.has(s)?s:''};
function secSave(fn){saveLibPrefs(v=>{const a=(Array.isArray(v.secs)?v.secs:[]).filter(s=>s&&s.id).map(secClean).sort((x,y)=>x.o-y.o);const r=fn(a)||a;v.secs=r.map((s,i)=>Object.assign(s,{o:(i+1)*1024}))})}
let SECOPEN=(()=>{try{return Math.max(0,parseInt(localStorage.getItem('tt.secopen'),10)||0)}catch{return 0}})();
let SECED=null;
function secSetOpen(n){SECOPEN=Math.max(0,n|0);try{localStorage.setItem('tt.secopen',String(SECOPEN))}catch{}}
const secPips=p=>[...'WUBRGC'].filter(c=>p.includes(c)).map(c=>`<i class="ms ms-${c.toLowerCase()} ms-cost"></i>`).join('');
function secLine(p){const cs=[...'WUBRGC'].filter(c=>p.includes(c)).map(c=>SECTONE[c]).filter(Boolean);if(!cs.length)return '';return `--sl:linear-gradient(90deg,${cs.length===1?cs[0]+','+cs[0]+'88':cs.join(',')},transparent)`}
const secCount=x=>{const a=x.d.length,b=x.f.length;return [a?`${a} deck${a===1?'':'s'}`:'',b?`${b} folder${b===1?'':'s'}`:''].filter(Boolean).join(' · ')||'Empty'};
function secSplit(L,F){const S=secList(),ids=new Set(S.map(s=>s.id)),g={'':{d:[],f:[]}};S.forEach(s=>g[s.id]={d:[],f:[]});
 L.forEach(d=>g[d.folder?'':dSec(d,ids)].d.push(d));F.forEach(f=>g[fSec(f,ids)].f.push(f));
 if(LIB.sort!=='custom')Object.values(g).forEach(x=>{x.d=[...x.d.filter(d=>d.pin),...x.d.filter(d=>!d.pin)]});
 return {S,g}}
function secGrid(L,F,inF){const custom=LIB.sort==='custom',n=L.length+F.length;
 if(custom&&F.length)return `<div class="decks2 mixed ordered">${mixItems(L,F).map(x=>x.kind==='f'?folderTile(x.f,inF(x.f)):deckTile(x.d,!!x.d.pin&&n>1)).join('')}</div>`;
 return `${F.length?`<div class="fgrid">${F.map(f=>folderTile(f,inF(f))).join('')}</div>`:''}${L.length?`<div class="decks2${custom?' ordered':''}">${L.map(d=>deckTile(d,!!d.pin&&L.length>1)).join('')}</div>`:''}`}
function secHead(s,x,ar){const ed=!ar&&SECED&&SECED.id===s.id?SECED.mode:'';
 const title=ed==='name'?`<input class="dsni" id="dsni" maxlength="40" value="${esc(s.n)}" aria-label="Section name" spellcheck="false">`:`<h2${ar?'':` data-sname="${esc(s.id)}" title="Click to rename"`}>${esc(s.n)}</h2>`;
 return `<div class="sec-head dsh" data-sec="${esc(s.id)}"${s.p?` style="${secLine(s.p)}"`:''}>${s.p?`<span class="dsp">${secPips(s.p)}</span>`:''}${title}<div class="rule"></div><span class="dsn">${secCount(x)}</span>${ar?'':`<button class="dsm" type="button" data-lsmenu="${esc(s.id)}" aria-label="Options for section ${esc(s.n)}">${DOTS}</button>`}</div>
 ${ed==='pips'?`<div class="dspe" role="group" aria-label="Mana symbols for ${esc(s.n)}"><span>Mana symbols</span>${[...'WUBRGC'].map(c=>`<button type="button" data-spip="${c}" aria-pressed="${s.p.includes(c)}" aria-label="${{W:'White',U:'Blue',B:'Black',R:'Red',G:'Green',C:'Colorless'}[c]}"><i class="ms ms-${c.toLowerCase()} ms-cost"></i></button>`).join('')}<button class="btn sm go" type="button" data-sped>Done</button></div>`:''}`}
function secCards(L,F,inF){const {S,g}=secSplit(L,F),open=S.slice(0,Math.min(SECOPEN,S.length)),next=S[open.length],m=g[''];
 let h=m.d.length||m.f.length?secGrid(m.d,m.f,inF):S.length?`<div class="dsempty">Everything is in your sections.</div>`:'';
 open.forEach(s=>{const x=g[s.id];h+=`<section class="dsec" data-sec="${esc(s.id)}">${secHead(s,x)}${x.d.length||x.f.length?secGrid(x.d,x.f,inF):`<div class="dsempty">Nothing here yet. Press Arrange and drag decks or folders into this section.</div>`}</section>`});
 h+=`<div class="secmore">${next?`<button class="dmore" type="button" data-lsmore><b>${SECDN}More</b><small>${next.p?`<span class="dsp">${secPips(next.p)}</span>`:''}${esc(next.n)} · ${secCount(g[next.id])}</small></button>`:''}<div class="secacts">${S.length<SECMAX?`<button class="btn sm ghost" type="button" data-lsnew>${SECPLUS}New section</button>`:''}${open.length?`<button class="btn sm ghost" type="button" data-lsless>Hide sections</button>`:''}</div></div>`;
 return h}
function secFocusName(){const i=$('dsni');if(!i)return;i.focus();i.select();let done=false;
 const fin=ok=>{if(done)return;done=true;const id=SECED&&SECED.id,v=i.value.trim().replace(/\s+/g,' ').slice(0,40);SECED=null;if(ok&&v&&id)secSave(a=>{const s=a.find(x=>x.id===id);if(s)s.n=v});library()};
 i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fin(true)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fin(false)}});
 i.addEventListener('blur',()=>fin(true))}
function secNew(){const S=secList();if(S.length>=SECMAX){toast('You can have up to '+SECMAX+' sections');return}
 const id='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);secSave(a=>{a.push({id,n:'New section',p:'',o:1e12});return a});
 secSetOpen(S.length+1);SECED={id,mode:'name'};library();const el=document.querySelector(`.dsec[data-sec="${CSS.escape(id)}"]`);if(el)el.scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'});secFocusName()}
function secMenu(x,y,id){const S=secList(),i=S.findIndex(s=>s.id===id);if(i<0)return;const s=S[i];LCTX={sec:id};const it=(k,l,c='')=>`<button role="menuitem" data-li="${k}"${c?` class="${c}"`:''}>${l}</button>`;
 lctxShow(x,y,`<div class="cxh"><b>${esc(s.n)}</b><small>Section</small></div>${it('srename','Rename')}${it('spips','Mana symbols')}${i>0?it('sup','Move up'):''}${i<S.length-1?it('sdown','Move down'):''}<hr>${it('sdel','Delete section (keeps the decks)','red')}`)}
async function secAct(k,id){const S=secList(),i=S.findIndex(s=>s.id===id);if(i<0)return;const s=S[i];
 if(k==='srename'){SECED={id,mode:'name'};library();secFocusName();return}
 if(k==='spips'){SECED={id,mode:'pips'};library();return}
 if(k==='sup'||k==='sdown'){const j=k==='sup'?i-1:i+1;if(j<0||j>=S.length)return;secSave(a=>{const t=a[i];a[i]=a[j];a[j]=t;return a});library();return}
 if(k==='sdel'){if(!await askConfirm(`Delete the section "${s.n}"? Its decks and folders move back to the main grid.`,'Delete section',1))return;
  const all=load(),now=Date.now();let ch=false;all.forEach(d=>{if(d.sec===id){delete d.sec;d.lt=now;ch=true}});
  const mainPins=new Set(all.filter(d=>d.pin&&!d.folder&&!d.sec).map(d=>d.id).filter(x=>!all.find(d=>d.id===x&&d.lt===now)));
  saveLibPrefs(v=>{v.secs=(Array.isArray(v.secs)?v.secs:[]).filter(x=>x&&x.id!==id)});const cut=pinTrim(all,mainPins,now);if(ch||cut)store(all);if(cut)toast(cut===1?'The main grid already had two pinned decks, so one moved deck is no longer pinned':'The main grid already had two pinned decks, so '+cut+' moved decks are no longer pinned');
  saveLibPrefs(v=>{v.secs=(Array.isArray(v.secs)?v.secs:[]).filter(x=>x&&x.id!==id);if(v.folders)Object.values(v.folders).forEach(o=>{if(o&&o.sec===id)delete o.sec})});
  if(SECOPEN>i)secSetOpen(SECOPEN-1);library();return}}
document.addEventListener('click',e=>{if(deck)return;const t=e.target;
 if(t.closest('[data-lsmore]')){secSetOpen(SECOPEN+1);library();const S=secList(),s=S[Math.min(SECOPEN,S.length)-1];const el=s&&document.querySelector(`.dsec[data-sec="${CSS.escape(s.id)}"]`);
  if(el&&!RM.matches)el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'});return}
 if(t.closest('[data-lsless]')){secSetOpen(0);library();return}
 if(t.closest('[data-lsnew]')){secNew();return}
 const sm=t.closest('[data-lsmenu]');if(sm){e.preventDefault();e.stopPropagation();const r=sm.getBoundingClientRect();secMenu(r.right,r.bottom+4,sm.dataset.lsmenu);return}
 const sn=t.closest('[data-sname]');if(sn&&!LIB.arr){SECED={id:sn.dataset.sname,mode:'name'};library();secFocusName();return}
 const sp=t.closest('[data-spip]');if(sp&&SECED){const c=sp.dataset.spip,id=SECED.id;secSave(a=>{const s=a.find(x=>x.id===id);if(s)s.p=s.p.includes(c)?s.p.replace(c,''):s.p+c});library();const b=document.querySelector(`[data-spip="${c}"]`);if(b)b.focus();return}
 if(t.closest('[data-sped]')){SECED=null;library();return}});
