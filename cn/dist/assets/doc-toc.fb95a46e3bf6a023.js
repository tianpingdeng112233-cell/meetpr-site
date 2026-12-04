/* 协议页左侧目录：读到哪一节，目录里那一节高亮 */
(function () {
  var links = [].slice.call(document.querySelectorAll('.doc__toc a'));
  var hs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  if (!links.length) return;
  var ticking = false;
  function mark() {
    ticking = false;
    var cur = 0;
    hs.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < innerHeight * 0.3) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('is-on', i === cur); });
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
})();
