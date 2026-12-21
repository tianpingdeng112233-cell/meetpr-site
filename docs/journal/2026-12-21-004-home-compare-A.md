# 2026-12-21 · 004 卡 A：首页「告别微信与表格」改为对照卡

> 先读仓根 `README.md`，再读 `specs/004-home-compare/SPEC.md`（正典）。本卡自包含；本文件同时是本卡的 JOURNAL，交付记录追加在文末「交付记录」节。
> 级别 T1。不 commit、不 push、不部署；改动留在工作区，由主持方收货后提交。本仓是公开仓库，不写凭证、内部 IP、未公开的产品主张。

## 目标

按 SPEC 把首页三处改到定稿：
1. 「告别微信与表格」一节换成三张「之前 → 现在」对照卡，加副标题。
2. 全站眉标放大。
3. 「教练网页端」加副标题，并改「按周编排」一句。

定稿的 markup 和样式已经写好，在 `specs/004-home-compare/approved-section.html`。主要工作是把它并进源码、删掉旧的 MacBook 及其附属，再改检查脚本。

## 要做的

1. **`cn/src/index.body.html`**
   - 「告别微信与表格」这一节（约第 63–90 行，`<section class="sec feat feat--wide">` 里 `<div class="wrap">` 的内容）：从 `<div class="sec__head">` 到 `shot--review` 那个 div 结束，整段换成参照文件「第一段：markup」。`<section>` 和 `.wrap` 两层保留。
   - 删掉末尾的 `<script src="{{asset:review-video.js}}"></script>`。
   - 「教练网页端」一节：在 `<h2><span>为力量举而生，</span><span>写计划更省时</span></h2>` 后加 `<p class="sec__lead">省去重复整理表格的时间，把精力留给招收更多学员。</p>`。
   - 「按周编排」正文改为「整周复制、模板套用，主辅项清晰区分。」。
2. **`cn/src/site.css`**
   - 第 50 行 `.eyebrow` 改为 `font-size:15px;letter-spacing:.16em`，其余属性不动，并加 `@media (max-width:767px){.eyebrow{font-size:14px}}`。
   - 把参照文件「第二段：CSS」里 `.cmp` 开头的全部规则并进来，放在首页节样式附近。参照文件开头的 `.eyebrow` 两条已在上一步处理，不要重复加。
   - 删掉只服务旧 MacBook 的规则：`.shot--review`、`.mac` 及 `.mac__*`（含第 450–451 行 `html.home .mac…`）、`.shot__clip`、`.shot__still`、`.shot__win` 里只给 review 用的部分。每删一条先 `grep -rn` 确认别处不用：`.shot--plan` 也用 `.shot__win`，不能误删。
3. **删文件**：`cn/src/review-video.js`、`cn/src/img/feat-review-n.webp`、`cn/src/img/feat-review-full-n.webp`。删前 grep 确认无其他引用。`frontsquat-clip.mp4` 首屏 `hero.js` 在用，保留；`frontsquat-still.jpg`、`wordmark.svg` 新节要用，保留。
4. **`cn/build.py`**：删掉 `{{mac-lid-slab}}` 的替换，以及只为它存在的 `mac_slab` 函数等代码。别的构建逻辑不动。
5. **`cn/check.mjs`**：按 SPEC「测试 seam」改。
   - `name === 'review'` 分支改断言：
     - `.cmp` 可见，`.mac` 计数 0。
     - 1440 宽时该节 `.wrap` 的 `style.zoom` 为空。
     - 两种宽度下 `.cmp .ws` 内可见元素的 `getBoundingClientRect()` 不超出所在 `.ws`，各边容差 1px。
   - 新加一段：用 1440×790 和 1470×830 两个视口各开一次首页，把这一节 `scrollIntoView` 后等约 1.5 秒，让 `snap.js` 跑完，然后断言两点：`.wrap` 的 `style.zoom` 为空；`.cmp-grid` 计算字号 ≥ 11.5px，并把实测值打印出来。
6. **`cn/check-home-load.mjs`**：第 83 行选择器数组里的 `'.mac__screen'` 换成 `'.cmp-card--main .cmp-new'`，别的不动。
7. 在仓库根目录跑 `python3 cn/build.py` 重新生成 `cn/dist/`。确认 `dist/assets/` 里旧的 `feat-review-n.*`、`feat-review-full-n.*`、`review-video.*` 已不再产出；若 build 不清旧文件，手动删掉这些文件，并在记录里写明。

## 约束

- 只改上面列出的文件和 `cn/dist/`。不动 `hero.js`、`plan-anim.js`、`snap.js`、快照文件（`app-doc.html`、`track-snap.html`、`import-snap.html`）以及其他页面。
- 参照文件里的文字、类名、尺寸照抄，不自行改版式或文案。确实放不下或有冲突时，停下来写进交付记录问主持方。
- 不新增依赖。

## 验收（主持方逐项收货）

照 SPEC「验收清单」1–8 条，逐条在交付记录里写结果和证据：

- 每句新旧文字在 `cn/dist/index.html` 里的 `grep -c -F` 计数。
- 1440×790、1470×830、1512×860 下 `.cmp-grid` 的实测字号和 `zoom`。
- 截图存 `docs/journal/evidence/004/`：
  - `review-1470x830.png`（视口截图，这一节吸附在屏幕上）
  - `review-820.png`、`review-390.png`（这一节整节截图）
  - `plan-1440.png`（「教练网页端」一节 1440×900）

## 测试 seam

见 SPEC：`cn/check.mjs` 的 review 分支，加新的「一屏放下」段；`check-home-load.mjs` 只换选择器。

跑法：本机默认 Chrome 在沙箱里可能起不来。今天另一张卡用的是下面这条，可沿用：

```
CHROME_BIN=/Users/david/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell CHROME_SINGLE_PROCESS=1 node cn/check.mjs
```

检查脚本会覆盖 `docs/journal/evidence/` 下的既有截图。如有覆盖，用临时目录跑，或在记录里说明。

先红后绿：先只改 `check.mjs` 并在旧产物上跑一次，记下新段报红的原文；再改源码、构建、跑绿。

## 交付记录

（Codex 追加）

### 2026-12-21 实装与本地验收

基于 `eb2e2bd`。已在指定工作树试写并删除临时文件。**第 1–3、5–8 项通过，第 4 项部分满足。** 390px 定稿有局部遮挡，保留原稿，未改尺寸、位置或文案。未提交、推送或部署。

改动涉及 `cn/src/index.body.html`、`cn/src/site.css`、`cn/build.py`、`cn/check.mjs`、`cn/check-home-load.mjs` 和重建的 `cn/dist/`。删除的三个源文件见第 2 项。未改首屏、计划动画、吸附脚本和快照。

先只改 `cn/check.mjs`，用卡内 Chromium 命令跑旧产物，资源检查通过 85 个，退出码 1。新段报错原文如下。

```text
AssertionError [ERR_ASSERTION]: 1440×790 告别微信与表格：.cmp 不可见
```

#### 1. 对照节文案通过

参照第一段与源码逐字匹配，替换资源占位符后与产物逐字匹配。参照的整段对照卡 CSS 在源码和构建样式中各匹配一次。以下均为 `grep -c -F` 对 `cn/dist/index.html` 的命中行数。

| 检索文字 | 行数 |
|---|---:|
| `<p class="eyebrow">一站式</p>` | 1 |
| 告别微信与表格 | 1 |
| 不必再为保住带教质量，给学员人数设上限。 | 1 |
| 计划反馈，一处完成 | 1 |
| Excel 与微信来回切换 | 1 |
| 计划、视频、反馈同屏 | 1 |
| 工作生活，互不打扰 | 1 |
| 学员消息混在亲友微信里 | 1 |
| 带训沟通集中在工作台 | 1 |
| 数据沉淀，筑成护城河 | 1 |
| 数据散落在各个表格 | 1 |
| 每一组训练都留存可查 | 1 |
| 告别微信与表格， | 0 |
| 计划与反馈一站完成 | 0 |
| 点击训练组，即可查看学员对应视频。 | 0 |
| 在视频中标记时间点、写反馈，同页回复学员。 | 0 |

六句对照文案在定稿同一行的 `aria-label` 也有复述。浏览器读取六个 `.cmp-cap`，确认每句可见文案各一次。

#### 2. 旧画面和资源清理通过

删除前用 `grep -rnIE` 核对 `cn/src`、构建和检查脚本。旧节独用 `cn/src/review-video.js`、`cn/src/img/feat-review-n.webp` 和 `cn/src/img/feat-review-full-n.webp`，三者已删除。清掉旧节专用样式、`mac_keys`、`mac_slab` 和四个模板替换。保留计划节的 `.shot__win`、首屏的 `frontsquat-clip.mp4` 和对照节的静帧及字标。

`python3 cn/build.py` 退出 0，生成 9 页、82 个资源。首页 `class="mac"`、`shot--review`、`<video class="shot__clip"`、`shot__still` 各命中 0 行。`cn/dist/assets/` 中 `feat-review-n.*`、`feat-review-full-n.*`、`review-video.*` 各 0 个，由构建自动清理，未手删产物。其余 8 页与基准逐页比对，仅共享样式链接变为 `site.25cade30da25c726.css`。资源、链接检查见第 8 项。

#### 3. 桌面一屏显示通过

滚到该节并等吸附和入场动画完成。三个窗口的节顶均为 0px，每个窗口检查三个 `.ws` 中共 116 个可见后代，四边容差 1px，均在框内。

| 窗口 | `.cmp-grid` 计算字号 | `.wrap.style.zoom` | 计算 zoom | 对照块底边距视口底部 |
|---|---:|---|---:|---:|
| 1440×790 | 11.7647px | `""` | 1 | 25.80px |
| 1470×830 | 12.7059px | `""` | 1 | 25.97px |
| 1512×860 | 12.8636px | `""` | 1 | 37.66px |

#### 4. 平板与手机部分满足

820×1180、390×844 均为三卡竖排，之前在上、现在在下。三个 `.ws` 中分别实测 116、97 个可见后代，越界均为 0。390px 下 `.rv-d` 已隐藏。两种宽度下 `.sheet` 四行均在画面边界内，最小余量分别为 3.25px、2.44px。

820px 四行完整可见。**390px 与定稿一样，气泡「这是第几组？」挡住硬拉重量 `150` 的末位**，无法同时满足第 4 项的完整可见与第 7 项的定稿还原。另有播放器时间 `0:12` 的末位被右侧反馈栏局部遮住。用 `Range` 定位两处末位，在字框中心用 `elementFromPoint` 分别命中 `.question` 和 `.rv-fb`。这两处都在定稿手机图中，未自行移动。需主持方判断是否接受原稿遮挡。

#### 5. 全站眉标通过

全站使用 `.eyebrow` 的 7 处均在首页。1440px 宽实测全部 15px，390px 宽全部 14px。另测 767px 为 14px、字距 2.24px，768px 为 15px、字距 2.4px，均符合 .16em。

#### 6. 教练网页端通过

| `cn/dist/index.html` 检索文字 | `grep -c -F` 行数 |
|---|---:|
| 省去重复整理表格的时间，把精力留给招收更多学员。 | 1 |
| 整周复制、模板套用，主辅项清晰区分。 | 1 |
| 在网页中编排训练计划，清晰区分主辅项。 | 0 |

1440×900 用 `Range.getClientRects()` 按正文行位置计数，导入表格、设定强度、按周编排、追踪预警各 2 行。[教练网页端截图](evidence/004/plan-1440.png)

#### 7. 定稿目视比对通过

逐张查看三组截图，版式、颜色、文案和箭头方向一致，字形渲染与个别字距有细微差异。390px 的两处遮挡见第 4 项。截图保存在 `docs/journal/evidence/004/`。

| 视口或整节 | 实测截图 | 定稿 |
|---|---|---|
| 1470×830 吸附后视口 | [review-1470x830.png](evidence/004/review-1470x830.png) | [桌面](../../specs/004-home-compare/approved-1470x830.png) |
| 820px 整节 | [review-820.png](evidence/004/review-820.png) | [平板](../../specs/004-home-compare/approved-820.png) |
| 390px 整节，2 倍像素密度 | [review-390.png](evidence/004/review-390.png) | [手机](../../specs/004-home-compare/approved-390.png) |

#### 8. 本地检查通过

- 重建后按卡内命令运行 `node cn/check.mjs`，**退出码 0**。使用工作树内临时目录，检查脚本与原文件逐字节相同，直接读取本次产物及根目录协议。临时目录已清理，未覆盖既有取证图。82 个资源哈希和引用通过，9 页 × 两种宽度无横向溢出和脚本错误，协议 5/5、站内页面和锚点 59 个、支持页及表单三态通过。
- `cn/check-home-load.mjs` 第 83 行仅换为 `.cmp-card--main .cmp-new`。同一 Chromium 环境运行 `node cn/check-home-load.mjs`，**退出码 0**。9 段采样通过，review 的 `contentMs` 和 `opaqueMs` 均为 688，`blankMs` 为 117。
- `git diff --check` 通过。独立只读审查中，Standards 无发现，Spec 指出第 4 项的定稿遮挡。Impeccable 另提示原有 `.steps__list` 动画缓动，已与基准核对，本卡未改该规则。

### 返修第 1 轮

2026-12-21 · 第 4 项手机端复验通过。按本轮要求调整了定稿的三处手机布局。未改 markup、文案、桌面和平板规则，未提交、推送或部署。

#### 改动

- `@media (max-width:520px)` 中，`.sheet` 改为 `left:4%;top:9%;width:60%`。试排 `top:12%` 时，414px 下旋转后的表格底边越界 0.06px，调到 9% 后留出 5.21px。`.wechat-video` 改为 `right:6%;top:6%;height:64%`，`.question` 改为 `right:2%;bottom:5%;font-size:.95em`。
- `@container (max-width:430px)` 中，`.rv-plan p` 使用 `white-space:nowrap;padding:.3em .45em;font-size:.92em`，`.rv-player time::before` 宽度由 `5.5em` 缩为 `2.2em`。返修前后 `site.css` 均无连续空行。
- `cn/check.mjs` 的 `checkReview` 检查 4 行及 16 格的边界，用 `Range` 逐格比较文字与气泡、视频的矩形，检查计划栏每行的文字高度和边界，以及 `time` 是否完全在播放器内。保留 390×844 全站轮，新增 360×800 的 `fitOnly` 轮，只开首页并滚到本节。另在 375、414 宽度单独复用同一检查。

#### 先红后绿

仅改检查脚本后，在原产物 `site.25cade30da25c726.css` 上按卡内 Chromium 命令运行，脚本在 360×800 报错并退出 1。另单跑同一个 `checkReview`，375、390 也失败，414 已通过。以下为各宽度报错原文。

```text
AssertionError [ERR_ASSERTION]: 360×800 计划反馈：.wechat-video 遮挡 重量，.wechat-video 遮挡 120，.question 遮挡 80，.wechat-video 遮挡 80，.question 遮挡 150，.wechat-video 遮挡 150，高位下拉 4 × 10 折行或越界，时间超出播放器
AssertionError [ERR_ASSERTION]: 375×812 计划反馈：.question 遮挡 80，.question 遮挡 150，.wechat-video 遮挡 150，高位下拉 4 × 10 折行或越界，时间超出播放器
AssertionError [ERR_ASSERTION]: 390×844 计划反馈：.question 遮挡 80，.question 遮挡 150，时间超出播放器
```

修改 CSS 后，在工作树根目录运行 `python3 cn/build.py` 和卡内完整检查命令，均退出 0。以下为输出原文节选。

```text
生成 9 页、82 个资源 → cn/dist/
哈希、静态引用与资源可达 82
360×800 计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内
390×844 计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内
协议 5/5，支持页逐字匹配，9 页 × 两种宽度无溢出、无脚本错误；站内页面和锚点 59 个，表单三态通过
```

#### 四种手机宽度实测

距离以 CSS px 计。表格底部余量取旋转后表格与画面底边之差。计划栏依次检查「传统硬拉 3 × 3」「前蹲」「130 kg × 5」「高位下拉 4 × 10」，选中组的动作与重量按原稿各占一行。

| 视口 | 表格完整行数 | 文字与气泡、视频相交次数 | 表格底部余量 | 计划各行行数 | `0:12` 右侧余量 |
|---|---:|---:|---:|---|---:|
| [360×800](evidence/004/review-360.png) | 4/4 | 0 | 6.62 | 1、1、1、1 | 11.25 |
| 375×812 | 4/4 | 0 | 6.23 | 1、1、1、1 | 13.16 |
| [390×844](evidence/004/review-390.png) | 4/4 | 0 | 5.84 | 1、1、1、1 | 15.06 |
| 414×896 | 4/4 | 0 | 5.21 | 1、1、1、1 | 18.11 |

已重截 390px、新增 360px 整节图，均为 2 倍像素密度。768×1024、820×1180、1470×830 的本节截图与返修前逐字节一致。9 页 HTML 相对上轮仅替换共享样式文件名为 `site.8ae13bf4215f0136.css`。全量检查写入的 001、002 取证图已恢复，43 张 PNG 与运行前逐字节一致。

另在 800px 高度下，从 360px 到 430px 逐像素复跑 `checkReview`，71 种宽度全部通过。`git diff --check` 通过。独立只读审查的 Standards、Spec 两项均无发现。

额外检查发现，520×900 时容器宽 452.22px，未进入紧凑模式。修前、修后同有 8 个元素超出 `.ws`，包括「更新计划」和「发送」。本轮未改非紧凑界面的布局和断点。

### 返修第 2 轮

2026-12-21 · **520×900 的 `.ws` 越界数从 8 降至 0。** 500–619px 逐像素复验通过。另测 620、621px 仍各有 2 个越界元素，详见下文。未提交、推送或部署。

- `cn/check.mjs` 在 360×800 之后新增 500×900、540×900、600×900 三轮 `fitOnly`，沿用 `checkReview` 的可见元素四边检查，容差仍为 1px。
- `cn/src/site.css` 只把 `@container (max-width:430px)` 改为 `@container (max-width:549px)`。重建后样式为 `site.4af2d25a2302a6e3.css`，9 页 HTML 仅替换该引用。

#### 先红后绿

仅加三轮检查，在第 1 轮产物 `site.8ae13bf4215f0136.css` 上运行卡内 Chromium 命令。脚本在 500×900 首次失败，**退出码 1**。单独复用同一 `checkReview` 逐宽度采集，含原问题 520×900。四档依次有 8、8、6、2 个可见元素出框。断言首行原文如下。

```text
AssertionError [ERR_ASSERTION]: 500×900 对照卡元素超出 .ws
AssertionError [ERR_ASSERTION]: 520×900 对照卡元素超出 .ws
AssertionError [ERR_ASSERTION]: 540×900 对照卡元素超出 .ws
AssertionError [ERR_ASSERTION]: 600×900 对照卡元素超出 .ws
```

改断点后在仓根运行 `python3 cn/build.py`，退出码 0。按卡内 `CHROME_BIN` 和 `CHROME_SINGLE_PROCESS=1` 运行 `node cn/check.mjs`，**退出码 0**。使用工作树内临时目录，硬链接同一份脚本，直接读取本次 `cn/dist/` 和仓根协议。已清理临时目录，001、002 的原有截图未改。构建和全量检查输出原文节选如下。

```text
生成 9 页、82 个资源 → cn/dist/
哈希、静态引用与资源可达 82
协议 5/5，支持页逐字匹配，9 页 × 两种宽度无溢出、无脚本错误；站内页面和锚点 59 个，表单三态通过
```

全量脚本对通过的中间宽度不打印单行结果。另用相同 Chromium 和 `checkReview` 逐档复验，并以 900px 高度从 500px 逐像素扫到 619px，均退出 0。以下为独立复验输出原文节选。

```text
360×800 计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内
375×812 计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内
390×844 计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内
414×896 计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内
500×900 .cmp-side 432.22px 紧凑 .ws 越界 0
520×900 .cmp-side 452.22px 紧凑 .ws 越界 0
540×900 .cmp-side 469.63px 紧凑 .ws 越界 0
600×900 .cmp-side 529.63px 紧凑 .ws 越界 0
500–619 × 900 120 个宽度，失败 0
```

#### 整节截图与边界

重截时沿用第 1 轮的整节取景，排除固定导航。两张图的布局、文字和间距均未变，重截前后各自的 SHA-256 完全一致。

| 视口 | 截图像素 | 重截前后 SHA-256 |
|---|---|---|
| [390×844](evidence/004/review-390.png) | 780×3494 | `11cdbfd9b17f513ab56fa12ab811e69f1b5e4c00c6924a410b41e67ea2806662` |
| [820×1180](evidence/004/review-820.png) | 820×1982 | `5da377aba849fc553f6d0b3bcdcee9a501618cac515a73cb4b6bdd5bce2c6d17` |

**额外边界复验**：620×900、621×900 时，`.cmp-side` 分别为 549.625px、550.625px，均超过指定的 549px。两档在修改前后都使用完整模式，均报 `对照卡元素超出 .ws`。实测「高位下拉」所在的 `p` 和组次 `span` 分别超出底边 16.375px、12.4375px。622×900 时容器宽 551.625px，越界数为 0。本轮保留指定断点。

`git diff --check` 通过。独立只读复核中，Standards 与 Spec 对本轮增量均无发现。

### 主持方收货与接管（返修上限后的最后一处）

2026-12-21 · 返修已满两轮。主持方按全局规约接管第 2 轮遗留的 620–621px 越界，只改一个值：

- `@container (max-width:549px)` 改成 `579px`，留出约 30px 余量。
- `check.mjs` 加 620×900、640×900 两轮 `fitOnly`。

重建后 `node cn/check.mjs` 退出 0。跑检查时覆盖了 001、002 的取证图，已 `git checkout` 恢复。

收货复验，逐项都通过：

| 项目 | 结果 |
|---|---|
| 窗口宽 360–1023，逐像素 | `.ws` 越界、横向滚动均为 0 |
| 手机与平板 360/375/390/414/768/820 | 表格四行完整，文字未被气泡或视频遮挡，计划栏不折行，时间在播放器内，无横向滚动 |
| 一屏一节 1440×790 / 1470×830 / 1512×860 / 1920×950 | 无缩放，`.cmp-grid` 依次为 11.76 / 12.71 / 12.86 / 12.86px |
