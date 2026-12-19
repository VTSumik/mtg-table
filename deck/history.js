const HBOARD={cmdr:'Commander',main:'Deck',side:'Sideboard',maybe:'Considering'};
const HLIMIT=500,HMERGE=10*60*1000,HDAY=864e5;
const hkey=n=>String(n||'').toLowerCase().split(' // ')[0].trim();
function hsnap(d){const m={};(d&&d.cards||[]).forEach(e=>{const n=e.card?e.card.name:e.asked;if(!n||!(e.qty>0))return;const k=hkey(n)+'|'+e.section,p=e.card?`${e.card.set||''}:${e.card.num||''}${e.foil?'*':''}`:'';
 const o=m[k]||(m[k]={n,b:e.section,q:0,p:[]});o.q+=e.qty;if(p)o.p.push(p)});Object.values(m).forEach(o=>o.p=o.p.sort().join(','));return m}
function hcreated(d){const m=/^d(\d{13})$/.exec(d.id||'');return m?+m[1]:null}
function histRecord(old,d){if(!d)return;const now=Date.now();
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
 return `<div class="hday"><b class="hdt" title="${esc(hfull(evs[evs.length-1][0]))}">${esc(hdayName(evs[0][0]))}</b>${rows.length?rows.map(([c,t])=>`<p>${HIC[c]}<span>${t}</span></p>`).join(''):`<p class="hnone">${evs.length} edit${evs.length===1?'':'s'} with no net change</p>`}<div class="hft">${foot.length?foot.map(f=>`<span>${f}</span>`).join(''):`<span>${HIC.u}${evs.length} edit${evs.length===1?'':'s'}</span>`}</div></div>`}
function hgrid(d){const h=d.hist||[],start=d.hstart||Date.now(),days=new Set(h.map(e=>hdayKey(e[0]))),out=[],t0=new Date();
 for(let i=89;i>=0;i--){const t=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()-i).getTime(),k=hdayKey(t),lab=hdayName(t);const st=days.has(k)?'on':t+HDAY<=start?'na':'off';out.push(`<i class="${st}" title="${esc(lab)}: ${st==='on'?'changes made':st==='na'?'not tracked yet':'no changes'}"></i>`)}
 return out.join('')}
function historyHTML(){if(!deck)return'';const h=deck.hist||[];if(UI.pub&&!h.length)return'';
 const days=hdays(h).slice(0,3),cr=deck.created||hcreated(deck);
 return `<section class="sec" data-sec="history"><h2>Change history</h2><div class="hwrap"><div class="hleft"><div class="hhead"><b>Recent history</b>${h.length?'<button type="button" class="hlink" data-hall>View all history</button>':''}</div>
  ${days.length?days.map(hdayCard).join(''):`<div class="hday hempty">No changes yet. From ${esc(hdayName(deck.hstart||Date.now()))} on, every card you add, remove, move or reprint shows up here.</div>`}</div>
  <div class="hright"><div class="hmeta"><div><b>Last updated</b><span title="${deck.at?esc(hfull(deck.at)):''}">${deck.at?`${esc(hfull(deck.at))} (${esc(hago(deck.at))})`:'Not saved yet'}</span></div>${cr?`<div><b>Created</b><span>${esc(hfull(cr))}</span></div>`:''}</div>
  <b class="hgt">Activity from the last 90 days</b><div class="hgrid" role="img" aria-label="Days with changes over the last 90 days">${hgrid(deck)}</div>
  <div class="hkey"><span><i class="on"></i>Changes made</span><span><i class="off"></i>No changes made</span><span><i class="na"></i>Not tracked yet</span></div></div></div></section>`}
function openHistory(){if(!deck)return;const O=$('prints'),h=(deck.hist||[]).slice().reverse();let pg=0,per=25,fb='',fa='';
 const ACT={a:'Added',r:'Removed',m:'Moved',u:'Printing'};
 const rows=()=>h.filter(e=>(!fb||e[3]===fb||(e[1]==='m'&&e[5]===fb))&&(!fa||e[1]===fa));
 const pill=b=>`<span class="hb b-${b}">${esc(HBOARD[b]||b)}</span>`;
 const chg=e=>{const [t,c,n,b,q,x]=e;if(c==='a')return`${HIC.a}Added${q>1?' '+q:''}`;if(c==='r')return`${HIC.r}Removed${q>1?' '+q:''}`;if(c==='m')return`${HIC.u}Moved${q>1?' '+q:''} from ${esc((HBOARD[x]||x).toLowerCase())}`;
  const [f,to]=String(x||'').split('>').map(s=>s.split(':')[0].toUpperCase());return`${HIC.u}Printing ${esc(f||'?')} › ${esc(to||'?')}${/\*$/.test(String(x).split('>')[1]||'')?' foil':''}`};
 const paint=()=>{const R=rows(),pages=Math.max(1,Math.ceil(R.length/per));pg=Math.min(pg,pages-1);const S=R.slice(pg*per,pg*per+per);
  $('hT').innerHTML=S.length?S.map(e=>`<tr><td class="hnm">${esc(e[2])}</td><td><span class="hch">${chg(e)}</span></td><td>${pill(e[3])}</td><td title="${esc(hfull(e[0]))}">${esc(hago(e[0]))}</td></tr>`).join(''):`<tr><td colspan="4" class="hnone">${h.length?'Nothing matches these filters.':'No changes recorded yet.'}</td></tr>`;
  $('hPgW').hidden=pages<2;$('hPg').innerHTML=pages>1?`<button class="btn sm ghost" data-hp="${pg-1}"${pg?'':' disabled'} aria-label="Previous page">‹</button><span>Page ${pg+1} of ${pages}</span><button class="btn sm ghost" data-hp="${pg+1}"${pg<pages-1?'':' disabled'} aria-label="Next page">›</button>`:'';
  $('hN').textContent=`${R.length} change${R.length===1?'':'s'}`};
 O.innerHTML=`<div class="pbox hist" role="dialog" aria-label="Deck history"><div class="phd"><h2>History<i class="hsep" aria-hidden="true">›</i><span>${esc(deck.name||'Untitled deck')}</span></h2><button class="btn sm ghost" data-hx aria-label="Close">✕</button></div>
  <div class="hfil"><select class="sel" id="hB" aria-label="Board"><option value="">All boards</option>${Object.entries(HBOARD).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><select class="sel" id="hA" aria-label="Change"><option value="">All changes</option>${Object.entries(ACT).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><span id="hN" class="hcount"></span></div>
  <div class="plist"><table class="htab"><thead><tr><th>Card</th><th>Change</th><th>Board</th><th>When</th></tr></thead><tbody id="hT"></tbody></table></div>
  <div class="pft hpgw" id="hPgW" hidden><div class="hpg" id="hPg"></div></div></div>`;
 O.classList.add('show');paint();if(typeof upgradeSelects==='function')upgradeSelects(O);
 const close=()=>{O.classList.remove('show');O.onclick=O.onchange=O.onkeydown=null};
 O.onclick=e=>{const t=e.target;if(t===O||t.closest('[data-hx]')){close();return}const p=t.closest('[data-hp]');if(p&&!p.disabled){pg=+p.dataset.hp;paint()}};
 O.onchange=e=>{if(e.target.id==='hB')fb=e.target.value;else if(e.target.id==='hA')fa=e.target.value;else return;pg=0;paint()};
 O.onkeydown=e=>{if(e.key==='Escape')close()}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-hall]'))openHistory()});
