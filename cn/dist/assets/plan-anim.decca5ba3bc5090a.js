/* 卖点一「写计划」：从表格导入 → 设定强度 → 按周编排并发布 → 追踪进度。
   e3 和 g5 与首屏共用快照。手机显示静态图，减少动态效果时停在已发布的计划表。 */
(function () {
  var shot = document.querySelector('.shot--plan'), live = shot && shot.querySelector('.shot__live');
  if (!shot || !live) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 768px)');
  // 周表留足六列，让周六的 D4 也完整入镜。追踪页用原快照的 1440 宽。
  var planWidth = 1512, X0 = 88, Y0 = 42, VW = planWidth - X0;
  var fr, visible = false, started = false;

  var SP = 0.5;                                    // 整体速度：所有时长乘这个数
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms * SP); }); }
  async function wait(ms) { await sleep(ms); while (document.hidden || !visible) await sleep(250); }
  function cam(x0, vw, ms, y0) { X0 = x0; Y0 = y0 == null ? 42 : y0; VW = vw; if (fr) { fr.style.transition = ms ? 'transform ' + Math.round(ms * SP) + 'ms cubic-bezier(.4,.1,.2,1)' : 'none'; fit(); } }
  function fit() { if (!fr) return; var k = live.clientWidth / VW; fr.style.transform = 'translate(' + (-X0 * k).toFixed(1) + 'px,' + (-Y0 * k).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')'; }

  function start() {
    if (started || !wide.matches) return; started = true;
    fr = document.createElement('iframe'); fr.tabIndex = -1; fr.title = 'MeetPR 教练网页演示：写计划并发布'; fr.setAttribute('aria-hidden', 'true');
    fr.style.width = planWidth + 'px';
    fr.addEventListener('load', setup);
    fr.src = '/assets/plan-doc.fe8a47dfb4e973a0.html';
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
      fragments = await Promise.all([fragment('/assets/track-snap.7bdb4a94d13fad81.html'), fragment('/assets/import-snap.b1c1c21d9ffd3741.html')]);
    } catch {
      shot.classList.add('shot--still');
      return;
    }
    var T = doc.createElement('div'), IM = doc.createElement('div');
    T.className = 'L'; T.id = 'L-tr'; T.innerHTML = fragments[0];
    IM.id = 'L-im'; IM.innerHTML = fragments[1];
    // 两份片段与单日浮卡、周表共用 plan-doc 的工作台样式。
    doc.body.insertBefore(T, doc.getElementById('cur'));
    doc.body.insertBefore(IM, doc.getElementById('cur'));
    var LS = [E, G, T];
    var st = doc.createElement('style');
    st.textContent = '.L{display:none;transition:none}.L.pa-on{display:block;opacity:1;z-index:2}.L.pa-top{display:block;opacity:0;z-index:3;transition:opacity .4s ease}.L.pa-top.pa-in{opacity:1}video{display:none}' +
      '.pa-b{transition:opacity .22s ease,transform .22s cubic-bezier(.2,.7,.2,1)}.pa-off{opacity:0;transform:translateY(5px)}' +
      '.pa-up{animation:pa-up 1.1s ease-out}@keyframes pa-up{0%,35%{background-color:#fde9b8;box-shadow:inset 0 0 0 1px #f5c96b}100%{}}' +
      '#cur{transition:transform .5s cubic-bezier(.4,.1,.2,1),opacity .3s ease}' +
      'html,body{height:960px!important}#L-tr{height:960px}#L-e3,#L-g5{width:' + planWidth + 'px}' +
      '.tr-w{transition:clip-path ' + (1.5 * SP) + 's linear;clip-path:inset(-24px -24px -24px -24px)}.tr-w.tr-0{clip-path:inset(-24px 84.6% -24px -24px)}' +
      '.tr-w circle{transform-box:fill-box;transform-origin:center}.tr-w.tr-0 circle{transform:scale(0)}@keyframes tr-pop{0%{transform:scale(0)}60%{transform:scale(1.8)}100%{transform:scale(1)}}' +
      '.tr-bar{transform-box:fill-box;transform-origin:50% 100%;transition:transform .6s cubic-bezier(.2,.7,.2,1)}.tr-0 .tr-bar{transform:scaleY(0)}' +
      '.tr-v{transition:opacity .3s ease .35s}.tr-0 .tr-v{opacity:0}.tr-now,.tr-now *{transition:none!important}' +
      '#cur{z-index:999}#L-im{display:none}#L-im.on{display:block}#L-im [data-im]{display:none}#L-im[data-s="manual"] [data-im="manual"],#L-im[data-s="a"] [data-im="a"],#L-im[data-s="b"] [data-im="b"]{display:block}' +
      '#L-im .import-overlay{place-items:start center;padding-top:74px;background:rgba(246,247,249,.7);transition:opacity .22s ease}#L-im.out .import-overlay{opacity:0}#L-im .import-dialog{zoom:.8}#L-im[data-s="manual"] .import-overlay{animation:pa-im .22s ease-out}@keyframes pa-im{from{opacity:0}}';
    doc.head.appendChild(st);
    function restore(L) { [].forEach.call(L.querySelectorAll('[data-st],[data-sl]'), function (el) { if (el.hasAttribute('data-sl')) el.scrollLeft = +el.getAttribute('data-sl'); if (el.hasAttribute('data-st')) el.scrollTop = +el.getAttribute('data-st'); }); }
    function only(L) { LS.forEach(function (x) { x.classList.toggle('pa-on', x === L); x.classList.remove('pa-top', 'pa-in'); }); restore(L); }
    LS.forEach(function (L) {
      // 初次选中和拖动柄都不属于这一镜。
      [].forEach.call(L.querySelectorAll('.is-selected,.row-sel,.plan-cell-selected'), function (e) { e.classList.remove('is-selected', 'row-sel', 'plan-cell-selected'); });
      [].forEach.call(L.querySelectorAll('.block-fill-handle'), function (e) { e.remove(); });
    });

    // ---- 计划表（g5）：四周都照第一周的结构，主项逐周加重 ----
    only(G);
    var scroller = G.querySelector('.scroller');
    var weeks = Array.from(G.querySelectorAll('[data-current-cycle] .block-week')).slice(0, 4);
    if (!scroller || weeks.length < 4) return;
    var days = weeks.map(function (w) { return Array.from(w.querySelectorAll('.block-cell:not(.is-rest)')); });
    function summary(b) { return b.querySelector('.block-brick-summary code'); }
    // 保留快照的 code 和状态栏结构。单日收起后的缩写与 prescriptionShorthand.ts 一致。
    var D1 = { '相扑硬拉': '4×3 72.5% · 170', '暂停深蹲': '3×5 2 RIR · 120', '相扑暂停硬拉': '3×3 @7–8 · 150' };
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
    var bricks = days.map(function (ds) { return ds.map(function (c) { return [].slice.call(c.querySelectorAll('.block-brick')); }); });
    bricks.forEach(function (wk) { wk.forEach(function (d) { d.forEach(function (b) { b.classList.add('pa-b'); }); }); });
    // 导入时保留原来的 RPE。浮卡收起后才换成新摘要，下一轮恢复导入态。
    var mondays = bricks.map(function (week, w) {
      var edits = [];
      week[0].forEach(function (b) {
        var text = D1[b.firstElementChild.textContent.trim()];
        if (!text) return;
        var code = summary(b);
        edits.push({ code: code, imported: code.textContent, edited: w ? heavier(text, w) : text });
      });
      return edits;
    });
    function setD1(edited) {
      mondays.forEach(function (edits) {
        edits.forEach(function (x) { x.code.textContent = edited ? x.edited : x.imported; });
      });
    }
    var st0 = scroller.scrollTop;

    var heads = [E, G].map(function (layer) {
      var chip = layer.querySelector('.plan-autosave-status');
      chip.classList.remove('published-dirty');
      var meta = layer.querySelector('[data-current-cycle] .cycle-meta');
      return { btn: layer.querySelector('.block-primary'), chip: chip, meta: meta, metaTxt: meta.textContent };
    });
    function draft(on) {
      heads.forEach(function (h) {
        h.btn.textContent = on ? '发布给学员' : '更新计划';
        h.chip.firstElementChild.classList.toggle('published', !on);
        h.chip.lastChild.nodeValue = h.chip.title = on ? '草稿 · 已自动保存' : '已发布给 学员 A';
        h.meta.textContent = on ? h.metaTxt.replace('已发布', '草稿') : h.metaTxt;
      });
    }

    // ---- 单日展开（e3）：W1·D1，前三个主项换强度写法 ----
    only(E);
    var rows = Array.from(E.querySelectorAll('.is-editing .exrow'));
    var IC = Object.keys(D1).map(function (name) {
      var row = rows.find(function (r) { return r.querySelector('input').value === name; });
      return row.querySelector('.intensity-controls');
    });
    var IC0 = IC.map(function (c) { return c.innerHTML; });
    function resetEditor() { IC.forEach(function (c, i) { c.innerHTML = IC0[i]; }); }

    var cur = doc.getElementById('cur');
    function rect(el) { return el.getBoundingClientRect(); }
    function move(x, y, ms) { cur.style.transitionDuration = Math.round(ms * SP) + 'ms, 300ms'; cur.style.transform = 'translate(' + x + 'px,' + y + 'px)'; return sleep(ms); }
    function moveTo(el, fx, fy, ms) { var r = rect(el); return move(r.left + r.width * fx, r.top + r.height * fy, ms); }
    async function click(el) { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); if (el) { el.style.transition = 'transform .12s ease'; el.style.transform = 'scale(.95)'; setTimeout(function () { el.style.transform = ''; }, 160); } await wait(200); }
    async function type(el, text) { for (var i = 1; i <= text.length; i++) { el.value = text.slice(0, i); await wait(70); } }
    // SetTable 的单日卡直接选择 %1RM、%e1RM 或 %顶组。区间占同一条 set-line。
    async function setMode(c, mode, vals) {
      var sel = c.querySelector('select'), inp = c.querySelector('input'), hi;
      await moveTo(sel, 0.5, 0.5, 420); await click(sel); await wait(150);
      sel.value = mode;
      inp.value = '';
      inp.placeholder = mode === 'rir' ? '2' : '72.5';
      if (mode === 'rpe_range') {
        c.querySelector('.intensity-mode-toggle').remove();
        var range = doc.createElement('span');
        range.className = 'intensity-range-inputs';
        range.innerHTML = '<input inputmode="decimal" placeholder="7" data-guard-field="intensity">' +
          '<span class="range-separator">–</span><input inputmode="decimal" placeholder="8" data-guard-field="intensity-high">';
        inp.replaceWith(range);
        inp = range.firstElementChild;
        hi = range.lastElementChild;
      }
      await wait(120); await moveTo(inp, 0.5, 0.5, 260); await type(inp, vals[0]);
      if (hi) { await moveTo(hi, 0.5, 0.5, 200); await type(hi, vals[1]); }
      await wait(260);
    }

    function show(list, on) { list.forEach(function (b) { b.classList.toggle('pa-off', !on); }); }
    function all(wk) { return wk.reduce(function (a, d) { return a.concat(d); }, []); }
    function scrollTo(panel, to, ms) {
      var from = panel.scrollTop, t0 = performance.now(); ms *= SP;
      return new Promise(function (res) { (function f(now) { var p = Math.min(1, (now - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; panel.scrollTop = from + (to - from) * e; if (p < 1) requestAnimationFrame(f); else res(); })(t0); });
    }

    // ---- 追踪页：e1RM / RPE 的折线从左到右画出，容量柱子长起来，e1RM 数字从起点数到现在 ----
    var tracking = T.querySelector('.tracking-page');
    var trCards = tracking.querySelectorAll('.tracking-card'), nav = G.querySelector('[data-tour-nav="tracking"]');
    function svgs(card, kind) { return Array.from(card.querySelectorAll('.tracking-' + kind + '-chart')); }
    var e1 = svgs(trCards[0], 'line'), vol = svgs(trCards[1], 'bar'), rpe = svgs(trCards[2], 'line'), wipes = e1.concat(rpe);
    var trHeads = e1.map(function (svg) { var f = svg.closest('.tracking-family'), b = f && f.querySelector('.tracking-family-head b'), sm = f && f.querySelector('.tracking-family-head small'), m = b && b.textContent.match(/([\d.]+)/), dm = sm && sm.textContent.match(/([+-][\d.]+)/); return b && m ? { b: b, txt: b.textContent, to: +m[1], from: +m[1] - (dm ? +dm[1] : 0) } : null; });
    wipes.forEach(function (svg) { svg.classList.add('tr-w'); });
    vol.forEach(function (svg) { [].forEach.call(svg.querySelectorAll('rect[rx]'), function (r) { r.classList.add('tr-bar'); }); [].forEach.call(svg.querySelectorAll('text.val'), function (t) { t.classList.add('tr-v'); }); });
    function trReset() {
      T.classList.add('tr-now');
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
      await wait(2100);
      // 平均 RPE 在第三张卡，滚到容量图下方再画，避免曲线落到屏幕渐隐区。
      await scrollTo(tracking, rect(trCards[1]).top - rect(trCards[0]).top, 800);
      rpe.forEach(function (svg, i) { later(i * 180, function () { wipe(svg); }); });
    }

    if (still) { only(G); scroller.scrollTop = st0; setD1(true); draft(false); shot.classList.add('is-ready'); return; }

    // 入口照 TopBar 的周期菜单。两个周期的名称和日期来自当前计划表。
    var cyc = G.querySelector('[data-plan-menu-trigger]');
    var menu = doc.createElement('div');
    menu.className = 'block-plan-menu';
    menu.innerHTML = '<header>切换计划</header>';
    G.querySelectorAll('.cycle-heading').forEach(function (heading) {
      var row = doc.createElement('div');
      var current = heading.closest('[data-current-cycle]');
      row.className = 'plan-menu-row' + (current ? ' current' : '');
      row.innerHTML = '<button><span></span><small></small></button><button>⋯</button>';
      row.querySelector('span').textContent = heading.querySelector('strong').textContent;
      var meta = heading.querySelector('.cycle-meta').textContent.split(' · ');
      var date = meta[0].split(' ')[0].split('/').map(function (n) { return n.padStart(2, '0'); }).join('-');
      row.querySelector('small').textContent = date + ' · ' + meta[2] + (current ? ' · 学员正在练' : '');
      menu.appendChild(row);
    });
    menu.insertAdjacentHTML('beforeend', '<hr><button class="plan-menu-new">＋ 新建周期</button>');

    // 两份导入快照都已选中导入页签。按 PlanDialogs 和 WeekdayPicker 补上点击前的默认态。
    // 11/30 起的 6 周结束于 1/10，手动新建默认从下一个周一开始，4 周、每周 4 练。
    var manual = IM.querySelector('[data-im="a"]').cloneNode(true);
    manual.dataset.im = 'manual';
    var dialog = manual.querySelector('.import-dialog');
    dialog.classList.add('block-plan-dialog');
    dialog.setAttribute('aria-label', '新建周期');
    dialog.querySelector('h3').textContent = '新建周期';
    var tabs = dialog.querySelectorAll('.import-tabs button');
    tabs[0].setAttribute('aria-pressed', 'true');
    tabs[1].setAttribute('aria-pressed', 'false');
    dialog.querySelector('.import-fields').outerHTML =
      '<small>学员 · 学员 A</small><fieldset><legend>周期</legend>' +
      '<div class="cycle-row"><small>1</small><input value="新周期"><div class="cycle-step"><button>−</button>4 周<button>＋</button></div></div>' +
      '<button class="cycle-add">＋ 再加一个周期<small>（一次排好整段备赛）</small></button></fieldset>' +
      '<fieldset><legend>① 每周哪几天练</legend><div class="block-training-days"></div></fieldset>' +
      '<fieldset><legend>② 哪天是 D1 · 其余按星期顺着往后排</legend><div class="block-first-days"></div></fieldset>' +
      '<fieldset><legend>③ 第一个周期从哪天开始</legend><div class="block-first-days">' +
      '<button aria-pressed="true">接在「冬季储备期 · 6 周」后面</button><button>倒推到比赛日</button></div></fieldset>' +
      '<label class="block-first-date"><input type="date" value="2027-01-11"></label>' +
      '<div class="cycle-preview"><span><b>新周期</b> 01-11 → 02-07</span></div><p class="block-schedule-hint">4 周，16 练</p>' +
      '<footer><button>取消</button><button class="primary">创建周期</button></footer>';
    ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].forEach(function (day, i) {
      var n = [1, 0, 2, 0, 3, 4, 0][i], button = doc.createElement('button');
      button.textContent = day;
      button.setAttribute('aria-pressed', String(n === 1));
      if (n) dialog.querySelector('.block-first-days').appendChild(button.cloneNode(true));
      if (n === 1) button.className = 'first';
      button.setAttribute('aria-pressed', String(!!n));
      button.insertAdjacentHTML('beforeend', '<small>' + (n ? 'D' + n : '—') + '</small>');
      dialog.querySelector('.block-training-days').appendChild(button);
    });
    IM.prepend(manual);

    async function showImport() {
      var rc = rect(cyc);
      await move(rc.right + 120, rc.top + 140, 0); cur.classList.add('on');
      await moveTo(cyc, 0.6, 0.55, 600); await click(cyc);
      menu.style.left = rc.left + 'px'; menu.style.top = rc.bottom + 6 + 'px';
      doc.body.appendChild(menu);
      var create = menu.querySelector('.plan-menu-new');
      await moveTo(create, 0.28, 0.5, 700); await wait(280); await click(create);
      menu.remove();
      IM.classList.remove('out'); IM.dataset.s = 'manual'; IM.classList.add('on');
      await wait(600); await moveTo(tabs[1], 0.5, 0.5, 550); await click(tabs[1]);
      IM.dataset.s = 'a'; await wait(700);
      var pick = IM.querySelector('[data-im="a"] .import-drop button');
      await moveTo(pick, 0.5, 0.5, 600); await click(pick);
      IM.dataset.s = 'b'; await wait(800);
      var go = IM.querySelector('[data-im="b"] .primary');
      await moveTo(go, 0.5, 0.5, 600); await click(go); await wait(500);
      IM.classList.add('out'); await wait(450); IM.classList.remove('on');
    }

    async function run() {
      for (;;) {
        // 1 从表格导入。弹窗淡出后，整份计划按周出现。
        resetEditor(); draft(false); setD1(false); only(G); scroller.scrollTop = st0;
        cam(88, planWidth - 88, 0);
        bricks.forEach(function (wk) {
          show(all(wk), false);
          all(wk).forEach(function (b) { summary(b).classList.remove('pa-up'); });
        });
        shot.classList.add('is-ready'); live.classList.remove('seam');
        await wait(700);
        await showImport();
        draft(true);
        for (var iw = 0; iw < bricks.length; iw++) {
          show(all(bricks[iw]), true); await wait(260);
        }
        await wait(1500);

        // 2 点开 W1·D1 浮卡，依次修改三个主项。
        await moveTo(days[0][0], 0.42, 0.3, 500); await click();
        cam(98, 1040, 450, 166);
        E.classList.add('pa-top'); restore(E); void E.offsetWidth; E.classList.add('pa-in');
        await wait(450); only(E); await wait(300);
        await setMode(IC[0], 'one_rm', ['72.5']);
        await setMode(IC[1], 'rir', ['2']);
        await setMode(IC[2], 'rpe_range', ['7', '8']);
        var close = E.querySelector('.block-edit-actions button');
        await moveTo(close, 0.5, 0.5, 500); await click(close);

        // 3 收起时闪动周一的新摘要，再逐周看加重的主项。
        setD1(true);
        cam(88, planWidth - 88, 450);
        G.classList.add('pa-top'); restore(G); void G.offsetWidth; G.classList.add('pa-in');
        await wait(450); only(G); scroller.scrollTop = st0;
        mondays[0].forEach(function (x) { x.code.classList.add('pa-up'); });
        await wait(900);
        for (var w = 1; w < weeks.length; w++) {
          var nextTop = rect(weeks[w]).top - rect(scroller).top;
          scrollTo(scroller, scroller.scrollTop + nextTop - 220, 650);
          for (var i = 0; i < bricks[w].length; i++) {
            bricks[w][i].forEach(function (b) {
              if (b.hasAttribute('data-up')) summary(b).classList.add('pa-up');
            });
            await wait(110);
          }
          await wait(520);
        }
        await wait(500);
        var btn = heads[1].btn;
        await moveTo(btn, 0.5, 0.55, 650); await click(btn);
        draft(false); await wait(1600);

        // 4 发布后直接进入追踪页。
        cam(0, planWidth, 700); await wait(200);
        await moveTo(nav, 0.5, 0.55, 650); await click(nav);
        trReset(); T.classList.add('pa-top'); tracking.scrollTop = 0; void T.offsetWidth; T.classList.add('pa-in'); cam(0, 1440, 700);
        await wait(450); only(T); await wait(350);
        var c0 = rect(e1[0]); move(c0.left + c0.width * 0.55, c0.bottom + 40, 900);
        await trPlay(); await wait(3000);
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
