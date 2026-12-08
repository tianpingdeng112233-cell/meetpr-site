/* 卖点一「写计划」：复用首屏内嵌的那份真实教练网页（#appDoc 里的 e3、g5 两个状态）。12/03 David 嫌慢：所有等待、移动、镜头都乘 SP（0.5），一圈约 14 秒。
   顺序（上面四条文字按这个顺序排）：从表格导入（真实的导入弹窗快照 #importDoc）→ 设定强度 → 按周编排并发布 → 追踪进度。原来的说明：
   1 单日展开（W1·D1），几个主项依次换成 %、RIR、RPE 区间，和第一行的 RPE 并排，力量举常用的强度写法都在一天里；
   2 收起，第一周其余几天按天写上；3 后三周自动补齐，主项重量逐周加（渐进超负荷），加上去的那几格闪一下金色；4 点「发布给学员」；
   5 镜头左移露出导航，点「追」进追踪页（另一份快照 #trackDoc，1440×960），稍微拉远看全宽，e1RM 曲线照学员 App 的样子从左到右画出、节点逐个亮起，容量柱子长起来。
   镜头不动，只有计划表自己往下滚。各种强度在界面上的写法照网页端源码（DayColumn.tsx、BlockGrid.tsx 的 shorthand）。
   手机宽度不跑，显示静态裁图；系统开了减少动态效果时停在写满并发布后的样子。全是演示数据。 */
(function () {
  var shot = document.querySelector('.shot--plan'), live = shot && shot.querySelector('.shot__live');
  if (!shot || !live) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 768px)');
  var X0 = 88, Y0 = 42, VW = 1352;               // 取景：去掉最左两条导航和顶栏，从计划的抬头行开始
  var fr, visible = false, started = false;

  var SP = 0.5;                                    // 整体速度：所有时长乘这个数
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms * SP); }); }
  async function wait(ms) { await sleep(ms); while (document.hidden || !visible) await sleep(250); }
  function cam(x0, vw, ms) { X0 = x0; VW = vw; if (fr) { fr.style.transition = ms ? 'transform ' + Math.round(ms * SP) + 'ms cubic-bezier(.4,.1,.2,1)' : 'none'; fit(); } }
  function fit() { if (!fr) return; var k = live.clientWidth / VW; fr.style.transform = 'translate(' + (-X0 * k).toFixed(1) + 'px,' + (-Y0 * k).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')'; }

  function start() {
    if (started || !wide.matches) return; started = true;
    fr = document.createElement('iframe'); fr.tabIndex = -1; fr.title = 'MeetPR 教练网页演示：写计划并发布'; fr.setAttribute('aria-hidden', 'true');
    fr.addEventListener('load', setup);
    fr.src = '/assets/plan-doc.74dd6fb90d15499d.html';
    live.appendChild(fr); fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(live); else window.addEventListener('resize', fit);
  }

  async function fragment(url) {
    var response = await fetch(url);
    if (!response.ok) throw new Error('无法加载演示画面');
    return response.text();
  }

  async function setup() {
    var doc = fr.contentDocument, E = doc && doc.getElementById('L-e3'), G = doc && doc.getElementById('L-g5');
    if (!E || !G || [].some.call(doc.querySelectorAll('link[rel="stylesheet"]'), function (link) { return !link.sheet; })) return;
    var fragments;
    try {
      fragments = await Promise.all([fragment('/assets/track-snap.026336cc368690a8.html'), fragment('/assets/import-snap.bf7b8d6a45995574.html')]);
    } catch {
      shot.classList.add('shot--still');
      return;
    }
    var T = doc.createElement('div'), IM = doc.createElement('div');
    T.className = 'L'; T.id = 'L-tr'; T.innerHTML = fragments[0];
    IM.id = 'L-im'; IM.innerHTML = fragments[1];
    var styles = [T, IM].flatMap(function (layer) {
      return Array.from(layer.querySelectorAll('link[rel="stylesheet"]'), function (link) {
        return new Promise(function (resolve) {
          link.onload = function () { resolve(true); };
          link.onerror = function () { resolve(false); };
        });
      });
    });
    doc.body.insertBefore(T, doc.getElementById('cur'));
    doc.body.insertBefore(IM, doc.getElementById('cur'));
    if ((await Promise.all(styles)).includes(false)) return;
    var LS = [E, G, T];
    var st = doc.createElement('style');
    st.textContent = '.L{display:none;transition:none}.L.pa-on{display:block;opacity:1;z-index:2}.L.pa-top{display:block;opacity:0;z-index:3;transition:opacity .4s ease}.L.pa-top.pa-in{opacity:1}video{display:none}' +
      '.pa-b{transition:opacity .22s ease,transform .22s cubic-bezier(.2,.7,.2,1)}.pa-off{opacity:0;transform:translateY(5px)}' +
      '.pa-up{animation:pa-up 1.1s ease-out}@keyframes pa-up{0%,35%{background-color:#fde9b8;box-shadow:inset 0 0 0 1px #f5c96b}100%{}}' +
      '#cur{transition:transform .5s cubic-bezier(.4,.1,.2,1),opacity .3s ease}' +
      'html,body{height:960px!important}#L-tr{height:960px}' +
      '.tr-w{transition:clip-path ' + (1.5 * SP) + 's linear;clip-path:inset(-24px -24px -24px -24px)}.tr-w.tr-0{clip-path:inset(-24px 84.6% -24px -24px)}' +
      '.tr-w circle{transform-box:fill-box;transform-origin:center}.tr-w.tr-0 circle{transform:scale(0)}@keyframes tr-pop{0%{transform:scale(0)}60%{transform:scale(1.8)}100%{transform:scale(1)}}' +
      '.tr-bar{transform-box:fill-box;transform-origin:50% 100%;transition:transform .6s cubic-bezier(.2,.7,.2,1)}.tr-0 .tr-bar{transform:scaleY(0)}' +
      '.tr-v{transition:opacity .3s ease .35s}.tr-0 .tr-v{opacity:0}.tr-now,.tr-now *{transition:none!important}' +
      '#cur{z-index:999}#L-im{display:none}#L-im.on{display:block}#L-im [data-im]{display:none}#L-im[data-s="a"] [data-im="a"],#L-im[data-s="b"] [data-im="b"]{display:block}' +
      '#L-im .import-overlay{place-items:start center;padding-top:74px;background:rgba(246,247,249,.7);transition:opacity .22s ease}#L-im.out .import-overlay{opacity:0}#L-im .import-dialog{zoom:.8}#L-im[data-s="a"] .import-overlay{animation:pa-im .22s ease-out}@keyframes pa-im{from{opacity:0}}';
    doc.head.appendChild(st);
    function restore(L) { [].forEach.call(L.querySelectorAll('[data-st],[data-sl]'), function (el) { if (el.hasAttribute('data-sl')) el.scrollLeft = +el.getAttribute('data-sl'); if (el.hasAttribute('data-st')) el.scrollTop = +el.getAttribute('data-st'); }); }
    function only(L) { LS.forEach(function (x) { x.classList.toggle('pa-on', x === L); x.classList.remove('pa-top', 'pa-in'); }); restore(L); var s = L.querySelector('.scroller'); if (s) s.scrollLeft = 0; }
    LS.forEach(function (L) {
      // 学生名字和首屏一样显示成「学员 A」
      var tw = doc.createTreeWalker(L, NodeFilter.SHOW_TEXT), n;
      while ((n = tw.nextNode())) { if (n.nodeValue.trim() === '许诺') n.nodeValue = n.nodeValue.replace('许诺', 'A'); else if (/许诺/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/许诺/g, '学员 A'); }
      // 去掉抓快照时留下的选中框、拖动柄、提示条
      [].forEach.call(L.querySelectorAll('.is-selected,.row-sel,.plan-cell-selected'), function (e) { e.classList.remove('is-selected', 'row-sel', 'plan-cell-selected'); });
      [].forEach.call(L.querySelectorAll('.block-fill-handle'), function (e) { e.remove(); });
      [].forEach.call(L.querySelectorAll('*'), function (e) { if (e.children.length === 0 && /该日含学员已打卡/.test(e.textContent)) { var t = e; while (t.parentElement && !t.parentElement.classList.contains('L') && t.parentElement.textContent.trim() === e.textContent.trim()) t = t.parentElement; t.style.display = 'none'; } });
    });

    // ---- 计划表（g5）：四周都照第一周的结构，主项逐周加重 ----
    only(G);
    var scroller = G.querySelector('.scroller'), weeks = [].filter.call(G.querySelectorAll('.block-week'), function (w) { return w.getBoundingClientRect().top > 0; }).slice(0, 4);
    if (!scroller || weeks.length < 4) return;
    var days = weeks.map(function (w) { return [].filter.call(w.querySelectorAll('.block-cell'), function (c) { return !c.classList.contains('is-rest'); }); });
    function summary(b) { return b.querySelector('.block-brick-summary') || b.lastElementChild; }
    // 第一周周一：和单日展开里写的一致
    var D1 = { '暂停深蹲': '3×5 72.5% · 120', '相扑暂停硬拉': '3×3 2 RIR · 150', '哑铃罗马尼亚硬拉': '3×10 @7–8 · 40' };
    var O1 = {};                                                         // 导入刚完成时周一还是原来的写法，改完强度再换成 D1
    [].forEach.call(days[0][0].querySelectorAll('.block-brick'), function (b) { var nm = b.firstElementChild && b.firstElementChild.textContent.trim(); if (summary(b)) O1[nm] = summary(b).textContent.trim(); });
    [].forEach.call(days[0][0].querySelectorAll('.block-brick'), function (b) { var nm = b.firstElementChild && b.firstElementChild.textContent.trim(); if (D1[nm] && summary(b)) summary(b).textContent = D1[nm]; });
    function fmt(x) { return String(Math.round(x * 10) / 10); }
    function heavier(txt, k) {                                           // 「4×3 @7.5 · 170」→ 第 k 周加 k 档：100kg 以上每周 5，以下 2.5；百分比每周 2.5
      return txt.replace(/([\d.]+)%/, function (m, p) { return fmt(+p + 2.5 * k) + '%'; })
        .replace(/· ([\d.]+)$/, function (m, w) { return '· ' + fmt(+w + (+w >= 100 ? 5 : 2.5) * k); });
    }
    for (var w = 1; w < 4; w++) {
      days[w].forEach(function (cell, d) {
        var model = days[0][d]; if (!model) return;
        [].forEach.call(cell.querySelectorAll('.block-brick,.block-empty'), function (e) { e.remove(); });
        [].forEach.call(model.querySelectorAll('.block-brick'), function (b) {
          var c = b.cloneNode(true), s = summary(c);
          if (!c.classList.contains('aux') && s) { s.textContent = heavier(s.textContent.trim(), w); c.setAttribute('data-up', ''); }
          cell.appendChild(c);
        });
      });
    }
    var swaps = [];
    days.forEach(function (ds, w) { [].forEach.call(ds[0].querySelectorAll('.block-brick'), function (b) { var nm = b.firstElementChild && b.firstElementChild.textContent.trim(), sm = summary(b); if (D1[nm] && O1[nm] && sm) swaps.push({ s: sm, a: w ? heavier(O1[nm], w) : O1[nm], b: sm.textContent }); }); });
    function setD1(done) { swaps.forEach(function (x) { x.s.textContent = done ? x.b : x.a; }); }
    var bricks = days.map(function (ds) { return ds.map(function (c) { return [].slice.call(c.querySelectorAll('.block-brick')); }); });
    bricks.forEach(function (wk) { wk.forEach(function (d) { d.forEach(function (b) { b.classList.add('pa-b'); }); }); });
    restore(G); scroller.scrollLeft = 0;
    var st0 = scroller.scrollTop, st1 = st0 + Math.max(0, weeks[3].getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + 24);

    // ---- 抬头行：发布前是草稿，发布后变成「已发布给 学员 A」和「更新计划」（两层共用 g5 的那一块状态） ----
    var gChip = G.querySelector('.plan-autosave-status'), eChip = E.querySelector('.plan-autosave-status');
    if (gChip && eChip) eChip.parentElement.replaceWith(gChip.parentElement.cloneNode(true));
    var heads = [E, G].map(function (L) { var c = L.querySelector('.plan-autosave-status'), m = [].filter.call(L.querySelectorAll('.cycle-meta'), function (x) { return /11\/30/.test(x.textContent); })[0]; return { btn: L.querySelector('.block-primary'), chip: c, box: c && c.parentElement, meta: m, metaTxt: m && m.textContent }; });
    function draft(on) {
      heads.forEach(function (h) {
        if (h.btn) h.btn.textContent = on ? '发布给学员' : '更新计划';
        if (h.chip) h.chip.textContent = on ? '草稿 · 已自动保存' : '已发布给 学员 A';
        if (h.box) h.box.style.filter = on ? 'grayscale(1)' : '';
        if (h.meta) h.meta.textContent = on ? h.metaTxt.replace('已发布', '草稿') : h.metaTxt.replace('草稿', '已发布');
      });
    }

    // ---- 单日展开（e3）：W1·D1，第 2、3、4 行换强度写法 ----
    only(E);
    [].forEach.call(E.querySelectorAll('.block-brick'), function (b) { b.style.visibility = 'hidden'; });    // 展开时下面几周还没写
    var rows = [].filter.call(E.querySelectorAll('.exrow'), function (r) { var t = r.getBoundingClientRect().top; return t > 0 && t < 900; });
    var R = ['暂停深蹲', '相扑暂停硬拉', '哑铃罗马尼亚硬拉'].map(function (nm) { return rows.filter(function (r) { var i = r.querySelector('input'); return i && i.value === nm; })[0]; });
    if (R.some(function (r) { return !r; })) return;
    var IC = R.map(function (r) { return r.querySelector('.intensity-controls'); }), IC0 = IC.map(function (c) { return c.innerHTML; });
    function resetEditor() { IC.forEach(function (c, i) { c.innerHTML = IC0[i]; }); }   // 「收起」按钮在取景外，收起时光标不过去

    var cur = doc.getElementById('cur');
    function rect(el) { return el.getBoundingClientRect(); }
    function move(x, y, ms) { cur.style.transitionDuration = Math.round(ms * SP) + 'ms, 300ms'; cur.style.transform = 'translate(' + x + 'px,' + y + 'px)'; return sleep(ms); }
    function moveTo(el, fx, fy, ms) { var r = rect(el); return move(r.left + r.width * fx, r.top + r.height * fy, ms); }
    async function click(el) { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); if (el) { el.style.transition = 'transform .12s ease'; el.style.transform = 'scale(.95)'; setTimeout(function () { el.style.transform = ''; }, 160); } await wait(200); }
    async function type(el, text) { for (var i = 1; i <= text.length; i++) { el.value = text.slice(0, i); await wait(70); } }
    // 换一种强度：点下拉 → 选中 → 输入值。写法照网页端：% 后面跟单位和参照（1RM），RPE 区间是两格中间一条短横
    async function setMode(c, mode, vals) {
      var sel = c.querySelector('select'), inp = c.querySelector('input'), unit = c.querySelector('.intensity-unit'), tog = c.querySelector('.intensity-mode-toggle');
      await moveTo(sel, 0.5, 0.5, 420); await click(sel); await wait(150);
      sel.value = mode; inp.value = '';
      inp.placeholder = { pct: '72.5', rir: '2', rpe_range: '7' }[mode];
      if (mode === 'pct') { unit.textContent = '%'; var a = doc.createElement('select'); a.className = 'pct-anchor-select'; a.setAttribute('aria-label', '百分比锚点'); a.innerHTML = '<option value="one_rm" selected>1RM</option><option value="e1rm">e1RM</option><option value="top_set">当日顶组</option>'; unit.after(a); }
      var hi = null;
      if (mode === 'rpe_range') { sel.style.width = 'auto'; if (tog) tog.remove(); var sep = doc.createElement('span'); sep.className = 'range-separator'; sep.textContent = '–'; hi = inp.cloneNode(); hi.value = ''; hi.placeholder = '8'; inp.after(sep); sep.after(hi); }
      await wait(120); await moveTo(inp, 0.5, 0.5, 260); await type(inp, vals[0]);
      if (hi) { await moveTo(hi, 0.5, 0.5, 200); await type(hi, vals[1]); }
      await wait(260);
    }

    function show(list, on) { list.forEach(function (b) { b.classList.toggle('pa-off', !on); }); }
    function all(wk) { return wk.reduce(function (a, d) { return a.concat(d); }, []); }
    function scrollTo(to, ms) {
      var from = scroller.scrollTop, t0 = performance.now(); ms *= SP;
      return new Promise(function (res) { (function f(now) { var p = Math.min(1, (now - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; scroller.scrollTop = from + (to - from) * e; if (p < 1) requestAnimationFrame(f); else res(); })(t0); });
    }

    // ---- 追踪页：e1RM / RPE 的折线从左到右画出，容量柱子长起来，e1RM 数字从起点数到现在 ----
    var trCards = T ? T.querySelectorAll('.tracking-card') : [], nav = [].filter.call(G.querySelectorAll('.coach-nav-item'), function (e) { return e.textContent.trim() === '追'; })[0];
    function svgs(card, kind) { return card ? [].slice.call(card.querySelectorAll('.tracking-' + kind + '-chart')) : []; }
    var e1 = svgs(trCards[0], 'line'), vol = svgs(trCards[1], 'bar'), rpe = svgs(trCards[2], 'line'), wipes = e1.concat(rpe);
    var trHeads = e1.map(function (svg) { var f = svg.closest('.tracking-family'), b = f && f.querySelector('.tracking-family-head b'), sm = f && f.querySelector('.tracking-family-head small'), m = b && b.textContent.match(/([\d.]+)/), dm = sm && sm.textContent.match(/([+-][\d.]+)/); return b && m ? { b: b, txt: b.textContent, to: +m[1], from: +m[1] - (dm ? +dm[1] : 0) } : null; });
    wipes.forEach(function (svg) { svg.classList.add('tr-w'); });
    vol.forEach(function (svg) { [].forEach.call(svg.querySelectorAll('rect[rx]'), function (r) { r.classList.add('tr-bar'); }); [].forEach.call(svg.querySelectorAll('text.val'), function (t) { t.classList.add('tr-v'); }); });
    function trReset() {
      if (!T) return; T.classList.add('tr-now');
      wipes.concat(vol).forEach(function (svg) { svg.classList.add('tr-0'); [].forEach.call(svg.querySelectorAll('circle'), function (c) { c.style.animation = ''; }); });
      trHeads.forEach(function (h) { if (h) h.b.textContent = h.txt.replace(/[\d.]+/, h.from.toFixed(1)); });
      void T.offsetWidth; T.classList.remove('tr-now');
    }
    function wipe(svg) {
      svg.classList.remove('tr-0');
      [].forEach.call(svg.querySelectorAll('circle'), function (c) { var f = Math.max(0, (+c.getAttribute('cx') - 46) / 242); c.style.animation = 'tr-pop .4s ease-out ' + Math.round(f * 1450 * SP) + 'ms both'; });
    }
    function count(h) { if (!h) return; var t0 = performance.now(); (function f(now) { var p = Math.min(1, (now - t0) / (1500 * SP)), v = h.from + (h.to - h.from) * p; h.b.textContent = h.txt.replace(/[\d.]+/, v.toFixed(1)); if (p < 1) requestAnimationFrame(f); })(t0); }
    function later(ms, fn) { setTimeout(fn, ms * SP); }
    async function trPlay() {
      e1.forEach(function (svg, i) { later(i * 180, function () { wipe(svg); count(trHeads[i]); }); });
      await wait(900);
      vol.forEach(function (svg, i) { later(i * 160, function () { svg.classList.remove('tr-0'); }); });
      await wait(700);
      rpe.forEach(function (svg, i) { later(i * 180, function () { wipe(svg); }); });
    }

    if (still) { only(G); scroller.scrollTop = st0; bricks.forEach(function (wk) { show(all(wk), true); }); draft(false); shot.classList.add('is-ready'); return; }

    async function run() {
      for (;;) {
        resetEditor(); draft(true); setD1(false); only(G); scroller.scrollTop = st0; cur.classList.remove('on'); cam(88, 1352, 0);
        if (IM) IM.classList.remove('on');
        bricks.forEach(function (wk) { show(all(wk), false); });
        shot.classList.add('is-ready'); live.classList.remove('seam');
        await wait(700);
        var cyc = IM && [].filter.call(G.querySelectorAll('button'), function (x) { return /^周期/.test(x.textContent.trim()); })[0];
        if (cyc) {                                                        // 1 从表格导入：周期 → 新建计划 → 选文件 → 开始识别 → 整份计划一次排好
          var rc = rect(cyc); await move(rc.left + rc.width + 120, rc.top + 140, 0); cur.classList.add('on');
          await moveTo(cyc, 0.6, 0.55, 600); await click(cyc);
          IM.classList.remove('out'); IM.setAttribute('data-s', 'a'); IM.classList.add('on');
          await wait(700);
          var pick = IM.querySelector('[data-im="a"] .import-drop button'); await moveTo(pick, 0.5, 0.5, 600); await click(pick);
          IM.setAttribute('data-s', 'b'); await wait(800);
          var go = IM.querySelector('[data-im="b"] .primary'); await moveTo(go, 0.5, 0.5, 600); await click(go);
          await wait(500); IM.classList.add('out'); await wait(450); IM.classList.remove('on');
          for (var iw = 0; iw < 4; iw++) { show(all(bricks[iw]), true); await wait(260); }
          await wait(1500);
        } else { bricks.forEach(function (wk) { show(all(wk), true); }); cur.classList.add('on'); }
        // 2 设定强度：点开周一，主项换成不同的强度写法
        await moveTo(days[0][0], 0.42, 0.3, 500); await click();
        E.classList.add('pa-top'); restore(E); void E.offsetWidth; E.classList.add('pa-in');
        await wait(450); only(E); await wait(300);
        await setMode(IC[0], 'pct', ['72.5']);
        await setMode(IC[1], 'rir', ['2']);
        await setMode(IC[2], 'rpe_range', ['7', '8']);
        await wait(700);
        // 3 按周编排：收起回到周视图，周一按新写法显示；往下看后三周，主项重量逐周加
        setD1(true);
        G.classList.add('pa-top'); restore(G); scroller.scrollLeft = 0; scroller.scrollTop = st0; void G.offsetWidth; G.classList.add('pa-in');
        await wait(450); only(G); scroller.scrollTop = st0;
        swaps.slice(0, 3).forEach(function (x) { x.s.classList.remove('pa-up'); void x.s.offsetWidth; x.s.classList.add('pa-up'); });
        await wait(900);
        for (var w = 1; w < 4; w++) {
          if (w === 2) scrollTo(st0 + (st1 - st0) * 0.55, 650);
          if (w === 3) scrollTo(st1, 650);
          var cells = bricks[w];
          for (var i = 0; i < cells.length; i++) {
            cells[i].forEach(function (x) { if (x.hasAttribute('data-up')) { var s = summary(x); s.classList.remove('pa-up'); void s.offsetWidth; s.classList.add('pa-up'); } });
            await wait(110);
          }
          await wait(520);
        }
        await wait(500);
        var btn = heads[1].btn; await moveTo(btn, 0.5, 0.55, 650); await click(btn);   // 4 发布
        draft(false); await wait(1600);
        if (T && nav) {                                                   // 5 点进追踪页
          cam(0, 1352, 700); await wait(200);
          await moveTo(nav, 0.5, 0.55, 650); await click(nav);
          trReset(); T.classList.add('pa-top'); void T.offsetWidth; T.classList.add('pa-in'); cam(0, 1440, 700);
          await wait(450); only(T); await wait(350);
          var c0 = e1[0] && rect(e1[0]); if (c0) move(c0.left + c0.width * 0.55, c0.top + c0.height + 40, 900);
          await trPlay(); await wait(3000);
        } else await wait(700);
        cur.classList.remove('on'); live.classList.add('seam'); await wait(450);
      }
    }
    run();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) start(); }, { rootMargin: '160px 0px' }).observe(shot);
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0.2 }).observe(shot);
  } else { visible = true; start(); }
  if (wide.addEventListener) wide.addEventListener('change', start);
})();
