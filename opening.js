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
      <div class="opening-mascot" aria-hidden="true">
        <svg viewBox="0 0 180 190" role="presentation">
          <ellipse cx="91" cy="177" rx="57" ry="8" fill="#75bdb0" opacity=".18"/>
          <path d="M130 139 C164 130 165 159 145 163 C134 165 132 155 143 153" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
          <path d="M130 139 C164 130 165 159 145 163" fill="none" stroke="#9bcfc4" stroke-width="3" stroke-linecap="round"/>
          <path d="M48 126 C40 144 43 170 61 174 L123 174 C143 166 140 139 127 125" fill="#fff" stroke="#6eaaa4" stroke-width="3" stroke-linejoin="round"/>
          <path d="M48 54 L40 12 Q39 6 46 10 L76 34 M105 34 L137 10 Q143 6 141 15 L134 59" fill="#fff" stroke="#6eaaa4" stroke-width="3" stroke-linejoin="round"/>
          <path d="M48 44 L46 22 L68 39 M110 39 L135 20 L130 49" fill="#f6b8b8"/>
          <path d="M36 54 Q42 31 89 31 Q138 31 145 65 L139 112 Q132 140 91 143 Q48 140 39 111 Z" fill="#fff" stroke="#6eaaa4" stroke-width="3"/>
          <path d="M72 78 Q80 69 87 78 M104 78 Q112 69 120 78" fill="none" stroke="#355c62" stroke-width="4" stroke-linecap="round"/>
          <path d="M91 91 Q96 86 101 91 Q98 98 94 98 Z" fill="#f29b9b"/>
          <path d="M91 99 Q96 108 104 100" fill="none" stroke="#355c62" stroke-width="2.5" stroke-linecap="round"/>
          <ellipse cx="63" cy="99" rx="10" ry="5" fill="#f6b8b8" opacity=".7"/>
          <ellipse cx="124" cy="99" rx="10" ry="5" fill="#f6b8b8" opacity=".7"/>
          <path d="M54 131 Q90 146 129 130 L126 143 Q90 159 57 143 Z" fill="#62bca8"/>
          <circle cx="92" cy="146" r="12" fill="#fff" stroke="#4ba995" stroke-width="2"/>
          <path d="M87 150 V143 M92 150 V138 M97 150 V141" stroke="#39a995" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M28 85 L15 81 M30 94 L16 96 M148 85 L162 81 M147 95 L162 98" stroke="#6eaaa4" stroke-width="2" stroke-linecap="round"/>
          <path d="M25 48 L19 40 M154 48 L161 40" stroke="#7bcbb8" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <span class="opening-mascot-paw">ぷにっ</span>
      </div>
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
