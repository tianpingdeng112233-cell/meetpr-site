/* 首屏背景：把真实教练网页的各个状态（原样抓下来的界面）用镜头和动效编排成一段循环。全是演示数据。 */
(function () {
  var hero = document.querySelector('.hero'), stage = document.getElementById('stage'), fr = document.getElementById('app');
  if (!hero || !stage || !fr) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SW = 1200, CH = 400, view = null, visible = true;
  var F = 0.6;                                 // 整体速度系数：小于 1 更快。用来把一圈约 21 秒
  function T(ms) { return Math.round((ms || 0) * F); }
  function size() {
    SW = stage.clientWidth || 1200;
    CH = Math.max(190, Math.min(420, window.innerHeight - 470, SW * 0.62));
    hero.style.setProperty('--ch', CH + 'px');
    if (view) cam(view, 0);
  }
  // 镜头：把界面上的一块区域（界面坐标）放进标题上方的可见区，顶对齐、水平居中
  function cam(r, ms, ease) {
    view = r; var k = Math.min(SW / r.w, CH / r.h), tx = (SW - r.w * k) / 2 - r.x * k, ty = -r.y * k;
    ms = T(ms); fr.style.transition = ms ? 'transform ' + ms + 'ms ' + (ease || 'cubic-bezier(.5,0,.15,1)') : 'none';
    fr.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
    return sleep(ms || 0);
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function wait(ms) { await sleep(T(ms)); while (document.hidden || !visible) await sleep(300); }
  size(); window.addEventListener('resize', size);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible) boot();
  }).observe(hero);

  fr.addEventListener('load', function () {
    var doc = fr.contentDocument; if (!doc || !doc.getElementById('L-g1')) return;
    if ([].some.call(doc.querySelectorAll('link[rel="stylesheet"]'), function (link) { return !link.sheet; })) return;
    var L = {}, K = {};
    [].forEach.call(doc.querySelectorAll('.L'), function (l) { var n = l.id.slice(2); L[n] = l; K[n] = {}; [].forEach.call(l.querySelectorAll('[data-k]'), function (el) { K[n][el.getAttribute('data-k')] = el; }); });
    function restoreScroll(layer) {
      layer.querySelectorAll('[data-st],[data-sl]').forEach(function (el) {
        if (el.hasAttribute('data-sl')) el.scrollLeft = +el.dataset.sl;
        if (el.hasAttribute('data-st')) el.scrollTop = +el.dataset.st;
      });
    }
    // 已经入镜的层保留在原位置参与交叉淡入；还没用的层不参加布局。
    function prepare(layer) {
      if (layer.hidden) {
        // 构建时合并的相同周在这层首次入镜时还原，之后保留各层自己的状态。
        layer.querySelectorAll('template[data-week-copy]').forEach(function (slot) {
          var week = doc.querySelector('[data-week-source="' + slot.dataset.weekCopy + '"]').cloneNode(true);
          week.removeAttribute('data-week-source');
          slot.replaceWith(week);
        });
        layer.hidden = false;
        restoreScroll(layer);
        void layer.offsetWidth;
      }
      return layer;
    }
    var studentB = L.r0.querySelector('button.student-rail-row[aria-label^="学员 B"]');
    // 视频：把演示片段放回播放器
    var clip = '/assets/frontsquat-clip.72ccf41514d9358e.mp4';
    var vids = [].slice.call(doc.querySelectorAll('video'));
    var clipDL = '/assets/deadlift-clip.ee32881f2851dafe.mp4';
    vids.forEach(function (v) { var id = v.closest('.L').id; v.preload = 'none'; v.src = id === 'L-f1' ? clipDL : clip; v.muted = true; v.loop = true; v.playsInline = true; });
    // 聊天缩略图延迟加载，解码后消息高度才确定。
    [L.v1, L.c2].forEach(function (layer) {
      var thread = layer.querySelector('.chat-thread');
      thread.addEventListener('load', function () { thread.scrollTop = thread.scrollHeight; }, true);
    });
    var cur = doc.getElementById('cur');
    function rect(el) { return el.getBoundingClientRect(); }
    function find(root, rx, sel) { return [].filter.call(root.querySelectorAll(sel || '*'), function (e) { return rx.test(e.textContent.trim()); }).pop(); }
    function show(name, ms) { prepare(L[name]); ms = T(ms == null ? 400 : ms); Object.keys(L).forEach(function (k) { L[k].style.transition = 'opacity ' + ms + 'ms ease'; L[k].classList.toggle('on', k === name); }); return sleep(ms); }
    function move(x, y, ms) { ms = T(ms); cur.style.transitionDuration = ms + 'ms, 300ms'; cur.style.transform = 'translate(' + x + 'px,' + y + 'px)'; return sleep(ms); }
    function moveTo(el, fx, fy, ms) { var r = rect(el); return move(r.left + r.width * (fx == null ? 0.5 : fx), r.top + r.height * (fy == null ? 0.5 : fy), ms == null ? 550 : ms); }
    async function click(el) { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); if (el) { el.style.transition = 'transform .12s ease'; el.style.transform = 'scale(.95)'; setTimeout(function () { el.style.transform = ''; }, 160); } await wait(240); }
    async function type(el, text, per) { for (var i = 1; i <= text.length; i++) { if ('value' in el) el.value = text.slice(0, i); else el.textContent = text.slice(0, i); await wait(per || 80); } }

    var VAL = { sets: '3', reps: '3', rpe: '7', kg: '150' }, MSG = '肘再抬高一点，下一组保持这个重量。';
    // 1440 × 900 快照。避开舞台左右的羽化和下方标题前的渐隐区。
    var R = {
      full: { x: 0, y: -20, w: 1440, h: 1010 },
      wide0: { x: 0, y: -18, w: 1440, h: 500 },
      wide1: { x: 0, y: 125, w: 1150, h: 410 },
      drag: { x: 0, y: 132, w: 1280, h: 650 },
      corner: { x: 916, y: 5, w: 594, h: 205 },
      rail: { x: -56, y: 16, w: 745, h: 300 },
      grid: { x: 90, y: 116, w: 1250, h: 444 },
      feedback: { x: 583, y: 8, w: 905, h: 335 },
      map: { x: 365, y: 92, w: 1160, h: 712 },
      chat: { x: 675, y: 536, w: 855, h: 430 }
    };
    // 先看完整浮卡，再推近前三行的输入格，保留浮卡标题和左右边界。
    function dayCard(l) { return rect(prepare(l).querySelector('.block-cell.is-editing')); }
    function floatView(c) { return { x: 0, y: c.top - 90, w: 1440, h: (c.height + 110) * 1.28 }; }
    function typeView(c) { return { x: c.left - 100, y: c.top - 25, w: c.width + 200, h: 400 }; }
    var UP = [['kg1', '175'], ['rpe1', '8'], ['kg2', '122.5'], ['kg3', '155']], H1 = {};
    UP.forEach(function (u) { if (K.h1[u[0]]) H1[u[0]] = K.h1[u[0]].value; });

    function reset() {
      Object.keys(L).forEach(function (k) { L[k].classList.remove('on', 'top'); L[k].style.clipPath = ''; });
      if (K.e1.name) K.e1.name.value = '';
      Object.keys(VAL).forEach(function (k) { if (K.e3[k]) K.e3[k].value = ''; });
      K.v1.chat.value = ''; K.v1.send.disabled = true;
      UP.forEach(function (u) { if (K.h1[u[0]]) K.h1[u[0]].value = H1[u[0]]; });
      vids.forEach(function (v) { v.pause(); });
      cur.classList.remove('on');
    }

    async function run() {
      for (;;) {
        var t0 = Date.now();
        reset(); prepare(L.g1); L.g1.classList.add('on'); cam(R.full, 0); stage.classList.add('is-ready'); stage.classList.remove('seam');
        if (still) return;
        await wait(750);                                                  // 1 缩略开场 → 推近 → 往下滚
        await cam(R.wide0, 1300);
        await cam(R.wide1, 2000, 'cubic-bezier(.45,0,.55,1)');
        var lab = L.g1.querySelector('.block-cell[aria-label="W1 D1"]');
        await move(rect(lab).left + 260, rect(lab).top + 200, 0); cur.classList.add('on');
        await moveTo(lab, 0.5, 0.35, 650); await click();                  // 2 点开周一，加一个动作
        var c1 = dayCard(L.e1); show('e1', 280);
        await cam(floatView(c1), 800); await wait(1100);                  //   卡片出来的同时镜头拉远：看得到它浮在整份计划上
        cam(typeView(c1), 1700, 'cubic-bezier(.4,0,.3,1)');               //   再缓慢推近到看得清字
        await moveTo(K.e1.name, 0.18, 0.5, 420); await click();
        await type(K.e1.name, '相扑暂停', 95);
        await show('e2', 0); await wait(400);
        await moveTo(K.e2.option, 0.4, 0.5, 360); await click();
        await show('e3', 0);
        for (var k in VAL) { await moveTo(K.e3[k], 0.5, 0.5, 190); await type(K.e3[k], VAL[k], 65); await wait(60); }
        await wait(250);
        cam(R.drag, 1000); await show('g2', 400); await wait(300);       // 3 镜头拉远，往后几周拖动复制
        await moveTo(K.g2.handle, 0.5, 0.5, 500); await wait(100);
        var g3 = prepare(L.g3), hy = rect(K.g2.handle).top + 12;
        g3.style.transition = 'none'; g3.style.clipPath = 'inset(0 0 ' + (900 - hy) + 'px 0)'; g3.classList.add('top'); void g3.offsetWidth;
        g3.style.transition = 'clip-path ' + T(900) + 'ms cubic-bezier(.4,0,.3,1)'; g3.style.clipPath = 'inset(0 0 0 0)';
        await moveTo(g3.querySelector('.fill-preview'), 0.56, 0.67, 900); await wait(600);
        prepare(L.g4).classList.add('on'); L.g2.classList.remove('on'); g3.style.transition = 'opacity 300ms ease'; g3.classList.remove('top'); await wait(400);
        var w2 = K.g4.w2.closest('.block-cell');                                  // 4 复制完把第二周三个主项都调高，再发布
        await moveTo(w2, 0.5, 0.32, 600); await click();
        var c2 = dayCard(L.h1); show('h1', 260);
        await cam(floatView(c2), 750); await wait(850);
        cam(typeView(c2), 1400, 'cubic-bezier(.4,0,.3,1)');
        for (var i = 0; i < UP.length; i++) { var el = K.h1[UP[i][0]]; if (!el) continue; await moveTo(el, 0.5, 0.5, i ? 280 : 420); await type(el, UP[i][1], 80); await wait(100); }
        await wait(300);
        show('h2', 300); await cam(R.corner, 950);                        // 5 镜头移到右上角并放大，点「更新计划」
        var btn = find(L.h2, /^更新计划$/, 'button'); await moveTo(btn, 0.5, 0.55, 450); await click(btn);
        await show('g5', 0); await wait(550);
        await show('r0', 0); await cam(R.rail, 950);                      // 点收起栏中的学员 B 头像
        await moveTo(studentB, 0.5, 0.5, 650); await wait(300); await click(studentB);
        await show('a1', 400);                                             // 6 同行的实际记录已经可见
        await cam(R.grid, 1350); await wait(1150);
        await show('a2', 0); await cam(R.feedback, 850);
        var fb = K.a2.fb;                                                  // 7 点「反馈」
        await moveTo(fb, 0.5, 0.5, 450); await click(fb);
        vids.forEach(function (v) { v.currentTime = 0; v.play().catch(function () {}); });
        [L.v1, L.c2].forEach(function (layer) {
          var thread = prepare(layer).querySelector('.chat-thread');
          thread.scrollTop = thread.scrollHeight;
        });
        show('f1', 350); await cam(R.map, 950); await wait(400);
        await moveTo(K.f1.q2, 0.4, 0.5, 450); await click(K.f1.q2);       // 8 在当天的列表里切到另一条视频，计划里点亮的行跟着换
        await show('v1', 250); await wait(350);
        var hl = rect(K.v1.hl); await move(hl.left + 10, hl.top + hl.height * 0.35, 320); await move(hl.right - 24, hl.top + hl.height * 0.65, 550);
        await wait(250);
        cam(R.chat, 850);                                                 // 9 到右下角聊天框写反馈并发送
        await moveTo(K.v1.chat, 0.3, 0.4, 700); await wait(150); await click();
        await type(K.v1.chat, MSG, 42); K.v1.send.disabled = false; await wait(150);
        await moveTo(K.v1.send, 0.5, 0.5, 300); await click(K.v1.send);
        await show('c2', 250); await wait(1150);
        stage.classList.add('seam'); await wait(400);
        window.__loopMs = Date.now() - t0;
      }
    }
    // 海报交给已经不透明的第一镜，之后继续使用原分镜的交叉淡入。
    L.g1.style.transition = 'none';
    window.__heroLoopStart = Date.now();
    run();
  });
  // 12/04：手机宽度不跑这段动画（背后换成一张整屏缩略图，见 site.css 末尾），也就不用把界面快照塞进 iframe；转到宽屏时再补上
  var mq = window.matchMedia('(max-width:767px)'), booted = false;
  var thumb = stage.querySelector('.stage__thumb'), posterPainted = false;
  function boot() {
    if (!posterPainted || booted || mq.matches || !visible) return;
    booted = true;
    fr.src = '/assets/app-doc.917f2d13b660317e.html';
  }
  function afterPoster() {
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      posterPainted = true;
      boot();
    }); });
  }
  if (thumb.decode) Promise.race([thumb.decode(), sleep(400)]).then(afterPoster, afterPoster);
  else afterPoster();
  if (mq.addEventListener) mq.addEventListener('change', boot);
})();
