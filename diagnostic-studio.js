(function () {
  "use strict";
  if (window.__diagnosticStudioInstalled) return;
  window.__diagnosticStudioInstalled = true;

  const originalStart = window.startSession;
  const originalFinish = window.finishSession;

  function introMarkup() {
    document.body.classList.add("diagnostic-intro-page");
    if (typeof shell !== "function" || typeof heading !== "function") {
      originalStart("diagnostic");
      document.body.classList.add("diagnostic-session");
      return;
    }
    shell(heading("SKILL ASSESSMENT", "3分間実力判定", "いつもの日本語入力で、今の実力を測定します。") +
      '<section class="ds-intro">' +
        '<div class="ds-intro-main">' +
          '<span class="ds-chip">3 MINUTES · JAPANESE TYPING</span>' +
          '<h2>今の実力を、<br><em>正確に知る。</em></h2>' +
          '<p>漢字変換や句読点も、普段どおりに入力してください。3分間の記録から、速度と正確さを分析します。</p>' +
          '<div class="ds-facts"><div><b>03:00</b><span>制限時間</span></div><div><b>日本語</b><span>入力方式</span></div><div><b>7段階</b><span>級の参考判定</span></div></div>' +
          '<button class="btn ds-start" type="button" onclick="startDiagnosticAssessment()">試験を開始する <span>→</span></button>' +
          '<p class="ds-caution">※独自文章による学習用の参考判定です。公式検定の合否・級認定ではありません。</p>' +
        '</div>' +
        '<aside class="ds-guide"><div class="ds-guide-icon">⌨</div><h3>受験前の確認</h3><ol><li>日本語IMEをオンにする</li><li>入力欄にフォーカスして開始</li><li>変換・確定まで普段どおりに行う</li><li>3分間、できるだけ正確に入力する</li></ol><div class="ds-guide-note">途中で終了した場合、級の参考判定は行いません。</div></aside>' +
      '</section>');
  }

  window.startSession = function (mode) {
    if (mode === "diagnostic" && !window.__diagnosticLaunchConfirmed) {
      introMarkup();
      return;
    }
    const result = originalStart.apply(this, arguments);
    if (mode === "diagnostic") {
      document.body.classList.remove("diagnostic-intro-page", "diagnostic-result-page");
      document.body.classList.add("diagnostic-session");
    }
    return result;
  };

  window.startDiagnosticAssessment = function () {
    window.__diagnosticLaunchConfirmed = true;
    try { window.startSession("diagnostic"); }
    finally { window.__diagnosticLaunchConfirmed = false; }
  };

  window.finishSession = function (full) {
    const active = typeof session !== "undefined" ? session : null;
    const isDiagnostic = !!(active && active.mode === "diagnostic");
    const result = originalFinish.apply(this, arguments);
    if (isDiagnostic) {
      document.body.classList.remove("diagnostic-session", "diagnostic-intro-page");
      document.body.classList.add("diagnostic-result-page");
    }
    return result;
  };
})();