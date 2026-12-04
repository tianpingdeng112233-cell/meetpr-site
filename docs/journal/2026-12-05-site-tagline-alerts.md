# 2026-12-05 · 官网两处文案与口号字号（site，T1）

> 本卡自包含；本文件同时是 JOURNAL，交付记录追加在文末。不 commit、不 push、不部署。本仓是公开仓库，不写凭证和内部地址。

David 12/05 定：官网预览里的两处改动都用。三处改动，都在 `cn/` 里：

1. `cn/src/index.body.html`：「写计划」一节第四条 `<b>追踪进度</b><span>随时查看学员的 e1RM、容量和 RPE 趋势。</span>` 改为 `<b>追踪预警</b><span>随时查看 e1RM、容量和 RPE 趋势，异常学员自动标出。</span>`。
2. `cn/src/site.css` 末尾加：
   ```css
   /* 12/04 David：首屏口号调大一档、颜色加深 */
   .hero__sub{font-size:26px;font-weight:500;color:var(--ink);letter-spacing:.02em;margin-top:16px}
   @media (max-width:767px){.hero__sub{font-size:21px;margin-top:12px}}
   ```
3. `cn/build.py` 的 `INCL` 里 `'学员异常提醒'` 改为 `'学员异常预警'`。

然后 `python3 cn/build.py` 重建 `cn/dist/`，跑 `node cn/check.mjs`（1440 与 390 无溢出、无脚本报错、协议逐字、链接可达），把首屏和「写计划」一节两种宽度的截图存到 `docs/journal/evidence/site-tagline/`。别的不改。

## 交付记录

- 「写计划」第四条已改为「追踪预警」，三个套餐均显示「学员异常预警」。首屏口号在桌面为 26px、手机为 21px，均使用 500 字重和正文墨色。
- `python3 cn/build.py` 生成 6 页、83 个资源。`node cn/check.mjs` 使用 Chromium Headless Shell 单进程检查本地产物，通过全部断言。六页在 1440×900 和 390×844 下均无横向溢出或脚本报错。三份协议与原文逐字一致，44 个站内页面或锚点、83 个静态资源均可达。试用、登录和备案链接目标正确，联系表单三态通过。
- 已逐张查看截图。两端首屏口号均完整显示在一行，「追踪预警」说明均可完整读到。[桌面首屏](evidence/site-tagline/home-1440.png) · [桌面写计划](evidence/site-tagline/home-plan-1440.png) · [手机首屏](evidence/site-tagline/home-390.png) · [手机写计划](evidence/site-tagline/home-plan-390.png)
- 一轮独立审查通过。Standards 核对了改动范围与样式哈希，Spec 核对了三处定稿与构建产物，均无发现。`git diff --check` 通过。
