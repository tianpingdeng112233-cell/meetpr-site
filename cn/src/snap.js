/* 一屏一节（12/03 David）：电脑宽度下每一节占满一屏，滚动时吸附到节的顶上；内容比一屏高的节，整块等比缩小到刚好放下。
   每一节第一次滚进来时，里面的几块内容依次浮上来。窗口太窄或太矮（平板、手机）不启用，照常滚动。 */
(function () {
  var mq = window.matchMedia('(min-width:1024px) and (min-height:640px)'), root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var secs = [].slice.call(document.querySelectorAll('main > section')), foot = document.querySelector('.foot');
  function fit() {
    var on = mq.matches; root.classList.toggle('snap', on);
    if (foot) root.style.setProperty('--foot-h', foot.offsetHeight + 'px');
    secs.forEach(function (s) {
      var w = s.querySelector('.wrap'); if (!w || w.parentElement !== s) return;
      w.style.zoom = ''; if (!on) return;
      for (var i = 0; i < 2; i++) {                                       // 缩小后可用宽度变了，再量一次
        var cs = getComputedStyle(s), avail = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), z = parseFloat(w.style.zoom) || 1, need = w.offsetHeight;
        if (need * z > avail + 1) w.style.zoom = Math.max(0.6, avail / need).toFixed(3);
      }
    });
  }
  var t; function refit() { clearTimeout(t); t = setTimeout(fit, 120); }
  fit(); addEventListener('resize', refit); addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  if (still || !('IntersectionObserver' in window)) return;
  root.classList.add('anim');
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: 0.22 });
  secs.forEach(function (s) { io.observe(s); });
})();
