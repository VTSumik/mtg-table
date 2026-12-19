function pairKind(c){const o=String(c.oracle||''),t=String(c.type||''),nm=String(c.name||'').split(' // ')[0];
 const pw=(o.match(/(?:^|\n)Partner with ([^\n(]+?)\s*(?:\(|\n|$)/)||[])[1],pg=pw?null:(o.match(/(?:^|\n)Partner(?:\u2014([^\n(]+?))?\s*(?:\(|\n|$)/)||null);
 return{nm,pw:pw?pw.trim().toLowerCase():null,pg:pg?(pg[1]||'').trim().toLowerCase():null,ff:/(?:^|\n)Friends forever\b/.test(o),bgc:/(?:^|\n)Choose a Background\b/i.test(o),bg:/\bBackground\b/.test(t)&&/\bEnchantment\b/.test(t),dc:/(?:^|\n)Doctor's companion\b/.test(o),doc:/\bTime Lord\b/.test(t)&&/\bDoctor\b/.test(t)}}
function pairOk(a,b,strict){const A=pairKind(a),B=pairKind(b),bare=c=>!String(c.oracle||'').trim()&&!/\bBackground\b/.test(String(c.type||''));if(!strict&&(bare(a)||bare(b)))return true;
 if(A.pw||B.pw)return !!(A.pw&&B.pw&&A.pw===B.nm.toLowerCase()&&B.pw===A.nm.toLowerCase());
 if(A.pg!==null&&B.pg!==null&&A.pg===B.pg)return true;
 if(A.ff&&B.ff)return true;
 if((A.bgc&&B.bg)||(B.bgc&&A.bg))return true;
 if((A.dc&&B.doc)||(B.dc&&A.doc))return true;
 return false}
function setCommander(cards,e){const cur=cards.filter(x=>x!==e&&x.section==='cmdr');
 const keep=e.card?cur.find(x=>x.card&&pairOk(x.card,e.card,true))||null:null,moved=cur.filter(x=>x!==keep);
 moved.forEach(x=>x.section='main');e.section='cmdr';
 const nm=x=>(x.card?x.card.name:x.asked||'').split(' // ')[0];
 return{keep,moved,text:moved.length?`${nm(e)} is your commander now. ${moved.map(nm).join(' and ')} moved to the deck.`:keep?`${nm(e)} joins ${nm(keep)} as a second commander.`:`${nm(e)} is your commander now.`}}
