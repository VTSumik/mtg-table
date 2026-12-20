(function(){
  var root=document.documentElement,ENT={on:false,stage:0,t0:0,sig:'',from:null,ft:0,kept:false,held:false,hp:0,ts:[],poll:0};
  function $i(id){return document.getElementById(id)}
  function later(f,ms){var t=setTimeout(f,ms);ENT.ts.push(t);return t}
  function cue(){try{if(window.BootFX&&BootFX.cue)BootFX.cue.apply(BootFX,arguments)}catch(e){}}
  function ok(){var B=window.BootFX;return !!(B&&B.trace&&B.ambient&&B.cue)&&root.classList.contains('nt')&&!root.classList.contains('ph')&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
  function gtype(){try{return typeof G!=='undefined'&&G&&G.waiting_for?String(G.waiting_for.type||''):''}catch(e){return ''}}
  function hold(){if(ENT.held)return true;var t=gtype();if(t&&!/Mulligan/i.test(t)){try{BUSY++;ENT.held=true}catch(e){}}return ENT.held}
  function release(){clearInterval(ENT.hp);ENT.hp=0;if(!ENT.held)return;ENT.held=false;try{BUSY=Math.max(0,BUSY-1);refresh()}catch(e){}}
  function clear(){ENT.ts.forEach(clearTimeout);ENT.ts=[];clearInterval(ENT.poll);ENT.poll=0}
  function end(){clear();release();ENT.on=false;ENT.stage=0;root.classList.remove('ent','erdy','stg','g1','g2','g3','gh');var h=$i('hand');if(h)h.classList.remove('eflip','eglide');try{if(typeof refresh==='function')setTimeout(refresh,0)}catch(e){}}
  function abort(){var intro=$i('intro');try{BootFX.traceFade(.2)}catch(e){}end();try{if(!BootFX.isAmbient()&&!BootFX.ambient(window.skyPos?skyPos():null))intro.classList.remove('show')}catch(e){if(intro)intro.classList.remove('show')}if(intro)intro.classList.remove('dealing')}
  function begin(){
    if(!ok())return false;
    var intro=$i('intro');if(!intro||!intro.classList.contains('show'))return false;
    clear();ENT.on=true;ENT.stage=0;ENT.t0=performance.now();ENT.sig='';ENT.from=null;ENT.kept=false;
    root.classList.add('ent','stg','entd');root.classList.remove('erdy','g1','g2','g3','gh');intro.classList.add('dealing');
    try{BootFX.set('flash',1)}catch(e){}cue('rise',.9);
    ENT.poll=setInterval(function(){var t=gtype();if(!ENT.on||!t)return;
      if(/Mulligan|ChooseStartingPlayer/i.test(t))return;
      if(ENT.stage<3){var v=$i('view');if(ENT.stage===0||!(v&&v.classList.contains('show')&&$i('viewRow').classList.contains('fan')))keep(ENT.from&&performance.now()-ENT.ft<1500?ENT.from:null)}},160);
    later(function(){if(ENT.on&&ENT.stage<3&&!gtype())abort()},20000);
    return true;
  }
  function outline(c){
    var r=c._r,w=r.width,hh=r.height,vr=(parseFloat(c.style.getPropertyValue('--vr'))||0)*Math.PI/180,m=/\*\s*([-0-9.]+)/.exec(c.style.getPropertyValue('--vy')||''),vy=m?parseFloat(m[1])*w:0;
    var ox=r.left+w/2,oy=r.top+hh,rad=w*.055,pts=[],cs=Math.cos(vr),sn=Math.sin(vr),q;
    function add(x,y){pts.push(ox+x*cs-y*sn,oy+x*sn+y*cs+vy)}
    function arc(cx,cy,a0){for(var k=0;k<=5;k++){var a=a0+k/5*Math.PI/2;add(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad)}}
    var L=-w/2,R=w/2,T=-hh,B=0;
    add(R,T+rad);for(q=1;q<=8;q++)add(R,T+rad+(B-T-2*rad)*q/8);
    arc(R-rad,B-rad,0);for(q=1;q<=6;q++)add(R-rad-(R-L-2*rad)*q/6,B);
    arc(L+rad,B-rad,Math.PI/2);for(q=1;q<=8;q++)add(L,B-rad-(B-T-2*rad)*q/8);
    arc(L+rad,T+rad,Math.PI);for(q=1;q<=6;q++)add(L+rad+(R-L-2*rad)*q/6,T);
    arc(R-rad,T+rad,-Math.PI/2);
    return pts;
  }
  function hand(){
    if(!ENT.on||ENT.stage>=3)return;
    var R=$i('viewRow');if(!R||!R.classList.contains('fan'))return;
    var sig=R.dataset.sig||'';if(sig&&sig===ENT.sig)return;
    var again=ENT.stage>=1;ENT.sig=sig;ENT.stage=1;ENT.kept=false;root.classList.remove('erdy');
    try{BootFX.traceFade(.15)}catch(e){}
    if(again)cue('back');
    var wait=again?140:Math.max(60,700-(performance.now()-ENT.t0));
    later(function(){
      if(!ENT.on||ENT.stage!==1||(R.dataset.sig||'')!==sig)return;
      var vc=[].slice.call(R.querySelectorAll('.vc')),N=vc.length,done=false;
      if(!N){ready();return}
      R.classList.add('eflat');vc.forEach(function(c){c._r=c.getBoundingClientRect()});R.classList.remove('eflat');
      function ready(){if(done)return;done=true;root.classList.add('erdy');ENT.stage=2}
      function wave(){vc.forEach(function(c,i){later(function(){c.classList.add('elit')},i*85);cue('spark',Math.min(6,Math.round(i*6/Math.max(1,N-1))),-.75+1.5*i/Math.max(1,N-1),i*.085+.1)});cue('ready',0,0,(N-1)*.085+.4);try{BootFX.traceFade(1)}catch(e){}later(ready,(N-1)*85+420)}
      if(again){wave();return}
      var per=.2,hop=.06,first=.6,tot=first+N*per+(N-1)*hop+.5+.22,okk=false;
      try{okk=BootFX.trace(vc.map(outline).reverse(),{per:per,hop:hop,first:first,wait:.2,back:.5,straight:true,
        start:function(){cue('leave',0,.2);cue('build',tot);for(var q=0;q<N;q++)cue('pluck',Math.min(6,Math.round(q*6/Math.max(1,N-1))),.75-1.5*q/Math.max(1,N-1),first+(q+1)*per+q*hop);cue('home',0,0,tot)},
        home:function(){later(wave,120)}})}catch(e){}
      if(!okk){vc.forEach(function(c){c.classList.add('elit')});later(ready,500)}
      else later(function(){if(!done){vc.forEach(function(c){c.classList.add('elit')});ready()}},(tot+3)*1000);
    },wait);
  }
  function sweep(){
    var R=$i('viewRow'),T=$i('viewT');if(!R||typeof flyFace!=='function')return;var mo=document.querySelector('.bfx-moon'),mr=mo?mo.getBoundingClientRect():null,tr=T?T.getBoundingClientRect():null,tx=mr&&mr.width?mr.left+mr.width/2:innerWidth/2,ty=mr&&mr.width?mr.top+mr.height/2:tr&&tr.height?tr.top+tr.height/2-6:innerHeight*.3;
    [].slice.call(R.querySelectorAll('.vc')).forEach(function(c,i,a){var b=c.getBoundingClientRect(),w=c.offsetWidth,h=c.offsetHeight,x=b.left+b.width/2,y=b.top+b.height/2,n=c.dataset.name||'';if(!w||!n)return;
      var fr={left:x-w/2,top:y-h/2,width:w,height:h,right:x+w/2,bottom:y+h/2},to={left:tx-13,top:ty-18,width:26,height:36,right:tx+13,bottom:ty+18};
      try{flyFace(faceHTML(n),w,fr,to,{kind:'calm',flip:'down',dur:520,cls:'ftop',now:1,delay:Math.abs(i-(a.length-1)/2)*45})}catch(e){}})}
  function snap(){
    var R=$i('viewRow');if(!R||!R.classList.contains('fan'))return null;
    return [].slice.call(R.querySelectorAll('.vc')).map(function(c){var r=c.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:c.offsetWidth,a:parseFloat(c.style.getPropertyValue('--vr'))||0,n:c.dataset.name||'',used:false}});
  }
  function quad(el){
    var w=el.offsetWidth,h=el.offsetHeight,pp=[[0,0],[w,0],[w,h],[0,h]],o=[],old=el.style.position;el.style.position='relative';
    pp.forEach(function(p){var i=document.createElement('i');i.style.cssText='position:absolute;width:0;height:0;left:'+p[0]+'px;top:'+p[1]+'px';el.appendChild(i);var r=i.getBoundingClientRect();o.push([r.left,r.top]);el.removeChild(i)});
    el.style.position=old;return{q:o,w:w,h:h}}
  function matPath(el,r,gap,near){
    var Q=quad(el),q=Q.q,w=Q.w,h=Q.h,p=[],k,H2=Math.PI/2,e=near?[q[3],q[2]]:[q[0],q[1]],sc=w/Math.max(1,Math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1])),g0=Math.min(w-r-4,w/2+gap*sc),g1=Math.max(r+4,w/2-gap*sc);
    function put(x,y){var u=x/w,v=y/h,ax=q[0][0]+(q[1][0]-q[0][0])*u,ay=q[0][1]+(q[1][1]-q[0][1])*u,bx=q[3][0]+(q[2][0]-q[3][0])*u,by=q[3][1]+(q[2][1]-q[3][1])*u;p.push(ax+(bx-ax)*v,ay+(by-ay)*v)}
    function arc(cx,cy,a0,a1){for(k=0;k<=6;k++){var a=a0+(a1-a0)*k/6;put(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}}
    function ln(x0,y0,x1,y1,n){for(k=1;k<=n;k++)put(x0+(x1-x0)*k/n,y0+(y1-y0)*k/n)}
    if(near){put(g0,h);ln(g0,h,w-r,h,12);arc(w-r,h-r,H2,0);ln(w,h-r,w,r,10);arc(w-r,r,0,-H2);ln(w-r,0,r,0,28);arc(r,r,-H2,-Math.PI);ln(0,r,0,h-r,10);arc(r,h-r,Math.PI,H2);ln(r,h,g1,h,12)}
    else{put(g1,0);ln(g1,0,r,0,12);arc(r,r,-H2,-Math.PI);ln(0,r,0,h-r,10);arc(r,h-r,Math.PI,H2);ln(r,h,w-r,h,28);arc(w-r,h-r,H2,0);ln(w,h-r,w,r,10);arc(w-r,r,0,-H2);ln(w-r,0,g0,0,12)}
    return p}
  function glide(from){
    var hd=$i('hand');if(!hd)return;var hc=[].slice.call(hd.querySelectorAll('.card'));
    if(!from||!from.length||!hc.length)return;
    hd.classList.add('eflip');
    hc.forEach(function(c,i){var nm=c.dataset.n||'',f=null,k;for(k=0;k<from.length;k++)if(!from[k].used&&from[k].n===nm){f=from[k];break}if(!f)for(k=0;k<from.length;k++)if(!from[k].used){f=from[k];break}if(!f)return;f.used=true;
      var ra=parseFloat(c.style.getPropertyValue('--r'))||0;c.style.rotate=(f.a-ra)+'deg';c.style.scale=String(f.w/Math.max(1,c.offsetWidth));var r=c.getBoundingClientRect();c.style.translate=(f.x-(r.left+r.width/2))+'px '+(f.y-(r.top+r.height/2))+'px'});
    void hd.offsetWidth;hd.classList.remove('eflip');hd.classList.add('eglide');
    hc.forEach(function(c){c.style.translate='0px 0px';c.style.scale='1';c.style.rotate='0deg'});
    var gd=false,gn=0,fin=function(){if(gd)return;gd=true;hd.classList.remove('eglide');hc.forEach(function(c){c.style.translate='';c.style.scale='';c.style.rotate=''})};
    hc.forEach(function(c){c.addEventListener('transitionend',function h(e){if(e.target!==c||e.propertyName!=='translate')return;c.removeEventListener('transitionend',h);if(++gn>=hc.length)fin()})});
    later(fin,1600);
  }
  function keep(from){
    if(!ENT.on||ENT.stage>=3)return;ENT.stage=3;clearInterval(ENT.poll);ENT.poll=0;
    var intro=$i('intro'),amb=false;
    if(!hold())ENT.hp=setInterval(function(){if(hold()){clearInterval(ENT.hp);ENT.hp=0}},40);
    cue('drop',.9);
    root.classList.add('gh');root.classList.remove('ent','erdy');
    try{glide(from)}catch(e){}
    try{BootFX.traceFade(.2)}catch(e){}
    try{amb=BootFX.ambient(skyPos())}catch(e){}
    intro.classList.remove('dealing');
    if(!amb){intro.classList.remove('show');root.classList.add('g1','g2','g3');later(end,900);return}
    later(function(){
      var okk=false;
      try{if(typeof midFit==='function')midFit()}catch(e){}
      var sp=skyPos();try{BootFX.moon(sp)}catch(e){}
      root.classList.add('g2');cue('seat');
      function fin(){release();later(end,1500)}
      try{
        var mo=$i('matO'),mm=$i('matM'),paths=[matPath(mo,22,sp.r*1.7,true),matPath(mm,22,sp.r*1.7,false)],eA=paths[0],eB=paths[1],ax=eA[eA.length-2],ay=eA[eA.length-1],bx=eB[0],by=eB[1],via=[],q;
        for(q=0;q<=24;q++){var tt=q/24;via.push(ax+(bx-ax)*tt+(sp.x-(sp.r+13)-(ax+(bx-ax)*.5))*4*tt*(1-tt),ay+(by-ay)*tt)}
        okk=BootFX.trace(paths,{per:.7,hop:.26,first:.4,wait:.4,gone:true,straight:true,via:[via],rad:Math.max(sp.r,38),
          start:function(){cue('leave',0,.2);cue('mat',0,0,1.1);cue('mat',1,0,2.06);cue('settle',0,0,2.06)},
          done:function(i){if(i===0)root.classList.add('g1');if(i===1)root.classList.add('g3')},
          home:function(){try{BootFX.traceFade(1.4)}catch(e){}fin()}});
      }catch(e){}
      if(!okk){root.classList.add('g1');later(function(){root.classList.add('g3');fin()},350)}
      else later(function(){if(ENT.on){root.classList.add('g1','g3');fin()}},6000);
    },900);
  }
  var _open=window.openView,_close=window.closeView;
  if(typeof _open==='function')window.openView=function(title,sub,items,buttons,mode){
    var was=ENT.on&&ENT.stage>=1&&ENT.stage<3&&title!=='Opening hand'?snap():null;
    if(ENT.mull&&ENT.on&&ENT.stage>=1&&ENT.stage<3){ENT.mull=false;try{sweep()}catch(e){}}
    var r=_open.apply(this,arguments);
    if(was)try{keep(null)}catch(e){abort()}
    return r};
  if(typeof _close==='function')window.closeView=function(){
    var from=ENT.on&&ENT.stage>=1&&ENT.stage<3?snap():null,live=ENT.on&&ENT.stage<3;
    if(from){ENT.from=from;ENT.ft=performance.now()}
    if(from&&ENT.mull){ENT.mull=false;try{sweep()}catch(e){}}
    var r=_close.apply(this,arguments);
    if(live&&(ENT.kept||(!/Mulligan/i.test(gtype())&&gtype())))try{keep(from)}catch(e){abort()}
    return r};
  document.addEventListener('click',function(e){var b=ENT.on&&ENT.stage===2&&e.target.closest?e.target.closest('#viewBtns .btn'):null;if(b){cue('click');ENT.kept=/keep/i.test(b.textContent||'');ENT.mull=/mulligan/i.test(b.textContent||'')}},true);
  var FIN={on:false,kind:'',raf:0,home:null};
  function finPos(){var W=innerWidth,H=innerHeight,r=Math.max(64,Math.min(H*.135,W*.11,128));return{x:W/2,y:Math.round(H*.34),r:r}}
  function finSet(){var p=finPos(),FX=window.BootFX,root=document.documentElement,pk=root.classList.contains('gpeek');root.style.setProperty('--ey',p.y+'px');root.style.setProperty('--er',p.r+'px');try{FX.moon(pk&&FIN.home?FIN.home():p)}catch(e){}}
  function finArc(to,ms){cancelAnimationFrame(FIN.raf);var FX=window.BootFX,t0=performance.now(),from=to?0:1;(function go(now){var k=Math.min(1,(now-t0)/ms),e=k*k*(3-2*k);try{FX.set('arc',from+(to-from)*e)}catch(x){}if(k<1)FIN.raf=requestAnimationFrame(go);else if(!to)try{FX.set('arc',null)}catch(x){}})(t0)}
  function finish(kind,info,home){
    var D=document,root=D.documentElement,end=D.getElementById('end'),FX=window.BootFX;
    if(!end||!FX||!FX.isAmbient||!FX.isAmbient()||!root.classList.contains('nt')||root.classList.contains('ph'))return false;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
    if(FIN.on)return true;FIN.on=true;FIN.kind=kind;FIN.home=home||null;info=info||{};
    var box=end.querySelector('.ibox'),again=D.getElementById('again'),t=D.getElementById('endT'),s=D.getElementById('endS'),word=kind==='win'?'Victory':kind==='loss'?'Defeat':'Draw';
    t.textContent=word;t.setAttribute('aria-label',word);
    s.textContent=info.round!=null?'Round '+info.round:'';
    [].forEach.call(end.querySelectorAll('.epl'),function(x){x.remove()});
    var ps=(info.players||[]).slice(0,6),row=box.querySelector('.erow');if(row)row.remove();end.classList.toggle('emany',ps.length>2);
    function face(p){var av=D.createElement('span');av.className='eav';if(p.av&&/^https:/i.test(p.av)){av.style.backgroundImage='url("'+String(p.av).replace(/"/g,'%22')+'")'}else if(p.art&&/^https:/i.test(p.art)){av.style.backgroundImage='url("'+String(p.art).replace(/"/g,'%22')+'")';av.classList.add('art')}else av.textContent=String(p.name||'?').trim().slice(0,2).toUpperCase();return av}
    function note(p){return p.out!=null&&!p.win?'Out round '+p.out:(p.life!=null?p.life:'')+' life'}
    if(ps.length>2){row=D.createElement('div');row.className='erow';ps.slice().sort(function(a,b){return(a.place||9)-(b.place||9)}).forEach(function(p,ix){var c=D.createElement('div');c.className='epc'+(p.win?' won':' lost')+(p.me?' me':'');c.style.setProperty('--pc',p.col||'#b9a3d6');c.style.setProperty('--i',ix);
        var w=D.createElement('span');w.className='ewr';var pn=D.createElement('em');pn.textContent=p.place||ix+1;w.append(face(p),pn);var nm=D.createElement('b');nm.textContent=p.name||'';var lf=D.createElement('i');lf.textContent=note(p);c.append(w,nm,lf);if(p.me){var y=D.createElement('u');y.textContent='You';c.append(y)}row.append(c)});s.after(row)}
    else ps.forEach(function(p,ix){var pl=D.createElement('div');pl.className='epl '+(ix?'r':'l')+(p.win?' won':kind==='draw'?'':' lost');pl.style.setProperty('--pc',p.col||'#b9a3d6');
      var tx=D.createElement('span');tx.className='etx';var nm=D.createElement('b');nm.textContent=p.name||'';var lf=D.createElement('i');lf.textContent=note(p);tx.append(nm,lf);pl.append(face(p),tx);end.append(pl)});
    var acts=box.querySelector('.eacts');
    if(!acts){acts=D.createElement('div');acts.className='eacts';box.append(acts);acts.append(again);
      var dk=D.createElement('button');dk.type='button';dk.className='btn';dk.id='endDk';dk.textContent='Change decks';dk.onclick=function(){try{localStorage.removeItem('tt.resume')}catch(e){}location.href=window.MP_ROOM?'/online':'/play'};acts.append(dk);
      var vb=D.createElement('button');vb.type='button';vb.className='btn';vb.id='endVb';vb.textContent='View board';vb.onclick=function(){finPeek(true)};acts.append(vb);
      var bk=D.createElement('button');bk.type='button';bk.id='endBk';bk.innerHTML='<svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Back to results</span>';bk.onclick=function(){finPeek(false)};D.body.append(bk)}
    root.classList.remove('gwin','gloss','gdraw','gpeek');root.classList.add('gend',kind==='win'?'gwin':kind==='loss'?'gloss':'gdraw');end.classList.add('show','e2');void end.offsetWidth;end.classList.add('ego');
    finSet();
    try{if(kind==='win'){FX.set('flash',1);FX.cue('rise',1);FX.cue('ready',1,0,.95);setTimeout(function(){finArc(1,1100)},450)}else{FX.set('flash',.25);FX.cue('back');FX.cue('settle',1,0,.5)}}catch(e){}
    return true}
  function finPeek(on){var root=document.documentElement;root.classList.toggle('gpeek',!!on);finSet();try{window.BootFX.cue('click')}catch(e){}if(FIN.kind==='win')finArc(on?0:1,on?300:700)}
  addEventListener('resize',function(){if(FIN.on)finSet()});
  document.addEventListener('keydown',function(e){if(FIN.on&&e.key==='Escape'&&document.documentElement.classList.contains('gpeek'))finPeek(false)});
  window.Entrance={begin:function(){try{return begin()}catch(e){try{abort()}catch(x){}return false}},hand:function(){try{hand()}catch(e){try{abort()}catch(x){}}},active:function(){return ENT.on},gliding:function(){return ENT.on&&ENT.stage>=3},finish:function(k,i,h){try{return finish(k,i,h)}catch(e){return false}},finishing:function(){return FIN.on&&!document.documentElement.classList.contains('gpeek')},finPos:finPos};
})();
