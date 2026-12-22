'use strict';
const stepsEl=$('steps');
function step(t,cls='run'){const d=document.createElement('div');d.className=cls;d.textContent=t;stepsEl.append(d);return{ok:x=>{d.className='ok';if(x)d.textContent=x},bad:x=>{d.className='bad';d.textContent=x}}}
const saved=window.TTDecks?TTDecks.list():[];
$('myDeck').innerHTML=saved.length?saved.map((d,i)=>`<option value="s${i}">${esc(d.name)}</option>`).join(''):'<option value="">No decks yet · build one in Your Decks</option>';
$('oppDeck').innerHTML='<option value="auto">Tournament deck · matches your format</option><option value="solo">No opponent · solo practice</option>'+saved.map((d,i)=>`<option value="s${i}">${esc(d.name)} (your deck)</option>`).join('');
{let pick=null;try{pick=localStorage.getItem('tt.pick');localStorage.removeItem('tt.pick')}catch{}const i=pick?saved.findIndex(d=>d.id===pick):-1;if(i>=0)$('myDeck').value='s'+i}

const QS=new URLSearchParams(location.search);
const ROOM_PARAM=(QS.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
window.MP_ROOM=/^[A-Z0-9]{4,12}$/.test(ROOM_PARAM)?ROOM_PARAM:null;
window.MP_CONN=null;
window.MP_STATE=null;

const AUTO=/[?&]auto=1\b/.test(location.search)&&!window.MP_ROOM;
{let M=null;try{M=JSON.parse(sessionStorage.getItem('tt.match')||'null')}catch{}
 if(AUTO&&/[?&]resume=1\b/.test(location.search)){try{const sv=JSON.parse(localStorage.getItem('tt.resume')||'null');if(sv&&sv.m&&sv.json&&Date.now()-sv.at<864e5){M=sv.m;sessionStorage.setItem('tt.match',JSON.stringify(M))}}catch{}}
 if(AUTO&&M&&M.mode==='ai'){
  const val=k=>{if(!k)return'';if(k.startsWith('s:')){const i=saved.findIndex(d=>d.id===k.slice(2));return i>=0?'s'+i:''}return k};
  const setIf=(id,v)=>{const el=$(id);if(el&&v&&[...el.options].some(o=>o.value===v))el.value=v};
  setIf('myDeck',val(M.my));setIf('oppDeck',val(M.opp));setIf('aiLvl',M.ai);setIf('first',M.first);window.__OPPN=Math.min(3,Math.max(1,(+M.seats||2)-1));window.__OPPK=[val(M.opp2),val(M.opp3)];
 }else if(AUTO){location.replace('/play')}}

function deckFrom(key){
 const d=saved[+key.slice(1)],cm=[],mn=[];
 if(!d)throw new Error('Pick one of your decks first. Build one in Your Decks');
 for(const e of d.cards){if(!e.card||e.section==='side'||e.section==='maybe')continue;const n=e.card.name;if(e.card.img){OWNART.add(n);IMG[n]=e.card.img;BIG[n]=e.card.big||e.card.img;if(n.includes(' // ')){const f=n.split(' // ')[0];IMG[f]=IMG[f]||e.card.img;BIG[f]=BIG[f]||BIG[n]}}
  for(let k=0;k<(e.qty||1);k++)(e.section==='cmdr'?cm:mn).push(n)}
 return{name:d.name,commander:cm,main:mn,printings:deckPrintings(d),foil:deckFoil(d)}}
async function canonAll(lists){const m=await eng('canon',{lists});if(m.error)throw new Error(m.error);return m.res}
async function boot(){
 const bar=$('barI');let s=step('Engine build');bar.style.width='5%';let sw=null,sc=null;
 const info=await engBoot(p=>{
  if(p.stage==='version'){s.ok(`phase ${p.ver.phase_ref} · ${String(p.ver.phase_sha).slice(0,8)}`);sw=step('Rules engine');bar.style.width='15%'}
  else if(p.stage==='wasm'){sw&&sw.ok(ENG.mode==='background'?'running in the background':'running on this page');sc=step('Card database');bar.style.width='30%'}
  else if(p.stage==='download'){bar.style.width='60%'}
  else if(p.stage==='cards'){sc&&sc.ok(`${Number(p.n).toLocaleString()} cards${p.fromCache?' (cached)':''}`);bar.style.width='90%'}});
 if(info.error){(sc||sw||s).bad(info.error);return}
 if(info.view==='lean')step('Fast view').ok('fast view on (table patch)');
 s=step('Combo data');const nc=await loadCombos();nc?s.ok(`${nc.toLocaleString()} combos from Commander Spellbook`):s.ok('Combo data not built yet. It arrives with the next weekly build');
 bar.style.width='100%';if(window.MP_ROOM&&typeof roomEngineReady==='function'){roomEngineReady();return}const b=$('startB');b.disabled=false;b.textContent=window.MP_ROOM?'Enter room '+window.MP_ROOM:($('labSel')?.value?'Start test board':'Start game');b.onclick=start;if(AUTO||window.MP_ROOM)start()}
function resetTable(){refresh0.fin=0;for(const k in EL){EL[k].remove();delete EL[k]}for(const k in STK){STK[k].remove();delete STK[k]}for(const k in SKE){SKE[k].remove();delete SKE[k]}for(const k in GROUP)delete GROUP[k];for(const k in BORD)delete BORD[k];HS.custom=null;
 PREV=new Map();PREVLIFE={};lastTurnKey='';LOOP=null;LOOPHOLD=null;LOOPK=0;HIST.length=0;PASS=null;ANN.clear();
 document.querySelectorAll('.cs').forEach(e=>e.innerHTML='');document.querySelectorAll('[data-o]').forEach(e=>{delete e.dataset.o});}
const LAB={
 'Sprout Swarm + Witherbloom':`battlefield: Witherbloom, the Balancer, Llanowar Elves, Elvish Mystic, Fyndhorn Elves, 3x Forest
hand: Sprout Swarm`,
 'Priest of Gix + Chthonian Nightmare':`battlefield: Chthonian Nightmare, Shambling Ghast, Swamp
graveyard: Priest of Gix
energy: 3`,
 'Karmic Guide + Junji (Blood Artist)':`battlefield: Karmic Guide, Junji, the Midnight Sky, Viscera Seer, Blood Artist, 2x Plains`,
 'Warren Soultrader + Forsaken Miner':`battlefield: Warren Soultrader, Forsaken Miner, Blood Artist, Swamp`,
 'Kenrith + Smothering Tithe + Nyxbloom + Biomancer\'s Familiar':`battlefield: Kenrith, the Returned King, Smothering Tithe, Nyxbloom Ancient, Biomancer's Familiar, Island, Plains
opponent life: 40`,
 'Super-Skrull + Smothering Tithe + Zirda':`battlefield: Super-Skrull, Smothering Tithe, Zirda, the Dawnwaker, Island, 3x Plains
opponent life: 40`,
 "Sensei's Top + Foundry Inspector (decking)":`battlefield: Sensei's Divining Top, Foundry Inspector, Island`,
 'Seasons Past + Rude Awakening (rough, edit to your list)':`battlefield: Witherbloom, the Balancer, Llanowar Elves, Elvish Mystic, Fyndhorn Elves, Birds of Paradise, Wall of Roots, 3x Forest, 2x Swamp, Bayou
hand: Seasons Past
graveyard: Demonic Tutor, Rude Awakening`,
 'Possibility Storm + Void Mirror (trigger order)':`battlefield: Possibility Storm, Void Mirror, 4x Mountain
hand: Ornithopter, Memnite, Lightning Bolt
library: Ornithopter, Memnite, Mishra's Bauble`,
 'Possibility Storm + Vexing Bauble (trigger order)':`battlefield: Possibility Storm, Vexing Bauble, 4x Mountain
hand: Ornithopter, Memnite, Lightning Bolt
library: Ornithopter, Memnite, Mishra's Bauble`,
 'Empty: write your own':`battlefield: 
hand: 
graveyard: 
energy: 0
opponent battlefield: 
opponent life: 40`};
function labSetup(){const sel=$('labSel');if(!sel||sel.options.length>1)return;
 for(const k of Object.keys(LAB)){const o=document.createElement('option');o.value=k;o.textContent=k;sel.append(o)}
 const last=localStorage.getItem('tt.lab');if(last){const o=document.createElement('option');o.value='__last';o.textContent='My last test board';sel.append(o)}
 sel.onchange=()=>{const v=sel.value;$('labBox').style.display=v?'':'none';if(v)$('labTxt').value=v==='__last'?localStorage.getItem('tt.lab')||'':LAB[v];
  $('startB').textContent=v?'Start test board':'Start game'}}
labSetup();
async function startLab(){
 const text=$('labTxt').value;try{localStorage.setItem('tt.lab',text)}catch{}
 const p=await eng('labParse',{text});if(p.error){step('Could not read that board: '+p.error,'bad');return}
 if(p.miss?.length)step(`Not cards the engine knows: ${p.miss.slice(0,6).join(', ')}${p.miss.length>6?'…':''}`,'bad');
 p.me.life??=40;p.opp.life??=40;
 const m=await eng('scenario',{me:p.me,opp:p.opp,level:AI,seed:Math.floor(Math.random()*1e9)});
 if(m.error){step('Could not set up the board: '+m.error,'bad');return}
 resetTable();
 const mine=[...(p.me.battlefield||[]),...(p.me.hand||[]),...(p.me.graveyard||[]),...(p.me.library||[])];
 dcSet(ME,mine,[]);DC[OP]=[];
 P.o1.name='Opponent';P.me.name='You';
 introOut();$('seats').innerHTML='';VER=0;SNAP=null;takeView(m);refresh();
 toast('Test board ready. It is your main phase')}
async function startSolo(){
 if(myFormat()!=='commander'){step('Solo practice works with Commander decks for now. Pick a Tournament deck or one of your decks as the opponent','bad');return}
 const me=deckFrom($('myDeck').value);FOILS.me=new Set(me.foil);
 const [a,ac]=await canonAll([me.main,me.commander]),miss=[...a.miss,...ac.miss];
 if(miss.length)step(`Skipped ${miss.length} card(s) the engine doesn't know yet: ${miss.slice(0,6).join(', ')}${miss.length>6?'…':''}`,'bad');
 if(!ac.out.length){step('Your deck has no commander set. Pick one on the deck page first','bad');return}
 const m=await eng('solo',{deck:{main_deck:a.out,commander:ac.out},seed:Math.floor(Math.random()*1e9)});
 if(m.error){step('Could not start: '+m.error,'bad');return}
 resetTable();window.MP_SOLO=true;document.body.classList.add('solo');
 dcSet(ME,a.out,ac.out);DC[OP]=[];
 P.o1.name='Goldfish';P.me.name='You';
 introOut();$('seats').innerHTML='';VER=0;SNAP=null;takeView(m);refresh();
 toast('Solo practice: every turn is yours. Attack or burn the goldfish to time your kill.')}

const fmtOfKey=k=>k&&k[0]==='s'&&saved[+k.slice(1)]?TTF.of(saved[+k.slice(1)]):'commander';
const myFormat=()=>fmtOfKey($('myDeck').value);
const nxKey=k=>!!(k&&k[0]==='s'&&['noctem','anything'].includes(saved[+k.slice(1)]?.format));
async function tournamentDeck(fmt){
 let all=(await TTF.aiDecks())[fmt]||[];
 if(fmt==='commander'){const want=AI==='CEDH'?'cedh':'casual',same=all.filter(d=>d.tier===want);if(same.length)all=same}
 const pool=all.slice().sort(()=>Math.random()-.5);
 for(const d of pool.slice(0,12)){
  const [m,c]=await canonAll([d.main,d.commander]);if(m.miss.length+c.miss.length)continue;
  if(fmt!=='commander'){const chk=await eng('deckcheck',{main:m.out,commander:[],format:TTF.ENGINE[fmt]});if(chk.error||!chk.ok)continue}
  step(`Opponent: ${d.name}${d.event?' at '+d.event:''} · Data provided by TopDeck.gg`).ok();
  return{name:d.name,commander:d.commander,main:d.main}}
 step(all.length?`None of the recent ${TTF.name(fmt)} tournament decks are legal right now. Pick one of your own decks as the opponent`:`No ${TTF.name(fmt)} tournament decks yet. Pick one of your own ${TTF.name(fmt)} decks as the opponent`,'bad');
 return null}

let STARTING=false;
async function start(){if(STARTING)return;STARTING=true;const b=$('startB');b.disabled=true;
 try{window.GLOG=null;let GL0=null;try{GL0=localStorage.getItem('tt.glog');localStorage.removeItem('tt.glog')}catch{}
  AI=$('aiLvl').value;
  if($('labSel')?.value){await startLab();return}
  if($('oppDeck').value==='solo'){await startSolo();return}
  if(AUTO){let sv=null,M0=null;try{sv=JSON.parse(localStorage.getItem('tt.resume')||'null');M0=JSON.parse(sessionStorage.getItem('tt.match')||'null')}catch{}
   if(sv&&sv.json&&M0&&sv.match===M0.at&&Date.now()-sv.at<864e5){const m=await eng('load',{json:sv.json});
    if(m&&!m.error){resetTable();const d=sv.decks||[[],[],[],[]];dcSet(ME,d[0],d[1]);dcSet(OP,d[2],d[3]);[$('myDeck').value,$('oppDeck').value].forEach((k,j)=>{if(k&&k!=='auto'&&k!=='solo')try{FOILS[j?'o1':'me']=new Set(deckFrom(k).foil)}catch{}});const sx=Array.isArray(sv.xs)?sv.xs:[];sx.forEach((x,i)=>{DC[i+2]=deckCombos(x.m||[],x.c||[]);seatP('o'+(i+2)).name=x.n||'Opponent '+(i+2)});window.DECKNAMES=[...new Set([...d.flat(),...sx.flatMap(x=>[...(x.m||[]),...(x.c||[])])])];try{artResolve(window.DECKNAMES)}catch{}P.o1.name=sv.opp||'Opponent';P.me.name='You';AI=sv.ai||AI;window.RESUME_META={match:sv.match,m:sv.m||M0,decks:d,xs:sx,opp:sv.opp,ai:AI};
     try{const g=JSON.parse(GL0||'null');if(g&&g.id&&!g.done&&Date.now()-g.at<864e5){window.GLOG=g;localStorage.setItem('tt.glog',GL0)}}catch{}
     introOut();$('seats').innerHTML='';VER=0;SNAP=null;takeView(m);refresh();toast('Picked up your game where you left it');return}}}
  if(!$('myDeck').value){step('Build a deck in Your Decks first, then come back to play','bad');return}
  const fmt=myFormat(),cmdr=fmt==='commander';
  if(!fmt){step('Your deck has no format yet. Pick one with the Format chip in Your Decks','bad');return}
  const ok=$('oppDeck').value,me=deckFrom($('myDeck').value);AI=$('aiLvl').value;
  let op;
  if(ok==='auto'){op=await tournamentDeck(fmt);if(!op)return}
  else{if(fmtOfKey(ok)!==fmt){step(`Both decks need the same format: yours is ${TTF.name(fmt)}, the opponent's is ${TTF.name(fmtOfKey(ok))}`,'bad');return}op=deckFrom(ok)}
  FOILS.me=new Set(me.foil);FOILS.o1=new Set(op.foil||[]);
  const nOpp=cmdr?Math.min(3,Math.max(1,+window.__OPPN||1)):1,more=[];
  for(let i=1;i<nOpp;i++){const k=(window.__OPPK||[])[i-1];let x=null;if(k&&k!=='auto'&&k!=='solo'){if(fmtOfKey(k)!==fmt){step(`Opponent ${i+1}'s deck needs to be ${TTF.name(fmt)} too`,'bad');return}x=deckFrom(k)}else{x=await tournamentDeck(fmt);if(!x)return}FOILS['o'+(i+1)]=new Set(x.foil||[]);more.push(x)}
  const [a,ac,o,oc]=await canonAll([me.main,cmdr?me.commander:[],op.main,cmdr?op.commander:[]]),miss=[...a.miss,...ac.miss];
  const xs=[];for(const x of more){const [xm,xc]=await canonAll([x.main,x.commander||[]]);xs.push({name:x.name,m:xm.out,c:xc.out})}
  if(miss.length)step(`Skipped ${miss.length} card(s) the engine doesn't know yet: ${miss.slice(0,6).join(', ')}${miss.length>6?'…':''}`,'bad');
  if(cmdr&&!ac.out.length){step('Your deck has no commander set. Pick one on the deck page first','bad');return}
  if(!cmdr){const chk=await eng('deckcheck',{main:a.out,commander:[],format:TTF.ENGINE[fmt]});if(chk.error||!chk.ok){step(`Your deck isn't ${TTF.name(fmt)}-legal: `+((chk.reasons||[]).slice(0,3).join(' · ')||chk.error),'bad');return}}
  const f=$('first').value,first=f==='r'?Math.floor(Math.random()*(nOpp+1)):+f;
  const br=AI==='CEDH'?{bracket_tier:'cedh'}:{};
  const m=await eng('start',{decks:{player:{main_deck:a.out,commander:ac.out,sideboard:[],...br},opponent:{main_deck:o.out,commander:oc.out,sideboard:[],...br},ai_decks:xs.map(x=>({main_deck:x.m,commander:x.c,sideboard:[],...br})),ai_difficulties:Array(nOpp).fill(AI)},seed:Math.floor(Math.random()*1e9),first,players:nOpp+1,format:TTF.ENGINE[fmt],noctem:nxKey($('myDeck').value)});
  if(m.error){step('Could not start: '+m.error,'bad');return}
  resetTable();window.DECKNAMES=[...new Set([...ac.out,...oc.out,...a.out,...o.out,...xs.flatMap(x=>[...x.c,...x.m])])];try{artResolve(window.DECKNAMES)}catch{}
  dcSet(ME,a.out,ac.out);dcSet(1,o.out,oc.out);xs.forEach((x,i)=>{dcSet(i+2,x.m,x.c)});
  const cn=(c,n)=>c[0]?c[0].split(',')[0]:(n||'Opponent').split(' · ')[0];P.o1.name=cn(oc.out,op.name);xs.forEach((x,i)=>{seatP('o'+(i+2)).name=cn(x.c,x.name)});P.me.name='You';
  {const sk=$('myDeck').value,sd=sk&&sk[0]==='s'?saved[+sk.slice(1)]:null;if(sd&&sd.id&&!window.MP_ROOM&&window.TTGames){const V=sd.vers||[],L=V[V.length-1];window.GLOG={id:sd.id,v:L&&L.h===TTGames.hash(sd)?L.t:0,lvl:AI,opp:(oc.out.length?oc.out.join(' + '):op.name||'').slice(0,120),f:first===0?1:0,at:Date.now()};try{localStorage.setItem('tt.glog',JSON.stringify(window.GLOG))}catch{}}}
  {let M0=null;try{M0=JSON.parse(sessionStorage.getItem('tt.match')||'null')}catch{}window.RESUME_META=AUTO&&M0?{match:M0.at,m:M0,decks:[a.out,ac.out,o.out,oc.out],xs:xs.map((x,i)=>({n:P['o'+(i+2)].name,m:x.m,c:x.c})),opp:P.o1.name,ai:AI}:null;try{localStorage.removeItem('tt.resume');localStorage.removeItem('tt.resume.meta')}catch{}}
  introOut();if(!window.MP_ROOM)$('seats').innerHTML='';VER=0;SNAP=null;takeView(m);refresh()}
 finally{STARTING=false;b.disabled=false}}
apbSync();size();if(PERF.on)perfStart();
const probe=new Image();probe.onload=()=>{imgOK=true;setBacks();new Image().src=viaArt(BACKURL);for(const id in EL){const e=EL[id];e.dataset.n='~'}document.querySelectorAll('.pile').forEach(p=>p.dataset.k='');if(G)render()};probe.onerror=()=>{if(probe.dataset.f)return;probe.dataset.f=1;ARTON=false;probe.src='https://api.scryfall.com/cards/named?exact=Swamp&format=image&version=thumb'};if(ARTON)fetch(ARTHOST+'/ok',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;probe.onload()}).catch(()=>probe.onerror());else probe.src='https://api.scryfall.com/cards/named?exact=Swamp&format=image&version=thumb';
window.__tt={run:async code=>{const m=await eng('run',{code});if(m.error)throw new Error(m.error);return m.value},reload:async()=>{const m=await eng('view');takeView(m);refresh()},call:eng,get ENG(){return{mode:ENG.mode,ready:ENG.ready,failed:ENG.failed,st:ENG.st,busy:BUSY}},get G(){return G},get VI(){return VI},get S(){return S},engineFor,choose,submit,get LOOPK(){return LOOPK},get HIST(){return HIST},get LOOP(){return LOOP},get ORD(){return ORD}};
boot();
function skyPos(){const g=document.getElementById('phg');if(g){const q=g.getBoundingClientRect(),R0=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mo'))||30;if(q.width)return{x:q.left+q.width/2,y:q.top+q.height/2,r:R0}}const m=document.querySelector('.mat'),r=m?m.getBoundingClientRect():null,R=Math.min(innerHeight*.13,innerWidth*.085);return{x:innerWidth/2,y:Math.max(R*.5,(r&&r.height?r.top:innerHeight*.2)-R*.05),r:R}}
function skyFit(){const B=window.BootFX;if(B&&B.isAmbient&&B.isAmbient())B.moon(window.Entrance&&Entrance.finishing&&Entrance.finishing()?Entrance.finPos():skyPos())}
addEventListener('resize',()=>{clearTimeout(skyFit.t);skyFit.t=setTimeout(skyFit,160)});
function introOut(){const B=window.BootFX,nt=document.documentElement.classList.contains('nt')&&!document.documentElement.classList.contains('ph');if(nt&&window.Entrance&&Entrance.begin())return;if(nt&&B&&B.ambient&&B.ambient(skyPos())){setTimeout(skyFit,350);setTimeout(skyFit,1200);return}$('intro').classList.remove('show')}
