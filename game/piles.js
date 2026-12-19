window.PILES=(()=>{
const CAP=4,MIX=new WeakMap(),RM=matchMedia('(prefers-reduced-motion:reduce)');
let LAST='',ST=null,SN=1,MH=null,LPT=0;
const ESC=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function live(){try{return typeof RL!=='undefined'&&RL&&typeof rel!=='undefined'&&typeof G!=='undefined'&&G&&isMine()&&/Declare/.test(G.waiting_for.type)}catch(e){return false}}
function atkMode(){return live()&&!RL.block}
function cur(){const s=new Set();if(live())for(const k of Object.keys(rel)){const c=RL.byId[k],r=c&&objRef(c);if(r)s.add(+r.reference)}return s}
function sig(s){return [...s].sort((a,b)=>a-b).join(',')}
function sel(){const s=cur();LAST=sig(s);if(ST&&!atkMode())close();return s}
function dirty(){return sig(cur())!==LAST}
function special(g,S){return g.some(c=>(c.o.attachments||[]).length||S.has(c.oid)||c.atk||c.blocking)}
function cap(front,S){const by=new Map();for(const g of front){const n=g[0].name;if(!by.has(n))by.set(n,[]);by.get(n).push(g)}
 const fold=new Map();
 for(const gs of by.values()){if(gs.length<=CAP)continue;const sp=gs.filter(g=>special(g,S)),rest=gs.filter(g=>!special(g,S)).sort((a,b)=>b.length-a.length),f=rest.slice(Math.max(0,CAP-1-sp.length));if(f.length<2)continue;const m=[].concat(...f);m.subs=f;for(const g of f)fold.set(g,m)}
 if(!fold.size)return front;const out=[],done=new Set();
 for(const g of front){const m=fold.get(g);if(!m){out.push(g);continue}if(done.has(m))continue;done.add(m);out.push(m)}return out}
function faces(x){const t0=x.subs[0][0].tapped;return x.subs.filter(g=>g[0].tapped===t0).slice(0,4).map(g=>g[g.length-1]).reverse()}
function layer(s,nodes,x){nodes.forEach((e,i)=>{e.style.setProperty('--pi',nodes.length-1-i);e.classList.toggle('ptop',i===nodes.length-1)});s.classList.toggle('mixed',!!x.subs);if(x.subs)MIX.set(s,x);else MIX.delete(s)}
function badge(b,n){const p=+b.dataset.n||0;b.dataset.n=n;if(!p||p===n||Math.abs(n-p)>=150||RM.matches){b.textContent='×'+n;return}
 const t0=performance.now(),d=420,f=t=>{if(+b.dataset.n!==n)return;const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);b.textContent='×'+Math.round(p+(n-p)*e);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function mx(s,x){let m=s.querySelector(':scope>.mx');if(!m){m=document.createElement('span');m.className='mx'}m.textContent=x.subs.length+' groups';return m}
function label(g){const c=g[0],o=c.o,b=[];b.push(c.atk?'Attacking':c.blocking?'Blocking':c.tapped?'Tapped':'Untapped');if(o.has_summoning_sickness&&!c.tapped)b.push('summoning sick');
 if(o.power!=null&&o.base_power!=null&&(o.power!==o.base_power||o.toughness!==o.base_toughness))b.push(o.power+'/'+o.toughness);
 if(window.ABIL){for(const x of ABIL.ctList(o))b.push(x.n.replace(/ counter$/,'')+(x.v>1?' ×'+x.v:''));const gn=ABIL.kws(o).filter(p=>p.src==='g').map(p=>p.label.toLowerCase());if(gn.length)b.push('has '+gn.join(', '))}
 if(c.dmg)b.push(c.dmg+' damage');return b.join(' · ')}
function breakdown(x){const n=x.length,nm=x[0].name,top=x.subs.slice(0,6),rest=x.subs.slice(6);
 return `<div class="pbd"><b>${n} ${ESC(nm)} in ${x.subs.length} smaller groups</b>${top.map(g=>`<p><span>${g.length}</span>${ESC(label(g))}</p>`).join('')}${rest.length?`<p><span>${rest.reduce((a,g)=>a+g.length,0)}</span>in ${rest.length} smaller groups</p>`:''}</div>`}
function pileOf(t){const s=t&&t.closest&&t.closest('.board .stack.tok');if(!s)return null;const ce=s.querySelector('.card[data-id]'),c=ce&&typeof byEl==='function'&&byEl(ce);if(!c)return null;return {s,c,ids:GROUP[c.oid]||[c.oid]}}
function srcs(ids){return ids.map(id=>(byRef[id]||[]).find(x=>RL.edges.some(e=>e.sourceId===x.id))).filter(Boolean)}
function el(){let e=document.getElementById('pstep');if(!e){e=document.createElement('div');e.id='pstep';e.hidden=true;e.setAttribute('role','dialog');e.setAttribute('aria-label','Choose how many');document.body.append(e)}return e}
function close(){const e=document.getElementById('pstep');if(e)e.hidden=true;ST=null}
function open(p){const all=srcs(p.ids),on=all.filter(x=>x.id in rel),off=all.filter(x=>!(x.id in rel)),rem=on.length&&!off.length,pool=rem?on:off;if(!pool.length){close();return}
 const e=el(),avail=pool.length;SN=Math.min(avail,rem?avail:Math.min(10,avail));ST={p,rem,pool};if(window.ABIL)ABIL.hide();
 e.innerHTML=`<b>${ESC(p.c.name)} · ${avail} ${rem?'attacking':'can attack'}</b><div class="sr"><button type="button" data-d="-1" aria-label="One fewer">−</button><output>${SN}</output><button type="button" data-d="1" aria-label="One more">+</button><button type="button" data-s="1">1</button><button type="button" data-s="10">10</button><button type="button" data-s="${avail}">All</button></div><div class="sa"><button type="button" data-go="1">${rem?'Remove from combat':'Attack with'} <span class="q">${SN}</span></button></div>`;
 const upd=()=>{SN=Math.max(1,Math.min(avail,SN));e.querySelector('output').textContent=SN;e.querySelector('.q').textContent=SN};
 e.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{SN+=+b.dataset.d;upd()});e.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{SN=+b.dataset.s;upd()});
 e.querySelector('[data-go]').onclick=()=>{const st=ST;close();if(!st||!atkMode())return;const n=SN;
  const ch=st.pool.slice(0,n);if(st.rem)ch.forEach(x=>delete rel[x.id]);else ch.forEach(x=>{const ed=RL.edges.find(y=>y.sourceId===x.id);if(ed)rel[x.id]=ed.targetIds[0]});
  const multi=!st.rem&&ch.some(x=>{const ed=RL.edges.find(y=>y.sourceId===x.id);return ed&&ed.targetIds.length>1});
  if(multi){RL.bsel=ch[0].id;RL.grp=ch.map(x=>x.id)}else{RL.bsel=null;RL.grp=null}try{sfx('tap')}catch(er){}RL.sync();
  if(multi)try{const r=st.p.s.isConnected?st.p.s.getBoundingClientRect():null;RELPT=AIM||(r?[r.left+r.width/2,r.top-r.height*.4]:null);requestAnimationFrame(relArrows)}catch(er){}};
 e.hidden=false;const r=p.s.getBoundingClientRect(),w=e.offsetWidth,h=e.offsetHeight;let x=r.left+r.width/2-w/2,y=r.top-h-12;if(y<8)y=r.bottom+12;e.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px';e.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px';
 const f=e.querySelector('[data-go]');if(f&&matchMedia('(hover:hover)').matches)f.focus({preventScroll:true})}
let AIM=null;
function bind(){
 document.addEventListener('pointermove',ev=>{AIM=[ev.clientX,ev.clientY]},{passive:true});
 document.addEventListener('contextmenu',ev=>{if(!atkMode())return;const p=pileOf(ev.target);if(!p)return;ev.preventDefault();ev.stopImmediatePropagation();open(p)},true);
 document.addEventListener('pointerdown',ev=>{const st=document.getElementById('pstep');if(st&&!st.hidden&&!ev.target.closest('#pstep'))close();
  clearTimeout(LPT);if(ev.pointerType==='mouse'||!atkMode())return;const p=pileOf(ev.target);if(!p)return;const x0=ev.clientX,y0=ev.clientY;
  const mv=e2=>{if(Math.hypot(e2.clientX-x0,e2.clientY-y0)>10)stop()},stop=()=>{clearTimeout(LPT);removeEventListener('pointermove',mv);removeEventListener('pointerup',stop);removeEventListener('pointercancel',stop)};
  addEventListener('pointermove',mv,{passive:true});addEventListener('pointerup',stop);addEventListener('pointercancel',stop);
  LPT=setTimeout(()=>{stop();open(p);try{lpFired=true;clearTimeout(lp)}catch(er){}},430)},true);
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&ST){close();ev.stopPropagation()}},true);
 document.addEventListener('pointerover',ev=>{if(ev.pointerType==='touch')return;const s=ev.target.closest&&ev.target.closest('.board .stack.tok.mixed');
  if(s){if(s!==MH){MH=s;const x=MIX.get(s);if(x&&window.ABIL&&ABIL.show)ABIL.show(s,breakdown(x))}return}if(MH){MH=null;if(window.ABIL)ABIL.hide()}},{passive:true})}
function wrap(){if(typeof render!=='function'||render.pw)return;const r0=render;render=function(){const r=r0.apply(this,arguments);try{if(live()&&typeof applyRelClasses==='function')applyRelClasses()}catch(e){}return r};render.pw=1}
function init(){bind();wrap()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
return {sel,dirty,cap,faces,layer,badge,mx,close,label}})();
