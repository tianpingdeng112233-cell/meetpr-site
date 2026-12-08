/* 一屏一节（12/03 David）：电脑宽度下每一节占满一屏，滚动时吸附到节的顶上；内容比一屏高的节，整块等比缩小到刚好放下。
   每一节第一次滚进来时，里面的几块内容依次浮上来。窗口太窄或太矮（平板、手机）不启用，照常滚动。 */
(function () {
  var mq = window.matchMedia('(min-width:1024px) and (min-height:640px)'), root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var secs = [].slice.call(document.querySelectorAll('main > section')), foot = document.querySelector('.foot');
  function fitSections(sections) {
    var wraps = sections.map(function (section) { return section.firstElementChild; });
    wraps.forEach(function (wrap) { wrap.style.zoom = ''; });
    // 每一轮先读完再写，避免每节缩放都迫使其它节重新布局。
    for (var i = 0; i < 2; i++) {
      var scales = sections.map(function (section, index) {
        var wrap = wraps[index], style = getComputedStyle(section);
        var space = section.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        var zoom = parseFloat(wrap.style.zoom) || 1;
        return wrap.offsetHeight * zoom > space + 1 ? Math.max(0.6, space / wrap.offsetHeight).toFixed(3) : '';
      });
      scales.forEach(function (scale, index) { if (scale) wraps[index].style.zoom = scale; });
    }
  }
  var nearby = new Set(), observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(function (entries) {
      var incoming = [];
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { nearby.add(entry.target); incoming.push(entry.target); }
        else nearby.delete(entry.target);
      });
      if (mq.matches) fitSections(incoming);
    }, { rootMargin: '800px 0px' });
    secs.forEach(function (section) { observer.observe(section); });
  }
  function fit() {
    root.classList.toggle('snap', mq.matches);
    if (!mq.matches) {
      secs.forEach(function (section) { section.firstElementChild.style.zoom = ''; });
      return;
    }
    if (foot) root.style.setProperty('--foot-h', foot.offsetHeight + 'px');
    fitSections(observer ? Array.from(nearby) : secs);
  }
  var t; function refit() { clearTimeout(t); t = setTimeout(fit, 120); }
  fit(); addEventListener('resize', refit); addEventListener('load', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  if (still || !('IntersectionObserver' in window)) return;
  // 屏外只短暂保持透明。续期停下时，已提交的 opacity 曲线自己恢复到 1。
  var holdMs = 400, durationMs = 500;
  var waiting = new Map(secs.map(function (section) { return [section, { masks: [], since: -Infinity }]; }));
  var timer;
  function clearMasks(state) {
    state.masks.forEach(function (mask) { mask.cancel(); });
    state.masks = [];
    state.since = -Infinity;
  }
  function armOutside() {
    if (!mq.matches || document.hidden) return;
    var frameTime = document.timeline.currentTime;
    if (frameTime === null) return;
    waiting.forEach(function (state, section) {
      var box = section.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) return;
      if (!state.masks.length) {
        state.masks = Array.from(section.firstElementChild.children, function (block) {
          return block.animate([{ opacity: 0 }, { opacity: 0, offset: holdMs / durationMs }, { opacity: 1 }], durationMs);
        });
      }
      state.masks.forEach(function (mask) { mask.startTime = frameTime; });
      state.since = frameTime;
    });
  }
  function enable() {
    clearInterval(timer);
    if (mq.matches && !document.hidden && waiting.size) {
      armOutside();
      timer = setInterval(armOutside, 160);
    } else {
      waiting.forEach(clearMasks);
    }
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var section = entry.target, state = waiting.get(section);
      if (!state) return;
      var animate = mq.matches && performance.now() - state.since < holdMs && performance.now() - entry.time < 250;
      clearMasks(state);
      waiting.delete(section);
      if (animate) {
        section.classList.add('is-in');
        function finish(event) {
          if (event.animationName !== 'section-rise-in' || event.target !== section.firstElementChild.lastElementChild) return;
          section.classList.remove('is-in');
          section.removeEventListener('animationend', finish);
          section.removeEventListener('animationcancel', finish);
        }
        section.addEventListener('animationend', finish);
        section.addEventListener('animationcancel', finish);
      }
      io.unobserve(section);
    });
    if (!waiting.size) clearInterval(timer);
  }, { threshold: 0.22 });
  enable();
  mq.addEventListener('change', enable);
  document.addEventListener('visibilitychange', enable);
  secs.forEach(function (s) { io.observe(s); });
})();
