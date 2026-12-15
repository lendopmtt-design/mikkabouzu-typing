'use strict';
const TreeModel=(()=>{
 const stages=[
 ['小さな芽',.12,0],['窓辺へ',1,30],['家の天井',2.5,70],['屋根の上',6,120],['電柱の高さ',12,190],['校舎の上',25,280],['街のビル',60,400],['高層ビル',150,560],['東京タワーの先へ',334,760],['東京スカイツリーの先へ',635,1000],['超高層ビルの先へ',900,1300],['雲の中',2000,1660],['飛行機の空',10000,2100],['宇宙への入口',100000,2640],['宇宙ステーションの空',400000,3300],['月を目指して',384400000,4100]
 ].map(([name,height,water],i)=>({name,height,water,id:'stage-'+i}));
 const fresh=()=>({version:1,events:[],clears:[],badges:[],baseline:[]});
 function progress(t){const water=(t.events||[]).reduce((a,e)=>a+Math.max(0,e.ml||0),0),clears=new Set(t.clears||[]);let index=0;while(index<stages.length-1&&water>=stages[index+1].water&&clears.has(stages[index+1].id))index++;const next=stages[index+1],at=stages[index],ratio=next?Math.min(1,Math.max(0,(water-at.water)/(next.water-at.water))):1;return {water,index,next,blocked:!!next&&ratio===1,height:next?at.height+(next.height-at.height)*ratio:at.height,ratio};}
 function target(records,index,hard=false){const rs=records.filter(r=>!['roman','rhythm','roman-sentence','chat'].includes(r.mode)&&r.elapsed>=60&&r.count>0&&r.accuracy>=70).slice(-5);const speeds=rs.map(r=>Math.max(0,r.count-(r.errors||0))*60/r.elapsed).sort((a,b)=>a-b);const base=speeds.length?speeds[Math.floor(speeds.length/2)]:30;return {seconds:180,count:hard?300:Math.max(30,Math.round(base*3*(.85+Math.min(index,15)*.015))),accuracy:hard?98:index>=8?95:90};}
 function reward(t,r){if(!r||!r.count||!r.elapsed)return 0;const id=r.id||r.date+':'+r.mode;if((t.baseline||[]).includes(id)||t.events.some(e=>e.id===id))return 0;const ml=Math.floor(Math.min(r.elapsed,r.limit||r.elapsed)*10/60*10)/10;if(ml<=0)return 0;t.events.push({id,date:r.date,ml});return ml;}
 function pass(r,goal){return !!r&&r.full&&r.elapsed>=goal.seconds&&Math.max(0,r.count-(r.errors||0))>=goal.count&&r.accuracy>=goal.accuracy;}
 return {stages,fresh,progress,target,reward,pass};
})();
if(typeof module!=='undefined')module.exports=TreeModel;
