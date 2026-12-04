/* 「四步上手」：滚到这一节时，四步从上到下一步步打通——圆点变绿打勾，连线往下灌成绿色，文字跟着亮起来。
   四步全通后停两秒多，清空再来一遍，循环播放；滚出这一节就停。系统开了减少动态效果时直接显示全部打通。 */
(function () {
  var list = document.querySelector('.steps__list'); if (!list) return;
  var items = [].slice.call(list.children), timers = [], on = false;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEP = 1000, HOLD = 2600, GAP = 700;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    list.classList.add('is-reset'); items.forEach(function (li) { li.classList.remove('is-done'); });
    void list.offsetWidth; list.classList.remove('is-reset');
  }
  function play() {
    reset();
    items.forEach(function (li, i) { later(function () { li.classList.add('is-done'); }, 350 + i * STEP); });
    later(function () { reset(); later(function () { if (on) play(); }, GAP); }, 350 + (items.length - 1) * STEP + 950 + HOLD);
  }
  if (still || !('IntersectionObserver' in window)) { items.forEach(function (li) { li.classList.add('is-done'); }); return; }
  list.classList.add('is-live');
  new IntersectionObserver(function (e) {
    var r = e[0].intersectionRatio;
    if (!on && r >= 0.45) { on = true; play(); }
    else if (on && r === 0) { on = false; reset(); }
  }, { threshold: [0, 0.45] }).observe(list);
})();
