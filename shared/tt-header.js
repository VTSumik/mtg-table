(function(){
'use strict';
if(window.__ttHeader)return;window.__ttHeader=true;

var me=document.currentScript;
var DISCORD='https://discord.gg/VZHUuTtFMQ';
var S='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">';

var EXPLORE=[
 {label:'Decks',small:'Public Noctem decks & starter lists ready to playtest',href:'/explore',
  icon:S+'<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 17l9 4.5 9-4.5"/></svg>'},
 {label:'Cards',small:'Search live Scryfall cards & add to your decks',href:'/explore?tab=cards',
  icon:S+'<rect x="6" y="3" width="12" height="17" rx="2.5"/><path d="M9.5 8h5M9.5 12h3.5"/></svg>'},
 {label:'New Sets',small:'Upcoming releases, fresh previews & reprints',href:'/sets',
  icon:S+'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.5l3 2"/></svg>'},
 {label:'Commander Precons',small:'Preconstructed Commander decks to browse or goldfish',href:'/explore?tab=cmdr-precons',
  icon:S+'<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M12 13l9-5M12 13v8M12 13L3 8"/></svg>'},
 {label:'Rankings',small:'Noctem Commander, cEDH & Anything Goes ladders',href:'/rankings',
  icon:S+'<path d="M12 3l8 4v5.5c0 4.6-3.3 8.1-8 9.5-4.7-1.4-8-4.9-8-9.5V7l8-4z"/><path d="M8.5 13.5l2.5-3 2 2 2.5-3.5"/></svg>'},
 {label:'Brackets',small:'The Noctem brackets, Eclipses & the card list',href:'/brackets',
  icon:S+'<path d="M12 2.5 20 6v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3.5z"/><path d="M9 12.2 12 9.5l3 2.7"/></svg>'},
 {label:'Other Precons',small:'Challenger and themed prebuilt decks',href:'/explore?tab=other-precons',
  icon:S+'<rect x="3.5" y="6.5" width="17" height="13" rx="2"/><path d="M3.5 10.5h17M8 6.5V4.5h8v2"/></svg>'},
 {label:'Players',small:'Community brewers, ladder ratings & shared lists',href:'/explore?tab=players',
  icon:S+'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 19a4.2 4.2 0 0 1 5-3.9"/></svg>'}
];
var GAMES=[
 {label:'Play vs AI',small:'Test a deck against the computer, no one else needed',href:'/play',
  icon:S+'<path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>'},
 {label:'Play Online',small:'Host a private table and share a room code',href:'/online',
  icon:S+'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 19a4.2 4.2 0 0 1 5-3.9"/></svg>'},
 {label:'Play Ranked',small:'Rated matches that move you up the ladder',href:'/ranked',
  icon:S+'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8L12 3z"/></svg>'}
];
var LINKS=[
 {id:'home',     label:'Home',       href:'/'},
 {id:'decks',    label:'Your Decks', href:'/decks'},
 {id:'community',label:'Community',  href:'/community'},
 {id:'help',     label:'Help',       href:'/help'}
];

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function file(){if(/^\/u\//.test(location.pathname))return '/profile';var p=location.pathname.split('/').pop().replace(/\.html$/,'');return p&&p!=='index'?'/'+p:'/'}
function tabOf(href){var m=/[?&]tab=([^&#]*)/.exec(href);return m?decodeURIComponent(m[1]):''}

var curFile=file(),curTab=tabOf(location.search);
function itemOn(it){return it.href.split('?')[0]===curFile&&tabOf(it.href)===curTab}

var active=me&&me.getAttribute('data-active');
if(active==='play'||active==='friends'||active==='ranked')active='games';
if(!active){
 if(curFile==='/explore'||curFile==='/rankings'||curFile==='/brackets')active='explore';
 else if(GAMES.some(function(g){return g.href===curFile}))active='games';
 else LINKS.forEach(function(l){if(l.href===curFile)active=l.id});
}

if(!document.querySelector('link[href*="family=Montserrat"]')){
 var fl=document.createElement('link');fl.rel='stylesheet';
 fl.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@700;800;900&display=swap';
 document.head.appendChild(fl);
}

var moon='<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="10.5" fill="none" stroke="#9b82ff" stroke-width="1.8"/><path d="M8 9a7 7 0 0 0 9 9" fill="none" stroke="#ebe6f7" stroke-width="1.8" stroke-linecap="round"/></svg>';
var chev='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

function ddButton(id,label,panelId,on){
 return '<button type="button" class="tt-link'+(on?' is-active':'')+'" id="'+id+'" aria-expanded="false" aria-controls="'+panelId+'"><span>'+label+'</span>'+chev+'</button>';
}
function ddPanel(id,items,wide){
 return '<div class="tt-dd'+(wide?' wide':'')+'" id="'+id+'">'+items.map(function(it){
  var on=itemOn(it);
  return '<a href="'+it.href+'"'+(on?' class="is-active" aria-current="page"':'')+'><span class="ic">'+it.icon+'</span><span class="tx"><b>'+esc(it.label)+(it.soon?'<span class="soon">Soon</span>':'')+'</b><small>'+esc(it.small)+'</small></span></a>';
 }).join('')+'</div>';
}
function drawerGroup(title,items){
 return '<div class="grp">'+title+'</div>'+items.map(function(it){
  return '<a class="sub'+(itemOn(it)?' is-active':'')+'" href="'+it.href+'">'+esc(it.label)+(it.soon?'<span class="soon">Soon</span>':'')+'</a>';
 }).join('');
}

function linkHtml(id){
 var l=LINKS.filter(function(x){return x.id===id})[0],on=l.id===active;
 return '<a class="tt-link'+(on?' is-active':'')+'" href="'+l.href+'"'+(on?' aria-current="page"':'')+'>'+esc(l.label)+'</a>';
}
var nav=
 linkHtml('home')+
 ddButton('tt-exbtn','Explore','tt-ex',active==='explore')+
 linkHtml('decks')+
 ddButton('tt-gmbtn','Games','tt-gm',active==='games')+
 linkHtml('community')+linkHtml('help');

var drawer=
 drawerGroup('Explore',EXPLORE)+
 drawerGroup('Games',GAMES)+
 '<div class="grp">Noctem Tabletop</div>'+
 LINKS.map(function(l){return '<a'+(l.id===active?' class="is-active" aria-current="page"':'')+' href="'+l.href+'">'+esc(l.label)+'</a>'}).join('');

var html=
 '<div class="tt-fade" aria-hidden="true"></div>'+
 '<nav class="tt-nav" aria-label="Site"><div class="tt-in">'+
  '<a class="tt-logo" href="/">'+moon+'<b>NOCTEM</b><small>Tabletop</small></a>'+
  '<div class="tt-links">'+nav+'</div>'+
  '<div class="tt-actions"><div id="accountSlot"></div>'+
   '<a class="tt-cta" href="'+DISCORD+'" target="_blank" rel="noopener noreferrer">Join Community</a>'+
   '<button type="button" class="tt-toggle" id="tt-open" aria-label="Open menu" aria-expanded="false" aria-controls="tt-drawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'+
  '</div>'+
 '</div>'+ddPanel('tt-ex',EXPLORE,true)+ddPanel('tt-gm',GAMES,false)+'</nav>'+
 '<div class="tt-drawer" id="tt-drawer"><div class="bd" id="tt-bd"></div>'+
  '<aside class="pn" role="dialog" aria-modal="true" aria-label="Menu">'+
   '<div class="hd"><span class="ttl">Menu</span><button type="button" class="x" id="tt-close" aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+
   '<div class="ls">'+drawer+'</div>'+
   '<a class="cta" href="'+DISCORD+'" target="_blank" rel="noopener noreferrer">Join Community</a>'+
  '</aside></div>';

function tab(id,label,href,icon){
 var on=id===active;
 return '<a class="tt-tab'+(on?' is-active':'')+'" href="'+href+'"'+(on?' aria-current="page"':'')+'>'+S+icon+'</svg><span>'+label+'</span></a>';
}
var moreOn=active==='community'||active==='help';
html+=
 '<nav class="tt-tabs" aria-label="App">'+
  tab('home','Home','/','<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>')+
  tab('explore','Explore','/explore','<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2z"/>')+
  '<button type="button" class="tt-tab main'+(active==='games'?' is-active':'')+'" id="tt-play" aria-expanded="false" aria-controls="tt-sheet"><i>'+S+'<path d="M8 5.5v13l11-6.5-11-6.5z"/></svg></i><span>Play</span></button>'+
  tab('decks','Decks','/decks','<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 17l9 4.5 9-4.5"/>')+
  '<button type="button" class="tt-tab'+(moreOn?' is-active':'')+'" id="tt-more" aria-expanded="false" aria-controls="tt-drawer">'+S+'<path d="M4 7h16M4 12h16M4 17h16"/></svg><span>More</span></button>'+
 '</nav>'+
 '<div class="tt-sheet" id="tt-sheet" role="dialog" aria-label="Play">'+GAMES.map(function(it){
  var on=itemOn(it);
  return '<a href="'+it.href+'"'+(on?' class="is-active" aria-current="page"':'')+'><span class="ic">'+it.icon+'</span><span class="tx"><b>'+esc(it.label)+'</b><small>'+esc(it.small)+'</small></span></a>';
 }).join('')+'</div>';

document.body.insertAdjacentHTML('afterbegin',html);
document.body.classList.add('tt-on');

function mountAccount(){
 var s=document.getElementById('accountSlot');
 if(s&&!s.children.length&&window.TTAccount&&TTAccount.mount){try{TTAccount.mount('#accountSlot')}catch(e){}}
}
mountAccount();
document.addEventListener('DOMContentLoaded',mountAccount);
addEventListener('load',function(){setTimeout(mountAccount,300)});

var navEl=document.querySelector('.tt-nav');
var dds=[['tt-exbtn','tt-ex'],['tt-gmbtn','tt-gm']].map(function(p){return{b:document.getElementById(p[0]),p:document.getElementById(p[1])}});
function place(d){
 var br=d.b.getBoundingClientRect(),nr=navEl.getBoundingClientRect(),w=d.p.offsetWidth||360;
 var cx=Math.min(Math.max(br.left+br.width/2,12+w/2),innerWidth-12-w/2);
 d.p.style.left=(cx-nr.left)+'px';
}
function closeAll(except){dds.forEach(function(d){if(d!==except){d.p.classList.remove('show');d.b.setAttribute('aria-expanded','false')}})}
function toggle(d){
 var o=!d.p.classList.contains('show');
 closeAll(o?d:null);
 if(o)place(d);
 d.p.classList.toggle('show',o);d.b.setAttribute('aria-expanded',String(o));
}
dds.forEach(function(d){d.b.addEventListener('click',function(e){e.stopPropagation();toggle(d)})});
document.addEventListener('click',function(e){if(!e.target.closest('.tt-dd')&&!e.target.closest('.tt-link'))closeAll()});
var lastY=scrollY;
addEventListener('scroll',function(){
 closeAll();
 var y=scrollY,d=y-lastY,end=y+innerHeight>=document.documentElement.scrollHeight-4;
 if(y<60||d<-6)document.body.classList.remove('tt-tabs-off');
 else if(d>6&&!end)document.body.classList.add('tt-tabs-off');
 if(Math.abs(d)>6||y<60)lastY=y;
},{passive:true});
addEventListener('resize',function(){closeAll()});

var dw=document.getElementById('tt-drawer'),op=document.getElementById('tt-open'),cl=document.getElementById('tt-close');
var more=document.getElementById('tt-more'),playBtn=document.getElementById('tt-play'),sheet=document.getElementById('tt-sheet'),opener=op;
function setSheet(o){sheet.classList.toggle('show',o);playBtn.setAttribute('aria-expanded',String(o))}
function setDw(o,from){
 if(from)opener=from;
 if(o)setSheet(false);
 dw.classList.toggle('open',o);op.setAttribute('aria-expanded',String(o));more.setAttribute('aria-expanded',String(o));
 document.documentElement.style.overflow=o?'hidden':'';
 if(o)cl.focus();else opener.focus();
}
op.addEventListener('click',function(){setDw(true,op)});
more.addEventListener('click',function(){setDw(true,more)});
playBtn.addEventListener('click',function(e){e.stopPropagation();setSheet(!sheet.classList.contains('show'))});
document.addEventListener('click',function(e){if(!e.target.closest('#tt-sheet'))setSheet(false)});
addEventListener('resize',function(){setSheet(false)});
cl.addEventListener('click',function(){setDw(false)});
document.getElementById('tt-bd').addEventListener('click',function(){setDw(false)});
dw.addEventListener('keydown',function(e){
 if(e.key!=='Tab')return;
 var f=dw.querySelectorAll('a[href],button');if(!f.length)return;
 var a=f[0],z=f[f.length-1];
 if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}
 else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
});
dw.addEventListener('click',function(e){if(e.target.closest('.ls a'))document.documentElement.style.overflow=''});

document.addEventListener('keydown',function(e){
 if(e.key!=='Escape')return;
 if(dw.classList.contains('open')){setDw(false);return}
 if(sheet.classList.contains('show')){setSheet(false);playBtn.focus();return}
 var open=dds.filter(function(d){return d.p.classList.contains('show')})[0];
 if(open){closeAll();open.b.focus()}
});
addEventListener('resize',function(){if(innerWidth>980&&dw.classList.contains('open')){dw.classList.remove('open');document.documentElement.style.overflow=''}});

function interceptExplore(e){
 var a=e.target.closest('a[href]');
 if(!a||typeof window.ttExploreGoto!=='function')return;
 var h=a.getAttribute('href');
 if(h.split('?')[0]!==curFile)return;
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.button===1)return;
 e.preventDefault();
 closeAll();
 if(dw.classList.contains('open'))setDw(false);
 window.ttExploreGoto(tabOf(h)||'decks');
}
document.getElementById('tt-ex').addEventListener('click',interceptExplore);
dw.addEventListener('click',interceptExplore);
window.TTHeader={setExploreTab:function(tab){
 curTab=tab||'';
 [].forEach.call(document.querySelectorAll('#tt-ex a,#tt-drawer .ls a.sub'),function(a){
  var h=a.getAttribute('href'),on=h.split('?')[0]===curFile&&tabOf(h)===curTab;
  a.classList.toggle('is-active',on);
  if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
}};
var FOOT=[['/help','Help'],['/community','Community'],[DISCORD,'Discord',1],['https://noctemstudios.com','Noctem Studios',1]];
function buildFoot(){
 var here=(location.pathname.replace(/\.html$/,'').replace(/\/+$/,'')||'/').toLowerCase();
 Array.prototype.forEach.call(document.querySelectorAll('footer.tt-foot'),function(f){
  if(f.getAttribute('data-built'))return;f.setAttribute('data-built','1');
  var links=FOOT.filter(function(l){return l[2]||l[0]!==here}).map(function(l){
   return '<a href="'+l[0]+'"'+(l[2]?' target="_blank" rel="noopener noreferrer"':'')+'>'+l[1]+'</a>'}).join('');
  f.innerHTML='<div class="tt-foot-in"><div class="tt-foot-row"><div><a class="tt-foot-brand" href="https://noctemstudios.com" target="_blank" rel="noopener noreferrer">NOCTEM</a>'
   +'<p class="tt-foot-copy">\u00a9 '+new Date().getFullYear()+' Noctem Studios. Built in the Dark.</p></div>'
   +'<nav aria-label="Footer">'+links+'</nav></div>'
   +'<p class="tt-foot-legal">Noctem Tabletop is unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards of the Coast. Portions of the materials used are property of Wizards of the Coast. \u00a9Wizards of the Coast LLC.</p></div>';
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',buildFoot);else buildFoot();
})();


if (!document.querySelector('link[href*="tt-scroll.css"]')) {
  const sc = document.createElement('link');
  sc.rel = 'stylesheet';
  sc.href = '/shared/tt-scroll.css';
  document.head.appendChild(sc);
}
if (!window.TTImg && !document.querySelector('script[src*="tt-img.js"]')) {
  const ti = document.createElement('script');
  ti.src = '/shared/tt-img.js';
  document.head.appendChild(ti);
}
if (!document.querySelector('script[src*="tt-cursor.js"]')) {
  const cu = document.createElement('script');
  cu.src = '../shared/tt-cursor.js';
  document.head.appendChild(cu);
}
if (!document.querySelector('script[src*="tt-fx.js"]')) {
  const fx = document.createElement('script');
  fx.src = '../shared/tt-fx.js';
  document.head.appendChild(fx);
}
