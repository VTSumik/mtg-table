'use strict';
(async()=>{
const RT=PV.RT,nap=ms=>new Promise(r=>RT.st(r,ms/PV.speed));
while(!(typeof ENG!=='undefined'&&(ENG.ready||ENG.failed)&&typeof startLab==='function'))await new Promise(r=>RT.st(r,100));

const idle=async(q=350)=>{let ok=0;for(let i=0;i<2400;i++){await nap(50);ok=BUSY===0?ok+50:0;if(ok>=q)return}};
const W=()=>G&&G.waiting_for?G.waiting_for.type:'';
const cho=()=>{const o=opps()[0];return o&&o.response.type==='exactChoices'?o.response.data.choices:[]};
const code=c=>surf(c,'action')[0]?.code||'';
const pick=async c=>{await submit({type:'choose',data:{choiceId:c.id}})};
async function act(rx,name,zone){await idle();for(let i=0;i<40;i++){const c=cho().find(c=>rx.test(code(c))&&(!name||objRef(c)?.name===name)&&(!zone||objRef(c)?.zone===zone)&&(surf(c,'value').find(v=>v.role==='paymentMode')?.value??'auto')!=='manual');if(c){await pick(c);return}await nap(150)}throw new Error('Could not find '+(name||rx))}
const cast=n=>act(/castSpell/,n),land=n=>act(/playLand/,n),ability=n=>act(/activate/i,n,'battlefield');
async function target(...names){await idle(200);let o=null;for(let i=0;i<8;i++){o=opps()[0];if(o&&o.response.type==='schema'&&/Target/.test(W()))break;o=null;await nap(150)}if(!o)return;const cs=o.response.data.candidates||[],used=new Set();
 const ids=names.map(n=>{const c=cs.find(c=>!used.has(c.id)&&(n==='opp'?surf(c,'player')[0]?.seat===OP:n==='me'?surf(c,'player')[0]?.seat===ME:objRef(c)?.name===n));if(!c)throw new Error('No target '+n);used.add(c.id);return c.id});
 await submit({type:o.response.data.spec.type,data:{choiceIds:ids}})}
async function auto(){const o=opps()[0];if(!o)return false;const R=o.response,t=W();
 if(R.type==='exactChoices'){const cs=R.data.choices;const c=t==='MulliganDecision'?(cs.find(c=>surf(c,'value').some(v=>/keep/i.test(v.value)))||cs[0]):t==='Priority'?passChoice():(cs.find(c=>!/cancel/i.test(code(c)))||cs[0]);if(!c)return false;await pick(c);return true}
 const sp=R.data.spec,cd=R.data.candidates||[];
 if(sp.type==='select'){await submit({type:'select',data:{choiceIds:cd.slice(0,sp.data?.constraint?.data?.min??0).map(c=>c.id)}});return true}
 if(sp.type==='sequence'){await submit({type:'sequence',data:{choiceIds:cd.slice(0,Math.max(sp.data?.min??cd.length,sp.data?.includeAll?cd.length:0)||cd.length).map(c=>c.id)}});return true}
 if(sp.type==='relations'){await submit({type:'relations',data:{relations:[]}});return true}
 if(sp.type==='number'){await submit({type:'number',data:{value:sp.data.min??0}});return true}
 return false}
async function until(pred,max=200){for(let i=0;i<max;i++){await idle(250);if(pred()||W()==='GameOver')return true;if(isMine()){if(!(await auto()))await nap(200)}else await nap(150)}return false}
const settled=()=>G.stack.length===0&&isMine()&&W()==='Priority';
const resolve=()=>until(settled);
async function attackAll(){await until(()=>isMine()&&W()==='DeclareAttackers',40);const o=opps()[0],sp=o.response.data.spec;
 await submit({type:'relations',data:{relations:(sp.data.edges||[]).map(e=>({sourceId:e.sourceId,targetId:e.targetIds[0],group:null}))}})}
async function blockFirst(){const o=opps()[0],sp=o.response.data.spec,seen=new Set(),rel=[];for(const e of sp.data.edges||[]){if(seen.has(e.sourceId))continue;seen.add(e.sourceId);rel.push({sourceId:e.sourceId,targetId:e.targetIds[0],group:null});if(rel.length>=2)break}
 await submit({type:'relations',data:{relations:rel}})}
async function board(text){$('labTxt').value=text;await startLab();await idle(600)}
async function opening(){
 const L=(n,c)=>Array(n).fill(c),me=[...L(38,'Plains'),...L(12,'Savannah Lions'),...L(12,'Soul Warden'),...L(10,'Serra Angel'),...L(9,'Raise the Alarm'),...L(9,'Swords to Plowshares'),...L(9,'Wall of Omens')],op=[...L(40,'Mountain'),...L(15,'Goblin Guide'),...L(15,'Hill Giant'),...L(15,'Lightning Bolt'),...L(14,'Shock')];
 const m=await eng('start',{decks:{player:{main_deck:me,commander:['Isamaru, Hound of Konda'],sideboard:[]},opponent:{main_deck:op,commander:['Zurgo Bellstriker'],sideboard:[]},ai_decks:[],ai_difficulties:['Medium']},seed:Math.floor(Math.random()*1e9),first:0,players:2,format:TTF.ENGINE.commander});
 if(m.error)throw new Error(m.error);resetTable();window.DECKNAMES=[...new Set([...me,...op,'Isamaru, Hound of Konda','Zurgo Bellstriker'])];try{artResolve(window.DECKNAMES)}catch{}dcSet(ME,me,['Isamaru, Hound of Konda']);dcSet(1,op,['Zurgo Bellstriker']);P.o1.name='Zurgo';P.me.name='You';introOut();$('seats').innerHTML='';VER=0;SNAP=null;takeView(m);refresh()}
const vbtn=rx=>[...document.querySelectorAll('#viewBtns button')].find(b=>rx.test(b.textContent)&&b.offsetParent);
const waitFor=async(p,ms=60000)=>{const t=Date.now();while(!p()&&Date.now()-t<ms)await nap(120)};
const mull=async take=>{const rdy=()=>!(window.MULL&&MULL.busy)&&W()==='MulliganDecision'&&isMine()&&BUSY===0&&!!vbtn(/keep/i);await waitFor(rdy);await nap(900);for(let i=0;i<(+take||0);i++){const b=vbtn(/mulligan/i);if(b){b.click();await nap(500);await waitFor(rdy);await nap(900)}}const k=vbtn(/keep/i);if(k)k.click();await nap(600);await waitFor(()=>!/(^| )(ent|stg)( |$)/.test(document.documentElement.className)&&BUSY===0&&FLYN===0);await nap(1200);await until(()=>isMine()&&W()==='Priority',80)};
const BIGB='battlefield: 7x Forest, 6x Plains, 3x Grizzly Bears, 2x Llanowar Elves, 2x Savannah Lions, Serra Angel, Soul Warden, Wall of Omens, Elvish Visionary, Hill Giant, Sol Ring\n';
const CRS=['Grizzly Bears','Soul Warden','Elvish Visionary','Llanowar Elves','Serra Angel','Wall of Omens','Savannah Lions','Hill Giant','Air Elemental','Goblin Guide','Monastery Swiftspear','Archivist','Craw Wurm','Fog Bank','Memnite','Vampire Nighthawk','Elvish Mystic','Birds of Paradise','Shivan Dragon','Sengir Vampire','Prodigal Sorcerer','Mahamoti Djinn','Royal Assassin','Hypnotic Specter','Juggernaut','Ornithopter','Solemn Simulacrum','Mulldrifter','Baneslayer Angel','Tarmogoyf','Snapcaster Mage','Dark Confidant','Goblin Piker','Raging Goblin','Giant Spider','Wall of Wood','Merfolk Looter','Storm Crow','Gray Ogre','Scathe Zombies','Pearled Unicorn','Fugitive Wizard','Runeclaw Bear','Centaur Courser','Siege Mastodon','Bog Imp','Walking Corpse'],NCS=['Sol Ring','Mox Pearl','Mox Jet','Mana Vault','Arcane Signet','Mind Stone','Howling Mine','Lightning Greaves','Rhystic Study','Smothering Tithe','Sylvan Library','Glorious Anthem','Phyrexian Arena','Ghostly Prison'],LNDS='6x Forest, 5x Plains, 4x Island, 3x Swamp, 3x Mountain, 2x Wastes';
const crowd=(n,m,o,hand)=>'battlefield: '+[...CRS.slice(0,n),...NCS.slice(0,m),LNDS].join(', ')+'\nhand: '+(hand||'Forest')+(o?'\nopponent battlefield: '+[...CRS.slice(0,o),...NCS.slice(0,6),'7x Mountain'].join(', '):'');
const S=[
 ['Opening',[
  ['Opening hand',async()=>{await opening();await mull(false)}],
  ['Mulligan, then keep',async()=>{await opening();await mull(1)}],
  ['Mulligan twice, bottom a card',async()=>{await opening();await mull(2)}]]],
 ['Cards moving',[
  ['Draw 3',async()=>{await board('battlefield: 2x Island\nhand: Ancestral Recall, Island\nlibrary: Grizzly Bears, Counterspell, Island');await cast('Ancestral Recall');await target('me');await resolve()}],
  ['Mass draw (Wheel of Fortune)',async()=>{await board('battlefield: 3x Mountain\nhand: Wheel of Fortune, Shock, Mountain, Hill Giant\nopponent battlefield: 2x Forest');await cast('Wheel of Fortune');await resolve()}],
  ['Play a land',async()=>{await board('battlefield: 2x Forest, Grizzly Bears\nhand: Forest, Grizzly Bears, Giant Growth');await land('Forest');await idle()}],
  ['Cast a creature',async()=>{await board('battlefield: 3x Forest, Llanowar Elves\nhand: Grizzly Bears, Forest, Giant Growth');await cast('Grizzly Bears');await resolve()}],
  ['Crowded row: creature lands',async()=>{await board('battlefield: 4x Forest, Grizzly Bears, Llanowar Elves, Savannah Lions, Serra Angel, Soul Warden, Wall of Omens, Elvish Visionary, Hill Giant, Air Elemental, Goblin Guide, Monastery Swiftspear, Archivist, Craw Wurm, Fog Bank, Vampire Nighthawk, Elvish Mystic\nhand: Memnite, Isamaru, Hound of Konda, Forest, Plains');await cast('Memnite');await resolve();await land('Plains');await idle();await cast('Isamaru, Hound of Konda');await resolve()}],
  ['Big board: land and creature',async()=>{await board(BIGB+'hand: Forest, Grizzly Bears, Serra Angel, Plains\nopponent battlefield: 6x Mountain, 3x Hill Giant, 2x Goblin Guide');await land('Forest');await idle();await cast('Grizzly Bears');await resolve();await cast('Serra Angel');await resolve()}],
  ['Kill a creature (Lightning Bolt)',async()=>{await board('battlefield: 3x Mountain, Grizzly Bears\nhand: Lightning Bolt, Mountain\nopponent battlefield: Hill Giant, 2x Forest');await cast('Lightning Bolt');await target('Hill Giant');await resolve()}],
  ['Bounce to hand (Unsummon)',async()=>{await board('battlefield: 2x Island\nhand: Unsummon, Island\nopponent battlefield: Hill Giant, Grizzly Bears, 2x Forest');await cast('Unsummon');await target('Hill Giant');await resolve()}],
  ['Exile (Swords to Plowshares)',async()=>{await board('battlefield: 2x Plains\nhand: Swords to Plowshares\nopponent battlefield: Serra Angel, 2x Forest');await cast('Swords to Plowshares');await target('Serra Angel');await resolve()}],
  ['Mill 10',async()=>{await board('battlefield: Island, Swamp\nhand: Glimpse the Unthinkable\nopponent battlefield: 2x Forest');await cast('Glimpse the Unthinkable');await target('opp');await resolve()}],
  ['Discard 2 (Mind Rot)',async()=>{await board('battlefield: 3x Swamp\nhand: Mind Rot\nopponent hand: Hill Giant, Forest, Shock\nopponent battlefield: 2x Forest');await cast('Mind Rot');await target('opp');await resolve()}],
  ['Search and shuffle (Rampant Growth)',async()=>{await board('battlefield: 2x Forest\nhand: Rampant Growth');await cast('Rampant Growth');await resolve()}],
  ['Make tokens',async()=>{await board('battlefield: 3x Plains\nhand: Raise the Alarm, Lingering Souls');await cast('Lingering Souls');await resolve()}],
  ['Return from graveyard (Reanimate)',async()=>{await board('battlefield: Swamp\nhand: Reanimate\ngraveyard: Serra Angel, Grizzly Bears');await cast('Reanimate');await target('Serra Angel');await resolve()}],
  ['Board wipe (Wrath of God)',async()=>{await board('battlefield: 4x Plains, 2x Grizzly Bears, Savannah Lions, Serra Angel\nhand: Wrath of God\nopponent battlefield: 3x Hill Giant, 2x Goblin Guide, 3x Mountain');await cast('Wrath of God');await resolve()}]]],
 ['Big boards',[
  ['14 creatures: one row, overlapped',async()=>{await board(crowd(14,3,0))}],
  ['24 creatures: two rows',async()=>{await board(crowd(24,8,12))}],
  ['47 creatures, both sides full',async()=>{await board(crowd(47,14,30))}],
  ['47 creatures: turn the pages',async()=>{await board(crowd(47,14,30));await nap(1400);const r=()=>document.querySelector('.pgb.r:not([hidden])'),l=()=>document.querySelector('.pgb.l:not([hidden])');if(r()){r().click();await nap(1600)}if(l()){l().click();await nap(1200)}}],
  ['Paged board: pick attackers across pages',async()=>{await board(crowd(40,8,6));await until(()=>isMine()&&W()==='DeclareAttackers',60);await waitFor(()=>typeof RL!=='undefined'&&!!RL,8000);await nap(900);const pick=async n=>{const cs=[...document.querySelectorAll('#mFront>:not(.pgx)')].filter(e=>!(e.querySelector('.card')||e).classList.contains('atk')).slice(0,n);for(const e of cs){(e.querySelector('.card')||e).click();await nap(350)}};await pick(3);const r=document.querySelector('.pgb.r:not([hidden])');if(r){r.click();await nap(1200)}await pick(5);await nap(900);const b=document.getElementById('b1');if(b)b.click();await nap(1800)}],
  ['Tap every land on a big board',async()=>{await board(crowd(24,8,0));await nap(900);for(let i=0;i<40;i++){const o=opps()[0],c=o&&o.response.type==='exactChoices'&&cho().find(c=>code(c)==='tapLandForMana');if(!c)break;await pick(c);await nap(220)}}],
  ['Cast into a paged board',async()=>{await board(crowd(44,8,0,'Memnite, Forest'));await nap(800);await cast('Memnite');await resolve()}],
  ['Cast into a full board',async()=>{await board(crowd(30,8,0,'Memnite, Ornithopter, Forest'));await cast('Memnite');await resolve();await land('Forest');await idle();await cast('Ornithopter');await resolve()}],
  ['Attack with a full board',async()=>{await board(crowd(26,6,10));await attackAll()}]]],
 ['Combat',[
  ['Attack, no blockers',async()=>{await board('battlefield: 3x Forest, 2x Grizzly Bears, Serra Angel\nopponent battlefield: 2x Mountain');await pick(passChoice());await attackAll();await until(()=>settled()&&!/^(BeginCombat|Declare|CombatDamage|EndCombat)/.test(G.phase),40)}],
  ['Attack into blockers',async()=>{await board('battlefield: 3x Forest, 2x Grizzly Bears, Savannah Lions\nopponent battlefield: Hill Giant, Wall of Omens, Air Elemental, 2x Mountain');await pick(passChoice());await attackAll();await until(()=>settled()&&!/^(BeginCombat|Declare|CombatDamage|EndCombat)/.test(G.phase),40)}],
  ['Opponent attacks, you block',async()=>{await board('battlefield: 2x Forest, Wall of Omens, Hill Giant\nopponent battlefield: 3x Goblin Guide, Craw Wurm, 4x Mountain');await until(()=>isMine()&&W()==='DeclareBlockers',120);await blockFirst();await until(()=>G.active_player===ME&&settled(),120)}]]],
 ['The stack',[
  ['Three spells, then resolve',async()=>{await board('battlefield: 4x Mountain, Forest, Grizzly Bears\nhand: Shock, Shock, Giant Growth\nopponent battlefield: Hill Giant, Goblin Guide, 2x Forest');FC=true;await cast('Shock');await target('Goblin Guide');await cast('Shock');await target('opp');await cast('Giant Growth');await target('Grizzly Bears');await nap(900);FC=false;await resolve()}],
  ['Counter your own spell',async()=>{await board('battlefield: 2x Forest, 2x Island\nhand: Grizzly Bears, Counterspell');FC=true;await cast('Grizzly Bears');await cast('Counterspell');await target('Grizzly Bears');await nap(700);FC=false;await resolve()}],
  ['Storm (Grapeshot)',async()=>{await board('battlefield: 2x Mountain, Swamp\nhand: Dark Ritual, Memnite, Grapeshot\nopponent battlefield: Goblin Guide, 2x Forest');await cast('Memnite');await resolve();await cast('Dark Ritual');await resolve();await cast('Grapeshot');await target('opp');await until(settled,60)}],
  ['Enter trigger (Soul Warden)',async()=>{await board('battlefield: 2x Plains, Soul Warden\nhand: Savannah Lions, Memnite');await cast('Memnite');await resolve();await cast('Savannah Lions');await resolve()}]]]];

const st=document.createElement('style');st.textContent=`#pvp{position:fixed;right:10px;top:10px;z-index:99999;width:250px;max-height:calc(100vh - 20px);display:flex;flex-direction:column;border-radius:14px;background:rgba(12,10,20,.94);border:1px solid rgba(200,185,255,.22);box-shadow:0 18px 50px rgba(0,0,0,.6);font:13px/1.35 Inter,system-ui,sans-serif;color:#ece6ff}
#pvp.min{width:auto}#pvp.min .pvb,#pvp.min .pvs,#pvp.min .pvm{display:none}
#pvp header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;font-weight:700}
#pvp header button,#pvp .pvs button{appearance:none;border:1px solid rgba(233,228,255,.22);border-radius:999px;background:transparent;color:#e9e4ff;font:600 12px Inter,sans-serif;padding:5px 10px;cursor:pointer}
#pvp .pvs{display:flex;flex-wrap:wrap;gap:5px;padding:0 12px 8px}#pvp .pvs button[aria-pressed=true]{background:#efeaff;color:#14101f}
#pvp .pvm{margin:0 12px 8px;min-height:17px;color:#b9b0d6;font-size:12px}#pvp .pvm.bad{color:#ffb4a8}
#pvp .pvb{overflow:auto;padding:0 8px 10px}#pvp h3{margin:8px 4px 4px;font:700 10.5px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#a99fc4}
#pvp .pvb button{display:block;width:100%;text-align:left;appearance:none;border:0;border-radius:9px;background:rgba(255,255,255,.05);color:#ece6ff;font:500 13px Inter,sans-serif;padding:8px 10px;margin:0 0 3px;cursor:pointer}
#pvp .pvb button:hover{background:rgba(255,255,255,.12)}#pvp .pvb button.on{background:#3b2f66}#pvp .pvb button:disabled{opacity:.5;cursor:default}`;document.head.append(st);
const p=document.createElement('div');p.id='pvp';p.innerHTML='<header><span>Animation bench</span><button type="button" id="pvh">Hide</button></header><div class="pvs" role="group" aria-label="Speed"></div><div class="pvm" id="pvm">Pick an animation to play it on its own.</div><div class="pvb"></div>';document.body.append(p);
$('pvh').onclick=()=>{p.classList.toggle('min');$('pvh').textContent=p.classList.contains('min')?'Bench':'Hide'};
const sb=p.querySelector('.pvs');for(const f of [1,.5,.25,.1]){const b=document.createElement('button');b.type='button';b.textContent=f===1?'Full speed':f*100+'%';b.setAttribute('aria-pressed',f===1);b.onclick=()=>{PV.setSpeed(f);sb.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};sb.append(b)}
window.NT_MULL=true;{const b=document.createElement('button');b.type='button';b.textContent='New bottom: on';b.setAttribute('aria-pressed','true');b.onclick=()=>{window.NT_MULL=!window.NT_MULL;b.textContent='New bottom: '+(window.NT_MULL?'on':'off');b.setAttribute('aria-pressed',window.NT_MULL)};sb.append(b)}
window.NT_PEEK='near';{const b=document.createElement('button'),V=['near','dock','old'],T=['beside card','docked, bigger','old'];let i=0;b.type='button';b.textContent='Hover preview: beside card';b.onclick=()=>{i=(i+1)%3;window.NT_PEEK=V[i];document.documentElement.classList.toggle('pkbig',V[i]==='dock');b.textContent='Hover preview: '+T[i]};sb.append(b)}
window.NT_BIG=true;{const b=document.createElement('button');b.type='button';b.textContent='Big-board layout: on';b.setAttribute('aria-pressed','true');b.onclick=()=>{window.NT_BIG=!window.NT_BIG;b.textContent='Big-board layout: '+(window.NT_BIG?'on':'off');b.setAttribute('aria-pressed',window.NT_BIG);try{render()}catch(e){}};sb.append(b)}
window.NT_PACE=1;{const b=document.createElement('button'),V=[1,1.25,1.5,.8];let i=0;b.type='button';b.textContent='Pace: normal';b.onclick=()=>{i=(i+1)%V.length;window.NT_PACE=V[i];b.textContent='Pace: '+['normal','slower','slowest','quicker'][i]};sb.append(b)}
window.NT_HOLD=450;{const b=document.createElement('button');b.type='button';b.textContent='Stack hold: on';b.setAttribute('aria-pressed','true');b.onclick=()=>{window.NT_HOLD=window.NT_HOLD?0:450;b.textContent='Stack hold: '+(window.NT_HOLD?'on':'off');b.setAttribute('aria-pressed',!!window.NT_HOLD)};sb.append(b)}
window.NT_REST=true;{const b=document.createElement('button');b.type='button';b.textContent='Landing fix: on';b.setAttribute('aria-pressed','true');b.onclick=()=>{window.NT_REST=!window.NT_REST;b.textContent='Landing fix: '+(window.NT_REST?'on':'off');b.setAttribute('aria-pressed',window.NT_REST)};sb.append(b)}
const body=p.querySelector('.pvb'),msg=(t,bad)=>{$('pvm').textContent=t;$('pvm').classList.toggle('bad',!!bad)};let running=false;
async function run(name,fn,b){if(running)return;running=true;body.querySelectorAll('button').forEach(x=>{x.disabled=true;x.classList.toggle('on',x===b)});msg('Playing: '+name);
 try{FC=false;await fn();msg('Done: '+name+'. Tap it again to replay.')}catch(e){msg(name+': '+(e.message||e),true)}
 running=false;body.querySelectorAll('button').forEach(x=>x.disabled=false)}
for(const [g,list] of S){const h=document.createElement('h3');h.textContent=g;body.append(h);for(const [n,fn] of list){const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>run(n,fn,b);body.append(b)}}
try{SRV.on=false}catch(e){}
window.PVX={S,run,idle,until,act,target,auto,board,cast,land,resolve,BIGB};
if(ENG.failed)msg('The engine did not load here.',true);
})();
