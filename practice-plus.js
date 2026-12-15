'use strict';
// Original exercises. Reference sites inform the structure, not the wording.
const SHORT_PRACTICE = [
{title:'毎日の暮らし',icon:'☀',lines:[
'朝の光を浴びながら、今日の予定を手帳に書き出した。','雨の日は、玄関で傘の水滴を落としてから中に入る。','冷蔵庫にある食材を確認して、買い物のメモを作った。','帰宅したら手を洗い、使った道具を元の場所に戻そう。','洗濯物を取り込むと、風に揺れていたシャツが温かかった。','休日の午後は、窓を開けて部屋の空気を入れ替えた。','寝る前に明日の持ち物をそろえると、朝の準備が楽になる。','机の上を片付けたら、探していた青いペンが見つかった。','小さな鉢に水をやり、新しく伸びた葉の数を数えた。','忙しい日にも、食事を味わう時間を少しだけ確保したい。']},
{title:'学校と学び',icon:'▤',lines:[
'図書室の入口に、おすすめの本を紹介するカードを置いた。','分からない問題には印を付け、授業の後で先生に質問した。','実験の結果は、予想と異なる部分もそのまま記録しよう。','発表では、結論を先に述べてから理由を説明する。','委員会で役割を分担し、来週の活動に必要な道具を確認した。','ノートを見直すと、同じ言葉の意味を取り違えていた。','友達と意見を比べることで、自分とは違う見方に気付いた。','体育館を使い終わったら、用具の数と置き場所を確認する。','作品の題名には、見る人に伝えたい気持ちを込めた。','一度に全部覚えようとせず、短い復習を何度も繰り返す。']},
{title:'仕事の連絡',icon:'✉',lines:[
'会議の開始時刻が変更になりましたので、ご確認ください。','資料の修正が完了しました。添付ファイルをご覧ください。','お問い合わせいただき、ありがとうございます。担当者に確認いたします。','本日の打合せでは、今後の予定と担当者を決める予定です。','恐れ入りますが、お名前とご連絡先をお知らせください。','受付で入館証を受け取り、案内に従って会議室へお進みください。','申込みの内容に誤りがないか、送信前にもう一度確認した。','作業の進み具合を共有し、遅れている部分の対応を相談した。','不在の担当者へ伝えるため、用件を短くまとめて記録した。','ご都合が悪い場合は、別の日程をご提案いただけますと幸いです。']},
{title:'数字と日時',icon:'123',lines:[
'集合時刻は午前9時30分、出発は午前10時です。','参加費は1人につき1,500円で、定員は24人です。','11月18日（水）までに、申込書を受付へ提出してください。','資料は全部で36ページあり、第3章は12ページから始まります。','商品を12個ずつ8箱に分けると、合計は96個になります。','今月の目標は、毎日3分の練習を20日間続けることです。','受付番号はA-204です。番号を呼ばれるまでお待ちください。','午後2時から45分間の説明会を行い、その後に質問を受け付けます。','用紙を40枚用意し、5枚ずつ8組に分けて机に置いた。','提出日は12月5日、予備日は12月12日とします。']},
{title:'漢字変換',icon:'漢',lines:[
'橋を渡った先で、箸を使って昼食を食べた。','新しい機械を試す機会があり、その仕組みに興味を持った。','資料の作成を依頼し、完成した文書の内容を確認した。','講演を聞いた後、公園のベンチで感想を書いた。','商品の品質を保証するため、製造の工程を見直した。','意見を聞く姿勢と、自分の考えを伝える姿勢を大切にしたい。','対象となる地域を調べ、対照的な特徴を表にまとめた。','経験を基にした提案でも、根拠となる情報を確かめる。','係の人が会場を整理し、参加者を順番に案内した。','新しい制度の導入について、関係者の理解を求めた。']},
{title:'句読点と記号',icon:'「」',lines:[
'「準備はできましたか」と聞くと、全員がうなずいた。','持ち物は、筆記用具・飲み物・上履きの3点です。','案内板には「受付は2階です」と書かれていた。','この計画には、時間の確保と役割の分担という二つの課題がある。','作業を始める前に、手順（準備・実施・確認）を読み直した。','先生は、「失敗した理由を考えることも学習です」と話した。','A案とB案を比較し、費用・時間・使いやすさを検討した。','注意事項を確認したうえで、「同意する」を選択してください。','「急がなくて大丈夫です。」その一言で、少し落ち着いた。','道具を片付け、机を拭き、最後に窓の鍵を確認した。']}
];
const GRADE_RULES=ExamGrades;
function gradeScores(record){
 const eligible=!!record&&record.mode==='exam'&&record.inputKind!=='roman'&&record.full===true&&record.elapsed>=600;
 return GRADE_RULES.map(g=>({...g,eligible,score:Math.max(0,(record?.count||0)-(record?.errors||0)*g.penalty),reached:eligible&&Math.max(0,record.count-record.errors*g.penalty)>=g.minimum}));
}
function gradePanel(record){
 const valid=gradeScores(record),eligible=valid[0].eligible;
 return `<section class="card grade-panel"><p class="eyebrow">NIKKEN / SPEED CHECK</p><h2>4級〜初段・全7段階の速度参考判定</h2><p class="small">${eligible?'この10分の記録を、各級の減字数で計算しました。':'10分の速度練習を最後まで行うと判定できます。短時間・途中終了・持ち込み文章は判定対象外です。'}</p><div class="grade-grid">${valid.map(g=>`<div class="grade-item ${g.reached?'reached':''}"><h3>${g.name}</h3><b>${eligible?g.score+'文字':'—'}</b><p>目標 ${g.minimum}文字 / 1ミス ${g.penalty}文字減</p><strong>${eligible?(g.reached?'速度目安に到達':'あと'+(g.minimum-g.score)+'文字'):'未判定'}</strong><p class="small">${g.word}</p><button class="btn secondary" onclick="startGradePractice('${g.name}')">${g.name}を目標に練習 →</button></div>`).join('')}</div><p class="small">入力文字数 − 自動比較によるミス数 × 各級の減字数。独自問題・独自採点による参考値です。公式の合否を保証するものではありません。</p><details><summary>Word文書作成と正式な合格について</summary><p>4級〜1級は速度と文書作成の両方が必要です。文書作成は20分、80点以上。初段は速度に加え、文書作成Ⅰ・Ⅱ（各20分・各80点以上）の両方が必要です。独自文章は各級の漢字含有率を保証していません。本サイトのWord自己チェックから、公式の点数や合否は算出しません。</p><a href="https://www.goukaku.ne.jp/test_wordpro.html" target="_blank" rel="noopener">日検の公式試験基準を確認 ↗</a><p class="small">基準確認：2026年11月14日</p></details><div class="toolbar"><button class="btn" onclick="startSession('exam')">10分の速度判定に挑戦 →</button><button class="btn secondary" onclick="go('word')">Wordも練習する →</button></div></section>`;
}
function showShortPractice(el){
 setTab(el);$('#library-body').innerHTML=`<section class="intro"><p class="eyebrow">${SHORT_PRACTICE.reduce((n,g)=>n+g.lines.length,0)} EXERCISES</p><h2>小さく打って、得意を増やす。</h2><p class="sub">${SHORT_PRACTICE.length}ジャンル・${SHORT_PRACTICE.reduce((n,g)=>n+g.lines.length,0)}問のオリジナル短文。1問ずつ、または10問まとめて練習できます。制限時間は1問1分、まとめて3分。打ち終えたら「ここまでで終了」で振り返りましょう。</p><label for="short-search" class="field-label">問題・ジャンルを検索</label><input id="short-search" class="wide-input" type="search" placeholder="例：旅行、文書、数字" oninput="filterShortPractice(this.value)"></section><p id="short-search-empty" hidden>見つかりませんでした。別の言葉で検索してください。</p><div class="panel-grid">${SHORT_PRACTICE.map((g,i)=>`<section class="card" data-short-group="${i}"><span class="topic-symbol">${g.icon}</span><h3>${g.title}</h3><button class="btn secondary" onclick="runShortPractice(${i},-1)">10問まとめて練習 →</button><details><summary>1問ずつ選ぶ（10問）</summary><div class="short-list">${g.lines.map((line,j)=>`<button onclick="runShortPractice(${i},${j})"><b>${String(j+1).padStart(2,'0')}</b><span>${esc(line)}</span></button>`).join('')}</div></details></section>`).join('')}</div>`;
}
function runShortPractice(group,index){const g=SHORT_PRACTICE[group];if(!g)return;configuredSession('custom',{target:index<0?g.lines.join(''):g.lines[index],title:g.title+(index<0?' / 10問セット':' / 第'+(index+1)+'問'),limit:index<0?180:60,shortGroup:group,shortIndex:index});$('.session-top h2').textContent='短文トレーニング / '+session.title;}
const plusPractice=practice;
practice=function(){plusPractice();$('.practice-tabs').insertAdjacentHTML('beforeend','<button onclick="showShortPractice(this)">短文180問 NEW</button><button onclick="showGradePractice(this)">級の参考判定</button>');};
function showGradePractice(el){setTab(el);const record=state.records.filter(r=>r.mode==='exam'&&r.inputKind!=='roman'&&r.full&&r.elapsed>=600).at(-1);$('#library-body').innerHTML=gradePanel(record);}
const plusFinish=finishSession;
finishSession=function(full){
 if(!session?.active)return;
 const s=session,r=assess(s.target,$('#typing').value),elapsed=Math.min(s.limit,Math.max(1,Math.round((Date.now()-s.start)/1000)));
 plusFinish(full);
 if(s.mode==='exam'&&s.inputKind!=='roman')$('.result-grid')?.insertAdjacentHTML('afterend',gradePanel({...r,mode:s.mode,full:!!full,elapsed}));
 if(s.shortGroup!==undefined){const retry=$('.main > .toolbar button');if(retry)retry.onclick=()=>runShortPractice(s.shortGroup,s.shortIndex);const intro=$('.intro .sub');if(intro)intro.textContent='短文練習の記録を保存しました。級の速度判定には含みません。';}
 if(s.shortGroup!==undefined&&s.shortIndex>=0){const next=(s.shortIndex+1)%SHORT_PRACTICE[s.shortGroup].lines.length;$('.main > .toolbar')?.insertAdjacentHTML('afterbegin',`<button class="btn" onclick="runShortPractice(${s.shortGroup},${next})">${next===0?'第1問へ戻る':'次の問題へ'} →</button>`);}
};
const plusRecords=records;
records=function(){plusRecords();const r=state.records.filter(r=>r.mode==='exam'&&r.inputKind!=='roman'&&r.full&&r.elapsed>=600).at(-1);$('.intro')?.insertAdjacentHTML('afterend',gradePanel(r));};
const plusHome=home;
home=function(){plusHome();$('.intro')?.insertAdjacentHTML('afterend','<section class="practice-update"><div><b>新しい練習が届きました</b><p>短文180問 ＋ 4級〜初段・全7段階の速度参考判定</p></div><button class="btn secondary" onclick="go(\'practice\')">練習ライブラリへ →</button></section>');};
if(page==='home')home();

function filterShortPractice(query){const q=query.trim().toLowerCase();let count=0;document.querySelectorAll("[data-short-group]").forEach(el=>{const g=SHORT_PRACTICE[Number(el.dataset.shortGroup)];const matches=(g.title+g.lines.join(" ")).toLowerCase().includes(q);el.hidden=!matches;if(matches)count++;});document.getElementById("short-search-empty").hidden=count>0;}

function startGradePractice(grade){if(!GRADE_RULES.some(g=>g.name===grade))return;state.coach={...(state.coach||{}),grade};save();configuredSession('exam',{examGrade:grade,title:grade+'を目指す10分練習',inputKind:'japanese'});}
