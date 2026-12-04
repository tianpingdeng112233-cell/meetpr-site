# 2026-12-04 · 官网内链补尾斜杠（site，T0）

> 2026-12-04 URL 审计第 3 项。公开仓库，不写凭证和内部地址。

meetpr.cn 站内指向 `/contact`、`/privacy`、`/privacy/en`、`/terms` 的链接没带尾斜杠，nginx 每次点击都要先 301 到带斜杠的目录地址。改为直接链接 `/contact/` 等。仓根 `privacy/`、`terms/` 同时发布到 meetpr.app，不改；导入国内站时在 `cn/build.py` 的 `legal()` 里统一补斜杠。

## 交付记录

- `cn/build.py` 导航、页脚、`{{contact}}` 与协议正文导入，`cn/src/contact.body.html` 隐私政策链接改为带斜杠；`cn/check.mjs` 链接断言改为接受目录页的带斜杠写法。
- `python3 cn/build.py` 重建：产物只变了 35 处 href（`/contact/` 16、`/privacy/` 11、`/privacy/en/` 1、`/terms/` 7），83 个资源哈希不变，不带斜杠的残留 0 处。
- `node cn/check.mjs` 通过：协议 3/3，六页 × 两种宽度无溢出、无脚本错误，站内页面和锚点 44 个，表单三态通过。
- 部署：按 README「meetpr.cn（阿里云轻量）」由 David 备份后整体替换 `/var/www/meetpr/`。
