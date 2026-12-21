"""从定稿模板与仓库根目录的协议生成 meetpr.cn 静态站。"""
import base64
import hashlib
import json
import re
from functools import lru_cache
from pathlib import Path

TRIAL = 'https://app.meetpr.cn/coach/register'
LOGIN = 'https://app.meetpr.cn/coach/login'
CONTACT_API = 'https://app.meetpr.cn/public/contact-requests'

cn = Path(__file__).resolve().parent
src = cn / 'src'
dist = cn / 'dist'
assets = dist / 'assets'
assets.mkdir(parents=True, exist_ok=True)
generated = set()


def emit(name, data):
    path = Path(name)
    digest = hashlib.sha256(data).hexdigest()[:16]
    filename = f'{path.stem}.{digest}{path.suffix}'
    generated.add(filename)
    (assets / filename).write_bytes(data)
    return '/assets/' + filename


def resolve_assets(text):
    return re.sub(r'\{\{asset:([^}]+)}}', lambda m: asset(m[1]), text)


@lru_cache(maxsize=None)
def asset(name):
    path = src / ('app-doc.html' if name == 'plan-doc.html' else name)
    if path.suffix not in {'.js', '.html', '.css'}:
        return emit(name, path.read_bytes())
    text = path.read_text(encoding='utf-8')
    if path.name in {'app-doc.html', 'import-snap.html', 'track-snap.html'}:
        text = demo_labels(text)
    if name == 'track-snap.html':
        text = text.replace('/meetpr-wordmark.svg', asset('img/wordmark.svg'))
    if path.name == 'app-doc.html':
        text = prepare_snapshot(text)
        parts = re.split(r'(?=^<div class="L" id="L-|^<div id="cur">)', text, flags=re.M)
        assert parts[-1].startswith('<div id="cur">')
        layers = parts[1:-1]
        if name == 'plan-doc.html':
            # 定稿快照的每个分镜独占一层，写计划只使用编辑与发布两层。
            layers = [part for part in layers if part.startswith(('<div class="L" id="L-e3">', '<div class="L" id="L-g5">'))]
            assert len(layers) == 2
        else:
            # 直接点收起栏中的头像，不加载整份学员名单。
            layers = [part.replace('<div class="L"', '<div class="L" hidden', 1)
                      for part in layers if not part.startswith('<div class="L" id="L-r1">')]
            layers = share_weeks(layers)
        text = parts[0] + ''.join(layers) + parts[-1]
    if name == 'app-anim.js':
        frames = {p.stem: asset('app-anim/' + p.name)
                  for p in sorted((src / 'app-anim').iterdir()) if p.suffix in {'.webp', '.mp4'}}
        text = text.replace('{{animation-assets}}', json.dumps(frames, indent=2))
    text = resolve_assets(text)
    if path.suffix == '.html':
        def stylesheet(match):
            if not match[1].strip():
                return ''
            css = match[1]
            if path.name == 'app-doc.html':
                # 快照含整份工作台 CSS，只省略普通注释和规则间的空白。
                css = re.sub(r'/\*(?!\s*(?:!|IBM Plex)).*?\*/', '', css, flags=re.S)
                css = re.sub(r'\s*([{};])\s*', r'\1', css)
            href = emit(path.stem + '.css', css.encode())
            return f'<link rel="stylesheet" href="{href}">'
        text = re.sub(r'<style>(.*?)</style>', stylesheet, text, flags=re.S)
    return emit(name, text.encode())


TIERS = [
    ('入门版', 10, 249, '24.9', '刚开始独立带训的教练', False),
    ('成长版', 25, 449, '18', '学员稳定增加的教练', True),
    ('资深版', 50, 799, '16', '长期接近满员的教练', False),
]
INCL = ['专业力量举计划编辑器', '逐组视频反馈', '视频逐帧播放、打点、画线', '学员数据自动汇总追踪', '学员异常预警', '表格一键导入', '学员端 App 免费']


def tier(name, cap, price, per, who, main):
    cls = 'tier tier--main' if main else 'tier'
    btn = 'btn btn--block' if main else 'btn btn--ghost btn--block'
    badge = '<span class="badge">主推</span>' if main else ''
    incl = '<ul class="incl">' + ''.join(f'<li>{x}</li>' for x in INCL) + '</ul>'
    return f'''<div class="tier-wrap">{badge}<article class="{cls}">
          <span class="tier__ghost" aria-hidden="true">{cap}</span>
          <h3 class="tier__name">{name}<small>{cap} 人</small></h3>
          <p class="tier__for">{who}</p>
          <p class="tier__price"><i>¥</i>{price}<span>/ 月</span></p>
          <p class="tier__cap"><b>最多带 {cap} 位学员</b>满员折合约 ¥{per} / 学员 / 月</p>
          <a class="{btn}" href="{TRIAL}">免费试用一个月</a>
          {incl}
        </article></div>'''


def tiers():
    return '\n        '.join(tier(*t) for t in TIERS)


def nav():
    return f'''<nav class="nav" aria-label="主导航"><div class="wrap">
    <a class="nav__logo" href="/"><img src="{asset('img/wordmark.svg')}" alt="MeetPR"></a>
    <div class="nav__links"><a href="/#features">功能</a><a href="/#pricing">定价</a><a href="/#faq">常见问题</a><a href="/contact/">联系我们</a></div>
    <div class="nav__right"><a class="btn btn--sm btn--ghost" href="{LOGIN}">登录</a><a class="btn btn--sm" href="{TRIAL}">免费试用</a></div>
  </div></nav>'''


CLOSE = f'''<section class="close"><div class="wrap"><div class="close__card">
    <h2>从第一位学员开始</h2>
    <p>还有任何疑问？<a class="more" href="/contact/">联系我们</a></p>
    <a class="btn" href="{TRIAL}">免费试用一个月</a>
  </div></div></section>'''

def foot():
    return f'''<footer class="foot"><div class="wrap">
  <div class="foot__top">
    <img src="{asset('img/wordmark.svg')}" alt="MeetPR">
    <div class="foot__links"><a href="/#pricing">定价</a><a href="{LOGIN}">教练登录</a><a href="/privacy/">隐私政策</a><a href="/terms/">用户服务协议</a><a href="/contact/">联系我们</a><a href="/support/">帮助中心</a></div>
  </div>
  <div class="foot__bottom"><span>© 2026 竹越科技（杭州）有限公司</span><a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">浙ICP备2026105140号-1</a></div>
</div></footer><script src="{asset('nav.js')}"></script>'''


CUR_BIG = '#cur svg{transform:scale(1.7);transform-origin:3px 2px;filter:drop-shadow(0 2px 3px rgba(17,24,39,.35))}#cur i{left:-16px;top:-16px;width:38px;height:38px;border-width:3px}'
SNAP_RENAME = {'冬季力量期': '冬季储备期'}
STUDENTS = dict(zip(('许诺', '陈屿', '林可', '沈一舟', '唐蔚', '顾晨'), 'ABCDEF'))


def demo_labels(text):
    # 同时覆盖顶栏、头像、提示文字、导入弹窗和追踪页的学员选项。
    for name, letter in STUDENTS.items():
        text = text.replace(f'<small>学员</small> {name}', f'<small>学员</small> {letter}')
        text = text.replace(f'class="rail-avatar" aria-hidden="true">{name[0]}',
                            f'class="rail-avatar" aria-hidden="true">{letter}')
        text = text.replace(name, '学员 ' + letter)
    for old, new in SNAP_RENAME.items():
        text = text.replace(old, new)
    return re.sub(r'已暂存 \d{1,2}:\d{2}', '已暂存 20:01', text)


def share_weeks(layers):
    """只合并相邻周标签之间逐字相同、没有镜头标记的整周。末周连着侧栏，保留原文。"""
    sources = {}
    result = []
    for layer in layers:
        parts = re.split(r'(?=<div class="block-week )', layer)
        for i, week in enumerate(parts[1:-1], 1):
            if 'data-k="' in week:
                continue
            if week in sources:
                parts[i] = f'<template data-week-copy="{sources[week]}"></template>'
            else:
                key = len(sources)
                sources[week] = key
                parts[i] = week.replace('<div ', f'<div data-week-source="{key}" ', 1)
        result.append(''.join(parts))
    return result


@lru_cache(maxsize=1)
def prepare_snapshot(text):
    # 教练工作台的数字用首页已有的 Archivo，提醒铃铛用 Plex Sans 600。
    def used_font(match):
        rule = match[0]
        if '"Archivo"' in rule:
            # 官网与快照均使用默认字宽 100，复用同一份保留完整字重轴的字体。
            return re.sub(r'data:font/ttf;base64,[A-Za-z0-9+/=]+', asset('Archivo-VF.ttf'), rule)
        if '"IBM Plex Sans"' in rule and 'font-weight: 600;' in rule:
            return rule
        return ''
    text = re.sub(r'@font-face\s*\{[^}]*\}', used_font, text)
    assert text.count('</style></head>') == 1
    text = text.replace('</style></head>', CUR_BIG + '</style></head>')

    def unpack(match):
        ext = {'font/ttf': 'ttf', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg'}[match[1]]
        data = base64.b64decode(match[2], validate=True)
        if ext == 'svg' and data == (src / 'img/wordmark.svg').read_bytes():
            return asset('img/wordmark.svg')
        return emit('snapshot.' + ext, data)
    return re.sub(r'data:([^;,]+);base64,([A-Za-z0-9+/=]+)', unpack, text)


def mac_keys():
    """卖点三那台 MacBook 的键盘：按真实键位排的 SVG（每行 14.5 个键宽），铝色机身从键缝里露出来。"""
    P, G = 10, 0.9                       # 键距、键缝
    rows = [[1.5] + [1] * 12 + [1],                                   # esc + F1–F12 + 指纹键（新款是全高）
            [1] * 13 + [1.5], [1.5] + [1] * 13, [1.75] + [1] * 11 + [1.75], [2.25] + [1] * 10 + [2.25]]
    out, y = [], 0
    for i, r in enumerate(rows):
        h, x = P - G, 0
        for w in r:
            out.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w * P - G:.2f}" height="{h:.2f}" rx="1.3"/>')
            x += w * P
        y += h + G
    x = 0
    for w in [1, 1, 1, 1.25, 5, 1.25, 1]:                             # fn ctrl opt cmd 空格 cmd opt
        out.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w * P - G:.2f}" height="{P - G:.2f}" rx="1.3"/>')
        x += w * P
    hh = (P - G - G) / 2                                              # 方向键：左右半高在下，上下各半高
    out.append(f'<rect x="{x:.2f}" y="{y + hh + G:.2f}" width="{P - G:.2f}" height="{hh:.2f}" rx="1.1"/>')
    out.append(f'<rect x="{x + P:.2f}" y="{y:.2f}" width="{P - G:.2f}" height="{hh:.2f}" rx="1.1"/>')
    out.append(f'<rect x="{x + P:.2f}" y="{y + hh + G:.2f}" width="{P - G:.2f}" height="{hh:.2f}" rx="1.1"/>')
    out.append(f'<rect x="{x + 2 * P:.2f}" y="{y + hh + G:.2f}" width="{P - G:.2f}" height="{hh:.2f}" rx="1.1"/>')
    H = y + P - G
    return (f'<svg viewBox="0 0 {14.5 * P - G:.2f} {H:.2f}" preserveAspectRatio="none" aria-hidden="true">'
            '<defs><linearGradient id="mk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232933"/><stop offset="1" stop-color="#0d1015"/></linearGradient></defs>'
            f'<g fill="url(#mk)" stroke="#05070a" stroke-width=".25">{"".join(out)}</g></svg>')


def mac_slab(n, step, top, bottom, shrink=3):
    """把同一块圆角板沿厚度方向叠 n 层，叠出带圆角的实体（CSS 3D 的平面拼不出圆角边）。颜色从 top 过渡到 bottom，最底下几层略收一点，像倒过角。"""
    def mix(k):
        a, c = [int(top[i:i + 2], 16) for i in (1, 3, 5)], [int(bottom[i:i + 2], 16) for i in (1, 3, 5)]
        return '#' + ''.join(f'{round(a[i] + (c[i] - a[i]) * k):02x}' for i in range(3))
    out = []
    for i in range(1, n + 1):
        inset = max(0, i - (n - shrink)) * 0.09
        out.append(f'<i style="transform:translateZ({-i * step:.3f}em);inset:{inset:.2f}em;background:{mix(i / n)}"></i>')
    return ''.join(out)


def build(body, out, title, desc, lang='zh-CN', sub=False):
    body = (body.replace('{{nav}}', nav()).replace('{{footer}}', foot())
            .replace('{{contact-form}}', template('contact-form').rstrip())
            .replace('{{close}}', CLOSE).replace('{{tiers-full}}', tiers())
            .replace('{{trial}}', TRIAL).replace('{{root}}', '/').replace('{{contact}}', '/contact/')
            .replace('{{contact-api}}', CONTACT_API)
            .replace('{{mac-keys}}', mac_keys())
            .replace('{{mac-base-slab}}', mac_slab(14, 0.085, '#e4e6ea', '#6f747e'))
            .replace('{{mac-lid-slab}}', mac_slab(6, 0.08, '#dfe2e6', '#9a9fa8', 1))
            .replace('{{mac-desk-slab}}', mac_slab(12, 0.14, '#e8d6ba', '#b08f64', 2)))
    if out in ('index.html', 'contact/index.html', 'support/index.html'):
        body += f'\n<script defer src="{asset("site-counts.js")}"></script>'
    styles = ['site.css', 'page.css'] if sub else ['site.css']
    links = '\n'.join(f'<link rel="stylesheet" href="{asset(name)}">' for name in styles)
    if not sub:
        poster = asset('img/feat-plan-full-n.webp')
        links += f'\n<link rel="preload" as="image" fetchpriority="high" href="{poster}">'
        body = body.replace('<script src=', '<script defer src=')
    cattr = ' class="sub"' if sub else ''
    root_class = '' if sub else ' class="home"'
    html = f'''<!doctype html>
<html lang="{lang}"{root_class}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{links}
</head>
<body{cattr}>
{resolve_assets(body)}
</body>
</html>
'''
    assert '{{' not in html, out
    path = dist / out
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(html, encoding='utf-8')


def legal(out, title, lang='zh-CN', toc_label='目录'):
    s = (cn.parent / out).read_text(encoding='utf-8')
    main = s[s.index('<main>') + 6:s.index('</main>')]
    main = re.sub(r'(\bhref="(?:https://meetpr\.cn)?/(?:contact|privacy(?:/en)?|terms))"', r'\1/"', main)
    head, rest = main[:main.index('</header>')], main[main.index('</header>') + 9:]
    h1 = re.search(r'<h1>(.*?)</h1>', head, re.S).group(1)
    meta = re.search(r'<p class="meta">(.*?)</p>', head, re.S).group(1)
    toc = []

    def sid(m):
        anchor = f's{len(toc) + 1}'
        toc.append((anchor, re.sub(r'<[^>]+>', '', m.group(1))))
        return f'<h2 id="{anchor}">{m.group(1)}</h2>'
    rest = re.sub(r'<h2>(.*?)</h2>', sid, rest, flags=re.S)
    links = ''.join(f'<a href="#{i}">{x}</a>' for i, x in toc)
    body = ('{{nav}}\n<main class="doc">\n  <header class="doc__head"><div class="wrap">\n'
            f'    <h1>{h1}</h1>\n    <p class="doc__meta">{meta}</p>\n  </div></header>\n'
            f'  <div class="wrap doc__grid">\n    <nav class="doc__toc" aria-label="{toc_label}"><p>{toc_label}</p>{links}</nav>\n'
            f'    <article class="doc__body">{rest}</article>\n  </div>\n</main>\n{{{{footer}}}}\n<script src="{{{{asset:doc-toc.js}}}}"></script>')
    return build(body, out, title, h1, lang=lang, sub=True)


def template(name):
    return (src / (name + '.body.html')).read_text(encoding='utf-8')


build(template('index'), 'index.html', 'MeetPR｜一站式力量举带训平台',
      'MeetPR 是给力量举教练用的带训平台：网页上排计划，学员在 App 里记录和拍视频，教练逐组看视频给反馈。教练版 ¥249/月起，学员免费。')
build(template('contact'), 'contact/index.html', '联系我们｜MeetPR', '试用、VIP、发票或 50 人以上开通，在这里留言。', sub=True)
build(template('support'), 'support/index.html', '帮助中心｜MeetPR', '查看 MeetPR 学员常见问题，或留言联系我们。', sub=True)
build(template('404'), '404.html', '页面不存在｜MeetPR', '页面不存在', sub=True)
legal('privacy/index.html', 'MeetPR 隐私政策')
legal('privacy/en/index.html', 'MeetPR Privacy Policy', lang='en', toc_label='Contents')
legal('privacy/collection/index.html', 'MeetPR 个人信息收集清单')
legal('privacy/sdk/index.html', 'MeetPR 第三方 SDK 与合作方清单')
legal('terms/index.html', 'MeetPR 用户服务协议')

# 等所有页面生成后，清理旧版本的哈希资源。
for path in assets.iterdir():
    if re.fullmatch(r'.+\.[a-f0-9]{16}\.\w+', path.name) and path.name not in generated:
        path.unlink()
print(f'生成 9 页、{len(generated)} 个资源 → cn/dist/')
