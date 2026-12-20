window.GL3=(function(){
const KEY='tt.gl3';let want=true;try{localStorage.removeItem(KEY)}catch{}
let on=false,busy=false,R,scene,cam,grp,canvas,ground,sun,T,backTex,edgeB,edgeF,P={},C={},anims=[],raf=0,lastW=0,lastH=0,floor=null,mats={},cardGeo={},sideMat;
const TILT=27*Math.PI/180,SC=.96,TEXC={};
const ok=()=>{const c=document.documentElement.classList;return want&&c.contains('nt')&&!c.contains('ph')};
function load(cb){if(window.THREE)return cb();const s=document.createElement('script');s.src='/game/vendor/three.min.js';s.onload=cb;s.onerror=()=>{want=false};document.head.append(s)}
function tex(t){t.encoding=T.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;return t}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return tex(new T.CanvasTexture(c))}
const EDC={};function edgeFor(kind){if(EDC[kind])return EDC[kind];const ec=typeof EDGEC!=='undefined'?EDGEC:{},lt=ec[kind]||ec.noctem||[154,136,207],dk=(typeof EDGED!=='undefined'&&EDGED[kind])||(typeof EDK!=='undefined'?EDK:[23,17,44]),mx=(a,b,k)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')})`;
 const t=canvasTex(8,512,(x,w,h)=>{for(let y=0;y<h;y+=4){const r=Math.random();x.fillStyle=mx(lt,dk,.15+r*.45);x.fillRect(0,y,w,2);x.fillStyle=mx(dk,[5,3,10],r*.5);x.fillRect(0,y+2,w,2)}});t.wrapS=t.wrapT=T.RepeatWrapping;return EDC[kind]=t}
function edgeTex(light,dark){const t=canvasTex(8,512,(x,w,h)=>{for(let y=0;y<h;y+=4){const r=Math.random(),k=.62+r*.38;x.fillStyle=`rgb(${light.map(v=>Math.round(v*k)).join(',')})`;x.fillRect(0,y,w,2);x.fillStyle=dark;x.fillRect(0,y+2,w,2)}});t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function imgTex(src){if(TEXC[src])return TEXC[src];const t=tex(new T.Texture());t.userData={ready:false};const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(/^data:image\/svg/.test(src)||!im.naturalWidth){const c=document.createElement('canvas');c.width=600;c.height=876;c.getContext('2d').drawImage(im,0,0,600,876);t.image=c}else t.image=im;t.needsUpdate=true;t.userData.ready=true;kick()};im.onerror=()=>{t.userData.bad=true};im.src=src;return TEXC[src]=t}
let backSrc='';
function getBack(){const el=document.createElement('div');el.innerHTML=backHTML;const im=el.querySelector('img'),s=im?im.src:'';if(s!==backSrc||!backTex){backSrc=s;backTex=s?imgTex(s):canvasTex(600,840,(x,w,h)=>{const r=w*.055,rr=()=>{x.beginPath();x.moveTo(r,0);x.arcTo(w,0,w,h,r);x.arcTo(w,h,0,h,r);x.arcTo(0,h,0,0,r);x.arcTo(0,0,w,0,r);x.closePath()};rr();x.fillStyle='#090612';x.fill();const gr=x.createRadialGradient(w*.5,h*.45,0,w*.5,h*.45,Math.hypot(w,h)*.5*.7);gr.addColorStop(0,'#281c4d');gr.addColorStop(1,'#120b24');x.save();rr();x.clip();x.fillStyle='rgba(185,168,255,.24)';x.fillRect(0,0,w,h);const b=w*.062;x.fillStyle=gr;x.fillRect(b,b,w-2*b,h-2*b);const b2=w*.045;x.fillStyle='#090612';x.fillRect(0,0,w,b2);x.fillRect(0,h-b2,w,b2);x.fillRect(0,0,b2,h);x.fillRect(w-b2,0,b2,h);x.restore();
  const sz=w*.38,k=sz/26;x.save();x.globalAlpha=.78;x.translate(w/2-sz/2,h/2-sz/2);x.scale(k,k);x.lineWidth=1.8;x.lineCap='round';x.strokeStyle='#9b82ff';x.beginPath();x.arc(13,13,10.5,0,Math.PI*2);x.stroke();x.strokeStyle='#ebe6f7';x.stroke(new Path2D('M8 9a7 7 0 0 0 9 9'));x.restore()})}return backTex}
function shape(w,h,r){const s=new T.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s}
function slab(w,h,t,r){const g=new T.ExtrudeGeometry(shape(w,h,r),{depth:Math.max(.6,t),bevelEnabled:false,curveSegments:8}),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;
 for(let i=0;i<p.count;i++){if(Math.abs(n.getZ(i))>.5)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);else uv.setXY(i,(p.getX(i)+p.getY(i))/w,p.getZ(i)/Math.max(.6,t))}uv.needsUpdate=true;return g}
function block(w,h,t,top,edge,lines){const e=edge.clone();e.needsUpdate=true;e.repeat.set(1,Math.max(1,lines)/128);
 const m=new T.Mesh(slab(w,h,t,w*.055),[new T.MeshBasicMaterial({map:top}),new T.MeshBasicMaterial({map:e})]);m.castShadow=true;return m}
function init(){T=window.THREE;canvas=document.createElement('canvas');canvas.id='gl3';$('tbl').prepend(canvas);
 try{R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){canvas.remove();want=false;return false}
 R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.setClearColor(0,0);
 scene=new T.Scene();cam=new T.PerspectiveCamera();cam.matrixAutoUpdate=false;grp=new T.Group();scene.add(grp);
 scene.add(new T.HemisphereLight(0xe6ddff,0x241c3c,.62));sun=new T.DirectionalLight(0xfff4ea,.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=6;sun.shadow.bias=-.0006;grp.add(sun);grp.add(sun.target);
 ground=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.55,depthWrite:false}));ground.receiveShadow=true;ground.renderOrder=2;ground.visible=false;grp.add(ground);
 edgeB=edgeTex([176,160,226],'#1a1430');edgeF=edgeTex([228,218,204],'#3a302a');sideMat=new T.MeshLambertMaterial({color:0x14101c,depthTest:false});return true}
function lay(el,root){let x=0,y=0,e=el;while(e&&e!==root){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return[x,y]}
let VC=new Map();function vis(el){if(!el)return 1;if(VC.has(el))return VC.get(el);const cs=getComputedStyle(el);let v=cs.visibility==='hidden'&&el.matches('.card,.face,.pile,.oh')?0:parseFloat(cs.opacity);if(v>0)v*=vis(el.parentElement);VC.set(el,v);return v}
function chain(el,root,skip){let M=new DOMMatrix(),op=1,e=el;while(e&&e!==root){const cs=getComputedStyle(e);let L=new DOMMatrix().translate(e.offsetLeft,e.offsetTop);
  if(cs.translate&&cs.translate!=='none'&&!(skip&&e===el)){const t=cs.translate.split(' ').map(parseFloat);L=L.translate(t[0]||0,t[1]||0)}
  if(cs.transform&&cs.transform!=='none'){const o=cs.transformOrigin.split(' ').map(parseFloat);L=L.translate(o[0],o[1]).multiply(new DOMMatrix(cs.transform)).translate(-o[0],-o[1])}
  M=L.multiply(M);op*=parseFloat(cs.opacity);if(cs.visibility==='hidden')op=0;e=e.offsetParent}return{M,op,reached:e===root}}
let OX=0,OY=0,BW=0,BH=0;
function camFit(){const tb=$('tbl'),b=$('board'),W=tb.clientWidth,H=tb.clientHeight;if(W!==lastW||H!==lastH){R.setSize(W,H,false);canvas.style.width=W+'px';canvas.style.height=H+'px';lastW=W;lastH=H}
 const[bx,by]=lay(b,tb),to=getComputedStyle(b).transformOrigin.split(' ').map(parseFloat);OX=to[0]||b.offsetWidth/2;OY=to[1]||b.offsetHeight/2;BW=b.offsetWidth;BH=b.offsetHeight;const Ox=bx+OX,Oy=by+OY,D=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--perspD'))||4800,n=Math.max(10,D-2500),f=D+2500;
 cam.position.set(Ox,-Oy,D);cam.updateMatrix();cam.updateMatrixWorld(true);cam.projectionMatrix.makePerspective((0-Ox)*n/D,(W-Ox)*n/D,Oy*n/D,(Oy-H)*n/D,n,f);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 grp.position.set(Ox,-Oy,0);grp.rotation.set(-TILT,0,0);grp.scale.setScalar(SC);grp.updateMatrixWorld(true);
 ground.scale.set(BW*1.6,BH*1.6,1);ground.position.set(BW/2-OX,-(BH/2-OY),.3);const L=Math.max(BW,BH)*.75;Object.assign(sun.shadow.camera,{left:-L,right:L,top:L,bottom:-L,near:1,far:D*2});sun.shadow.camera.updateProjectionMatrix();sun.position.set(BW/2-OX-D*.22,-(BH/2-OY)+D*.3,D*.7);sun.target.position.set(BW/2-OX,-(BH/2-OY),0);return b}
const at=(x,y)=>[x-OX,-(y-OY)];
function floorSync(b){const el=b.querySelector('.floor');if(!el)return;const[x,y]=lay(el,b),w=el.offsetWidth,h=el.offsetHeight,op=vis(el);const key=w+'x'+h;
 if(!floor||floor.key!==key){if(floor){grp.remove(floor.m);floor.m.geometry.dispose()}const s=1,tx=canvasTex(Math.max(4,Math.round(w*s)),Math.max(4,Math.round(h*s)),(c,W,H)=>{const g=c.createRadialGradient(W*.5,H*.62,0,W*.5,H*.62,Math.max(W,H)*.6);g.addColorStop(0,'rgba(88,52,190,.2)');g.addColorStop(1,'rgba(88,52,190,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.strokeStyle='rgba(168,133,255,.075)';c.lineWidth=1;const st=64*s;for(let i=(W/2)%st;i<W;i+=st){c.beginPath();c.moveTo(Math.round(i)+.5,0);c.lineTo(Math.round(i)+.5,H);c.stroke()}for(let j=H%st;j<H;j+=st){c.beginPath();c.moveTo(0,Math.round(j)+.5);c.lineTo(W,Math.round(j)+.5);c.stroke()}
   c.globalCompositeOperation='destination-in';const m=c.createRadialGradient(0,0,0,0,0,1);m.addColorStop(0,'#000');m.addColorStop(.35,'#000');m.addColorStop(1,'rgba(0,0,0,0)');c.setTransform(W*.6,0,0,H*.7,W*.5,H*.7);c.fillStyle=m;c.fillRect(-2,-2,4,4)});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.renderOrder=1.5;grp.add(m);floor={m,key}}
 const[px,py]=at(x+w/2,y+h/2);floor.m.position.set(px,py,-.1);floor.m.material.opacity=op;floor.m.visible=op>.01}
function matSync(b){['matO','matM'].forEach(id=>{const el=$(id);if(!el)return;const[x,y]=lay(el,b),w=el.offsetWidth,h=el.offsetHeight,cs=getComputedStyle(el),ma=parseFloat(cs.getPropertyValue('--ma'));const op=vis(el)*(isNaN(ma)?1:ma),key=w+'x'+h;let o=mats[id];
 if(!o||o.key!==key){if(o){grp.remove(o.m);o.m.geometry.dispose()}const s=.5,tx=canvasTex(Math.max(4,Math.round(w*s)),Math.max(4,Math.round(h*s)),(c,W,H)=>{const r=22*s,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(21,18,38,.86)');g.addColorStop(1,'rgba(9,8,18,.92)');c.fillStyle=g;c.beginPath();c.moveTo(r,0);c.arcTo(W,0,W,H,r);c.arcTo(W,H,0,H,r);c.arcTo(0,H,0,0,r);c.arcTo(0,0,W,0,r);c.closePath();c.fill()});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));m.renderOrder=1;grp.add(m);o=mats[id]={m,key}}
 const[px,py]=at(x+w/2,y+h/2);o.m.position.set(px,py,-.2);o.m.material.opacity=op;o.m.visible=op>.01})}
function pileState(el){const tp=el.querySelector(':scope>.top');if(!tp)return null;const own=el.closest('.zs'),opp=!!(own&&own.classList.contains('opp')),z=el.dataset.z,d=+tp.dataset.d||0,w=el.offsetWidth,h=el.offsetHeight;
 let src='',back=false;const im=tp.querySelector('.face img:not(.bkimg)');if(z==='lib'&&!tp.classList.contains('known'))back=true;else if(im)src=im.currentSrc||im.src;else back=!tp.querySelector('.face .f');
 return{z,opp,d,w,h,src,back,lines:+tp.dataset.l||Math.round(d*w)}}
function build(key,s){let p=P[key];const sk=typeof SLEEVE!=='undefined'?SLEEVE:'noctem',sig=[s.z,s.opp,s.d.toFixed(4),s.w,s.h,s.src,s.back,backSrc,sk].join('|');if(p&&p.sig===sig)return p;
 if(p){grp.remove(p.m);p.m.geometry.dispose()}const t=s.d*s.w*2,top=s.back?getBack():(s.src?imgTex(s.src):getBack());
 const m=block(s.w,s.h,t,top,edgeFor(sk),s.lines);if(s.opp&&s.back)m.rotation.z=Math.PI;m.renderOrder=3;grp.add(m);p=P[key]={m,sig,t,s};return p}
let lastBH='';function pileSync(b){const seen=new Set();if(typeof backHTML!=='undefined'&&backHTML!==lastBH){lastBH=backHTML;getBack()}b.querySelectorAll('.pile[data-z]').forEach(el=>{const own=el.closest('.zs');if(!own)return;const key=own.id+el.dataset.z;const s=el.offsetParent?pileState(el):null;if(!s){if(P[key]){grp.remove(P[key].m);delete P[key]}return}
  seen.add(key);const p=build(key,s),[x,y]=lay(el,b),op=vis(el);p.m.material.forEach(m=>{m.transparent=op<.999;m.opacity=op});p.m.visible=op>.01;if(!p.anim){const[px,py]=at(x+s.w/2,y+s.h/2);p.m.position.set(px,py,0);const tp=el.querySelector('.top');if(tp&&tp.offsetHeight){grp.updateMatrixWorld();const v0=new T.Vector3(px,py,0).applyMatrix4(grp.matrixWorld).project(cam),v1=new T.Vector3(px,py,p.t).applyMatrix4(grp.matrixWorld).project(cam),dy=(v0.y-v1.y)*canvas.clientHeight/2,k=(el.getBoundingClientRect().height/el.offsetHeight)||1,lv=(dy/k).toFixed(1)+'px';if(el.style.getPropertyValue('--g3l')!==lv)el.style.setProperty('--g3l',lv)}}});
 for(const k in P)if(!seen.has(k)){grp.remove(P[k].m);delete P[k]}}
let blobTex=null;function blobT(){return blobTex||(blobTex=canvasTex(256,320,(x,W,H)=>{x.shadowColor='rgba(0,0,0,1)';x.shadowBlur=26;x.fillStyle='rgba(0,0,0,1)';const r=14,a=40,b=40,w=W-80,h=H-80;x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();x.fill()}))}
const bigSrc=s=>s.replace('version=normal','version=large').replace('version=grid','version=display').replace('/normal/','/large/').replace('/grid/','/display/');
function geoFor(w,h){const k=Math.round(w)+'x'+Math.round(h);return cardGeo[k]||(cardGeo[k]=slab(w,h,1.4,w*.055))}
const artGeo={};function artFor(w,h){const k=Math.round(w)+'x'+Math.round(h);if(artGeo[k])return artGeo[k];const b=w*.03,iw=w-2*b,ih=h-2*b,g=new T.ShapeGeometry(shape(iw,ih,w*.025),6),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)/iw)/1.06+.5,(p.getY(i)/ih)/1.06+.5);uv.needsUpdate=true;return artGeo[k]=g}
const edgeMat=()=>{const m=new T.MeshBasicMaterial({color:0x0d0b12,transparent:true,depthTest:false});m.color.convertSRGBToLinear();return m};
function cardSync(b){const seen=new Set();let ord=0;b.querySelectorAll('.card').forEach(card=>{const id=card.dataset.id;if(!id||card.closest('.pile'))return;const face=card.querySelector(':scope>.face'),im=face&&face.querySelector(':scope>.f.real>img.ok');let c=C[id];
  const off=()=>{card.classList.remove('g3');if(c){c.m.visible=false;c.s.visible=false}};
  if(!face||!im||!card.offsetParent||card.closest('.bdrag'))return off();const nm=card.dataset.n,s0=im.currentSrc||im.src,api=s0.includes('api.scryfall.com');if(api&&!IMG[nm])return off();const pu=card.dataset.pu,base=api?IMG[nm]:s0,hi=pu?bigSrc(pu):BIG[nm]?(typeof viaArt==='function'?viaArt(BIG[nm],nm):BIG[nm]):(api?null:bigSrc(s0)),tb=hi?imgTex(hi):null,src=tb&&tb.userData.ready?hi:base,t=imgTex(src);if(!t.userData.ready)return off();
  const w=face.offsetWidth,h=face.offsetHeight,{M,op:op0,reached}=chain(face,b,0),op=Math.min(op0,vis(card));if(!reached)return off();
  if(!c||c.src!==src||c.w!==w||c.h!==h){if(c){grp.remove(c.m);grp.remove(c.s)}const m=new T.Mesh(geoFor(w,h),[edgeMat(),sideMat]),art=new T.Mesh(artFor(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false}));art.position.z=1.45;m.add(art);m.userData.art=art;grp.add(m);const s=new T.Mesh(new T.PlaneGeometry(w*1.5,h*1.42),new T.MeshBasicMaterial({map:blobT(),transparent:true,depthTest:false,depthWrite:false,opacity:.55}));s.visible=false;grp.add(s);c=C[id]={m,s,src,w,h,z:1.5}}const tp=card.closest('.bdrag')?1e5:0;c.s.renderOrder=5+ord+tp;c.m.renderOrder=10+2*ord+tp;c.m.userData.art.renderOrder=11+2*(ord++)+tp;
  seen.add(id);const p=M.transformPoint(new DOMPoint(w/2,h/2)),rot=Math.atan2(M.b,M.a),sc=Math.hypot(M.a,M.b),[px,py]=at(p.x,p.y),tz=1.5;
  c.z+=(tz-c.z)*.25;c.m.position.set(px,py,c.z);c.m.rotation.set(0,0,-rot);c.m.scale.set(sc,sc,1);const lf=(c.z-1.5)/12.5;c.s.position.set(px+w*(.035+.05*lf)*sc,py-h*(.05+.07*lf)*sc,.2);c.s.rotation.set(0,0,-rot);c.s.scale.set(sc*(1+.08*lf),sc*(1+.08*lf),1);c.s.visible=false;const mt=c.m.userData.art.material,br=/brightness\(([\d.]+)\)/.exec(getComputedStyle(face).filter||'');mt.color.setScalar(br?+br[1]:1);mt.opacity=op;c.m.material[0].opacity=op;c.m.visible=op>.01;card.classList.add('g3')});
 for(const id in C)if(!seen.has(id)){C[id].m.visible=false;C[id].s.visible=false;const e=typeof EL!=='undefined'&&EL[id];if(!e||!e.isConnected){grp.remove(C[id].m);grp.remove(C[id].s);delete C[id]}}}

function frame(now){raf=0;if(!on)return;if(!ok()){stop();return}try{VC=new Map();const b=camFit();floorSync(b);matSync(b);pileSync(b);cardSync(b);for(let i=anims.length-1;i>=0;i--){const a=anims[i],t=Math.min(1,(now-a.t0)/a.dur);a.fn(t);if(t>=1){anims.splice(i,1);a.done&&a.done()}}R.render(scene,cam)}catch(e){console.warn('gl3',e)}
 if(!document.hidden)raf=requestAnimationFrame(frame)}
function kick(){if(on&&!raf)raf=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',kick);
function start(){if(on||busy||!ok())return;busy=true;load(()=>{busy=false;if(!ok()||!window.THREE)return;if(!R&&!init())return;on=true;canvas.style.display='';document.documentElement.classList.add('gl3on');kick()})}
function stop(){on=false;document.documentElement.classList.remove('gl3on');document.querySelectorAll('.card.g3').forEach(e=>e.classList.remove('g3'));if(canvas)canvas.style.display='none'}
const ez=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function shuffle(o,dbl){if(!on)return false;const key=(o==='me'?'mL':'oR')+'lib',p=P[key];if(!p||p.anim||p.t<4)return false;const s=p.s,h1=p.t*.5,top=getBack(),la=Math.max(2,s.lines);
 const eb=edgeFor(typeof SLEEVE!=='undefined'?SLEEVE:'noctem'),A=block(s.w,s.h,h1,top,eb,la/2),B=block(s.w,s.h,p.t-h1,top,eb,la/2),base=p.m.position.clone(),rz=s.opp?Math.PI:0;[A,B].forEach(m=>{m.rotation.z=rz;m.position.copy(base);m.renderOrder=3;grp.add(m)});A.position.z=p.t-h1;p.m.visible=false;p.anim=1;
 const W=s.w,done=()=>{grp.remove(A);grp.remove(B);A.geometry.dispose();B.geometry.dispose();p.m.visible=true;p.anim=0};
 if(dbl){anims.push({t0:performance.now(),dur:1700,fn:t=>{const u=t<.5?t*2:(t-.5)*2,e3=ez(Math.max(0,(u-.62)/.3)),sp=Math.sin(Math.PI*Math.min(1,u/.92)),lift=W*.18*sp;
   A.position.set(base.x+W*.58*sp,base.y-W*.04*sp,(p.t-h1)*(1-sp)+lift*(1-e3*.6));A.rotation.set(0,-.18*sp,rz-.1*sp);B.position.set(base.x-W*.58*sp,base.y-W*.02*sp,lift*.4);B.rotation.set(0,.18*sp,rz+.08*sp)},done})}
 else anims.push({t0:performance.now(),dur:1150,fn:t=>{const k=Math.min(1,t/.82),sp=Math.sin(Math.PI*k),f=ez(Math.max(0,(t-.55)/.3));
   A.position.set(base.x+W*.95*sp,base.y+W*.18*sp,(p.t-h1)*(1-f)+W*.32*sp);A.rotation.set(.12*sp,.2*sp,rz+2*Math.PI*ez(k));B.position.set(base.x-W*.12*sp,base.y,h1*f);B.rotation.set(0,0,rz-.05*sp)},done});
 kick();return true}
function set(v){want=v;try{localStorage.setItem(KEY,v?'1':'0')}catch{}v?start():stop()}
addEventListener('resize',kick);
return{start,stop,kick,shuffle,set,_a:()=>anims,get on(){return on},get want(){return want}}})();
