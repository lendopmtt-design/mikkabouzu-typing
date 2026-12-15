(function () {
  "use strict";
  if (window.__DBTResultAnalysisInstalled || !window.DBTResultAnalysis) return;
  window.__DBTResultAnalysisInstalled = true;

  const API = window.DBTResultAnalysis;
  const launchHTML = '<div class="dbt-analysis-launch"><button class="btn secondary" type="button">詳細分析を見る →</button></div>';

  function insertLaunch(anchor, record) {
    if (!anchor || !record) return;
    const next = anchor.nextElementSibling;
    if (next && next.classList && next.classList.contains("dbt-analysis-launch")) return;
    const holder = document.createElement("div");
    holder.className = "dbt-analysis-launch";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn secondary";
    button.textContent = "詳細分析を見る →";
    button.addEventListener("click", function () { API.open(record); });
    holder.appendChild(button);
    anchor.insertAdjacentElement("afterend", holder);
  }

  function analysisCharacterCount(s, value) {
    let typed = Array.from(String(value || "").replace(/\r?\n/g, "")).length;
    if (s && s.inputKind === "roman" && s.originalTarget && typeof KanaInput !== "undefined") {
      const base = KanaInput.roman(s.originalTarget);
      const repetitions = Math.max(1, Math.round((s.target || "").length / Math.max(1, base.length)));
      const total = Array.from(s.originalTarget).length * repetitions;
      typed = Math.round(total * Math.min(1, typed / Math.max(1, (s.target || "").length)));
    }
    return typed;
  }

  function maxCorrectStreak(ops) {
    let current = 0, best = 0;
    (ops || []).forEach(function (op) {
      if (op.type === "equal") { current++; best = Math.max(best, current); }
      else current = 0;
    });
    return best;
  }

  function featureLabel(s) {
    if (s.inputKind === "roman") return "ローマ字日本語入力";
    const labels = {
      diagnostic: "3分の実力チェック",
      accuracy: "正確さトレーニング",
      exam: "10分の速度練習",
      mission: "仕事ミッション"
    };
    return labels[s.mode] || "日本語入力";
  }

  function startNormalAnalysisTimer() {
    const s = typeof session !== "undefined" ? session : null;
    if (!s || !s.active) return;
    if (s.analysisTimer) clearInterval(s.analysisTimer);
    s.analysisTracker = API.createTracker();
    s.analysisTimer = setInterval(function () {
      if (!s.active) return;
      const elapsed = Math.max(0, (Date.now() - s.start) / 1000);
      const input = document.querySelector("#typing")?.value || "";
      API.sample(s.analysisTracker, elapsed, analysisCharacterCount(s, input));
    }, 200);
  }

  // Both direct starts and the shared countdown's saved callback are covered.
  if (typeof window.beginSession === "function") {
    const previousBeginSession = window.beginSession;
    window.beginSession = function () {
      const result = previousBeginSession.apply(this, arguments);
      startNormalAnalysisTimer();
      return result;
    };
  }
  if (typeof startGate !== "undefined" && startGate.raw && typeof startGate.raw.beginSession === "function") {
    const previousRawBeginSession = startGate.raw.beginSession;
    startGate.raw.beginSession = function () {
      const result = previousRawBeginSession.apply(this, arguments);
      startNormalAnalysisTimer();
      return result;
    };
  }

  // Capture the final wrapped finishSession so every standard practice route is covered.
  if (typeof window.finishSession === "function") {
    const previousFinishSession = window.finishSession;
    window.finishSession = function (full) {
      const s = typeof session !== "undefined" ? session : null;
      if (!s || !s.active) return previousFinishSession.apply(this, arguments);
      const input = document.querySelector("#typing")?.value || "";
      const elapsed = Math.max(1, Math.min(Number(s.limit) || 3600, Math.round((Date.now() - s.start) / 1000)));
      const count = analysisCharacterCount(s, input);
      let metrics = null;
      try { metrics = assess(s.target, input); } catch (_) {}
      const speedSamples = API.finish(s.analysisTracker, elapsed, count);
      const cpm = Math.round(count / elapsed * 60);
      const wpm = Math.round(cpm / 5 * 10) / 10;
      const maxCombo = metrics ? maxCorrectStreak(metrics.ops) : 0;
      const mistakeCounts = metrics ? API.aggregateMistakes(metrics.ops.filter(function (op) { return op.type !== "equal"; })) : [];
      const before = state.records.length;
      const result = previousFinishSession.apply(this, arguments);
      if (s.analysisTimer) clearInterval(s.analysisTimer);
      const saved = state.records.length > before ? state.records[state.records.length - 1] : null;
      if (!saved || !count) return result;
      Object.assign(saved, {japaneseCount:count,cpm:cpm,wpm:wpm,maxCombo:maxCombo,speedSamples:speedSamples,mistakeCounts:mistakeCounts});
      if (typeof save === "function") save();
      const record = API.save({
        source:"normal",
        sourceLabel:"いつものモード",
        featureKey:"normal:" + s.mode + ":" + (s.inputKind || "japanese"),
        featureLabel:featureLabel(s),
        date:saved.date || new Date().toISOString(),
        elapsed:elapsed,
        count:count,
        correctChars:count,
        errors:metrics ? metrics.errors : (saved.errors || 0),
        accuracy:metrics ? metrics.accuracy : (saved.accuracy || 0),
        cpm:cpm,
        wpm:wpm,
        maxCombo:maxCombo,
        score:saved.gradeScore,
        completed:!!full,
        speedSamples:speedSamples,
        mistakeCounts:mistakeCounts
      });
      window.__dbtLastResult = record;
      insertLaunch(document.querySelector("#app .result-grid"), record);
      return result;
    };
  }

  // Count completed Japanese words in the short Roman-key and IME practice.
  function romanProgress(r) {
    if (!r) return 0;
    let count = Number(r.completedKanaChars) || 0;
    if (r.word && Array.isArray(r.word.parts) && r.word.parts.length) {
      const ratio = Math.max(0, Math.min(1, (Number(r.part) || 0) / r.word.parts.length));
      count += Array.from(r.word.kana || "").length * ratio;
    }
    return Math.round(count * 10) / 10;
  }

  function syncRomanMetrics(r, fallbackWord, part, prefix, key) {
    const words = Number(r.words) || 0;
    const lastWords = Number(r._analysisLastWords) || 0;
    if (words > lastWords) {
      const completed = words - lastWords;
      const word = r._analysisCurrentWord || fallbackWord;
      const kanaLength = Array.from(word && word.kana || "").length;
      if (kanaLength) r.completedKanaChars = (Number(r.completedKanaChars) || 0) + kanaLength * completed;
      r._analysisLastWords = words;
      r._analysisCurrentWord = r.word;
    }
    const correct = Number(r.correct) || 0;
    const lastCorrect = Number(r._analysisLastCorrect) || 0;
    if (correct > lastCorrect) {
      r.combo = (Number(r.combo) || 0) + correct - lastCorrect;
      r.bestCombo = Math.max(Number(r.bestCombo) || 0, r.combo);
    }
    const miss = Number(r.miss) || 0;
    const lastMiss = Number(r._analysisLastMiss) || 0;
    if (miss > lastMiss) {
      const delta = miss - lastMiss;
      r.combo = 0;
      const options = fallbackWord && fallbackWord.parts ? fallbackWord.parts[part] || [] : [];
      const match = options.find(function (option) { return option.startsWith(prefix || ""); });
      const expected = match ? match[(prefix || "").length] || "" : (fallbackWord && fallbackWord.kana ? fallbackWord.kana[0] : "IME入力");
      r.analysisMistakes = r.analysisMistakes || [];
      r.analysisMistakes.push({expected:expected,typed:key || "誤入力",count:delta});
    }
    r._analysisLastCorrect = correct;
    r._analysisLastMiss = miss;
  }

  function trackRomanEvent(event) {
    if (!event.target || event.target.id !== "roman-input") return;
    const r = typeof roman !== "undefined" ? roman : null;
    if (!r || !r.active) return;
    const oldWord = r.word;
    const oldPart = r.part;
    const oldPrefix = r.prefix || "";
    const key = event.data || event.key || "";
    queueMicrotask(function () { syncRomanMetrics(r, oldWord, oldPart, oldPrefix, key); });
  }
  document.addEventListener("keydown", trackRomanEvent, true);
  document.addEventListener("input", trackRomanEvent, true);

  if (typeof window.startRoman === "function") {
    const previousStartRoman = window.startRoman;
    window.startRoman = function () {
      const result = previousStartRoman.apply(this, arguments);
      const r = typeof roman !== "undefined" ? roman : null;
      if (r) {
        r.completedKanaChars = 0;
        r.analysisTracker = null;
        r.analysisTimer = null;
        r.analysisMistakes = [];
        r.combo = 0;
        r.bestCombo = 0;
        r._analysisLastWords = Number(r.words) || 0;
        r._analysisCurrentWord = r.word;
        r._analysisLastCorrect = Number(r.correct) || 0;
        r._analysisLastMiss = Number(r.miss) || 0;
      }
      return result;
    };
  }

  function startRomanAnalysisTimer() {
    const r = typeof roman !== "undefined" ? roman : null;
    if (!r || !r.active) return;
    if (r.analysisTimer) clearInterval(r.analysisTimer);
    r.analysisTracker = API.createTracker();
    r.analysisTimer = setInterval(function () {
      if (!r.active) return;
      syncRomanMetrics(r, r._analysisCurrentWord || r.word, r.part, r.prefix || "", "");
      API.sample(r.analysisTracker, Math.max(0, (Date.now() - r.start) / 1000), romanProgress(r));
    }, 200);
  }

  if (typeof window.beginRoman === "function") {
    const previousBeginRoman = window.beginRoman;
    window.beginRoman = function () {
      const result = previousBeginRoman.apply(this, arguments);
      startRomanAnalysisTimer();
      return result;
    };
  }
  if (typeof startGate !== "undefined" && startGate.raw && typeof startGate.raw.beginRoman === "function") {
    const previousRawBeginRoman = startGate.raw.beginRoman;
    startGate.raw.beginRoman = function () {
      const result = previousRawBeginRoman.apply(this, arguments);
      startRomanAnalysisTimer();
      return result;
    };
  }

  if (typeof window.finishRoman === "function") {
    const previousFinishRoman = window.finishRoman;
    window.finishRoman = function (full) {
      const r = typeof roman !== "undefined" ? roman : null;
      if (!r || !r.active) return previousFinishRoman.apply(this, arguments);
      const elapsed = Math.max(1, Math.min(60, Math.round((Date.now() - r.start) / 1000)));
      const count = romanProgress(r);
      const speedSamples = API.finish(r.analysisTracker, elapsed, count);
      const cpm = Math.round(count / elapsed * 60);
      const wpm = Math.round(cpm / 5 * 10) / 10;
      const accuracy = Math.round((Number(r.correct) || 0) / Math.max(1, (Number(r.correct) || 0) + (Number(r.miss) || 0)) * 1000) / 10;
      const mistakes = (r.analysisMistakes || []).slice();
      const missingMistakes = Math.max(0, (Number(r.miss) || 0) - mistakes.length);
      if (missingMistakes) mistakes.push({expected:"IME入力",typed:"誤入力",count:missingMistakes});
      const mistakeCounts = API.aggregateMistakes(mistakes);
      const before = state.records.length;
      const result = previousFinishRoman.apply(this, arguments);
      if (r.analysisTimer) clearInterval(r.analysisTimer);
      const saved = state.records.length > before ? state.records[state.records.length - 1] : null;
      if (!saved || !(r.correct || r.miss)) return result;
      Object.assign(saved, {japaneseCount:count,cpm:cpm,wpm:wpm,maxCombo:r.bestCombo||0,speedSamples:speedSamples,mistakeCounts:mistakeCounts});
      if (typeof save === "function") save();
      const record = API.save({
        source:"normal",
        sourceLabel:"いつものモード",
        featureKey:"normal:" + r.mode,
        featureLabel:r.mode === "rhythm" ? "リズム練習" : "ローマ字基礎",
        date:saved.date || new Date().toISOString(),
        elapsed:elapsed,
        count:count,
        correctChars:count,
        errors:r.miss,
        accuracy:accuracy,
        cpm:cpm,
        wpm:wpm,
        maxCombo:r.bestCombo||0,
        speedSamples:speedSamples,
        mistakeCounts:mistakeCounts
      });
      window.__dbtLastResult = record;
      insertLaunch(document.querySelector("#app .result-grid"), record);
      return result;
    };
  }

  // Capture chat typos before the existing input handler updates its previous-value cursor.
  document.addEventListener("input", function (event) {
    if (!event.target || event.target.id !== "chat-input") return;
    const s = typeof chatSession !== "undefined" ? chatSession : null;
    if (!s || !s.active || s.waiting || s.composing || typeof chatInputDelta !== "function") return;
    const scene = CHAT_SCENARIOS[s.index];
    if (!scene || !scene.turns[s.turn]) return;
    const target = scene.turns[s.turn][1];
    const delta = chatInputDelta(s.previous || "", event.target.value || "", target);
    if (delta.mistakes && delta.mistakes.length) {
      s.analysisMistakes = s.analysisMistakes || [];
      s.analysisMistakes.push.apply(s.analysisMistakes, delta.mistakes);
    }
  }, true);

  if (typeof window.openChat === "function") {
    const previousOpenChat = window.openChat;
    window.openChat = function () {
      const result = previousOpenChat.apply(this, arguments);
      const s = typeof chatSession !== "undefined" ? chatSession : null;
      if (s) { s.analysisMistakes = []; s.analysisTracker = null; s.analysisTimer = null; }
      return result;
    };
  }

  if (typeof window.startChat === "function") {
    const previousStartChat = window.startChat;
    window.startChat = function () {
      const s = typeof chatSession !== "undefined" ? chatSession : null;
      const result = previousStartChat.apply(this, arguments);
      if (s) {
        const waitForStart = setInterval(function () {
          if (typeof chatSession === "undefined" || chatSession !== s) { clearInterval(waitForStart); return; }
          if (!s.active || s.analysisTimer) return;
          s.analysisTracker = API.createTracker();
          s.analysisTimer = setInterval(function () {
            if (!s.active) return;
            const elapsed = (s.elapsed + (s.waiting ? 0 : Date.now() - s.turnStart)) / 1000;
            const input = document.querySelector("#chat-input")?.value || "";
            API.sample(s.analysisTracker, Math.max(0, elapsed), s.count + Array.from(input).length);
          }, 200);
          clearInterval(waitForStart);
        }, 100);
      }
      return result;
    };
  }

  if (typeof window.finishChat === "function") {
    const previousFinishChat = window.finishChat;
    window.finishChat = function () {
      const s = typeof chatSession !== "undefined" ? chatSession : null;
      if (!s || !s.active) return previousFinishChat.apply(this, arguments);
      const scene = CHAT_SCENARIOS[s.index];
      const elapsed = Math.max(1, s.elapsed / 1000);
      const count = Number(s.count) || 0;
      const accuracy = s.attempts ? Math.round((s.attempts - s.errors) / s.attempts * 100) : 100;
      const cpm = Math.round(count / elapsed * 60);
      const wpm = Math.round(cpm / 5 * 10) / 10;
      const speedSamples = API.finish(s.analysisTracker, elapsed, count);
      const mistakeCounts = API.aggregateMistakes(s.analysisMistakes || []);
      const result = previousFinishChat.apply(this, arguments);
      if (s.analysisTimer) clearInterval(s.analysisTimer);
      const record = API.save({
        source:"normal",
        sourceLabel:"いつものモード",
        featureKey:"normal:chat:" + s.index,
        featureLabel:"チャット練習 / " + scene.title,
        date:new Date().toISOString(),
        elapsed:elapsed,
        count:count,
        correctChars:count,
        errors:s.errors,
        accuracy:accuracy,
        cpm:cpm,
        wpm:wpm,
        maxCombo:null,
        speedSamples:speedSamples,
        mistakeCounts:mistakeCounts
      });
      window.__dbtLastResult = record;
      insertLaunch(document.querySelector("#chat-compose .chat-result-stats"), record);
      return result;
    };
  }

  if (typeof SITE_UPDATES !== "undefined" && Array.isArray(SITE_UPDATES) &&
      !SITE_UPDATES.some(function (item) { return item.title === "詳細リザルト分析を追加しました"; })) {
    SITE_UPDATES.unshift({
      date:"2026-11-25",
      title:"詳細リザルト分析を追加しました",
      tag:"NEW",
      text:"プレイ終了後の通常リザルトから専用の詳細分析画面を開けるようになりました。入力速度（文字/分・WPM）の推移、ミスした文字、最大コンボ、前回との比較、成績履歴を確認できます。いつものモード・ゲームモード共通で利用できます。",
      action:"home",
      label:"ホームへ →"
    });
  }
})();
