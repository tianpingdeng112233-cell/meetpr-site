/* 学员端 App 演示：真实界面的各个状态（iOS 演示包截图，全是演示数据）叠在手机屏幕里一块 390×844 的画布上，
   由这段脚本编排镜头、状态之间的过渡和点按。
   镜头只推拉整台手机：不放大时是完整的一台，放大时连外框一起放大，被舞台上下裁掉。
   分镜见 SC，取景见 V_*（屏幕上要看清的那一段的上下边，pt），改时间只改各镜里的 w(毫秒)。 */
(function () {
  var root = document.getElementById('appAnim'); if (!root) return;
  var stage = root.querySelector('.aa__stage'), phone = root.querySelector('.aa__phone'), scr = root.querySelector('.aa__screen'), world = root.querySelector('.aa__world');
  var btns = [].slice.call(root.querySelectorAll('.aa__steps button'));
  if (!stage || !phone || !scr || !world) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('aa--still'); return; }   // 停在第一帧

  // 小补丁的位置（pt）：x, y, 宽, 高；E1RM 曲线每个节点的 x, y, 日期, 数值。由 tools/prep.py 算出，build.py 回填
  /*P*/var P = {"k1h":[112,262,92,22],"k1f":[94,414,78,30],"k2h":[112,262,92,22],"k2f":[94,414,78,30],"k3h":[112,262,92,22],"k3f":[94,414,78,30],"k4h":[112,262,92,22],"k4f":[94,414,78,30],"k5h":[112,262,92,22],"k5f":[94,414,78,30],"rbh":[230,206,98,22],"rbf":[256,358,56,30],"rbc":[172,496,86,52],"up":[328,340,30,22],"hp":[12,688,366,68],"hf":[12,688,366,68],"fbh":[149,208,49,18],"fb2":[87,388,97,20],"fb3":[87,432,97,20],"fb4":[87,476,97,17],"nfh":[115,339,21,17],"nf1":[87,433,41,20],"nf2":[87,477,41,20],"nf3":[87,521,41,20],"e1clean":[46,338,328,114],"e1glow":[46,338,328,114]};/*P*/
  /*N*/var NODES = [[60.7,422.5,"11/04","556"],[82.0,417.7,"11/06","558"],[103.7,417.7,"11/08","558"],[113.3,410.2,"11/09","561"],[135.3,410.2,"11/11","561"],[156.7,410.2,"11/13","561"],[178.3,410.2,"11/15","561"],[188.7,403.8,"11/16","563.6"],[210.3,394.2,"11/18","567.6"],[231.7,386.5,"11/20","570.7"],[253.3,386.5,"11/22","570.7"],[263.0,379.5,"11/23","573.6"],[285.0,379.5,"11/25","573.6"],[306.3,372.5,"11/27","576.5"],[327.7,372.5,"11/29","576.5"],[338.7,372.5,"11/30","576.5"],[353.3,358.3,"12/02","582.3"]];/*N*/
  var VID = { bench: [30.33, 203.33, 329.34, 584.34], squat: [0, 75.33, 390, 693.34] };   // 两个页面里视频的位置
  var DUR = [2100, 5700, 4050, 9450, 6500, 6700];                                          // 每一镜多长，只用于下方进度线
  var EASE = 'cubic-bezier(.5,0,.15,1)', OUT = 'cubic-bezier(.2,.8,.2,1)', IN = 'cubic-bezier(.55,0,.9,.45)';
  var ZMAX = 2.4;
  var V_KB = [316, 812],      // 输入框那一行 + 整个键盘
      V_ROWS = [160, 480],    // 动作卡 + 记好的四组
      V_NEXT = [225, 560],    // 第二个动作展开后的那几组
      V_CHAT = [380, 612],    // 教练反馈那张卡
      V_FB = [560, 812],      // 反馈视频下半：数据角标、批注、进度条
      V_E1 = [215, 480];      // E1RM 数字和曲线
  var ZOOM = false;           // 12/02 David：官网上只要一台完整的手机，不推拉（取景表留着，改回 true 就恢复）
  var STOP = {}, k0 = 1, view = null, run = 0, visible = false, imgs = [], G = {}, vids = {}, playing = {}, dot, veil, tip, ring;

  var media = {
  "c1": "/assets/c1.c4d2383d954631aa.webp",
  "c2": "/assets/c2.66b68d9d56b17d6a.webp",
  "c3": "/assets/c3.e7595bac27279da4.webp",
  "c4": "/assets/c4.f1eb3c6201639e56.webp",
  "c5": "/assets/c5.5f1b7a4d544d72b7.webp",
  "chat": "/assets/chat.c8b03aa28d32a79a.webp",
  "clip-bench": "/assets/clip-bench.18596ee669dff460.mp4",
  "clip-squat": "/assets/clip-squat.e3138cc0c78f50be.mp4",
  "done": "/assets/done.d1b66d1e96224f67.webp",
  "e1clean": "/assets/e1clean.5fcffead1b5d5d88.webp",
  "e1glow": "/assets/e1glow.ec5d9f8e6b21d819.webp",
  "e1rm": "/assets/e1rm.4a0a3d7828c69fbc.webp",
  "exp": "/assets/exp.4da4dc2455baf15e.webp",
  "fb-m1": "/assets/fb-m1.cde346b980bb1395.webp",
  "fb-m2": "/assets/fb-m2.b2cc1b8872e68ae6.webp",
  "fb-start": "/assets/fb-start.617aa1d3768d345d.webp",
  "fb2": "/assets/fb2.7452e95f4a15ace4.webp",
  "fb3": "/assets/fb3.2d5fc1b4ca68eff5.webp",
  "fb4": "/assets/fb4.30778df12d04603c.webp",
  "fbh": "/assets/fbh.8efe967899f92ad0.webp",
  "fil": "/assets/fil.d427409c0474cdf5.webp",
  "growth": "/assets/growth.d34514322466b86c.webp",
  "hf": "/assets/hf.c0234e9a15144589.webp",
  "hp": "/assets/hp.42b4d6d80447308d.webp",
  "k1f": "/assets/k1f.3c2c093792454b94.webp",
  "k1h": "/assets/k1h.9ad07682f2f1d894.webp",
  "k2f": "/assets/k2f.5dcc623344cbe417.webp",
  "k2h": "/assets/k2h.f52d9d9af76be367.webp",
  "k3f": "/assets/k3f.c9110f06722baa5f.webp",
  "k3h": "/assets/k3h.5fe01a7aea44f3d0.webp",
  "k4f": "/assets/k4f.45de4b6d126850dd.webp",
  "k4h": "/assets/k4h.5fe01a7aea44f3d0.webp",
  "k5f": "/assets/k5f.569bff25171bfadd.webp",
  "k5h": "/assets/k5h.d33f9b9132d5840d.webp",
  "kb": "/assets/kb.d57edd8bc6a9756a.webp",
  "logged": "/assets/logged.ddf37f2c9f260d6e.webp",
  "nf": "/assets/nf.4eb6112e1c25fa40.webp",
  "nf1": "/assets/nf1.18831f273245b0b7.webp",
  "nf2": "/assets/nf2.18831f273245b0b7.webp",
  "nf3": "/assets/nf3.f83e576b3e45e16d.webp",
  "nfh": "/assets/nfh.26a1a34072fd8814.webp",
  "rbc": "/assets/rbc.aa0bd6166718972d.webp",
  "rbf": "/assets/rbf.94b88282116bd839.webp",
  "rbh": "/assets/rbh.fccf1f0f4f384a73.webp",
  "reward": "/assets/reward.325c2ee9ae1b62a1.webp",
  "rpe": "/assets/rpe.cc6cd1475f7cc0f6.webp",
  "today": "/assets/today.f01ffe3720410234.webp",
  "trim": "/assets/trim.77c20066a0fc3dfc.webp",
  "up": "/assets/up.6cd7001254fe7109.webp"
};
  function el(cls, css, parent) { var d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; (parent || world).appendChild(d); return d; }
  function group(css) { return el('aa-g', 'display:none;' + (css || '')); }
  function image(key, css, parent) { var im = new Image(); im.alt = ''; im.draggable = false; im.style.cssText = css; im.src = media[key]; parent.appendChild(im); imgs.push(im); return im; }
  // 一张整屏截图里的一块（键盘、状态栏、列表、底栏要分开动）。默认整行宽，x0/x1 可再裁左右
  function piece(key, y0, y1, parent, x0, x1) {
    x0 = x0 || 0; x1 = x1 || 390;
    var d = el('aa-p', 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + (x1 - x0) + 'px;height:' + (y1 - y0) + 'px', parent);
    d.x0 = x0; d.y0 = y0; image(key, 'left:' + (-x0) + 'px;top:' + (-y0) + 'px', d); return d;
  }
  function patch(key, pc) { var m = P[key]; return image(key, 'left:' + (m[0] - pc.x0) + 'px;top:' + (m[1] - pc.y0) + 'px;width:' + m[2] + 'px;height:' + m[3] + 'px;opacity:0', pc); }
  // 训练页的一个状态：列表（g.L，会滚动）单独一层，底栏（g.B）、计时圆钮那一格、状态栏叠在上面不动。g.T 是列表的主体，补丁贴在它上面
  function train(key) {
    var g = group(); g.L = el('aa-s', '', g); g.T = piece(key, 47, 612, g.L); piece(key, 612, 679, g.L, 0, 297);
    g.B = piece(key, 679, 844, g); piece(key, 612, 691, g, 297, 390); piece(key, 0, 48, g); return g;
  }
  // 一行被填上时扫过的一道金色
  function hilite(g, key) { var h = el('aa-hl', 'top:' + (P[key][1] - 10 - 47) + 'px', g.T); h.style.left = '54px'; return h; }
  function video(key, r, parent) {
    var v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.className = 'aa-v';
    v.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + r[3] + 'px';
    v.src = media[key]; parent.appendChild(v); return v;
  }

  function build() {
    var i, p;
    G.today = group(); piece('today', 0, 844, G.today);
    // 展开后的训练页；tLow 是收起时下面那几个动作，展开时被推下去
    G.exp = train('exp'); G.tLow = piece('today', 380, 679, G.exp); G.exp.insertBefore(G.tLow, G.exp.B);
    G.lg = train('logged'); G.up = patch('up', G.lg.T);
    G.fb_ = ['fbh', 'fb2', 'fb3', 'fb4'].map(function (k) { return [patch(k, G.lg.T), k === 'fbh' ? null : hilite(G.lg, k)]; });
    G.kb = group(); G.kbT = piece('kb', 47, 516, G.kb); G.kbP = piece('kb', 515, 844, G.kb); piece('kb', 0, 48, G.kb);
    G.k = []; for (i = 1; i <= 5; i++) G.k.push([patch('k' + i + 'h', G.kbT), patch('k' + i + 'f', G.kbT)]);
    G.rp = group(); G.rpT = piece('rpe', 47, 458, G.rp); G.rpP = piece('rpe', 457, 844, G.rp); piece('rpe', 0, 48, G.rp);
    G.rb = [patch('rbh', G.rpT), patch('rbf', G.rpT), patch('rbc', G.rpP)];
    G.fil = train('fil'); G.c1 = train('c1');
    G.nf_ = ['nfh', 'nf1', 'nf2', 'nf3'].map(function (k) { return [patch(k, G.c1.T), k === 'nfh' ? null : hilite(G.c1, k)]; });
    G.nf = train('nf'); G.c2 = train('c2'); G.c3 = train('c3'); G.c4 = train('c4');
    G.c5 = train('c5'); G.hp = patch('hp', G.c5.B); G.hf = patch('hf', G.c5.B);
    G.done = group(); piece('done', 0, 844, G.done);
    G.reward = group(); piece('reward', 0, 844, G.reward);
    G.chat = group(); piece('chat', 0, 844, G.chat);
    G.growth = group(); piece('growth', 0, 844, G.growth);
    G.e1 = group(); p = piece('e1rm', 0, 844, G.e1); G.glow = patch('e1glow', p); G.clean = patch('e1clean', p);
    ring = el('aa-ring', '', G.e1); tip = el('aa-tip', '', G.e1);
    G.trim = group(); piece('trim', 0, 844, G.trim); vids.bench = video('clip-bench', VID.bench, G.trim);
    G.fb = group('background:#000'); vids.squat = video('clip-squat', VID.squat, G.fb);
    G.fbS = image('fb-start', 'left:0;top:0;width:390px;height:844px', G.fb);
    G.fbM1 = image('fb-m1', 'left:0;top:0;width:390px;height:844px;opacity:0', G.fb);
    G.fbM2 = image('fb-m2', 'left:0;top:0;width:390px;height:844px;opacity:0', G.fb);
    G.all = [G.today, G.exp, G.lg, G.kb, G.rp, G.fil, G.c1, G.nf, G.c2, G.c3, G.c4, G.c5, G.done, G.reward, G.chat, G.growth, G.e1, G.trim, G.fb];
    G.lists = [G.exp, G.lg, G.fil, G.c1, G.nf, G.c2, G.c3, G.c4, G.c5];
    veil = el('aa-veil'); dot = el('aa-dot');
  }

  function set(e, css) { e.style.transition = 'none'; for (var k in css) e.style[k] = css[k]; }
  function to(e, css, ms, ease) {
    void e.offsetWidth; ease = ease || EASE;
    e.style.transition = 'transform ' + ms + 'ms ' + ease + ',opacity ' + ms + 'ms linear,clip-path ' + ms + 'ms ' + ease;
    for (var k in css) e.style[k] = css[k];
  }
  function show(g, css) { g.style.display = 'block'; g.style.zIndex = ''; g.style.clipPath = ''; set(g, css || { opacity: 1, transform: 'none' }); }
  function hide(g) { g.style.display = 'none'; }
  // 提前把下一个要出场的画面铺好：只露出左上角 1pt（正好在屏幕圆角外面，看不见），图片会先解码好，出场那一刻不掉帧
  function warm() { for (var i = 0; i < arguments.length; i++) { var g = arguments[i]; if (g.style.display === 'none') { g.style.display = 'block'; g.style.zIndex = 40; g.style.clipPath = 'inset(0 389px 843px 0)'; set(g, { opacity: 1, transform: 'none' }); } } }
  // 列表滚一下接到下一个状态：b 的内容比 a 低 d（pt，负数是高）。两层一起动，画面上只是列表滚了 d
  function scroll(a, b, d, ms) {
    show(b); set(b.L, { transform: 'translateY(' + (-d) + 'px)' });
    to(a.L, { transform: 'translateY(' + d + 'px)' }, ms); to(b.L, { transform: 'none' }, ms);
  }
  // 一组数被填上：补丁直接换上，同时扫过一道金色
  function fill(pair) { set(pair[0], { opacity: 1 }); if (pair[1]) { set(pair[1], { opacity: 1 }); to(pair[1], { opacity: 0 }, 520); } }
  // 镜头：v 是屏幕上要看清的一段 [上边, 下边]（pt），不传就是完整的一台手机。只做缩放和上下移动，手机始终左右居中
  function cam(v, ms, ease) {
    view = v; var sw = stage.clientWidth, sh = stage.clientHeight, pw = phone.offsetWidth, ph = phone.offsetHeight, Z = 1, ty = 0;
    if (v && ZOOM) {
      Z = Math.max(1, Math.min(ZMAX, sh / ((v[1] - v[0]) * k0), sw * 0.97 / pw));       // 外框左右始终留在舞台里
      ty = -((v[0] + v[1]) / 2 - 422) * k0 * Z;
      var lim = ph * Z / 2 - sh / 2 + (sh - ph) / 2; ty = lim > 0 ? Math.max(-lim, Math.min(lim, ty)) : 0;
    }
    phone.style.transition = ms ? 'transform ' + ms + 'ms ' + (ease || EASE) : 'none';
    phone.style.transform = 'translate(-50%,-50%) translateY(' + ty.toFixed(1) + 'px) scale(' + Z.toFixed(4) + ')';
  }
  function fit() { k0 = scr.clientHeight / 844; world.style.transform = 'scale(' + k0.toFixed(5) + ')'; cam(view, 0); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function W(ms, my) {
    await sleep(ms);
    while ((document.hidden || !visible) && my === run) await sleep(250);   // 不在视野里就停着
    if (my !== run) throw STOP;
  }
  // 点一下：指尖出现并按下，抬起时带一圈涟漪。返回时正好是「按下去」的那一刻；hold 是按住期间要做的事
  async function tap(w, x, y, light, hold) {
    dot.className = 'aa-dot' + (light ? ' light' : ''); dot.style.left = x + 'px'; dot.style.top = y + 'px';
    void dot.offsetWidth; dot.classList.add('down');
    await w(190);
    if (hold) { await hold(); }
    dot.classList.remove('down'); dot.classList.add('up');
  }
  function vplay(n, t) { var v = vids[n]; playing[n] = true; try { v.currentTime = t || 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function vstop(n, t) { var v = vids[n]; playing[n] = false; v.pause(); if (t != null) { try { v.currentTime = t; } catch (e) {} } }
  function step(i) {
    btns.forEach(function (b) { b.classList.remove('on'); });
    if (!btns[i]) return;
    void btns[i].offsetWidth; btns[i].style.setProperty('--d', DUR[i] + 'ms'); btns[i].classList.add('on');
  }
  // 曲线画到第 i 个节点：底图收到这里，圆环和日期牌跟过来
  function node(i, ms) {
    var n = NODES[i], m = P.e1clean, cut = Math.min(100, (n[0] - m[0] + 6) / m[2] * 100), last = i === NODES.length - 1;
    to(G.clean, { clipPath: 'inset(0 0 0 ' + (last ? 100 : cut).toFixed(2) + '%)' }, ms, 'linear');
    tip.innerHTML = '<i>' + n[2] + '</i>' + n[3] + '<span>kg</span>';
    var css = { opacity: 1, transform: 'translate(' + Math.max(70, Math.min(320, n[0])) + 'px,' + (n[1] - 10) + 'px) translate(-50%,-100%)' };
    if (i) { to(tip, css, ms, 'linear'); to(ring, { opacity: 1, transform: 'translate(' + n[0] + 'px,' + n[1] + 'px)' }, ms, 'linear'); }
    else { set(tip, css); set(ring, { opacity: 1, transform: 'translate(' + n[0] + 'px,' + n[1] + 'px)' }); }
  }

  // 每一镜开头的画面。自然播放到这里时画面本来就是这样，点下方的词跳过来时靠它摆好
  function reset(i) {
    G.all.forEach(hide); dot.className = 'aa-dot'; set(veil, { opacity: 0 });
    G.lists.forEach(function (g) { set(g.L, { transform: 'none' }); });
    [G.kbT, G.kbP, G.rpT, G.rpP].forEach(function (e) { set(e, { transform: 'none', opacity: 1 }); });
    set(G.tLow, { transform: 'none', opacity: 0 });
    G.k.forEach(function (p) { set(p[0], { opacity: 0 }); set(p[1], { opacity: 0 }); });
    G.rb.forEach(function (p) { set(p, { opacity: 0 }); });
    G.fb_.concat(G.nf_).forEach(function (p) { set(p[0], { opacity: 0 }); if (p[1]) set(p[1], { opacity: 0 }); });
    set(G.up, { opacity: i === 3 ? 1 : 0 }); set(G.hp, { opacity: 0 }); set(G.hf, { opacity: 0, clipPath: 'inset(0 100% 0 0)' });
    set(G.glow, { opacity: 1 }); set(G.clean, { opacity: 1, clipPath: 'inset(0 0 0 0)' }); set(tip, { opacity: 0 }); set(ring, { opacity: 0 });
    set(G.fbS, { opacity: i === 5 ? 0 : 1 }); set(G.fbM1, { opacity: 0 }); set(G.fbM2, { opacity: i === 5 ? 1 : 0 });
    vstop('bench', 0); vstop('squat', i === 5 ? 1.85 : 0);
    if (i === 0) { show(G.today); cam(null, 0); }
    if (i === 1) { show(G.exp); cam(null, 0); }
    if (i === 2 || i === 3) { show(G.lg); cam(V_ROWS, 0); }
    if (i === 4) { show(G.done); cam(null, 0); }
    if (i === 5) { show(G.chat); show(G.fb); cam(null, 0); }
  }

  var SC = [
    // 0 今天：打开就是今天要练的。点第一个动作，卡片展开，下面的动作被推下去
    async function (w, t) {
      warm(G.exp);
      await w(1150);
      await t(180, 346);
      show(G.exp); set(G.tLow, { opacity: 1, transform: 'none' }); hide(G.today);
      to(G.tLow, { transform: 'translateY(330px)' }, 380, OUT);
      await w(420); set(G.tLow, { opacity: 0 });
      await w(330);
    },
    // 1 记一组：点重量，列表上滚、键盘升起，逐键输入；点 RPE 键选 8.5；收起键盘，看记好的这一组
    async function (w, t) {
      var keys = [[57, 582], [57, 582], [57, 702], [57, 762], [145, 643]], i;      // 1 1 7 . 5
      warm(G.kb);
      await w(260);
      await t(150, 497);
      show(G.kb); set(G.kbT, { transform: 'translateY(91px)' }); set(G.kbP, { transform: 'translateY(330px)' });
      to(G.exp.L, { transform: 'translateY(-91px)' }, 400); to(G.kbT, { transform: 'none' }, 400); to(G.kbP, { transform: 'none' }, 420, OUT);
      cam(V_KB, 800);
      await w(840); hide(G.exp); warm(G.rp);
      for (i = 0; i < 5; i++) {
        await t(keys[i][0], keys[i][1]);
        if (i) { set(G.k[i - 1][0], { opacity: 0 }); set(G.k[i - 1][1], { opacity: 0 }); }
        set(G.k[i][0], { opacity: 1 }); set(G.k[i][1], { opacity: 1 });
        await w(90);
      }
      await w(240);
      await t(327, 762);                                                            // 键盘上的 RPE 键：列表再上滚一点，多出一排 RPE
      show(G.rp); set(G.rpT, { transform: 'translateY(56px)' }); set(G.rpP, { opacity: 0 });
      to(G.kbT, { transform: 'translateY(-56px)' }, 320); to(G.rpT, { transform: 'none' }, 320); to(G.rpP, { opacity: 1 }, 130);
      await w(520); hide(G.kb); warm(G.lg);
      await t(231, 522);                                                            // 8.5
      G.rb.forEach(function (p) { set(p, { opacity: 1 }); });
      await w(440);
      await t(349, 431);                                                            // 收起键盘
      show(G.lg); set(G.rpT, { opacity: 0 });
      to(G.rpP, { transform: 'translateY(390px)' }, 400, IN); cam(V_ROWS, 760);
      await w(800); hide(G.rp);
      await w(380);
    },
    // 2 传视频：点这一组的摄像机，剪视频页从底部盖上来；上传后回到列表，图标变绿
    async function (w, t) {
      warm(G.trim);
      await w(260);
      await t(342, 351);
      show(G.trim, { transform: 'translateY(844px)', opacity: 1 }); vplay('bench', 0);
      to(G.trim, { transform: 'none' }, 480, OUT); cam(null, 660);
      await w(1900);
      await t(359, 70);                                                             // 上传
      to(G.trim, { transform: 'translateY(844px)' }, 420, IN); cam(V_ROWS, 700);
      await w(720); hide(G.trim); vstop('bench', 0);
      set(G.up, { opacity: 1 });
      await w(800);
    },
    // 3 练完：其余各组依次填上；五个动作一个个打勾（打勾的收起，下一个展开）；最后长按「完成今日训练」
    async function (w, t) {
      var i, checks = [[G.c2, 287], [G.c3, 362], [G.c4, 437]];
      warm(G.fil, G.c1);
      await w(250);
      for (i = 0; i < 4; i++) { fill(G.fb_[i]); if (i) await w(140); }             // 竞技卧推第 2、3、4 组
      await w(320);
      scroll(G.lg, G.fil, 56, 380); await w(420); hide(G.lg);
      await t(351, 248);                                                            // 竞技卧推打勾
      show(G.c1); hide(G.fil); warm(G.nf, G.c2); cam(V_NEXT, 520);
      await w(620);
      for (i = 0; i < 4; i++) { fill(G.nf_[i]); if (i) await w(140); }             // 窄握卧推三组
      await w(340);
      scroll(G.c1, G.nf, -35.67, 420); cam(null, 660); await w(700); hide(G.c1); warm(G.c3, G.c4);
      for (i = 0; i < 3; i++) {                                                     // 窄握卧推、哑铃划船、绳索下压依次打勾
        await t(351, checks[i][1]);
        show(checks[i][0]); hide(i ? checks[i - 1][0] : G.nf); if (i === 1) warm(G.c5, G.reward);
        await w(270);
      }
      await t(351, 512);                                                            // 绳索面拉打勾：五个全绿，列表回到顶部
      show(G.c5); set(G.c5.L, { transform: 'translateY(-124px)' }); hide(G.c4); to(G.c5.L, { transform: 'none' }, 420);
      await w(640); warm(G.done);
      await t(195, 720, true, async function () {                                   // 长按，按钮从左到右填满
        set(G.hp, { opacity: 1 }); set(G.hf, { opacity: 1, clipPath: 'inset(0 100% 0 0)' });
        to(G.hf, { clipPath: 'inset(0 0% 0 0)' }, 1000, 'linear');
        await w(1050);
      });
      to(veil, { opacity: 1 }, 160); await w(180);                                  // 淡出列表，奖励页淡入
      show(G.reward); hide(G.c5); to(veil, { opacity: 0 }, 220);
      await w(1050);
      await t(195, 622);                                                            // 完成
      to(veil, { opacity: 1 }, 150); await w(170);
      show(G.done); hide(G.reward); to(veil, { opacity: 0 }, 220);
      await w(650);
    },
    // 4 看反馈：切到教练页，推近看文字反馈；点开带标注的视频，逐个点打点
    async function (w, t) {
      warm(G.chat);
      await w(220);
      await t(146, 788);
      show(G.chat); hide(G.done); warm(G.fb);
      await w(300);
      cam(V_CHAT, 800); await w(1250);
      await t(177, 525);
      show(G.fb, { transform: 'translateY(844px)', opacity: 1 }); vplay('squat', 0.25);
      to(G.fb, { transform: 'none' }, 480, OUT); cam(null, 640);
      await w(900);
      cam(V_FB, 700); await w(740);
      await t(152, 777, true);                                                      // 第一个打点：下蹲途中
      vstop('squat', 0.85); set(G.fbS, { opacity: 0 }); set(G.fbM1, { opacity: 1 });
      await w(800);
      await t(246, 777, true);                                                      // 第二个打点：刚从底部起来
      vstop('squat', 1.85); set(G.fbM1, { opacity: 0 }); set(G.fbM2, { opacity: 1 });
      await w(880);
      cam(null, 600); await w(620);
    },
    // 5 看成长：关掉视频，切到成长页，点开 E1RM 曲线，推近；曲线连同线下的光幕从左到右画出来，每到一个节点亮出日期
    async function (w, t) {
      var i;
      warm(G.growth);
      await w(120);
      await t(34, 72, true);
      to(G.fb, { transform: 'translateY(844px)' }, 420, IN);
      await w(480); hide(G.fb);
      await t(244, 788);
      show(G.growth); hide(G.chat); warm(G.e1);
      await w(520);
      await t(195, 178);
      show(G.e1, { transform: 'translateX(390px)', opacity: 1 });
      to(G.e1, { transform: 'none' }, 440, OUT); to(G.growth, { transform: 'translateX(-110px)' }, 440, OUT);
      await w(480); hide(G.growth);
      cam(V_E1, 800); await w(420);
      for (i = 0; i < NODES.length; i++) { node(i, 105); await w(118); }
      await w(850);
      cam(null, 600); await w(640);
      to(veil, { opacity: 1 }, 200); await w(220);                                  // 淡出到空白，再从第一镜开始
      hide(G.e1); show(G.today); to(veil, { opacity: 0 }, 260); await w(280);
    }
  ];

  async function play(from) {
    var my = ++run, w = function (ms) { return W(ms, my); }, t = function (x, y, light, hold) { return tap(w, x, y, light, hold); };
    try { for (var i = from; ; i = (i + 1) % SC.length) { reset(i); step(i); await SC[i](w, t); } }
    catch (e) { if (e !== STOP) throw e; }
  }

  var started = false;
  function start() {
    if (started) return; started = true;
    build();
    Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : null; })).then(function () {
      fit();
      if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage); else window.addEventListener('resize', fit);
      btns.forEach(function (b, i) { b.addEventListener('click', function () { play(i); }); });
      var poster = root.querySelector('.aa__poster');
      play(0); if (poster) poster.style.visibility = 'hidden';                      // 之后列表滚动露出的空隙是屏幕底色，不是首帧图
    });
  }
  function seen(on) {
    visible = on; root.classList.toggle('aa--paused', !on);
    for (var n in vids) { if (!on) vids[n].pause(); else if (playing[n]) { var p = vids[n].play(); if (p && p.catch) p.catch(function () {}); } }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) start(); }, { rootMargin: '800px 0px' }).observe(stage);   // 快滚到了再解码素材
    new IntersectionObserver(function (e) { seen(e[0].isIntersecting); }, { threshold: 0.2 }).observe(stage);
  } else { visible = true; start(); }
})();
