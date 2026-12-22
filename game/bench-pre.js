'use strict';
(()=>{
 try{localStorage.getItem('x')}catch(e){const m={};try{Object.defineProperty(window,'localStorage',{value:{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]},clear(){for(const k in m)delete m[k]},key:i=>Object.keys(m)[i]||null,get length(){return Object.keys(m).length}}})}catch(x){}}
 try{const gi=Storage.prototype.getItem;Storage.prototype.getItem=function(k){return k==='tt.server'?'0':gi.call(this,k)}}catch(e){}
 const RT={st:window.setTimeout.bind(window),si:window.setInterval.bind(window),raf:window.requestAnimationFrame.bind(window),now:performance.now.bind(performance)};
 let F=1,vBase=RT.now(),rBase=vBase;
 const vnow=()=>vBase+(RT.now()-rBase)*F;
 performance.now=vnow;
 window.setTimeout=(f,ms,...a)=>RT.st(f,(ms||0)/F,...a);
 window.setInterval=(f,ms,...a)=>RT.si(f,(ms||0)/F,...a);
 window.requestAnimationFrame=cb=>RT.raf(()=>cb(vnow()));
 const an=Element.prototype.animate;
 Element.prototype.animate=function(k,o){const a=an.call(this,k,o);if(F!==1)try{a.playbackRate=F}catch(e){}return a};
 const sync=()=>{for(const a of document.getAnimations())if(a.playbackRate!==F)try{a.playbackRate=F}catch(e){}};
 const tick=()=>{if(F!==1)sync();RT.raf(tick)};RT.raf(tick);
 window.PV={RT,get speed(){return F},setSpeed(f){vBase=vnow();rBase=RT.now();F=f;sync()}};
})();
