# 2026-12-05 · 官网「免费试用」指向 /coach/register（site，T0）

> 本卡自包含；交付记录追加在文末。不 commit、不 push、不部署。公开仓库，不写凭证和内部地址。

David 2026-12-05：教练工作台移到 `app.meetpr.cn/coach`，注册页改为 `app.meetpr.cn/coach/register`。把 `cn/build.py` 顶部 `TRIAL` 常量从 `https://app.meetpr.cn/coach` 改为 `https://app.meetpr.cn/coach/register`（`LOGIN` 不变），`python3 cn/build.py` 重建 `cn/dist/`，跑 `node cn/check.mjs`。确认产物里所有「免费试用」「免费试用一个月」都指向新地址、没有遗漏的旧地址。

## 交付记录

- 已更新 `cn/build.py` 的 `TRIAL` 和 `cn/check.mjs` 的对应断言。新断言在旧产物上按预期失败，实际目标为 `/coach`。
- `python3 cn/build.py` 重建 6 页、83 个资源。逐页核对，6 个「免费试用」和 5 个「免费试用一个月」均指向 `https://app.meetpr.cn/coach/register`，产物中旧试用地址残留 0 处。12 个登录入口均指向 `/coach/login`。
- `node cn/check.mjs` 使用 Chromium Headless Shell 单进程运行通过。6 页在 1440 和 390 像素宽度下均无横向溢出或脚本错误，三份协议正文、44 个站内页面或锚点及联系表单三态检查通过。
