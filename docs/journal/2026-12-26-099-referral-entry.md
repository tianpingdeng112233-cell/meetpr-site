# 2026-12-26 · 导航加「推荐返现」入口（spec 099 追加）

规格正文在 MeetPR-backend `specs/099-referral-rebate/SPEC.md`，稿是 meetpr-plan-web `specs/065-referral-rebate/approved/推荐返现-屏幕稿.html` 的 N1、N2。

- 「登录」左边加金色的「推荐返现」，链到 `https://app.meetpr.cn/referral`，样式同教练工作台顶栏入口、不带右半边文字。改动在 `cn/build.py` 的 `nav()` 和 `cn/src/site.css`，`cn/dist/` 是重出的产物。
- 稿 N2 的手机导航画了三道杠；现网手机导航没有菜单，是字标加「登录」「免费试用」。按规格验收「不挤掉登录、免费试用」保留两颗按钮，520 宽以下把按钮和字标收小。
- 320、360、375、430、768、820、1024、1440 八档宽度无横向溢出，四个元素不重叠（截图在 `evidence/099/`）。`node cn/check.mjs`、`node cn/check-home-load.mjs` 通过。
- 从 App 打开的协议页仍不显示导航。

**不能先发**：`REFERRAL_ENABLED` 打开的当天再合并、部署；在那之前线上官网不出现这个入口。回退是把上一版 `cn/dist/` 拷回去。

## 上线记录 · 2026-12-27

活动开关已开，David 放行后合并 #43（`dba9d71`）并部署 meetpr.cn。部署前线上 85 个文件与主干逐个一致；上传后哈希核对一致再换目录。九个地址状态正常，手机宽度下点「推荐返现」能进活动页，#44 的计划归属文案仍在。

旧站在服务器 `/var/www/meetpr.bak-20261227-referral/`，回滚时和 `/var/www/meetpr` 对调目录名。
