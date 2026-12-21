# 2026-12-21 · 首页教练网页画面换成现网界面

> 先读仓根 `README.md`，再读本卡全文和素材目录的 `README.md`（路径见下）。本卡自包含；本文件同时是本卡的 JOURNAL，交付记录追加在文末「交付记录」节。
> 级别 T1：不 commit、不 push、不部署；改动留在工作区，由主持方收货后提交。本仓是公开仓库，不写凭证、内部 IP、未公开的产品主张。

## 背景

首页三处教练网页画面（首屏背景动画 `hero.js`、「教练网页端」一节的写计划动画 `plan-anim.js`、「告别微信与表格」一节的笔记本画面）以及三张静态图，都是 12/02–12/04 从旧版界面抓的快照。现网教练网页已改版：顶栏叫「计划工作台」、多了提醒铃铛；学员栏是点按钮展开的头像列；「显示实际」开关已删，实际记录直接同行显示；单日编辑是 041 浮卡（每个动作两行：组×次；强度与重量上下两行）；右栏三个页签 沟通/历史/模板；视频播放器多了「转发」。

主持方已在本机用现网代码、同一份演示数据、同一套分镜重抓了全部素材。本卡把它们接进官网，让动画按原分镜在新界面上跑通。**分镜、文案、页面样式都不改**，只做适配。

## 输入（只读，复制进仓库，不改原目录）

素材目录 `/Users/david/Projects/scratch/2026-12-21-site-recapture/`（先读它的 `README.md`，里面有每层说明、data-k 标记表、和原分镜的差别、踩过的坑）：

- `app-doc.html` → 替换 `cn/src/app-doc.html`（17 层：g1 e1 e2 e3 g2 g3 g4 h1 h2 g5 r0 r1 a1 a2 f1 v1 c2，标记名与原来相同）
- `import-snap.html` → 替换 `cn/src/import-snap.html`
- `track-snap.html` → 替换 `cn/src/track-snap.html`
- `img/feat-plan-full-1221.webp` → 替换 `cn/src/img/feat-plan-full-n.webp`；`img/feat-review-full-1221.webp` → `feat-review-full-n.webp`；`img/feat-review-1221.webp` → `feat-review-n.webp`（保留仓内文件名）
- `shots/<层>.png`、`shots/k/<层>.png`（带标记描框）：每层应是什么样，核对用，不进仓库

## 要做的

1. 换素材（上表）。
2. `cn/build.py`：`snap-restyle.css` 与 `snap-scroll.json` 是给旧快照打的补丁（旧主题配色、旧滚动位置），套在新快照上会错位——去掉这两处的应用，相应文件若不再被引用就删除。`SNAP_RENAME`（冬季力量期→冬季储备期）保留；再加一条把快照里「已暂存 15:28」这类真实时钟时间换成「已暂存 20:01」（演示时钟是 12/2 20:00 前后）。
3. `cn/src/hero.js` 按新快照适配，分镜顺序不变：
   - 第 6 步「打开显示实际」：现网没有开关，a1、a2 画面相同。改成切到学员 B 后镜头平移看实际记录（红字已在格子里），然后照常点「反馈」（`K.a2.fb`）。删掉 `a1Switch`、switch 点击与从左到右扫出的那段，`reset()` 里相应的恢复也删。
   - 学员栏一步（David 已批：「悬停展开名单」改成「点头像切换学员」）：停在 r0 层（学员栏收起，只显示有未读的头像），光标移到学员 B 的头像——r0 里 `button.student-rail-row` 且 `aria-label` 以「陈屿」开头的那个（快照里是真名，hero.js 的替换会把它显示成 B）——点一下，切到 a1。不再悬停、不再展开整列名单；r1 层不用（可留在文档里，或在 build 时去掉以减小体积）。
   - `dayCard()`、`restoreScroll()` 里针对旧布局的 12/04 补丁（`.block-cell.is-editing`、`scroller.scrollLeft = 0`）按新单日浮卡核对：浮卡的选择器、取景（`floatView`/`typeView`）要让浮卡完整入镜、打字的格子看得清。
   - `R` 表里各镜头的取景按新界面重调，每一镜都要让本镜的操作对象在画面里（见验收）。
   - 一圈总时长仍 ≤ 30 秒（`window.__loopMs`）。
4. `cn/src/plan-anim.js` 按新快照适配，顺序不变（单日里主项依次换成百分比、RIR、RPE 区间等强度写法 → 收起后按天写满第一周 → 后三周补齐并逐周加重、加的格子闪金色 → 点发布 → 从表格导入 → 追踪页曲线与柱子画出）：
   - 现网强度类型选项没有 `pct`，百分比分成 `one_rm`/`e1rm`/`top_set` 三种；`.intensity-unit` 已不存在。按现网单日浮卡的真实 DOM 摆出各种强度写法（参照 plan-web 源码 `src/features/plan-editor/intensityModel.ts`、单日卡组件，只读：`git -C /Users/david/Projects/apps/meetpr-plan-web show origin/main:<path>`）。
   - 导入入口现网是「周期 ▾ → ＋新建周期 → 从表格导入」页签，弹窗类名未变。
   - 两份 snap 的 `<style>` 为空，规则都在 app-doc 的样式里；确认导入弹窗和追踪页加载后样式正确。
5. 「告别微信与表格」一节：`.shot__clip`（火柴人视频叠层）的位置与新 `feat-review-full-n.webp` 的视频框对齐（素材 README 写了视频框坐标）。
6. `cn/src/index.body.html` 里 `.shot--plan`、`.shot--review` 两处 `aria-label` 按新画面改写（不再提「显示实际」等旧流程），可见文案不动。
7. `python3 cn/build.py` 重新生成 `cn/dist/`。

## 约束

- 不改分镜顺序、页面可见文案、页面样式、学员端 App 动画。拿不准的地方停下在 JOURNAL 写问题，不自己发挥。
- 首页首次加载不能明显变重：12/08 修过首屏卡顿（见 `docs/journal/2026-12-08-home-load-jank.md`）。新 `app-doc.html` 内嵌了 9 个字体；构建后核对首屏与 iframe 实际要下载的字体，只保留快照里真正用到的字重/字体，其余去掉。报告新旧两版：首页 HTML 大小、app-doc 文档大小、首屏完成加载的传输总量。
- 学员名仍显示成「学员 A–F」（hero.js 现有替换逻辑，核对新快照里头像首字等新出现的位置也被替换）。

## 验收（主持方逐项收货）

- 首屏动画在 1440×900 的 Chromium 里连跑两圈无脚本报错，`window.__loopMs` ≤ 30000；按分镜每一镜截一张（开场全景、单日浮卡打字、拖动复制中、第二周调强度、点更新计划、点学员栏里学员 B 的头像、学员 B 的实际记录、视频点亮的行、聊天框发出反馈），存 `docs/journal/evidence/2026-12-21-recapture/hero-*.png`，每张里本镜的操作对象都完整可见、无旧界面残留（「计划编排」「显示实际」「学员进度」字样一处不剩：对 `cn/dist/assets/app-doc.*.html` grep 计数为 0，写进交付记录）。
- 「教练网页端」动画跑一圈无报错，按步骤截图同上（单日多种强度、写满第一周、后三周补齐、发布、导入弹窗两态、追踪页），存同目录 `plan-*.png`。
- 「告别微信与表格」一节截图，火柴人视频落在播放器框里。
- 390 宽度仍显示静态图、无横向溢出；`node cn/check.mjs`、`node cn/check-home-load.mjs` 通过（跑不了写明报错原文，不算通过）。
- 加载体积报告（见约束）。

## 测试 seam

复用 `cn/check.mjs` 与 `cn/check-home-load.mjs`；在其中之一（或新增一个最小脚本，写进 JOURNAL）加一条：首屏动画跑满一圈后 `window.__loopMs` 被写入且 ≤ 30000、卖点一动画完成一圈、全程无脚本报错。先在旧素材上跑一次记录结果，再换素材，最终通过。

## 交付记录

### 12/21 · 本地交付

工作树 `feat/site-recapture-1221`，基线 `621730f`。仅在本工作树写入，未提交、推送或部署。只读核对 plan-web 的 `origin/main`（`71ca118`）。

- `cn/src/` 下三份 HTML 和 `img/` 下三张 WebP 按上表替换，逐份 `cmp` 与输入一致。删除 `snap-restyle.css`、`snap-scroll.json`。
- `cn/build.py` 沿用快照自带的滚动坐标，构建时统一学员名、头像首字、周期名与演示时钟，修正追踪页字标引用。快照共享工作台样式，跳过空样式，保留许可注释。去掉 r1，合并 76 个无分镜标记且内容相同的周块。
- `cn/src/hero.js` 首次显示各层时还原对应周块。重调单日浮卡全景、输入特写与其余镜头，直接点收起栏的 B，再看同行实际记录。聊天缩略图加载后保持最新反馈可见。
- `cn/src/plan-anim.js` 按第 4 条的明确顺序演示。旧脚本把导入放在开头，本次放到发布之后。前三个主项分别用 `one_rm`、`rir`、`rpe_range`，保留现网 `e1rm`、`top_set` 等选项。W1 按天写入，W2–W4 各有 7 个加重主项闪金。周期菜单和点击前的「手动新建」态依据 TopBar、PlanDialogs、WeekdayPicker 补齐，切换页签后的空态、选文件态及追踪图表来自所给快照。
- `cn/src/site.css` 按 1440×900 底图坐标对齐火柴人视频和手机静帧。`cn/src/index.body.html` 逐行对照仅改两处 aria-label。学员端动画未改。`python3 cn/build.py` 重建 `cn/dist/` 共 9 页、77 份资源，其余 8 页仅样式文件哈希变化。

### 回归与核验

使用本机 Chromium Headless Shell 1243，`CHROME_BIN` 指向其可执行文件，`CHROME_SINGLE_PROCESS=1`。为避免覆盖旧卡 001/002 的截图，在本工作树的临时目录运行相同的 `cn/check.mjs`，链接到实际的 `cn/dist` 和协议目录。临时脚本只用于定向观察和截图。

1. 旧素材先跑 `node cn/check.mjs`，首屏 21,254 ms，卖点一完整一圈，9 页双宽通过。新增检查先验证两段动画能回到下一圈，换入新分镜后再锁定浮卡 → 周表 → 导入 → 追踪 → 浮卡的顺序。首屏要求 `0 < window.__loopMs <= 30000`，记录并断言全程无脚本错误。
2. 仅换六份素材后 `python3 cn/build.py && node cn/check.mjs` 失败。旧开关已不存在，报 `TypeError: Cannot read properties of undefined (reading 'getBoundingClientRect')`，随后 `page.waitForFunction: Timeout 35000ms exceeded.`。单独滚到卖点一还发现字标 404，以及旧 `.intensity-unit` 引起的 `TypeError: Cannot set properties of null (setting 'textContent')`。
3. 独立审查分开核对 Standards 和 Spec。前者指出 CSS 压缩会丢 Tailwind 许可注释，已保留。后者指出 RPE 区间落在辅助项且导入页签缺少切换。临时 Playwright 断言 `node .recap/cn/steps.mjs` 先读到 `rpe / one_rm / rir` 和「从表格导入」而失败，修后读到 `one_rm / rir / rpe_range` 和「手动新建」并通过。
4. 最终执行 `python3 cn/build.py`、`node cn/check.mjs`、`node cn/check-home-load.mjs`，均退出 0。首屏 21,966 ms，卖点一从追踪回到浮卡。协议 5/5、9 页 × 2 宽、59 个站内链接与锚点、表单三态和快照失败回退通过。加载检查默认 4 倍 CPU 降速下九节均通过，首屏和卖点一的 contentMs 分别为 820、770。`node --check` 检查两个动画和检查脚本，`git diff --check` 通过。
5. 另用相同本地路由在 1440×900 连拍首屏，首圈 21,950 ms，清空计时值后第二圈 21,865 ms。两圈均无脚本错误。16 层共 126 周的数量、逐周文本与去重前一致，收起栏首字均为 C、D、B。卖点一另跑整圈，三种强度输入、加重、发布、两态导入、图表绘制、下一圈复位均核对过。
6. 对 `cn/dist/assets/app-doc.*.html` 逐词执行 `grep -cF`，结果「计划编排」0、「显示实际」0、「学员进度」0。「已暂存 20:01」16 处。四份构建后快照均无原学员名、旧周期名、15:28。视频框按底图还原为左 679.44、上 147.99、宽 382.48、高 679.98，视频实际播放。390×844 三处静态，首屏与计划均未载入 iframe，页面宽度 390。

### 加载体积

均为本地冷载，单位 B。两列使用同一套浏览器与采样口径，不能用两种传输口径互相比。

| 项目 | 旧版 | 本次 |
|---|---:|---:|
| 首页 HTML | 23,938 | 23,882 |
| app-doc HTML | 1,982,907 | 866,907 |
| plan-doc HTML | 192,771 | 155,458 |
| 1440×900 首屏 CDP，含响应头、子帧和媒体，未压缩 | 3,540,903（21 请求） | 2,518,293（22 请求） |
| 390×844 首屏 CDP，同上 | 1,261,456（17 请求） | 900,347（17 请求） |
| 1450×840、DPR 2，8 Mbps、80 ms RTT，仅 HTML 按 gzip 计，等首屏空闲 | 1,762,152 | 1,736,872 |

最后一行用 `git archive 621730f:cn/dist` 在工作树内解出旧版，分别跑 `DIST=.recap/base CPU=1 IDLE=1 node cn/check-home-load.mjs` 和 `CPU=1 IDLE=1 node cn/check-home-load.mjs`。CDP 桌面首屏减少 28.9%，按 12/08 空闲口径减少 1.4%。

原始快照内嵌 9 份字体。实测两个 iframe 的 `document.fonts` 仅加载 Archivo 100–900 与提醒计数用的 IBM Plex Sans 600（182,212 B）。首页与快照共用 `cn/src/Archivo-VF.ttf`，用 FontTools 4.63.0 的 `varLib.instancer` 将未使用的宽度轴固定为默认 `wdth=100`，658,596 → 262,416 B。保留原 653 个字符映射及完整字重轴，构建不新增依赖。用原字体与精简字体对照，减少动态效果下的首页、计划、定价三处截图逐像素一致。快照 CSS 压缩前后浏览器解析均为 2,738 条规则，排除字体哈希后无差异。

### 截图清单

[证据目录](evidence/2026-12-21-recapture/) 共 32 张 PNG，桌面 29 张、手机 3 张。以下为返修 1 后的清单。

- 首屏开场至调重　[hero-01-full](evidence/2026-12-21-recapture/hero-01-full.png)、[hero-02a-card](evidence/2026-12-21-recapture/hero-02a-card.png)、[hero-02b-name](evidence/2026-12-21-recapture/hero-02b-name.png)、[hero-02c-type](evidence/2026-12-21-recapture/hero-02c-type.png)、[hero-03-drag](evidence/2026-12-21-recapture/hero-03-drag.png)、[hero-04a-card](evidence/2026-12-21-recapture/hero-04a-card.png)、[hero-04b-weight](evidence/2026-12-21-recapture/hero-04b-weight.png)
- 更新计划至发送反馈　[hero-05-update](evidence/2026-12-21-recapture/hero-05-update.png)、[hero-06-student](evidence/2026-12-21-recapture/hero-06-student.png)、[hero-07-actual](evidence/2026-12-21-recapture/hero-07-actual.png)、[hero-07b-feedback](evidence/2026-12-21-recapture/hero-07b-feedback.png)、[hero-08a-list](evidence/2026-12-21-recapture/hero-08a-list.png)、[hero-08b-row](evidence/2026-12-21-recapture/hero-08b-row.png)、[hero-09-chat](evidence/2026-12-21-recapture/hero-09-chat.png)
- 周期菜单至导入完成　[plan-01-cycle](evidence/2026-12-21-recapture/plan-01-cycle.png)、[plan-02-manual](evidence/2026-12-21-recapture/plan-02-manual.png)、[plan-03-import-empty](evidence/2026-12-21-recapture/plan-03-import-empty.png)、[plan-04-import-file](evidence/2026-12-21-recapture/plan-04-import-file.png)、[plan-05-imported](evidence/2026-12-21-recapture/plan-05-imported.png)
- 设定强度至发布　[plan-06-intensity](evidence/2026-12-21-recapture/plan-06-intensity.png)、[plan-07-week1](evidence/2026-12-21-recapture/plan-07-week1.png)、[plan-08a-week2](evidence/2026-12-21-recapture/plan-08a-week2.png)、[plan-08b-week3](evidence/2026-12-21-recapture/plan-08b-week3.png)、[plan-08c-week4](evidence/2026-12-21-recapture/plan-08c-week4.png)、[plan-09-published](evidence/2026-12-21-recapture/plan-09-published.png)
- 追踪进度　[plan-10-track-drawing](evidence/2026-12-21-recapture/plan-10-track-drawing.png)、[plan-11-track](evidence/2026-12-21-recapture/plan-11-track.png)、[plan-12-rpe](evidence/2026-12-21-recapture/plan-12-rpe.png)
- 笔记本和手机　[review-video](evidence/2026-12-21-recapture/review-video.png)、[mobile-hero](evidence/2026-12-21-recapture/mobile-hero.png)、[mobile-plan](evidence/2026-12-21-recapture/mobile-plan.png)、[mobile-review](evidence/2026-12-21-recapture/mobile-review.png)

### 收货留意

静态图时间已在返修 1 处理。主持方重出的 `feat-plan-full-n.webp` 已随构建生效，手机静态图、桌面加载海报和 HTML 快照均为「已暂存 20:01」。导入前的菜单与手动态为按源码还原的演示画面，素材只有导入页签两态。本地验收已完成，没有其他待处理项。

## 返修 1（12/21 主持方收货后）

收货结论：hero 首屏、告别微信一节、build 与体积均收；以下三处返修，其余不动。

1. **卖点一顺序改回定稿**（卡第 4 条写错了，责任在卡）：定稿顺序是 `621730f:cn/src/plan-anim.js` 头注释写的「从表格导入 → 设定强度 → 按周编排并发布 → 追踪进度」，与页面四条文字顺序一致。按旧脚本的节奏重排：开场光标点「周期 ▾」→ 菜单 →「＋ 新建周期」→ 手动新建态 → 点「从表格导入」页签 → 选文件 → 开始识别 → 弹窗淡出、四周计划逐周出现（旧脚本 `show(all(bricks[iw]))` 每周 260ms）→ 点开 W1·D1 浮卡，三个主项依次换 %1RM、RIR、RPE 区间 → 收起，周一摘要换成新写法并闪金 → 往下看后三周，加重的主项逐周闪金 → 点「发布给学员」→ 点导航进追踪页画图。删掉现在「按天写满第一周」那一段（导入后整份计划已在）。手搭的菜单与新建弹窗保留（已对过现网：导入页签只在导入开通时出现，生产 VIP 开通，与你按 PlanDialogs 搭的一致）。
2. **周期菜单行的副标题照现网格式**：日期写 `MM-DD`（如 `11-30`），当前周期在发布状态后再加「 · 学员正在练」（`strings-workspace.ts` 的 `current`）。即「冬季储备期 · 6 周」→「11-30 · 已发布 · 学员正在练」，「相扑硬拉专项 · 4 周」→「11-02 · 已发布」。
3. **静态图时间**：主持方已重出 `cn/src/img/feat-plan-full-n.webp`（顶栏改为「已暂存 20:01」），已放进工作区，你只需重新构建；把交付记录「收货留意」里关于 15:28 的那条改成已处理。

验收：`python3 cn/build.py && node cn/check.mjs && node cn/check-home-load.mjs` 退出 0；`cn/check.mjs` 里卖点一的完整循环断言按新顺序改（导入 → 浮卡 → 发布后的 g5 → 追踪 → 回到导入入口），先在当前代码上跑红再改绿；重拍 `plan-*.png`（旧的删掉重出，编号按新顺序），手机三张静态图若因 webp 变化重拍一并替换。交付记录追加「返修 1」小节。

### 返修 1 · 交付记录

本节更新上次交付中关于顺序、静态图和体积的记录。仍在 `feat/site-recapture-1221`，未提交、推送或部署。

- `cn/src/plan-anim.js` 按 `621730f` 的顺序和节奏恢复导入开场。保留周期菜单和手动新建态，导入后逐周显示四周，每周沿用 `wait(260)` 和 `SP = 0.5`。删去逐日填入第一周的动画。点开 W1·D1 改三个主项，收起后切换周一摘要并闪金，向下看加重、发布，直接进追踪页。`cn/src/index.body.html` 仅同步卖点一的 aria-label。
- 两个周期的副标题实测为「11-02 · 已发布」和「11-30 · 已发布 · 学员正在练」。菜单使用快照原宽度，当前周期长文字自然换行。
- 核看主持方新图，顶栏为「已暂存 20:01」。源图保留原样，与 `cn/dist/assets/feat-plan-full-n.1bc6b4bbb6632938.webp` 逐字节一致。重建后仅首页及引用的计划动画、计划图哈希变化。返修前后的 `hero.js`、样式、构建脚本、首屏和笔记本截图哈希不变。
- `cn/check.mjs` 在返修前产物上先跑 `node cn/check.mjs`，退出 1，报「卖点一应先打开周期菜单，再进入单日浮卡」。改后检查菜单及副标题、已选文件、单日浮卡、待发布、已发布、追踪及下一轮入口。各步限时，避免等到下一轮才通过。
- 1440×900 逐镜核对，从菜单到下一次菜单 17,203 ms。四周依次出现，每周 12 个动作。主项依次切为 %1RM、RIR、RPE 区间，W1–W4 闪金数量为 3、7、7、7。新一圈恢复原始 RPE、清空高亮。减少动态效果时停在已发布的四周计划。390×844 三处静态，无横向溢出。删除旧版 13 张计划截图，新拍 14 张及手机 3 张，见上方[截图清单](#截图清单)，32 个链接均已逐一验证。
- 本轮首页 HTML 为 23,885 B，app-doc 仍为 866,907 B。CDP 首屏桌面 2,518,988 B，手机 901,042 B。`CPU=1 IDLE=1 node cn/check-home-load.mjs` 同口径空闲传输 1,737,565 B。

#### Standards

只读审查无违规。`node --check` 检查计划动画、检查脚本均通过，`git diff --check` 通过。

#### Spec

只读审查发现开场菜单显示已发布，背景顶栏已变草稿。定向浏览器断言先读到「发布给学员」而失败。已将切换草稿移到导入完成后，入口读到「更新计划」，导入后才读到「发布给学员」。已纳入循环断言，定向复测和复审通过。

#### 最终验收

沿用上次 Chromium Headless Shell 和工作树内的截图隔离方式，`python3 cn/build.py && node cn/check.mjs && node cn/check-home-load.mjs` 整链退出 0。9 页、77 份资源，首屏一圈 21,917 ms，卖点一完整回到导入入口。双宽无溢出、无脚本错误，协议 5/5、59 个站内链接与锚点、表单三态通过。加载检查九节均通过，首屏和卖点一 contentMs 为 815、768。无未完成项。

## 上线（12/21，与 spec 004 一起）

- David 定：与「告别微信与表格」对照卡一节（spec 004，#34）一起上线，上线前先走查两边合并后的版本。合并走查分支 `int/1221-004-recapture@43cf5fa`，冲突处理：这一节以 004 为准，本卡这一节的改动（两处 aria-label、`.shot__clip` 定位、feat-review 两张图）全部作废。David 在走查版上确认「定稿上线」。
- #34 合入 master（`862f5bb`）后，把 master 合进本分支，解决结果取 `43cf5fa` 整棵树（逐文件核对无差异），重新构建后 `cn/dist` 无变化；`node cn/check.mjs`、`node cn/check-home-load.mjs` 均退出 0。#32 squash 合入 master，得到 `8a89fc3`，与 `43cf5fa` 的树完全一致。
- 部署：`git archive origin/master:cn/dist` 解到服务器同级临时目录，83 个文件，`._*` 为 0，权限 644/755。两次改名：原站点根目录 → `/var/www/meetpr.bak-20261221b`，临时目录 → 站点根目录。回滚：把这两个目录名换回来。
- 线上核对：首页哈希 `82eb2f78…` 与 master 产物一致；首页引用的 12 个资源，以及 app-doc、plan-doc、import-snap、track-snap 四份快照均返回 200；`/`、`/contact/`、`/support/`、`/privacy/`、`/terms/` 返回 200，不存在的路径返回 404；1440 宽线上首屏为新界面，控制台无报错。
