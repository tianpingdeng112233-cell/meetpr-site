# meetpr.cn 压缩与缓存头 · 2026-12-08

David 当天要求在首页加载修复（#17）之后把服务器的压缩和缓存头补上。只改服务器 nginx 配置，站点文件没动。

## 改前

nginx 只对 `text/html` 压缩。样式、脚本、SVG、字体按原始大小发送；`.ttf` 的类型是 `application/octet-stream`；所有响应都没有 `Cache-Control`。

## 改动

站点配置的 443 `server` 块里，原来的 `location /` 换成下面这段：

```nginx
gzip_vary on;
gzip_comp_level 6;
gzip_min_length 1024;
gzip_types text/css application/javascript image/svg+xml application/json font/ttf;

# /assets/ 下的文件名带内容哈希，内容变了文件名就变
location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
}

# 页面每次向服务器确认是否有新版，上线后立刻生效
location / {
    add_header Cache-Control "no-cache";
    try_files $uri $uri/ =404;
}
```

另加 `/etc/nginx/conf.d/meetpr-types.conf`，把 `.ttf` 标成 `font/ttf`，否则压缩规则认不出它：

```nginx
types {
    font/ttf ttf;
}
```

改前的站点配置备份在服务器 `/root/nginx-backup-20261208/meetpr.cn`。回滚：把它复制回 `/etc/nginx/sites-enabled/meetpr.cn`，删掉 `conf.d/meetpr-types.conf`，`nginx -t` 后 `systemctl reload nginx`。备份不要放进 `sites-enabled/`，那个目录下的文件都会被当成配置加载。

## 线上核对

`nginx -t` 通过后重载。带 `Accept-Encoding: gzip` 请求：

| 资源 | 改前传输 | 改后传输 | Cache-Control |
| --- | ---: | ---: | --- |
| `site.*.css` | 38,719 B | 12,034 B | immutable，一年 |
| `app-doc.*.css` | 254,904 B | 49,691 B | immutable，一年 |
| `Archivo-VF.*.ttf` | 658,596 B | 253,910 B | immutable，一年 |
| `wordmark.*.svg` | 17,881 B | 7,210 B | immutable，一年 |
| `hero.*.js` | 15,308 B | 6,085 B | immutable，一年 |
| 首页 HTML | 已压缩 | 6,412 B | no-cache |

- webp、mp4 不压缩，带一年缓存；mp4 的 Range 请求仍返回 206。
- 首页带 `If-None-Match` 返回 304；不存在的路径仍是 404 且不带缓存头；`/coach` 与 `www` 的 301 不变。
- 解压后的 `site.*.css` 与 `Archivo-VF.*.ttf` 的 SHA-256 与文件名里的哈希一致。
- Chromium 首次打开并滚完全页：84 个请求，传输约 2.8 MB（#17 之前同样走一遍约 4.8 MB，其中一部分降幅来自 #17 不再重复加载整份快照）。同一浏览器再开一次：传输不到 1 KB。
- 八节入场复测与上线时一致，脚本无报错，nginx 错误日志无新增。

## 没做

- 字体仍是 `.ttf`；换成 woff2 能再小一截，但要改构建，另算。
- 用了 `immutable` 之后，`/assets/` 下的文件只能靠改名更新。`cn/build.py` 产出的文件名都带内容哈希，满足这个前提；以后手工往 `/assets/` 放文件要遵守同一规则。

## 追加：开启 HTTP/2（同日，David 确认）

443 的两条 `listen` 行各加一个 `http2`（nginx 1.24 用这种写法；`http2 on;` 是 1.25.1 之后才有的）：

```nginx
listen [::]:443 ssl http2 ipv6only=on;
listen 443 ssl http2;
```

改前配置备份在服务器 `/root/nginx-backup-20261208/meetpr.cn.pre-http2`（已含上面的压缩与缓存头）。回滚：复制回 `/etc/nginx/sites-enabled/meetpr.cn`，`nginx -t` 后 `systemctl reload nginx`。

线上核对：`curl --http2` 协商到 HTTP/2，`--http1.1` 仍返回 200；`/`、`/contact/`、`/support/`、`/privacy/`、`/privacy/en/`、`/terms/` 均 200，不存在路径 404；压缩与缓存头、`www` 与 `/coach` 的 301、80 端口跳转、mp4 的 206 都不变。Chromium 首次打开并滚完全页，全部资源走 h2，84 个请求、约 2.8 MB、脚本无报错；八节入场复测提前露出仍为 0 px。没有做开启前后的加载耗时对照，不给提速数字。
