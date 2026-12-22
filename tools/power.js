const front=c=>(c?.type||'').split('//')[0];
const isLand=c=>/land/i.test(front(c));
/* Roles, read from the card's rules text. It's a best guess like any deck site's,
   so every card's roles can be switched on and off by hand (stored as e.roles). */
const ROLES=[
 {k:'ramp',n:'Ramp',c:'#7fc8a0'},{k:'draw',n:'Card draw',c:'#7ab0f0'},{k:'tutor',n:'Tutors',c:'#b9a8ff'},
 {k:'removal',n:'Spot removal',c:'#f08a7a'},{k:'wipe',n:'Board wipes',c:'#e0708a'},{k:'counter',n:'Counterspells',c:'#6fd0d8'},{k:'protect',n:'Protection',c:'#d8c070'}];
const ROLEMEMO=new WeakMap();
const ROLEBIT={ramp:1,draw:2,removal:4,wipe:8,tutor:16,counter:32,protect:64};
function tagRoles(c){const T=globalThis.TTROLES;if(!T||!c||!c.name)return null;const n=String(c.name).toLowerCase();let m=T[n];if(m==null)m=T[n.split(' // ')[0]];m=m|0;return Object.keys(ROLEBIT).filter(k=>m&ROLEBIT[k])}
globalThis.TTROLESP=globalThis.TTROLESP||(typeof document!=='undefined'&&typeof fetch==='function'?fetch('/data/roles.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.r){globalThis.TTROLES=d.r;try{if(typeof render==='function')render()}catch(e){}}return!!globalThis.TTROLES}).catch(()=>false):Promise.resolve(false));
function guessRoles(c){const tg=tagRoles(c);if(tg)return tg;const m=ROLEMEMO.get(c);if(m&&m.o===c.oracle&&m.t===c.type)return m.r.slice();const r=guessRoles0(c);ROLEMEMO.set(c,{o:c.oracle,t:c.type,r});return r.slice()}
function guessRoles0(c){const o=(c.oracle||'').toLowerCase(),r=new Set(),land=isLand(c);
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
   have to download the whole engine. Rules as of WotC's December 14, 2026 update. It starts at
   Bracket 2 and only raises:
     Game Changers 1-3 -> 3, 4-6 -> 4, 7+ -> 5;
     Permanent Fast Mana Game Changers 1-3 -> 4, 4+ -> 5;
     mass land denial -> 5; two or more extra-turn cards -> 4;
     a two-card combo the deck actually assembles in the simulated games -> 4.
   Bracket 1 (theme) is only ever declared, never estimated. */
var PBL={"gc":["Drannith Magistrate","Enlightened Tutor","Farewell","Humility","Serra's Sanctum","Smothering Tithe","Teferi's Protection","Cyclonic Rift","Force of Will","Fierce Guardianship","Gifts Ungiven","Intuition","Mystical Tutor","Narset, Parter of Veils","Rhystic Study","Thassa's Oracle","Ad Nauseam","Bolas's Citadel","Braids, Cabal Minion","Demonic Tutor","Imperial Seal","Necropotence","Opposition Agent","Orcish Bowmasters","Tergrid, God of Fright","Vampiric Tutor","Gamble","Jeska's Will","Underworld Breach","Crop Rotation","Gaea's Cradle","Natural Order","Seedborn Muse","Survival of the Fittest","Worldly Tutor","Aura Shards","Grand Arbiter Augustin IV","Notion Thief","Ancient Tomb","Chrome Mox","Field of the Dead","Glacial Chasm","Grim Monolith","Lion's Eye Diamond","Mana Vault","Mishra's Workshop","Mox Diamond","The One Ring","The Tabernacle at Pendrell Vale","Griselbrand","Sylvan Primordial","Entomb","Demonic Consultation","Tainted Pact","Displacer Kitten","Mana Drain","Mox Opal","Mox Amber","Gemstone Caverns"],"fm":["Ancient Tomb","Chrome Mox","Gaea's Cradle","Gemstone Caverns","Grim Monolith","Lion's Eye Diamond","Mana Vault","Mishra's Workshop","Mox Amber","Mox Diamond","Mox Opal","Serra's Sanctum"],"cat":{"Disruption":["Aura Shards","Braids, Cabal Minion","Cyclonic Rift","Drannith Magistrate","Farewell","Fierce Guardianship","Force of Will","Glacial Chasm","Grand Arbiter Augustin IV","Humility","Narset, Parter of Veils","Notion Thief","Opposition Agent","Orcish Bowmasters","Teferi's Protection","Tergrid, God of Fright","The Tabernacle at Pendrell Vale"],"Tutors":["Crop Rotation","Demonic Consultation","Demonic Tutor","Enlightened Tutor","Entomb","Gamble","Gifts Ungiven","Imperial Seal","Intuition","Mystical Tutor","Natural Order","Survival of the Fittest","Tainted Pact","Vampiric Tutor","Worldly Tutor"],"Resource Advantage":["Bolas's Citadel","Field of the Dead","Griselbrand","Jeska's Will","Mana Drain","Necropotence","Rhystic Study","Seedborn Muse","Smothering Tithe","Sylvan Primordial","The One Ring"],"Permanent Fast Mana":["Ancient Tomb","Chrome Mox","Gaea's Cradle","Gemstone Caverns","Grim Monolith","Lion's Eye Diamond","Mana Vault","Mishra's Workshop","Mox Amber","Mox Diamond","Mox Opal","Serra's Sanctum"],"Combo Pieces":["Ad Nauseam","Displacer Kitten","Thassa's Oracle","Underworld Breach"]},"gcx":["Biorhythm","Coalition Victory","Consecrated Sphinx","Panoptic Mirror"],"mld":["Acid Rain","Apocalypse","Armageddon","Avalanche","Back to Basics","Balancing Act","Bearer of the Heavens","Bend or Break","Blood Moon","Boil","Boiling Seas","Boom","Break the Ice","Burning Sands","Burning of Xinye","Cataclysm","Catastrophe","Chaos Moon","Choke","Cleansing","Contamination","Curse of Marit Lage","Death Cloud","Decree of Annihilation","Desolation","Desolation Angel","Destructive Flow","Destructive Force","Devastating Dreams","Devastation","Dimensional Breach","Drought","Earthlink","Epicenter","Equipoise","Fall of the Thran","Flashfires","Freyalise's Radiance","Gilt-Leaf Archdruid","Global Ruin","Hall of Gemstone","Harbinger of the Seas","Hokori, Dust Drinker","Illusionary Terrain","Impending Disaster","Infernal Darkness","Jokulhaups","Keldon Firebombers","Land Equilibrium","Magus of the Moon","Mana Breach","Mana Vortex","Mist of Stagnation","Myojin of Infinite Rage","Naked Singularity","Nature's Wrath","Obliterate","Omen of Fire","Overburden","Pox","Pox Plague","Quicksilver Fountain","Raiding Party","Ravages of War","Razia's Purification","Reality Twist","Realm Razer","Restore Balance","Rising Waters","Ritual of Subdual","Ruination","Rumbling Crescendo","Shivan Harvest","Soulscour","Stasis","Static Orb","Stench of Evil","Stoneshaker Shaman","Storm Cauldron","Sunder","Sway of the Stars","Tectonic Break","Temporal Distortion","Thoughts of Ruin","Tsunami","Volcanic Awakening","Wake of Destruction","Wildfire","Winter Moon","Winter Orb","Worldfire","Worldpurge","Worldslayer","Zhao, the Moon Slayer"],"et":["Alchemist's Gambit","Alrund's Epiphany","Beacon of Tomorrows","Capture of Jingzhou","Chance for Glory","Expropriate","Final Fortune","Gonti's Aether Heart","H.M.S. Bounty, Unlikely Timeship","Kang the Conqueror","Karn's Temporal Sundering","Last Chance","Lost Isle Calling","Nexus of Fate","Notorious Throng","Part the Waterveil","Regenerations Restored","Rise of the Eldrazi","Savor the Moment","Seedtime","Stitch in Time","Temporal Extortion","Temporal Manipulation","Temporal Mastery","Temporal Trespass","The Legend of Kuruk","Time Sieve","Time Warp","Timestream Navigator","Twice Upon a Time","Ultimecia, Time Sorceress","Walk the Aeons","Warrior's Oath"],"et2":["Lighthouse Chronologist","Magistrate's Scepter","Medomai the Ageless","Sage of Hours","Time Stretch","Wanderwine Prophets"],"v":"2026-12-14-wotc","lv":"2026-12-17"};
var PBLN={gc:new Set(PBL.gc.map(ckey)),fm:new Set(PBL.fm.map(ckey)),gcx:new Set(PBL.gcx.map(ckey)),mld:new Set(PBL.mld.map(ckey)),et:new Set(PBL.et.map(ckey)),et2:new Set(PBL.et2.map(ckey))};
const isGC=c=>!!c&&(PBLN.gc.has(ckey(c.name))||(!!c.gc&&!PBLN.gcx.has(ckey(c.name))));
const RECUR=/target (?:instant|sorcery)(?: or sorcery| and\/or sorcery)? card (?:from|in) your graveyard|return target card from your graveyard to your hand|(?:instant|sorcery)[^.]{0,40}in your graveyard (?:gains?|has|have) (?:flashback|escape)|card in your graveyard has (?:flashback|escape)|copy (?:target|that) (?:instant|sorcery)/i;
const GC_GATE=[3.6,5.5];const CMBK=typeof CMBK_T!=='undefined'?CMBK_T:0.15,CMBCAP=typeof CMBC_T!=='undefined'?CMBC_T:0.9;
async function phaseBracket(sim){const inDeck=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card),names=new Set(inDeck.map(e=>ckey(e.card.name))),cmdr=new Set(inDeck.filter(e=>e.section==='cmdr').map(e=>ckey(e.card.name)));
 if(sim===undefined&&typeof PWR!=='undefined'&&PWR.res&&PWR.key===deck.id+':'+deck.at)sim=PWR.res.P.speed.sim;
 const pick=k=>inDeck.filter(e=>PBLN[k].has(ckey(e.card.name))).map(e=>e.card.name);
 const gc=[...new Set(inDeck.filter(e=>isGC(e.card)).map(e=>e.card.name))],fm=gc.filter(n=>PBLN.fm.has(ckey(n))),mld=pick('mld'),et1=pick('et'),et2=pick('et2'),et=[...et1,...et2],turns=et1.length+2*et2.length;let two=[],loops=[],comboErr=null;
 try{const d=CB||(typeof loadCombosDeck==='function'?await loadCombosDeck():null);if(!d)throw new Error('combo list unavailable');for(const c of d.combos){if(c[1].length!==2||c[4].length)continue;const hot=c[6]==='R'||c[6]==='S';if(!hot&&!c[3].length)continue;const ns=c[1].map(k=>d.cards[k]);
   if(!ns.every((n,j)=>names.has(ckey(n))&&(!(c[2]&(1<<j))||cmdr.has(ckey(n)))))continue;
   (hot?two:loops).push({names:ns,need:c[7],what:c[3].map(i=>d.feats[i]).join(', '),id:String(c[0]),tag:c[6]})}}catch(e){comboErr=e.message||'combo list unavailable'}
 const why=[];let tier=2;const up=(t,r)=>{why.push({t,r});if(t>tier)tier=t};
 if(gc.length>6)up(5,{k:'Game Changers',n:gc.length,cards:gc,line:'Bracket 4 allows up to six Game Changers; only Bracket 5 has no limit.'});
 else if(gc.length>3)up(4,{k:'Game Changers',n:gc.length,cards:gc,line:'Bracket 3 allows up to three Game Changers; Bracket 4 allows up to six.'});
 else if(gc.length)up(3,{k:'Game Changers',n:gc.length,cards:gc,line:'Brackets 1 and 2 exclude Game Changers; Bracket 3 allows up to three.'});
 if(fm.length>3)up(5,{k:'Permanent fast mana',n:fm.length,cards:fm,line:'Bracket 4 allows up to three Game Changers from the Permanent Fast Mana category.'});
 else if(fm.length)up(4,{k:'Permanent fast mana',n:fm.length,cards:fm,line:'Bracket 3 allows no Game Changers from the Permanent Fast Mana category; Bracket 4 allows up to three.'});
 if(mld.length)up(5,{k:'Mass land denial',n:mld.length,cards:mld,line:'Not expected anywhere in Brackets 1–4.'});
 {const rate=sim?sim.win6:null,rest=Math.max(gc.length>6?5:gc.length>3?4:gc.length?3:2,fm.length>3?5:fm.length?4:2,mld.length?5:2,turns>=2?4:2);
  if(two.length)up(4,{k:'Two-card combos',n:two.length,combos:two,line:'Brackets 1–3 allow no two-card combos that create a loop, lock, or win.'+(rest<4?` Cutting ${two.length>1?'one card from each pair':(n=>n.length===1?n[0]:'either card')(two[0].names.filter(n=>!cmdr.has(ckey(n))))} would put the minimum at Bracket ${rest}.`:'')});
  if(loops.length)why.push({t:2,r:{k:'Other two-card combos',n:loops.length,combos:loops.slice(0,6),more:Math.max(0,loops.length-6),line:'Rated low by Commander Spellbook, so they don’t raise the bracket here.'}})}
 if(turns>=2)up(4,{k:'Extra turns',n:turns,cards:et,line:'Brackets 1–3 expect you not to plan on more than one extra turn.'+(et2.length?` ${et2.join(', ')} count${et2.length>1?'':'s'} as more than one by ${et2.length>1?'themselves':'itself'}.`:'')});
 else if(turns===1){const rec=inDeck.filter(e=>!PBLN.et.has(ckey(e.card.name))&&RECUR.test(e.card.oracle||'')).map(e=>e.card.name);
  why.push({t:2,r:{k:'Extra turns',n:1,cards:et,line:'One extra-turn card fits every bracket.'+(rec.length>=3?` This deck also has ${rec.length} ways to recast or copy spells (${rec.slice(0,4).join(', ')}${rec.length>4?', and more':''}). If you plan to take that turn more than once, declare Bracket 4.`:'')}})}
 if(names.has('expropriate'))why.push({t:2,r:{k:'Expropriate',n:1,cards:['Expropriate'],line:'Counted as one extra turn. Tables differ on this, so ask in Brackets 1–3.'}});
 return{tier,why,comboErr,gc,fm}}
const isAGDeck=()=>typeof fmtOf==='function'&&typeof deck!=='undefined'&&!!deck&&fmtOf(deck)==='anything';
const isNoctemDeck=()=>typeof fmtOf==='function'&&typeof deck!=='undefined'&&!!deck&&fmtOf(deck)==='noctem'&&!!window.NOCTEM;
function noctemInputs(){const inDeck=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card),pack=e=>({name:e.card.name,type:e.card.type,cmc:e.card.cmc,qty:e.qty||1,gc:e.card.gc,game_changer:e.card.game_changer,oracle:e.card.oracle||''});
 return{cm:inDeck.filter(e=>e.section==='cmdr').map(pack),main:inDeck.filter(e=>e.section==='main').map(pack)}}
function noctemRules(){const I=noctemInputs();return NOCTEM.rules(I.cm,I.main,c=>isGC(c),n=>PBLN.fm.has(ckey(n)))}
async function noctemBracket(sim){const R=noctemRules(),why=R.why.slice();let tier=R.tier,comboErr=null;const up=(t,r)=>{why.push({t,r});if(t>tier)tier=t};
 let P=null;try{P=await phaseBracket(sim)}catch(e){comboErr=e.message||'rules unavailable'}
 if(P){comboErr=P.comboErr;
  for(const w of P.why){const k=w.r.k;
   if(k==='Two-card combos'){const hard=(w.r.combos||[]).filter(c=>c.tag==='R'),soft=(w.r.combos||[]).filter(c=>c.tag!=='R');
    if(hard.length)up(3,{k:'Ruthless two-card combos',n:hard.length,combos:hard,line:'Commander Spellbook rates these Ruthless. They are allowed from Bracket 3 (High-Power) up.'});
    if(soft.length)up(2,{k:'Two-card combos',n:soft.length,combos:soft,line:'Bracket 1 (Battlecruiser) allows no two-card combos that loop, lock or win. Bracket 2 (Clash) allows them unless Commander Spellbook rates them Ruthless.'})}
   else if(k==='Mass land denial')up(3,{...w.r,line:'Mass land destruction is allowed from Bracket 3 (High-Power) up.'});
   else if(k==='Extra turns'&&w.t>=4)up(3,{...w.r,line:'Brackets 1 and 2 expect you not to plan on more than one extra turn. Bracket 3 (High-Power) has no limit.'});
   else if(w.t<=2)why.push({t:1,r:w.r})}}
 why.sort((a,b)=>b.t-a.t);
 return{tier,why,comboErr,gc:R.ecl.map(c=>c.name),fm:R.fast.map(c=>c.name),lotusBad:R.lotusBad}}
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
 const rit=(/instant|sorcery/i.test(fr)&&/for each card in target opponent's hand/i.test(o)?4:0)||(/instant|sorcery/i.test(fr)&&(o.match(/add ((\{[wubrgc]\})+)/i)||[])[1]?.match(/\{/g)?.length)||(/discard your hand, sacrifice[^:]*: add three/i.test(o)?3:0);
 return{c,name:n,land:isLand(c),cre:/creature/i.test(fr),cmc:Math.max(0,(c.cmc||0)-((c.mc||'').split('//')[0].match(/\{[WUBRG]\/P\}/gi)||[]).length),cols:rit?[]:c.prod||[],rit,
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
  spell:/instant|sorcery/i.test(fr),tut:tutInfo(c),ctN:(()=>{if(!/creature/i.test(fr))return 0;if(/search your library for exactly two cards/i.test(o))return 2;if(/sacrifice another creature: search your library for a card[,. ]/i.test(o))return -1;return /when(?:ever)? [^.]{0,60} enters[^.]{0,80}search your library for a card[,. ]/i.test(o)?1:0})(),lifeB:/for each \{b\} in a cost, you may pay 2 life rather than pay that mana/i.test(o),isArt:/artifact/i.test(fr),pe:/whenever you cast a spell, untap all nonland permanents you control/i.test(o),spellMana:/whenever you cast (?:a|an|your \w+) (?:noncreature |instant or sorcery )?spell[^.]{0,40}, add \{/i.test(o)?1:0,sp:/pay 50 life: [^.]*deals 50 damage/i.test(o),rehand:/(?:exile all the cards from|discard) your hand, then draw that many/i.test(o),dr:(()=>{if(/each opponent draws|target opponent draws|each player draws/i.test(o)&&!/you draw/i.test(o))return 0;const W={a:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,x:3,'that many':3},m=o.match(/(?:^|[.:,] ?|\n|then |and |you )draws? (a|one|two|three|four|five|six|seven|x|that many|\d+) cards?/i),e=o.match(/exile the top (two|three|four|five|x|\d+)? ?cards? of your library[^.]*\.[^.]*you may (?:play|cast)/i);const n=m?(W[m[1].toLowerCase()]||+m[1]||1):0,k=e?(e[1]?(W[e[1].toLowerCase()]||+e[1]||1):1):0;return Math.max(n,k)})(),dig:digInfo(c),red:reducer(c),cheat:cheatOf(c),entomb:/search your library for (?:a|an|up to \w+) (?:creature )?cards?(?: with different names)?,? (?:and |then )?put (?:it|that card|them|those cards) into your graveyard/i.test(o),loot:/(?:draw (?:a|two|three) cards?, then discard|discard (?:a|two|one or two) cards?, then draw|^as an additional cost to cast this spell, discard a card)/i.test(o)&&!isLand(c),pips:((c.mc||'').split('//')[0].match(/\{[WUBRG]\}/g)||[]).length,cl:[...new Set(((c.mc||'').split('//')[0].match(/[WUBRG](?=\})/g)||[]))],
  selfGy:selfGyOf(c),mass:massRe(c),drawBig:/pay 7 life: draw seven cards/i.test(o)?14:0,chain:PBLN.et.has(ckey(n))||PBLN.et2.has(ckey(n))||(/additional combat phase/i.test(o)&&/instant|sorcery/i.test(fr)),hasteAll:/creatures you control have haste|equipped creature has haste|it gains haste until end of turn/i.test(o),pw:+(c.pw??c.power??0)||0,pump:(()=>{const m=o.match(/(?:equipped|enchanted) creature gets \+(\d+)\//i);return m?(/\+\d+\/\+\d+ for each/i.test(o)?2:+m[1]):0})(),eq:/equipment/i.test(fr),eqc:(()=>{const a=[...o.matchAll(/(?:equip|reconfigure)(?: legendary creature)? \{(\d+)\}/gi)].map(m=>+m[1]);return a.length?Math.min(...a):3})(),gds:/(?:equipped|enchanted) creature (?:gets [^.]*?and )?(?:has|gains) [^.]*double strike/i.test(o),ginf:/(?:equipped|enchanted) creature (?:gets [^.]*?and )?(?:has|gains) [^.]*infect/i.test(o),freeEq:/have equip \{0\}|equip abilities you activate[^.]{0,40}cost \{0\}|equipment (?:you control )?enters[^.]{0,60}you may attach/i.test(o),ps:/instant|sorcery/i.test(fr)?(()=>{const a=o.match(/target creature(?: you control)? gets \+(\d+)\//i),d=/double (?:the power of target creature|target creature's power)/i.test(o),t=/target creature(?: you control)? gains double strike/i.test(o);return a||d||t?{add:a?+a[1]:0,dbl:d,ds:t}:null})():null,mult:!/creature|instant|sorcery/i.test(fr)&&/deals (double|triple) that damage/i.test(o)?(/deals triple that damage/i.test(o)?3:2):0,anthem:(()=>{const m=o.match(/(?:other )?creatures you control get \+(\d+)\//i);return m&&!/until end of turn/i.test(o)?+m[1]:0})(),tok:(()=>{const m=o.match(/create (a|an|one|two|three|four|five|x|\d+) (\d+)\/\d+ [^.]{0,60}creature tokens?/i);if(!m)return null;const k=m[1].toLowerCase(),q={a:1,an:1,one:1,two:2,three:3,four:4,five:5,x:2}[k]||+k||1;return{n:Math.min(q,6),p:+m[2]||1}})(),bp:((c.mc||'').split('//')[0].match(/\{B\}/g)||[]).length,untapLands:(()=>{const m=o.match(/enters.{0,40}untap up to (\w+) lands/i);if(!m)return 0;return +m[1]||{one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8}[m[1].toLowerCase()]||0})()}}
/* cheats: big creatures put onto the battlefield without being cast.
   rean  - Reanimate, Animate Dead, Necromancy, Persist, Exhume... (needs one in the graveyard)
   hand  - Sneak Attack, Through the Breach, Show and Tell, Elvish Piper... (from your hand)
   lib   - Natural Order, Eldritch Evolution, Pattern of Rebirth... (straight from the library) */
function cheatOf(c){const o=(c.oracle||'').toLowerCase().replace(/\n/g,' ');if(isLand(c))return null;
 if(/(return|put) (?:up to one )?target (?:legendary )?creature card (?:from (?:a|your) graveyard |in a graveyard )(?:to|onto) the battlefield|enchant creature card in a graveyard|return target (?:legendary )?creature card from your graveyard to the battlefield|each player puts a creature card from their graveyard onto the battlefield/.test(o))return'rean';
 if(/put (?:a|an) (?:creature|artifact or creature) card from your hand onto the battlefield|each player may put an artifact, creature, enchantment, or land card from their hand onto the battlefield/.test(o))return'hand';
 if(/search your library for (?:a|an) (?:green )?creature card[^.]*put (?:it|that card) onto the battlefield/.test(o)&&!/mana value (?:x|equal to)/.test(o))return'lib';
 return null}
/* cost reducers: "spells you cast cost {1} less", Rowan (life lost), Vadrik (its power), Animar
   (its +1/+1 counters), "have affinity for artifacts/creatures" (Sami, Witherbloom). Returns what it
   affects and how big the reduction is; the development game applies it to the generic part. */
/* life a Rowan-style deck loses on the turn it goes off: from how many of its cards cost life
   (fetches, shocks, painlands, Mana Confluence, pay-life spells, Dark Confidant...). Set per deck by
   simDeck; about 1 life for every 6 such cards, between 1 and 5. */
let LIFE_LOST=3;
const costsLife=c=>{const o=(c.oracle||'').toLowerCase();return /pay \d+ life|pay (?:x|any amount of) life|deals 1 damage to you|you lose (?:\d+|x|one|two|three) life|lose life equal to|you may pay 2 life/.test(o)||(isFetch(c)&&/pay 1 life/.test(o))};
function reducer(c){const o=(c.oracle||'').toLowerCase().replace(/\n/g,' ');
 const m=o.match(/(?:^|\. |\) |: )((?:[a-z/ ]+ )?spells?) you cast (?:this turn )?(?:that are ([a-z/ ]+?) )?cost (\{\d\}|\{x\}|\d) less to cast(?:,? (where x is [^.]*|for each [^.]*))?/);
 const aff=o.match(/((?:instant and sorcery |creature |noncreature )?spells) you cast have affinity for (artifacts|creatures)/);
 if(!m&&!aff)return null;
 const what=(m?m[1]:'spells')+' '+(m&&m[2]||''),f=/creature/.test(what)?'cre':/instant|sorcery/.test(what)?'spell':/noncreature/.test(what)?'noncre':'any';
 const cols=/black/.test(what)||/red/.test(what)?['B','R'].filter((x,i)=>(i?/red/:/black/).test(what)):(/white/.test(what)?['W']:/blue/.test(what)?['U']:/green/.test(what)?['G']:[]);
 if(aff)return{f:/instant|sorcery/.test(aff[1])?'spell':/noncreature/.test(aff[1])?'noncre':/creature/.test(aff[1])?'cre':'any',cols:[],kind:aff[2]==='artifacts'?'artifacts':'creatures',tap:false};
 const tail=m[4]||'',n=/\d/.test(m[3])?+m[3].replace(/\D/g,''):0;
 const kind=/life you lost/.test(tail)?'life':/power/.test(tail)?'power':/\+1\/\+1 counter/.test(tail)?'counters':/for each/.test(tail)?'unknown':'flat';
 return{f,cols,kind,n:n||1,tap:/^\{t\}|\. \{t\}|\{t\}:/.test(o)&&/\{t\}:[^.]*cost/.test(o)}}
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
function simDeck(){const cm=deck.cards.find(e=>e.section==='cmdr'&&e.card)?.card,lib=[];for(const c of libCards())lib.push(simCard(c));lib.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 LIFE_LOST=Math.max(1,Math.min(5,Math.round(libCards().filter(costsLife).length/6)));
 if(!cm)return null;const pips=(cm.mc||'').match(/\{([WUBRG])\}/g)?.map(x=>x[1])||[];const o=cm.oracle||'';
 const helga=/add x mana .{0,60}where x is .{0,40}power/i.test(o),grows=/\+1\/\+1 counter/i.test(o)&&/mana value 4 or greater/i.test(o);
 const cz=deck.cards.filter(e=>e.section==='cmdr'&&e.card&&e.card!==cm).map(e=>({...simCard(e.card),cz:true}));
 const ce=cmdrEngine(cm),cmd={c:cm,cmc:cm.cmc,pips,generic:Math.max(0,cm.cmc-pips.length-((cm.mc||'').match(/\{[WUBRG]\/P\}/gi)||[]).length),power:+(cm.pw??cm.power??cm.pow??1)||1,helga,grows,red:reducer(cm),...ce};
 if(ce.alt&&ce.alt.cmc<cmd.cmc){cmd.cmc=ce.alt.cmc;cmd.pips=ce.alt.pips;cmd.generic=Math.max(0,ce.alt.cmc-ce.alt.pips.length)}
 return{lib,cz,cmdr:cmd,combos:simCombos()}}
/* commander package: a commander that puts creature cards from the library onto the battlefield
   (Dack Fayden, Helping Hand) in a deck built with only a handful of creatures that combo together.
   Casting the commander then flips the whole package, so the commander resolving is the win. */
function cmdrPackage(){const cm=deck.cards.find(e=>e.section==='cmdr'&&e.card)?.card;if(!cm||!CB)return null;const o=(cm.oracle||'').replace(/\n/g,' ');
 if(!/reveal cards from the top of your library until you reveal [^.]{0,40}creature cards?.{0,160}onto the battlefield/i.test(o))return null;
 const cre=libCards().filter(c=>/creature/i.test(c.type||'')&&!isLand(c)),names=new Set(cre.map(c=>ckey(c.name)));names.add(ckey(cm.name));
 if(cre.length<2||cre.length>8)return null;
 const hit=CB.combos.find(c=>c[1].length>=2&&c[1].length<=6&&c[1].every(k=>names.has(ckey(CB.cards[k]))));
 return hit?{cmdr:cm.name,n:cre.length}:null}
/* commander engines the simulator models: a tribe that makes a Treasure when tapped (Magda), and a
   repeatable commander tutor paid for with Treasures, which puts an artifact combo piece onto the battlefield */
const NUMW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7};
function cmdrEngine(cm){const o=(cm.oracle||'').replace(/\n/g,' '),r={};
 const t=o.match(/whenever an? (\w+) you control becomes tapped, create an? treasure/i);if(/abilities of creatures you control as though (?:those creatures|they) had haste|creatures you control have haste/i.test(o))r.haste=true;if(t)r.trTribe=t[1].toLowerCase();
 const a=o.match(/sacrifice (\w+) treasures?: search your library for/i);if(a){const n=NUMW[a[1].toLowerCase()]||+a[1];const ti=tutInfo({...cm,oracle:o.slice(o.toLowerCase().indexOf(a[0].toLowerCase()))});if(n&&ti)r.ctut={...ti,n}}
 if(/additional cost to cast this spell, you may sacrifice any number of artifacts and\/or creatures\. this spell costs \{2\} less/i.test(o))r.sacRed=true;
 if(massRe(cm)){const a=o.match(/((?:\{[^}]+\})+)(?:, [^:]{0,40})?: each player returns all/i);r.massC=a?(a[1].match(/\{/g)||[]).length:3;r.massB=a?(a[1].match(/\{b\}/gi)||[]).length:0}
 if(/for each \{b\} in a cost, you may pay 2 life rather than pay that mana/i.test(o))r.lifeB=true;
 {const m=o.match(/whenever [^.]{0,40} attacks, exile the top (\w+) cards of your library\.[^.]*may cast/i);if(m)r.atkCast=NUMW2[m[1].toLowerCase()]||+m[1]||0}
 if(/double strike/i.test(o))r.dstrike=true;{const m=o.match(/whenever an? (?:non-(\w+) )?creature you control attacks, look at the top (\w+) cards of your library\. you may put an? (\w+) creature card from among them onto the battlefield/i);if(m)r.atkPut={non:(m[1]||'').toLowerCase(),n:NUMW2[m[2].toLowerCase()]||+m[2]||0,get:m[3].toLowerCase()}}if(/(?:^|[.,] ?)haste/i.test(o))r.haste=true;if(/whenever [^.]{0,40} attacks, attach (?:up to one )?target equipment/i.test(o))r.freeAtt=true;if(/each opponent's upkeep, you may have that player gain control of/i.test(o)&&/goad/i.test(o))r.oppAtk=true;{const m=o.match(/more than meets the eye ((?:\{[^}]+\})+)/i);if(m){const sy=m[1].match(/\{[^}]+\}/g)||[];r.alt={cmc:sy.reduce((a,x)=>a+(/^\{\d+\}$/.test(x)?+x.slice(1,-1):1),0),pips:sy.filter(x=>/^\{[WUBRG]\}$/i.test(x)).map(x=>x[1].toUpperCase())}}}
 if(/verse counter[^.]{0,40}: search your library for a creature card with mana value equal to the number of verse counters/i.test(o))r.verse=true;
 const b=o.match(/\{t\}: target artifact creature's controller sacrifices it\. that player may search their library for an? noncreature artifact card, put (?:it|that card) onto the battlefield/i);if(b)r.ctap={f:'art',noncre:true};
 return r}
const ofTribe=(c,tr)=>!!tr&&/creature/i.test(c.type||'')&&(new RegExp('\\b'+tr+'\\b','i').test(c.type||'')||/changeling|every creature type|choose a creature type/i.test(c.oracle||''));
/* copy loops: two "copy target instant or sorcery spell" cards copy each other forever. With a commander
   whose magecraft draws or deals damage (Ashling, Flame Dancer) every copy is a trigger, so commander + any
   two copy spells is a win. Commander Spellbook lists only a few of these pairs. */
function copyLoops(){const cm=deck.cards.find(e=>e.section==='cmdr'&&e.card)?.card;if(!cm)return[];const o=(cm.oracle||'').replace(/\n/g,' ');
 if(!/whenever you cast or copy an instant or sorcery spell/i.test(o)||!/draw a card|deals? \d+ damage/i.test(o))return[];
 const cp=[...new Set(libCards().filter(c=>/instant|sorcery/i.test(c.type||'')&&/copy target (?:instant or sorcery|instant, sorcery|instant|sorcery)? ?spell|copy target instant or sorcery/i.test(c.oracle||'')).map(c=>c.name))];
 const out=[];for(let i=0;i<cp.length;i++)for(let j=i+1;j<cp.length;j++)out.push([cm.name,cp[i],cp[j]]);return out}
/* graveyard decks. selfGy: how many cards a card puts into your own graveyard (Buried Alive 3, Entomb 1,
   Stitcher's Supplier 3, "mill N", surveil); pick: true when it chooses what goes (entomb-style tutors).
   massRe: returns every creature card from graveyards at once (Balthor, Living Death, Rise of the Dread
   Marn-style), so all combo creatures sitting in the graveyard come back together. */
const NUMW2={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7};
function selfGyOf(c){const o=(c.oracle||'').toLowerCase().replace(/\n/g,' ');
 let m=o.match(/search your library for (a|an|up to \w+) (?:creature )?cards?[^.]{0,40}put (?:it|that card|them|those cards) into your graveyard/);
 if(m){const w=m[1].replace('up to ','');return{n:NUMW2[w]||+w||1,pick:true}}
 m=o.match(/(?:^|[.:] |when [^.]{0,60}, )(?:you )?mill (\w+) cards?/);if(m&&!/target (?:player|opponent) mills|each (?:player|opponent) mills/.test(o))return{n:NUMW2[m[1]]||+m[1]||0,pick:false};
 m=o.match(/surveil (\w+)/);if(m)return{n:NUMW2[m[1]]||+m[1]||0,pick:false,surveil:true};
 return null}
function massRe(c){const o=(c.oracle||'').toLowerCase().replace(/\n/g,' ');
 return /returns? all [^.]{0,40}creature cards from (?:their|your|all) graveyards? (?:to|onto) the battlefield|exiles all creature cards from their graveyard[^.]*puts all cards they exiled this way onto the battlefield|return all creature cards from all graveyards to the battlefield/.test(o)}
/* lines Commander Spellbook doesn't list, from players' primers (weight like a Ruthless 3-card combo) */
const EXTRA_COMBOS=[
 ['Balthor the Defiled','God-Eternal Bontu','Tecton, Malignant Ruin','Skirge Familiar'],
 ["Kaya's Ghostform",'Xiahou Dun, the One-Eyed','Balthor the Defiled'],
 ['Balthor the Defiled','Griselbrand','Skirge Familiar'],['~Balthor the Defiled','Hoarding Broodlord','+Saw in Half'],
 ['Doctor Doom, Unrivaled','Demonic Consultation'],['Doctor Doom, Unrivaled','Tainted Pact'],
 ['Paradox Engine','Ancestral Statue','Sami, Wildcat Captain'],['Paradox Engine','The One Ring']];
function extraCombos(play){const names=new Set(deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card).map(e=>ckey(e.card.name))),bare=n=>n.replace(/^[+~]/,'');return EXTRA_COMBOS.filter(c=>c.every(n=>names.has(ckey(bare(n))))).map(c=>play?c.filter(n=>n[0]!=='+').map(bare):c.filter(n=>n[0]!=='~').map(bare))}
function simCombos(){const d=CB;if(!d)return[];const names=new Set(deck.cards.filter(inPlay).map(e=>ckey(e.card?.name||e.asked)));const out=[];
 for(const c of d.combos){const ns=c[1].map(k=>ckey(d.cards[k]));if(ns.length<=3&&!c[4].length&&ns.every(n=>names.has(n)))out.push(ns)}const pk=cmdrPackage();if(pk)out.unshift([ckey(pk.cmdr)]);for(const l of copyLoops())out.push(l.map(ckey));for(const l of extraCombos(true))out.push(l.map(ckey));return out}
let RNG=Math.random;const seeded=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const deckSeed=()=>{const k=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card).map(e=>e.section+':'+ckey(e.card.name)+'x'+(e.qty||1)).sort().join('|');let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const shuffle=a=>{for(let k=a.length-1;k>0;k--){const j=RNG()*(k+1)|0;[a[k],a[j]]=[a[j],a[k]]}return a};
function simRule(){const M=deck.mull||[],byName=new Map(libCards().map(c=>[c.name,c]));
 const samples=M.map(s=>{const h=s.h.map(n=>byName.get(n)).filter(Boolean);return h.length===7?{f:handFacts(h,libCards()),keep:s.v!=='mull'}:null}).filter(Boolean);
 const cn=cmdrNeeds(),br=deck.bracket||deckBracketGuess(),r=samples.length>=6?fitRule(samples):br>=4?{t:3,accel:false,cmdr:!!cn&&cn.mv<=2,go:false,follow:false,lands:1}:{t:3,accel:false,cmdr:false,go:false,follow:false,lands:2};
 return{r,keep:f=>(!r.follow||f.follow)&&f.src>=r.t&&(!r.accel||f.accel)&&(!r.cmdr||f.cmdrT2)&&(!r.go||f.go)&&(!r.lands||f.lands>=r.lands||(f.lands>=1&&f.accel))}}
function bottomScore(x,hand){const lands=hand.filter(h=>h.land).length;if(x.land)return lands>3?10:-5;if(x.cols.length&&x.cmc<=2)return-8;if(x.cre&&x.cmc>=4)return x.cmc>6?4:-3;return x.cmc}
function openHand(D,keep){let lib=shuffle(D.lib.slice()),mull=0;
 for(;;){const hand=lib.slice(0,7),rest=lib.slice(7),f=handFacts(hand.map(h=>h.c),rest.map(h=>h.c));
  if(mull>=3||keep(f)||(mull>=1&&f.cmdrT2&&f.src>=3)||(mull>=2&&(f.cmdrT2||f.src>=3))){const bottom=Math.max(0,mull-1),h=hand.slice();for(let k=0;k<bottom;k++){h.sort((a,b)=>bottomScore(b,h)-bottomScore(a,h));rest.push(h.shift())}return{hand:h,lib:rest,mull,f}}
  mull++;lib=shuffle(D.lib.slice())}}
function fetchTarget(f,lib,need){const o=f.c.oracle||'',basic=/basic land/i.test(o),types=['Plains','Island','Swamp','Mountain','Forest'].filter(t=>o.includes(t));
 let best=null,bs=-Infinity;for(const l of lib)if(l.land&&(basic?/basic/i.test(l.c.type):types.some(t=>l.c.type.includes(t)))){const sc=l.cols.filter(x=>need.has(x)).length*3+l.cols.length;if(sc>bs){bs=sc;best=l}}return best}
// one game; returns the turn of each milestone, mana per turn, and how much is left in the tank
function playOut(D,hand,lib,onPlay,turns=6){hand=hand.slice().concat(D.cz||[]);lib=lib.slice();const bf=[],gy=[],C=D.cmdr,out={cmdr:0,follow:0,combo:0,naus:0,big:0,mana:[],hand:[],power:[]};
 const H={out:false,sick:true,used:false,power:C.power},has=f=>bf.some(p=>p[f]),kinnan=()=>has('kinnan')?1:0;
 const draw=()=>{if(lib.length)hand.push(lib.shift())};
 for(let T=1;T<=turns;T++){if(!(onPlay&&T===1))draw();bf.forEach(p=>{p.sick=false;p.used=false});if(H.out){H.sick=false;H.used=false}
  /* Yisan: each turn cycle he sings once, at an opponent's end step, and the creature with mana value equal to
     the verse count goes onto the battlefield (a combo piece first, else the best mana creature, else the biggest) */
  if(H.out&&C.verse&&H.since<T){H.v=(H.v||0)+1;const pool=lib.filter(x=>x.cre&&x.cmc===H.v);if(pool.length){const pick=pool.find(x=>D.combos.some(c=>c.includes(ckey(x.name))))||pool.find(x=>x.cols.length)||pool[0];lib.splice(lib.indexOf(pick),1);bf.push({...pick,sick:false,used:false})}}
  if(H.out&&C.trTribe){const tr=bf.filter(p=>p.cre&&ofTribe(p.c,C.trTribe)),me=ofTribe(C.c,C.trTribe)?1:0,outlet=bf.some(p=>/\bcrew \d|tap an untapped (?:creature|\w+) you control/i.test(p.c?.oracle||''));H.trs=(H.trs||0)+(outlet?tr.length+me:Math.floor((tr.filter(p=>!p.sick).length+(H.sick?0:me))/2))}
  let pool=0,spells=0,bigs=0,made=0,float=0,spN=0;const FLOAT={float:1};const need=new Set(H.out?[]:C.pips);
  const lands=hand.filter(h=>h.land);if(lands.length){let best=lands[0],bs=-Infinity;for(const l of lands){let cols=l.cols;if(l.fetch){const t=fetchTarget(l,lib,need);cols=t?t.cols:[]}
    const sc=cols.filter(x=>need.has(x)).length*3+cols.length+(l.cradle?(bf.filter(p=>p.cre).length>1?2:-2):0)+(l.minamo&&H.out?2:0);if(sc>bs){bs=sc;best=l}}
   hand.splice(hand.indexOf(best),1);let L=best;if(best.fetch){const t=fetchTarget(best,lib,need);if(t){lib.splice(lib.indexOf(t),1);L=t}else L=null}if(L)bf.push({...L,sick:false,used:false})}
  const srcs=()=>{const s=[];const creN=bf.filter(p=>p.cre).length+(H.out?1:0);
   for(const p of bf){if(p.used)continue;if(p.land){if(p.cradle){for(let k=0;k<creN;k++)s.push({p,cols:['G']})}else if(!p.minamo||!H.out)s.push({p,cols:p.cols.length?p.cols:['C']});if(p.aura)s.push({p,cols:['W','U','B','R','G'],aura:1})}
    else if(p.cols.length&&!(p.cre&&p.sick&&!(H.out&&C.haste))){s.push({p,cols:p.cols});if(p.twoMana)s.push({p,cols:['C']});if(kinnan())s.push({p,cols:['C'],kin:1})}}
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
  const freeMana=()=>{for(const x of hand.slice())if(!x.land&&x.cmc===0&&x.cols.length&&!x.diamond&&!x.chrome&&!x.cz){hand.splice(hand.indexOf(x),1);bf.push({...x,sick:false,used:false})}};
  const enter=(h,cast)=>{bf.push({...h,sick:true,used:false});if(cast)spells++;if(h.ctN){const n=h.ctN>0?h.ctN:Math.min(3,bf.filter(p=>p.cre).length-1);for(let k=0;k<n;k++)hand.push({name:'#tutor'+T+'.'+bf.length+'.'+k,cmc:0,bp:0,land:false,cre:false,spell:true,cols:[],rit:0,tut:{f:'any',dest:'hand',extra:0,pact:true},c:{oracle:'',type:'Sorcery',name:'#tutor'}})}if(h.lifeB&&!H.kr&&!C.lifeB){H.kr=true;const cut=x=>x.bp?{...x,cmc:Math.max(0,x.cmc-x.bp),c0:x.c0!=null?Math.max(0,x.c0-x.bp):undefined}:x;for(let i=0;i<hand.length;i++)hand[i]=cut(hand[i]);for(let i=0;i<lib.length;i++)lib[i]=cut(lib[i]);for(let i=0;i<gy.length;i++)gy[i]=cut(gy[i])}if(h.selfGy&&!h.spell)toGy(h.selfGy);if(h.drawBig){for(let k=0;k<h.drawBig;k++)draw();freeMana();if(!out.big)out.big=T}
   if(h.untapLands){let n=h.untapLands;for(const p of bf)if(n>0&&p.land&&p.used){p.used=false;n--}}
   if(h.cre&&h.cmc>=4&&cast&&H.out&&C.grows){H.power++;draw();bigs++;if(!out.follow)out.follow=T}
   untapAfter(h.cre);checkCombo()};
  const toGy=g=>{if(!g)return;if(g.pick){for(let k=0;k<g.n;k++){const cands=lib.filter(y=>y.cre);if(!cands.length)break;const x=((hand.some(h=>h.cheat==='rean')||C.massC)&&!gy.some(z=>z.drawBig)&&cands.find(y=>y.drawBig))||cands.find(y=>D.combos.some(c=>c.includes(ckey(y.name))&&!gy.some(z=>ckey(z.name)===ckey(y.name))))||cands.sort((a,b)=>b.cmc-a.cmc)[0];lib.splice(lib.indexOf(x),1);gy.push(x)}}
   else for(let k=0;k<g.n&&lib.length;k++)gy.push(lib.shift())};
  const checkCombo=()=>{if(out.combo)return;if(C.helga&&H.out&&(has('alarm')||bf.some(p=>p.chakEvery))&&[...bf,...hand].some(x=>x.bouncer&&x.cre&&x.cmc>=4&&x.cmc<=H.power+kinnan())){out.combo=T;return}const on=new Set(bf.map(p=>ckey(p.name)));if(H.out)on.add(ckey(C.c.name));if(D.combos.some(c=>c.every(n=>on.has(n))))out.combo=T};
  out.mana[T]=units()+bf.filter(p=>p.cmdOnly&&!p.used).length*3+hand.filter(h=>h.rit).reduce((g,h)=>g+Math.max(0,h.rit-h.cmc),0);
  /* combo planner: can a combo be finished this turn from the battlefield, hand and tutors in hand?
     Counts total mana only, not colours, so it reads a little optimistic. */
  const avail=()=>units()+pool;
  const ritGain=skip=>{let m=avail(),g=0;for(const h of hand.filter(h=>h.rit&&!skip.includes(ckey(h.name))).sort((a,b)=>a.cmc-b.cmc))if(m+g>=h.cmc&&h.rit>h.cmc)g+=h.rit-h.cmc;return g};
  const mC=()=>H.kr?Math.max(0,C.massC-(C.massB||0)):C.massC,byCmc=(a,b)=>a.cmc-b.cmc;
  const tryCombo=()=>{if(out.combo)return true;const onBf=new Set(bf.map(p=>ckey(p.name)));if(H.out)onBf.add(ckey(C.c.name));
   const dOut=bf.some(p=>/discard a card(?:, sacrifice [^:]{0,40})?: |draw two cards, then discard three/i.test(p.c?.oracle||''))||[...bf,...hand].some(p=>/discard your hand, sacrifice/i.test(p.c?.oracle||'')),back=gy.filter(y=>y.cre).concat(dOut?hand.filter(y=>y.cre&&!y.cz):[]);
   for(const cb of D.combos){let cost=0,used=new Set(),ok=true,trUse=0,tapUse=false,massPaid=false,eCap=0,ft=0,kr=!!H.kr||!!C.lifeB;const pc=y=>kr&&!H.kr&&!C.lifeB?Math.max(0,y.cmc-(y.bp||0)):y.cmc;
    {const eng=back.filter(y=>y.ctN&&!cb.includes(ckey(y.name)));if(eng.length&&((H.out&&C.massC&&!H.massed)||hand.some(y=>y.mass))){massPaid=true;cost+=H.out&&C.massC?mC():(hand.find(y=>y.mass)||{cmc:3}).cmc;ft=eng.reduce((a,y)=>a+(y.ctN<0?Math.min(3,back.length-1):y.ctN),0);if(back.some(y=>y.lifeB))kr=true}}
    for(const k of cb){if(onBf.has(k))continue;if(k===ckey(C.c.name)){cost+=C.cmc;continue}
     const h=hand.find(x=>ckey(x.name)===k);if(h&&h.cre&&(massPaid||(H.out&&C.massC&&!H.massed)||hand.some(y=>y.mass))&&(bf.some(p=>/discard a card(?:, sacrifice [^:]{0,40})?: |draw two cards, then discard three/i.test(p.c?.oracle||''))||[...bf,...hand].some(p=>/discard your hand, sacrifice/i.test(p.c?.oracle||'')))){if(!massPaid){massPaid=true;cost+=H.out&&C.massC?mC():(hand.find(y=>y.mass)||{cmc:3}).cmc}continue}if(h){cost+=h.cmc;continue}
     const g=gy.find(y=>ckey(y.name)===k&&y.cre);
     if(g){if(!massPaid){const ms=H.out&&C.massC&&!H.massed?mC():(()=>{const m=hand.find(y=>y.mass);return m?m.cmc:null})();if(ms!=null){massPaid=true;cost+=ms;continue}}else continue;
      const r=hand.find(y=>y.cheat==='rean'&&!used.has(y));if(r){used.add(r);cost+=r.cmc;continue}ok=false;break}
     const x=lib.find(y=>ckey(y.name)===k);if(!x){ok=false;break}
     /* a creature piece still in the library can go to the graveyard with an entomb-style card (Buried Alive
        takes three) and come back with the mass reanimation - or a tutor finds that entomb card first */
     if(x.cre&&(massPaid||(H.out&&C.massC&&!H.massed)||hand.some(y=>y.mass))){
      if(eCap>0){eCap--;if(!massPaid){massPaid=true;cost+=H.out&&C.massC?mC():(hand.find(y=>y.mass)||{cmc:3}).cmc}continue}
      const e=hand.find(y=>y.selfGy?.pick&&!used.has(y));
      if(e){used.add(e);cost+=e.cmc;eCap=e.selfGy.n-1;if(!massPaid){massPaid=true;cost+=H.out&&C.massC?mC():(hand.find(y=>y.mass)||{cmc:3}).cmc}continue}
      const le=lib.find(y=>y.selfGy?.pick&&y.selfGy.n>=2),t=le&&hand.find(y=>y.tut&&!used.has(y)&&y.tut.dest!=='top'&&tutFits(y.tut,le));
      if(t){used.add(t);cost+=(t.tut.pact?0:t.cmc)+t.tut.extra+le.cmc;eCap=le.selfGy.n-1;if(!massPaid){massPaid=true;cost+=H.out&&C.massC?mC():(hand.find(y=>y.mass)||{cmc:3}).cmc}continue}}
     if(ft>0){if(!x.cre){ft--;cost+=pc(x);continue}
      const e=[...hand,...lib].filter(y=>y.selfGy?.pick&&!y.land&&!used.has(y)).sort(byCmc)[0],r=[...hand,...lib].filter(y=>y.cheat==='rean'&&!y.land&&!used.has(y)&&y!==e).sort(byCmc)[0],n=(e&&!hand.includes(e)?1:0)+(r&&!hand.includes(r)?1:0);
      if(e&&r&&ft>=n){ft-=n;used.add(e);used.add(r);cost+=pc(e)+pc(r);continue}}
     if(H.out&&C.ctut&&tutFits(C.ctut,x)&&(H.trs||0)-trUse>=C.ctut.n){trUse+=C.ctut.n;continue}
     if(H.out&&C.ctap&&!tapUse&&!H.used&&(!H.sick||C.hasteSrc)&&!x.cre&&/artifact/i.test(front(x.c))&&bf.some(p=>p.cre&&/artifact/i.test(front(p.c)))){tapUse=true;cost+=0;continue}
     const t=hand.find(y=>y.tut&&!used.has(y)&&y.tut.dest!=='top'&&!cb.includes(ckey(y.name))&&tutFits(y.tut,x));if(!t){ok=false;break}
     used.add(t);cost+=(t.tut.pact?0:t.cmc)+t.tut.extra+(t.tut.dest==='bf'?0:x.cmc)}
    if(ok&&cost<=avail()+ritGain(cb)+Math.max(0,(H.trs||0)-trUse)){out.combo=T;return true}}return false};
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
  const ritsNow=()=>hand.filter(h=>h.rit>h.cmc&&!h.land&&!/discard your hand/i.test(h.c?.oracle||'')),ritUp=need=>{while(avail()<need){const r=ritsNow().filter(h=>h.cmc<=avail()).sort((a,b)=>(b.rit-b.cmc)-(a.rit-a.cmc))[0];if(!r||!payNow([],r.cmc,false))return false;hand.splice(hand.indexOf(r),1);spells++;gy.push(r);float+=r.rit}return true};
  const engC=y=>y.cre&&(y.drawBig||y.ctN),ledNow=()=>[...bf.filter(p=>!(p.cre&&p.sick)),...hand.filter(h=>h.cmc===0&&!h.land)].find(p=>/discard your hand, sacrifice/i.test(p.c?.oracle||'')),bazNow=()=>bf.some(p=>/discard a card(?:, sacrifice [^:]{0,40})?: |draw two cards, then discard three/i.test(p.c?.oracle||'')),
   massGo=()=>gy.some(engC)||((ledNow()||bazNow())&&hand.some(y=>engC(y)&&!y.cz));
  if(!H.out&&C.massC&&massGo()&&avail()+ritsNow().reduce((g,h)=>g+h.rit-h.cmc,0)+(ledNow()?3:0)>=C.cmc+C.massC)ritUp(C.cmc);
  if(!H.out&&C.red&&!C.massC){const cA=()=>srcs().length+pool;if(cA()<C.cmc&&cA()+ritsNow().reduce((g,h)=>g+h.rit-h.cmc,0)>=C.cmc)while(cA()<C.cmc){const r=ritsNow().filter(h=>h.cmc<=avail()).sort((a,b)=>(b.rit-b.cmc)-(a.rit-a.cmc))[0];if(!r||!payNow([],r.cmc,false))break;hand.splice(hand.indexOf(r),1);spells++;gy.push(r);float+=r.rit}}
  /* Dargo: sacrifice artifacts and creatures as he's cast, {2} less each (rocks tap for mana first, then go) */
  if(!H.out){const fod=C.sacRed?bf.filter(p=>!p.land&&(p.cre||/artifact/i.test(front(p.c)))&&!D.combos.some(c=>c.includes(ckey(p.name)))):[],k=Math.min(fod.length,Math.ceil(C.generic/2));if(payNow(C.pips,Math.max(0,C.generic-2*k),true)){if(k){fod.sort((a,b)=>(b.used?1:0)-(a.used?1:0));for(const p of fod.slice(0,k)){const i=bf.indexOf(p);if(i>=0)bf.splice(i,1)}}H.out=true;H.sick=true;H.since=T;spells++;out.cmdr=T;if(C.lifeB){const cut=x=>x.bp?{...x,cmc:Math.max(0,x.cmc-x.bp),c0:x.c0!=null?Math.max(0,x.c0-x.bp):undefined}:x;for(let i=0;i<hand.length;i++)hand[i]=cut(hand[i]);for(let i=0;i<lib.length;i++)lib[i]=cut(lib[i])}untapAfter(true);checkCombo()}}
  // main loop: cast what helps most, use tutors when there's nothing good to cast
  const artN=()=>bf.filter(p=>/artifact/i.test(front(p.c))).length,creN2=()=>bf.filter(p=>p.cre).length+(H.out?1:0),
   redsNow=()=>{const r=bf.filter(p=>p.red&&!(p.red.tap&&p.sick)).map(p=>p.red);if(H.out&&C.red&&!(C.red.tap&&H.sick))r.push(C.red);return r},
   priceOf=(h,rs)=>{const base=h.c0!=null?h.c0:h.cmc;let off=0;for(const r of rs){if(r.f==='cre'&&!h.cre||r.f==='spell'&&!h.spell||r.f==='noncre'&&h.cre)continue;if(r.cols&&r.cols.length&&!r.cols.some(x=>(h.cl||[]).includes(x)))continue;off+=r.kind==='artifacts'?artN():r.kind==='creatures'?creN2():r.kind==='power'?(H.power||1):r.kind==='flat'?(r.n||1):0}return Math.max(Math.min(base,h.pips||0),base-off)},
   reprice=()=>{const rs=redsNow();if(!rs.length&&!H.priced)return;H.priced=rs.length>0;for(const z of[hand,lib,gy])for(let i=0;i<z.length;i++){const h=z[i];if(h.land)continue;const n=priceOf(h,rs);if(n!==h.cmc)z[i]={...h,cmc:n,c0:h.c0!=null?h.c0:h.cmc}}},
   stormOn=()=>(H.out&&C.red&&(C.red.kind==='artifacts'||C.red.kind==='creatures'))||bf.some(p=>p.pe||p.spellMana),
   stormStep=()=>{reprice();const ok=h=>!h.land&&!h.cz&&!h.cmdOnly&&(h.cols.length||h.dig||h.dr||h.rehand||h.rit>h.cmc||h.pe||h.spellMana||h.sp||(h.cmc===0&&!h.spell))&&h.cmc<=avail(),
     pr=h=>h.cmc===0?0:h.rit>h.cmc?1:h.cols.length?2:h.dig||h.rehand?3:4,h=hand.filter(ok).sort((a,b)=>pr(a)-pr(b)||a.cmc-b.cmc)[0];
    if(!h||!payNow([],h.cmc,false))return false;hand.splice(hand.indexOf(h),1);
    if(h.spell){spells++;if(h.rit)float+=h.rit;gy.push(h)}else enter(h,true);
    for(const p of bf)if(p.spellMana&&p.name!==h.name)float+=p.spellMana;if(bf.some(p=>p.pe&&p.name!==h.name))for(const p of bf)if(!p.land)p.used=false;
    if(h.dig){if(h.dig.wheel)for(const x of hand.filter(x=>!x.cz)){hand.splice(hand.indexOf(x),1);gy.push(x)}for(let k=0;k<h.dig.n;k++)draw()}
    else if(h.rehand){const k=hand.filter(x=>!x.cz);for(const x of k){hand.splice(hand.indexOf(x),1);gy.push(x)}for(let j=0;j<k.length;j++)draw()}
    else for(let k=0;k<(h.dr||0);k++)draw();
    if(bf.some(p=>p.sp)){spN++;if(spN>=15)out.combo=T}
    if(!out.big&&spells>=8)out.big=T;checkCombo();return true};
  for(let pass=0;pass<160;pass++){let did=false;reprice();if(tryCombo())break;
   if(!bf.some(p=>p.drawBig)&&!out.rb){const byC=(a,b)=>a.cmc-b.cmc,isR=h=>h.cheat==='rean'&&!h.land,isE=h=>h.selfGy&&h.selfGy.pick&&!h.land,inGy=gy.find(y=>y.drawBig),inLib=lib.find(y=>y.drawBig),inHand=hand.find(y=>y.drawBig);
    if(inGy||inLib||inHand){const tuts=hand.filter(h=>h.tut&&h.tut.f==='any'&&h.tut.dest==='hand'&&h.spell&&!isE(h)&&!isR(h)).sort(byC),use=[];let cost=0,ti=0,ok=true,rs=hand.filter(isR).sort(byC)[0];
     if(!rs){const lr=lib.filter(isR).sort(byC)[0],t=tuts[ti++];if(lr&&t){cost+=t.cmc+(t.tut.extra||0);use.push(t);rs=lr}else ok=false}
     if(ok){cost+=rs.cmc;const outlet=bf.some(p=>/discard a card(?:, sacrifice [^:]{0,40})?: |draw two cards, then discard three/i.test(p.c?.oracle||''));let how=inGy?'gy':null,e=null,lo=null;
      if(!how){e=hand.find(isE);if(e&&inLib){how='e';cost+=e.cmc}
       else if(inHand&&outlet)how='d';
       else if(inHand&&(lo=hand.find(h=>h.loot&&h!==rs&&!h.drawBig))){how='l';cost+=lo.cmc}
       else if(inLib){e=lib.filter(isE).sort(byC)[0];const t=tuts[ti++];if(e&&t){how='e';cost+=t.cmc+(t.tut.extra||0)+e.cmc;use.push(t)}}}
      const rits=()=>hand.filter(h=>h.rit>h.cmc&&!/discard your hand/i.test(h.c?.oracle||'')&&!use.includes(h)&&h!==rs&&h!==e&&h!==lo);
      if(how&&cost<=avail()+rits().reduce((g,h)=>g+h.rit-h.cmc,0)){
       while(avail()<cost){const r=rits().filter(h=>h.cmc<=avail()).sort((a,b)=>(b.rit-b.cmc)-(a.rit-a.cmc))[0];if(!r||!payNow([],r.cmc,false))break;hand.splice(hand.indexOf(r),1);spells++;float+=r.rit}
       if(avail()>=cost&&payNow([],cost,false)){out.rb=T;const big=inGy||(how==='e'?inLib:inHand);
        for(const x of[...use,rs,e,lo]){if(!x)continue;const i=hand.indexOf(x);if(i>=0)hand.splice(i,1);else{const k=lib.indexOf(x);if(k>=0)lib.splice(k,1)}spells++;if(x.spell)gy.push(x)}
        for(const z of[gy,lib,hand]){const i=z.indexOf(big);if(i>=0){z.splice(i,1);break}}
        if(!out.big)out.big=T;enter(big,false);continue}}}
     if(out.tt!==T&&!out.rb){const tt=hand.filter(h=>h.tut&&h.tut.f==='any'&&h.tut.dest==='top'&&h.spell).sort(byC)[0],need=!hand.some(isR)?lib.filter(isR).sort(byC)[0]:!inGy&&!hand.some(isE)&&!(inHand&&bf.some(p=>/discard a card(?:, sacrifice [^:]{0,40})?: |draw two cards, then discard three/i.test(p.c?.oracle||'')))?lib.filter(isE).sort(byC)[0]:null;
      if(tt&&need&&payNow([],tt.cmc,false)){out.tt=T;hand.splice(hand.indexOf(tt),1);spells++;gy.push(tt);lib.splice(lib.indexOf(need),1);lib.unshift(need);continue}}}}
   if(H.out&&C.massC&&!H.massed&&massGo()){const led=ledNow(),inH=hand.filter(y=>engC(y)&&!y.cz),useLed=led&&(inH.length||!gy.some(engC)||avail()+ritsNow().reduce((g,h)=>g+h.rit-h.cmc,0)<mC());
    if(avail()+ritsNow().reduce((g,h)=>g+h.rit-h.cmc,0)+(useLed?3:0)>=mC()){
     if(!useLed)ritUp(mC());else{ritUp(Math.max(0,mC()-3));const i=bf.indexOf(led);if(i>=0)bf.splice(i,1);else hand.splice(hand.indexOf(led),1);float+=3;for(const x of hand.filter(y=>!y.cz&&!y.land)){hand.splice(hand.indexOf(x),1);gy.push(x)}}
     if(!useLed&&!gy.some(engC)&&bazNow())for(const x of hand.filter(y=>y.cre&&!y.cz).sort((a,b)=>(engC(b)?1:0)-(engC(a)?1:0)).slice(0,3)){hand.splice(hand.indexOf(x),1);gy.push(x)}
     if(payNow([],mC(),false)){H.massed=true;if(!out.big)out.big=T;for(const x of gy.filter(y=>y.cre)){gy.splice(gy.indexOf(x),1);enter(x,false)}continue}}}
   if(C.massC&&!H.massed&&!massGo()&&out.ms!==T){const tc=h=>(h.tut.pact?0:h.cmc)+(h.tut.extra||0),ts=hand.filter(h=>h.tut&&h.tut.f==='any'&&!h.land&&!h.cre&&!(h.selfGy&&h.selfGy.pick)&&tc(h)<=avail()).sort((a,b)=>tc(a)-tc(b)),t=ts.find(h=>h.tut.dest!=='top')||ts[0];
    const want=hand.some(y=>engC(y)&&!y.cz)?lib.find(y=>!y.land&&y.cmc===0&&/discard your hand, sacrifice/i.test(y.c?.oracle||'')):lib.some(engC)&&!hand.some(y=>y.selfGy&&y.selfGy.pick&&!y.land)?lib.filter(y=>y.selfGy&&y.selfGy.pick&&!y.land).sort(byCmc)[0]:null;
    if(t&&want&&payNow([],tc(t),false)){out.ms=T;hand.splice(hand.indexOf(t),1);spells++;if(t.spell)gy.push(t);lib.splice(lib.indexOf(want),1);if(t.tut.dest==='top')lib.unshift(want);else hand.push(want);continue}}
   {const rs=hand.filter(h=>h.cheat==='rean'&&!h.land).sort((a,b)=>a.cmc-b.cmc)[0],sc=y=>!y.cre||y.drawBig?0:D.combos.some(c=>c.includes(ckey(y.name)))?2:y.cmc>=6?1:0,t=rs&&gy.filter(y=>sc(y)).sort((a,b)=>sc(b)-sc(a)||b.cmc-a.cmc)[0];
    if(t&&payNow([],rs.cmc,false)){hand.splice(hand.indexOf(rs),1);spells++;gy.splice(gy.indexOf(t),1);if(t.cmc>=6&&!out.big)out.big=T;enter(t,false);continue}}
   {const g=hand.find(h=>h.selfGy&&!h.land&&(h.selfGy.pick||h.selfGy.n>=2)&&(D.combos.some(c=>c.some(n=>lib.some(y=>ckey(y.name)===n)))||C.massC||hand.some(y=>y.cheat==='rean'))&&h.cmc<=avail());
    if(g&&payNow([],g.cmc,false)){hand.splice(hand.indexOf(g),1);spells++;if(g.spell){toGy(g.selfGy);gy.push(g)}else enter(g,true);continue}}
   const castBig=h=>{let needM=h.cmc;if(pool<needM&&!tapHelga())minamo()&&tapHelga();const fromPool=Math.min(pool,needM);if(!payNow([],needM-fromPool,false))return false;pool-=fromPool;hand.splice(hand.indexOf(h),1);enter(h,true);return true};
   const castOther=h=>{if(!payNow([],h.cmc,false))return false;hand.splice(hand.indexOf(h),1);enter(h,true);return true};
   const piece=h=>D.combos.some(c=>c.includes(ckey(h.name)));
   const bigs_=hand.filter(h=>h.cre&&h.cmc>=4).sort((a,b)=>(piece(b)?1:0)-(piece(a)?1:0)||(b.untapLands-a.untapLands)||a.cmc-b.cmc);
   if(H.out){const eng=hand.find(h=>(h.alarm||h.kinnan)&&!(h.cre&&h.cmc>=4));if(eng&&castOther(eng)){continue}}
   if(H.out)for(const h of bigs_){if(castBig(h)){did=true;break}}
   if(did)continue;
   const rest=hand.filter(h=>!h.land&&!h.guide&&!h.tutH&&!h.tutB&&(h.cols.length||(piece(h)&&!h.spell)||h.alarm||h.chakram||h.kinnan||h.lifeB||(C.atkPut&&h.cre&&h.cmc<=3&&!(C.atkPut.non&&ofTribe(h.c,C.atkPut.non)))||(C.trTribe&&(ofTribe(h.c,C.trTribe)||/\bcrew \d|tap an untapped (?:creature|\w+) you control/i.test(h.c?.oracle||''))))&&!(h.cre&&h.cmc>=4)).sort((a,b)=>(piece(b)||b.alarm?1:0)-(piece(a)||a.alarm?1:0)||a.cmc-b.cmc);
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
   if(!did&&!out.combo&&stormOn()&&stormStep())did=true;
   if(!did)break}
  if(C.atkCast&&H.out&&!out.combo&&(!H.sick||C.haste||has('hasteAll'))){let trig=1,chain=0,hit=false;
   while(trig>0&&lib.length&&chain<8){trig--;for(const x of lib.splice(0,C.atkCast)){if(x.land||x.cre)continue;spells++;if(x.chain){trig++;chain++}if(x.cmc>=4)hit=true;if(!x.spell&&x.cols.length)bf.push({...x,sick:false,used:false})}}
   if(chain>=2)out.combo=T;if((hit||chain)&&!out.big)out.big=T}
  if(C.atkPut&&H.out&&!out.combo){const A=C.atkPut,att=bf.filter(p=>p.cre&&!p.sick&&!p.land&&!(A.non&&ofTribe(p.c,A.non))).length+(A.non&&ofTribe(C.c,A.non)?0:(H.sick&&!C.haste?0:1));let hit=0;
   for(let k=0;k<att&&lib.length;k++){const top=lib.splice(0,A.n),cand=top.filter(x=>x.cre&&ofTribe(x.c,A.get)),pick=cand.find(x=>D.combos.some(c=>c.includes(ckey(x.name))))||cand.sort((a,b)=>b.cmc-a.cmc)[0];
    for(const x of top)if(x!==pick)lib.push(x);if(pick){hit++;bf.push({...pick,sick:false,used:true});if(pick.cmc>=4&&!out.follow)out.follow=T}}
   if(hit){H.put=(H.put||0)+hit;checkCombo();if(H.put>=2&&!out.big)out.big=T}}
  // engine online: the turn the game starts getting away from the table
  const cre=bf.filter(p=>p.cre).length;if(!out.big&&(bigs>=3||(H.out&&(has('alarm')||has('chakram'))&&cre>=3)||(T>1&&out.mana[T]>=6&&out.mana[T]>=2*(out.mana[T-1]||1))||out.combo===T||made+units()>=10))out.big=T;
  out.hand[T]=hand.filter(h=>!h.cz).length;out.power[T]=H.out?H.power:0}
 return out}
/* development game: a plain goldfish of how a normal deck uses its mana. Each turn it draws, plays
   a land, then casts the biggest card it can pay for (creatures, removal, draw, its commander...),
   counting mana rocks and dorks (dorks a turn late). Colours aren't tracked, so it reads slightly
   generous for clunky mana bases. Returns the mana value put to use by the end of each turn. */
function devPlay(D,hand,lib,onPlay,turns=5){hand=hand.filter(h=>!h.cz).slice();lib=lib.slice();const bf=[],out=[0],gy=[];let spent=0,cmdrOut=false,cmdrTurn=0,counters=0,dmg=0,cd=0,pumpOne=0,anthem=0,hasteOn=false,cds=false,cinf=false,freeAll=false,mult=1,f1=0,ft=0;const eqs=[];out.dmg=[0];out.kill=0;out.tk=0;
 const eqv=e=>(e.pump||0)+(e.gds?4:0)+(e.ginf?4:0),attach=e=>{const i=eqs.indexOf(e);if(i>=0)eqs.splice(i,1);pumpOne+=e.pump||0;if(e.gds)cds=true;if(e.ginf)cinf=true};
 if(D.volt===undefined)D.volt=D.lib.filter(x=>x.eq&&eqv(x)>=2).length>=4;
 const C=D.cmdr,draw=()=>{if(lib.length)hand.push(lib.shift())};
 const CR=C.red||null,reds=T=>{const r=bf.filter(p=>p.red&&!p.sick).map(p=>({...p.red,pw:p.power||1}));if(CR&&cmdrOut&&(!CR.tap||cmdrTurn<T))r.push({...CR,pw:(C.power||1)+counters});return r};
 const costOf=(c,T)=>{let off=0;for(const r of reds(T)){
   if(r.f==='cre'&&!c.cre||r.f==='spell'&&!c.spell||r.f==='noncre'&&c.cre)continue;
   if(r.cols.length&&!r.cols.some(x=>(c.cl||[]).includes(x)))continue;
   off+=r.kind==='life'?LIFE_LOST:r.kind==='power'?r.pw:r.kind==='counters'?counters:r.kind==='artifacts'?bf.filter(p=>p.art).length:r.kind==='creatures'?bf.filter(p=>p.cre).length:r.kind==='flat'?r.n:0}
  return Math.max(c.pips||0,(c.cmc||0)-off)};
 for(let T=1;T<=turns;T++){if(!(onPlay&&T===1))draw();bf.forEach(p=>p.sick=false);
  const li=hand.findIndex(h=>h.land);if(li>=0){const l=hand.splice(li,1)[0];bf.push({land:1,n:l.cradle?0:1,sick:false})}
  for(const h of hand.slice())if(!h.land&&h.cmc===0&&h.cols.length&&!h.cmdOnly){hand.splice(hand.indexOf(h),1);bf.push({n:h.twoMana?2:1,sick:false})}
  let m=bf.reduce((a,p)=>a+(p.sick?0:p.n),0)+hand.filter(h=>h.guide).length;
  const equipNow=()=>{if(!cmdrOut)return;if(freeAll)for(const e of eqs.slice())attach(e);for(const e of eqs.slice().sort((a,b)=>eqv(b)-eqv(a)))if(e.eqc<=m){m-=e.eqc;spent+=e.eqc;attach(e)}};
  for(let g=0;g<15&&m>0;g++){equipNow();
   if(D.volt&&!eqs.some(e=>eqv(e)>=3)&&!hand.some(h=>h.eq&&eqv(h)>=3)){const free=freeAll||C.freeAtt,sc=x=>eqv(x)/(free?1:1+x.eqc/2),t=hand.filter(h=>h.tut&&!h.land&&(h.tut.pact?0:h.cmc)+(h.tut.extra||0)<=m).sort((a,b)=>a.cmc-b.cmc).find(h=>lib.some(x=>x.eq&&eqv(x)>=2&&tutFits(h.tut,x)));
    if(t){const x=lib.filter(y=>y.eq&&eqv(y)>=2&&tutFits(t.tut,y)).sort((a,b)=>sc(b)-sc(a))[0];hand.splice(hand.indexOf(t),1);m-=(t.tut.pact?0:t.cmc)+(t.tut.extra||0);spent+=t.cmc;lib.splice(lib.indexOf(x),1);if(t.tut.dest==='top')lib.unshift(x);else hand.push(x);continue}}
   /* a ritual goes first when its extra mana lets something bigger come down this turn; it's a
      conversion, so its own cost isn't counted as development */
   const rits=hand.filter(h=>h.rit>h.cmc&&h.cmc<=m).sort((a,b)=>(b.rit-b.cmc)-(a.rit-a.cmc));
   if(rits.length){const r=rits[0],after=m-r.cmc+r.rit,big=hand.some(h=>!h.land&&!h.rit&&h!==r&&costOf(h,T)>m&&costOf(h,T)<=after)||(!cmdrOut&&C.cmc>m&&C.cmc<=after);
    if(big){hand.splice(hand.indexOf(r),1);m=after;continue}}
   /* cheats first: a 5+ mana creature put in for much less is the best play there is */
   const fat=a=>a.filter(x=>x.cre&&x.cmc>=5).sort((p,q)=>q.cmc-p.cmc)[0];
   let did=false;
   for(const ch of hand.filter(h=>h.cheat&&costOf(h,T)<=m)){
    let target=null,src=null;
    if(ch.cheat==='hand'){target=fat(hand.filter(x=>x!==ch));src=hand}
    else if(ch.cheat==='lib'){target=fat(lib);src=lib}
    else{target=fat(gy);src=gy;
     if(!target){const e=hand.find(h=>h.entomb&&costOf(h,T)+costOf(ch,T)<=m),big=fat(lib);
      if(e&&big){hand.splice(hand.indexOf(e),1);m-=costOf(e,T);spent+=e.cmc;lib.splice(lib.indexOf(big),1);gy.push(big);target=big;src=gy}}}
    if(!target||costOf(ch,T)>m)continue;
    m-=costOf(ch,T);hand.splice(hand.indexOf(ch),1);src.splice(src.indexOf(target),1);spent+=ch.cmc+target.cmc;bf.push({n:0,sick:true,cre:true,power:target.pw||1});did=true;break}
   if(did)continue;
   const opts=hand.filter(h=>!h.land&&!h.guide&&!h.cmdOnly&&!h.rit&&!h.cheat&&!h.ps&&h.cmc>0&&costOf(h,T)<=m);
   const cm=!cmdrOut&&C.cmc>0&&C.cmc<=m;
   const c=opts.sort((a,b)=>b.cmc-a.cmc)[0];
   if(cm&&(!c||C.cmc>=c.cmc||D.volt||C.oppAtk||C.freeAtt)){cmdrOut=true;cmdrTurn=T;m-=C.cmc;spent+=C.cmc;continue}
   if(!c)break;const pay=costOf(c,T);hand.splice(hand.indexOf(c),1);m-=pay;spent+=c.cmc;   // counts the card's full mana value: that's the development it bought
   if(c.cre&&CR&&CR.kind==='counters'&&cmdrOut)counters++;
   if(!c.spell){anthem+=c.anthem||0;if(c.hasteAll)hasteOn=true;if(c.freeEq)freeAll=true;if(c.mult)mult=Math.max(mult,c.mult);if(c.eq&&eqv(c)>0)eqs.push(c);else{pumpOne+=c.pump||0;if(c.gds)cds=true;if(c.ginf)cinf=true}}
   if(c.tok)for(let k=0;k<c.tok.n;k++)bf.push({n:0,sick:true,cre:true,power:c.tok.p});
   if(!c.spell&&(c.red||c.cre||/artifact/i.test(front(c.c))))bf.push({n:0,sick:c.cre,c:c.c,red:c.red,power:+(c.c.pw??c.c.power??1)||1,cre:c.cre,art:/artifact/i.test(front(c.c))});
   if(!c.spell&&c.cols.length){const n=c.twoMana?2:1;if(c.cre)bf.push({n,sick:true});else{bf.push({n,sick:false});m+=n}}
   if(c.dig&&!c.dig.naus)for(let k=0;k<Math.min(3,c.dig.n);k++)draw();
   if(c.loot){draw();const b=fat(hand);if(b){hand.splice(hand.indexOf(b),1);gy.push(b)}}
   if(c.entomb){const b=fat(lib);if(b){lib.splice(lib.indexOf(b),1);gy.push(b)}}}
  equipNow();
  {const att=bf.filter(p=>p.cre&&p.power&&(hasteOn||!p.sick)),on=cmdrOut&&(cmdrTurn<T||hasteOn||C.haste);let add=0,dbl=1,tds=false;
   if(on){if(C.freeAtt&&eqs.length)attach(eqs.slice().sort((a,b)=>eqv(b)-eqv(a))[0]);
    for(const h of hand.filter(x=>x.ps).sort((a,b)=>a.cmc-b.cmc))if(h.cmc<=m){m-=h.cmc;spent+=h.cmc;hand.splice(hand.indexOf(h),1);add+=h.ps.add;if(h.ps.dbl)dbl*=2;if(h.ps.ds)tds=true}}
   if(C.atkPut&&cmdrOut){const A=C.atkPut,n=att.filter(p=>!(A.non&&p.c&&ofTribe(p.c,A.non))).length;
    for(let k=0;k<n&&lib.length;k++){const top=lib.splice(0,A.n),pick=top.filter(x=>x.cre&&ofTribe(x.c,A.get)).sort((a,b)=>(b.pw||1)-(a.pw||1))[0];for(const x of top)if(x!==pick)lib.push(x);if(pick){const e={n:0,sick:false,cre:true,power:pick.pw||1,c:pick.c};bf.push(e);att.push(e)}}}
   const base=on?((C.power||1)+counters+pumpOne+anthem)*(C.dstrike||cds?2:1)*mult:0,big=on?((C.power||1)+counters+pumpOne+anthem+add)*dbl*(C.dstrike||cds||tds?2:1)*mult:0,
    rest=att.reduce((a,p)=>a+p.power,0)+anthem*att.length+(on||!att.length?0:pumpOne),per=cinf?10:21;
   dmg+=big+rest;cd+=big;out.dmg[T]=dmg;
   f1+=big/per+rest/40+(C.oppAtk&&cmdrOut?2*base/per:0);ft+=big/per+rest/40+(C.oppAtk&&cmdrOut?3*base/per:0);
   if(!out.kill&&f1>=1)out.kill=T;if(!out.tk&&ft>=3)out.tk=T}
  out[T]=spent}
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
/* Each measured part may run past its target (up to 1.6x), and the total eases toward the top
   instead of stopping at 10, so a great deck still reads above a merely good one. */
const cp=x=>cl(x,0,1.6),soft=s=>s<=0.85?Math.max(0,s):0.85+0.15*(1-Math.exp(-(s-0.85)/0.15));
const freeSpell=c=>{const o=c.oracle||'';return c.cmc===0||/rather than pay this spell's mana cost|without paying its mana cost/i.test(o)||/or you lose the game/i.test(o)};
const staxCard=c=>{const o=c.oracle||'';return !/untap all/i.test(o)&&/(can't cast more than one|each player can't|your opponents can't|spells? (your opponents cast )?costs? \{?\d\}? more|don't untap|abilities of [^.]{0,60}can't be activated|counter that spell|don't cause abilities to trigger|can't (enter|cast spells) from|players can't (cast|search|activate)|costs? \{\d\} more to cast for each)/i.test(o)};
// cards that only protect your own spells, tutors, and lands without a channel answer aren't interaction
const stopsOthers=c=>/(counter target|exile (any number of )?target spells?|target (creature |noncreature )?spell.{0,60}(top|bottom) of|deals damage .{0,40}to (up to one )?(other )?target creature|(destroy|exile) target (artifact|creature|enchantment|permanent|nonland|planeswalker)|return (up to one )?target (nonland )?(spell or )?(creature|permanent)(?! you control).{0,30}to its owner's hand|split second|(?:change the target of|choose new targets for) target (?:spell|ability|instant|sorcery)|target (?:noncreature |instant or sorcery )?spell an opponent controls)/i.test(c.oracle||'')||(/each (?:player|opponent) discards their hand(?![^.]*draw)/i.test(c.oracle||'')&&!/draws? (?:seven|five|four|that many) cards/i.test(c.oracle||''));
const onlyMine=c=>{const t=(c.oracle||'').match(/target [^.,;]*/gi);return !!t&&t.every(x=>/you control/i.test(x))&&!/counter target|opponent|each player/i.test(c.oracle||'')};
const notInteraction=e=>{const c=e.card,o=c.oracle||'',r=rolesOf(e);if(onlyMine(c))return true;if(/pay \d{2,} life:/i.test(o))return true;if(cheatOf(c)==='rean')return true;if(isLand(c))return !/channel/i.test(o);if(r.includes('tutor'))return true;const tg=o.match(/target [^.,;]*/gi)||[];if(tg.length&&tg.every(x=>/you control|you own/i.test(x))&&!r.includes('counter')&&!staxCard(c))return true;if(/(this spell|that spell|it) can't be countered/i.test(o)&&!/counter target/i.test(o)&&!r.includes('removal'))return true;return false};
/* ---------- the score itself ----------
   Reads the global `deck` (and `CB`, Commander Spellbook's list, if loaded). tick() lets a
   page stay responsive during the simulated games. Returns {P, power, rec, floor}. */
async function scoreDeck(o={}){RNG=seeded(deckSeed());try{return await scoreDeckRun(o)}finally{RNG=Math.random}}
async function scoreDeckRun({tick=null,N=1500,cal=null}={}){
 const D=simDeck(),inD=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card),lib=inD.filter(e=>e.section==='main');
 const role=k=>lib.filter(e=>rolesOf(e).includes(k)),names=new Set(inD.map(e=>ckey(e.card.name)));
 // simulator, on the play
 let sim=null;if(D){const R=simRule(),z=()=>[0,0,0,0,0,0,0],a={n:0,keep:0,cmdr:z(),follow:z(),big:z(),combo:z(),naus:z(),m4t2:0,hand6:0,dev3:0,dev4:0,dev4n:0,k5:0,k7:0,dmg6:0,kT:0},DN={...D,cmdr:{...D.cmdr,cmc:99,red:null}},curve=Math.max(2,Math.min(4,D.cmdr.cmc-1));
  for(let k=0;k<N;k++){const o=openHand(D,R.keep),g=playOut(D,o.hand,o.lib,true,6);a.n++;if(o.mull<=1)a.keep++;
   for(const key of['cmdr','follow','big','combo','naus'])if(g[key])for(let t=g[key];t<=6;t++)a[key][t]++;if((g.mana[2]||0)>=4)a.m4t2++;a.hand6+=g.hand[6]||0;const dv=devPlay(D,o.hand,o.lib,true,9);a.dev3+=dv[3]||0;a.dev4+=dv[4]||0;if(dv.kill&&dv.kill<=5)a.k5++;if(dv.kill&&dv.kill<=7)a.k7++;for(const t of[4,5,6,7])if(dv.tk&&dv.tk<=t)a['t'+t]=(a['t'+t]||0)+1;a.dmg6+=dv.dmg[6]||0;a.kT+=dv.kill||10;a.dev4n+=devPlay(DN,o.hand,o.lib,true,4)[4]||0;if(k%300===299&&tick)await tick()}
  sim={curve,cmdrOn:a.cmdr[curve]/a.n,follow3:a.follow[3]/a.n,eng4:a.big[4]/a.n,eng5:a.big[5]/a.n,win3:a.combo[3]/a.n,win4:a.combo[4]/a.n,win6:a.combo[6]/a.n,naus4:a.naus[4]/a.n,m4t2:a.m4t2/a.n,keep:a.keep/a.n,hand6:a.hand6/a.n,dev3:a.dev3/a.n,dev4:a.dev4/a.n,dev4n:a.dev4n/a.n,kill5:a.k5/a.n,kill7:a.k7/a.n,tk4:(a.t4||0)/a.n,tk5:(a.t5||0)/a.n,tk6:(a.t6||0)/a.n,tk7:(a.t7||0)/a.n,dmg6:a.dmg6/a.n,killT:a.kT/a.n,name:D.cmdr.c.name.split(',')[0]}}
 // combos fully in the deck
 /* combos fully in the deck, weighted by Commander Spellbook's own bracket tag (Ruthless down to
    Exhibition) and size: a cheap two-card Ruthless win counts most, an incidental four-card
    Exhibition loop barely at all. Average decks are full of combos nobody built toward, so
    counting them all the same blurred the brackets. */
 const TAGW=typeof COMBO_TAGW!=='undefined'?COMBO_TAGW:{R:1,S:0.8,P:0.6,O:0.35,C:0.3,E:0.15};
 const combos=[];let comboPts=0;if(CB)for(const c of CB.combos){const ns=c[1].map(k=>CB.cards[k]);if(ns.length<=4&&!(c[4]||[]).length&&ns.every(n=>names.has(ckey(n)))){combos.push(ns);const w=(TAGW[c[6]]??0.3)*(ns.length<=2?1.3:ns.length===3?1:0.7);ns.w=w;comboPts+=w}}
 {const pk=cmdrPackage();if(pk){const x=[pk.cmdr,`its ${pk.n}-creature package (casting the commander wins)`];x.w=1.3;comboPts+=1.3;combos.push(x)}}
 {const seenX=new Set(combos.map(c=>c.map(ckey).sort().join('|')));for(const l of extraCombos()){const k=l.map(ckey).sort().join('|');if(seenX.has(k))continue;const x=l.slice();x.w=1;comboPts+=1;combos.push(x)}}
 {const L=copyLoops();if(L.length){const n=new Set(L.flatMap(l=>l.slice(1))).size,x=[L[0][0],`any two of its ${n} copy spells (copy loop)`];x.w=Math.min(2.5,0.5*n);comboPts+=x.w;combos.push(x)}}
combos.sort((a,b)=>(b.w||0)-(a.w||0));
 if(D&&D.cmdr.helga){const L=D.lib,unt=L.filter(x=>x.alarm||x.chakEvery),bnc=L.filter(x=>x.bouncer&&x.cre&&x.cmc>=4);
  const seen=new Set(combos.map(c=>c.map(ckey).sort().join('|')));for(const u of unt)for(const b of bnc){const k=[D.cmdr.c.name,u.name,b.name].map(ckey).sort().join('|');if(!seen.has(k)){seen.add(k);{const x=[D.cmdr.c.name,u.name,b.name+` (power ${b.cmc}+)`];x.w=0.8;comboPts+=0.8;combos.push(x)}}}}
 const S={gc:inD.filter(e=>isGC(e.card)||(isAGDeck()&&e.card&&e.card.legal==='banned'))},gc=new Set(S.gc.map(e=>ckey(e.card.name))).size;
 const tut=role('tutor'),draw=role('draw'),ramp=role('ramp'),cmd=inD.find(e=>e.section==='cmdr'),cmdDraws=cmd&&/(you )?draws? (a|two|three|x) cards?/i.test(cmd.card.oracle||'')?4:0;const cmdTut=cmd&&/:[^:]{0,120}search (?:your|their) library for (?!an? (?:basic )?land)|look at the top \w+ cards of your library\. you may put an? \w+ creature card from among them onto the battlefield/i.test((cmd.card.oracle||'').replace(/\n/g,' '))?4:0;
 const inter=lib.filter(e=>{if(notInteraction(e))return false;const r=rolesOf(e);return stopsOthers(e.card)||r.includes('counter')||r.includes('removal')||r.includes('protect')||r.includes('wipe')||staxCard(e.card)});
 const iFree=c=>freeSpell(c)&&!/you may cast a (?:noncreature )?spell from your hand without paying/i.test(c.oracle||''),iw=e=>iFree(e.card)?1.5:e.card.cmc<=1?1.2:e.card.cmc<=2?1:0.6,prot=lib.filter(e=>!inter.includes(e)&&!isLand(e.card)&&/(hexproof|indestructible|phase out|protection from).{0,60}(you control|target)|(creatures|permanents) you control (gain|have) (hexproof|indestructible)|you control[^.]{0,40}(?:gains?|have|has) [^.]{0,30}(?:hexproof|indestructible|protection from|shroud)|you control phases? out|spells? you (?:control|cast)[^.]{0,40}can't be countered/i.test(e.card.oracle||'')),iSum=inter.reduce((x,e)=>x+iw(e),0)+0.5*prot.reduce((x,e)=>x+iw(e),0);
 const P={};
 const fast=lib.filter(e=>!isLand(e.card)&&(e.card.prod||[]).length&&!/(its controller|that player|target opponent|each opponent) creates? .{0,20}treasure/i.test(e.card.oracle||'')&&(e.card.cmc<=1||/exile .{0,40}from your hand: add/i.test(e.card.oracle||''))),slow=ramp.filter(e=>!fast.includes(e)),nonl=lib.filter(e=>!isLand(e.card)),avgMv=nonl.reduce((a,e)=>a+(freeSpell(e.card)?0:e.card.cmc)*e.qty,0)/Math.max(1,nonl.reduce((a,e)=>a+e.qty,0));
 const naus=lib.find(e=>/reveal the top card of your library and put that card into your hand.{0,120}repeat/i.test(e.card.oracle||'')),allMv=lib.reduce((a,e)=>a+(isLand(e.card)?0:e.card.cmc)*e.qty,0)/Math.max(1,lib.reduce((a,e)=>a+e.qty,0)),nausCards=naus?Math.min(60,Math.floor(NAUS_LIFE/Math.max(0.3,allMv))):0;
 const engR=sim?soft(0.4*(D.cmdr.cmc>=2?cp(sim.cmdrOn/0.85):0)+0.3*cp(sim.follow3/0.65)+0.3*cp(sim.eng5/0.4)):0,winR=sim?soft(0.35*cp(sim.win4/0.18)+0.15*cp(sim.win3/0.1)+0.2*cp(fast.length/12)+0.15*cp((2.6-avgMv)/1.2)+0.15*cp(sim.m4t2/0.35)):0,devR=sim?soft(0.6*cp(sim.dev3/10)+0.4*cp(sim.dev4/14)):0,cmbR=sim&&sim.kill5>=0.15?CMBCAP*soft(0.3*cl(sim.tk5/0.5)+0.2*cl(sim.kill5/0.5)+0.2*cp(fast.length/12)+0.15*cp((2.6-avgMv)/1.2)+0.15*cp(sim.m4t2/0.35)):0,useCmb=cmbR>engR&&cmbR>winR&&cmbR>devR,useWin=!useCmb&&winR>engR&&winR>=devR,useDev=!useCmb&&!useWin&&devR>engR;
 const fragile=!!sim&&sim.dev4>0&&sim.dev4n<sim.dev4*0.7;
 /* mana base: lands that enter tapped, and lands that make two or more of the deck's colours */
 const lands=lib.filter(e=>isLand(e.card)),cols=new Set(inD.filter(e=>e.section==='cmdr').flatMap(e=>e.card.ci||[])),
  tapped=lands.filter(e=>/enters (?:the battlefield )?tapped/i.test(e.card.oracle||'')&&!/unless|you may pay 2 life|if you control two or fewer/i.test(e.card.oracle||'')),
  duals=lands.filter(e=>isFetch(e.card)||(e.card.prod||[]).filter(x=>cols.has(x)).length>=2),
  manaNote=lands.length&&cols.size>=2?` Mana base: ${duals.length} of ${lands.length} lands make two or more of your colours${tapped.length?`, ${tapped.length} enter tapped`:''}.`+(tapped.length>=8?' That many tapped lands slows the deck down.':duals.length<cols.size*3?' Few dual lands for this many colours, so expect colour trouble.':''):'';
 P.speed=sim?{sim,cards:{'Fast mana (0–1 mana)':fast,'Other ramp':slow},avgMv,v:10*Math.max(engR,winR,devR,cmbR),parts:useCmb?[['A first opponent dead to combat by turn 5',sim.kill5,0.5],['All three opponents dead to combat by turn 5',sim.tk5,0.5],[`${fast.length} fast mana pieces`,fast.length/12,1],[`Average mana value ${avgMv.toFixed(2)}`,(2.6-avgMv)/1.2,1],['4+ mana on turn 2',sim.m4t2,0.35]]:useDev?[[`Mana put to use by turn 3 (on the play), average ${sim.dev3.toFixed(1)}`,sim.dev3/10,1],[`Mana put to use by turn 4, average ${sim.dev4.toFixed(1)}`,sim.dev4/14,1],[`${sim.name} cast by turn ${sim.curve}`,sim.cmdrOn,0.85]]:useWin?[['Combo assembled by turn 3',sim.win3,0.1],['Combo assembled by turn 4',sim.win4,0.18],[`${fast.length} fast mana pieces`,fast.length/12,1],[`Average mana value ${avgMv.toFixed(2)}`,(2.6-avgMv)/1.2,1],['4+ mana on turn 2',sim.m4t2,0.35]]:[[`${sim.name} cast by turn ${sim.curve}`,sim.cmdrOn,0.85],['A 4+ mana follow-up by turn 3',sim.follow3,0.65],['Engine online by turn 5',sim.eng5,0.4],['Combo assembled by turn 4',sim.win4,0.18]],note2:'Free spells (Force of Will, Daze, Pacts) count as 0 mana value.',note:(useCmb?'Scored as a combat deck: how soon its attacks kill, played alone with no blockers or removal, so real games run slower.':useDev?'Scored on development: each game it plays its best cards every turn, and this counts the mana it puts to use.':useWin?'Scored as a fast-combo deck: how soon it can put a winning combo together.':'Scored on its commander engine: how soon the commander and big follow-ups land.')+` From ${N.toLocaleString()} simulated games on the play.`+(fragile?` Leans heavily on ${sim.name}: without it the deck develops ${Math.round(100*(1-sim.dev4n/sim.dev4))}% slower by turn 4, so removing it slows the deck a lot.`:'')}:{v:0,parts:[],note:'Set a commander to measure speed.'};
 P.consistency={v:10*soft(0.3*cp((tut.length+cmdTut)/9)+0.25*cp((draw.length+cmdDraws)/10)+0.2*cp(ramp.length/14)+0.25*(sim?cp(sim.keep/0.8):0.5)),cards:{Tutors:tut,'Card draw':draw,Ramp:ramp},parts:[[`${tut.length} tutors${cmdTut?` + a repeatable commander tutor (counts as ${cmdTut})`:''}`,(tut.length+cmdTut)/9,1],[`${draw.length} card draw${cmdDraws?` + ${cmd.card.name.split(',')[0]} as an engine (counts as ${cmdDraws})`:''}`,(draw.length+cmdDraws)/10,1],[`${ramp.length} ramp`,ramp.length/14,1],[`Keeps 7 or the free mulligan ${sim?Math.round(sim.keep*100):'—'}% of the time`,sim?sim.keep/0.8:0.5,1]],note:manaNote.trim()};
 P.interaction={v:10*soft(iSum/22),cards:Object.assign({'Free':inter.filter(e=>iFree(e.card)),'1 mana':inter.filter(e=>!iFree(e.card)&&e.card.cmc<=1),'2 mana':inter.filter(e=>!iFree(e.card)&&e.card.cmc===2),'3+ mana':inter.filter(e=>!iFree(e.card)&&e.card.cmc>=3)},prot.length?{'Protection (counts half)':prot}:{}),parts:[[`${inter.length} pieces${prot.length?` and ${prot.length} protection`:''}, weighted (free ×1.5, 1 mana ×1.2, 2 mana ×1, 3+ ×0.6${prot.length?', protection at half':''}): ${iSum.toFixed(1)} of 22`,iSum/22,1]]};
 const cmbPts=sim?CMBK*cl(sim.tk7/0.6):0,lBase=0.3*Math.max(cp(comboPts/3),cmbPts)+0.2*(sim?cp(sim.eng5/0.4):0)+0.15*(sim?cp(sim.hand6/4):0),raw0=0.2*P.speed.v+5*soft(lBase)+0.15*P.consistency.v+0.15*P.interaction.v,gcUse=cl((raw0-GC_GATE[0])/(GC_GATE[1]-GC_GATE[0]),0.25,1);
 P.lethality={v:10*soft(lBase+0.35*cp(gc/6)*gcUse),combos,gc:S.gc.map(e=>e.card.name),parts:[[`${combos.length} combo${combos.length===1?'':'s'} (Commander Spellbook, weighted by its bracket tags), plus commander untap loops`,comboPts/3,1]].concat(sim&&sim.tk7>=0.05?[[`Combat: all three opponents dead by turn 7 in ${Math.round(sim.tk7*100)}% of solo games`,cmbPts,1]]:[]).concat([['Engine online by turn 5',sim?sim.eng5/0.4:0,1],[`${gc} Game Changer${gc===1?'':'s'}`+(gc&&gcUse<0.995?`, counted at ${Math.round(gcUse*100)}% because the rest of the deck scores ${raw0.toFixed(1)} without them`:''),cp(gc/6)*gcUse,1],[`${sim?sim.hand6.toFixed(1):0} cards in hand on turn 6`,sim?sim.hand6/4:0,1]]).concat(naus?[[`Ad Nauseam: average printed mana value ${allMv.toFixed(2)} with lands, about ${nausCards} cards for ${NAUS_LIFE} life${sim?` · resolved by turn 4 in ${Math.round(sim.naus4*100)}% of games`:''}`,nausCards/25,1]]:[])};
 /* weights checked against 1,275 reference decks (precons, EDHREC average decks for every bracket)
    and TopDeck.gg cEDH lists: lethality separates the brackets best; speed now includes how fast a
    normal deck develops (devPlay), not only fast mana and engines */
 const raw=0.2*P.speed.v+0.5*P.lethality.v+0.15*P.consistency.v+0.15*P.interaction.v,power=calibrate(raw,cal);
 let floor=2;try{floor=(await phaseBracket(sim)).tier}catch(e){}
 let nfloor=1;if(isNoctemDeck()){try{nfloor=(await noctemBracket(sim)).tier}catch(e){nfloor=noctemRules().tier}}
 const rec=bandOf(power,floor);
 return{P,power,raw,raw0,rec,floor,nfloor,cal:!!cal}}
function bandOf(power,floor){if(power>=8.6)return[5,'cEDH'];if(power>=8.0)return[5,'High'];
 if(floor>=5)return[5,power>=7.2?'Mid':'Low'];
 if(power>=6.2||floor>=4)return[4,''];
 if(power>=5.2)return[3,'High'];if(power>=4)return[3,'Mid'];
 return floor>=3?[3,'Low']:[2,'']}


/* bracket from Game Changers alone, when the deck has none set */
function deckBracketGuess(){const g=deck.cards.filter(e=>(e.section==='main'||e.section==='cmdr')&&e.card&&isGC(e.card)),gc=g.length,fm=g.filter(e=>PBLN.fm.has(ckey(e.card.name))).length;return gc>6||fm>3?5:gc>3||fm?4:gc?3:2}
/* Calibration (data/meta-summary.json, built weekly by tools/score_meta.mjs). bands.pts is a list of
   [raw, shown] points measured from real decks: the raw score that best splits Bracket 2 from 3 is
   shown as 4.0 and 3 from 4 as 5.7; the reference decks the rules put in Bracket 5 without being
   tournament lists are cut in thirds at 7.2 and 8.0 (Low, Mid, High); 9 in 10 cEDH tournament decks
   reach 8.6 (cEDH) and a top-10% top-cut deck sits at 9.7. Between points the raw score is stretched
   in a straight line.
   Older files without pts use the cEDH-only lines. Without the file the raw number is used. */
function calibrate(raw,cal){if(!cal)return raw;
 let pts=null;
 if(Array.isArray(cal.pts)&&cal.pts.length>=2)pts=[[0,0]].concat(cal.pts.filter(p=>Array.isArray(p)&&p[0]>0&&p[0]<10)).concat([[10,10]]);
 else if(cal.fringe<cal.b5&&cal.b5<cal.top&&cal.top<10)pts=[[0,0],[cal.fringe,8],[cal.b5,8.6],[cal.top,9.7],[10,10]];
 if(!pts)return raw;
 for(let i=1;i<pts.length;i++)if(!(pts[i][0]>pts[i-1][0]&&pts[i][1]>=pts[i-1][1]))return raw;   // not increasing: don't trust it
 for(let i=1;i<pts.length;i++)if(raw<=pts[i][0]){const[a,b]=[pts[i-1],pts[i]];return a[1]+(b[1]-a[1])*(raw-a[0])/(b[0]-a[0])}return 10}

