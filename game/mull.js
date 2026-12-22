'use strict';
window.MULL=(()=>{
 let pend=null;
 const EZ='cubic-bezier(.3,0,.2,1)',EO='cubic-bezier(.2,.8,.2,1)',$i=id=>document.getElementById(id);
 const on=()=>!!window.NT_MULL&&!document.documentElement.classList.contains('ph')&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
 const T=(x,y,r,s)=>`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
 const nap=ms=>new Promise(r=>setTimeout(r,ms)),K=()=>+window.NT_PACE||1;
 function pose(e){const w=e.offsetWidth,h=e.offsetHeight,vr=parseFloat(e.style.getPropertyValue('--vr'))||0;
  e.style.setProperty('transition','none','important');e.style.setProperty('transform','none','important');const b=e.getBoundingClientRect();
  e.style.setProperty('transform','translateY(var(--vy,0px))','important');const b2=e.getBoundingClientRect();
  e.style.removeProperty('transform');void e.offsetWidth;e.style.removeProperty('transition');
  const a=vr*Math.PI/180,k=b.width/w||1,px=b.left+b.width/2,py=b.bottom+(b2.top-b.top);return{x:px+h*k/2*Math.sin(a),y:py-h*k/2*Math.cos(a),r:vr,w:w*k,h:h*k}}
 function card(html,W,H,z){const f=document.createElement('div');f.className='fly';f.style.cssText=`width:${W}px;height:${H}px;--w:${W}px;z-index:${z};margin:${-H/2}px 0 0 ${-W/2}px`;f.innerHTML=`<div class="in"><div>${html}</div><div class="bk">${backHTML}</div></div>`;f.querySelectorAll('img').forEach(i=>i.classList.add('ok'));document.body.append(f);return f}
 function mkDeck(W){const H=W*1.4,d=document.createElement('div'),eg=k=>`<b style="position:absolute;inset:0;border-radius:${(W*.055).toFixed(1)}px;background:#120e22;box-shadow:0 0 0 1px rgba(168,133,255,.32);translate:0 ${k}px"></b>`;d.className='fly';d.style.cssText=`width:${W}px;height:${H}px;--w:${W}px;z-index:9200;margin:${-H/2}px 0 0 ${-W/2}px`;d.innerHTML=`<i class="fsh"></i>${eg(9)}${eg(6)}${eg(3)}<div class="in"><div>${backHTML}</div></div>`;document.body.append(d);return d}
 function finish(st){try{st.deck&&st.deck.d.remove()}catch{}const B=$i('viewBtns');if(B)B.style.visibility='';document.querySelectorAll('#viewRow .vc').forEach(e=>e.style.visibility='');if(pend===st)pend=null}
 async function dealIn(st){const{d,x:dx,y:dy,W:dW}=st.deck,R=$i('viewRow'),V=$i('view'),vs=st.got&&!st.ent&&R&&V&&V.classList.contains('show')?[...R.querySelectorAll('.vc')]:[];
  const k=K();try{if(vs.length){await nap(160*k);const P=vs.map(pose),W=P[0].w,H=P[0].h,s0=dW/W;
    await Promise.all(vs.map((e,i)=>{const f=e.querySelector('.face'),c=card(f?f.outerHTML:'',W,H,9300+i),p=P[i],dl=i*120*k;c.style.transform=T(dx,dy,0,s0);c.style.visibility='hidden';
     c.querySelector('.in').animate([{transform:'rotateY(180deg)'},{transform:'rotateY(180deg)',offset:.2},{transform:'rotateY(0)',offset:.85},{transform:'rotateY(0)'}],{duration:520*k,delay:dl,easing:EZ,fill:'both'});
     setTimeout(()=>{c.style.visibility='';try{sfx('draw')}catch{}},dl);
     return c.animate([{transform:T(dx,dy-4,0,s0)},{transform:T(p.x,p.y,p.r,1)}],{duration:520*k,delay:dl,easing:EO,fill:'both'}).finished.then(()=>{e.style.visibility='';c.remove()})}))}
   await d.animate([{transform:T(dx,dy,0,1),opacity:1},{transform:T(dx,dy+70,0,1),opacity:0}],{duration:320*k,easing:'ease-in',fill:'both'}).finished}catch{}
  finish(st)}
 async function out(go){const R=$i('viewRow'),B=$i('viewBtns'),vs=R?[...R.querySelectorAll('.vc')]:[];if(pend)return;if(!on()||!vs.length||!B||document.documentElement.classList.contains('ent'))return go();
  const st={sig:R.dataset.sig||'',got:false};st.ready=new Promise(r=>st.res=r);pend=st;
  const k=K();try{B.style.visibility='hidden';
   const P=vs.map(pose),n=P.length,W=P[0].w,H=P[0].h,dW=W*.62,dH=dW*1.4,rr=R.getBoundingClientRect(),bb=B.getBoundingClientRect(),dx=innerWidth/2,dy=Math.min(innerHeight-dH/2-18,bb.bottom+22+dH/2),gx=rr.left+rr.width/2,gy=P.reduce((a,p)=>a+p.y,0)/n,g=i=>[gx+(i-(n-1)/2)*1.6,gy-i*1.1],s1=dW/W;
   const d=mkDeck(dW);st.deck={d,x:dx,y:dy,W:dW};
   const O=vs.map((e,i)=>{const f=e.querySelector('.face'),c=card(f?f.outerHTML:'',W,H,9000+i);c.style.transform=T(P[i].x,P[i].y,P[i].r,1);e.style.visibility='hidden';return c});
   d.animate([{transform:T(dx,dy+70,0,1),opacity:0},{transform:T(dx,dy,0,1),opacity:1}],{duration:340*k,easing:EO,fill:'both'});
   go();
   await Promise.all(O.map((c,i)=>{const[x,y]=g(i);c.querySelector('.in').animate([{transform:'rotateY(0)'},{transform:'rotateY(180deg)'}],{duration:440*k,delay:(i*45+60)*k,easing:EZ,fill:'both'});return c.animate([{transform:T(P[i].x,P[i].y,P[i].r,1)},{transform:T(x,y,0,.92)}],{duration:520*k,delay:i*45*k,easing:EZ,fill:'both'}).finished}));
   await nap(140*k);
   const lift=d.animate([{transform:T(dx,dy,0,1)},{transform:T(dx,dy-34,0,1.06)}],{duration:320*k,easing:EO,fill:'both'});
   await nap(150*k);
   await Promise.all(O.map((c,i)=>{const[x,y]=g(i);return c.animate([{transform:T(x,y,0,.92)},{transform:T(dx,dy+7-i*.7,0,s1)}],{duration:560*k,delay:(n-1-i)*30*k,easing:'cubic-bezier(.45,0,.2,1)',fill:'both'}).finished}));
   await lift.finished;
   await d.animate([{transform:T(dx,dy-34,0,1.06)},{transform:T(dx,dy+2,0,.99),offset:.72},{transform:T(dx,dy,0,1)}],{duration:340*k,easing:'ease-in',fill:'both'}).finished;
   O.forEach(c=>c.remove());try{sfx('land')}catch{}
   await Promise.race([st.ready,nap(2500)])}catch{}
  dealIn(st)}
 function deal(){const st=pend,R=$i('viewRow'),B=$i('viewBtns');if(!st||st.got||!R||(R.dataset.sig||'')===st.sig)return;st.got=true;st.ent=document.documentElement.classList.contains('ent');if(!st.ent){R.querySelectorAll('.vc').forEach(e=>e.style.visibility='hidden');if(B)B.style.visibility='hidden'}st.res()}
 return{out,deal,get busy(){return!!pend}}})();
