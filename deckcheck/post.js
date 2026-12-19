async function __check(j){
 const fmt=j.format==='NoctemCommander'?'noctem':j.format==='NoctemAnything'?'anything':'commander';
 const cnt=(list,section)=>{const m=new Map();for(const n of(Array.isArray(list)?list:[]).slice(0,250))m.set(String(n).slice(0,160),(m.get(String(n).slice(0,160))||0)+1);return[...m].map(([name,qty])=>({name,qty,section}))};
 const items=[...cnt(j.commander,'cmdr'),...cnt(j.main,'main')];
 if(!items.length)return{err:'the deck is empty'};
 const cards=await resolve(items,()=>{});
 deck={id:'chk',name:String(j.name||'Deck').slice(0,60),format:fmt,cards,at:1};
 UI={...UI,pub:{check:true}};
 LCI=new Set(deck.cards.filter(e=>e.section==='cmdr'&&e.card).flatMap(e=>e.card.ci||[]));if(!LCI.size)LCI=null;
 let r=null;
 if(j.full){
  try{await loadCombosDeck()}catch(e){}
  const M=await loadMeta();r=await scoreDeck({tick:()=>sleep(0),cal:M&&M.bands});
  {const L=recordLift(M,r.power,r.floor);if(L){r.measured=r.power;r.power=L.power;r.lift=L;r.rec=bandOf(r.power,r.floor)}}
  {const shown=Math.round(r.power*10)/10;if(shown!==r.power){r.power=shown;r.rec=bandOf(shown,r.floor)}}
  const rec=r.rec,NX=isNx(deck)&&globalThis.NOCTEM;if(NX)r.nrec=NOCTEM.band(r.power,r.nfloor);
  deck.pw={k:listKey(deck),p:r.power,b:+rec[0]||1,t:rec[1]==='cEDH'?'cEDH':rec[1]||'',f:+r.floor||1,...(NX?{nb:+r.nrec[0]||1,nf:+r.nfloor||1}:{})};
 }
 const S=stats(),why=[];
 const bad=deck.cards.map(e=>({e,is:cardIssue(e)})).filter(x=>x.is&&x.is.k==='bad').map(x=>(x.e.card?x.e.card.name:x.e.asked)+': '+x.is.m);
 if(!S.cm.length)why.push('no commander is set');
 const noMax=S.cm.some(e=>/no maximum deck size/i.test(e.card.oracle||'')||/^whtz, the bibliophile/i.test(e.card.name||''));
 if(noMax?S.total<100:S.total!==100)why.push(`it has ${S.total} cards and needs ${noMax?'at least ':'exactly '}100`);
 const pi=pairIssue(deck);if(pi&&!bad.some(b=>b.endsWith(pi)))why.push(pi.replace(/\.$/,''));
 return{bracket:S.bracket,cedh:!!S.cedh,power:r?r.power:null,floor:S.min,count:S.total,issues:bad.slice(0,6),nIssues:bad.length,deckIssues:why}}
let __q=Promise.resolve();
export function checkDeck(j){const run=__q.then(()=>__check(j));__q=run.catch(()=>{});return run}
export const CALC_FILES=['shared/deck-store.js','tools/power.js','shared/cards-db.js','shared/prints.js','shared/pairs.js','shared/noctem-list.js','deck/core.js','deck/list.js','deck/tools.js','deck/practice.js'];
