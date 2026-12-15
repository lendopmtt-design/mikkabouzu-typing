'use strict';
// Follow confirmed input only; never move the page or steal keyboard focus.
const referenceFollow = {
  enabled: true,
  rawStart: startSession,
  rawInput: updateInput,
  position(value, caret, target) {
    const count = [...value.slice(0, caret).replace(/\r?\n/g, '')].length;
    let seen = 0;
    for (let i = 0; i < target.length; i++) {
      if (target[i] === '\n' || target[i] === '\r') continue;
      if (seen === count) return i;
      seen++;
    }
    return target.length;
  },
  follow() {
    const box = document.getElementById('reference');
    const input = document.getElementById('typing');
    if (!session || !box || !input || session.composing) return;
    const chars = [...session.target];
    const pos = this.position(input.value, input.selectionStart ?? input.value.length, chars);
    const typed = [...input.value];
    // Keep accuracy feedback, and add a subtle reading marker in every text mode.
    box.innerHTML = chars.map((c, i) => '<span class="' +
      (session.mode === 'accuracy' && i < typed.length ? (c === typed[i] ? 'good ' : 'bad ') : '') +
      (i === pos ? 'follow-cursor' : '') + '">' + esc(c) + '</span>').join('') +
      (pos === chars.length ? '<span class="follow-cursor" aria-hidden="true">\u200b</span>' : '');
    if (!this.enabled) return;
    const marker = box.querySelector('.follow-cursor');
    if (!marker) return;
    const outer = box.getBoundingClientRect(), inner = marker.getBoundingClientRect();
    const relative = inner.top - outer.top - box.clientTop;
    const upper = box.clientHeight * .2, lower = box.clientHeight * .65;
    if (relative < upper || relative + inner.height > lower) {
      const top = Math.max(0, Math.min(box.scrollHeight - box.clientHeight,
        box.scrollTop + relative - box.clientHeight * .35));
      box.scrollTop = top;
    }
  },
  set(enabled) {
    this.enabled = enabled;
    try { localStorage.setItem('mikkabouzu-autoscroll', enabled ? 'on' : 'off'); } catch {}
    this.follow();
  },
  attach() {
    const box = document.getElementById('reference'), input = document.getElementById('typing');
    if (!box || !input) return;
    const bar = document.createElement('div');
    bar.className = 'follow-controls';
    bar.innerHTML = '<label><input type="checkbox" id="reference-follow" '+(this.enabled?'checked':'')+'> お手本をオートスクロール</label><span>確定した入力位置に追従します</span>';
    box.before(bar);
    bar.querySelector('input').addEventListener('change', e => this.set(e.target.checked));
    input.addEventListener('keyup', () => { if (session?.active) this.follow(); });
    input.addEventListener('click', () => { if (session?.active) this.follow(); });
    this.follow();
  }
};
try { referenceFollow.enabled = localStorage.getItem('mikkabouzu-autoscroll') !== 'off'; } catch {}
startSession = function(...args) { referenceFollow.rawStart(...args); referenceFollow.attach(); };
updateInput = function(...args) { referenceFollow.rawInput(...args); referenceFollow.follow(); };
window.addEventListener('resize', () => referenceFollow.follow());
