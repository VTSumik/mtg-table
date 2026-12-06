const front=c=>(c?.type||'').split('//')[0];
const isLand=c=>/land/i.test(front(c));
/* Roles, read from the card's rules text. It's a best guess like any deck site's,
   so every card's roles can be switched on and off by hand (stored as e.roles). */
const ROLES=[
 {k:'ramp',n:'Ramp',c:'#7fc8a0'},{k:'draw',n:'Card draw',c:'#7ab0f0'},{k:'tutor',n:'Tutors',c:'#b9a8ff'},
 {k:'removal',n:'Spot removal',c:'#f08a7a'},{k:'wipe',n:'Board wipes',c:'#e0708a'},{k:'counter',n:'Counterspells',c:'#6fd0d8'},{k:'protect',n:'Protection',c:'#d8c070'}];
function guessRoles(c){const o=(c.oracle||'').toLowerCase(),r=new Set(),land=isLand(c);
 if(!land&&(/\badd \{|add (one|two|three|x) mana|adds? .* mana of any/.test(o)||/search your library for (a|up to \w+) (basic )?(land|forest|island|swamp|mountain|plains).*onto the battlefield|put (a|up to \w+) land cards? .*onto the battlefield/.test(o)||/untap all lands you control/.test(o)||(/create (a|an|\w+) treasure/.test(o)&&!/(its controller|that player|target opponent|each opponent) creates?/.test(o))||/costs? \{\d\} less to cast|cost \{\d\} less/.test(o)))r.add('ramp');
 if(/draws? (two|three|four|five|six|seven|x|\d+) cards|draws? cards equal|draw that many cards|reveal the top card of your library and put that card into your hand|pay \d+ life: exile the top card of your library|exile the top (two|three|four|five|x) cards of your library[^.]*\. (until|you may play)|(whenever|at the beginning).{0,80}draw a card|draw a card for each|exile the top card of your library[^.]*\. put that card into your hand/.test(o))r.add('draw');
 if(!land&&((/search your library for (a|an|up to \w+) (card|creature|instant|sorcery|artifact|enchantment|planeswalker|permanent|legendary|green|black|blue|red|white)/.test(o)&&!/search your library for (a|up to \w+) (basic )?land card/.test(o))||(/search your library (and\/or graveyard )?for an? (?!basic)/.test(o)&&!/basic land/.test(o)&&!/search your library (and\/or graveyard )?for an? (\w+ )?(forest|island|swamp|mountain|plains|gate|desert|land)( or (forest|island|swamp|mountain|plains|land))? card/.test(o))||(/instant|sorcery/i.test(c.type||'')&&/search your library for an? land card/.test(o))))r.add('tutor');
 if(/(destroy|exile) target|return target (creature|nonland|permanent|artifact|enchantment)[^.]*to its owner's hand|deals? \w+ damage to (any target|target creature|target planeswalker)|target (player|opponent) sacrifices|each opponent sacrifices|gets -\d+\/-\d+|counter target (activated|triggered)/.test(o)&&!/exile target card from a graveyard/.test(o))r.add('removal');
 if(!land&&(/(destroy|exile) all (other )?(creatures|nonland|permanents|artifacts|enchantments|planeswalkers|attacking|tapped|nontoken|non-\w+|\w+ creatures)|deals? (\w+|x) damage to each (other )?(creature|non\w+ creature)|(all|each) (other )?creatures? gets? -|(all|each) creatures? your opponents control gets? -|return (all|each) (other )?(nonland|creature|permanent)[^.]*to (their|its) owners?'?s? hands?|each player sacrifices (all|each)/.test(o)||(/^overload|\noverload/.test(o)&&r.has('removal'))))r.add('wipe');
 if(/counter target (spell|noncreature|creature spell|instant|sorcery)/.test(o))r.add('counter');
 if(/(hexproof|indestructible|phase out|protection from).{0,60}(you control|target)|can't be countered|(creatures|permanents) you control (gain|have) (hexproof|indestructible)/.test(o))r.add('protect');
 return[...r]}
const rolesOf=e=>e.roles||(e.card?guessRoles(e.card):[]);
function comb(n,k){if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r}
function atLeastOne(N,K,n){if(K<=0)return 0;if(n>=N)return 1;let p=1;for(let i=0;i<n;i++)p*=(N-K-i)/(N-i);return 1-Math.max(0,p)}
const inPlay=e=>e.section==='main'||e.section==='cmdr';
function ckey(n){return String(n||'').toLowerCase().split(' // ')[0].trim()}
/* ---------- bracket check: phase.rs's estimator, run in the page ----------
   Same card lists (phase data/bracket_lists.json) and the same floor rules as
   phase's crates/engine/src/game/bracket_estimate.rs, so the deck page doesn't
   have to download the whole engine. It starts at Bracket 2 and only raises:
     Game Changers 1+ -> 3, 4+ -> 4; mass land denial 1+ -> 4;
     a two-card infinite combo -> 3; one that can be assembled with 6 mana or less -> 4.
   Bracket 1 (theme) and 5 (competitive mindset) are only ever declared, never estimated. */
var PBL={"gc":["Drannith Magistrate","Enlightened Tutor","Farewell","Humility","Serra's Sanctum","Smothering Tithe","Teferi's Protection","Consecrated Sphinx","Cyclonic Rift","Force of Will","Fierce Guardianship","Gifts Ungiven","Intuition","Mystical Tutor","Narset, Parter of Veils","Rhystic Study","Thassa's Oracle","Ad Nauseam","Bolas's Citadel","Braids, Cabal Minion","Demonic Tutor","Imperial Seal","Necropotence","Opposition Agent","Orcish Bowmasters","Tergrid, God of Fright","Vampiric Tutor","Gamble","Jeska's Will","Underworld Breach","Crop Rotation","Biorhythm","Gaea's Cradle","Natural Order","Seedborn Muse","Survival of the Fittest","Worldly Tutor","Aura Shards","Coalition Victory","Grand Arbiter Augustin IV","Notion Thief","Ancient Tomb","Chrome Mox","Field of the Dead","Glacial Chasm","Grim Monolith","Lion's Eye Diamond","Mana Vault","Mishra's Workshop","Mox Diamond","Panoptic Mirror","The One Ring","The Tabernacle at Pendrell Vale"],"mld":["Armageddon","Back to Basics","Blood Moon","Cataclysm","Catastrophe","Contamination","Decree of Annihilation","Hokori, Dust Drinker","Jokulhaups","Magus of the Moon","Obliterate","Overburden","Ravages of War","Rising Waters","Ruination","Stasis","Static Orb","Sunder","Wildfire","Winter Orb"],"et":["Beacon of Tomorrows","Capture of Jingzhou","Final Fortune","Karn's Temporal Sundering","Last Chance","Nexus of Fate","Notorious Throng","Temporal Manipulation","Time Stretch","Time Warp","Walk the Aeons"],"v":"2026-02-09-wotc"};
var PBLN={gc:new Set(PBL.gc.map(ckey)),mld:new Set(PBL.mld.map(ckey)),et:new Set(PBL.et.map(ckey))};
async function phaseBracket(){const inDeck=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card),names=new Set(inDeck.map(e=>ckey(e.card.name))),cmdr=new Set(inDeck.filter(e=>e.section==='cmdr').map(e=>ckey(e.card.name)));
 const pick=k=>inDeck.filter(e=>PBLN[k].has(ckey(e.card.name))||(k==='gc'&&e.card.gc)).map(e=>e.card.name);
 const gc=[...new Set(pick('gc'))],mld=pick('mld'),et=pick('et');let two=[],early=[],comboErr=null;
 try{const d=CB||(typeof loadCombosDeck==='function'?await loadCombosDeck():null);if(!d)throw new Error('combo list unavailable');for(const c of d.combos){if(c[1].length!==2||c[4].length)continue;const ns=c[1].map(k=>d.cards[k]);
   if(!ns.every((n,j)=>names.has(ckey(n))&&(!(c[2]&(1<<j))||cmdr.has(ckey(n)))))continue;
   const m={names:ns,need:c[7],what:c[3].map(i=>d.feats[i]).join(', '),id:c[0]};(c[7]&&c[7]<=6?early:two).push(m)}}catch(e){comboErr=e.message||'combo list unavailable'}
 const why=[];let tier=2;const up=(t,r)=>{why.push({t,r});if(t>tier)tier=t};
 if(gc.length>=4)up(4,{k:'Game Changers',n:gc.length,cards:gc,line:'Brackets 4 and 5 allow unlimited Game Changers; Bracket 3 allows up to three.'});
 else if(gc.length)up(3,{k:'Game Changers',n:gc.length,cards:gc,line:'Brackets 1 and 2 exclude Game Changers; Bracket 3 allows up to three.'});
 if(mld.length)up(4,{k:'Mass land denial',n:mld.length,cards:mld,line:'Not expected anywhere in Brackets 1–3.'});
 if(early.length)up(4,{k:'Early two-card combos',n:early.length,combos:early,line:'Bracket 3 allows no two-card infinite combos that can come together cheaply in about the first six turns (6 mana or less).'});
 if(two.length)up(3,{k:'Two-card combos',n:two.length,combos:two,line:'Brackets 1 and 2 allow no intentional two-card infinite combos.'});
 if(et.length)why.push({t:2,r:{k:'Extra-turn cards',n:et.length,cards:et,line:'Bracket 1 allows none; Brackets 2–3 allow a few, not chained. No number is published, so this only notes them.'}});
 return{tier,why,comboErr}}
function isFetch(c){return isLand(c)&&!(c.prod||[]).length&&/search your library for/i.test(c.oracle||'')}
function cmdrNeeds(){const cm=deck.cards.filter(e=>e.section==='cmdr'&&e.card).map(e=>e.card);if(!cm.length)return null;
 const c=cm.reduce((a,b)=>a.cmc<=b.cmc?a:b),need=new Set((c.mc||'').match(/\{[WUBRG]\}/g)?.map(x=>x[1])||[]);return{mv:c.cmc,need,name:c.name.split(',')[0]}}
function handFacts(hand,lib){const guide=c=>/exile .{0,40}from your hand: add/i.test(c.oracle||''),cmdOnly=c=>/only to cast your commander/i.test(c.oracle||'');
 const lands=hand.filter(c=>isLand(c)),accel=hand.filter(c=>!isLand(c)&&(c.prod||[]).length&&(c.cmc<=2||guide(c)));
 const cols=new Set();for(const c of lands){(c.prod||[]).forEach(x=>cols.add(x));
  if(isFetch(c)){const o=c.oracle||'',basic=/basic land/i.test(o),types=['Plains','Island','Swamp','Mountain','Forest'].filter(t=>o.includes(t));
   for(const l of lib)if(isLand(l)&&(basic?/basic/i.test(l.type):types.some(t=>l.type.includes(t))))(l.prod||[]).forEach(x=>cols.add(x))}}
 accel.forEach(c=>(c.prod||[]).forEach(x=>cols.add(x)));
 const cn0=cmdrNeeds(),lotus=accel.filter(cmdOnly).length,lotusVal=cn0?Math.max(1,cn0.mv-cn0.need.size+1):1;
 const n0=accel.filter(c=>(c.cmc===0||guide(c))&&!cmdOnly(c)).length+lotus*lotusVal,n1=accel.filter(c=>c.cmc===1&&!guide(c)).length,n2=accel.filter(c=>c.cmc===2&&!guide(c)).length,L=lands.length;
 const t1=Math.min(L,1)+n0,t2=Math.min(L,2)+n0+Math.min(n1,t1)+(t1-Math.min(n1,t1)>=2?Math.min(n2,1):0);
 const cn=cmdrNeeds(),hasCols=[...(cn?.need||[])].every(x=>cols.has(x)),cmdrT1=!!cn&&t1>=cn.mv&&hasCols,cmdrT2=!!cn&&(cmdrT1||t2>=cn.mv&&hasCols);
 const big=hand.some(c=>/creature/i.test(front(c))&&c.cmc>=4),tut=hand.some(c=>rolesOf({card:c}).includes('tutor'));
 const t3=Math.min(L,3)+accel.filter(c=>!cmdOnly(c)).length+(cmdrT2?1:0),follow=hand.some(c=>/creature/i.test(front(c))&&c.cmc>=4&&c.cmc<=t3);
 return{follow,t3,cmdrT1,src:L+accel.length,lands:L,accel:accel.length>0,cmdrT2,go:big||tut,big,tut,interact:hand.some(c=>{const r=rolesOf({card:c});return r.includes('counter')||r.includes('removal')||r.includes('protect')})}}
function libCards(){const a=[];for(const e of deck.cards)if(e.section==='main'&&e.card)for(let k=0;k<e.qty;k++)a.push(e.card);return a}
function dealSeven(){const lib=libCards();for(let k=lib.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[lib[k],lib[j]]=[lib[j],lib[k]]}return{hand:lib.slice(0,7),rest:lib.slice(7)}}
function ruleKeeps(r,f){return (!r.follow||f.follow)&&f.src>=r.t&&(!r.accel||f.accel)&&(!r.cmdr||f.cmdrT2)&&(!r.go||f.go)&&(!r.lands||f.lands>=r.lands)}
function fitRule(samples){let best=null;const rnd=[];for(let k=0;k<600;k++){const{hand,rest}=dealSeven();rnd.push(handFacts(hand,rest))}
 for(let t=2;t<=7;t++)for(let m=0;m<32;m++)for(const lands of[0,1,2]){if((m&16)&&(m&4))continue;const r={t,accel:!!(m&1),cmdr:!!(m&2),go:!!(m&4),follow:!!(m&16),lands:(m&8)?lands:0};if(!(m&8)&&lands)continue;
  const agree=samples.filter(s=>ruleKeeps(r,s.f)===s.keep).length,rate=rnd.filter(f=>ruleKeeps(r,f)).length/rnd.length;
  if(!best||agree>best.agree||(agree===best.agree&&rate<best.rate))best={...r,agree,rate}}
 return best}
/* ---------- speed simulator ----------
   Plays the opening turns many times. It's a goldfish (no opponents): it shuffles, draws seven,
   mulligans with the rule the trainer learned (London mulligan, first one free), then plays
   turns 1-6. It knows lands, fetches, dorks (summoning sick), fast mana (Petal, Moxen, Sol Ring,
   Jeweled Lotus, Spirit Guides), Gaea's Cradle and land auras like Utopia Sprawl.
   For the commander it models a Helga-style mana ability: tap for mana equal to its power, only
   for creature spells of mana value 4+; casting one of those draws a card and adds a +1/+1 counter.
   Untappers re-use that mana: Intruder Alarm (every creature entering untaps all creatures),
   Chakram Retriever (second spell each turn), Minamo (untap a legendary), and Kinnan adds one each
   time a nonland permanent taps for mana. Creature tutors find the next 4-drop or combo piece.
   Creatures that untap lands when they enter (Peregrine Drake, Palinchron) give that mana back, and
   Gaea's Cradle counts creatures as they arrive. Two- and three-card combos from Commander Spellbook
   count once every piece is on the battlefield. */
function simCard(c){const o=c.oracle||'',fr=front(c),n=c.name||'';
 const rit=(/instant|sorcery/i.test(fr)&&(o.match(/add ((\{[wubrgc]\})+)/i)||[])[1]?.match(/\{/g)?.length)||(/discard your hand, sacrifice[^:]*: add three/i.test(o)?3:0);
 return{c,name:n,land:isLand(c),cre:/creature/i.test(fr),cmc:c.cmc||0,cols:rit?[]:c.prod||[],rit,
  guide:/exile .{0,40}from your hand: add/i.test(o),cmdOnly:/only to cast your commander/i.test(o),
  petal:/sacrifice[^.]{0,40}: add/i.test(o)&&!/creature/i.test(fr)&&!isLand(c),
  fetch:isFetch(c),cradle:/for each creature you control/i.test(o)&&isLand(c),
  aura:/enchant land/i.test(o)&&/additional|adds? an additional/i.test(o),
  diamond:/discard a land card instead/i.test(o),chrome:/imprint/i.test(o)&&/mox/i.test(n),
  twoMana:/add \{c\}\{c\}/i.test(o),
  alarm:/whenever a creature enters.{0,40}untap all creatures/i.test(o),
  chakram:/whenever you cast (a|your second) spell.{0,30}untap target creature/i.test(o),chakEvery:/whenever you cast a spell during your turn/i.test(o),
  bouncer:/(return (up to one )?target (nonland )?(spell or )?permanent( you control)? to its owner's hand|return a nonland permanent you control to its owner's hand)/i.test(o),
  minamo:/untap target legendary permanent/i.test(o),
  kinnan:/tap a nonland permanent for mana, add one additional/i.test(o),
  tutH:/search your library for an? (green )?creature card/i.test(o)&&/(into your hand|on top)/i.test(o)&&!/onto the battlefield/i.test(o),
  tutTop:/search your library for an? .{0,20}creature card/i.test(o)&&/on top/i.test(o),
  tutB:/search your library for an? (green )?creature card with (mana value|converted mana cost) x or less/i.test(o)&&/onto the battlefield/i.test(o),
  pact:/pay .{0,30} or you lose the game/i.test(o),
  spell:/instant|sorcery/i.test(fr),tut:tutInfo(c),dig:digInfo(c),
  untapLands:(()=>{const m=o.match(/enters.{0,40}untap up to (\w+) lands/i);if(!m)return 0;return +m[1]||{one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8}[m[1].toLowerCase()]||0})()}}
/* any tutor: where the card goes, what it can find, and extra mana to use it (Wishclaw-style activations) */
function tutInfo(c){const o=(c.oracle||'').toLowerCase().replace(/\n/g,' ');const m=o.match(/search your library (?:and\/or graveyard )?for (?:an?|up to one) ([^.]*?)card/);if(!m||isLand(c))return null;
 const w=m[1];if(/\b(land|forest|island|swamp|mountain|plains|basic)\b/.test(w))return null;
 const f=/creature/.test(w)?'cre':/instant or sorcery|instant|sorcery/.test(w)?'spell':/artifact or enchantment/.test(w)?'artench':/artifact/.test(w)?'art':/enchantment/.test(w)?'ench':'any';
 const tail=o.slice(o.indexOf(m[0]));const dest=/onto the battlefield/.test(tail.slice(0,160))?'bf':/on top|top of your library/.test(tail.slice(0,160))?'top':'hand';
 const act=o.match(/^\{(\d)\}[^:]*\{t\}[^:]*: search your library/);return{f,dest,extra:act?+act[1]:0,pact:/pay .{0,30} or you lose the game/.test(o)}}
const tutFits=(t,x)=>t.f==='any'||(t.f==='cre'&&x.cre)||(t.f==='spell'&&x.spell)||(t.f==='art'&&/artifact/i.test(front(x.c)))||(t.f==='ench'&&/enchantment/i.test(front(x.c)))||(t.f==='artench'&&/artifact|enchantment/i.test(front(x.c)));
/* big card draw the simulator plays: wheels, Ad Nauseam, Necropotence-style, pay-life draws */
function digInfo(c){const o=(c.oracle||'').toLowerCase();
 if(/discards? (their|his or her|your) hand.{0,60}draws? (seven|cards equal)|draws? seven cards/.test(o))return{n:7,wheel:true};
 if(/reveal the top card of your library and put that card into your hand.{0,120}repeat/.test(o))return{n:99,naus:true};
 if(/pay \d+ life: exile the top card of your library|pay any amount of life.{0,40}draw that many/.test(o))return{n:6};
 if(/draws? (three|four|five) cards/.test(o))return{n:({three:3,four:4,five:5})[o.match(/draws? (three|four|five) cards/)[1]]};
 return null}
/* life you'd spend on Ad Nauseam from 40, stopping around 10 */
const NAUS_LIFE=30;
function simDeck(){const cm=deck.cards.find(e=>e.section==='cmdr'&&e.card)?.card,lib=[];for(const c of libCards())lib.push(simCard(c));
 if(!cm)return null;const pips=(cm.mc||'').match(/\{([WUBRG])\}/g)?.map(x=>x[1])||[];const o=cm.oracle||'';
 const helga=/add x mana .{0,60}where x is .{0,40}power/i.test(o),grows=/\+1\/\+1 counter/i.test(o)&&/mana value 4 or greater/i.test(o);
 const cz=deck.cards.filter(e=>e.section==='cmdr'&&e.card&&e.card!==cm).map(e=>({...simCard(e.card),cz:true}));
 return{lib,cz,cmdr:{c:cm,cmc:cm.cmc,pips,generic:Math.max(0,cm.cmc-pips.length),power:+(cm.power||cm.pow||1)||1,helga,grows},combos:simCombos()}}
function simCombos(){const d=CB;if(!d)return[];const names=new Set(deck.cards.filter(inPlay).map(e=>ckey(e.card?.name||e.asked)));const out=[];
 for(const c of d.combos){const ns=c[1].map(k=>ckey(d.cards[k]));if(ns.length<=3&&!c[4].length&&ns.every(n=>names.has(n)))out.push(ns)}return out}
const shuffle=a=>{for(let k=a.length-1;k>0;k--){const j=Math.random()*(k+1)|0;[a[k],a[j]]=[a[j],a[k]]}return a};
function simRule(){const M=deck.mull||[],byName=new Map(libCards().map(c=>[c.name,c]));
 const samples=M.map(s=>{const h=s.h.map(n=>byName.get(n)).filter(Boolean);return h.length===7?{f:handFacts(h,libCards()),keep:s.v!=='mull'}:null}).filter(Boolean);
 const cn=cmdrNeeds(),br=deck.bracket||deckBracketGuess(),r=samples.length>=6?fitRule(samples):br>=4?{t:3,accel:false,cmdr:!!cn&&cn.mv<=3,go:false,follow:false,lands:1}:{t:3,accel:false,cmdr:false,go:false,follow:false,lands:2};
 return{r,keep:f=>(!r.follow||f.follow)&&f.src>=r.t&&(!r.accel||f.accel)&&(!r.cmdr||f.cmdrT2)&&(!r.go||f.go)&&(!r.lands||f.lands>=r.lands||(f.lands>=1&&f.accel))}}
function bottomScore(x,hand){const lands=hand.filter(h=>h.land).length;if(x.land)return lands>3?10:-5;if(x.cols.length&&x.cmc<=2)return-8;if(x.cre&&x.cmc>=4)return x.cmc>6?4:-3;return x.cmc}
function openHand(D,keep){let lib=shuffle(D.lib.slice()),mull=0;
 for(;;){const hand=lib.slice(0,7),rest=lib.slice(7),f=handFacts(hand.map(h=>h.c),rest.map(h=>h.c));
  if(mull>=3||keep(f)||(mull>=1&&f.cmdrT2&&f.src>=3)||(mull>=2&&(f.cmdrT2||f.src>=3))){const bottom=Math.max(0,mull-1),h=hand.slice();for(let k=0;k<bottom;k++){h.sort((a,b)=>bottomScore(b,h)-bottomScore(a,h));rest.push(h.shift())}return{hand:h,lib:rest,mull,f}}
  mull++;lib=shuffle(D.lib.slice())}}
function fetchTarget(f,lib,need){const o=f.c.oracle||'',basic=/basic land/i.test(o),types=['Plains','Island','Swamp','Mountain','Forest'].filter(t=>o.includes(t));
 let best=null,bs=-Infinity;for(const l of lib)if(l.land&&(basic?/basic/i.test(l.c.type):types.some(t=>l.c.type.includes(t)))){const sc=l.cols.filter(x=>need.has(x)).length*3+l.cols.length;if(sc>bs){bs=sc;best=l}}return best}
// one game; returns the turn of each milestone, mana per turn, and how much is left in the tank
function playOut(D,hand,lib,onPlay,turns=6){hand=hand.slice().concat(D.cz||[]);lib=lib.slice();const bf=[],C=D.cmdr,out={cmdr:0,follow:0,combo:0,naus:0,big:0,mana:[],hand:[],power:[]};
 const H={out:false,sick:true,used:false,power:C.power},has=f=>bf.some(p=>p[f]),kinnan=()=>has('kinnan')?1:0;
 const draw=()=>{if(lib.length)hand.push(lib.shift())};
 for(let T=1;T<=turns;T++){if(!(onPlay&&T===1))draw();bf.forEach(p=>{p.sick=false;p.used=false});if(H.out){H.sick=false;H.used=false}
  let pool=0,spells=0,bigs=0,made=0,float=0;const FLOAT={float:1};const need=new Set(H.out?[]:C.pips);
  const lands=hand.filter(h=>h.land);if(lands.length){let best=lands[0],bs=-Infinity;for(const l of lands){let cols=l.cols;if(l.fetch){const t=fetchTarget(l,lib,need);cols=t?t.cols:[]}
    const sc=cols.filter(x=>need.has(x)).length*3+cols.length+(l.cradle?(bf.filter(p=>p.cre).length>1?2:-2):0)+(l.minamo&&H.out?2:0);if(sc>bs){bs=sc;best=l}}
   hand.splice(hand.indexOf(best),1);let L=best;if(best.fetch){const t=fetchTarget(best,lib,need);if(t){lib.splice(lib.indexOf(t),1);L=t}else L=null}if(L)bf.push({...L,sick:false,used:false})}
  const srcs=()=>{const s=[];const creN=bf.filter(p=>p.cre).length+(H.out?1:0);
   for(const p of bf){if(p.used)continue;if(p.land){if(p.cradle){for(let k=0;k<creN;k++)s.push({p,cols:['G']})}else if(!p.minamo||!H.out)s.push({p,cols:p.cols.length?p.cols:['C']});if(p.aura)s.push({p,cols:['W','U','B','R','G'],aura:1})}
    else if(p.cols.length&&!(p.cre&&p.sick)){s.push({p,cols:p.cols});if(p.twoMana)s.push({p,cols:['C']});if(kinnan())s.push({p,cols:['C'],kin:1})}}
   for(const h of hand)if(h.guide)s.push({p:h,cols:h.cols.length?h.cols:['G'],hand:1});for(let k=0;k<float;k++)s.unshift({p:FLOAT,cols:['C']});return s};
  const payNow=(pips,generic,forCmdr)=>{const all=srcs(),t=payFor(all,pips,generic,forCmdr);if(!t)return false;
   const tapped=new Set(t.filter(x=>x.p!==FLOAT&&!x.hand&&!x.aura&&!x.kin).map(x=>x.p));float-=t.filter(x=>x.p===FLOAT).length;
   for(const p of tapped)float+=all.filter(x=>x.p===p&&!t.includes(x)&&!x.aura).length;spend(t.filter(x=>x.p!==FLOAT),bf,hand);return true};
  for(const h of hand.slice())if(!h.land&&h.cmc===0&&h.cols.length){if(h.diamond){const dl=hand.find(x=>x.land&&x!==h);if(!dl)continue;hand.splice(hand.indexOf(dl),1)}
    if(h.chrome){const im=hand.find(x=>!x.land&&x!==h&&x.cmc>0&&!x.cols.length);if(!im)continue;hand.splice(hand.indexOf(im),1)}
    hand.splice(hand.indexOf(h),1);bf.push({...h,sick:false,used:false})}
  const units=()=>srcs().filter(x=>!x.p.cmdOnly).length;
  // Helga's own mana: power (+1 with Kinnan), only for creature spells with mana value 4+
  const tapHelga=()=>{if(!C.helga||!H.out||H.sick||H.used)return false;H.used=true;const m=H.power+kinnan();pool+=m;made+=m;return true};
  const untapAfter=(enteredCreature)=>{if(enteredCreature&&has('alarm')){H.used=false;bf.forEach(p=>{if(p.cre)p.used=false})}
   if(bf.some(p=>p.chakEvery)||(spells===2&&has('chakram')))H.used=false};
  const minamo=()=>{const m=bf.find(p=>p.minamo&&!p.used);if(!m||!H.out||!H.used)return false;if(!payNow(['U'],0,false))return false;m.used=true;H.used=false;return true};
  const enter=(h,cast)=>{bf.push({...h,sick:true,used:false});if(cast)spells++;
   if(h.untapLands){let n=h.untapLands;for(const p of bf)if(n>0&&p.land&&p.used){p.used=false;n--}}
   if(h.cre&&h.cmc>=4&&cast&&H.out&&C.grows){H.power++;draw();bigs++;if(!out.follow)out.follow=T}
   untapAfter(h.cre);checkCombo()};
  const checkCombo=()=>{if(out.combo)return;if(C.helga&&H.out&&(has('alarm')||bf.some(p=>p.chakEvery))&&[...bf,...hand].some(x=>x.bouncer&&x.cre&&x.cmc>=4&&x.cmc<=H.power+kinnan())){out.combo=T;return}const on=new Set(bf.map(p=>ckey(p.name)));if(H.out)on.add(ckey(C.c.name));if(D.combos.some(c=>c.every(n=>on.has(n))))out.combo=T};
  out.mana[T]=units()+bf.filter(p=>p.cmdOnly&&!p.used).length*3+hand.filter(h=>h.rit).reduce((g,h)=>g+Math.max(0,h.rit-h.cmc),0);
  /* combo planner: can a combo be finished this turn from the battlefield, hand and tutors in hand?
     Counts total mana only, not colours, so it reads a little optimistic. */
  const avail=()=>units()+pool+float;
  const ritGain=skip=>{let m=avail(),g=0;for(const h of hand.filter(h=>h.rit&&!skip.includes(ckey(h.name))).sort((a,b)=>a.cmc-b.cmc))if(m+g>=h.cmc&&h.rit>h.cmc)g+=h.rit-h.cmc;return g};
  const tryCombo=()=>{if(out.combo)return true;const onBf=new Set(bf.map(p=>ckey(p.name)));if(H.out)onBf.add(ckey(C.c.name));
   for(const cb of D.combos){let cost=0,used=new Set(),ok=true;
    for(const k of cb){if(onBf.has(k))continue;if(k===ckey(C.c.name)){cost+=C.cmc;continue}
     const h=hand.find(x=>ckey(x.name)===k);if(h){cost+=h.cmc;continue}
     const x=lib.find(y=>ckey(y.name)===k);if(!x){ok=false;break}
     const t=hand.find(y=>y.tut&&!used.has(y)&&y.tut.dest!=='top'&&!cb.includes(ckey(y.name))&&tutFits(y.tut,x));if(!t){ok=false;break}
     used.add(t);cost+=(t.tut.pact?0:t.cmc)+t.tut.extra+(t.tut.dest==='bf'?0:x.cmc)}
    if(ok&&cost<=avail()+ritGain(cb)){out.combo=T;return true}}return false};
  const setUp=()=>{if(out.combo||!D.combos.length)return false;const left=avail();
   for(const cb of D.combos){const miss=cb.filter(k=>!bf.some(p=>ckey(p.name)===k)&&!hand.some(h=>ckey(h.name)===k)&&!(k===ckey(C.c.name)));if(miss.length!==1)continue;
    const x=lib.find(y=>ckey(y.name)===miss[0]);if(!x)continue;const t=hand.find(y=>y.tut&&tutFits(y.tut,x)&&(y.tut.pact?0:y.cmc)+y.tut.extra<=left);if(!t)continue;
    if(!payNow([],(t.tut.pact?0:t.cmc)+t.tut.extra,false))continue;hand.splice(hand.indexOf(t),1);spells++;lib.splice(lib.indexOf(x),1);if(t.tut.dest==='top')lib.unshift(x);else hand.push(x);return true}
   /* nothing one piece away: go get Ad Nauseam if it can be cast now, or set it up for next turn */
   const nx=!hand.some(h=>h.dig?.naus)&&lib.find(y=>y.dig?.naus);if(nx){const t=hand.find(y=>y.tut&&tutFits(y.tut,nx)&&(y.tut.dest==='top'?(y.tut.pact?0:y.cmc)+y.tut.extra<=left:(y.tut.pact?0:y.cmc)+y.tut.extra+nx.cmc<=left+ritGain([])));
    if(t&&payNow([],(t.tut.pact?0:t.cmc)+t.tut.extra,false)){hand.splice(hand.indexOf(t),1);spells++;lib.splice(lib.indexOf(nx),1);if(t.tut.dest==='top')lib.unshift(nx);else hand.push(nx);return true}}
   return false};
  const digNow=()=>{const d=hand.filter(h=>h.dig&&!h.cz).sort((a,b)=>b.dig.n-a.dig.n)[0];if(!d||!payNow([],d.cmc,false))return false;hand.splice(hand.indexOf(d),1);spells++;
   if(d.dig.wheel){for(const h of hand.filter(h=>!h.cz)){hand.splice(hand.indexOf(h),1)}}
   if(d.dig.naus){let left=NAUS_LIFE;while(lib.length&&lib[0].cmc<=left){left-=lib[0].cmc;draw()}out.naus=T;
    /* free mana it found goes straight down so the combo check can use it this turn */
    for(const h of hand.slice())if(!h.land&&h.cmc===0&&h.cols.length&&!h.diamond&&!h.chrome&&!h.cz){hand.splice(hand.indexOf(h),1);bf.push({...h,sick:false,used:false})}}
   else for(let k=0;k<d.dig.n;k++)draw();if(!d.spell&&!d.cre)bf.push({...d,sick:false,used:true});return true};
  if(!H.out){if(payNow(C.pips,C.generic,true)){H.out=true;H.sick=true;spells++;out.cmdr=T;untapAfter(true);checkCombo()}}
  // main loop: cast what helps most, use tutors when there's nothing good to cast
  for(let pass=0;pass<40;pass++){let did=false;if(tryCombo())break;
   const castBig=h=>{let needM=h.cmc;if(pool<needM&&!tapHelga())minamo()&&tapHelga();const fromPool=Math.min(pool,needM);if(!payNow([],needM-fromPool,false))return false;pool-=fromPool;hand.splice(hand.indexOf(h),1);enter(h,true);return true};
   const castOther=h=>{if(!payNow([],h.cmc,false))return false;hand.splice(hand.indexOf(h),1);enter(h,true);return true};
   const piece=h=>D.combos.some(c=>c.includes(ckey(h.name)));
   const bigs_=hand.filter(h=>h.cre&&h.cmc>=4).sort((a,b)=>(piece(b)?1:0)-(piece(a)?1:0)||(b.untapLands-a.untapLands)||a.cmc-b.cmc);
   if(H.out){const eng=hand.find(h=>(h.alarm||h.kinnan)&&!(h.cre&&h.cmc>=4));if(eng&&castOther(eng)){continue}}
   if(H.out)for(const h of bigs_){if(castBig(h)){did=true;break}}
   if(did)continue;
   const rest=hand.filter(h=>!h.land&&!h.guide&&!h.tutH&&!h.tutB&&(h.cols.length||(piece(h)&&!h.spell)||h.alarm||h.chakram||h.kinnan)&&!(h.cre&&h.cmc>=4)).sort((a,b)=>(piece(b)||b.alarm?1:0)-(piece(a)||a.alarm?1:0)||a.cmc-b.cmc);
   for(const h of rest){if(castOther(h)){did=true;break}}
   if(did)continue;
   if(!H.out)for(const h of bigs_)if(castOther(h)){did=true;break}
   if(did)continue;
   // tutors: to hand when there's mana to cast what they find, to the battlefield for combo pieces and untappers
   const tut=hand.find(h=>h.tutH||h.tutB);if(tut&&H.out){const left=units()+(pool)+float+(H.used||H.sick?0:H.power+kinnan());
    const want=x=>x.cre&&(D.combos.some(c=>c.includes(ckey(x.name))&&c.some(n=>n!==ckey(x.name)&&(bf.some(p=>ckey(p.name)===n)||hand.some(q=>ckey(q.name)===n))))?100:0)+(x.alarm||x.chakram||x.kinnan?40:0)+(x.untapLands?10+x.untapLands:0)+(x.cmc>=4?20+x.cmc:0);
    let target=null,ts=0;for(const x of lib){if(!x.cre)continue;const cost=tut.tutB?tut.cmc+x.cmc:tut.cmc+(tut.tutTop?0:x.cmc);if(cost>left)continue;const sc=want(x);if(sc>ts){ts=sc;target=x}}
    if(target){const base=tut.pact?0:tut.cmc;if(payNow([],base,false)){hand.splice(hand.indexOf(tut),1);spells++;untapAfter(false);lib.splice(lib.indexOf(target),1);
      if(tut.tutB){if(payNow([],target.cmc,false))enter(target,false);else hand.push(target)}
      else if(tut.tutTop)lib.unshift(target);else hand.push(target);did=true}}}
   if(!did&&(setUp()||digNow()))did=true;
   if(!did)break}
  // engine online: the turn the game starts getting away from the table
  const cre=bf.filter(p=>p.cre).length;if(!out.big&&(bigs>=3||(H.out&&(has('alarm')||has('chakram'))&&cre>=3)||(T>1&&out.mana[T]>=6&&out.mana[T]>=2*(out.mana[T-1]||1))||out.combo===T||made+units()>=10))out.big=T;
  out.hand[T]=hand.filter(h=>!h.cz).length;out.power[T]=H.out?H.power:0}
 return out}
function payFor(srcs,pips,generic,forCmdr){const pool=srcs.filter(s=>forCmdr||!s.p.cmdOnly);const used=new Set(),take=[];
 const lotus=forCmdr?pool.filter(s=>s.p.cmdOnly):[];
 // coloured pips: find a real matching (each pip its own source), trying the least flexible sources first
 const cand=pips.map(col=>pool.filter(s=>!s.p.cmdOnly&&s.cols.includes(col)).sort((x,y)=>x.cols.length-y.cols.length).concat(lotus.slice(0,1)));
 const order=pips.map((_,k)=>k).sort((x,y)=>cand[x].length-cand[y].length),pick=new Array(pips.length);
 const dfs=i=>{if(i===order.length)return true;const k=order[i];for(const s of cand[k]){if(used.has(s))continue;used.add(s);pick[k]=s;if(dfs(i+1))return true;used.delete(s)}return false};
 if(!dfs(0))return null;take.push(...pick);
 let need=generic;const lot=lotus.find(s=>used.has(s));if(lot)need=Math.max(0,need-2);
 for(const s of pool){if(need<=0)break;if(used.has(s))continue;if(s.p.cmdOnly){if(!forCmdr)continue;used.add(s);take.push(s);need-=3;continue}used.add(s);take.push(s);need--}
 return need<=0?take:null}
function spend(take,bf,hand){for(const s of take){if(s.hand){const k=hand.indexOf(s.p);if(k>=0)hand.splice(k,1);continue}
  if(s.aura||s.kin)continue;s.p.used=true;if(s.p.petal||s.p.cmdOnly){const k=bf.indexOf(s.p);if(k>=0)bf.splice(k,1)}}}
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const freeSpell=c=>{const o=c.oracle||'';return c.cmc===0||/rather than pay this spell's mana cost|without paying its mana cost/i.test(o)||/or you lose the game/i.test(o)};
const staxCard=c=>{const o=c.oracle||'';return !/untap all/i.test(o)&&/(can't cast more than one|each player can't|your opponents can't|spells? (your opponents cast )?costs? \{?\d\}? more|don't untap)/i.test(o)};
// cards that only protect your own spells, tutors, and lands without a channel answer aren't interaction
const stopsOthers=c=>/(counter target|exile (any number of )?target spells?|target (creature |noncreature )?spell.{0,60}(top|bottom) of|deals damage .{0,40}to (up to one )?(other )?target creature|(destroy|exile) target (artifact|creature|enchantment|permanent|nonland|planeswalker)|return (up to one )?target (nonland )?(spell or )?(creature|permanent)(?! you control).{0,30}to its owner's hand|split second)/i.test(c.oracle||'');
const onlyMine=c=>{const t=(c.oracle||'').match(/target [^.,;]*/gi);return !!t&&t.every(x=>/you control/i.test(x))&&!/counter target|opponent|each player/i.test(c.oracle||'')};
const notInteraction=e=>{const c=e.card,o=c.oracle||'',r=rolesOf(e);if(onlyMine(c))return true;if(isLand(c))return !/channel/i.test(o);if(r.includes('tutor'))return true;const tg=o.match(/target [^.,;]*/gi)||[];if(tg.length&&tg.every(x=>/you control|you own/i.test(x))&&!r.includes('counter')&&!staxCard(c))return true;if(/(this spell|that spell|it) can't be countered/i.test(o)&&!/counter target/i.test(o)&&!r.includes('removal'))return true;return false};
/* ---------- the score itself ----------
   Reads the global `deck` (and `CB`, Commander Spellbook's list, if loaded). tick() lets a
   page stay responsive during the simulated games. Returns {P, power, rec, floor}. */
async function scoreDeck({tick=null,N=1500,cal=null}={}){
 const D=simDeck(),inD=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card),lib=inD.filter(e=>e.section==='main');
 const role=k=>lib.filter(e=>rolesOf(e).includes(k)),names=new Set(inD.map(e=>ckey(e.card.name)));
 // simulator, on the play
 let sim=null;if(D){const R=simRule(),z=()=>[0,0,0,0,0,0,0],a={n:0,keep:0,cmdr:z(),follow:z(),big:z(),combo:z(),naus:z(),m4t2:0,hand6:0},curve=Math.max(2,Math.min(4,D.cmdr.cmc-1));
  for(let k=0;k<N;k++){const o=openHand(D,R.keep),g=playOut(D,o.hand,o.lib,true,6);a.n++;if(o.mull<=1)a.keep++;
   for(const key of['cmdr','follow','big','combo','naus'])if(g[key])for(let t=g[key];t<=6;t++)a[key][t]++;if((g.mana[2]||0)>=4)a.m4t2++;a.hand6+=g.hand[6]||0;if(k%300===299&&tick)await tick()}
  sim={curve,cmdrOn:a.cmdr[curve]/a.n,follow3:a.follow[3]/a.n,eng4:a.big[4]/a.n,eng5:a.big[5]/a.n,win3:a.combo[3]/a.n,win4:a.combo[4]/a.n,naus4:a.naus[4]/a.n,m4t2:a.m4t2/a.n,keep:a.keep/a.n,hand6:a.hand6/a.n,name:D.cmdr.c.name.split(',')[0]}}
 // combos fully in the deck
 const combos=[];if(CB)for(const c of CB.combos){const ns=c[1].map(k=>CB.cards[k]);if(ns.length<=4&&ns.every(n=>names.has(ckey(n))))combos.push(ns)}
 if(D&&D.cmdr.helga){const L=D.lib,unt=L.filter(x=>x.alarm||x.chakEvery),bnc=L.filter(x=>x.bouncer&&x.cre&&x.cmc>=4);
  const seen=new Set(combos.map(c=>c.map(ckey).sort().join('|')));for(const u of unt)for(const b of bnc){const k=[D.cmdr.c.name,u.name,b.name].map(ckey).sort().join('|');if(!seen.has(k)){seen.add(k);combos.push([D.cmdr.c.name,u.name,b.name+` (power ${b.cmc}+)`])}}}
 const S={gc:inD.filter(e=>e.card.gc||PBLN.gc.has(ckey(e.card.name)))},gc=new Set(S.gc.map(e=>ckey(e.card.name))).size;
 const tut=role('tutor'),draw=role('draw'),ramp=role('ramp'),cmd=inD.find(e=>e.section==='cmdr'),cmdDraws=cmd&&/(you )?draws? (a|two|three|x) cards?/i.test(cmd.card.oracle||'')?4:0;
 const inter=lib.filter(e=>{if(notInteraction(e))return false;const r=rolesOf(e);return stopsOthers(e.card)||r.includes('counter')||r.includes('removal')||r.includes('protect')||r.includes('wipe')||staxCard(e.card)});
 const iw=e=>freeSpell(e.card)?1.5:e.card.cmc<=1?1.2:e.card.cmc<=2?1:0.6,iSum=inter.reduce((x,e)=>x+iw(e),0);
 const P={};
 const fast=lib.filter(e=>!isLand(e.card)&&(e.card.prod||[]).length&&!/(its controller|that player|target opponent|each opponent) creates? .{0,20}treasure/i.test(e.card.oracle||'')&&(e.card.cmc<=1||/exile .{0,40}from your hand: add/i.test(e.card.oracle||''))),slow=ramp.filter(e=>!fast.includes(e)),nonl=lib.filter(e=>!isLand(e.card)),avgMv=nonl.reduce((a,e)=>a+(freeSpell(e.card)?0:e.card.cmc)*e.qty,0)/Math.max(1,nonl.reduce((a,e)=>a+e.qty,0));
 const naus=lib.find(e=>/reveal the top card of your library and put that card into your hand.{0,120}repeat/i.test(e.card.oracle||'')),allMv=lib.reduce((a,e)=>a+(isLand(e.card)?0:e.card.cmc)*e.qty,0)/Math.max(1,lib.reduce((a,e)=>a+e.qty,0)),nausCards=naus?Math.min(60,Math.floor(NAUS_LIFE/Math.max(0.3,allMv))):0;
 const engR=sim?cl(0.4*(D.cmdr.cmc>=2?cl(sim.cmdrOn/0.85):0)+0.3*cl(sim.follow3/0.65)+0.3*cl(sim.eng5/0.4)):0,winR=sim?cl(0.35*cl(sim.win4/0.18)+0.15*cl(sim.win3/0.1)+0.2*cl(fast.length/12)+0.15*cl((2.6-avgMv)/1.2)+0.15*cl(sim.m4t2/0.35)):0,useWin=winR>engR;
 P.speed=sim?{cards:{'Fast mana (0–1 mana)':fast,'Other ramp':slow},avgMv,v:10*Math.max(engR,winR),parts:useWin?[['Combo assembled by turn 3',sim.win3,0.1],['Combo assembled by turn 4',sim.win4,0.18],[`${fast.length} fast mana pieces`,fast.length/12,1],[`Average mana value ${avgMv.toFixed(2)}`,(2.6-avgMv)/1.2,1],['4+ mana on turn 2',sim.m4t2,0.35]]:[[`${sim.name} cast by turn ${sim.curve}`,sim.cmdrOn,0.85],['A 4+ mana follow-up by turn 3',sim.follow3,0.65],['Engine online by turn 5',sim.eng5,0.4],['Combo assembled by turn 4',sim.win4,0.18]],note2:'Free spells (Force of Will, Daze, Pacts) count as 0 mana value.',note:useWin?`Scored as a fast-combo deck (it beats the commander-engine route). From ${N.toLocaleString()} simulated games on the play.`:`From ${N.toLocaleString()} simulated games on the play.`}:{v:0,parts:[],note:'Set a commander to measure speed.'};
 P.lethality={v:10*cl(0.4*cl(combos.length/6)+0.25*(sim?cl(sim.eng5/0.4):0)+0.15*cl(gc/6)+0.2*(sim?cl(sim.hand6/4):0)),combos,gc:S.gc.map(e=>e.card.name),parts:[[`${combos.length} combo${combos.length===1?'':'s'} (Commander Spellbook, plus commander untap loops)`,combos.length/6,1],['Engine online by turn 5',sim?sim.eng5/0.4:0,1],[`${gc} Game Changer${gc===1?'':'s'}`,gc/6,1],[`${sim?sim.hand6.toFixed(1):0} cards in hand on turn 6`,sim?sim.hand6/4:0,1]].concat(naus?[[`Ad Nauseam: average printed mana value ${allMv.toFixed(2)} with lands, about ${nausCards} cards for ${NAUS_LIFE} life${sim?` · resolved by turn 4 in ${Math.round(sim.naus4*100)}% of games`:''}`,nausCards/25,1]]:[])};
 P.consistency={v:10*cl(0.3*cl(tut.length/9)+0.25*cl((draw.length+cmdDraws)/10)+0.2*cl(ramp.length/14)+0.25*(sim?cl(sim.keep/0.8):0.5)),cards:{Tutors:tut,'Card draw':draw,Ramp:ramp},parts:[[`${tut.length} tutors`,tut.length/9,1],[`${draw.length} card draw${cmdDraws?` + ${cmd.card.name.split(',')[0]} as an engine (counts as ${cmdDraws})`:''}`,(draw.length+cmdDraws)/10,1],[`${ramp.length} ramp`,ramp.length/14,1],[`Keeps 7 or the free mulligan ${sim?Math.round(sim.keep*100):'—'}% of the time`,sim?sim.keep/0.8:0.5,1]]};
 P.interaction={v:10*cl(iSum/22),cards:{'Free':inter.filter(e=>freeSpell(e.card)),'1 mana':inter.filter(e=>!freeSpell(e.card)&&e.card.cmc<=1),'2 mana':inter.filter(e=>!freeSpell(e.card)&&e.card.cmc===2),'3+ mana':inter.filter(e=>!freeSpell(e.card)&&e.card.cmc>=3)},parts:[[`${inter.length} pieces, weighted (free ×1.5, 1 mana ×1.2, 2 mana ×1, 3+ ×0.6): ${iSum.toFixed(1)} of 22`,iSum/22,1]]};
 const raw=0.35*P.speed.v+0.25*P.lethality.v+0.2*P.consistency.v+0.2*P.interaction.v,power=calibrate(raw,cal);
 let floor=2;try{floor=(await phaseBracket()).tier}catch(e){}
 const band=power>=8.6?[5,'Low']:power>=8.0?[4,'Fringe']:power>=7.2?[4,'High']:power>=6.2?[4,'Mid']:power>=5.2?[floor>=4?4:3,floor>=4?'Low':'High']:power>=4?[3,'Mid']:[2,''];
 const rec=band[0]<floor?[floor,'Low']:band;
 return{P,power,raw,rec,floor,cal:!!cal}}


/* bracket from Game Changers alone, when the deck has none set */
function deckBracketGuess(){const gc=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card&&(e.card.gc||PBLN.gc.has(ckey(e.card.name)))).length;return gc===0?2:gc<=3?3:4}
/* Tournament calibration: data/meta-summary.json says where real tournament decks score on the raw
   scale (bands.fringe, .b5, .top). The raw number is stretched so those land on the fixed lines:
   Fringe 8.0, B5 8.6, a top-10% top-cut deck 9.7. Without the file the raw number is used. */
function calibrate(raw,cal){if(!cal||!(cal.fringe<cal.b5&&cal.b5<cal.top&&cal.top<10))return raw;
 const pts=[[0,0],[cal.fringe,8],[cal.b5,8.6],[cal.top,9.7],[10,10]];
 for(let i=1;i<pts.length;i++)if(raw<=pts[i][0]){const[a,b]=[pts[i-1],pts[i]];return a[1]+(b[1]-a[1])*(raw-a[0])/(b[0]-a[0])}return 10}

