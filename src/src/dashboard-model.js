'use strict';
const DashboardModel=(()=>{
 const day=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
 const stamp=d=>{const a=d.split('-').map(Number);return Date.UTC(a[0],a[1]-1,a[2])/864e5};
 const number=x=>Number.isFinite(x)?x:0;
 const isRoman=r=>r.inputKind==='roman'||['roman','rhythm','roman-sentence'].includes(r.mode)&&r.inputKind!=='japanese';
 function records(state){return [...(state.records||[]),...(state.chatRecords||[]).map(r=>({...r,mode:'chat',elapsed:r.elapsed||r.count*60/Math.max(1,r.cpm)}))].filter(r=>r.count>0&&r.elapsed>0&&Number.isFinite(r.accuracy)&&Number.isFinite(Date.parse(r.date)));}
 function analyze(state,{days=7,mode='all',input='japanese'}={},now=new Date()){
  const all=records(state),end=day(now),start=days==='all'?all.reduce((a,r)=>day(r.date)<a?day(r.date):a,end):day(new Date(now.getFullYear(),now.getMonth(),now.getDate()-Number(days)+1));
  const rs=all.filter(r=>day(r.date)>=start&&day(r.date)<=end&&(input==='all'||(input==='roman')===isRoman(r))&&(mode==='all'||mode==='paper'&&r.paper||mode===r.bankKind||['60','180','600'].includes(mode)&&Math.abs((r.limit||r.elapsed)-Number(mode))<2));
  const buckets={};for(const r of rs)(buckets[day(r.date)]??=[]).push(r);
  const points=Object.entries(buckets).sort(([a],[b])=>a.localeCompare(b)).map(([date,rows])=>{const elapsed=rows.reduce((s,r)=>s+r.elapsed,0),count=rows.reduce((s,r)=>s+r.count,0);return {date,rows,speed:count*60/elapsed,accuracy:rows.reduce((s,r)=>s+r.accuracy*r.count,0)/count,errors:rows.reduce((s,r)=>s+number(r.errors),0),minutes:elapsed/60};});
  const last=rs.slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).at(-1),previous=last?rs.filter(r=>r!==last&&r.mode===last.mode&&r.bankKind===last.bankKind&&!!r.paper===!!last.paper&&Math.abs(r.elapsed-last.elapsed)<=5&&Date.parse(r.date)<Date.parse(last.date)).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).at(-1):null;
  return {start,end,points,rs,last,previous,best:Math.max(0,...rs.map(r=>r.count*60/r.elapsed)),span:Math.max(1,stamp(end)-stamp(start)),stamp};
 }
 const defaults={theme:'mint',font:'ud',fontSize:18,layout:'stack',timer:'center',progress:true,inputHeight:240,lineHeight:1.9,keySound:false,effectSound:false,animation:'normal',input:'japanese',order:['foundation','rhythm','weak','chat'],hidden:[]};
 function prefs(v={}){const p={...defaults,...v};for(const [k,values]of Object.entries({theme:['mint','blue','dark'],font:['ud','meiryo','mincho','gothic','mono'],layout:['stack','side'],timer:['center','right'],animation:['normal','reduced','off'],input:['japanese','roman']}))if(!values.includes(p[k]))p[k]=defaults[k];for(const [k,min,max]of [['fontSize',14,28],['inputHeight',120,480],['lineHeight',1.3,2.6]])p[k]=Math.max(min,Math.min(max,Number(p[k])||defaults[k]));p.order=[...new Set([...(Array.isArray(p.order)?p.order:[]).filter(k=>defaults.order.includes(k)),...defaults.order])];p.hidden=(Array.isArray(p.hidden)?p.hidden:[]).filter(k=>defaults.order.includes(k));return p;}
 return {day,stamp,analyze,records,isRoman,defaults,prefs};
})();
if(typeof module!=='undefined')module.exports=DashboardModel;
