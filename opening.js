/* TYPING STUDIO opening: three-bar growth mark, shown once per document. */
(() => {
  'use strict';
  const preference = typeof customPrefs === 'function' ? customPrefs().animation : 'normal';
  const revealReadyPage = () => document.documentElement.classList.remove('startup-pending');
  if (preference === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    revealReadyPage();
    return;
  }

  const intro = document.createElement('div');
  intro.className = 'opening-intro' + (preference === 'reduced' ? ' opening-quiet' : '');
  intro.setAttribute('aria-hidden', 'true');
  intro.innerHTML = `
    <div class="opening-mark">
      <div class="opening-scene" aria-hidden="true">
        <div class="opening-orbit opening-orbit-one"></div>
        <div class="opening-orbit opening-orbit-two"></div>
        <div class="opening-glow"></div>
        <div class="opening-bars">
          <i class="opening-bar opening-bar-one"></i>
          <i class="opening-bar opening-bar-two"></i>
          <i class="opening-bar opening-bar-three"></i>
        </div>
        <div class="opening-sheen"></div>
        <span class="opening-spark opening-spark-one">✦</span>
        <span class="opening-spark opening-spark-two">✧</span>
        <span class="opening-spark opening-spark-three">·</span>
      </div>
      <div class="opening-name">三日坊主タイピング</div>
      <p>今日の1分が、明日の成長に。</p>
      <small>クリック・キー操作でスキップ</small>
    </div>`;
  document.body.appendChild(intro);
  revealReadyPage();

  let fallback;
  const remove = () => {
    if (!intro.isConnected) return;
    intro.classList.add('opening-leaving');
    clearTimeout(fallback);
    document.removeEventListener('pointerdown', remove, true);
    document.removeEventListener('keydown', remove, true);
    window.removeEventListener('pagehide', remove);
    setTimeout(() => intro.remove(), 420);
  };
  intro.addEventListener('animationend', e => {
    if (e.target === intro && e.animationName === 'opening-away') remove();
  });
  document.addEventListener('pointerdown', remove, true);
  document.addEventListener('keydown', remove, true);
  window.addEventListener('pagehide', remove, { once: true });
  fallback = setTimeout(remove, preference === 'reduced' ? 1100 : 20000);
})();
