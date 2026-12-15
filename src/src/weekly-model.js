'use strict';
(function(root){
 const day=d=>{d=new Date(d);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
 const minutes=v=>Number(v)===0?0:Math.max(5,Math.min(60,Math.round((Number(v)||5)/5)*5));
 function schedule(p={}){const days=p.days||[1,2,3,4,5];return Object.fromEntries(Array.from({length:7},(_,i)=>[i,p.weeklyMinutes&&Object.hasOwn(p.weeklyMinutes,i)?minutes(p.weeklyMinutes[i]):days.includes(i)?minutes(p.minutes||5):0]));}
 function progress(records,p,date=new Date()){const key=day(date),planned=schedule(p)[new Date(date).getDay()]*60,actual=records.filter(r=>day(r.date)===key&&Number.isFinite(r.elapsed)&&r.elapsed>0).reduce((s,r)=>s+r.elapsed,0);return {date:key,planned,actual,remaining:Math.max(0,Math.ceil(planned-actual))};}
 function week(records,p,now=new Date()){const monday=new Date(now);monday.setHours(12,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);return Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return {...progress(records,p,d),weekday:d.getDay(),today:day(d)===day(now)};});}
 function trim(tasks,seconds){const result=[];let left=Math.max(0,Math.ceil(seconds));for(const task of tasks){if(!left)break;const n=Math.min(left,task.seconds);result.push({...task,seconds:n});left-=n;}return result;}
 function recommend(a,p,date=new Date()){
  const weekday=new Date(date).getDay(),total=schedule(p)[weekday]*60;
  if(!total)return {title:'休養の日',reason:'練習を詰め込まず、次の日に備えましょう。',tasks:[]};
  const weak=(a.weak||[]).slice(0,3).map(x=>x[0]).join('・');
  const gentle=p.mood==='tired'||a.gap>=3;
  const low=a.accuracy!==null&&a.accuracy<97;
  const left=p.examDate?(Date.parse(p.examDate+'T12:00:00')-Date.parse(day(date)+'T12:00:00'))/86400000:null;
  let kind=['accuracy','weak','rhythm','speed','weak','speed','accuracy'][weekday];
  let reason='基礎・正確さ・入力のリズム・長文を曜日ごとに組み合わせます。';
  if(!a.records.length){kind=weekday%2?'warm':'accuracy';reason='まだ日本語の記録がないため、基礎と正確さから始めます。';}
  else if(gentle){kind='calm';reason=p.mood==='tired'?'疲れ気味の設定なので、短い文章を優先します。':a.gap+'日ぶりの練習。無理なく感覚を戻します。';}
  else if(left!==null&&left>=0&&left<=3){kind='accuracy';reason='試験まで'+left+'日。新しい速さより、正確な入力を優先します。';}
  else if(low){kind=weak&&weekday%2?'weak':'accuracy';reason='最近の正確率は'+a.accuracy.toFixed(1)+'%。速度よりミスの改善を優先します。';}
  else if(a.trend?.plateau){kind=weekday%2?'rhythm':'speed';reason='同じ条件で伸びが小さめのため、区切りと長文を交互に練習します。';}
  if(kind==='weak'&&!weak)kind='accuracy';
  const labels={warm:'基礎の文章練習',weak:'苦手な文字の練習',rhythm:'文節でリズムを整える',speed:'長文で速度を磨く',accuracy:'正確さを磨く',calm:'落ち着いて一文ずつ',review:'復習する一文'};
  const mainReason=kind==='weak'?'最近間違えた「'+weak+'」を含む文章を選びます。':kind==='speed'?p.grade+'の目標に向け、正確さを保って長文を続けます。':kind==='rhythm'?'文節ごとに区切り、途中で止まりにくい入力を練習します。':reason;
  const warm=gentle?60:120,first=(a.due||[]).length?'review':'warm';
  const tasks=[{kind:first,seconds:warm,title:labels[first],reason:first==='review'?'復習日を迎えた文章から取り組みます。':'最初は短い文章で、指と入力の感覚を整えます。'}];
  let rest=total-warm;
  while(rest>0){const seconds=Math.min(rest,300);tasks.push({kind,seconds,title:labels[kind],reason:mainReason});rest-=seconds;}
  return {title:labels[kind],reason:mainReason,tasks};
 }
 function remainingTasks(tasks,elapsed){let skip=Math.max(0,Math.floor(elapsed));return tasks.flatMap(t=>{if(skip>=t.seconds){skip-=t.seconds;return [];}const seconds=t.seconds-skip;skip=0;return [{...t,seconds}];});}
 const api={day,minutes,schedule,progress,week,trim,recommend,remainingTasks};root.WeeklyModel=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
