'use strict';
// Pure record analysis; no network, inferred diagnosis or pass probability.
const CoachModel = (() => {
 const grades=Object.fromEntries((typeof ExamGrades!=='undefined'?ExamGrades:require('./exam-grades.js')).map(g=>[g.name,g]));
 const key=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
 const ordinal=d=>{const p=String(d).split('-').map(Number);return Date.UTC(p[0],p[1]-1,p[2])/86400000};
 const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
 const rate=r=>r.count*60/r.elapsed;
 const valid=r=>r&&r.mode!=='roman'&&r.mode!=='roman-sentence'&&r.mode!=='rhythm'&&r.mode!=='chat'&&Number.isFinite(r.elapsed)&&r.elapsed>0&&Number.isFinite(r.count)&&r.count>0&&Number.isFinite(r.accuracy)&&Number.isFinite(Date.parse(r.date));
 function pace(r){
  if(!r||r.elapsed<60||!Array.isArray(r.trace)||r.trace.length<4)return null;
  const points=r.trace.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.n)&&p.t>=0&&p.t<=r.elapsed).sort((a,b)=>a.t-b.t);
  if(points.length<4||points.at(-1).t<r.elapsed*.7)return null;
  // Confirmed character count, including the effect of corrections; not raw keystroke speed.
  const half=r.elapsed/2,before=points.filter(p=>p.t<=half).at(-1);
  if(!before||half-before.t>Math.max(15,half*.25))return null;
  const front=before.n*60/half,back=(r.count-before.n)*60/half;
  if(front<=0)return null;
  return {front,back,change:(back-front)/front*100};
 }
 function comparable(records,r){return records.filter(x=>x!==r&&x.target&&x.target===r.target&&Math.abs(x.elapsed-r.elapsed)<=Math.max(3,r.elapsed*.05)&&Date.parse(x.date)<Date.parse(r.date)).at(-1)||null}
 function analyze(state,prefs={},now=new Date()){
  const records=(state.records||[]).filter(valid).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),recent=records.slice(-5),today=key(now),grade=grades[prefs.grade]?prefs.grade:'1級';
  const weak={},errors={delete:0,insert:0,replace:0,punctuation:0};let sampled=0;
  for(const r of recent){const details=r.detail||r.mistakes||[];if(!r.detail&&r.errors>details.length)sampled++;for(const d of details){if(d.type in errors)errors[d.type]++;if(/[、。！？「」・：；,.!?]/u.test((d.a||'')+(d.b||'')))errors.punctuation++;for(const ch of d.a||''){if(ch.trim())weak[ch]=(weak[ch]||0)+1;}}}
  const accuracy=mean(recent.map(r=>r.accuracy)),speed=mean(recent.filter(r=>r.elapsed>=60).map(rate)),last=records.at(-1),gap=last?ordinal(today)-ordinal(key(last.date)):0;
  // Compare two groups of three of the same timed mode, never short review vs exam.
  const cohorts={};for(const r of records.filter(r=>r.elapsed>=60&&r.full)){const k=r.mode+':'+Math.round(r.elapsed/30);(cohorts[k]??=[]).push(r)}
  const group=Object.values(cohorts).filter(a=>a.length>=6).sort((a,b)=>Date.parse(b.at(-1).date)-Date.parse(a.at(-1).date))[0];
  let trend=null;if(group){const a=group.slice(-6,-3),b=group.slice(-3),old=mean(a.map(rate)),next=mean(b.map(rate)),ac=mean(b.map(r=>r.accuracy))-mean(a.map(r=>r.accuracy));trend={old,next,percent:old?(next-old)/old*100:0,accuracy:ac,count:6,plateau:Math.abs(next-old)/Math.max(1,old)<.03&&Math.abs(ac)<1};}
  const due=(state.reviews||[]).filter(r=>r.due<=today),exam=records.filter(r=>r.mode==='exam'&&r.full&&r.elapsed>=600).slice(-5);
  const scores=exam.map(r=>Math.max(0,r.count-r.errors*grades[grade].penalty));
  const weekStart=new Date(now);weekStart.setHours(0,0,0,0);weekStart.setDate(weekStart.getDate()-6);const previous=new Date(weekStart);previous.setDate(previous.getDate()-7);
  const week=records.filter(r=>Date.parse(r.date)>=+weekStart&&Date.parse(r.date)<=+now),prev=records.filter(r=>Date.parse(r.date)>=+previous&&Date.parse(r.date)<+weekStart);
  return {records,recent,last,accuracy,speed,gap,grade,weak:Object.entries(weak).sort((a,b)=>b[1]-a[1]).slice(0,8),errors,sampled,trend,due,pace:pace(last),exam,scores,minimum:grades[grade].minimum,week:{count:week.length,days:new Set(week.map(r=>key(r.date))).size,minutes:week.reduce((s,r)=>s+r.elapsed,0)/60,accuracy:mean(week.map(r=>r.accuracy)),previousAccuracy:mean(prev.map(r=>r.accuracy)),previousCount:prev.length},previous:last?comparable(records,last):null};
 }
 function plan(a,p){
  const minutes=+p.minutes===3?3:Math.max(5,Math.min(60,Math.round((+p.minutes||5)/5)*5));
  const returner=a.gap>=3||p.mood==='tired';
  const focus=p.mood==='tired'?'calm':a.accuracy!==null&&a.accuracy<97?'accuracy':a.trend?.plateau?'rhythm':'speed';
  const spans=minutes===3?[60,120]:[120,180,...Array.from({length:minutes/5-1},()=>300)];
  if(returner){spans[1]+=spans[0]-60;spans[0]=60;}
  return spans.map((seconds,i)=>{
   let kind=i===0&&a.due.length?'review':i===0&&returner?'return':i===0&&a.weak.length?'weak':i===0?'warm':focus;
   const labels={review:'復習する一文',return:'1分だけ再スタート',weak:'苦手な文字を練習',warm:'指ならし',accuracy:'正確さを優先',rhythm:'区切りを意識して入力',speed:'少し長い文章に挑戦',calm:'落ち着いて一文ずつ'};
   const reasons={calm:'短めの文を選び、正確さを優先します。無理せず途中で終了しても大丈夫。',review:`復習日を迎えた文章が${a.due.length}件あります。`,return:p.mood==='tired'?'今日は疲れ気味。短い文章から始めます。':`${a.gap}日ぶりの練習。まず1分で感覚を戻します。`,weak:`直近5回で「${a.weak.map(x=>x[0]).slice(0,3).join('・')}」に違いがありました。`,warm:a.records.length?'本練習の前に入力の感覚を整えます。':'最初は短い文章で操作に慣れましょう。',accuracy:`最近の平均正確さは${a.accuracy?.toFixed(1)}%。一文ずつ確認しましょう。`,rhythm:'同じ条件の直近6回で変化が小さめです。文節ごとに区切る練習に切り替えます。',speed:'正確さを保ちながら、止まらず入力する練習です。'};
   return {seconds,kind,title:labels[kind],reason:reasons[kind]};
  });
 }
 function chooseText(topics,a,kind,sequence=0){
  const gentle=['warm','return','accuracy','calm'].includes(kind)||(a.accuracy!==null&&a.accuracy<97),hard=!gentle&&a.recent.length>=3&&a.accuracy>=98;
  const pool=topics.flatMap((t,topic)=>t.paragraphs.map(text=>({text,topic,title:t.title,weight:[...text].filter(c=>/[一-龯]/.test(c)).length/Math.max(1,text.length)})));
  const ranked=pool.map(x=>({...x,score:(kind==='weak'?a.weak.reduce((s,[ch,n])=>s+(x.text.includes(ch)?n:0),0)*20:0)+(gentle?-x.text.length*.05-x.weight*5:hard?x.text.length*.01+x.weight*5:0)})).sort((x,y)=>y.score-x.score);
  const eligible=kind==='weak'&&a.weak.length?ranked.filter(x=>a.weak.some(([ch])=>x.text.includes(ch))):ranked;const choices=eligible.length?eligible:ranked;const chosen=choices[sequence%Math.min(12,choices.length)];if(!chosen)return {target:'今日は、自分のペースで練習します。',title:'一文練習',topic:0,level:'短い文章'};
  let target=chosen.text;for(let i=1;target.length<1800&&i<1800;i++)target+=topics[chosen.topic].paragraphs[i%topics[chosen.topic].paragraphs.length];
  return {target,title:chosen.title,topic:chosen.topic,level:gentle?'短めの文を優先':hard?'漢字・長めの文を多めに':'標準の文章'};
 }
 function calendar(p,now=new Date()){
  const rows=[],start=new Date(now);start.setHours(12,0,0,0);const days=Array.isArray(p.days)?p.days:[1,2,3,4,5];const exam=/^\d{4}-\d{2}-\d{2}$/.test(p.examDate||'')?p.examDate:'';
  for(let i=0;i<7;i++){const d=new Date(start);d.setDate(d.getDate()+i);const date=key(d),left=exam?ordinal(exam)-ordinal(date):null,active=days.includes(d.getDay());let task=!active?'休養・任意の復習':left!==null&&left<0?'次の目標を設定':left===0?'試験当日：軽い確認':left!==null&&left<=3?'復習とWordの確認':i%3===2?'Wordの苦手操作':i%3===1?'正確さと復習':'今日の専用メニュー';rows.push({date,active,task,left});}return rows;
 }
 return {grades,key,mean,rate,pace,comparable,analyze,plan,chooseText,calendar};
})();
if(typeof module!=='undefined')module.exports=CoachModel;
