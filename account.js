'use strict';
const accountEmpty=()=>({ ...blank(),reviews:[],keyStats:{},pairStats:{},customTexts:[],plan:{examDate:'',minutes:15,days:[1,2,3,4,5],done:{}},lessons:{},sets:[],schema:2 });
const account={user:null,ready:false,sdk:null,auth:null,db:null,busy:false,status:'接続を準備しています…',error:false,base:accountEmpty(),epoch:0,timer:null,pending:undefined,lastSync:null,loginBusy:false};
const accountRememberKey='typestep-remember-login';
function accountRemember(){return accountRead(accountRememberKey,false)===true;}
async function accountRememberSet(value){
 if(account.loginBusy)return;
 try{if(account.user)await account.sdk.setPersistence(account.auth,value?account.sdk.browserLocalPersistence:account.sdk.browserSessionPersistence);localStorage.setItem(accountRememberKey,JSON.stringify(value));}
 catch{toast('保持設定を変更できません。ブラウザの保存設定を確認してください。');}
 accountPaint();
}
const accountGuestKey='typestep-v1';
const accountKey=id=>'typestep-account-v1:'+id;
const accountEnvelope=id=>'typestep-sync-v1:'+id;
function accountTraining(){return !!(session?.active||roman?.active||wordRunning||(typeof lessonStarted!=='undefined'&&lessonStarted)||(typeof chatSession!=='undefined'&&chatSession?.active)||(typeof startGate!=='undefined'&&startGate.pending));}
function accountRead(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function accountValid(s){return !!s&&Array.isArray(s.records)&&Array.isArray(s.word)&&Array.isArray(s.unlocked)&&typeof s.settings==='object';}
function accountPersist(){
 try{
  localStorage.setItem(KEY,JSON.stringify(state));
  if(account.user)localStorage.setItem(accountEnvelope(account.user.uid),JSON.stringify({local:state,base:account.base}));
  storageOK=true;return true;
 }catch{storageOK=false;account.status='端末の保存容量が不足しています。設定からバックアップしてください。';account.error=true;return false;}
}
save=function(){if(!accountPersist())toast(account.status);accountPaint();if(account.user)accountSchedule();};
function accountSchedule(){clearTimeout(account.timer);account.timer=setTimeout(()=>accountSync(),900);}
function accountStatus(message,error=false){account.status=message;account.error=error;accountPaint();}
function accountPaint(){
 const badge=document.getElementById('account-badge');
 if(badge){badge.textContent=account.user?'☁ '+(account.error?'同期を確認':account.busy?'同期中':account.user.displayName||'ログイン中'):'ログイン・アカウント';badge.disabled=!account.ready||account.loginBusy;}
 document.querySelectorAll('[data-account-status]').forEach(el=>{el.textContent=account.status;el.classList.toggle('account-error',account.error)});
 if(page==='account')accountPanel();
}
function accountPanel(){
 const panel=document.getElementById('account-panel');if(!panel)return;
 panel.innerHTML=account.user?`<div class="account-person"><span class="account-avatar">${esc((account.user.displayName||'G').slice(0,1))}</span><div><h2>${esc(account.user.displayName||'アカウント')}</h2><p>${esc(account.user.email||'')}</p></div><span class="account-tag">ログイン中</span></div><p class="account-sync-status ${account.error?'account-error':''}" role="status">${esc(account.status)}</p><label style="display:block;margin:16px 0"><input type="checkbox" onchange="accountRememberSet(this.checked)" ${accountRemember()?'checked':''}> この端末でログイン状態を保持する</label><div class="toolbar"><button class="btn" onclick="accountSync(true)" ${account.busy?'disabled':''}>今すぐ同期</button><button class="btn secondary" onclick="accountImportGuest()">この端末の記録を取り込む</button><button class="btn ghost" onclick="accountLogout()" ${account.busy?'disabled':''}>ログアウト</button></div><p class="small">練習結果・復習帳・Wordの記録・設定を同期します。同じアカウントでログインすると、別の端末でも続けられます。</p>`:`<span class="account-tag">端末だけでも練習できます</span><h2>いつもの練習を、どの端末でも。</h2><p>GoogleまたはMicrosoftアカウントでログインして、練習記録を引き継ぎましょう。</p><label style="display:block;margin:16px 0"><input type="checkbox" onchange="accountRememberSet(this.checked)" ${accountRemember()?'checked':''} ${account.loginBusy?'disabled':''}> この端末でログイン状態を保持する</label><p class="small">自分の端末でオンにすると、ブラウザを閉じた後も復元します。共用PCではオフにしてください。</p><button class="btn google-login" onclick="accountLogin()" ${!account.ready||account.loginBusy?'disabled':''}><b aria-hidden="true">G</b> Googleでログイン</button> <button class="btn secondary" onclick="accountLogin('microsoft')" ${!account.ready||account.loginBusy?'disabled':''}>Microsoftでログイン</button><p class="account-sync-status ${account.error?'account-error':''}" role="status">${esc(account.status)}</p><p class="small">これまでの端末の記録は、そのまま残ります。ログイン後に「この端末の記録を取り込む」で追加できます。</p>`;
}
function accountPage(){shell(heading('YOUR ACCOUNT','アカウント・記録の同期','いつもの積み重ねを、これからも。')+`<section class="card account-card" id="account-panel"></section><section class="card account-help"><h2>安心して続けるために</h2><ul><li>未ログインの記録と、各アカウントの記録は分けて保存します。</li><li>オフライン時は端末に保存し、接続が戻ったら再同期します。同期完了前にブラウザのデータを消さないでください。</li><li>共有のパソコンでは、使い終わったらログアウトしてください。</li><li>名前・メールアドレスはログイン表示に使用します。練習記録はFirebaseに保存され、本人のアカウントだけがアクセスできます。</li></ul><button class="linkbtn" onclick="go('settings')">バックアップ・データの設定へ →</button></section>`);accountPanel();}
const accountShell=shell;shell=function(content){accountShell(content);const host=document.querySelector('.studio-header-tools')||document.querySelector('.topbar');let badges=[...document.querySelectorAll('#account-badge')];let button=badges.shift();badges.forEach(el=>el.remove());if(host){if(!button){button=document.createElement('button');button.id='account-badge';button.className='account-badge';button.type='button';button.addEventListener('click',()=>go('account'));}if(button.parentElement!==host)host.appendChild(button);}const foot=document.querySelector('.side-foot');if(foot)foot.textContent=account.user?'アカウントで記録を同期':'記録はこのブラウザに保存';accountPaint();};
// Account access is provided by the single header button; avoid a duplicate nav item.
const accountRender=render;render=function(){if(page==='account')accountPage();else accountRender();};
function accountError(e){
 const messages={'auth/account-exists-with-different-credential':'このメールアドレスは別のログイン方法で登録されています。以前使った方法でログインしてください。','auth/web-storage-unsupported':'ログイン状態を保存できません。ブラウザの保存設定を確認してください。','auth/invalid-credential':'Microsoftの認証設定を確認してください。管理者側でクライアントシークレットの有効期限などの確認が必要です。','auth/popup-blocked':'ポップアップがブロックされました。このサイトのポップアップを許可して、もう一度押してください。','auth/popup-closed-by-user':'ログイン画面を閉じました。もう一度ログインできます。','auth/cancelled-popup-request':'ログイン画面で操作を続けてください。','auth/unauthorized-domain':'このサイトのドメインがFirebaseで承認されていません。','auth/operation-not-allowed':'Firebaseで選択したログイン方法が有効になっていません。','auth/network-request-failed':'通信できません。接続を確認して再試行してください。','permission-denied':'記録にアクセスできません。Firestoreのルールとログイン状態を確認してください。','resource-exhausted':'保存先の利用上限に達しました。記録は端末に残っています。','unavailable':'接続できません。記録は端末に残っています。接続後に再試行します。','sync/too-large':'記録が同期の上限に達しました。設定からバックアップを書き出してください。','sync/local-storage':'端末への保存に失敗しました。設定からバックアップを書き出してください。','sync/invalid':'保存先のデータ形式を確認できません。端末の記録は残しています。'};
 return messages[e.code]||'同期できませんでした。記録は端末に残っています。「今すぐ同期」で再試行してください。';
}
async function accountLogin(providerName='google'){
 if(!account.ready||account.loginBusy)return;if(accountTraining()){toast('練習を終えてからログインしてください。');return;}
 account.loginBusy=true;accountPaint();
 try{await account.sdk.setPersistence(account.auth,accountRemember()?account.sdk.browserLocalPersistence:account.sdk.browserSessionPersistence);const provider=providerName==='microsoft'?new account.sdk.OAuthProvider('microsoft.com'):new account.sdk.GoogleAuthProvider();await account.sdk.signInWithPopup(account.auth,provider);}catch(e){accountStatus(accountError(e),true);}finally{account.loginBusy=false;accountPaint();}
}
async function accountLogout(){
 if(accountTraining()){toast('練習を終えてからログアウトしてください。');return;}
 if(account.busy)return;
 if(!TypingSyncMerge.eq(state,account.base)&&!confirm('まだ同期していない記録があります。この端末に残してログアウトしますか？'))return;
 if(!accountPersist())return;
 try{await account.sdk.signOut(account.auth);}catch(e){accountStatus(accountError(e),true);}
}
function accountApplyUser(user){
 if(accountTraining()){account.pending=user;accountStatus('練習終了後にアカウントを切り替えます。');return;}
 account.pending=undefined;
 if(account.user?.uid===user?.uid&&account.ready)return;
 if(!accountPersist()){account.pending=user;return;}
 account.epoch++;clearTimeout(account.timer);account.busy=false;account.user=user;account.ready=true;account.lastSync=null;
 KEY=user?accountKey(user.uid):accountGuestKey;
 if(user){const envelope=accountRead(accountEnvelope(user.uid),null);state=envelope?.local||accountRead(KEY,accountEmpty());account.base=envelope?.base||accountEmpty();}
 else {state=accountRead(KEY,blank());account.base=accountEmpty();}
 if(!accountValid(state))state=accountEmpty();upgradeState();accountPersist();
 account.status=user?'記録を読み込んでいます…':'未ログイン：記録はこの端末に保存されます。';account.error=false;
 // Refresh the current screen for the restored user without forcing account settings.
 go(page);if(user)accountSync();
}
async function accountSync(manual=false){
 if(!account.user||!account.sdk||account.busy)return;
 if(accountTraining()){if(manual)toast('練習終了後に同期します。');return;}
 if(account.pending!==undefined)return;
 if(!navigator.onLine){accountStatus('オフライン：端末に保存しています。接続後に同期します。',true);return;}
 const epoch=account.epoch,userId=account.user.uid,local=TypingSyncMerge.clone(state),base=TypingSyncMerge.clone(account.base);
 account.busy=true;accountStatus('同期しています…');
 try{
  const ref=account.sdk.doc(account.db,'users',userId,'data','progress');
  const merged=await account.sdk.runTransaction(account.db,async tx=>{
   const snap=await tx.get(ref);let remote=accountEmpty();
   if(snap.exists()){const data=snap.data();if(data.schema!==1||typeof data.json!=='string')throw Object.assign(Error(),{code:'sync/invalid'});remote=JSON.parse(data.json);if(!accountValid(remote))throw Object.assign(Error(),{code:'sync/invalid'});}
   const result=TypingSyncMerge.merge(base,local,remote),json=JSON.stringify(result);
   if(new TextEncoder().encode(json).length>850000)throw Object.assign(Error(),{code:'sync/too-large'});
   if(!snap.exists()||!TypingSyncMerge.eq(remote,result))tx.set(ref,{schema:1,json,updatedAt:account.sdk.serverTimestamp()});
   return result;
  });
  if(epoch!==account.epoch)return;
  // Rebase any edits made while the network request was in flight.
  state=TypingSyncMerge.merge(local,state,merged);account.base=merged;upgradeState();
  if(!accountPersist())throw Object.assign(Error(),{code:'sync/local-storage'});
  account.lastSync=Date.now();accountStatus('同期済み · '+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}));
  if(!accountTraining()&&['home','records','account','updates'].includes(page))render();
  if(!TypingSyncMerge.eq(state,account.base))accountSchedule();
 }catch(e){if(epoch===account.epoch)accountStatus(accountError(e),true);}
 finally{if(epoch===account.epoch){account.busy=false;accountPaint();}}
}
function accountImportGuest(){
 if(!account.user||account.busy)return;
 const guest=accountRead(accountGuestKey,null);if(!accountValid(guest)){toast('この端末に取り込める記録がありません。');return;}
 const marker='typestep-imported:'+account.user.uid,previous=accountRead(marker,accountEmpty());
 if(!confirm('ログイン前の練習記録を、このアカウントに追加します。よろしいですか？'))return;
 state=TypingSyncMerge.merge(previous,guest,state);upgradeState();
 if(!accountPersist())return;
 try{localStorage.setItem(marker,JSON.stringify(guest))}catch{}
 save();toast('端末の記録を取り込みました。同期を開始します。');
}
window.addEventListener('online',()=>accountSync());
window.addEventListener('offline',()=>{if(account.user)accountStatus('オフライン：端末に保存しています。',true)});
window.addEventListener('focus',()=>{if(account.user&&Date.now()-(account.lastSync||0)>15000)accountSync();});
setInterval(()=>{if(account.pending!==undefined&&!accountTraining())accountApplyUser(account.pending);else if(account.user&&document.visibilityState==='visible'&&Date.now()-(account.lastSync||0)>60000)accountSync();},5000);
// SDK errors cannot stop typing or erase locally stored data.
async function accountInit(){
 try{
  const [appSDK,authSDK,dbSDK]=await Promise.all([import('https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js')]);
  account.sdk={...authSDK,...dbSDK};
  const app=appSDK.initializeApp({apiKey:'AIzaSyBMboumT7s89jEFy9bDW9maij802sc0y1g',authDomain:'mikkabouzu-typing.firebaseapp.com',projectId:'mikkabouzu-typing',storageBucket:'mikkabouzu-typing.firebasestorage.app',messagingSenderId:'864546404833',appId:'1:864546404833:web:892403ce204c89de403aa0'});
  account.auth=authSDK.getAuth(app);account.db=dbSDK.getFirestore(app);
  await authSDK.setPersistence(account.auth,accountRemember()?authSDK.browserLocalPersistence:authSDK.browserSessionPersistence);
  authSDK.onAuthStateChanged(account.auth,user=>{
   if(!user&&!account.user&&!account.ready){account.ready=true;accountStatus('未ログイン：記録はこの端末に保存されます。');return;}
   accountApplyUser(user);
  },e=>accountStatus(accountError(e),true));
 }catch(e){accountStatus('ログイン機能を読み込めませんでした。通信を確認し、ページを再読み込みしてください。端末だけの練習は利用できます。',true);}
}
render();accountInit();
