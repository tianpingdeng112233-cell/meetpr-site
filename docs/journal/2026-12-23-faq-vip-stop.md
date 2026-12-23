# 2026-12-23 · 常见问题：VIP 到期即停

David 2026-12-23 定：VIP 取消 3 天宽限，到期当天照常可用，第二天起停；最后 3 天工作台每天提醒。
首页常见问题两条随之改（`cn/src/index.body.html`，`python3 cn/build.py` 重出 `cn/dist/`）。`node cn/check.mjs` 通过。

**要和教练网页端、后端同一批上线**，不能先发。规格见 meetpr-plan-web `specs/062-vip-expiry-reminder`。
