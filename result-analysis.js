(function () {
  "use strict";

  const HISTORY_KEY = "dbt:result-history:v1";
  const LEGACY_KEY = "typestep-v1";
  const MAX_HISTORY = 120;
  let memoryHistory = [];

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char];
    });
  }

  function parseJson(value, fallback) {
    try { return JSON.parse(value); } catch (_) { return fallback; }
  }

  function legacyHistory() {
    try {
      const legacy = parseJson(localStorage.getItem(LEGACY_KEY) || "null", null);
      if (!legacy || !Array.isArray(legacy.records)) return [];
      return legacy.records.slice(-40).filter(function (item) {
        return item && item.mode !== "roman" && item.mode !== "rhythm";
      }).map(function (item, index) {
        const elapsed = Math.max(1, Number(item.elapsed) || 1);
        const count = Math.max(0, Number(item.count) || 0);
        const cpm = Math.round(count / elapsed * 60);
        const featureLabels = {
          diagnostic: "3分の実力チェック",
          accuracy: "正確さトレーニング",
          exam: "10分の速度練習",
          mission: "仕事ミッション",
          "roman-sentence": "ローマ字日本語入力"
        };
        return {
          id: "legacy-" + String(item.date || index) + "-" + index,
          source: "normal",
          sourceLabel: "いつものモード",
          featureKey: "normal:" + String(item.mode || "typing"),
          featureLabel: featureLabels[item.mode] || "日本語入力",
          date: item.date || new Date().toISOString(),
          elapsed: elapsed,
          count: count,
          correctChars: Number(item.correct) || 0,
          errors: Number(item.errors) || 0,
          accuracy: Number(item.accuracy) || 0,
          cpm: cpm,
          wpm: Math.round(cpm / 5 * 10) / 10,
          maxCombo: null,
          speedSamples: [],
          mistakeCounts: Array.isArray(item.mistakes) ? aggregateMistakes(item.mistakes) : [],
          legacy: true
        };
      });
    } catch (_) {
      return [];
    }
  }

  function readHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) {
        const parsed = parseJson(raw, []);
        if (Array.isArray(parsed)) {
          memoryHistory = parsed;
          return parsed.slice();
        }
      }
      const legacy = legacyHistory();
      memoryHistory = legacy;
      return legacy.slice();
    } catch (_) {
      return memoryHistory.slice();
    }
  }

  function writeHistory(history) {
    memoryHistory = history.slice(-MAX_HISTORY);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(memoryHistory));
      return true;
    } catch (_) {
      return false;
    }
  }

  function save(record) {
    if (!record || typeof record !== "object") return null;
    const saved = Object.assign({}, record);
    saved.id = saved.id || ("dbt-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8));
    saved.date = saved.date || new Date().toISOString();
    const history = readHistory().filter(function (item) { return item && item.id !== saved.id; });
    history.push(saved);
    history.sort(function (a, b) {
      return new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime();
    });
    writeHistory(history.slice(-MAX_HISTORY));
    return saved;
  }

  function createTracker() {
    return {lastElapsed: 0, lastCount: 0, samples: []};
  }

  function addSample(tracker, elapsed, count) {
    if (!tracker) return;
    const time = Math.max(0, Number(elapsed) || 0);
    const total = Math.max(0, Number(count) || 0);
    const span = time - tracker.lastElapsed;
    if (span < 4.9) return;
    const delta = Math.max(0, total - tracker.lastCount);
    const cpm = Math.round(delta / Math.max(0.1, span) * 60);
    tracker.samples.push({
      seconds: Math.round(time * 10) / 10,
      cpm: cpm,
      wpm: Math.round(cpm / 5 * 10) / 10
    });
    tracker.lastElapsed = time;
    tracker.lastCount = total;
  }

  function finishTracker(tracker, elapsed, count) {
    if (!tracker) return [];
    const time = Math.max(0, Number(elapsed) || 0);
    const total = Math.max(0, Number(count) || 0);
    const span = time - tracker.lastElapsed;
    if (span > 0.25) {
      const delta = Math.max(0, total - tracker.lastCount);
      const cpm = Math.round(delta / span * 60);
      tracker.samples.push({
        seconds: Math.round(time * 10) / 10,
        cpm: cpm,
        wpm: Math.round(cpm / 5 * 10) / 10
      });
    }
    if (!tracker.samples.length && time > 0) {
      const cpm = Math.round(total / time * 60);
      tracker.samples.push({
        seconds: Math.round(time * 10) / 10,
        cpm: cpm,
        wpm: Math.round(cpm / 5 * 10) / 10
      });
    }
    return tracker.samples.slice();
  }

  function aggregateMistakes(items) {
    if (!Array.isArray(items)) return [];
    const map = new Map();
    items.forEach(function (item) {
      if (!item) return;
      const expected = String(item.expected != null ? item.expected : (item.a != null ? item.a : item.char || ""));
      const typed = String(item.typed != null ? item.typed : (item.b != null ? item.b : ""));
      const key = expected || ("追加：" + (typed || "不明"));
      if (!map.has(key)) map.set(key, {expected: expected || "（追加）", typed: typed, count: 0});
      const entry = map.get(key);
      entry.count += Math.max(1, Number(item.count) || 1);
      if (!entry.typed && typed) entry.typed = typed;
    });
    return Array.from(map.values()).sort(function (a, b) { return b.count - a.count; }).slice(0, 20);
  }

  function getCpm(record) {
    if (Number.isFinite(Number(record.cpm))) return Number(record.cpm);
    return Math.round((Number(record.count) || 0) / Math.max(1, Number(record.elapsed) || 1) * 60);
  }

  function getWpm(record) {
    if (Number.isFinite(Number(record.wpm))) return Number(record.wpm);
    return Math.round(getCpm(record) / 5 * 10) / 10;
  }

  function formatDate(value) {
    const date = new Date(value || "");
    if (Number.isNaN(date.getTime())) return "日時不明";
    return date.toLocaleString("ja-JP", {year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
  }

  function signed(value, suffix, digits) {
    const number = Number(value) || 0;
    const rounded = digits === 1 ? Math.round(number * 10) / 10 : Math.round(number);
    return (rounded > 0 ? "+" : "") + rounded + suffix;
  }

  function chartMarkup(samples, showCpm, showWpm) {
    const data = Array.isArray(samples) ? samples.filter(function (sample) {
      return sample && Number.isFinite(Number(sample.seconds));
    }) : [];
    if (!data.length) {
      return '<div class="dbt-analysis-chart-empty">このプレイの速度データはありません。次のプレイから5秒ごとに記録します。</div>';
    }
    const left = 54, right = 690, top = 24, bottom = 214;
    const width = right - left, height = bottom - top;
    const maxSeconds = Math.max(5, ...data.map(function (sample) { return Number(sample.seconds) || 0; }));
    const maxCpm = Math.max(10, ...data.map(function (sample) { return Number(sample.cpm) || 0; }));
    const maxY = Math.ceil(maxCpm * 1.15 / 10) * 10;
    function x(sample) { return left + (Number(sample.seconds) / maxSeconds) * width; }
    function y(value) { return bottom - (Math.max(0, Number(value) || 0) / maxY) * height; }
    function points(key) {
      return data.map(function (sample) { return x(sample).toFixed(1) + "," + y(sample[key]).toFixed(1); }).join(" ");
    }
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const value = maxY * i / 4;
      const yy = y(value);
      grid += '<line x1="' + left + '" y1="' + yy + '" x2="' + right + '" y2="' + yy + '" class="dbt-chart-grid"/>';
      grid += '<text x="' + (left - 10) + '" y="' + (yy + 4) + '" text-anchor="end" class="dbt-chart-axis">' + Math.round(value) + '</text>';
    }
    const midSeconds = maxSeconds / 2;
    const xLabels = '<text x="' + left + '" y="238" class="dbt-chart-axis">0秒</text>' +
      '<text x="' + (left + width / 2) + '" y="238" text-anchor="middle" class="dbt-chart-axis">' + Math.round(midSeconds) + '秒</text>' +
      '<text x="' + right + '" y="238" text-anchor="end" class="dbt-chart-axis">' + Math.round(maxSeconds) + '秒</text>';
    let lines = "";
    if (showCpm) {
      lines += '<polyline points="' + points("cpm") + '" class="dbt-chart-line dbt-chart-cpm"/>';
      data.forEach(function (sample) {
        lines += '<circle cx="' + x(sample) + '" cy="' + y(sample.cpm) + '" r="3.5" class="dbt-chart-dot-cpm"><title>' + sample.seconds + '秒：' + sample.cpm + '文字/分</title></circle>';
      });
    }
    if (showWpm) {
      lines += '<polyline points="' + points("wpm") + '" class="dbt-chart-line dbt-chart-wpm"/>';
      data.forEach(function (sample) {
        lines += '<circle cx="' + x(sample) + '" cy="' + y(sample.wpm) + '" r="3" class="dbt-chart-dot-wpm"><title>' + sample.seconds + '秒：' + sample.wpm + ' WPM</title></circle>';
      });
    }
    return '<svg class="dbt-analysis-svg" viewBox="0 0 720 252" role="img" aria-label="5秒ごとの入力速度グラフ">' +
      grid + '<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + bottom + '" class="dbt-chart-axis-line"/>' +
      '<line x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '" class="dbt-chart-axis-line"/>' +
      lines + xLabels + '</svg>';
  }

  function open(record) {
    if (!record || typeof document === "undefined") return;
    const existing = document.querySelector(".dbt-analysis-overlay");
    if (existing) existing.remove();
    const history = readHistory();
    if (!history.some(function (item) { return item && item.id === record.id; })) save(record);
    const allHistory = readHistory().slice().sort(function (a, b) {
      return new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
    });
    const current = Object.assign({}, record);
    const previous = allHistory.find(function (item) {
      return item && item.id !== current.id && item.featureKey && item.featureKey === current.featureKey;
    });
    const cpm = getCpm(current);
    const wpm = getWpm(current);
    const mistakes = Array.isArray(current.mistakeCounts) ? current.mistakeCounts : aggregateMistakes(current.mistakes);
    const overlay = document.createElement("div");
    overlay.className = "dbt-analysis-overlay";
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let comparison = '<div class="dbt-analysis-empty">同じ練習の前回記録はまだありません。次回のプレイから比較できます。</div>';
    if (previous) {
      const oldCpm = getCpm(previous);
      const oldWpm = getWpm(previous);
      const oldAccuracy = Number(previous.accuracy) || 0;
      const oldCombo = Number(previous.maxCombo) || 0;
      comparison = '<div class="dbt-analysis-compare-grid">' +
        '<div><span>入力速度</span><strong>' + signed(cpm - oldCpm, " 文字/分") + '</strong><small>前回 ' + oldCpm + ' → 今回 ' + cpm + '</small></div>' +
        '<div><span>WPM</span><strong>' + signed(wpm - oldWpm, " WPM", 1) + '</strong><small>前回 ' + oldWpm + ' → 今回 ' + wpm + '</small></div>' +
        '<div><span>正確率</span><strong>' + signed((Number(current.accuracy) || 0) - oldAccuracy, " pt", 1) + '</strong><small>前回 ' + oldAccuracy + '% → 今回 ' + (Number(current.accuracy) || 0) + '%</small></div>' +
        '<div><span>最大コンボ</span><strong>' + (current.maxCombo == null || previous.maxCombo == null ? "—" : signed((Number(current.maxCombo) || 0) - oldCombo, " 回")) + '</strong><small>前回 ' + (previous.maxCombo == null ? "—" : oldCombo) + ' → 今回 ' + (current.maxCombo == null ? "—" : current.maxCombo) + '</small></div>' +
      '</div>';
    }

    const mistakeMarkup = mistakes.length ? '<div class="dbt-analysis-mistake-list">' + mistakes.slice(0, 12).map(function (item) {
      const expected = item.expected === " " ? "空白" : (item.expected || "追加");
      const typed = item.typed === " " ? "空白" : (item.typed || "未入力");
      return '<div class="dbt-analysis-mistake"><span class="dbt-analysis-char">' + escapeHtml(expected) + '</span><span class="dbt-analysis-mistake-arrow">→</span><span class="dbt-analysis-typed">' + escapeHtml(typed) + '</span><strong>' + (Number(item.count) || 1) + '回</strong></div>';
    }).join("") + '</div>' : '<div class="dbt-analysis-empty">今回のプレイでは、記録されたミスはありません。</div>';

    const historyMarkup = allHistory.slice(0, 12).map(function (item) {
      const itemCpm = getCpm(item);
      const itemWpm = getWpm(item);
      return '<div class="dbt-analysis-history-row' + (item.id === current.id ? ' is-current' : '') + '">' +
        '<div class="dbt-analysis-history-main"><strong>' + escapeHtml(item.featureLabel || "タイピング練習") + '</strong><span>' + escapeHtml(item.sourceLabel || "") + ' ・ ' + escapeHtml(formatDate(item.date)) + '</span></div>' +
        '<div class="dbt-analysis-history-stats"><b>' + itemCpm + '<small>文字/分</small></b><b>' + itemWpm + '<small>WPM</small></b><b>' + (Number(item.accuracy) || 0) + '<small>%</small></b></div>' +
      '</div>';
    }).join("");

    overlay.innerHTML =
      '<header class="dbt-analysis-header"><button class="dbt-analysis-back" type="button" data-back>← 結果に戻る</button><div><span class="dbt-analysis-eyebrow">PERFORMANCE REPORT</span><strong>詳細リザルト分析</strong></div><span class="dbt-analysis-date">' + escapeHtml(formatDate(current.date)) + '</span></header>' +
      '<main class="dbt-analysis-main">' +
        '<section class="dbt-analysis-intro"><div><span class="dbt-analysis-kicker">' + escapeHtml(current.sourceLabel || "タイピング練習") + '</span><h1>' + escapeHtml(current.featureLabel || "今回のプレイ") + '</h1><p>今回の入力を、速度・正確さ・ミスの傾向から振り返ります。</p></div><div class="dbt-analysis-intro-mark">↗</div></section>' +
        '<section class="dbt-analysis-section"><div class="dbt-analysis-section-head"><div><span class="dbt-analysis-section-kicker">OVERVIEW</span><h2>基本成績</h2></div><span class="dbt-analysis-muted">' + escapeHtml(current.elapsed ? Math.round(current.elapsed) + "秒プレイ" : "") + '</span></div>' +
          '<div class="dbt-analysis-stat-grid">' +
            '<article class="dbt-analysis-stat is-blue"><span>入力速度</span><strong>' + cpm + '</strong><small>文字/分</small></article>' +
            '<article class="dbt-analysis-stat is-mint"><span>WPM</span><strong>' + wpm + '</strong><small>文字/分 ÷ 5</small></article>' +
            '<article class="dbt-analysis-stat is-violet"><span>正確率</span><strong>' + (Number(current.accuracy) || 0) + '</strong><small>%</small></article>' +
            '<article class="dbt-analysis-stat is-amber"><span>最大コンボ</span><strong>' + (current.maxCombo == null ? "—" : Number(current.maxCombo)) + '</strong><small>' + (current.maxCombo == null ? "対象外" : "連続正解") + '</small></article>' +
          '</div>' +
        '</section>' +
        '<section class="dbt-analysis-section"><div class="dbt-analysis-section-head"><div><span class="dbt-analysis-section-kicker">SPEED TREND</span><h2>入力速度の推移</h2><p>5秒ごとの入力文字数から算出。WPMは文字/分を5で割っています。</p></div></div>' +
          '<div class="dbt-analysis-chart-card"><div class="dbt-analysis-chart-controls"><button type="button" class="dbt-analysis-series is-active" data-series="cpm" aria-pressed="true"><i class="dbt-series-dot cpm"></i>文字/分</button><button type="button" class="dbt-analysis-series is-active" data-series="wpm" aria-pressed="true"><i class="dbt-series-dot wpm"></i>WPM</button></div><div class="dbt-analysis-chart" data-chart>' + chartMarkup(current.speedSamples, true, true) + '</div><div class="dbt-analysis-chart-foot"><span>← プレイ開始</span><span>縦軸：文字/分を基準に表示</span><span>プレイ終了 →</span></div></div>' +
        '</section>' +
        '<section class="dbt-analysis-section"><div class="dbt-analysis-section-head"><div><span class="dbt-analysis-section-kicker">MISTAKE REVIEW</span><h2>ミス分析</h2><p>間違えた文字と、入力した文字を確認できます。</p></div></div>' + mistakeMarkup + '</section>' +
        '<section class="dbt-analysis-section"><div class="dbt-analysis-section-head"><div><span class="dbt-analysis-section-kicker">PREVIOUS RESULT</span><h2>前回の記録との比較</h2></div></div>' + comparison + '</section>' +
        '<section class="dbt-analysis-section"><div class="dbt-analysis-section-head"><div><span class="dbt-analysis-section-kicker">PLAY HISTORY</span><h2>成績履歴</h2><span class="dbt-analysis-muted">このブラウザに保存された直近12件</span></div></div>' +
          (historyMarkup || '<div class="dbt-analysis-empty">まだ成績履歴がありません。</div>') +
        '</section>' +
        '<p class="dbt-analysis-footer-note">記録はこのブラウザに保存されます。別の端末やブラウザとは自動で共有されません。</p>' +
      '</main>';

    function redrawChart() {
      const cpmButton = overlay.querySelector('[data-series="cpm"]');
      const wpmButton = overlay.querySelector('[data-series="wpm"]');
      const showCpm = cpmButton.classList.contains("is-active");
      const showWpm = wpmButton.classList.contains("is-active");
      overlay.querySelector("[data-chart]").innerHTML = showCpm || showWpm
        ? chartMarkup(current.speedSamples, showCpm, showWpm)
        : '<div class="dbt-analysis-chart-empty">表示するグラフが選択されていません。</div>';
    }

    function closeOverlay() {
      overlay.remove();
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", onKey);
    }
    function onKey(event) {
      if (event.key === "Escape" && document.body.contains(overlay)) closeOverlay();
    }
    overlay.addEventListener("click", function (event) {
      if (event.target.closest("[data-back]")) {
        closeOverlay();
        return;
      }
      const seriesButton = event.target.closest("[data-series]");
      if (seriesButton) {
        seriesButton.classList.toggle("is-active");
        seriesButton.setAttribute("aria-pressed", seriesButton.classList.contains("is-active") ? "true" : "false");
        redrawChart();
      }
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    const back = overlay.querySelector("[data-back]");
    if (back) back.focus({preventScroll:true});
  }

  window.DBTResultAnalysis = {
    createTracker: createTracker,
    sample: addSample,
    finish: finishTracker,
    aggregateMistakes: aggregateMistakes,
    save: save,
    open: open,
    readHistory: readHistory
  };
})();
