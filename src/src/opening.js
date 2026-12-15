/* Decorative entrance: once per document, never on in-app navigation. */
(() => {
  'use strict';
  const preference = typeof customPrefs === 'function' ? customPrefs().animation : 'normal';
  const revealReadyPage = () => document.documentElement.classList.remove('startup-pending');
  if (preference === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) { revealReadyPage(); return; }
  const intro = document.createElement('div');
  intro.className = 'opening-intro' + (preference === 'reduced' ? ' opening-quiet' : '');
  intro.setAttribute('aria-hidden', 'true');
  intro.innerHTML = `<div class="opening-mark"><div class="opening-scene"><div class="opening-halo"></div><div class="opening-drop d1"></div><div class="opening-drop d2"></div><div class="opening-drop d3"></div><div class="opening-ripple"></div><div class="opening-soil-light"></div><div class="opening-tree"><div class="opening-stem"></div><div class="opening-leaf l1"></div><div class="opening-leaf l2"></div><div class="opening-leaf l3"></div><div class="opening-leaf l4"></div><div class="opening-leaf l5"></div><div class="opening-leaf l6"></div></div><div class="opening-pot"><div class="opening-soil"></div><div class="opening-rim"></div></div><span class="opening-spark s1">✦</span><span class="opening-spark s2">✧</span><span class="opening-spark s3">✦</span><i class="opening-mote m1"></i><i class="opening-mote m2"></i><i class="opening-mote m3"></i><i class="opening-mote m4"></i></div><div class="opening-name">三日坊主タイピング</div><p>今日の1分が、明日の成長に。</p><small>クリック・キー操作でスキップ</small></div>`;
  document.body.appendChild(intro);
  revealReadyPage();
  let fallback;
  const remove = () => {
    intro.remove();
    clearTimeout(fallback);
    document.removeEventListener('pointerdown', remove, true);
    document.removeEventListener('keydown', remove, true);
    window.removeEventListener('pagehide', remove);
  };
  intro.addEventListener('animationend', e => { if (e.target === intro) remove(); });
  document.addEventListener('pointerdown', remove, true);
  document.addEventListener('keydown', remove, true);
  window.addEventListener('pagehide', remove, {once:true});
  fallback = setTimeout(remove, preference === 'reduced' ? 900 : 7500);
})();
