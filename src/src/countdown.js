'use strict';
// Shared start gate: the training clocks begin only after the three-second countdown.
const startGate = {
  pending:null,
  timer:null,
  swallowed:new Set(),
  raw:{beginSession,beginRoman,startWordTimer,shell,startSession,startRoman,word,showWordLesson,completeLesson},
  cancel(restore=true){
    const pending=this.pending;
    clearTimeout(this.timer);this.timer=null;this.pending=null;
    document.getElementById('training-countdown')?.remove();
    if(pending){pending.app.inert=pending.wasInert;if(restore&&pending.button.isConnected)pending.button.focus({preventScroll:true});}
  },
  run(kind,callback,button){
    if(this.pending||!button||button.disabled)return;
    const app=document.getElementById('app');
    const pending={kind,callback,button,app,wasInert:app.inert};
    this.pending=pending;app.inert=true;
    const overlay=document.createElement('div');overlay.id='training-countdown';
    overlay.className='countdown-overlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','countdown-title');
    overlay.innerHTML='<div class="countdown-card"><p class="eyebrow">READY TO TYPE</p><h2 id="countdown-title">まもなく練習が始まります</h2><div class="countdown-number" id="countdown-number" role="status" aria-live="assertive" aria-atomic="true">3</div><p class="countdown-sub">'+(kind==='word'||kind==='lesson'?'Wordを開く準備をしましょう。':'キーボードに手を置いて、リラックス。')+'</p><div class="countdown-dots" aria-hidden="true"><i class="on"></i><i></i><i></i></div><button class="btn secondary" id="countdown-cancel">キャンセル <kbd>Esc</kbd></button></div>';
    document.body.appendChild(overlay);
    document.getElementById('countdown-cancel').onclick=()=>this.cancel();
    document.getElementById('countdown-cancel').focus({preventScroll:true});
    let left=3;
    const step=()=>{
      if(this.pending!==pending)return;
      if(!button.isConnected||document.hidden){this.cancel();return;}
      left--;
      if(left===0){this.cancel(false);callback();document.querySelector('.start-shortcut')?.remove();return;}
      const num=document.getElementById('countdown-number');num.textContent=left;
      document.querySelectorAll('.countdown-dots i').forEach((el,i)=>el.classList.toggle('on',i<4-left));
      this.timer=setTimeout(step,1000);
    };
    this.timer=setTimeout(step,1000);
  },
  hint(buttonId){
    const button=document.getElementById(buttonId);if(!button)return;
    button.insertAdjacentHTML('beforebegin','<div class="start-shortcut" role="note"><span class="start-shortcut-icon">▶</span><div><b><kbd>Enter</kbd> または <kbd>Space</kbd> でスタート</b><p>3・2・1 のあとに練習開始。ボタンでも始められます。</p></div></div>');
    button.focus({preventScroll:true});
  },
  ready(){
    if(document.getElementById('start-btn')&&!document.getElementById('start-btn').disabled&&session&&!session.active)return {id:'start-btn',begin:()=>beginSession()};
    if(document.getElementById('roman-start')&&!document.getElementById('roman-start').disabled&&roman&&!roman.active)return {id:'roman-start',begin:()=>beginRoman()};
    if(document.getElementById('word-start')&&!document.getElementById('word-start').disabled&&!wordRunning)return {id:'word-start',begin:()=>startWordTimer()};
    if(document.getElementById('lesson-start')&&!document.getElementById('lesson-start').disabled)return {id:'lesson-start',begin:()=>beginLessonPractice()};
    return null;
  }
};
beginSession=function(){if(!session||session.active)return;startGate.run('typing',()=>startGate.raw.beginSession(),document.getElementById('start-btn'));};
beginRoman=function(){if(!roman||roman.active)return;startGate.run('roman',()=>startGate.raw.beginRoman(),document.getElementById('roman-start'));};
startWordTimer=function(){if(wordRunning)return;startGate.run('word',()=>startGate.raw.startWordTimer(),document.getElementById('word-start'));};
let lessonClock=null,lessonStarted=null;
function stopLessonPractice(){clearInterval(lessonClock);lessonClock=null;lessonStarted=null;}
function beginLessonPractice(){
  const button=document.getElementById('lesson-start');
  startGate.run('lesson',()=>{
    lessonStarted=Date.now();button.disabled=true;button.textContent='練習中';
    document.getElementById('lesson-clock-status').textContent='Wordで課題に取り組みましょう。終わったら下のチェックで記録できます。';
    lessonClock=setInterval(()=>{const el=document.getElementById('lesson-clock');if(!el){stopLessonPractice();return;}el.textContent=formatTime(Math.floor((Date.now()-lessonStarted)/1000));},250);
  },button);
}
shell=function(content){startGate.cancel(false);stopLessonPractice();startGate.raw.shell(content);};
startSession=function(...args){startGate.raw.startSession(...args);startGate.hint('start-btn');const ta=document.getElementById('typing');if(ta)ta.placeholder='Enter / Space または開始ボタンで、3秒後に入力を始めます。';};
startRoman=function(...args){startGate.raw.startRoman(...args);startGate.hint('roman-start');};
word=function(...args){startGate.raw.word(...args);startGate.hint('word-start');};
showWordLesson=function(...args){
  startGate.raw.showWordLesson(...args);
  // Do not attach another timer if the original function declined a lesson change.
  if(document.getElementById('word-start')||!document.querySelector('[name="lesson-check"]'))return;
  document.querySelector('.intro').insertAdjacentHTML('afterend','<section class="card lesson-start-panel"><div><h2>準備ができたら練習を始めよう</h2><p class="small" id="lesson-clock-status">カウントダウン後、Wordで課題に取り組んでください。</p></div><span class="timer" id="lesson-clock">0:00</span><div class="toolbar"><button class="btn" id="lesson-start" onclick="beginLessonPractice()">レッスンを始める →</button></div></section>');
  startGate.hint('lesson-start');
};
completeLesson=function(...args){stopLessonPractice();startGate.raw.completeLesson(...args);const btn=document.getElementById('lesson-start');if(btn){btn.disabled=false;btn.textContent='もう一度練習する →';}};
function isStartKey(e){return e.key==='Enter'||e.key===' '||e.code==='Space';}
function shouldHandleStart(e,ready){
  if(!ready||e.repeat||e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!isStartKey(e))return false;
  const target=e.target;
  if(target?.closest?.('input,textarea,select,[contenteditable="true"],[role="textbox"]'))return false;
  const interactive=target?.closest?.('button,a,[role="button"]');
  return !interactive||interactive.id===ready.id;
}
document.addEventListener('keydown',e=>{
  if(startGate.pending){
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();startGate.cancel();return;}
    if(isStartKey(e)){e.preventDefault();e.stopImmediatePropagation();startGate.swallowed.add(e.code||e.key);}
    return;
  }
  const ready=startGate.ready();
  if(shouldHandleStart(e,ready)){
    e.preventDefault();e.stopImmediatePropagation();startGate.swallowed.add(e.code||e.key);ready.begin();
  }
},true);
// Suppress the paired keyup so Space cannot also trigger a native button click.
document.addEventListener('keyup',e=>{const key=e.code||e.key;if(startGate.swallowed.has(key)){startGate.swallowed.delete(key);e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){startGate.cancel(false);startGate.swallowed.clear();}});
window.addEventListener('blur',()=>startGate.swallowed.clear());
