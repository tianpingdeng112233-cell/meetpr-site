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
    function restoreScroll(layer) { [].forEach.call(layer.querySelectorAll('[data-st],[data-sl]'), function (el) { if (el.hasAttribute('data-sl')) el.scrollLeft = +el.getAttribute('data-sl'); if (el.hasAttribute('data-st')) el.scrollTop = +el.getAttribute('data-st'); });
      // 12/04：展开的那天现在是贴左的浮层，不需要横向滚动；快照里记的是旧布局往右滚的位置，这里归零
      var scroller = layer.querySelector('.scroller');
      if (scroller && layer.querySelector('.block-cell.is-editing')) scroller.scrollLeft = 0;
    }
    // 已经入镜的层保留在原位置参与交叉淡入；还没用的层不参加布局。
    function prepare(layer) {
      if (layer.hidden) {
        layer.hidden = false;
        restoreScroll(layer);
        void layer.offsetWidth;
      }
      return layer;
    }
    // 学生名字统一显示成「学员 A / B / …」
    var NAMES = { '许诺': 'A', '陈屿': 'B', '林可': 'C', '沈一舟': 'D', '唐蔚': 'E', '顾晨': 'F' }, re = /许诺|陈屿|林可|沈一舟|唐蔚|顾晨/g;
    var tw = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) {
      if (!re.test(n.nodeValue)) continue; re.lastIndex = 0;
      var prev = n.parentNode.previousElementSibling, bare = prev && prev.textContent.trim() === '学员' && NAMES[n.nodeValue.trim()];
      n.nodeValue = bare ? NAMES[n.nodeValue.trim()] : n.nodeValue.replace(re, function (m) { return '学员 ' + NAMES[m]; });
    }
    // 视频：把真实的深蹲片段放回播放器
    var clip = '/assets/frontsquat-clip.72ccf41514d9358e.mp4';
    var vids = [].slice.call(doc.querySelectorAll('video'));
    var clipDL = '/assets/deadlift-clip.ee32881f2851dafe.mp4';
    vids.forEach(function (v) { var id = v.closest('.L').id; v.preload = 'none'; v.src = id === 'L-f1' ? clipDL : clip; v.muted = true; v.loop = true; v.playsInline = true; });
    // 聊天记录滚到最新一条
    function chatBottom() { ['v1', 'c2'].forEach(function (k) { if (L[k]) [].forEach.call(L[k].querySelectorAll('*'), function (e) { if (e.scrollHeight > e.clientHeight + 20 && e.getBoundingClientRect().left > 1000 && /auto|scroll/.test(doc.defaultView.getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight; }); }); }
    var cur = doc.getElementById('cur');
    function rect(el) { return el.getBoundingClientRect(); }
    function find(root, rx, sel) { return [].filter.call(root.querySelectorAll(sel || '*'), function (e) { return rx.test(e.textContent.trim()); }).pop(); }
    function show(name, ms) { prepare(L[name]); ms = T(ms == null ? 400 : ms); Object.keys(L).forEach(function (k) { L[k].style.transition = 'opacity ' + ms + 'ms ease'; L[k].classList.toggle('on', k === name); }); return sleep(ms); }
    function move(x, y, ms) { ms = T(ms); cur.style.transitionDuration = ms + 'ms, 300ms'; cur.style.transform = 'translate(' + x + 'px,' + y + 'px)'; return sleep(ms); }
    function moveTo(el, fx, fy, ms) { var r = rect(el); return move(r.left + r.width * (fx == null ? 0.5 : fx), r.top + r.height * (fy == null ? 0.5 : fy), ms == null ? 550 : ms); }
    async function click(el) { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); if (el) { el.style.transition = 'transform .12s ease'; el.style.transform = 'scale(.95)'; setTimeout(function () { el.style.transform = ''; }, 160); } await wait(240); }
    async function type(el, text, per) { for (var i = 1; i <= text.length; i++) { if ('value' in el) el.value = text.slice(0, i); else el.textContent = text.slice(0, i); await wait(per || 80); } }

    var VAL = { sets: '3', reps: '3', rpe: '7', kg: '150' }, MSG = '肘再抬高一点，下一组保持这个重量。';
    // 抓快照时鼠标悬停带出来的提示条，隐藏
    [].forEach.call(doc.querySelectorAll('.L *'), function (e) { if (e.children.length === 0 && /该日含学员已打卡/.test(e.textContent)) { var t = e; while (t.parentElement && !t.parentElement.classList.contains('L') && t.parentElement.textContent.trim() === e.textContent.trim()) t = t.parentElement; t.style.display = 'none'; } });
    var vr = (L.v1.querySelector('video') && L.v1.querySelector('video').getAttribute('data-video') || '680,110,380,640').split(',').map(Number);
    var R = {
      full: { x: 0, y: -20, w: 1440, h: 1010 },                   // 整个界面的缩略画面
      wide0: { x: 0, y: 40, w: 1440, h: 480 }, wide1: { x: 0, y: 236, w: 1440, h: 480 },
      day: { x: 30, y: 150, w: 1230, h: 410 }, row: { x: 40, y: 300, w: 1190, h: 404 },   // 两侧有羽化，取景要比表格宽一圈
      drag: { x: 0, y: 150, w: 1440, h: 640 },                    // 拉远到第一、第二周同框
      corner: { x: 900, y: 28, w: 540, h: 180 },
      rail: { x: 0, y: 30, w: 1020, h: 430 },
      grid: { x: 0, y: 40, w: 1440, h: 480 },
      map: { x: 440, y: 88, w: 1000, h: 350 },                    // 按 David 的截图取景：点亮的那一行、视频、右侧待看列表同框
      chat: null,
      queue: null
    };
    // 12/04 David：单日点开后镜头要拉远，看得到这张卡片浮在整份计划上面；之后推近打字时也留着卡片的上边和左右两边
    function dayCard(l) { return rect(prepare(l).querySelector('.block-cell.is-editing')); }
    function floatView(c) { var y = Math.min(c.top - 130, 60); return { x: 0, y: y, w: 1440, h: Math.min(c.bottom + 90, 900) - y }; }
    function typeView(c) { return { x: 0, y: c.top - 24, w: 1440, h: 494 }; }
    var a1Switch = K.a1.switch ? K.a1.switch.outerHTML : '';
    var UP = [['kg1', '175'], ['rpe1', '8'], ['kg2', '122.5'], ['kg3', '155']], H1 = {};
    UP.forEach(function (u) { if (K.h1[u[0]]) H1[u[0]] = K.h1[u[0]].value; });

    function reset() {
      Object.keys(L).forEach(function (k) { L[k].classList.remove('on', 'top'); L[k].style.clipPath = ''; });
      if (K.e1.name) K.e1.name.value = '';
      Object.keys(VAL).forEach(function (k) { if (K.e3[k]) K.e3[k].value = ''; });
      if (K.a1.switch && a1Switch) { K.a1.switch.outerHTML = a1Switch; K.a1.switch = L.a1.querySelector('[data-k="switch"]'); }
      if (K.v1.chat) K.v1.chat.value = '';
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
        var lab = find(L.g1, /^D1 · 11\/30/); if (!lab) return;
        await move(rect(lab).left + 260, rect(lab).top + 200, 0); cur.classList.add('on');
        await moveTo(lab, 0.5, 0.5, 650); await click();                  // 2 点开周一，加一个动作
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
        await move(rect(K.g2.handle).left - 90, 640, 900); await wait(400);
        prepare(L.g4).classList.add('on'); L.g2.classList.remove('on'); g3.style.transition = 'opacity 300ms ease'; g3.classList.remove('top'); await wait(400);
        var w2 = K.g4.w2, wr = rect(w2);                                  // 4 复制完把第二周三个主项都调高，再发布
        await moveTo(w2, 0.5, 0.5, 600); await click();
        var c2 = dayCard(L.h1); show('h1', 260);
        await cam(floatView(c2), 750); await wait(850);
        cam(typeView(c2), 1400, 'cubic-bezier(.4,0,.3,1)');
        for (var i = 0; i < UP.length; i++) { var el = K.h1[UP[i][0]]; if (!el) continue; await moveTo(el, 0.5, 0.5, i ? 280 : 420); await type(el, UP[i][1], 80); await wait(100); }
        await wait(300);
        show('h2', 300); await cam(R.corner, 950);                        // 5 镜头移到右上角并放大，点「更新计划」
        var btn = find(L.h2, /^更新计划$/, 'button'); await moveTo(btn, 0.5, 0.55, 450); await click(btn);
        await show('g5', 0); await wait(550);
        await show('r0', 0); await cam(R.rail, 800);                      // 5 镜头移到左侧，展开学员栏，换一位学员
        await moveTo(K.r0.railbtn, 0.5, 0.5, 450);
        await show('r1', 250); await wait(280);
        await moveTo(K.r1.pick, 0.35, 0.5, 450); await click(K.r1.pick);
        show('a1', 400); cam(R.grid, 900); await wait(520);
        await moveTo(K.a1.switch, 0.78, 0.5, 500); await click(K.a1.switch);   // 6 打开「显示实际」
        if (K.a2.switch) { K.a1.switch.outerHTML = K.a2.switch.outerHTML; K.a1.switch = L.a1.querySelector('[data-k="switch"]'); }
        await wait(200);
        var a2 = prepare(L.a2); a2.style.transition = 'none'; a2.style.clipPath = 'inset(0 100% 0 0)'; a2.classList.add('top'); void a2.offsetWidth;
        a2.style.transition = 'clip-path ' + T(1000) + 'ms cubic-bezier(.45,0,.2,1)'; a2.style.clipPath = 'inset(0 0 0 0)';   //   实际记录从左到右扫出来
        await wait(1000); L.a2.classList.add('on'); L.a1.classList.remove('on'); a2.classList.remove('top'); await wait(250);
        var fb = K.a2.fb || find(L.a2, /^反馈/, 'button');                // 7 点「反馈」：计划里点亮的那一行、视频、当天的视频列表同框
        await moveTo(fb, 0.5, 0.5, 450); await click(fb);
        vids.forEach(function (v) { v.currentTime = 0; v.play().catch(function () {}); });
        prepare(L.v1); prepare(L.c2);
        Object.values(L).forEach(function (layer) { if (!layer.hidden) restoreScroll(layer); });
        chatBottom();
        var chatBottomY = K.v1.chat ? rect(K.v1.chat).bottom : 860;
        R.chat = { x: vr[0] - 60, y: chatBottomY + 56 - 470, w: 1500 - vr[0], h: 470 };
        show('f1', 350); await cam(R.map, 950); await wait(400);
        await moveTo(K.f1.q2, 0.4, 0.5, 450); await click(K.f1.q2);       // 8 在当天的列表里切到另一条视频，计划里点亮的行跟着换
        await show('v1', 250); await wait(350);
        var hl = rect(K.v1.hl); await move(hl.left + 10, hl.top + hl.height * 0.35, 320); await move(hl.right - 24, hl.top + hl.height * 0.65, 550);
        await wait(250);
        cam(R.chat, 850);                                                 // 9 到右下角聊天框写反馈并发送
        await moveTo(K.v1.chat, 0.3, 0.4, 700); await wait(150); await click();
        await type(K.v1.chat, MSG, 42); await wait(150);
        await moveTo(K.v1.send, 0.5, 0.5, 300); await click(K.v1.send);
        await show('c2', 250); await wait(700);
        stage.classList.add('seam'); await wait(400);
        window.__loopMs = Date.now() - t0;
      }
    }
    // 海报交给已经不透明的第一镜，之后继续使用原分镜的交叉淡入。
    L.g1.style.transition = 'none';
    window.__heroLoopStart = Date.now();
    run();
  });
  // 12/04：手机宽度不跑这段动画（背后换成一张整屏缩略图，见 site.css 末尾），也就不用把 4MB 多的界面快照塞进 iframe；转到宽屏时再补上
  var mq = window.matchMedia('(max-width:767px)'), booted = false;
  var thumb = stage.querySelector('.stage__thumb'), posterPainted = false;
  function boot() {
    if (!posterPainted || booted || mq.matches || !visible) return;
    booted = true;
    fr.src = '/assets/app-doc.39bad47e1ced210a.html';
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
