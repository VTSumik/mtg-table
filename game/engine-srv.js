'use strict';
const SRV={on:false,live:false,url:'https://noctem-game.noctem.workers.dev',ws:null,me:0,q:[],pumping:false,pend:null,cid:0,corr:false,view:null,code:null,token:null,key:null,over:false,create:null,onStart:null,tries:0,names:[]};
{const q=new URLSearchParams(location.search).get('server');try{if(q==='1'||q==='0')localStorage.setItem('tt.server',q)}catch{}try{SRV.on=localStorage.getItem('tt.server')==='1'}catch{}
 if(q==='1'||q==='0')setTimeout(()=>toast(q==='1'?'Game server test mode on: AI games run on the server too':'Game server off on this device'),800)}
function srvSend(type,data,extra){if(!SRV.ws||SRV.ws.readyState!==1)return false;SRV.ws.send(JSON.stringify({type,...(data!==undefined?{data}:{}),...(extra||{})}));return true}
function srvView(d){const nd=d.derived&&d.derived.auto_pass_refusal==='NoDecision'&&d.viewer_interaction;return{view:{state:{state:d.state,derived:d.derived||{}},viewerInteraction:nd?{...d.viewer_interaction,opportunities:[],can_submit:false}:d.viewer_interaction},costs:d.spell_costs||{}}}
async function srvTicket(){await TTAccount.ready;if(!(TTAccount.user&&TTAccount.user()))throw new Error('Sign in to play on the game server');const t=await TTAccount.api('GET','/ranked/ticket');if(!t||!t.ticket)throw new Error('The game server did not give a ticket');return t.ticket}
function srvName(){try{const u=TTAccount.user&&TTAccount.user();return String(u&&(u.display||u.handle)||'Player').slice(0,40)}catch{return'Player'}}
function srvRx(d){if(typeof d==='string')return Promise.resolve(d);const b=new Uint8Array(d);if(!b.length)return Promise.resolve('');if(b[0]===0)return Promise.resolve(new TextDecoder().decode(b.subarray(1)));if(b[0]!==1)return Promise.resolve('');return new Response(new Blob([b.subarray(1)]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
async function srvPlace(ticket,seats,ai){try{const r=await fetch(SRV.url.replace(/\/$/,'')+'/place?ticket='+encodeURIComponent(ticket)+'&seats='+(seats||2)+'&ai='+(ai||0),{signal:AbortSignal.timeout(8000)});if(!r.ok)return null;const j=await r.json();return/^[A-Z0-9]{6}$/.test(j&&j.code||'')?j.code:null}catch{return null}}
function srvOpen(ticket){const first=null,g=SRV.code||SRV.want||'';
 const ws=new WebSocket(SRV.url.replace(/^http/,'ws').replace(/\/$/,'')+'/ws?ticket='+encodeURIComponent(ticket)+(/^[A-Z0-9]{6}$/.test(g)?'&g='+g:'')+(SRV.aiN>0?'&ai='+SRV.aiN:''));SRV.ws=ws;
 ws.binaryType='arraybuffer';let rx=Promise.resolve(),dq=Promise.resolve();SRV.codec=false;SRV.cWait=false;SRV.cFix=0;srvCodec('codecReset');
 ws.onmessage=ev=>{const d=ev.data,at=performance.now(),tp=srvRx(d);let full=false;const dp=dq=dq.then(()=>tp).then(t=>{if(SRV.ws!==ws)return null;full=t.startsWith('{"type":"Full"');if(!full&&!t.startsWith('{"type":"Delta"'))return t;if(!full&&SRV.cWait)return null;return srvCodec('codec',t).then(r=>{if(!r||r.resync||r.error)return{bad:r};SRV.cIn=(SRV.cIn||0)+t.length;SRV.cOut=(SRV.cOut||0)+r.json.length;return r.json})},()=>null);rx=rx.then(()=>dp).then(t=>{if(SRV.ws!==ws||t==null)return;if(typeof t==='object'){if(!full&&SRV.cWait)return;srvCodecBad(ws,t.bad);return}if(full&&SRV.cWait){SRV.cWait=false;clearTimeout(SRV.cT)}let m;try{m=JSON.parse(t)}catch{return}if(m.type==='Pong'){if(SRV.pingT){try{PERF.mark('ping',at-SRV.pingT)}catch{}SRV.pingT=0}return}const n=typeof d==='string'?d.length:d.byteLength;if(n>4000||t.length>4000){SRV.un=performance.now()-at;SRV.at=at;try{PERF.mark('unpack',SRV.un);PERF.mark('wire',n/1024);PERF.mark('json',t.length/1024)}catch{}}srvMsg(m)},()=>{})};
 clearInterval(SRV.pingI);SRV.endT=0;SRV.pingI=setInterval(()=>{if(SRV.ws===ws&&ws.readyState===1&&SRV.live&&(SRV.over||(G&&G.waiting_for&&G.waiting_for.type==='GameOver'))){if(!SRV.endT)SRV.endT=performance.now();else if(performance.now()-SRV.endT>8000){clearInterval(SRV.pingI);try{ws.close(1000)}catch{}return}}if(SRV.ws!==ws||ws.readyState!==1||!SRV.live||SRV.pingT&&performance.now()-SRV.pingT<20000)return;SRV.pingT=performance.now();srvSend('Ping',{timestamp:Date.now()})},4000);
 ws.onclose=()=>{if(SRV.ws!==ws)return;SRV.ws=null;srvLost()}}
function srvCodec(op,text){if(!ENG.ready||ENG.failed)return Promise.resolve({resync:true,none:true});if(ENG.mode==='page'){try{return Promise.resolve(ENG.core.handle({op,text}))}catch(e){return Promise.resolve({error:String(e)})}}return new Promise(res=>{const id=++ENG.seq;ENG.pend.set(id,{res,t0:performance.now(),codec:1});ENG.w.postMessage({id,op,text})})}
function srvCodecOk(){return!SRV.noCodec&&ENG.ready&&!ENG.failed&&ENG.mode==='background'&&!/[?&]codec=off\b/.test(location.search)}
function srvCodecBad(ws,r){try{console.warn('state update could not be applied',r&&(r.why||r.error))}catch{}if(SRV.cWait||++SRV.cFix>2){SRV.noCodec=true;clearTimeout(SRV.cT);try{ws.close(4000,'codec')}catch{}return}SRV.cWait=true;srvSend('ResyncState');clearTimeout(SRV.cT);SRV.cT=setTimeout(()=>{if(SRV.ws===ws&&SRV.cWait){SRV.noCodec=true;try{ws.close(4000,'codec')}catch{}}},15000)}
function srvMsg(m){const t=m.type,d=m.data||{};SRV.tries=0;if(SRV.downAt){SRV.downAt=0;if(typeof ownTick==='function')ownTick()}
 if(t==='Error'&&/Noctem|unknown variant/.test(d.message||'')){if(SRV.sugWait)SRV.sugWait({error:'Engine suggestions need the newer game server. Try again in a few minutes'});return}
 if(t==='AiDriverFault'){SRV.aiFault=true;try{toast('An AI player ran into a problem, so this game can’t continue. You can leave from the menu.')}catch{}try{refresh()}catch{}return}
 if(t==='NoctemSuggestion'){if(SRV.sugWait)SRV.sugWait({p:d.action?{action:d.action,actor:ME}:null});return}
 if(t==='ServerHello'&&SRV.helloWs===SRV.ws){SRV.codec=d.selected_state_codec==='StateCodecV1';return}
 if(t==='ServerHello'){SRV.helloWs=SRV.ws;SRV.corr=d.command_correlation==='CommandIdV1';srvSend('ClientHello',{client_version:'noctem-table',build_commit:'',protocol_version:d.protocol_version,lobby_protocol_version:d.lobby_protocol_version??null,wire_formats:typeof DecompressionStream==='function'?['GzipEnvelopeV1']:[],state_codecs:srvCodecOk()&&(d.state_codecs||[]).includes('StateCodecV1')?['StateCodecV1']:[]});
  const h=SRV.hello&&!SRV.live?SRV.hello:SRV.code&&SRV.token?['Reconnect',{game_code:SRV.code,player_token:SRV.token,full_key:SRV.key}]:null;SRV.recon=!!(h&&h[0]==='Reconnect'&&SRV.live);if(h)srvSend(h[0],h[1]);return}
 if(t==='GameCreated'||t==='SessionAttached'){SRV.skipK='';if(d.game_code)SRV.code=d.game_code;if(d.player_token)SRV.token=d.player_token;if(d.full_key)SRV.key=d.full_key;if(d.player_id!=null)SRV.me=+d.player_id;srvKeep();if(t==='GameCreated'&&SRV.nx)srvSend('Noctem',{kind:'Rules',walker_tax:true});if(t==='GameCreated'&&SRV.onCode){const f=SRV.onCode;SRV.onCode=null;f(SRV.code)}return}
 if(SRV.recon&&(t==='Error'||t==='RequestRejected'||t==='ActionFailed')){SRV.recon=false;SRV.over=true;srvClose();toast('The game server restarted and this game could not be recovered. Start a new match');try{if(typeof refresh0==='function'&&!refresh0.fin&&window.Entrance&&Entrance.finish&&typeof endInfo==='function'){refresh0.fin=1;Entrance.finish('draw',endInfo('draw'),skyPos)}}catch{}return}
 if(t==='GameStarted'){SRV.skipK='';SRV.recon=false;if(d.full_key&&d.full_key.game_code)SRV.code=d.full_key.game_code;if(d.your_player!=null)SRV.me=+d.your_player;if(d.full_key)SRV.key=d.full_key;if(d.player_token)SRV.token=d.player_token;SRV.names=d.player_names||[];SRV.tries=0;srvKeep();
  if(SRV.onStart){const f=SRV.onStart;SRV.onStart=null;SRV.live=true;ME=SRV.me;OP=ME===0?1:0;const v=srvView(d);SRV.view=v;SRV.rev=d.state_revision;f(v);return}
  SRV.q.push({d});srvPump();return}
 if(t==='StateUpdate'){if(SRV.pend&&!SRV.pend.t1&&m.command_id===SRV.pend.cid){SRV.pend.t1=performance.now();SRV.pend.at=SRV.at;SRV.pend.un=SRV.un}if(d.full_key)SRV.key=d.full_key;SRV.q.push({d,cid:m.command_id});srvPump();return}
 if(t==='ActionRejected'||t==='ActionFailed'||t==='RequestRejected'){const msg=t==='ActionFailed'?d.message:t==='RequestRejected'?d.reason:(d.rejection&&(d.rejection.message||d.rejection.reason))||'The engine said no';if(t==='RequestRejected'&&SRV.sugWait&&!SRV.pend){SRV.sugWait({error:String(msg)});return}if(SRV.tbWait&&!SRV.pend){SRV.tbWait({error:String(msg)});return}srvSettle(m.command_id,{status:'rejected',rejection:{message:String(msg)}},true);return}
 if(t==='ActionNoOp'){srvSettle(m.command_id,{status:'applied',result:{events:[]}},true);return}
 if(t==='OpponentDisconnected'){const g=Math.max(1,+d.grace_seconds||120);(SRV.away||(SRV.away={}))[d.player]={end:Date.now()+g*1000,g};toast(`${srvWho(d.player)} lost connection · ${srvMmss(g)} to come back${SRV.timer?'. Their clock is paused':''}`);srvAway();return}
 if(t==='OpponentReconnected'){if(SRV.away)delete SRV.away[d.player];toast(`${srvWho(d.player)} is back`);srvAway();return}
 if(t==='StateWithheld'){srvSend('ResyncState');return}  if(t==='TimerUpdate'){srvClock(d);return}
 if(t==='Conceded'){if(SRV.away&&SRV.away[d.player]){delete SRV.away[d.player];srvAway();toast(G&&G.players.length>2?`${srvWho(d.player)} didn’t come back and left the game`:`${srvWho(d.player)} didn’t come back`)}const left=G&&Array.isArray(G.players)?G.players.filter(p=>!p.is_eliminated&&p.id!==d.player).length:0;if(!G||G.players.length<=2||left<=1)SRV.over=true;return}if(t==='TerminalResult'||t==='GameAbandoned'){SRV.over=true;return}
 if(t==='TakebackRequested'){srvTbReq(d);return}if(t==='TakebackResolved'){srvTbDone(d);return}
 if(t==='Error'){const msg=d.message||d.reason||'The game server reported an error';if(SRV.tbWait&&!SRV.pend){SRV.tbWait({error:String(msg)});return}if(SRV.onStart){const f=SRV.onStart;SRV.onStart=null;f({error:msg});srvClose();return}toast('Game server: '+msg)}}
function srvSettle(cid,r,now){const p=SRV.pend;if(!p)return false;if(SRV.corr&&cid!==undefined&&cid!==p.cid)return false;if(SRV.corr&&cid===undefined&&!now)return false;clearTimeout(p.t);SRV.pend=null;BUSY--;try{PERF.mark('trip',(p.t1||performance.now())-p.t0);if(p.at&&PERF.avg.ping!=null){PERF.mark('srv',Math.max(0,p.at-p.t0-PERF.avg.ping));PERF.mark('myun',p.un||0)}}catch{}p.res(r);return true}
function srvGap(ev){if(LOOP||PASS?.mode==='hard'||RA)return 0;if(G.stack.length>=3)return 120*SPEED;const big=(ev||[]).some(e=>SHOW.has(e.type)||e.type==='ZoneChanged'&&['Battlefield','Graveyard','Stack'].includes(e.data?.to));return(big?(G.stack.length?450:300):110)*SPEED}
const srvSleep=ms=>new Promise(r=>setTimeout(r,ms));
async function srvSettleFx(){let w=0;const cap=RA||PASS?.mode==='hard'?120:G&&G.stack.length>=3?300:1400;await srvSleep(30);while(typeof FLYN!=='undefined'&&FLYN>0&&w<cap){w+=50;await srvSleep(50)}}
async function srvPump(){if(SRV.pumping)return;SRV.pumping=true;
 try{while(SRV.q.length){const f=SRV.q[0],d=f.d,ours=!!(SRV.pend&&(SRV.corr?f.cid===SRV.pend.cid:true));
   if(!ours){let ew=0;while(window.Entrance&&Entrance.gliding&&Entrance.gliding()&&ew<8000){await srvSleep(60);ew+=60}const wait=(SRV.nextAt||0)-performance.now();if(wait>0)await srvSleep(wait);if(SRV.fx)await srvSettleFx()}
   SRV.q.shift();if(d.state_revision!=null&&SRV.rev!=null&&d.state_revision<SRV.rev&&!ours)continue;if(d.state_revision!=null)SRV.rev=d.state_revision;
   const v=srvView(d);SRV.view=v;takeView(v);const ev=d.events||[];
   if(ours&&SRV.pend){srvSettle(f.cid,{status:'applied',result:{events:ev}},true);await srvSleep(0)}else{lastEv=ev;refresh()}
   SRV.fx=true;SRV.nextAt=performance.now()+srvGap(ev)}}
 finally{SRV.pumping=false}}
function srvSubmit(type,data){
 if(!SRV.ws||SRV.ws.readyState!==1)return Promise.resolve({status:'rejected',rejection:{message:'Not connected to the game server'}});
 if(SRV.pend)return Promise.resolve({status:'rejected',rejection:{message:'Still waiting for the game server'}});
 return new Promise(res=>{const cid=++SRV.cid;BUSY++;const p={cid,res,t0:performance.now(),t:setTimeout(()=>{if(SRV.pend===p){srvSettle(cid,{status:'rejected',rejection:{message:'The game server did not answer in time'}},true);srvSend('ResyncState')}},20000)};SRV.pend=p;
  if(!srvSend(type,data,SRV.corr?{command_id:cid}:{}))srvSettle(cid,{status:'rejected',rejection:{message:'Not connected to the game server'}},true)})}
function srvClose(){const ws=SRV.ws;SRV.ws=null;try{ws&&ws.close()}catch{}}
async function srvLost(){if(!SRV.live&&SRV.onStart){const f=SRV.onStart;SRV.onStart=null;f({error:'Could not reach the game server'});return}
 if(SRV.pend)srvSettle(undefined,{status:'rejected',rejection:{message:'Lost the game server'}},true);
 if(SRV.own||!SRV.live||SRV.over||(G&&G.waiting_for&&G.waiting_for.type==='GameOver'))return;
 if(!SRV.downAt){SRV.downAt=Date.now();if(typeof ownTick==='function')ownTick()}
 if(++SRV.tries>120){toast('Could not get back to the game server');return}
 if(SRV.tries===1)toast('Lost the game server. Reconnecting…');
 await new Promise(r=>setTimeout(r,Math.min(8000,600*2**(SRV.tries-1))));
 if(SRV.own)return;
 try{srvOpen(await srvTicket())}catch(e){srvLost()}}
async function srvStart(d){
 const sp=typeof step==='function'?step('Game server'):null;let ticket;try{ticket=await srvTicket()}catch(e){sp&&sp.bad(e.message||String(e));return{error:e.message||String(e)}}
 SRV.nx=!!d.noctem;SRV.aiFault=false;const fc=await SRV_ENG('run',{code:'return (E.getFormatRegistry().find(x=>x.format==='+JSON.stringify(d.format||'FreeformCommander')+')||{}).default_config||null'});
 const p=d.decks.player,o=d.decks.opponent,bt=p.bracket_tier?{bracket_tier:p.bracket_tier}:{};
 SRV.create={deck:{main_deck:p.main_deck,sideboard:[],commander:p.commander||[],...bt},display_name:srvName(),public:false,password:null,timer_seconds:null,player_count:Math.min(6,Math.max(2,+d.players||2)),
  ai_seats:[o,...(d.decks.ai_decks||[])].slice(0,Math.min(5,Math.max(1,(+d.players||2)-1))).map((x,i)=>({seatIndex:i+1,difficulty:(d.decks.ai_difficulties||[])[i]||(d.decks.ai_difficulties||[])[0]||'Medium',deckName:null,deck:{type:'DeckList',data:{main_deck:x.main_deck,sideboard:[],commander:x.commander||[],...(x.bracket_tier?{bracket_tier:x.bracket_tier}:{})}}})),
  format_config:fc&&fc.value||null,room_name:null,host_peer_id:null,draft_metadata:null,start_when_full:true,ranked:false,requested_code:null};
 SRV.aiN=SRV.create.ai_seats.length;SRV.want=await srvPlace(ticket,SRV.create.player_count,SRV.aiN);SRV.create.requested_code=SRV.want;
 SRV.hello=['CreateGameWithSettings',SRV.create];SRV.live=false;SRV.over=false;SRV.q.length=0;SRV.code=SRV.token=SRV.key=null;SRV.rev=null;SRV.tries=0;
 return new Promise(res=>{const f=v=>{clearTimeout(tm);if(sp){v&&v.error?sp.bad(v.error):sp.ok('connected · game '+(SRV.code||''))}res(v)};SRV.onStart=f;const tm=setTimeout(()=>{if(SRV.onStart===f){SRV.onStart=null;srvClose();sp&&sp.bad('no answer');res({error:'The game server did not start the game'})}},60000);
  try{srvOpen(ticket)}catch(e){SRV.onStart=null;clearTimeout(tm);res({error:String(e.message||e)})}})}
function srvKeep(){if(!window.MP_ROOM||!SRV.code||!SRV.token)return;try{localStorage.setItem('tt.srv.'+window.MP_ROOM,JSON.stringify({code:SRV.code,token:SRV.token,key:SRV.key,at:Date.now()}))}catch{}}
const srvSeat=p=>p==null?null:p===SRV.me?SRV.roomSeat:1-SRV.roomSeat;
function srvClock(d){const per=+(SRV.timer||0);if(!per)return;const prev=SRV.clk,c={p:+d.player,left:+d.remaining_seconds||0,bank:!!d.bank,to:+d.timeouts||0,at:performance.now(),per,bankMax:per<=60?180:per<=120?360:1200};SRV.clk=c;
 const tos=SRV.tos||(SRV.tos={});if(c.to>(tos[c.p]||0)){tos[c.p]=c.to;const nm=c.p===ME?'':((P[KEY(c.p)]||{}).name||'An opponent');toast(c.p===ME?`You ran out of time (${c.to} of 4). At 4 you lose the game`:`${nm} ran out of time (${c.to} of 4)`)}
 srvClockPaint();if(!SRV.clkI)SRV.clkI=setInterval(srvClockPaint,250)}
function srvWho(p){return(P[KEY(p)]||{}).name||'Your opponent'}
function srvMmss(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function srvAway(){const A=SRV.away||{},now=Date.now();document.querySelectorAll('.away').forEach(e=>{e.classList.remove('away','warn');e.style.removeProperty('--p')});let any=false;
 for(const p in A){const a=A[p],left=Math.max(0,(a.end-now)/1000),k=KEY(+p);if(!k||SRV.over)continue;any=true;
  const els=[document.querySelector(`#seats [data-seat="${k}"]`)];if(S.spot===k||OPPS.length<2)els.push($('oPlate'));
  for(const el of els){if(!el)continue;el.classList.add('away');el.classList.toggle('warn',left<=30);el.style.setProperty('--p',(left/a.g).toFixed(3));const lab='Reconnecting '+srvMmss(left);if(el.id==='oPlate')el.dataset.away=lab;else{const s=el.querySelector('.s1');if(s)s.dataset.away=lab}}}
 clearTimeout(SRV.awayT);if(any)SRV.awayT=setTimeout(srvAway,1000)}
function srvClockPaint(){if(typeof clockDraw!=='function')return;const c=SRV.clk;if(!c||SRV.over||!G||G.waiting_for?.type==='GameOver'){clockDraw(null);return}
 const age=(performance.now()-c.at)/1000,aw=SRV.away&&SRV.away[c.p];if(aw){if(c.held==null)c.held=Math.max(0,c.left-age);clockDraw({left:c.held,max:c.per,bank:c.bank,bankMax:c.bankMax,mine:c.p===ME,who:(P[KEY(c.p)]||{}).name,paused:true});return}if(age>3){clockDraw(null);return}
 clockDraw({left:Math.max(0,c.left-age),max:c.per,bank:c.bank,bankMax:c.bankMax,mine:c.p===ME,who:(P[KEY(c.p)]||{}).name})}
function srvSuggest(level){if(SRV.sugWait)return Promise.reject(new Error('The engine is still thinking'));
 return new Promise((res,rej)=>{const t=setTimeout(()=>done({error:'The engine took too long'}),20000),done=r=>{clearTimeout(t);SRV.sugWait=null;r.error?rej(new Error(r.error)):res(r.p)};SRV.sugWait=done;if(!srvSend('Noctem',{kind:'Suggest',level:level||null}))done({error:'Not connected to the game server'})})}
function srvSkipSync(){if(!SRV.live||!SRV.ws||SRV.ws.readyState!==1||SRV.over)return;const st=typeof STOPS==='object'&&STOPS?STOPS:{me:[],op:[]},s={smart:!!autoPass,full_control:!!FC,competitive:typeof cstop==='function'&&cstop(),stops_me:(st.me||[]).filter(Number.isInteger),stops_op:(st.op||[]).filter(Number.isInteger),hold:HOLD&&Number.isInteger(HOLD.turn)&&Number.isInteger(HOLD.ph)?[HOLD.turn,HOLD.ph]:null,pass:PASS&&Number.isInteger(PASS.turn)?{mode:PASS.mode==='hard'?'hard':'soft',turn:PASS.turn,until:Number.isInteger(PASS.until)?PASS.until:null}:null},k=JSON.stringify(s);if(k===SRV.skipK)return;SRV.skipK=k;srvSend('Noctem',{kind:'Skip',settings:s})}
function srvTakeback(){if(LOOP)return Promise.resolve({error:'Undo isn’t available while a loop runs'});if(SRV.tbWait)return Promise.resolve({error:'Already asking to undo'});
 return new Promise(res=>{const done=r=>{clearTimeout(SRV.tbT);SRV.tbWait=null;if(r.error)toast(r.error);res(r)};SRV.tbWait=done;SRV.tbT=setTimeout(()=>done({error:'The game server did not answer the undo'}),8000);if(!srvSend('RequestTakeback'))done({error:'Not connected to the game server'})})}
function srvTbReq(d){const by=+d.requester,voters=(d.voters||[]).map(Number);
 if(by===ME){if(voters.length&&SRV.tbWait){clearTimeout(SRV.tbT);SRV.tbT=setTimeout(()=>{srvSend('CancelTakeback');if(SRV.tbWait)SRV.tbWait({error:'Nobody answered the undo request'})},35000);toast('Asked the table to undo your last action')}return}
 if(voters.includes(ME))srvTbAsk(d.requester_name||(P[KEY(by)]||{}).name||'A player')}
function srvTbAsk(name){srvTbClose();const el=document.createElement('div');el.id='tbAsk';el.innerHTML='<span></span><button type="button" class="ok">Allow</button><button type="button">Decline</button>';el.querySelector('span').textContent=name+' wants to undo their last action';const[a,b]=el.querySelectorAll('button');a.onclick=()=>{srvSend('RespondTakeback',{approve:true});srvTbClose()};b.onclick=()=>{srvSend('RespondTakeback',{approve:false});srvTbClose()};document.body.append(el)}
function srvTbClose(){const el=document.getElementById('tbAsk');if(el)el.remove()}
function srvTbDone(d){srvTbClose();const r=String(d.resolution||'').toLowerCase(),ok=r==='approved';
 if(SRV.tbWait){const w=SRV.tbWait;if(!ok){w({error:r==='declined'?'The table declined the undo':r==='withdrawn'?'The undo was withdrawn because a player left':'The undo was cancelled'});return}
  const fin=(n=0)=>{if((SRV.q.length||SRV.pumping)&&n<100){setTimeout(()=>fin(n+1),50);return}w({rolledBack:true,...(SRV.view||{})})};fin();return}
 if(ok)toast('A player undid their last action')}
async function srvTapLands(names){if(!isMine()||BUSY)return;const wt=G.waiting_for.type;let n=0;
 for(;n<80;n++){const op=opps()[0];if(!op||op.response.type!=='exactChoices')break;const c=op.response.data.choices.find(c=>surf(c,'action')[0]?.code==='tapLandForMana'&&(!names||names.includes(surf(c,'object')[0]?.name)));if(!c)break;
  const r=await srvSubmit('Interaction',{submission:{interactionId:op.interactionId,response:{type:'choose',data:{choiceId:c.id}}}});if(r.status!=='applied'){if(!n)toast(r.rejection?.message||'The game server refused that');break}}
 if(n&&wt==='Priority'&&!LOOP)pushStep({t:wt,k:'tapAll',s:[],r:[],v:names,d:G.stack.length,tn:G.turn_number,ph:G.phase,b:boardSig(),act:1});
 if(n)sfx('tap');refresh()}
function srvLoopSub(st,op){if(G.waiting_for.type!==st.t)return null;const list=op.response.type==='exactChoices'?op.response.data.choices:op.response.data.candidates||[],used=[],find=sg=>list.find(c=>!used.includes(c.id)&&sigC(c)===sg);
 if(st.k==='choose'){const c=find(st.s[0]);return c?{type:'choose',data:{choiceId:c.id}}:null}
 if(st.k==='number'){const d=op.response.data.spec.data;return{type:'number',data:{value:Math.max(d.min,Math.min(d.max,st.v))}}}
 if(['select','sequence','mana'].includes(st.k)){for(const sg of st.s){const c=find(sg);if(!c)return null;used.push(c.id)}return st.k==='mana'?{type:'manaGroups',data:{choiceIds:used,count:1}}:{type:st.k,data:{choiceIds:used}}}
 return null}
async function srvLoopTick(){if(!LOOP||BUSY||SRV.pend)return;
 const again=ms=>{clearTimeout(timer);timer=setTimeout(runLoop,ms)};
 if(LOOP.stopNow)return;
 if(!isMine()){LOOP.wait=(LOOP.wait||0)+1;if(LOOP.wait>120)return stopLoop('Loop paused: another player has a decision to make.');return again(100)}
 LOOP.wait=0;const wt=G.waiting_for.type,op=opps()[0];
 if(wt==='LoopShortcut'){await doI(ME,{interactionId:op.interactionId,response:{type:'shortcut',data:{decision:{type:'decline'},pins:[]}}});return again(0)}
 if(ENGINE_LOOP.includes(wt)){stopLoop(null,true);return refresh()}
 if(LOOP.i===0&&LOOP.iter>=LOOP.max)return stopLoop(LOOP.finishing?`Loop stopped after ${LOOP.iter} round${LOOP.iter===1?'':'s'}`:null);
 if(wt==='ManaPayment'){await autoPay();if(G.waiting_for.type==='ManaPayment')return stopLoop('Loop paused: choose how to pay for this one.');return again(0)}
 const st=LOOP.steps[LOOP.i];
 if(st&&st.k==='tapAll'&&wt==='Priority'){await srvTapLands(st.v);LOOP.i++}
 else{
  const sub=st&&op&&(st.d==null||st.d===G.stack.length||wt!=='Priority')?srvLoopSub(st,op):null;
  if(sub){if(st.h&&LOOP.askHidden){LOOP.ckHeld=false;LOOPHOLD=LOOP;LOOP=null;drawLoopBtn();flash('Loop paused for your choice. It carries on once you answer');return refresh()}
   const r=await doI(ME,{interactionId:op.interactionId,response:sub});if(r.status!=='applied')return stopLoop(whyBlocked());LOOP.i++}
  else if(wt==='OrderTriggers'&&op&&op.response.type!=='exactChoices'){const ids=(op.response.data.candidates||[]).map(c=>c.id);const r=await doI(ME,{interactionId:op.interactionId,response:{type:'sequence',data:{choiceIds:ids}}});if(r.status!=='applied')return stopLoop('Loop paused: order these triggers.')}
  else if(wt==='Priority'&&G.stack.length&&(!st||st.d==null||G.stack.length>st.d)){const r=await doA(ME,{type:'PassPriority'});if(r.status!=='applied')return stopLoop('Loop paused: the stack could not resolve.')}
  else return stopLoop(whyBlocked())}
 if(LOOP&&LOOP.i>=LOOP.steps.length){LOOP.i=0;LOOP.iter++;if(LOOP.finishing)LOOP.max=LOOP.iter}
 if(LOOP){drawLoopBtn();loopFrame();again(0)}else refresh()}
async function srvRoom(st){
 if(SRV.room||SRV.live)return;const m=st.match,room=window.MP_ROOM,seat=Number.isInteger(st.you)&&st.you>=0?st.you:0,nS=Math.min(4,Math.max(2,+m.seats||2)),cr=Number.isInteger(m.creator)?m.creator:0;
 if(seat!==cr&&!m.srv)return;
 let kept=null;try{kept=JSON.parse(localStorage.getItem('tt.srv.'+room)||'null')}catch{}
 if(kept&&!(m.srv&&kept.code===m.srv.code&&kept.token))kept=null;
 SRV.room=true;const sp=step('Game server'),fail=(msg,tell)=>{sp.bad(msg);SRV.onStart=null;SRV.onCode=null;srvClose();SRV.room=false;if(tell&&window.MP_CONN){SRV.reroom=true;window.MP_CONN.send({type:'mpServer',fail:true})}else{SRV.dead=m.srv&&m.srv.code;const b=$('startB');if(b)b.textContent='Could not reach the game'}};
 if(seat===cr&&m.srv&&!kept)return fail('This browser can’t rejoin the game. Start a new match');
 let ticket;try{ticket=await srvTicket()}catch(e){return fail(e.message||String(e),true)}
 const mine=m.decks[st.you]||{},deck={main_deck:mine.main||[],sideboard:[],commander:mine.commander||[],...(Array.isArray(mine.printings)&&mine.printings.length?{printings:mine.printings}:{})},fmt=/^Noctem/.test(m.format||'')?'FreeformCommander':m.format||'FreeformCommander',life=[20,30,40].includes(+m.life)?+m.life:null;
 SRV.over=false;SRV.q.length=0;SRV.rev=null;SRV.tries=0;SRV.roomSeat=seat;SRV.nx=/^Noctem/.test(m.format||'');SRV.timer=[60,120,300].includes(+m.timer)?+m.timer:0;SRV.clk=null;SRV.tos={};SRV.aiFault=false;SRV.code=SRV.token=SRV.key=null;SRV.want=null;SRV.aiN=0;
 if(kept){SRV.code=kept.code;SRV.token=kept.token;SRV.key=kept.key;SRV.hello=['Reconnect',{game_code:kept.code,player_token:kept.token,full_key:kept.key}]}
 else if(seat===cr){SRV.aiN=0;SRV.want=await srvPlace(ticket,nS,0);const fc=await SRV_ENG('run',{code:'return (E.getFormatRegistry().find(x=>x.format==='+JSON.stringify(fmt)+')||{}).default_config||null'});
  SRV.hello=['CreateGameWithSettings',{deck,display_name:srvName(),public:false,password:null,timer_seconds:[60,120,300].includes(+m.timer)?+m.timer:null,player_count:nS,ai_seats:[],format_config:fc&&fc.value?(life?{...fc.value,starting_life:life}:fc.value):null,room_name:null,host_peer_id:null,draft_metadata:null,start_when_full:true,ranked:false,requested_code:SRV.want}];
  SRV.onCode=code=>{sp.ok('game '+code+(nS>2?' · waiting for the other players to connect':' · waiting for your opponent to connect'));window.MP_CONN.send({type:'mpServer',code})}}
 else{SRV.code=m.srv.code;SRV.hello=['JoinGameWithPassword',{game_code:m.srv.code,deck,display_name:srvName(),password:null,reservation_token:null}];}
 const v=await new Promise(res=>{const f=x=>{clearTimeout(tm);res(x)};SRV.onStart=f;const tm=setTimeout(()=>{if(SRV.onStart===f)res({error:'no answer from the game server'})},90000);try{srvOpen(ticket)}catch(e){res({error:String(e.message||e)})}});
 if(v.error)return fail(v.error,true);
 sp.ok('connected · game '+SRV.code);
 const cur=window.MP_STATE||st,opS=cur.seats?.find(p=>p.seat!==seat),meS=cur.seats?.find(p=>p.seat===seat),byName=n=>cur.seats?.find(p=>p.seat!==seat&&p.name===n);
 resetTable();dcSet(ME,deck.main_deck,deck.commander);DC[OP]=[];try{window.DECKNAMES=[...new Set([...deck.commander,...deck.main_deck])];if(typeof artResolve==='function')artResolve(window.DECKNAMES)}catch{}
 P.o1.av=opS?.avatar||'';P.o1.name=opS?.name||'Opponent';P.me.name=meS?.name||'You';
 if(nS>2||(SRV.names||[]).length>2){[...Array(Math.max(nS,(SRV.names||[]).length)).keys()].filter(i=>i!==ME).forEach((sn,j)=>{const k='o'+(j+1),nm=(SRV.names||[])[sn],so=nm?byName(nm):null;seatP(k);P[k].name=nm||so?.name||'Opponent '+(j+1);P[k].av=so?.avatar||''})}
 if(typeof roomClear==='function')await roomClear();
 if(typeof introOut==='function')introOut();else $('intro').classList.remove('show');$('seats').innerHTML='';document.body.classList.remove('solo');window.MP_SOLO=false;
 setBadge('Live · game server');MP_BOOTED=true;VER=0;SNAP=null;takeView(v);refresh();showFinal(cur)}
const SRV_ENG=eng,SRV_OFF={pay:'Auto-pay',tapAll:'Tap all',loop:'The loop runner',rollback:'Undo',ckSave:'Undo',save:'Saving',load:'Loading',propose:'Engine suggestions',opview:'',batch:'',i:'',a:''};
eng=async function(op,data={}){
 if(op==='start'&&SRV.on&&!window.MP_ROOM){const r=await srvStart(data);if(!r.error){toast('Playing on the game server');return r}toast('Game server unavailable ('+r.error+'). Playing on this device');SRV.live=false}
 if(SRV.live&&op==='outcome'){const wf=G&&G.waiting_for;if(!wf||wf.type!=='GameOver')return{over:false};const w=wf.data&&wf.data.winner!=null?wf.data.winner:null,life=[];G.players.forEach((p,i)=>{life[window.MP_ROOM?srvSeat(i):i]=p.life});return{over:true,winner:window.MP_ROOM?srvSeat(w):w,turn:G.turn_number,life,seats:G.players.length}}
 if(SRV.live){if(op==='view')return SRV.view?{...SRV.view}:{error:'No state from the game server yet'};if(op==='ckSave')return{saved:true};if(op==='rollback')return srvTakeback();if(op==='costs')return{costs:window.HCOST||{}};if(op in SRV_OFF)return{error:(SRV_OFF[op]||op)+' isn’t available on the game server yet'}}
 return SRV_ENG(op,data)};
{const _doI=doI,_doA=doA,_pay=autoPay,_prop=propose,_opv=opView,_fb=aiFallback,_ai=aiStep;
 const _srvI=undoWrap(async function(actor,sub){if(actor!==SRV.me)return{status:'rejected',rejection:{message:'Not your seat'}};const st=!LOOP?stepOf(sub):null;const r=await srvSubmit('Interaction',{submission:sub});if(st&&r.status==='applied')pushStep(st);return r});
 doI=async function(actor,sub){if(!SRV.live)return _doI(actor,sub);return _srvI(actor,sub)};
 const _srvA=undoWrap(async function(actor,action){if(actor!==SRV.me)return{status:'rejected',rejection:{message:'Not your seat'}};
  if(action&&action.type==='Concede'){srvSend('Concede');if(window.MP_ROOM&&window.MP_CONN)window.MP_CONN.send({type:'mpAction',op:'a',cid:mpId(),action:{type:'Concede',data:{player_id:SRV.roomSeat}}});return{status:'applied',result:{events:[]}}}
  return srvSubmit('Action',{action})});
 doA=async function(actor,action){if(!SRV.live)return _doA(actor,action);return _srvA(actor,action)};
 autoPay=async function(convoke){if(!SRV.live)return _pay(convoke);if(BUSY)return;if(G.waiting_for.type!=='ManaPayment')return refresh();
  const used=[];let msg='',ev=[];
  for(let n=0;n<40&&G.waiting_for.type==='ManaPayment';n++){const op=opps()[0];if(!op||op.response.type!=='exactChoices'){msg='This payment needs your input';break}
   const nx=await SRV_ENG('payNext',{st:G,opp:op,mode:convoke?'loop':'play',used,me:ME});if(nx.error){msg=nx.error;break}
   const sub=id=>({interactionId:op.interactionId,response:{type:'choose',data:{choiceId:id}}});
   if(nx.choice){used.push(nx.ref);const r=await srvSubmit('Interaction',{submission:sub(nx.choice)});if(r.status==='applied'){ev=r.result?.events||ev;continue}msg='The engine refused '+(nx.label||'that source');break}
   if(nx.fin){const r=await srvSubmit('Interaction',{submission:sub(nx.fin)});if(r.status==='applied'){ev=r.result?.events||ev;continue}}
   msg=nx.stop||'Not enough mana';break}
  lastEv=ev;if(G.waiting_for.type==='ManaPayment'){PAYHOLD=VER;PAYMSG=msg}else PAYMSG='';refresh()};
 propose=async function(level,player){if(!SRV.live)return _prop(level,player);if(player!==ME)return null;return srvSuggest(level)};
 {const _tap=tapLands,_rl=runLoop;tapLands=async function(names){if(!SRV.live)return _tap(names);return srvTapLands(names)};runLoop=async function(){if(!SRV.live)return _rl();return srvLoopTick()}}
 opView=async function(){if(!SRV.live)return _opv();return null};
 aiFallback=async function(){if(!SRV.live)return _fb();return false};
 const _ref=refresh;refresh=function(){if(SRV.live&&G&&!BUSY&&G.waiting_for.type==='ChooseStartingPlayer'&&isMine()&&SRV.fsp!==VER){const cs=opps()[0]?.response?.data?.choices||[],want=$('first')?.value==='1'?OP:ME,c=cs.find(c=>surf(c,'player')[0]?.seat===want);if(c){SRV.fsp=VER;if(!(window.Entrance&&Entrance.active&&Entrance.active()))toast(want===ME?'You won the roll and go first':'You won the roll. The opponent goes first');setTimeout(()=>choose(c,true),0)}}const rv=_ref();try{srvSkipSync()}catch{}return rv};
 aiStep=async function(){if(!SRV.live)return _ai();if(SNAP&&!isMine()&&!S.over&&!BUSY){const b=$('b1');if(b&&b.disabled)b.textContent=thinkLabel()}}}
