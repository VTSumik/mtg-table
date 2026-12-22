'use strict';
let MP_BOOTED=false,MP_SENT_DECK=false,MP_SENT_AT=0,MP_SENT_FMT=null,MP_RESULT_SENT=false,MP_CHAIN=Promise.resolve();
const mpId=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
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
const roomClassic=()=>location.replace('/table?room='+encodeURIComponent(window.MP_ROOM)+'&classic=1');
function setBadge(t){const b=$('mpBadge');if(b)b.textContent=t}
function roomMount(){
 const bx=$('intro').querySelector('.bx'),h=bx.querySelector('h1'),cfg=bx.querySelector('.cfg');
 $('intro').classList.add('room');h.id='lobbyTitle';h.textContent='Your table';
 h.insertAdjacentHTML('afterend','<p class="sm" id="mpBadge" style="text-align:center;margin:-6px 0 0">Connecting…</p><div class="lcode" id="lcode"><div class="lcv"><small>Room code</small><b id="roomCode"></b></div><div class="lcb"><button class="btn" id="cpCode" type="button">Copy code</button><button class="btn" id="cpLink" type="button">Copy invite link</button></div></div><div class="lseats" id="lobbySeats" aria-live="polite"></div><div class="lfr" id="lobbyFr" style="display:none"></div>');
 cfg.insertAdjacentHTML('afterbegin','<label id="fmtRow">Format<select id="roomFmt"><option value="FreeformCommander">Commander</option><option value="NoctemCommander">Noctem Commander</option><option value="NoctemAnything">Noctem Anything Goes</option><option value="Standard">Standard</option><option value="Pioneer">Pioneer</option><option value="Modern">Modern</option><option value="Legacy">Legacy</option><option value="Vintage">Vintage</option><option value="Pauper">Pauper</option></select></label><label id="brkRow" style="display:none">Brackets<span class="brkp"><select id="brkLo" aria-label="Lowest bracket"></select><span class="brto">to</span><select id="brkHi" aria-label="Highest bracket"></select></span></label>');
 bx.insertAdjacentHTML('beforeend','<p class="sm lhint" id="lobbyHint" style="text-align:center;margin:0"></p><p class="sm rlnks" style="text-align:center;margin:0"><a href="/online">Leave room</a> · <a href="/decks">Your decks</a> · <a href="/play">Play vs AI instead</a></p>');
 $('roomCode').textContent=window.MP_ROOM;
 const cp=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast('Copy blocked by the browser'));
 $('cpCode').onclick=()=>cp(window.MP_ROOM,'Code copied');
 $('cpLink').onclick=()=>cp(location.origin+'/table?room='+window.MP_ROOM,'Invite link copied');
 $('roomFmt').onchange=e=>{if(window.MP_CONN)window.MP_CONN.send({type:'mpFormat',format:e.target.value})};
 $('brkLo').onchange=sendLimits;$('brkHi').onchange=sendLimits;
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
 const L=st.match&&st.match.limits,ck=st.match&&st.match.checks&&st.match.checks[p.seat],ckOk=ck&&ck.ok&&ready,N=brkNames(st.match&&st.match.format);
 const status=ready?(ck&&ck.pending?'Ready · checking the deck…':(dn?'Ready · '+esc(dn):'Ready')):ck&&!ck.ok?'Deck turned down: '+esc(ck.why||'outside the brackets'):p.away?'Not here right now':me?'Pick a deck and ready up':'Picking a deck…';
 const bchip=ckOk&&ck.b?`<span class="brk${ck.b===6?' c':''}" title="Bracket ${brkNum(ck.b)} · ${esc(N[ck.b]||'')}${ck.p!=null?' · power '+ck.p:''}"><svg class="brk-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20 6v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3.5z"/><path d="M9 12.2 12 9.5l3 2.7" stroke-linecap="round"/></svg>${ck.b===6?'cEDH':ck.b}</span>`:'';
 const nm=p.handle?`<a href="/u/${encodeURIComponent(p.handle)}" target="_blank" rel="noopener">${esc(p.name)}</a>`:`<span>${esc(p.name)}</span>`;
 return`<div class="lseat${me?' me':''}${ready?' ready':''}${p.away&&!ready?' away':''}${fresh?' in':''}"><span class="lav">${av}</span><div class="lwho"><b>${nm}${me?'<i>You</i>':''}${bchip}</b><small${ck&&!ck.ok&&!ready?' class="lbad"':''}><em class="ldot"></em>${status}</small></div></div>`}
function paintInvites(st){
 const box=$('lobbyFr');if(!box)return;
 const open=st&&!(st.match&&st.match.started)&&Array.isArray(st.seats)&&st.seats.length<(st.match&&+st.match.seats||2);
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
 else if(started)go.textContent='Connecting to the game…';else if(m.allReady&&st.you===(st.host??0)&&!st.ranked){go.disabled=false;go.textContent='Start game';go.onclick=()=>{go.disabled=true;go.textContent='Starting…';window.MP_CONN.send({type:'mpStart'})}}
 else if(MP_SENT_DECK||mine)go.textContent=(m.allReady?'Ready · waiting for the host to start':(+m.seats||2)>2?'Ready · waiting for the other players…':'Ready · waiting for an opponent…');else go.textContent='Ready up'}
function paintLobby(st){
 const box=$('lobbySeats');if(!box||!Array.isArray(st.seats))return;
 const fs=$('roomFmt'),cur=(st.match&&st.match.format)||'FreeformCommander';
 if(document.activeElement!==fs)fs.value=cur;fs.disabled=st.you!==(st.host??0)||!!(st.match&&st.match.started);fs.title=st.you===(st.host??0)?'Pick the format for this room':'The host picks the format';
 if(MP_SENT_DECK&&MP_SENT_FMT&&MP_SENT_FMT!==cur&&!(st.match&&st.match.started)){MP_SENT_DECK=false;MP_SENT_FMT=null;lobbyMsg('The format changed to '+fmtLabel(cur)+'. Pick a deck and ready up again')}
 else if(MP_SENT_DECK&&st.match&&!st.match.started&&!(st.match.decks&&st.match.decks[st.you])&&(Date.now()-MP_SENT_AT>4000||(st.match.checks&&st.match.checks[st.you]&&!st.match.checks[st.you].ok&&!st.match.checks[st.you].pending))){MP_SENT_DECK=false;MP_SENT_FMT=null;const ck=st.match.checks&&st.match.checks[st.you];lobbyMsg(ck&&!ck.ok?'Your deck was turned down. The reason is next to your name. Pick another deck and ready up':'The room settings changed. Pick a deck and ready up again')}
 applyHostPref(st);paintLimits(st);paintDeckPick(st);
 const nReady=st.seats.filter(p=>st.match&&st.match.decks&&st.match.decks[p.seat]).length,need=st.match&&+st.match.seats||2;
 let html=`<div class="lhead"><span>Players</span><span>${nReady} of ${need} ready</span></div><div class="lsets" style="font-size:12px;letter-spacing:.02em;opacity:.72;margin:2px 2px 8px">${need} players · ${(st.match&&+st.match.life)||40} life · ${(t=>t?(t<120?t+' second':t/60+' minute')+' timer':'No timer')(st.match&&+st.match.timer||0)}</div>`;
 for(let i=0;i<Math.max(need,st.seats.length);i++){const p=st.seats[i];
  html+=p?seatHTML(p,st):'<div class="lseat open"><span class="lav"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><div class="lwho"><b><span>Waiting for a player</span></b><small>Invite a friend or share the code</small></div></div>'}
 if(box._h!==html){box._h=html;box.innerHTML=html}
 setBadge(st.seats.length<need?'Waiting for players · '+st.seats.length+' of '+need+' here · share the code':nReady>=need?'Everyone is ready':'Players here: '+st.seats.length);
 paintInvites(st);lobbyButtons()}
async function roomReady(){
 if(!window.MP_CONN||!ENG.ready||MP_SENT_DECK)return;
 MP_SENT_DECK=true;lobbyButtons();lobbyMsg('');const back=msg=>{lobbyMsg(msg);MP_SENT_DECK=false;lobbyButtons()};
 try{
  const me=deckFrom($('myDeck').value);FOILS.me=new Set(me.foil);const fmt=roomFormat(),cmdr=isCmdrFormat(fmt);
  const [a,ac]=await canonAll([me.main,cmdr?me.commander:[]]),miss=a.miss.length+ac.miss.length;
  if(miss)lobbyMsg(`Skipped ${miss} card(s) the engine doesn't know yet`);
  if(cmdr&&!ac.out.length)return back('Your deck has no commander set. Pick one on the deck page first');
  if(engFmt(fmt)!=='FreeformCommander'){const chk=await eng('deckcheck',{main:a.out,commander:ac.out,format:fmt});if(chk.error||!chk.ok)return back(`Not legal in ${fmtLabel(fmt)}: `+((chk.reasons||[]).slice(0,3).join(' · ')||chk.error||'unknown reason'))}
  {const sk=$('myDeck').value,sd=sk&&sk[0]==='s'?saved[+sk.slice(1)]:null;window.MPLOG=null;try{localStorage.removeItem('tt.mplog')}catch{}if(sd&&sd.id&&window.TTGames){const V=sd.vers||[],L=V[V.length-1];window.MPLOG={room:window.MP_ROOM,id:sd.id,v:L&&L.h===TTGames.hash(sd)?L.t:0,m:'online',lvl:'',at:Date.now()};try{localStorage.setItem('tt.mplog',JSON.stringify(window.MPLOG))}catch{}}}
  MP_SENT_AT=Date.now();MP_SENT_FMT=fmt;window.MP_CONN.send({type:'mpReady',name:me.name,main:a.out,commander:ac.out,cart:cmdrArt(ac.out),printings:me.printings,srv:true});lobbyButtons();
 }catch(e){back('Could not send your deck: '+(e.message||e))}}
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
function paintDeckPick(st){
 const sel=$('myDeck'),m=st.match||{},L=!st.ranked&&m.limits,f=m.format||'FreeformCommander';if(!sel)return;
 const key=JSON.stringify(L||null)+f;if(sel._k===key)return;sel._k=key;
 for(const o of sel.options){if(o.value[0]!=='s')continue;const d=saved[+o.value.slice(1)],b=localBracket(d,f);o.textContent=d.name;if(b)o.setAttribute('data-brk',b===6?'c':String(b));else o.removeAttribute('data-brk');o.disabled=!!(L&&b&&(b<L.lo||b>L.hi))}
 if(sel.selectedOptions[0]&&sel.selectedOptions[0].disabled){const ok=[...sel.options].find(o=>!o.disabled);if(ok)sel.value=ok.value}}
function roomState(st){
 window.MP_STATE=st;applyCmdrArt(st);const m=st.match;
 if(st.ranked)return roomClassic();
 if(m&&m.own&&m.own.on)return roomClassic();
 if(MP_BOOTED&&m&&!m.started)return location.reload();
 if(!MP_BOOTED)paintLobby(st);
 roomFinal(st);
 if(m&&m.started&&!m.final&&!MP_BOOTED){if(!m.server)return roomClassic();if(ENG.ready)MP_CHAIN=MP_CHAIN.then(()=>srvRoom(st))}}
function mpRecord(st){
 const m=st&&st.match;if(!m||!m.final||m.final.void||!m.final.places||m.solo!=null||!window.TTGames)return;
 let L=window.MPLOG;if(!L){try{L=JSON.parse(localStorage.getItem('tt.mplog')||'null')}catch{}}
 if(!L||L.room!==window.MP_ROOM||Date.now()-L.at>2*864e5)return;
 const me=st.you,pl=m.final.places[me];if(pl==null)return;
 const od=Object.entries(m.decks||{}).find(([k])=>+k!==me),os=(st.seats||[]).find(p=>p.seat!==me),oc=(od&&od[1]&&Array.isArray(od[1].commander)&&od[1].commander.length?od[1].commander.join(' + '):'')||(od&&od[1]&&od[1].name)||(os&&os.name)||'';
 try{TTGames.record(L.id,{id:'m'+(m.seed||0).toString(36)+'_'+(m.final.at||0).toString(36),r:pl===1?'w':'l',m:L.m,lvl:L.lvl,opp:oc,tn:+m.final.turn||0,v:L.v})}catch(e){}}
function roomFinal(st){const m=st.match;if(m&&m.final)mpRecord(st);if(!m||!m.final||!MP_BOOTED)return;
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
   onState:roomState,onBatch:()=>{},onAction:()=>{},onMessage:d=>{if(d&&d.type==='mpOwnState')roomClassic()},
   onClose:()=>{if(!MP_BOOTED)setBadge('Reconnecting…')},
   onDenied:why=>{setBadge(why||'You can’t join this room');const go=$('startB');go.disabled=true;go.textContent=why||'You can’t join this room';if(/handle/i.test(why||'')){go.disabled=false;go.textContent='Pick your handle';go.onclick=()=>{location.href='/profile-edit'}}}})})();
 setInterval(()=>{const st=window.MP_STATE;if(st&&!MP_BOOTED)paintInvites(st)},4000);
 setInterval(async()=>{
  if(!MP_BOOTED||MP_RESULT_SENT||!window.MP_CONN||!G||G.waiting_for.type!=='GameOver')return;
  MP_RESULT_SENT=true;const o=await eng('outcome');if(!o||!o.over){MP_RESULT_SENT=false;return}
  const places={};for(let i=0;i<2;i++)places[i]=o.winner==null?1:(i===o.winner?1:2);
  window.MP_CONN.send({type:'mpResult',places,turn:o.turn,hash:JSON.stringify([o.winner,o.turn,o.life])})},800)}
