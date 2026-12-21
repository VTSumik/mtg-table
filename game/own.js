'use strict';
const OWN={data:null,waitc:false,busy:false,err:'',t:0,el:null};
const ownFmt=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function ownRoomOk(){const st=window.MP_STATE,m=st&&st.match;return !!(window.MP_ROOM&&window.MP_CONN&&m&&m.started&&m.server&&!m.final&&!st.ranked&&!(m.own&&m.own.on))}
function ownSoloOk(){return !window.MP_ROOM&&!!SRV.code&&!!SRV.token&&!SRV.over}
function ownHide(){if(OWN.el){OWN.el.remove();OWN.el=null}}
function ownTick(){clearTimeout(OWN.t);
 const over=SRV.over||(typeof G!=='undefined'&&G&&G.waiting_for&&G.waiting_for.type==='GameOver');
 if(SRV.own||!SRV.downAt||over){ownHide();return}
 const room=ownRoomOk(),solo=ownSoloOk();
 if(!room&&!solo){ownHide();return}
 const s=(Date.now()-SRV.downAt)/1000;
 if(s>=60&&!OWN.waitc)ownCard(s,room);else ownPill(s);
 OWN.t=setTimeout(ownTick,1000)}
function ownBox(cls){if(!OWN.el||OWN.el.className!==cls){ownHide();OWN.el=document.createElement('div');OWN.el.className=cls;document.body.append(OWN.el)}return OWN.el}
function ownPill(s){const el=ownBox('ownPill'),late=s>=60;
 const key=late?'late':'early';if(el.dataset.k!==key){el.dataset.k=key;
  el.innerHTML='<i></i><span></span><b></b>'+(late?'<button type="button"></button>':'');
  el.querySelector('span').textContent=late?'Game server down':'Reconnecting to the game server';
  if(late){const b=el.querySelector('button');b.textContent=ownRoomOk()?'Continue on our own?':'Continue on this device?';b.onclick=()=>{OWN.waitc=false;ownTick()}}}
 el.querySelector('b').textContent=ownFmt(s)}
function ownSeats(){const st=window.MP_STATE,m=st.match,own=m.own||{},votes=new Set(own.votes||[]);
 return (st.seats||[]).filter(p=>p&&!p.away&&(m.conceded||{})[p.seat]==null).map(p=>({seat:p.seat,name:p.seat===st.you?'You':p.name||'Player',yes:votes.has(p.seat)}))}
function ownCard(s,room){const el=ownBox('ownCard');
 if(!el.dataset.k){el.dataset.k='1';el.setAttribute('role','dialog');el.setAttribute('aria-labelledby','ownH');
  el.innerHTML='<h2 id="ownH">The game server isn\u2019t answering</h2><p class="ownT"></p><div class="ownWarn"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 20h20L12 3z" fill="none" stroke="#f0b44c" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.2v.3" stroke="#f0b44c" stroke-width="2.2" stroke-linecap="round"/></svg><span></span></div><div class="ownVotes"></div><p class="ownSub"></p><p class="ownErr"></p><div class="ownBtns"><button type="button" class="ownWait"></button><button type="button" class="ok ownGo"></button></div>';
  el.querySelector('.ownWarn span').textContent=room?'Hidden cards won\u2019t be protected. Every device gets the whole game, including hands and library order. Once you switch, this game stays on your devices until it ends, even if the server comes back.':'The AI players\u2019 hands and libraries will be on your device. Once you switch, this game stays on your device until it ends, even if the server comes back.';
  el.querySelector('.ownSub').textContent=room?'Picks up from the last save, so the last move or two may need redoing.':'The AI players will be played by your browser. Picks up from the last save, so the last move or two may need redoing.'}
 el.querySelector('.ownT').innerHTML='';const t=el.querySelector('.ownT');t.append('It\u2019s been down for ');const b=document.createElement('b');b.textContent=ownFmt(s);t.append(b,room?'. You can keep waiting, or everyone can agree to finish this game on your own devices.':'. You can keep waiting, or finish this game on this device.');
 const go=el.querySelector('.ownGo'),wait=el.querySelector('.ownWait'),vb=el.querySelector('.ownVotes'),er=el.querySelector('.ownErr');
 let agreed=false,err=OWN.err;
 if(room){const seats=ownSeats(),own=window.MP_STATE.match.own||{},me=seats.find(x=>x.name==='You');agreed=!!(me&&me.yes);if(own.err)err=own.err;
  const busy=!!own.busy,key=JSON.stringify([seats,busy]);if(vb.dataset.k!==key){vb.dataset.k=key;vb.innerHTML='';
   for(const x of seats){const sp=document.createElement('span');sp.className='ownV'+(x.yes?' yes':'');const i=document.createElement('s');i.textContent=x.yes?'\u2713':'\u2026';sp.append(i,x.name);vb.append(sp)}
   const n=document.createElement('span');n.className='ownN';n.textContent=seats.filter(x=>x.yes).length+' of '+seats.length+' agreed';vb.append(n)}
  OWN.busy=busy}
 else vb.textContent='';
 er.textContent=err||'';er.hidden=!err;
 const busy=OWN.busy;
 go.disabled=busy||agreed;go.innerHTML='';if(busy){const sp=document.createElement('span');sp.className='ownSpin';go.append(sp,'Loading the last save\u2026')}else go.textContent=agreed?'Waiting for the others':room?'Continue on our own':'Continue on this device';
 wait.textContent=agreed&&!busy?'Take it back':'Keep waiting';wait.disabled=busy;
 go.onclick=()=>{OWN.err='';if(room){window.MP_CONN.send({type:'mpOwn',yes:true,pid:SRV.me})}else ownSolo();ownTick()};
 wait.onclick=()=>{if(room&&agreed){window.MP_CONN.send({type:'mpOwn',yes:false,pid:SRV.me});return}OWN.waitc=true;ownTick()}}
async function ownUngz(b64){const t=atob(b64),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
function ownDone(){SRV.own=true;SRV.live=false;SRV.downAt=0;OWN.busy=false;clearTimeout(OWN.t);ownHide();try{srvClose()}catch{}
 if(typeof setBadge==='function')setBadge('On our own');
 try{toast('You\u2019re on your own now. Picked up from the last save'+(G&&G.turn_number?': turn '+G.turn_number:'')+'.')}catch{}}
async function ownSolo(){if(OWN.busy)return;OWN.busy=true;ownTick();
 try{const ticket=await srvTicket(),r=await fetch(SRV.url.replace(/\/$/,'')+'/own',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:SRV.code,token:SRV.token,ticket})});
  const j=await r.json().catch(()=>null);if(!r.ok||!j||!j.state)throw new Error((j&&j.error)||'The save couldn\u2019t be loaded');
  const m=await SRV_ENG('load',{json:j.state,mySeat:Number.isInteger(j.seat)?j.seat:0});if(m.error)throw new Error(m.error);
  ME=Number.isInteger(j.seat)?j.seat:0;OP=ME===0?1:0;VER=0;SNAP=null;takeView(m);ownDone(j.updated);refresh()}
 catch(e){OWN.busy=false;OWN.err=e.message||String(e);ownTick()}}
async function ownBoot(){const o=OWN.data,st=window.MP_STATE;if(!o||!st||OWN.booted===o.gz)return;OWN.booted=o.gz;
 const you=Number.isInteger(st.you)?st.you:0,pid=o.map&&Number.isInteger(o.map[you])?o.map[you]:(Number.isInteger(SRV.me)?SRV.me:you);
 window.OWN_MAP=o.map||null;window.OWN_INV={};for(const k in (o.map||{}))window.OWN_INV[o.map[k]]=+k;
 const json=await ownUngz(o.gz),m=await SRV_ENG('load',{json,mySeat:pid});
 if(m.error){OWN.err='The save couldn\u2019t be loaded: '+m.error;OWN.booted=null;return}
 ME=pid;OP=ME===0?1:0;
 if(typeof resetTable==='function')resetTable();
 const n=Math.max(2,+o.seats||2),inv=window.OWN_INV,seatOf=k=>(st.seats||[]).find(p=>p.seat===inv[k]),nm=k=>{const so=seatOf(k);return so&&so.name||(o.names||[])[k]||'Opponent'};
 P.me.name=nm(ME);P.me.av=seatOf(ME)?.avatar||'';
 [...Array(n).keys()].filter(i=>i!==ME).forEach((sn,j)=>{const k='o'+(j+1);if(n>2&&typeof seatP==='function')seatP(k);if(!P[k])return;P[k].name=nm(sn);P[k].av=seatOf(sn)?.avatar||''});
 const intro=$('intro');if(intro)intro.classList.remove('show');const se=$('seats');if(se)se.innerHTML='';document.body.classList.remove('solo');window.MP_SOLO=false;
 MP_PENDING.length=0;MP_SEQ=0;MP_BOOTED=true;VER=0;SNAP=null;takeView(m);ownDone(o.updated);
 await mpDrain();refresh()}
function ownState(o){if(OWN.data&&OWN.data.gz===o.gz)return;OWN.data=o;for(const k of Object.keys(MP_LOG))delete MP_LOG[k];OWN.booted=null;MP_CHAIN=MP_CHAIN.then(ownBoot)}
function ownLocalize(ev){const M=window.OWN_MAP;if(!M||!ev||typeof ev.actor!=='number')return ev;const a=M[ev.actor];if(!Number.isInteger(a))return ev;
 const out={...ev,actor:a};if(ev.action&&ev.action.type==='Concede')out.action={type:'Concede',data:{player_id:a}};return out}
