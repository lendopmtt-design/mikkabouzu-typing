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
        <svg viewBox="0 0 220 230" role="presentation" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="111" cy="215" rx="70" ry="10" fill="#6db9aa" opacity=".18"/>
          <!-- tail -->
          <path d="M151 177 C193 190 213 163 199 140 C190 125 176 137 185 148" fill="none" stroke="#d9e8e4" stroke-width="19" stroke-linecap="round"/>
          <path d="M151 177 C193 190 213 163 199 140 C190 125 176 137 185 148" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
          <!-- body -->
          <path d="M61 139 C43 151 39 184 51 204 C64 220 153 221 169 202 C180 182 169 150 151 139Z" fill="#fff" stroke="#52727a" stroke-width="4" stroke-linejoin="round"/>
          <path d="M76 177 C72 189 74 204 88 210 M143 177 C149 190 145 204 132 210" fill="none" stroke="#e6f0ed" stroke-width="4" stroke-linecap="round"/>
          <!-- raised waving paw -->
          <path d="M64 160 C44 158 25 140 18 118 C13 101 21 88 34 91 C44 93 47 108 54 119 C61 130 72 135 83 139" fill="#fff" stroke="#52727a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M24 111 Q20 101 28 99 M32 119 Q31 109 39 108" fill="none" stroke="#f3b8bd" stroke-width="4" stroke-linecap="round"/>
          <!-- ears -->
          <path d="M44 76 L36 19 Q35 10 44 16 L83 48 M135 48 L174 16 Q184 10 181 22 L173 83" fill="#fff" stroke="#52727a" stroke-width="4" stroke-linejoin="round"/>
          <path d="M49 59 L45 31 L70 53 M146 53 L171 31 L166 65" fill="#f6c7c9"/>
          <!-- head -->
          <path d="M34 79 C37 48 66 35 108 35 C153 35 182 54 185 88 L179 130 C173 161 148 176 109 176 C68 176 43 159 37 130Z" fill="#fff" stroke="#52727a" stroke-width="4"/>
          <!-- face -->
          <path d="M73 104 Q83 94 93 104 M126 104 Q136 94 146 104" fill="none" stroke="#304b58" stroke-width="5" stroke-linecap="round"/>
          <path d="M102 118 Q108 113 114 118 Q111 125 108 125Z" fill="#d98f98"/>
          <path d="M94 130 Q108 146 123 130" fill="none" stroke="#304b58" stroke-width="3.5" stroke-linecap="round"/>
          <ellipse cx="64" cy="126" rx="11" ry="6" fill="#f5c3c6" opacity=".75"/>
          <ellipse cx="153" cy="126" rx="11" ry="6" fill="#f5c3c6" opacity=".75"/>
          <!-- collar and badge -->
          <path d="M59 158 Q108 180 160 157 L157 171 Q108 194 63 172Z" fill="#64c7ae" stroke="#52727a" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="110" cy="181" r="15" fill="#fff" stroke="#52727a" stroke-width="3"/>
          <path d="M104 187 V176 M110 187 V171 M116 187 V174" stroke="#45b99f" stroke-width="3.5" stroke-linecap="round"/>
          <!-- tiny paw detail -->
          <path d="M85 211 Q98 216 108 211 M111 211 Q123 216 136 211" fill="none" stroke="#dcebe6" stroke-width="3" stroke-linecap="round"/>
        </svg>  </svg>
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
  fallback = setTimeout(remove, preference === 'reduced' ? 1100 : 7000);
})();
