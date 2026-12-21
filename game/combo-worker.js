'use strict';
const ckey=n=>String(n||'').split(' // ')[0].toLowerCase();
let D=null;
onmessage=async e=>{const m=e.data;
 if(m.load){try{const r=await fetch(m.load);if(!r.ok){postMessage({ready:0});return}D=await r.json();D.byCard=new Map();
  D.combos.forEach((c,i)=>c[1].forEach(k=>{const key=ckey(D.cards[k]);let a=D.byCard.get(key);if(!a){a=[];D.byCard.set(key,a)}a.push(i)}));postMessage({ready:D.combos.length})}catch(x){postMessage({ready:0})}return}
 if(!D){postMessage({id:m.id,idx:[],combos:{},cards:{},feats:{}});return}
 const keys=new Set([...m.main,...m.cmd].map(ckey)),ck=new Set(m.cmd.map(ckey)),cand=new Set();
 for(const k of keys)for(const i of D.byCard.get(k)||[])cand.add(i);
 const idx=[...cand].filter(i=>{const c=D.combos[i];return c[1].every((k,j)=>{const key=ckey(D.cards[k]);return keys.has(key)&&(!(c[2]&(1<<j))||ck.has(key))})}).sort((a,b)=>a-b).slice(0,300);
 const combos={},cards={},feats={};
 for(const i of idx){const c=D.combos[i];combos[i]=c;for(const k of c[1])cards[k]=D.cards[k];for(const k of c[3]||[])feats[k]=D.feats[k]}
 postMessage({id:m.id,idx,combos,cards,feats})};
