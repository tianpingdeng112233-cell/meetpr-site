# 2026-12-23 · 常见问题：VIP 到期即停

David 2026-12-23 定：VIP 取消 3 天宽限，到期当天照常可用，第二天起停；最后 3 天工作台每天提醒。
首页常见问题两条随之改（`cn/src/index.body.html`，`python3 cn/build.py` 重出 `cn/dist/`）。`node cn/check.mjs` 通过。

**要和教练网页端、后端同一批上线**，不能先发。规格见 meetpr-plan-web `specs/062-vip-expiry-reminder`。

## 上线记录 · 2026-12-23

David 放行后合并 #41（`34f3fe6`），与教练网页端、后端同批上线。相对线上只差首页，因此只替换 `index.html`，替换前后哈希均已核对，五个页面 200。旧文件在服务器 `/var/www/meetpr.bak-20261223-home/index.html`，回滚时拷回原处。
