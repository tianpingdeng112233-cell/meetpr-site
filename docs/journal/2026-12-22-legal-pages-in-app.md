# 2026-12-22 · 国内站协议页 App 内模式

分支 `feat/legal-pages-in-app`，基点 `origin/master` 与 HEAD 均为 `6ce0b5e`。指定工作树试写和删除成功，开工时工作树干净。已读 README，仓内无 CONTEXT.md。

## 范围和验收

- 仅国内站五份协议及帮助中心响应 `from=app`。首帧不显示主导航，也不占位。页脚保留公司版权和备案号。
- 从 `/privacy/?from=app` 和 `/terms/?from=app` 递归检查站内链接，保留站内协议互链、目录及锚点。首页、定价、联系页和教练入口均不可达。覆盖帮助中心提交后的「返回首页」。
- 普通访客的导航、页脚、链接和排版不变。五份法律正文与根目录逐字比对，检查 `/privacy/?from=app#injury-consent` 实际落点。

## 测试 seam

沿用 `cn/check.mjs` 的 Playwright 路由从本工作树 `cn/dist` 提供应答，在 390×844 和 1440×900 验证。先在旧产物上运行新增检查，再用 `python3 cn/build.py` 重建复测。改动前另采集六页两档宽度的整页截图哈希及链接，供同一浏览器比对。

## Out of Scope

不改根目录法律源文、海外站、统计逻辑、nginx 或 App，不增加依赖，不监听端口，不切换分支、提交、推送或部署。

## 实装

- `cn/build.py` 仅给 `privacy/`、`privacy/collection/`、`privacy/sdk/`、`privacy/en/`、`terms/` 和 `support/` 在 `<head>` 加两行引用。样式和脚本按仓规用内容哈希命名，脚本同步执行。
- `cn/src/in-app.css` 隐藏顶栏与页脚上半区，清掉导航占位和页脚内层分隔线。标题继续用原有内边距。备案号保留原链接。
- `cn/src/in-app.js` 仅读取当前网址的 `from`。命中后在解析正文前应用样式，并用 `inert` 暂停交互。文档就绪时移除导航和页脚上半区，保留邮箱与目录片段，给六页互链设置 `from=app`，其他正文链接只保留原文，随后恢复交互。帮助中心表单仍可用，回执里的「返回首页」是纯文字。
- `cn/check.mjs` 增加普通官网链接清单比对、App 内递归遍历、锚点定位、桌面目录点击、支持页回执及显式 `index.html` 入口检查。
- `python3 cn/build.py` 退出 0，生成 9 页和 76 个资源。新增 `cn/dist/assets/in-app.181183aafc1ae67c.css`、`cn/dist/assets/in-app.64ad99967eac04ad.js`。六页剔除新增的两行后与基点逐字节一致。首页、联系页、404、原 74 个资源及根目录协议无差异，统计脚本及其所在页面范围不变。

## 先红后绿

在工作树内临时目录复用 `cn/check.mjs` 的检查函数和 Playwright 本地路由，定向轮跳过无关的首页动画，使用真实产物。以下三轮分别先退出 1，再经重建和定向复测退出 0。

1. 原产物报 `AssertionError [ERR_ASSERTION]: /privacy App 内仍显示主导航`。加入首绘前的处理后，两档宽度的主导航、正文顶部和页脚断言通过。
2. 仅隐藏导航后，递归检查报 `AssertionError [ERR_ASSERTION]: /privacy/?from=app → https://meetpr.test/privacy/en/`，`null !== 'app'`。处理正文链接后，两档各遍历全部六页。
3. 独立审查发现显式文件名入口的页内链接问题，补测报 `AssertionError [ERR_ASSERTION]: 显式 index.html 入口的目录链接丢失`。路径归一化后复测通过。

另有一次帮助中心断言误报。原检查按独立元素精确查找「返回首页」，解开链接后它属于回执里的文本节点。核看截图后改查可见回执的文字并断言其中没有链接，两档均通过。

## 本地浏览器验收

Playwright 拦截请求，直接从 `cn/dist` 应答。表单 POST 也在本地拦截。未访问公网、未提交真实留言。

| 项目 | 实测结果 |
| --- | --- |
| 递归可达性 | 两入口合并去重后恰为上述六页，全部带 `from=app`。没有首页、定价、联系页或教练入口。五份协议标题、版本行与正文逐字比对通过。 |
| 跳转及回执 | 两档实际点击用户协议 → 帮助中心 → 隐私政策 → English → 中文版，参数全程保留。表单提交中防重复、429、断网及重试成功通过。 |
| 首绘 | 临时延迟原 `nav.js` 响应 500 ms，用 `requestAnimationFrame` 在文档加载中逐帧测量，六页两档每组采样 26–31 帧。每帧导航和页脚上半区高度、正文起点均为 0。手机标题起点 28 px，桌面协议 48 px、帮助中心 52 px。无横向溢出。 |
| 锚点 | `?from=app#injury-consent` 命中「伤病信息的单独同意」，标题距视口顶部为手机 74.25 px、桌面 74.08 px。桌面目录点击跳至 `?from=app#s1` 并高亮。 |
| 反例 | `?from=web`、`?other=from%3Dapp`、`#from=app`、`?from=application` 均保持普通模式。在本地响应临时插入 6 个受限正文链接，全部保字去链，跨页测试链接保留 `q=1` 和 `#s1`。测试样本未写入源文或产物。 |
| 普通官网 | 使用同一 Chromium Headless Shell 1243，逐页对比改前和改后的 12 张整页 PNG，SHA-256 全部相同。两档各 155 个链接的原始目标、内容和可见性完全一致。 |

已目视核对[手机首屏](evidence/2026-12-22-legal-pages-in-app/privacy-app-390.png)、[桌面首屏](evidence/2026-12-22-legal-pages-in-app/privacy-app-1440.png)、[手机页脚](evidence/2026-12-22-legal-pages-in-app/privacy-foot-390.png)和[伤病锚点](evidence/2026-12-22-legal-pages-in-app/injury-app-390.png)。

## 全量运行及环境限制

- `cn/check.mjs` 全量退出 0。使用本机 Chromium Headless Shell 1217，`CHROME_SINGLE_PROCESS=1`。为避免覆盖 001、002 取证图，在本工作树临时目录硬链接同一份检查脚本，链接到本次产物和根目录协议。没有放宽断言或超时。76 个资源哈希与引用、9 页 × 两档无溢出或脚本错误、协议 5/5、站内页面和锚点 59 个、表单三态以及新增 App 内检查通过。
- 此前用 Headless Shell 1243 全量运行两次，均在首页动画退出 1。单独复走原动画检查，1243 复现第二处超时，1217 从追踪到菜单耗时 4679 ms。未定位到浏览器内部原因，首页、动画和原检查的 8000 ms 时限均未改动。两次报错原文摘录如下。

```text
locator.waitFor: Timeout 8000ms exceeded.
  - waiting for locator('.shot__live iframe').contentFrame().locator('#L-g5.pa-on .block-primary').filter({ hasText: /^发布给学员$/ }) to be visible
locator.waitFor: Timeout 8000ms exceeded.
  - waiting for locator('.shot__live iframe').contentFrame().locator('.block-plan-menu .plan-menu-new') to be visible
```

- 额外检查 `node cn/check-analytics.mjs` 整轮没跑完。多进程浏览器未能启动，单进程复用浏览器时连接关闭。临时副本仅把同意状态列表拆为每次一个值，每次独立启动单进程浏览器，原断言不变。`null`、`2.2`、`2.3`、`blocked`、`2.4` 分别退出 0。未修改仓内统计检查和统计脚本。两次原始错误摘录如下。

```text
browserType.launch: Target page, context or browser has been closed
[pid=41973][err] [1222/032445.082490:FATAL:base/apple/mach_port_rendezvous_mac.cc:159] Check failed: kr == KERN_SUCCESS. bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer.41973: Permission denied (1100)
TargetClosedError: Target page, context or browser has been closed
```

- `node --check` 检查新增脚本和 `cn/check.mjs`、源文件与两份哈希产物的 `cmp`、`git diff --check` 均通过。Impeccable 针对新增 CSS 与 JS 扫描返回 `[]`。
- 未监听端口，未发起需要端口的服务，因而无端口报错。未跑 App 真机、线上 nginx、真实表单投递或商店审核。模式依赖浏览器执行 `in-app.js`，禁用 JavaScript 或该资源加载失败时会保留官网入口。

## 独立只读审查

以任务卡和本地仓规为准，初审和定向复审各一轮。

- **Standards** 初审发现内嵌资源不符合 site 001 的独立哈希文件约定。已改为 `asset()` 生成 CSS 和 JS，复审未决 0。
- **Spec** 初审发现显式 `index.html` 入口的目录问题。已补回归并修复，复审未决 0。脚本加载失败的边界见上节。

改动保留在当前工作树，未提交、推送或部署。

## 追加验收 · 帮助中心联系邮箱（2026-12-22）

David 本次指定仅在帮助中心公示协议中已有的邮箱，更新 site 002 原先只展示表单的约定。上文的普通页面截图与链接基线记录在本次追加前。

- 在 `cn/src/support.body.html` 的「联系我们」标题与共享表单之间增加「写信到 [privacy@meetpr.cn](mailto:privacy@meetpr.cn)，或在下面留言。」沿用 `sec__lead`、`more`。标题下留 8 px，表单上方沿用问答区的 14 px 间距，仅在该段设置下边距。共享表单、样式表和 App 内脚本均未改动。
- `cn/check.mjs` 在普通和 App 内模式共用 `checkSupport`，检查邮箱链接可见且目标恰为 `mailto:privacy@meetpr.cn`。原无邮箱断言移至 `/contact/`。先用旧产物跑定向检查，报「联系邮箱不可见或 mailto 链接错误」并退出 1。重建后定向检查退出 0。
- `python3 cn/build.py` 生成 9 页、76 个资源。相对本轮开工时的未提交工作树，85 个文件路径相同，只有 `cn/dist/support/index.html` 增加了与模板一致的一行。其余 84 个文件的 SHA-256 均未变。
- 目视核对 [普通模式手机截图](evidence/2026-12-22-legal-pages-in-app/support-web-390.png) 和 [App 内模式手机截图](evidence/2026-12-22-legal-pages-in-app/support-app-390.png) 及对应桌面画面。两种模式在 390×844 和 1440×900 均为单行，文案宽约 330/358 px、369/772 px，横向溢出为 0。邮箱通过 Playwright 点击可操作性检查，聚焦后按 Tab 进入「称呼」。两档下 `/contact/` 有无 `?from=app` 均保留表单，无邮箱链接。
- 本机 Chromium Headless Shell 1217，`CHROME_SINGLE_PROCESS=1`，沿用上文硬链接方式隔离自动截图。`node cn/check.mjs` 全量退出 0。首页动画、9 页两档、5 份协议、59 个站内页面和锚点、表单三态及两档 App 内递归检查通过。`node --check cn/check.mjs` 和 `git diff --check` 通过，Impeccable 扫描返回 `[]`。仅验证浏览器页面，未在真机唤起邮件客户端或发送邮件。
- 独立只读审查 **Standards** 无违规。审查建议集中管理间距，考虑到共享样式表改动会连带改变其他产物，保留局部下边距。**Spec** 无缺项。原工作树和分支保留，未提交、推送或部署。

## 上线记录 · 2026-12-22

- David 放行后合并 #36（`origin/master` = `8354ee3`），当天部署到 meetpr.cn。部署前线上 83 个文件与旧主干逐字节一致；新版 85 个文件，服务器上逐个校验通过，`._*` 为 0。
- 替换方式：`git archive origin/master:cn/dist` 解到同级临时目录，再两次改名。原站点整份留在 `/var/www/meetpr.bak-20261222`，回滚就是把两个目录名换回来。
- 线上核对：八页 200，不存在的路径 404，www 跳转正常。`?from=app` 下六页都没有导航，外链只剩邮箱和备案查询；普通打开时导航与定价链接照旧。`#injury-consent` 在平滑滚动结束后停在距顶 74 像素处，与普通打开一致。

## 隐私政策：两端都能撤回同意（2026-12-22）

- [#38](https://github.com/tianpingdeng112233-cell/meetpr-site/pull/38) 合并为 `803b5f21`。第 9 节「Android 应用还可以……撤回」改为「你还可以……撤回」，因为 iOS 1.0 (52) 补上了同样的入口。最近修订日期改为 2026-12-22，版本仍是 v2.4，用户不需要重新同意。
- 当天部署到 meetpr.cn，只替换 `privacy/index.html` 一个文件，替换前后哈希均已核对。旧文件备份在服务器 `/var/www/meetpr.bak-20261222-privacy/index.html`，回滚时拷回原处即可。
