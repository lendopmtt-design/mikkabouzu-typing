'use strict';
// Three-way merge: unchanged fields follow the server; local edits are retained.
(function(root){
 const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const key=x=>object(x)?(x.id?'id:'+x.id:x.date?'date:'+x.date+':'+(x.mode||''):JSON.stringify(x)):JSON.stringify(x);
 function merge(base,local,remote,path=''){
  if(eq(local,base))return clone(remote);
  if(eq(remote,base))return clone(local);
  if(eq(local,remote))return clone(local);
  if(Array.isArray(local)&&Array.isArray(remote)){
   if(['plan.days','customization.order','customization.hidden'].includes(path))return clone(local);
   const b=new Map((Array.isArray(base)?base:[]).map(x=>[key(x),x])),l=new Map(local.map(x=>[key(x),x])),r=new Map(remote.map(x=>[key(x),x]));
   const result=[];
   for(const k of new Set([...r.keys(),...l.keys()])){
    if(b.has(k)&&!l.has(k))continue;
    if(b.has(k)&&!r.has(k)&&eq(l.get(k),b.get(k)))continue;
    const v=merge(b.get(k),l.get(k),r.get(k),path+'.item');if(v!==undefined)result.push(v);
   }
   if(result.every(x=>object(x)&&x.date))result.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
   return result;
  }
  if(object(local)&&object(remote)){
   const result={};for(const k of new Set([...Object.keys(remote),...Object.keys(local),...Object.keys(base||{})])){
    if(['__proto__','constructor','prototype'].includes(k))continue;
    const v=merge(base?.[k],local[k],remote[k],path?path+'.'+k:k);if(v!==undefined)result[k]=v;
   }return result;
  }
  if(typeof local==='number'&&typeof remote==='number'){
   if(/^(keyStats|pairStats|keyErrors)\./.test(path))return Math.max(0,remote+local-(typeof base==='number'?base:0));
   if(path==='chapter')return Math.max(local,remote);
  }
  if(local===undefined&&base===undefined)return clone(remote);
  return clone(local);
 }
 root.TypingSyncMerge={merge,clone,eq};
})(globalThis);
