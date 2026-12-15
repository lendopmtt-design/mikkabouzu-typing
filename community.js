'use strict';
// Feedback remains in Firestore. Only public notice read flags use local storage.
let myFeedbackRows=[],myFeedbackPageNumber=0,myFeedbackRequest=0;
const myFeedbackPageSize=20;
function feedbackDate(value){const date=value?.toDate?.();return date instanceof Date&&!Number.isNaN(date.getTime())?date.toLocaleString('ja-JP'):'日時を確認中';}
const feedbackComposePage=feedbackPage;
feedbackPage=function(){feedbackComposePage();if(account.user){const form=$('#feedback-form');form.insertAdjacentHTML('beforebegin','<div class="feedback-history-link"><button class="btn secondary" onclick="go(\'feedback-history\')">自分の送信履歴を見る →</button><p class="small">送った内容と対応状況は、ここから確認できます。</p></div>');}};
function feedbackHistoryPage(){
 myFeedbackRequest++;myFeedbackRows=[];myFeedbackPageNumber=0;
 shell(heading('YOUR FEEDBACK','自分の送信履歴','送った声が、どうなったかを確認しましょう。')+`<section class="card feedback-history"><div class="community-toolbar"><button class="linkbtn" onclick="go('feedback')">← ご意見・不具合報告</button>${account.user?'<button class="btn secondary" id="feedback-history-refresh" onclick="feedbackHistoryLoad()">最新の状態に更新</button>':''}</div>${account.user?'<p class="small">自分が送信した投稿だけを表示します。管理者が状態を更新すると、ここで確認できます。</p><p id="feedback-history-status" role="status"></p><div id="feedback-history-list"></div><div id="feedback-history-pages" class="community-toolbar"></div>':'<p>送信したときのGoogleまたはMicrosoftアカウントでログインしてください。</p><button class="btn" onclick="go(\'account\')">ログインへ</button>'}</section>`);
 if(account.user)feedbackHistoryLoad();
}
async function feedbackHistoryLoad(){
 const uid=account.user?.uid,epoch=account.epoch,output=$('#feedback-history-status'),button=$('#feedback-history-refresh');
 if(!uid||!output)return;
 const request=++myFeedbackRequest;
 const current=()=>request===myFeedbackRequest&&page==='feedback-history'&&account.user?.uid===uid&&account.epoch===epoch&&output.isConnected;
 button.disabled=true;output.textContent='送信履歴を読み込んでいます…';
 myFeedbackRows=[];$('#feedback-history-list').replaceChildren();$('#feedback-history-pages').replaceChildren();
 try{
  const s=account.sdk;
  // Equality-only query uses the built-in single-field index. No composite index is required.
  const result=await s.getDocsFromServer(s.query(s.collection(account.db,'feedback'),s.where('uid','==',uid)));
  if(!current())return;
  myFeedbackRows=result.docs.map(d=>({id:d.id,...d.data()})).filter(r=>r.uid===uid).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0)||a.id.localeCompare(b.id));
  myFeedbackPageNumber=0;
  output.textContent=myFeedbackRows.length?`${myFeedbackRows.length}件の投稿 · 最新の状態を取得しました`:'まだ投稿はありません。「ご意見・不具合報告」から送信できます。';
  feedbackHistoryPaint();
 }catch(error){if(current())output.textContent=error.code==='permission-denied'?'履歴の読み取りが許可されていません。管理者によるFirestoreの履歴閲覧ルールの設定が必要です。':'読み込めませんでした。インターネット接続を確認して「最新の状態に更新」を押してください。';}
 finally{if(current())button.disabled=false;}
}
function feedbackHistoryPaint(){
 const list=$('#feedback-history-list'),pager=$('#feedback-history-pages');if(!list||!pager||!account.user)return;
 const rows=myFeedbackRows.filter(r=>r.uid===account.user.uid),pages=Math.ceil(rows.length/myFeedbackPageSize);
 myFeedbackPageNumber=Math.max(0,Math.min(myFeedbackPageNumber,pages-1));
 list.innerHTML=rows.slice(myFeedbackPageNumber*myFeedbackPageSize,(myFeedbackPageNumber+1)*myFeedbackPageSize).map(r=>`<article class="feedback-history-item"><div class="community-toolbar"><strong>${esc(({bug:'不具合',request:'改善・追加の要望',comment:'感想'})[r.kind]||'フィードバック')}</strong><span class="feedback-state ${Object.hasOwn(feedbackLabels,r.status)?r.status:'new'}">${esc(feedbackLabels[r.status]||'確認中')}</span></div><p class="small">送信日時：${esc(feedbackDate(r.createdAt))}</p><p class="feedback-message">${esc(r.message)}</p>${r.updatedAt?.toMillis?.()>r.createdAt?.toMillis?.()?`<p class="small">状態の更新：${esc(feedbackDate(r.updatedAt))}</p>`:''}</article>`).join('');
 pager.innerHTML=pages>1?`<button class="btn secondary" onclick="feedbackHistoryMove(-1)" ${myFeedbackPageNumber===0?'disabled':''}>前の20件</button><span>${myFeedbackPageNumber+1} / ${pages}ページ</span><button class="btn secondary" onclick="feedbackHistoryMove(1)" ${myFeedbackPageNumber>=pages-1?'disabled':''}>次の20件</button>`:'';
}
function feedbackHistoryMove(delta){myFeedbackPageNumber+=delta;feedbackHistoryPaint();$('#feedback-history-list')?.scrollIntoView({block:'start'});}
const communityAccountPaint=accountPaint;accountPaint=function(){communityAccountPaint();if(myFeedbackRows.some(r=>r.uid!==account.user?.uid)||(!account.user&&page==='feedback-history')){myFeedbackRows=[];myFeedbackRequest++;$('#feedback-history-list')?.replaceChildren();$('#feedback-history-pages')?.replaceChildren();}};

SITE_UPDATES.unshift({id:'notice-chart-fix-20261114',date:'2026-11-14',title:'お知らせの余白と成績の折れ線グラフを修正',tag:'修正',text:'お知らせ一覧に左右の余白を追加しました。成績グラフは、記録のある日を線で結ぶ折れ線グラフになりました。記録のない日に架空の成績は追加していません。',action:'coach',label:'成績グラフを確認 →'});
SITE_UPDATES.unshift({id:'feedback-history-news-20261114',date:'2026-11-14',title:'送信履歴と、未読がわかるホームのお知らせ',tag:'機能追加',text:'「ご意見・不具合報告」から、自分が送った投稿と対応状況を確認できます。ホームに新しいお知らせを表示し、内容を開くとNEWが消えます。既読状態は、このブラウザでアカウントごとに保存します。',action:'feedback',label:'ご意見・送信履歴へ →'});
SITE_UPDATES.unshift({id:'startup-login-stay-20261114',date:'2026-11-14',title:'起動直後にアカウント設定へ移動する不具合を修正',tag:'修正',text:'ログイン状態を自動で復元しても、ホームや開いている画面をそのまま表示するようにしました。ログインの保持と記録の同期は引き続き利用できます。',action:'home',label:'ホームへ →'});
SITE_UPDATES.unshift({id:'seven-exam-grades-20261114',date:'2026-11-14',title:'【検定級を拡張】4級から初段まで、全7段階に対応！',tag:'機能追加',text:'4級・3級・準2級・初段を追加しました。練習ライブラリの「級の参考判定」から目標を選べ、コーチでも同じ目標を確認できます。日本語10分の記録を、各級の目標文字数と減字数で参考判定します。正式な合否やWord文書作成の自動採点ではありません。',action:'practice',label:'検定級を選ぶ →'});
const noticeMemory=new Map();
function noticeKey(){return 'typestep-notices-v1:'+(account.user?.uid||'guest');}
function noticeId(item){return item.id||item.date+':'+item.title;}
function noticeItems(){return [...SITE_UPDATES].sort((a,b)=>b.date.localeCompare(a.date));}
function noticeReadIds(){const key=noticeKey(),read=new Set(noticeMemory.get(key)||[]);try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(data))data.filter(x=>typeof x==='string').forEach(id=>read.add(id));}catch{}noticeMemory.set(key,[...read]);return read;}
function noticeMarkRead(index){const item=noticeItems()[index];if(!item)return;const read=noticeReadIds();read.add(noticeId(item));const ids=[...read];noticeMemory.set(noticeKey(),ids);try{localStorage.setItem(noticeKey(),JSON.stringify(ids));}catch{toast('既読状態は、この画面を開いている間だけ保持します。');}noticePaintBadges();}
function noticeOpened(detail,index){if(detail.open)noticeMarkRead(index);}
function noticePaintBadges(){const read=noticeReadIds(),items=noticeItems();document.querySelectorAll('[data-notice-new]').forEach(el=>{el.hidden=read.has(noticeId(items[Number(el.dataset.noticeNew)]));});const count=items.filter(item=>!read.has(noticeId(item))).length;document.querySelectorAll('[data-notice-count]').forEach(el=>{el.textContent=count?`未読 ${count}件`:'すべて既読';});}
function noticeCards(limit){const read=noticeReadIds();return noticeItems().slice(0,limit).map((u,i)=>`<details class="notice-card" ontoggle="noticeOpened(this,${i})"><summary><span class="notice-meta"><time datetime="${esc(u.date)}">${esc(u.date.replaceAll('-','.'))}</time><span class="notice-new" data-notice-new="${i}" ${read.has(noticeId(u))?'hidden':''}>NEW</span>${u.tag&&u.tag!=='NEW'?`<span class="notice-category">${esc(u.tag)}</span>`:''}</span><strong>${esc(u.title)}</strong><span class="notice-open-label">内容を見る</span></summary><div class="notice-body"><p>${esc(u.text)}</p><button class="btn secondary" onclick="noticeAction(${i})">${esc(u.label)}</button></div></details>`).join('');}
function noticeAction(index){const u=noticeItems()[index];if(!u)return;noticeMarkRead(index);if(['feedback','customize','practice'].includes(u.action))go(u.action);else updateAction(u.action);}
function homeNotices(){return `<section class="home-notices" aria-labelledby="home-notices-title"><div class="community-toolbar"><div><p class="eyebrow">WHAT’S NEW</p><h2 id="home-notices-title">お知らせ <span class="notice-count" data-notice-count></span></h2></div><button class="linkbtn" onclick="go('updates')">すべてのお知らせ →</button></div>${noticeCards(3)}</section>`;}
const communityHome=home;home=function(){communityHome();const previous=$('.layout-news');if(previous){previous.outerHTML=homeNotices();noticePaintBadges();}};
updatesPage=function(){shell(heading('WHAT’S NEW','アップデートのお知らせ','見たいお知らせを開くと、NEWが消えます。')+`<section class="notices-page"><div class="community-toolbar"><span class="notice-count" data-notice-count></span><button class="linkbtn" onclick="go('home')">← ホームへ</button></div><p class="small">既読状態は、このブラウザでアカウントごとに保存されます。</p>${noticeCards()}</section>`);noticePaintBadges();};
const communityRender=render;render=function(){if(page==='feedback-history')feedbackHistoryPage();else communityRender();};
navs.push(['feedback-history','▤','自分の送信履歴']);
window.addEventListener('storage',event=>{if(event.key===noticeKey())noticePaintBadges();});
home();
