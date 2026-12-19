'use strict';
let MP_BOOTED=false,MP_SENT_DECK=false,MP_SENT_FMT=null,MP_RESULT_SENT=false,MP_CHAIN=Promise.resolve();
const mpId=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const roomFormat=()=>(window.MP_STATE&&window.MP_STATE.match&&window.MP_STATE.match.format)||'FreeformCommander';
const isCmdrFormat=f=>/Commander|Brawl|Oathbreaker|TinyLeaders/.test(f);
const roomClassic=()=>location.replace('/table?room='+encodeURIComponent(window.MP_ROOM)+'&classic=1');
function setBadge(t){const b=$('mpBadge');if(b)b.textContent=t}
function roomMount(){
 const bx=$('intro').querySelector('.bx'),h=bx.querySelector('h1'),cfg=bx.querySelector('.cfg');
 $('intro').classList.add('room');h.id='lobbyTitle';h.textContent='Your table';
 h.insertAdjacentHTML('afterend','<p class="sm" id="mpBadge" style="text-align:center;margin:-6px 0 0">Connecting…</p><div class="lcode" id="lcode"><div class="lcv"><small>Room code</small><b id="roomCode"></b></div><div class="lcb"><button class="btn" id="cpCode" type="button">Copy code</button><button class="btn" id="cpLink" type="button">Copy invite link</button></div></div><div class="lseats" id="lobbySeats" aria-live="polite"></div><div class="lfr" id="lobbyFr" style="display:none"></div>');
 cfg.insertAdjacentHTML('afterbegin','<label id="fmtRow">Format<select id="roomFmt"><option value="FreeformCommander">Commander</option><option value="Standard">Standard</option><option value="Pioneer">Pioneer</option><option value="Modern">Modern</option><option value="Legacy">Legacy</option><option value="Vintage">Vintage</option><option value="Pauper">Pauper</option></select></label>');
 bx.insertAdjacentHTML('beforeend','<p class="sm rlnks" style="text-align:center;margin:0"><a href="/online">Leave room</a> · <a href="/decks">Your decks</a> · <a href="/play">Play vs AI instead</a></p>');
 $('roomCode').textContent=window.MP_ROOM;
 const cp=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast('Copy blocked by the browser'));
 $('cpCode').onclick=()=>cp(window.MP_ROOM,'Code copied');
 $('cpLink').onclick=()=>cp(location.origin+'/table?room='+window.MP_ROOM,'Invite link copied');
 $('roomFmt').onchange=e=>{if(window.MP_CONN)window.MP_CONN.send({type:'mpFormat',format:e.target.value})};
 $('lobbyFr').onclick=async e=>{const b=e.target.closest('[data-inv]');if(!b||b.classList.contains('sent'))return;const hd=b.dataset.inv;b.disabled=true;
  try{await TTAccount.api('POST','/friends/invite',{handle:hd,code:window.MP_ROOM});FR_SENT.add(hd);toast('Invite sent to @'+hd)}catch(x){toast('Could not send the invite');b.disabled=false}
  if(window.MP_STATE)paintInvites(window.MP_STATE)};
 const go=$('startB');go.disabled=true;go.textContent='Loading engine…';go.onclick=roomReady}
const LOBBY_SEEN=new Set(),FR_SENT=new Set();
const FR_ACT={home:'Online',decks:'Building decks',explore:'Exploring',ranked:'Looking for a ranked game',rankings:'Checking the rankings',friends:'On the friends page',room:'In a room',play:'Setting up a game',playtest:'Playtesting','game-ai':'Playing against the AI','game-online':'In a game','game-ranked':'In a ranked game'};
function seatHTML(p,st){
 const me=p.seat===st.you,deck=st.match&&st.match.decks&&st.match.decks[p.seat],ready=!!deck,dn=deck&&deck.name?deck.name:'';
 const fresh=!LOBBY_SEEN.has(p.seat+':'+p.id);LOBBY_SEEN.add(p.seat+':'+p.id);
 const av=p.avatar?`<img src="${esc(p.avatar)}" alt="">`:esc(String(p.name||'P').trim().slice(0,2).toUpperCase());
 const status=ready?(dn?'Ready · '+esc(dn):'Ready'):p.away?'Not here right now':me?'Pick a deck and ready up':'Picking a deck…';
 const nm=p.handle?`<a href="/u/${encodeURIComponent(p.handle)}" target="_blank" rel="noopener">${esc(p.name)}</a>`:`<span>${esc(p.name)}</span>`;
 return`<div class="lseat${me?' me':''}${ready?' ready':''}${p.away&&!ready?' away':''}${fresh?' in':''}"><span class="lav">${av}</span><div class="lwho"><b>${nm}${me?'<i>You</i>':''}</b><small><em class="ldot"></em>${status}</small></div></div>`}
function paintInvites(st){
 const box=$('lobbyFr');if(!box)return;
 const open=st&&!(st.match&&st.match.started)&&Array.isArray(st.seats)&&st.seats.length<2;
 const d=window.TTFriends&&TTFriends.data,on=d&&Array.isArray(d.friends)?d.friends.filter(f=>f.online&&!(st.seats||[]).some(p=>p.handle&&p.handle===f.handle)):[];
 if(!open||!d||!d.friends||!d.friends.length){if(box.style.display!=='none'){box.style.display='none';box._h=''}return}
 const rows=on.map(f=>{const av=f.avatar?`<img src="${esc(f.avatar)}" alt="">`:esc(String(f.name||f.handle).slice(0,2).toUpperCase()),sent=FR_SENT.has(f.handle);
  return`<div class="lfrow"><span class="lav">${av}</span><div class="lwho"><b><span>${esc(f.name||f.handle)}</span></b><small>${esc(FR_ACT[String(f.activity||'').split(':')[0]]||'Online')}</small></div><button class="btn${sent?' sent':''}" type="button" data-inv="${esc(f.handle)}">${sent?'Invited':'Invite'}</button></div>`}).join('');
 const html=`<div class="lhead"><span>Invite friends</span><span>${on.length} online</span></div>`+(on.length?`<div class="lfl">${rows}</div>`:'<p class="lfe">None of your friends are online right now. Share the code instead.</p>');
 box.style.display='';if(box._h!==html){box._h=html;box.innerHTML=html}}
function lobbyButtons(){
 const st=window.MP_STATE,m=st&&st.match,started=!!(m&&m.started),mine=!!(m&&m.decks&&m.decks[st.you]),go=$('startB');
 const ready=ENG.ready&&window.MP_CONN&&st&&!started&&!MP_SENT_DECK&&!mine;
 go.disabled=!ready;$('myDeck').disabled=!ready;go.onclick=roomReady;
 if(m&&m.final&&started){go.disabled=false;go.textContent='Start a new match';go.onclick=()=>{window.MP_CONN.send({type:'mpReset'});go.disabled=true};return}
 if(!ENG.ready)go.textContent='Loading engine…';else if(!st)go.textContent='Joining room…';
 else if(started)go.textContent='Connecting to the game…';else if(MP_SENT_DECK||mine)go.textContent='Ready · waiting for an opponent…';else go.textContent='Ready up'}
function paintLobby(st){
 const box=$('lobbySeats');if(!box||!Array.isArray(st.seats))return;
 const fs=$('roomFmt'),cur=(st.match&&st.match.format)||'FreeformCommander';
 if(document.activeElement!==fs)fs.value=cur;fs.disabled=st.you!==0||!!(st.match&&st.match.started);fs.title=st.you===0?'Pick the format for this room':'The first player in the room picks the format';
 if(MP_SENT_DECK&&MP_SENT_FMT&&MP_SENT_FMT!==cur&&!(st.match&&st.match.started)){MP_SENT_DECK=false;MP_SENT_FMT=null;step('The format changed to '+(cur==='FreeformCommander'?'Commander':cur)+'. Pick a deck and ready up again','bad')}
 const nReady=st.seats.filter(p=>st.match&&st.match.decks&&st.match.decks[p.seat]).length;
 let html=`<div class="lhead"><span>Players</span><span>${nReady} of 2 ready</span></div>`;
 for(let i=0;i<Math.max(2,st.seats.length);i++){const p=st.seats[i];
  html+=p?seatHTML(p,st):'<div class="lseat open"><span class="lav"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><div class="lwho"><b><span>Waiting for a player</span></b><small>Invite a friend or share the code</small></div></div>'}
 if(box._h!==html){box._h=html;box.innerHTML=html}
 setBadge(st.seats.length<2?'Waiting for players · share the code':nReady>=2?'Everyone is ready':'Players here: '+st.seats.length);
 paintInvites(st);lobbyButtons()}
async function roomReady(){
 if(!window.MP_CONN||!ENG.ready||MP_SENT_DECK)return;
 MP_SENT_DECK=true;lobbyButtons();const back=msg=>{step(msg,'bad');MP_SENT_DECK=false;lobbyButtons()};
 try{
  const me=deckFrom($('myDeck').value),fmt=roomFormat(),cmdr=isCmdrFormat(fmt);
  const [a,ac]=await canonAll([me.main,cmdr?me.commander:[]]),miss=a.miss.length+ac.miss.length;
  if(miss)step(`Skipped ${miss} card(s) the engine doesn't know yet`,'bad');
  if(cmdr&&!ac.out.length)return back('Your deck has no commander set. Pick one on the deck page first');
  if(fmt!=='FreeformCommander'){const chk=await eng('deckcheck',{main:a.out,commander:ac.out,format:fmt});if(chk.error||!chk.ok)return back(`Not legal in ${fmt}: `+((chk.reasons||[]).slice(0,3).join(' · ')||chk.error||'unknown reason'))}
  MP_SENT_FMT=fmt;window.MP_CONN.send({type:'mpReady',name:me.name,main:a.out,commander:ac.out,srv:true});lobbyButtons();
 }catch(e){back('Could not send your deck: '+(e.message||e))}}
function roomState(st){
 window.MP_STATE=st;const m=st.match;
 if(st.ranked)return roomClassic();
 if(MP_BOOTED&&m&&!m.started)return location.reload();
 if(!MP_BOOTED)paintLobby(st);
 roomFinal(st);
 if(m&&m.started&&!m.final&&!MP_BOOTED){if(!m.server)return roomClassic();if(ENG.ready)MP_CHAIN=MP_CHAIN.then(()=>srvRoom(st))}}
function roomFinal(st){const m=st.match;if(!m||!m.final||!MP_BOOTED)return;
 setTimeout(()=>{if(S.over||refresh0.fin)return;refresh0.fin=1;const k=m.final.void?'draw':m.final.places&&m.final.places[st.you]===1?'win':'loss';
  if(!(window.Entrance&&Entrance.finish&&Entrance.finish(k,endInfo(k),skyPos))){$('endT').textContent=k==='win'?'Victory':k==='draw'?'Draw':'Defeat';$('end').classList.add('show')}},2500)}
function showFinal(){}
function roomClear(){const i=$('intro');if(!i||!i.classList.contains('show')||document.documentElement.classList.contains('ph'))return Promise.resolve();i.classList.add('rclear');try{BootFX.set('flash',.35)}catch{}return new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion:reduce)').matches?80:460))}
function roomEngineReady(){
 const a=$('again');if(a){a.textContent='New match';a.onclick=()=>{if(window.MP_CONN)window.MP_CONN.send({type:'mpReset'});setTimeout(()=>location.reload(),350)}}
 const st=window.MP_STATE;if(st)roomState(st);lobbyButtons()}
if(window.MP_ROOM){
 roomMount();
 (async()=>{try{await TTAccount.ready}catch{}
  if(!(window.TTMultiplayer&&window.TTAccount&&TTAccount.user&&TTAccount.user()))return roomClassic();
  window.MP_CONN=TTMultiplayer.connect(window.MP_ROOM,{
   onOpen:()=>{if(!MP_BOOTED)setBadge('Connected');lobbyButtons()},
   onState:roomState,onBatch:()=>{},onAction:()=>{},
   onClose:()=>{if(!MP_BOOTED)setBadge('Reconnecting…')},
   onDenied:why=>{setBadge(why||'You can’t join this room');const go=$('startB');go.disabled=true;go.textContent=why||'You can’t join this room';if(/handle/i.test(why||'')){go.disabled=false;go.textContent='Pick your handle';go.onclick=()=>{location.href='/profile-edit'}}}})})();
 setInterval(()=>{const st=window.MP_STATE;if(st&&!MP_BOOTED)paintInvites(st)},4000);
 setInterval(async()=>{
  if(!MP_BOOTED||MP_RESULT_SENT||!window.MP_CONN||!G||G.waiting_for.type!=='GameOver')return;
  MP_RESULT_SENT=true;const o=await eng('outcome');if(!o||!o.over){MP_RESULT_SENT=false;return}
  const places={};for(let i=0;i<2;i++)places[i]=o.winner==null?1:(i===o.winner?1:2);
  window.MP_CONN.send({type:'mpResult',places,turn:o.turn,hash:JSON.stringify([o.winner,o.turn,o.life])})},800)}
