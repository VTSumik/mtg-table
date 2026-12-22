'use strict';
const stepsEl=$('steps');
function step(t,cls='run'){const d=document.createElement('div');d.className=cls;d.textContent=t;stepsEl.append(d);return{ok:x=>{d.className='ok';if(x)d.textContent=x},bad:x=>{d.className='bad';d.textContent=x}}}
const saved=window.TTDecks?TTDecks.list():[];
$('myDeck').innerHTML=saved.length?saved.map((d,i)=>`<option value="s${i}">${esc(d.name)}</option>`).join(''):'<option value="">No decks yet · build one in Your Decks</option>';
{let pick=null;try{pick=localStorage.getItem('tt.pick')}catch{}const i=pick?saved.findIndex(d=>d.id===pick):-1;if(i>=0)$('myDeck').value='s'+i}
$('myDeck').onchange=()=>{const v=$('myDeck').value;if(v[0]==='s'){try{localStorage.setItem('tt.pick',saved[+v.slice(1)].id)}catch{}}};

const QS=new URLSearchParams(location.search);
const ROOM_PARAM=(QS.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
window.MP_ROOM=/^[A-Z0-9]{4,12}$/.test(ROOM_PARAM)?ROOM_PARAM:null;
window.MP_CONN=null;
window.MP_STATE=null;
window.MP_SOLO=false;
let MP_BOOTED=false,MP_SEQ=0,MP_CHAIN=Promise.resolve(),MP_SENT_DECK=false,MP_SENT_FMT=null;
const MP_LOG=[];
const mpFirstMissing=()=>{let f=0;while(MP_LOG[f])f++;return f};

function deckFrom(key){
 const d=saved[+key.slice(1)],cm=[],mn=[];
 if(!d)throw new Error('Pick one of your decks first. Build one in Your Decks');
 for(const e of d.cards){if(!e.card||e.section==='side'||e.section==='maybe')continue;const n=e.card.name;if(e.card.img){OWNART.add(n);IMG[n]=e.card.img;BIG[n]=e.card.big||e.card.img;if(n.includes(' // ')){const f=n.split(' // ')[0];IMG[f]=IMG[f]||e.card.img;BIG[f]=BIG[f]||BIG[n]}}
  for(let k=0;k<(e.qty||1);k++)(e.section==='cmdr'?cm:mn).push(n)}
 return{name:d.name,commander:cm,main:mn,printings:deckPrintings(d),foil:deckFoil(d)}}
async function canonAll(lists){const m=await eng('canon',{lists});if(m.error)throw new Error(m.error);return m.res}

const roomFormat=()=>(window.MP_STATE&&window.MP_STATE.match&&window.MP_STATE.match.format)||'FreeformCommander';
const isCmdrFormat=f=>/Commander|Oathbreaker|TinyLeaders|NoctemAnything/.test(f);
const engFmt=f=>/^Noctem/.test(f)?'FreeformCommander':f;
const fmtLabel=f=>f==='FreeformCommander'?'Commander':f==='NoctemCommander'?'Noctem Commander':f==='NoctemAnything'?'Noctem Anything Goes':f;
const BRKN={1:'Exhibition',2:'Battlecruiser',3:'Clash',4:'High-Power',5:'Unlimited',6:'cEDH'},NBRKN={1:'Battlecruiser',2:'Clash',3:'High-Power',4:'Limitless',5:'cEDH'};
const brkTop=f=>f==='NoctemCommander'?5:6,brkNum=n=>n===6?5:n,brkLbl=(n,f)=>`B${brkNum(n)} · ${brkNames(f)[n]}`;
const brkNames=f=>f==='NoctemCommander'?NBRKN:BRKN;
const rangeTxt=(L,f)=>{const N=brkNames(f);return L.lo===L.hi?`bracket ${brkNum(L.lo)} · ${N[L.lo]}`:brkNum(L.lo)===brkNum(L.hi)?`bracket ${brkNum(L.lo)} · ${N[L.lo]} or ${N[L.hi]}`:`brackets ${brkNum(L.lo)} to ${brkNum(L.hi)} · ${N[L.lo]} to ${N[L.hi]}`};
function deckSig(d){const s=JSON.stringify([d.commander||[],d.main||[]]);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)+'.'+s.length}
function localBracket(d,f){if(!d||!Array.isArray(d.cards)||f==='NoctemAnything'||d.format==='anything')return null;const nx=d.format==='noctem';if((f==='NoctemCommander')!==nx)return null;const pw=d.pw||null,own=+(nx?d.nbracket:d.bracket)||0,calc=pw?Math.max(+(nx?pw.nb:pw.b)||0,+(nx?pw.nf:pw.f)||0):0;let b=Math.max(own,calc);if(!(b>=1&&b<=5))return null;if(!nx&&b===5&&pw&&pw.t==='cEDH')b=6;return b}
let MP_SENT_AT=0;
const LADDER_NAME={standard:'Standard',modern:'Modern',pioneer:'Pioneer',legacy:'Legacy',pauper:'Pauper',cedh:'cEDH',commander:'Commander','noctem-commander':'Noctem Commander','noctem-cedh':'Noctem cEDH','noctem-anything':'Noctem Anything Goes'};
const rankedOf=()=>window.MP_STATE&&window.MP_STATE.ranked;

async function sendMyMpDeck(type){
 if(!window.MP_CONN||!ENG.ready||MP_SENT_DECK)return;
 MP_SENT_DECK=true;lobbyButtons();lobbyMsg('');
 try{
  const me=deckFrom($('myDeck').value);FOILS.me=new Set(me.foil);const fmt=type==='mpSolo'?'FreeformCommander':roomFormat(),cmdr=isCmdrFormat(fmt);MP_SENT_AT=Date.now();
  const [a,ac]=await canonAll([me.main,cmdr?me.commander:[]]);
  if(a.miss.length+ac.miss.length)lobbyMsg(`Skipped ${a.miss.length+ac.miss.length} card(s) the engine doesn't know yet`);
  if(cmdr&&!ac.out.length){lobbyMsg('Your deck has no commander set. Pick one on the deck page first');MP_SENT_DECK=false;lobbyButtons();return}
  if(rankedOf()||engFmt(fmt)!=='FreeformCommander'){
   const fname=rankedOf()?(LADDER_NAME[rankedOf().ladder]||fmt):fmtLabel(fmt);
   if(rankedOf()&&a.miss.length+ac.miss.length){lobbyMsg('Ranked decks can only use cards the engine knows. Swap the skipped ones out');MP_SENT_DECK=false;lobbyButtons();return}
   const chk=await eng('deckcheck',{main:a.out,commander:ac.out,format:fmt});
   if(chk.error||!chk.ok){lobbyMsg(`Not legal in ${fname}: `+((chk.reasons||[]).slice(0,3).join(' · ')||chk.error||'unknown reason'));MP_SENT_DECK=false;lobbyButtons();return}
  }
  MP_SENT_FMT=fmt;
  {const sk=$('myDeck').value,sd=sk&&sk[0]==='s'?saved[+sk.slice(1)]:null;window.MPLOG=null;try{localStorage.removeItem('tt.mplog')}catch{}if(sd&&sd.id&&type!=='mpSolo'&&window.TTGames){const V=sd.vers||[],L=V[V.length-1],rk=rankedOf();window.MPLOG={room:window.MP_ROOM,id:sd.id,v:L&&L.h===TTGames.hash(sd)?L.t:0,m:rk?'ranked':'online',lvl:rk?(rk.ladder||''):'',at:Date.now()};try{localStorage.setItem('tt.mplog',JSON.stringify(window.MPLOG))}catch{}}}
  window.MP_CONN.send({type,name:me.name,main:a.out,commander:ac.out,cart:cmdrArt(ac.out),printings:me.printings,...(type==='mpReady'&&typeof SRV!=='undefined'&&SRV.on?{srv:true}:{})});
  $('startB').textContent=type==='mpSolo'?'Starting solo test…':((window.MP_STATE&&+window.MP_STATE.match?.seats||2)>2?'Ready · waiting for the other players…':'Ready · waiting for an opponent…');
 }catch(e){lobbyMsg('Could not send your deck: '+(e.message||e));MP_SENT_DECK=false;lobbyButtons()}}

async function startSharedMatch(st){
 if(MP_BOOTED||!ENG.ready||!st.match||!st.match.started)return;
 if(st.match.own&&st.match.own.on){if(typeof OWN!=='undefined'&&OWN.data)await ownBoot();return}
 if(st.match.server&&typeof srvRoom==='function'){if(!st.match.final&&!(SRV.dead&&st.match.srv&&SRV.dead===st.match.srv.code))await srvRoom(st);return}
 MP_BOOTED=true;
 const m0=st.match,d0=m0.decks[0],d1=m0.decks[1],nS=m0.solo!=null?2:Math.min(4,Math.max(2,+m0.seats||2)),dx=[...Array(Math.max(0,nS-2)).keys()].map(i=>m0.decks[i+2]||{main:[],commander:[]});
 const mySeat=Number.isInteger(st.you)&&st.you>=0&&st.you<nS?st.you:0;
 ME=mySeat;OP=mySeat===0?1:0;
 window.MP_SOLO=m0.solo!=null&&m0.solo===mySeat;
 const r=await eng('start',{
  decks:{
   player:{main_deck:d0.main,commander:d0.commander,sideboard:[],...(d0.printings&&d0.printings.length?{printings:d0.printings}:{})},
   opponent:{main_deck:d1.main,commander:d1.commander,sideboard:[],...(d1.printings&&d1.printings.length?{printings:d1.printings}:{})},
   ai_decks:dx.map(d=>({main_deck:d.main,commander:d.commander,sideboard:[],...(d.printings&&d.printings.length?{printings:d.printings}:{})})),ai_difficulties:Array(Math.max(1,nS-1)).fill('Medium')
  },
  seed:m0.seed,first:m0.first,mySeat,players:nS,life:m0.solo!=null?undefined:+m0.life||undefined,format:m0.solo!=null?'FreeformCommander':engFmt(m0.format||'FreeformCommander'),noctem:/^Noctem/.test(m0.format||'')
 });
 if(r.error){step('Could not start match: '+r.error,'bad');MP_BOOTED=false;return}
 resetTable();
 const allD=[d0,d1,...dx],myD=allD[mySeat],opD=allD[OP];
 allD.forEach((d,i)=>{dcSet(i,d.main,d.commander)});
 const oppSeat=st.seats?.find(p=>p.seat===OP);
 P.o1.av=oppSeat?.avatar||''; P.o1.name=window.MP_SOLO?'Goldfish':(oppSeat?.name||(opD.commander[0]?opD.commander[0].split(',')[0]:'Opponent'));
 if(nS>2){[...Array(nS).keys()].filter(i=>i!==ME).forEach((sn,j)=>{const k='o'+(j+1),so=st.seats?.find(p=>p.seat===sn),dd=allD[sn];seatP(k);P[k].name=so?.name||(dd&&dd.commander[0]?dd.commander[0].split(',')[0]:'Opponent');P[k].av=so?.avatar||''})}
 P.me.name=st.seats?.find(p=>p.seat===mySeat)?.name||'You';
 $('intro').classList.remove('show');$('seats').innerHTML='';
 document.body.classList.toggle('solo',window.MP_SOLO);
 setBadge(window.MP_SOLO?'Solo test':rankedOf()?'Ranked · '+(LADDER_NAME[rankedOf().ladder]||''):'Live');
 VER=0;SNAP=null;takeView(r);
 MP_SEQ=0;
 await mpDrain();
 refresh();
}

async function mpDrain(){
 if(!MP_BOOTED)return;
 const run=[];let mine=false;
 const flush=async()=>{if(run.length)await applyMpBatch(run.splice(0))};
 while(MP_LOG[MP_SEQ]){
  const ev=MP_LOG[MP_SEQ];
  if(ev.actor===ME)mine=true;
  if(ev.cid&&MP_PENDING.length&&MP_PENDING[0].cid===ev.cid){await flush();MP_PENDING.shift();MP_SEQ++;continue}
  if(MP_PENDING.length&&!MP_PENDING.some(p=>p.cid===ev.cid)){await flush();return mpRebuild()}
  run.push(ev);MP_SEQ++}
 await flush();
 if(mine)mpEchoed();
 if(MP_BOOTED)refresh()}
async function mpRebuild(){
 console.warn('Room order differed from this screen; rebuilding the game from the room');
 MP_PENDING.length=0;MP_BOOTED=false;if(typeof OWN!=='undefined')OWN.booted=null;await startSharedMatch(window.MP_STATE)}
function mpReceive(evs){for(const e of evs){const ev=typeof ownLocalize==='function'?ownLocalize(e):e;if(ev&&typeof ev.seq==='number')MP_LOG[ev.seq]=ev}MP_CHAIN=MP_CHAIN.then(mpDrain)}

function setBadge(t){const b=$('mpBadge');if(b)b.textContent=t}
function lobbyButtons(){
 const st=window.MP_STATE,started=!!(st&&st.match&&st.match.started),mine=st&&st.match&&st.match.decks&&st.match.decks[st.you]?{ready:true}:null;
 const go=$('startB'),solo=$('soloB'),ready=ENG.ready&&window.MP_CONN&&st&&!started&&!MP_SENT_DECK&&!(mine&&mine.ready);
 go.disabled=!ready;solo.disabled=!ready||!!rankedOf();$('myDeck').disabled=!ready;solo.style.display=rankedOf()?'none':'';go.onclick=()=>sendMyMpDeck('mpReady');const m=st&&st.match;
 if(st&&st.match&&st.match.final&&!started){go.disabled=true;go.textContent=st.match.final.void||'Match cancelled';return}
 if(!ENG.ready)go.textContent='Loading engine…';else if(!st)go.textContent='Joining room…';
 else if(started)go.textContent='Match in progress…';else if(m.allReady&&st.you===(st.host??0)&&!st.ranked){go.disabled=false;go.textContent='Start game';go.onclick=()=>{go.disabled=true;go.textContent='Starting…';window.MP_CONN.send({type:'mpStart'})}}
 else if(!MP_SENT_DECK&&!(mine&&mine.ready))go.textContent='Ready up';
 else if(mine&&mine.ready)go.textContent=(m.allReady?'Ready · waiting for the host to start':(+m.seats||2)>2?'Ready · waiting for the other players…':'Ready · waiting for an opponent…')}
const TIERS=[{n:'Bronze',min:0,c:'#fdba74'},{n:'Silver',min:900,c:'#e2e8f0'},{n:'Gold',min:1000,c:'#fde047'},{n:'Platinum',min:1100,c:'#6ee7b7'},{n:'Diamond',min:1200,c:'#e0f2fe'},{n:'Eclipse',min:1300,c:'#c084fc'}];
function tierOf(elo){elo=Math.round(+elo||0);let i=0;TIERS.forEach((t,k)=>{if(elo>=t.min)i=k});const t=TIERS[i],next=TIERS[i+1]||null,lo=i===0&&next?next.min-100:t.min;
 const div=next?['III','II','I'][Math.max(0,Math.min(2,Math.floor((elo-lo)/((next.min-lo)/3))))]:'';return{n:t.n,c:t.c,label:t.n+(div?' '+div:'')}}
let BUID=0;
function tierBadge(name){const k=String(name||'').toLowerCase(),u='lb'+(++BUID);
 if(k.includes('eclipse'))return`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="${u}" cx="50%" cy="50%" r="50%"><stop offset="28%" stop-color="#05030b"/><stop offset="56%" stop-color="#a855f7"/><stop offset="80%" stop-color="#38bdf8" stop-opacity=".75"/><stop offset="100%" stop-color="#090614" stop-opacity="0"/></radialGradient></defs><circle cx="12" cy="12" r="11" fill="url(#${u})"/><circle cx="12" cy="12" r="4.4" fill="#05030b" stroke="#e9d5ff" stroke-width="1"/></svg>`;
 const pal={diamond:['#e0f2fe','#7dd3fc'],platinum:['#6ee7b7','#2dd4bf'],gold:['#fde047','#f59e0b'],silver:['#e2e8f0','#94a3b8'],bronze:['#fdba74','#b45309']};
 const[c1,c2]=pal[Object.keys(pal).find(x=>k.includes(x))||'bronze'];
 return`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 21,9.5 17.5,21 6.5,21 3,9.5" fill="rgba(18,12,36,.9)" stroke="${c1}" stroke-width="1.7" stroke-linejoin="round"/><polygon points="12,6.5 17,11 12,18 7,11" fill="${c2}" fill-opacity=".85"/></svg>`}
const LOBBY_SEEN=new Set();let LOBBY_TITLED=false;
function seatHTML(p,st){
 const me=p.seat===st.you,deck=st.match&&st.match.decks&&st.match.decks[p.seat],ready=!!deck,dn=deck&&deck.name?deck.name:'';
 const fresh=!LOBBY_SEEN.has(p.seat+':'+p.id);LOBBY_SEEN.add(p.seat+':'+p.id);
 const av=p.avatar?`<img src="${esc(p.avatar)}" alt="">`:esc(String(p.name||'P').trim().slice(0,2).toUpperCase());
 const L=st.match&&st.match.limits,ck=st.match&&st.match.checks&&st.match.checks[p.seat],ckOk=ck&&ck.ok&&ready,N=brkNames(st.match&&st.match.format);
 const status=ready?(ck&&ck.pending?'Ready · checking the deck…':(dn?'Ready · '+esc(dn):'Ready')):ck&&!ck.ok?'Deck turned down: '+esc(ck.why||'outside the brackets'):p.away?'Not here right now':me?'Pick a deck and ready up':'Picking a deck…';
 const bchip=ckOk&&ck.b?`<span class="brk${ck.b===6?' c':''}" title="Bracket ${brkNum(ck.b)} · ${esc(N[ck.b]||'')}${ck.p!=null?' · power '+ck.p:''}"><svg class="brk-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20 6v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3.5z"/><path d="M9 12.2 12 9.5l3 2.7" stroke-linecap="round"/></svg>${ck.b===6?'cEDH':ck.b}</span>`:'';
 const placing=st.ranked&&p.rating!=null&&p.games!=null&&p.games<10,t=st.ranked&&p.rating!=null&&!placing?tierOf(p.rating):null;
 const nm=p.handle?`<a href="/u/${encodeURIComponent(p.handle)}" target="_blank" rel="noopener" title="Open @${esc(p.handle)}'s profile in a new tab">${esc(p.name)}</a>`:`<span>${esc(p.name)}</span>`;
 return`<div class="lseat${me?' me':''}${ready?' ready':''}${p.away&&!ready?' away':''}${fresh?' in':''}"${p.handle?` data-ph="${esc(p.handle)}" data-pn="${esc(p.name||'')}" data-pa="${esc(p.avatar||'')}"`:''}${t?` style="--tc:${t.c}"`:''}><span class="lav">${av}</span><div class="lwho"><b>${nm}${me?'<i>You</i>':p.id==='guest'?'<i class="g">Guest</i>':''}${bchip}</b><small${ck&&!ck.ok&&!ready?' class="lbad"':''}><em class="ldot"></em>${status}</small></div>${t?`<div class="lrank"><b>${tierBadge(t.n)}${Math.round(p.rating)}</b><small>${esc(t.label)}</small></div>`:placing?`<div class="lrank"><b class="pl">Placement</b><small>${p.games} of 10 games</small></div>`:''}</div>`}
function paintLobby(st){
 const box=$('lobbySeats');if(!box||!Array.isArray(st.seats))return;
 const fr=$('fmtRow'),fs=$('roomFmt'),cur=(st.match&&st.match.format)||'FreeformCommander';
 if(fr){fr.style.display=st.ranked?'none':'';if(document.activeElement!==fs)fs.value=cur;fs.disabled=st.you!==(st.host??0)||!!(st.match&&st.match.started);fs.title=st.you===(st.host??0)?'Pick the format for this room':'The host picks the format'}
 if(MP_SENT_DECK&&MP_SENT_FMT&&MP_SENT_FMT!==cur&&!(st.match&&st.match.started)){MP_SENT_DECK=false;MP_SENT_FMT=null;lobbyMsg('The format changed to '+fmtLabel(cur)+'. Pick a deck and ready up again')}
 else if(MP_SENT_DECK&&st.match&&!st.match.started&&!(st.match.decks&&st.match.decks[st.you])&&(Date.now()-MP_SENT_AT>4000||(st.match.checks&&st.match.checks[st.you]&&!st.match.checks[st.you].ok&&!st.match.checks[st.you].pending))){MP_SENT_DECK=false;MP_SENT_FMT=null;const ck=st.match.checks&&st.match.checks[st.you];lobbyMsg(ck&&!ck.ok?'Your deck was turned down. The reason is next to your name. Pick another deck and ready up':'The room settings changed. Pick a deck and ready up again')}
 applyHostPref(st);paintLimits(st);paintDeckPick(st);
 const need=st.ranked?st.ranked.seats:(st.match&&+st.match.seats||2),slots=Math.max(need,st.seats.length);
 const nReady=st.seats.filter(p=>st.match&&st.match.decks&&st.match.decks[p.seat]).length;
 let html=`<div class="lhead"><span>Players</span><span>${nReady} of ${need} ready</span></div><div class="lsets" style="font-size:12px;letter-spacing:.02em;opacity:.72;margin:2px 2px 8px">${need} players · ${(st.match&&+st.match.life)||40} life · ${(t=>t?(t<120?t+' second':t/60+' minute')+' timer':'No timer')(st.match&&+st.match.timer||0)}</div>`;
 for(let i=0;i<slots;i++){const p=st.seats[i];
  html+=p?seatHTML(p,st):`<div class="lseat open"><span class="lav"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><div class="lwho"><b><span>Waiting for a player</span></b><small>Invite a friend or share the code</small></div></div>`}
 if(box._h!==html){box._h=html;box.innerHTML=html}
 const n=st.seats.length;
 if(st.ranked){
  if(!LOBBY_TITLED){LOBBY_TITLED=true;const h=$('lobbyTitle');if(h)h.innerHTML=`${esc(LADDER_NAME[st.ranked.ladder]||st.ranked.ladder)} <span style="color:var(--amber)">Ranked</span>`}
  const left=Math.max(0,Math.round((st.ranked.readyBy-Date.now())/1000));
  setBadge(`Match found · ready up within ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`);
  const hint=$('lobbyHint');if(hint)hint.textContent='Ranked match: pick a deck that is legal in this format and ready up. If someone doesn’t ready up in time, the match is cancelled with no rating change.';
 }else setBadge(n<need?'Waiting for players · '+n+' of '+need+' here · share the code':nReady>=need?'Everyone is ready':'Players here: '+n);
 paintInvites(st);lobbyButtons()}
const FR_ACT={home:'Online',decks:'Building decks',explore:'Exploring',ranked:'Looking for a ranked game',rankings:'Checking the rankings',friends:'On the friends page',room:'In a room',play:'Setting up a game',playtest:'Playtesting','game-ai':'Playing against the AI','game-online':'In a game','game-ranked':'In a ranked game'};
const FR_SENT=new Set();
function paintInvites(st){
 const box=$('lobbyFr'),lc=$('lcode');if(!box)return;
 const open=st&&!st.ranked&&!(st.match&&st.match.started)&&Array.isArray(st.seats)&&st.seats.length<(st.match&&+st.match.seats||2);
 if(lc)lc.style.display=st&&st.ranked?'none':'';
 const d=window.TTFriends&&TTFriends.data,on=d&&Array.isArray(d.friends)?d.friends.filter(f=>f.online&&!(st.seats||[]).some(p=>p.handle&&p.handle===f.handle)):[];
 if(!open||!d||!d.friends||!d.friends.length){if(box.style.display!=='none'){box.style.display='none';box._h=''}return}
 const rows=on.map(f=>{const av=f.avatar?`<img src="${esc(f.avatar)}" alt="">`:esc(String(f.name||f.handle).slice(0,2).toUpperCase()),sent=FR_SENT.has(f.handle);
  return`<div class="lfrow"><span class="lav">${av}</span><div class="lwho"><b><span>${esc(f.name||f.handle)}</span></b><small>${esc(FR_ACT[String(f.activity||'').split(':')[0]]||'Online')}</small></div><button class="btn${sent?' sent':''}" type="button" data-inv="${esc(f.handle)}">${sent?'Invited':'Invite'}</button></div>`}).join('');
 const html=`<div class="lhead"><span>Invite friends</span><span>${on.length} online</span></div>`+(on.length?`<div class="lfl">${rows}</div>`:'<p class="lfe">None of your friends are online right now. Share the code instead.</p>');
 box.style.display='';if(box._h!==html){box._h=html;box.innerHTML=html}}
$('lobbyFr').onclick=async e=>{const b=e.target.closest('[data-inv]');if(!b||b.classList.contains('sent'))return;const h=b.dataset.inv;b.disabled=true;
 try{await TTAccount.api('POST','/friends/invite',{handle:h,code:window.MP_ROOM});FR_SENT.add(h);toast('Invite sent to @'+h)}catch(x){toast('Could not send the invite');b.disabled=false}
 if(window.MP_STATE)paintInvites(window.MP_STATE)};
{const cp=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast('Copy blocked by the browser'));
 $('cpCode').onclick=()=>window.MP_ROOM&&cp(window.MP_ROOM,'Code copied');
 $('cpLink').onclick=()=>window.MP_ROOM&&cp(location.origin+'/table?room='+window.MP_ROOM,'Invite link copied')}
setInterval(()=>{const st=window.MP_STATE;if(st&&!MP_BOOTED)paintInvites(st)},4000);
setInterval(()=>{const st=window.MP_STATE;if(st&&st.ranked&&!MP_BOOTED&&!(st.match&&st.match.final))paintLobby(st)},1000);

$('roomFmt').onchange=e=>{if(window.MP_CONN)window.MP_CONN.send({type:'mpFormat',format:e.target.value})};
function applyHostPref(st){
 if(applyHostPref.done||st.you!==(st.host??0)||st.ranked||!st.match||st.match.started||!window.MP_CONN)return;applyHostPref.done=1;
 let p=null;try{p=JSON.parse(localStorage.getItem('tt.host')||'null')}catch{}
 if(!p||p.code!==window.MP_ROOM||!(Date.now()-p.at<6e5))return;try{localStorage.removeItem('tt.host')}catch{}
 const ok=['FreeformCommander','NoctemCommander','NoctemAnything'];if(!ok.includes(p.format))return;
 if((st.match.format||'FreeformCommander')!==p.format)window.MP_CONN.send({type:'mpFormat',format:p.format});if(p.seats>=2&&p.seats<=4&&p.seats!==(st.match.seats||2))window.MP_CONN.send({type:'mpSeats',n:p.seats});if([20,30].includes(p.life))window.MP_CONN.send({type:'mpLife',n:p.life});if([60,120,300].includes(p.timer))window.MP_CONN.send({type:'mpTimer',n:p.timer});
 const L=p.limits;if(L&&p.format!=='NoctemAnything'&&L.lo>=1&&L.hi>=L.lo&&L.hi<=brkTop(p.format))window.MP_CONN.send({type:'mpLimits',lo:L.lo,hi:L.hi})}
let LOBBY_MSG=null;
function lobbyMsg(t){if(LOBBY_MSG)LOBBY_MSG.remove();LOBBY_MSG=null;if(!t)return;const d=document.createElement('div');d.className='bad';d.textContent=t;stepsEl.append(d);LOBBY_MSG=d}
function paintLimits(st){
 const row=$('brkRow'),lo=$('brkLo'),hi=$('brkHi'),hint=$('lobbyHint');if(!row||!lo||!hi)return;
 const m=st.match||{},f=m.format||'FreeformCommander',show=!st.ranked&&isCmdrFormat(f)&&f!=='NoctemAnything';
 row.style.display=show?'':'none';if(!show)return;
 const N=brkNames(f),L=m.limits,host=st.you===(st.host??0)&&!m.started,key=f+'|'+JSON.stringify(L||null)+'|'+host;
 if(row._k!==key&&document.activeElement!==lo&&document.activeElement!==hi){row._k=key;
  const lv=Array.from({length:brkTop(f)},(_,i)=>i+1),op=n=>`<option value="${n}">${brkLbl(n,f)}</option>`;
  lo.innerHTML='<option value="">No limit</option>'+lv.map(op).join('');
  hi.innerHTML=lv.map(op).join('');
  lo.value=L?String(L.lo):'';hi.value=L?String(L.hi):String(brkTop(f));hi.disabled=!host||!L;lo.disabled=!host;
  row.title=host?'Only decks inside this range can ready up':'The host sets the brackets for this room';
  row.querySelector('.brto').style.display=L?'':'none';hi.style.display=L?'':'none'}
 if(hint&&!st.ranked)hint.textContent=L?`This room plays ${rangeTxt(L,f)}. Every deck is checked on the server before the match starts.`:'';}
function sendLimits(){const lo=$('brkLo').value,hi=$('brkHi').value;if(!window.MP_CONN)return;
 if(!lo){window.MP_CONN.send({type:'mpLimits',off:true});return}
 const a=+lo,b=Math.max(a,+hi||a);window.MP_CONN.send({type:'mpLimits',lo:a,hi:b})}
$('brkLo').onchange=sendLimits;$('brkHi').onchange=sendLimits;
function paintDeckPick(st){
 const sel=$('myDeck'),m=st.match||{},L=!st.ranked&&m.limits,f=m.format||'FreeformCommander';if(!sel)return;
 const key=JSON.stringify(L||null)+f;if(sel._k===key)return;sel._k=key;
 for(const o of sel.options){if(o.value[0]!=='s')continue;const d=saved[+o.value.slice(1)],b=localBracket(d,f);o.textContent=d.name;if(b)o.setAttribute('data-brk',b===6?'c':String(b));else o.removeAttribute('data-brk');o.disabled=!!(L&&b&&(b<L.lo||b>L.hi))}
 if(sel.selectedOptions[0]&&sel.selectedOptions[0].disabled){const ok=[...sel.options].find(o=>!o.disabled);if(ok)sel.value=ok.value}}
function initMultiplayerRoom(){
 if(!window.MP_ROOM||!window.TTMultiplayer)return;
 $('roomCode').textContent=window.MP_ROOM;setBadge('Connecting…');
 window.MP_CONN=TTMultiplayer.connect(window.MP_ROOM,{
  onOpen:()=>{
   if(!MP_BOOTED)setBadge('Connected');else setBadge(window.MP_SOLO?'Solo test':'Live');
   window.MP_CONN.send({type:'sync',from:mpFirstMissing()});
   for(const p of MP_PENDING)window.MP_CONN.send(p.msg);
   lobbyButtons()},
  onBatch:d=>mpReceive(d.actions||[]),
  onState:st=>{
   window.MP_STATE=st;applyCmdrArt(st);
   if(!MP_BOOTED)paintLobby(st);
   showFinal(st);
   if(st.match&&st.match.started&&ENG.ready&&!MP_BOOTED)MP_CHAIN=MP_CHAIN.then(()=>startSharedMatch(st));
  },
  onAction:ev=>mpReceive([ev]),
  onMessage:d=>{if(d&&d.type==='mpOwnState'&&typeof ownState==='function')ownState(d)},
  onClose:()=>setBadge('Reconnecting…'),
  onDenied:why=>{setBadge(why||'You can\u2019t join this room');const go=$('startB');go.disabled=true;go.textContent=why||'You can\u2019t join this room';if(/handle/i.test(why||'')){go.disabled=false;go.textContent='Pick your handle';go.onclick=()=>{location.href='/profile-edit'}}$('soloB').style.display='none'}
 });
}

function noRoom(){
 $('roomCode').textContent='';setBadge('No room yet');
 const go=$('startB'),solo=$('soloB');solo.style.display='none';
 go.disabled=!window.TTMultiplayer;go.textContent=window.TTMultiplayer?'Open a new room':'Multiplayer isn’t available right now';
 go.onclick=async()=>{go.disabled=true;go.textContent='Opening a room…';
  try{const c=await TTMultiplayer.createRoom();location.replace('/table?room='+encodeURIComponent(c))}
  catch(e){go.disabled=false;go.textContent='Open a new room';step('Could not open a room: '+(e.message||e),'bad')}}}

async function boot(){
 if(!window.MP_ROOM){noRoom();return}
 initMultiplayerRoom();
 $('startB').onclick=()=>sendMyMpDeck('mpReady');
 $('soloB').onclick=()=>sendMyMpDeck('mpSolo');
 const bar=$('barI');let s=step('Engine build');bar.style.width='5%';let sw=null,sc=null;
 const info=await engBoot(p=>{
  if(p.stage==='version'){s.ok(`phase ${p.ver.phase_ref} · ${String(p.ver.phase_sha).slice(0,8)}`);sw=step('Rules engine');bar.style.width='15%'}
  else if(p.stage==='wasm'){sw&&sw.ok(ENG.mode==='background'?'running in the background':'running on this page');sc=step('Card database');bar.style.width='30%'}
  else if(p.stage==='download'){bar.style.width='60%'}
  else if(p.stage==='cards'){sc&&sc.ok(`${Number(p.n).toLocaleString()} cards${p.fromCache?' (cached)':''}`);bar.style.width='90%'}});
 if(info.error){(sc||sw||s).bad(info.error);return}
 if(info.view==='lean')step('Fast view').ok('fast view on (table patch)');
 s=step('Combo data');const nc=await loadCombos();nc?s.ok(`${nc.toLocaleString()} combos from Commander Spellbook`):s.ok('Combo data not built yet. It arrives with the next weekly build');
 bar.style.width='100%';
 const st=window.MP_STATE;
 if(st&&st.match&&st.match.started)MP_CHAIN=MP_CHAIN.then(()=>startSharedMatch(st));
 lobbyButtons()}

function resetTable(){for(const k in EL){EL[k].remove();delete EL[k]}for(const k in STK){STK[k].remove();delete STK[k]}for(const k in SKE){SKE[k].remove();delete SKE[k]}for(const k in GROUP)delete GROUP[k];for(const k in BORD)delete BORD[k];HS.custom=null;
 PREV=new Map();PREVLIFE={};lastTurnKey='';LOOP=null;LOOPK=0;HIST.length=0;PASS=null;ANN.clear();
 document.querySelectorAll('.cs').forEach(e=>e.innerHTML='');document.querySelectorAll('[data-o]').forEach(e=>{delete e.dataset.o});}

let MP_RESULT_SENT=false;
setInterval(async()=>{
 if(!MP_BOOTED||MP_RESULT_SENT||window.MP_SOLO||!window.MP_CONN||!G||G.waiting_for.type!=='GameOver')return;
 MP_RESULT_SENT=true;
 const o=await eng('outcome');
 if(!o||!o.over){MP_RESULT_SENT=false;return}
 const n=(window.MP_STATE&&window.MP_STATE.match&&window.MP_STATE.match.seats)||o.seats||2,places={};
 const w=o.winner==null?null:(window.OWN_INV&&window.OWN_INV[o.winner]!=null?window.OWN_INV[o.winner]:o.winner);
 for(let i=0;i<n;i++)places[i]=w==null?1:(i===w?1:2);
 window.MP_CONN.send({type:'mpResult',places,turn:o.turn,hash:JSON.stringify([w,o.turn,o.life])});
},800);

function mpRecord(st){
 const m=st&&st.match;if(!m||!m.final||m.final.void||!m.final.places||m.solo!=null||!window.TTGames)return;
 let L=window.MPLOG;if(!L){try{L=JSON.parse(localStorage.getItem('tt.mplog')||'null')}catch{}}
 if(!L||L.room!==window.MP_ROOM||Date.now()-L.at>2*864e5)return;
 const me=st.you,pl=m.final.places[me];if(pl==null)return;
 const od=Object.entries(m.decks||{}).find(([k])=>+k!==me),os=(st.seats||[]).find(p=>p.seat!==me),oc=(od&&od[1]&&Array.isArray(od[1].commander)&&od[1].commander.length?od[1].commander.join(' + '):'')||(od&&od[1]&&od[1].name)||(os&&os.name)||'';
 try{TTGames.record(L.id,{id:'m'+(m.seed||0).toString(36)+'_'+(m.final.at||0).toString(36),r:pl===1?'w':'l',m:L.m,lvl:L.lvl,opp:oc,tn:+m.final.turn||0,v:L.v})}catch(e){}}
function showFinal(st){
 const m=st&&st.match;if(m&&m.final)mpRecord(st);if(!m||!m.final||!MP_BOOTED)return;
 const s=$('endS'),r=m.rated&&m.rated[st.you];
 if(m.final.void)window.MP_ENDHTML=esc(m.final.void);
 else if(r)window.MP_ENDHTML=`${esc(LADDER_NAME[st.ranked&&st.ranked.ladder]||'')} rating <b>${r.after}</b> (${r.delta>=0?'+':''}${r.delta}) · ${esc(r.tier||'')}`;
 else if(st.ranked)window.MP_ENDHTML='Saving your rating…';
 if(window.MP_ENDHTML)s.innerHTML=window.MP_ENDHTML;
 if(m.final.void||r)$('end').classList.add('show');
}

apbSync();size();if(PERF.on)perfStart();
$('again').textContent='New match';
$('again').onclick=()=>{
 if(rankedOf()){location.href='/ranked';return}
 if(window.MP_CONN)window.MP_CONN.send({type:'mpReset'});setTimeout(()=>location.reload(),350)};
{const t=setInterval(()=>{if(rankedOf()){$('again').textContent='Back to ranked';clearInterval(t)}},500)}
const probe=new Image();probe.onload=()=>{imgOK=true;setBacks();new Image().src=viaArt(BACKURL);for(const id in EL){const e=EL[id];e.dataset.n='~'}document.querySelectorAll('.pile').forEach(p=>p.dataset.k='');if(G)render()};probe.onerror=()=>{if(probe.dataset.f)return;probe.dataset.f=1;ARTON=false;probe.src='https://api.scryfall.com/cards/named?exact=Swamp&format=image&version=thumb'};if(ARTON)fetch(ARTHOST+'/ok',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;probe.onload()}).catch(()=>probe.onerror());else probe.src='https://api.scryfall.com/cards/named?exact=Swamp&format=image&version=thumb';
window.__tt={run:async code=>{const m=await eng('run',{code});if(m.error)throw new Error(m.error);return m.value},reload:async()=>{const m=await eng('view');takeView(m);refresh()},call:eng,get ENG(){return{mode:ENG.mode,ready:ENG.ready,failed:ENG.failed,st:ENG.st,busy:BUSY}},get G(){return G},get VI(){return VI},get S(){return S},get MP(){return{room:window.MP_ROOM,solo:window.MP_SOLO,seq:MP_SEQ,booted:MP_BOOTED,state:window.MP_STATE}},engineFor,choose,submit,get LOOPK(){return LOOPK},get HIST(){return HIST},get LOOP(){return LOOP},get ORD(){return ORD}};
boot();
