const HBOARD={cmdr:'Commander',main:'Deck',side:'Sideboard',maybe:'Considering'};
const HLIMIT=500,HMERGE=10*60*1000,HDAY=864e5;
const hkey=n=>String(n||'').toLowerCase().split(' // ')[0].trim();
function hsnap(d){const m={};(d&&d.cards||[]).forEach(e=>{const n=e.card?e.card.name:e.asked;if(!n||!(e.qty>0))return;const k=hkey(n)+'|'+e.section,p=e.card?`${e.card.set||''}:${e.card.num||''}${e.foil?'*':''}`:'';
 const o=m[k]||(m[k]={n,b:e.section,q:0,p:[]});o.q+=e.qty;if(p)o.p.push(p)});Object.values(m).forEach(o=>o.p=o.p.sort().join(','));return m}
function hcreated(d){const m=/^d(\d{13})$/.exec(d.id||'');return m?+m[1]:null}
function histRecord(old,d){if(!d)return;const now=Date.now();if(window.TTGames)try{TTGames.track(old,d)}catch(e){}
 if(!d.created)d.created=hcreated(d)||(old&&old.created)||now;
 if(!old){if(!d.hstart)d.hstart=now;return}
 if(!d.hstart)d.hstart=old.hstart||now;
 const a=hsnap(old),b=hsnap(d),ev=[],gone={},came={};
 new Set([...Object.keys(a),...Object.keys(b)]).forEach(k=>{const x=a[k],y=b[k],dq=(y?y.q:0)-(x?x.q:0),n=(y||x).n,bd=(y||x).b,nk=hkey(n);
  if(dq<0)(gone[nk]=gone[nk]||[]).push({n,b:bd,q:-dq});else if(dq>0)(came[nk]=came[nk]||[]).push({n,b:bd,q:dq});
  if(x&&y&&!dq&&x.p!==y.p)ev.push([now,'u',n,bd,y.q,x.p.split(',')[0]+'>'+y.p.split(',')[0]])});
 Object.keys(gone).forEach(nk=>{const g=gone[nk],c=came[nk]||[];g.forEach(o=>{c.forEach(t=>{const m=Math.min(o.q,t.q);if(m>0&&t.b!==o.b){ev.push([now,'m',t.n,t.b,m,o.b]);o.q-=m;t.q-=m}})})});
 Object.values(gone).flat().forEach(o=>{if(o.q>0)ev.push([now,'r',o.n,o.b,o.q])});
 Object.values(came).flat().forEach(o=>{if(o.q>0)ev.push([now,'a',o.n,o.b,o.q])});
 if(!ev.length)return;
 const h=Array.isArray(d.hist)?d.hist:[];
 ev.forEach(e=>{const L=h[h.length-1];if(L&&e[1]!=='u'&&L[1]===e[1]&&L[2]===e[2]&&L[3]===e[3]&&(L[5]||'')===(e[5]||'')&&now-L[0]<HMERGE){L[4]+=e[4];L[0]=now}else h.push(e)});
 d.hist=h.slice(-HLIMIT);setTimeout(hrefresh,0)}
function hrefresh(){const s=document.querySelector('#ana [data-sec="history"]');if(!s)return;const t=document.createElement('div');t.innerHTML=historyHTML();const n=t.firstElementChild;if(n)s.replaceWith(n);else s.remove();if(typeof applyShut==='function')applyShut()}
const hdayKey=t=>{const x=new Date(t);return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate()};
const hdayName=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric'});
const hago=t=>{const s=(Date.now()-t)/1000;if(s<60)return'just now';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400){const hh=Math.round(s/3600);return hh===1?'1 hour ago':hh+' hours ago'}const dd=Math.round(s/86400);return dd===1?'yesterday':dd+' days ago'};
const hfull=t=>new Date(t).toLocaleString('en-US',{month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
const HIC={a:'<svg class="hic a" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M8 4.6v6.8M4.6 8h6.8"/></svg>',r:'<svg class="hic r" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M4.6 8h6.8"/></svg>',u:'<svg class="hic u" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M8 7.2v4"/><circle class="dot" cx="8" cy="4.9" r=".9"/></svg>'};
const hnames=list=>{const s=list.slice(0,3).map(x=>`<span class="hn">${esc(x.split(' // ')[0])}</span>`);if(list.length>3)return s.join(', ')+` and ${list.length-3} more`;if(s.length<2)return s.join('');return s.slice(0,-1).join(', ')+' and '+s[s.length-1]};
function hdays(h){const by=new Map();h.forEach(e=>{const k=hdayKey(e[0]);if(!by.has(k))by.set(k,[]);by.get(k).push(e)});return [...by.values()].reverse()}
function hdayCard(evs){const net={},mv={},up=new Set();
 evs.forEach(([t,c,n,b,q,x])=>{const k=hkey(n);if(c==='a'||c==='r'){const o=net[k+'|'+b]||(net[k+'|'+b]={n,b,q:0});o.q+=c==='a'?q:-q}
  else if(c==='m'){const o=net[k+'|'+x]||(net[k+'|'+x]={n,b:x,q:0});o.q-=q;const o2=net[k+'|'+b]||(net[k+'|'+b]={n,b,q:0});o2.q+=q;(mv[b]=mv[b]||new Set()).add(n)}
  else if(c==='u')up.add(n)});
 const moved=new Set();Object.values(mv).forEach(s=>s.forEach(n=>moved.add(hkey(n))));
 const rows=[];
 const by=sgn=>{const m={};Object.values(net).filter(o=>(sgn>0?o.q>0:o.q<0)&&!moved.has(hkey(o.n))).forEach(o=>(m[o.b]=m[o.b]||[]).push(o.n));return m};
 const A=by(1),R=by(-1);
 if(A.main)rows.push(['a',`${hnames(A.main)} in`]);if(R.main)rows.push(['r',`${hnames(R.main)} out`]);
 ['cmdr','side','maybe'].forEach(b=>{const w=HBOARD[b].toLowerCase();if(A[b])rows.push(['a',`${hnames(A[b])} to ${b==='cmdr'?'the command zone':w}`]);if(R[b])rows.push(['r',`${hnames(R[b])} from ${b==='cmdr'?'the command zone':w}`])});
 Object.keys(mv).forEach(b=>rows.push(['u',`${hnames([...mv[b]])} moved to ${b==='main'?'the main deck':b==='cmdr'?'the command zone':HBOARD[b].toLowerCase()}`]));
 if(up.size)rows.push(['u',`${hnames([...up])} changed printing`]);
 const add=Object.values(net).filter(o=>o.q>0&&!moved.has(hkey(o.n))).reduce((s,o)=>s+o.q,0),rem=Object.values(net).filter(o=>o.q<0&&!moved.has(hkey(o.n))).reduce((s,o)=>s-o.q,0),upd=new Set([...moved,...[...up].map(hkey)]).size;
 const foot=[add&&`${HIC.a}${add} added`,rem&&`${HIC.r}${rem} removed`,upd&&`${HIC.u}${upd} updated`].filter(Boolean);
 const rec=gOn()?gDayRec(evs):'';
 return `<div class="hday"><b class="hdt" title="${esc(hfull(evs[evs.length-1][0]))}">${esc(hdayName(evs[0][0]))}${rec}</b>${rows.length?rows.map(([c,t])=>`<p>${HIC[c]}<span>${t}</span></p>`).join(''):`<p class="hnone">${evs.length} edit${evs.length===1?'':'s'} with no net change</p>`}<div class="hft">${foot.length?foot.map(f=>`<span>${f}</span>`).join(''):`<span>${HIC.u}${evs.length} edit${evs.length===1?'':'s'}</span>`}</div></div>`}
function hgrid(d){const h=d.hist||[],start=d.hstart||Date.now(),days=new Set(h.map(e=>hdayKey(e[0]))),out=[],t0=new Date();
 for(let i=89;i>=0;i--){const t=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()-i).getTime(),k=hdayKey(t),lab=hdayName(t);const st=days.has(k)?'on':t+HDAY<=start?'na':'off';out.push(`<i class="${st}" title="${esc(lab)}: ${st==='on'?'changes made':st==='na'?'not tracked yet':'no changes'}"></i>`)}
 return out.join('')}
function historyHTML(){if(!deck)return'';const h=deck.hist||[];if(UI.pub&&!h.length&&!(deck.games||[]).length)return'';
 const days=hdays(h).slice(0,3),cr=deck.created||hcreated(deck),on=gOn();
 return `<section class="sec" data-sec="history"><div class="hsh"><h2>Change history</h2><button type="button" class="gtog" data-gtog aria-pressed="${on}"><i aria-hidden="true"></i>Game results</button></div>${on?gresHTML():''}<div class="hwrap"><div class="hleft"><div class="hhead"><b>Recent history</b>${h.length?'<button type="button" class="hlink" data-hall>View all history</button>':''}</div>
  ${days.length?days.map(hdayCard).join(''):`<div class="hday hempty">No changes yet. From ${esc(hdayName(deck.hstart||Date.now()))} on, every card you add, remove, move or reprint shows up here.</div>`}</div>
  <div class="hright"><div class="hmeta"><div><b>Last updated</b><span title="${deck.at?esc(hfull(deck.at)):''}">${deck.at?`${esc(hfull(deck.at))} (${esc(hago(deck.at))})`:'Not saved yet'}</span></div>${cr?`<div><b>Created</b><span>${esc(hfull(cr))}</span></div>`:''}</div>
  <b class="hgt">Activity from the last 90 days</b><div class="hgrid" role="img" aria-label="Days with changes over the last 90 days">${hgrid(deck)}</div>
  <div class="hkey"><span><i class="on"></i>Changes made</span><span><i class="off"></i>No changes made</span><span><i class="na"></i>Not tracked yet</span></div></div></div></section>`}
function openHistory(){if(!deck)return;const O=$('prints'),h=(deck.hist||[]).slice().reverse(),GR=gOn()&&(deck.games||[]).length>0,VS=GR?gVers():[];let pg=0,per=25,fb='',fa='';
 const ACT={a:'Added',r:'Removed',m:'Moved',u:'Printing'};
 const rows=()=>h.filter(e=>(!fb||e[3]===fb||(e[1]==='m'&&e[5]===fb))&&(!fa||e[1]===fa));
 const pill=b=>`<span class="hb b-${b}">${esc(HBOARD[b]||b)}</span>`;
 const chg=e=>{const [t,c,n,b,q,x]=e;if(c==='a')return`${HIC.a}Added${q>1?' '+q:''}`;if(c==='r')return`${HIC.r}Removed${q>1?' '+q:''}`;if(c==='m')return`${HIC.u}Moved${q>1?' '+q:''} from ${esc((HBOARD[x]||x).toLowerCase())}`;
  const [f,to]=String(x||'').split('>').map(s=>s.split(':')[0].toUpperCase());return`${HIC.u}Printing ${esc(f||'?')} › ${esc(to||'?')}${/\*$/.test(String(x).split('>')[1]||'')?' foil':''}`};
 const paint=()=>{const R=rows(),pages=Math.max(1,Math.ceil(R.length/per));pg=Math.min(pg,pages-1);const S=R.slice(pg*per,pg*per+per);
  $('hT').innerHTML=S.length?S.map(e=>`<tr><td class="hnm">${esc(e[2])}</td><td><span class="hch">${chg(e)}</span></td><td>${pill(e[3])}</td>${GR?`<td>${gRecAt(e[0],VS)}</td>`:''}<td title="${esc(hfull(e[0]))}">${esc(hago(e[0]))}</td></tr>`).join(''):`<tr><td colspan="${GR?5:4}" class="hnone">${h.length?'Nothing matches these filters.':'No changes recorded yet.'}</td></tr>`;
  $('hPgW').hidden=pages<2;$('hPg').innerHTML=pages>1?`<button class="btn sm ghost" data-hp="${pg-1}"${pg?'':' disabled'} aria-label="Previous page">‹</button><span>Page ${pg+1} of ${pages}</span><button class="btn sm ghost" data-hp="${pg+1}"${pg<pages-1?'':' disabled'} aria-label="Next page">›</button>`:'';
  $('hN').textContent=`${R.length} change${R.length===1?'':'s'}`};
 O.innerHTML=`<div class="pbox hist" role="dialog" aria-label="Deck history"><div class="phd"><h2>History<i class="hsep" aria-hidden="true">›</i><span>${esc(deck.name||'Untitled deck')}</span></h2><button class="btn sm ghost" data-hx aria-label="Close">✕</button></div>
  <div class="hfil"><select class="sel" id="hB" aria-label="Board"><option value="">All boards</option>${Object.entries(HBOARD).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><select class="sel" id="hA" aria-label="Change"><option value="">All changes</option>${Object.entries(ACT).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><span id="hN" class="hcount"></span></div>
  <div class="plist"><table class="htab"><thead><tr><th>Card</th><th>Change</th><th>Board</th>${GR?'<th title="Wins and losses on the version of the deck this change led to">Record after</th>':''}<th>When</th></tr></thead><tbody id="hT"></tbody></table></div>
  <div class="pft hpgw" id="hPgW" hidden><div class="hpg" id="hPg"></div></div></div>`;
 O.classList.add('show');paint();if(typeof upgradeSelects==='function')upgradeSelects(O);
 const close=()=>{O.classList.remove('show');O.onclick=O.onchange=O.onkeydown=null};
 O.onclick=e=>{const t=e.target;if(t===O||t.closest('[data-hx]')){close();return}const p=t.closest('[data-hp]');if(p&&!p.disabled){pg=+p.dataset.hp;paint()}};
 O.onchange=e=>{if(e.target.id==='hB')fb=e.target.value;else if(e.target.id==='hA')fa=e.target.value;else return;pg=0;paint()};
 O.onkeydown=e=>{if(e.key==='Escape')close()}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-hall]'))openHistory()});
const GLVL={VeryEasy:'Very Easy',Easy:'Easy',Medium:'Medium',Hard:'Hard',VeryHard:'Very Hard',CEDH:'cEDH'};
function gOn(){try{return localStorage.getItem('tt.hres')==='1'}catch(e){return false}}
const GMODE=g=>(g.m||'ai')+':'+(g.lvl||'');
const GLAD={standard:'Standard',modern:'Modern',pioneer:'Pioneer',legacy:'Legacy',pauper:'Pauper',cedh:'cEDH',commander:'Commander','noctem-commander':'Noctem Commander','noctem-cedh':'Noctem cEDH','noctem-anything':'Noctem Anything Goes'};
function gModeName(k){const [m,l]=k.split(':');if(m==='ai')return'vs AI'+(l?' · '+(GLVL[l]||l):'');if(m==='ranked')return'Ranked'+(l?' · '+(GLAD[l]||l):'');return'Online casual'}
function gPick(){const f=UI.gres||'';if(!f)return null;if(f==='ai'||f==='online'||f==='ranked')return g=>(g.m||'ai')===f;if(f==='online:')return g=>g.m==='online';return g=>GMODE(g)===f}
function gVers(){return window.TTGames?TTGames.summary(deck,gPick()):[]}
const gpct=x=>Math.round(x*100)+'%';
const grec=v=>v.n?`${v.w}–${v.l}${v.d?'–'+v.d:''}`:'';
const gwon=v=>`won ${v.w} of ${v.n} game${v.n===1?'':'s'}`;
function gNames(m,n=3){const a=Object.keys(m||{});if(!a.length)return'';const s=a.slice(0,n).map(x=>`<span class="hn">${esc(x)}</span>`);if(a.length>n)return s.join(', ')+` and ${a.length-n} more`;return s.length<2?s[0]:s.slice(0,-1).join(', ')+' and '+s[s.length-1]}
function gWhat(v){if(v.base)return'the first version';const a=gNames(v.add),r=gNames(v.rem);if(a&&r)return`you added ${a} and cut ${r}`;if(a)return`you added ${a}`;if(r)return`you cut ${r}`;return'your last change'}
function gPlain(v){const a=Object.keys(v.add||{}),r=Object.keys(v.rem||{}),f=x=>x.length>2?x.slice(0,2).join(', ')+' +'+(x.length-2):x.join(', ');return v.base?'First version':[a.length?f(a)+' in':'',r.length?f(r)+' out':''].filter(Boolean).join(' · ')||'Edits'}
function gTile(lab,val,delta,bar,cap){return`<div class="gtile"><span class="glab">${lab}</span><div class="gval"><b>${val}</b>${delta||''}</div>${bar||''}<small>${cap}</small></div>`}
function gDelta(cur,prev,kind){if(cur==null||prev==null)return'';let d=cur-prev,txt,good;if(kind==='rate'){d=Math.round(d*100);if(!d)return'<em class="gd z">same as before</em>';txt=Math.abs(d)+' pts';good=d>0}else{d=Math.round(d*10)/10;if(!d)return'<em class="gd z">same as before</em>';txt=String(Math.abs(d));good=kind==='fast'?d<0:d>0}
 return`<em class="gd ${kind==='len'?'z':good?'up':'dn'}" title="Compared with the previous version you played">${d>0?'▲':'▼'}${txt}</em>`}
function gBar(p,prev){const c=x=>Math.max(0,Math.min(100,x*100));return`<div class="gbar"><i style="width:${c(p).toFixed(1)}%"></i>${prev!=null?`<s style="left:${c(prev).toFixed(1)}%" title="Previous version"></s>`:''}</div>`}
function gresHTML(){
 if(!window.TTGames)return'';
 const all=deck.games||[],ks=[...new Set(all.map(GMODE))].sort(),ms=[...new Set(all.map(g=>g.m||'ai'))];
 const opt=(v,t)=>`<option value="${esc(v)}"${(UI.gres||'')===v?' selected':''}>${esc(t)}</option>`;
 const grp=['ai','online','ranked'].filter(m=>ms.includes(m)).map(m=>{const sub=m==='online'?[]:ks.filter(k=>k.startsWith(m+':'));return sub.length>1?opt(m,m==='ai'?'vs AI · every level':'Ranked · every ladder')+sub.map(k=>opt(k,'\u00a0\u00a0'+gModeName(k))).join(''):opt(sub.length?sub[0]:m,sub.length?gModeName(sub[0]):'Online casual')}).join('');
 const sel=`<select class="sel gsel" data-gres aria-label="Which games">${opt('','All games')}${grp}</select>`;
 const head=`<div class="ghead"><div><b>Game results</b><small>From games you finish with this deck against the AI, online and in ranked, sorted by which version of the list you played.</small></div>${ks.length>1?sel:''}</div>`;
 const V=gVers(),played=V.filter(v=>v.n),cur=V[V.length-1];
 if(!played.length)return`<div class="gres">${head}<p class="gempty">${all.length?'No games match this filter yet.':'No games recorded yet. Finish a game with this deck, against the AI, online or in ranked, and the results land here, version by version.'}</p></div>`;
 const prev=[...V.slice(0,-1)].reverse().find(v=>v.n)||null,focus=cur.n?cur:played[played.length-1],fprev=cur.n?prev:([...played].reverse().find(v=>v!==focus&&v.n)||null),tot=played.reduce((s,v)=>s+v.n,0),tw=played.reduce((s,v)=>s+v.w,0);
 const since=cur.n?'this version':'your latest version with games';
 const tiles=[
  gTile('Win rate',focus.n?gpct(focus.rate):'–',fprev?gDelta(focus.rate,fprev.rate,'rate'):'',gBar(focus.rate,fprev?fprev.rate:null),`${focus.w} of ${focus.n} game${focus.n===1?'':'s'} on ${since}`),
  gTile('Games played',String(focus.n),'',gBar(tot?focus.n/tot:0,null),`${tot} total · ${gpct(tw/tot)} won overall`),
  gTile('Average game length',focus.turns!=null?focus.turns.toFixed(1)+' turns':'–',fprev&&fprev.turns!=null?gDelta(focus.turns,fprev.turns,'len'):'',gBar(focus.turns!=null?Math.min(1,focus.turns/20):0,fprev&&fprev.turns!=null?Math.min(1,fprev.turns/20):null),fprev&&fprev.turns!=null?`Was ${fprev.turns.toFixed(1)} on the version before`:'How many rounds games last'),
  gTile('Your wins come on',focus.winTurn!=null?'turn '+focus.winTurn.toFixed(1):'–',fprev&&fprev.winTurn!=null&&focus.winTurn!=null?gDelta(focus.winTurn,fprev.winTurn,'fast'):'',gBar(focus.winTurn!=null?Math.min(1,focus.winTurn/20):0,fprev&&fprev.winTurn!=null?Math.min(1,fprev.winTurn/20):null),focus.w?(fprev&&fprev.winTurn!=null?`Was turn ${fprev.winTurn.toFixed(1)} on the version before`:'Average round of your wins'):'No wins on this version yet')];
 const bars=played.slice(-8),few=bars.some(v=>v.n<5);
 const chart=`<div class="gchart" role="img" aria-label="Win rate for each version of the deck"><div class="gyax"><span>100%</span><span>50%</span><span>0%</span></div><div class="gcols">${bars.map(v=>{const me=v===cur,no=V.indexOf(v)+1;return`<button type="button" class="gcol${me?' me':''}${v.n<5?' few':''}" title="Version ${no} · ${esc(hdayName(v.at))} · ${esc(gPlain(v))} · ${v.w} win${v.w===1?'':'s'}, ${v.l} loss${v.l===1?'':'es'}${v.d?', '+v.d+' draw'+(v.d===1?'':'s'):''}"><span class="gpc">${gpct(v.rate)}</span><span class="gtrack"><i style="height:${Math.max(2,v.rate*100).toFixed(1)}%"></i></span><span class="gx">V${no}</span><span class="gn">${esc(hdayName(v.at))}</span><span class="gn">${v.n} game${v.n===1?'':'s'}</span></button>`}).join('')}</div></div>
  <div class="gleg"><span><i class="me"></i>Current version</span><span><i></i>Earlier versions</span>${few?'<span><i class="few"></i>Under 5 games, too early to tell</span>':''}</div>`;
 let line;const vn=v=>`V${V.indexOf(v)+1}, ${esc(hdayName(v.at))}`;
 if(cur.n&&prev)line=`<p class="gline"><b>Since ${gWhat(cur)}</b> (${vn(cur)}): ${gwon(cur)}. <b>Before that</b> (${vn(prev)}): ${gwon(prev)}.${cur.n<5||prev.n<5?' A few more games will make this clearer.':''}</p>`;
 else if(cur.n)line=`<p class="gline"><b>On ${cur.base?'this list':`this version, since ${gWhat(cur)}`}:</b> ${gwon(cur)}.${cur.n<5?' A few more games will make this clearer.':''}</p>`;
 else line=`<p class="gline"><b>No games since ${gWhat(cur)}</b> (${vn(cur)}). Last time you played: ${gwon(focus)}.</p>`;
 return`<div class="gres">${head}<div class="gtiles">${tiles.join('')}</div><div class="gbody"><div class="gct"><b class="hgt">Win rate by version</b>${chart}</div>${line}</div></div>`}
function gDayRec(evs){const V=gVers(),k=hdayKey(evs[0][0]),m=V.filter(v=>v.n&&hdayKey(v.at)===k);if(!m.length)return'';const w=m.reduce((s,v)=>s+v.w,0),l=m.reduce((s,v)=>s+v.l,0),n=m.reduce((s,v)=>s+v.n,0);return`<span class="grec" title="Games played on the version you made this day">${w}–${l}<small>${n} game${n===1?'':'s'}</small></span>`}
function gRecAt(t,V){const v=V.find(x=>x.at>=t);return v&&v.n?`<span class="grec sm">${grec(v)}</span>`:'<span class="hnone">–</span>'}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-gtog]');if(!t)return;const on=!gOn();try{localStorage.setItem('tt.hres',on?'1':'0')}catch(x){}hrefresh()});
document.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('[data-gres]')){UI.gres=e.target.value;hrefresh()}});
document.addEventListener('tt-decks-changed',e=>{if(!deck||UI.pub||!window.TTDecks||!window.TTGames)return;const s=TTDecks.get(deck.id);if(!s)return;const n0=(deck.games||[]).length;TTGames.merge(s,deck);if((deck.games||[]).length!==n0)hrefresh()});
