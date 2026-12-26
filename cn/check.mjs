import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, readdir, stat } from 'node:fs/promises';

const cn = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(cn, 'dist');
const evidence = path.join(cn, '../docs/journal/evidence');
const shooter = path.join(homedir(), 'Projects/scratch/2026-11-29-coach-user-path/env/shooter');
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', { paths: [cn, shooter] }));
const origin = 'https://meetpr.test';
const api = 'https://app.meetpr.cn/public/contact-requests';

async function checkForm(page, name, width) {
  const calls = [];
  let respond;
  await page.route(api, route => {
    const req = route.request();
    calls.push([req.method(), req.headerValue('content-type'), req.postDataJSON()]);
    respond = (status) => status ? route.fulfill({ status, json: { ok: status === 201 } }) : route.abort();
  });
  const button = page.getByRole('button', { name: '提交', exact: true });
  await button.click();
  assert.equal(await page.locator('.field__err:visible').count(), 2);
  await page.locator('#f-name').fill('  测试  ');
  await page.locator('#f-reach').fill('test-contact');
  await page.locator('#f-msg').fill('测试留言');
  const failure = page.getByText('提交没成功，请稍后再试');
  for (const [index, status] of [429, 0, 201].entries()) {
    await button.click();
    await page.waitForFunction(() => document.querySelector('button[type=submit]').disabled, null, { timeout: 2500 });
    await page.locator('form').evaluate(form => form.requestSubmit());
    await page.waitForTimeout(100);
    assert.equal(calls.length, index + 1);
    const [method, type, payload] = calls.at(-1);
    assert.equal(method, 'POST');
    assert.equal(await type, 'application/json');
    assert.deepEqual(payload, { name: '测试', reach: 'test-contact', message: '测试留言' });
    if (index === 0) await capture(page, name + '-submitting', width);
    await respond(status);
    if (status !== 201) {
      await failure.waitFor();
      if (index === 0) await capture(page, name + '-error', width);
      assert(await button.isEnabled());
      assert.equal(await page.locator('#f-name').inputValue(), '  测试  ');
      assert.equal(await page.locator('#f-reach').inputValue(), 'test-contact');
      assert.equal(await page.locator('#f-msg').inputValue(), '测试留言');
    }
  }
  await page.getByRole('heading', { name: '已收到你的留言' }).waitFor();
  await capture(page, name + '-success', width);
  await page.unroute(api);
}

const legalPages = ['/privacy', '/privacy/en', '/privacy/collection', '/privacy/sdk', '/terms'];
const pages = ['/', '/contact', '/support', ...legalPages, '/404.html'];
const directoryPages = pages.filter(url => url !== '/' && !url.endsWith('.html'));
const assets = await readdir(path.join(dist, 'assets'));
const files = new Map(pages.map(url => [
  url, path.join(dist, url.endsWith('.html') ? url : url + '/index.html')
]));
for (const file of assets) files.set('/assets/' + file, path.join(dist, 'assets', file));

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.ttf': 'font/ttf'
};

async function checkAssets() {
  const { createHash } = await import('node:crypto');
  const used = new Set();
  for (const [url, file] of files) {
    const data = await readFile(file);
    if (url.startsWith('/assets/')) {
      const hash = createHash('sha256').update(data).digest('hex').slice(0, 16);
      assert(file.endsWith('.' + hash + path.extname(file)), file);
    }
    if (!/\.(?:html|css|js)$/.test(file)) continue;
    const text = data.toString();
    assert(!/data:[^;,\s]+;base64,[a-z\d+/=]{4097}/i.test(text), file);
    for (const [target] of text.matchAll(/\/assets\/[\w.-]+/g)) {
      assert(files.has(target), url + ' → ' + target);
      used.add(target);
    }
  }
  assert.equal(used.size, assets.length, '检测到未使用的产物');
  console.log('哈希、静态引用与资源可达', used.size);
}

// 用真实浏览器请求本地产物。通过 Playwright 提供应答，不需要监听端口或访问公网。
async function serve(route, errors) {
  const req = route.request(), url = new URL(req.url());
  if (url.origin !== origin) {
    errors.push('意外的外站请求 ' + url.origin + url.pathname);
    return route.abort();
  }
  const key = url.pathname.replace(/\/(?:index\.html)?$/, '') || '/';
  const file = files.get(key) || files.get('/404.html');
  let body = await readFile(file), status = files.has(key) ? 200 : 404;
  const headers = { 'content-type': types[path.extname(file)] };
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers().range || '');
  if (range && status === 200) {
    const size = body.length, start = Number(range[1]);
    const end = range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    headers['content-range'] = `bytes ${start}-${end}/${size}`;
    headers['accept-ranges'] = 'bytes';
    body = body.subarray(start, end + 1);
    status = 206;
  }
  if (status === 404 && key !== '/missing-site-check') errors.push('404 ' + key);
  await route.fulfill({ status, headers, body });
}

async function checkLinks(page, links) {
  assert(await page.locator('.nav').isVisible(), page.url() + ' 官网主导航不可见');
  assert.deepEqual(await page.locator('.nav a, .foot a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href'))), [
    '/', '/#features', '/#pricing', '/#faq', '/contact/',
    'https://app.meetpr.cn/referral', 'https://app.meetpr.cn/coach/login', 'https://app.meetpr.cn/coach/register',
    '/#pricing', 'https://app.meetpr.cn/coach/login', '/privacy/', '/terms/', '/contact/', '/support/',
    'https://beian.miit.gov.cn/'
  ]);
  const help = page.getByRole('contentinfo').getByRole('link', { name: '帮助中心', exact: true });
  assert(await help.isVisible(), page.url() + ' 页脚缺少帮助中心');
  assert.equal(await help.getAttribute('href'), '/support/');
  for (const link of await page.locator('a').evaluateAll(nodes => nodes.map(a => [a.href, a.textContent.trim()]))) {
    const [href, label] = link;
    if (/^免费试用/.test(label)) assert.equal(href, 'https://app.meetpr.cn/coach/register');
    if (['登录', '教练登录'].includes(label)) assert.equal(href, 'https://app.meetpr.cn/coach/login');
    if (label === '浙ICP备2026105140号-1') assert.equal(href, 'https://beian.miit.gov.cn/');
    const url = new URL(href);
    assert(!url.searchParams.has('from'), page.url() + ' 官网链接误带来源参数 ' + href);
    if (url.origin !== origin) continue;
    const key = directoryPages.find(dir => dir + '/' === url.pathname) ?? url.pathname;
    const file = files.get(key);
    assert(file, href);
    if (url.hash) {
      const html = await readFile(file, 'utf8');
      assert(html.includes('id="' + decodeURIComponent(url.hash.slice(1)) + '"'), href);
    }
    links.add(url.pathname + url.hash);
  }
}

async function checkSupport(page) {
  const main = page.getByRole('main');
  assert.equal(await main.getByRole('heading', { level: 1 }).innerText(), '帮助中心');
  assert.deepEqual(await main.getByRole('heading', { level: 2 }).allInnerTexts(), ['学员常见问题', '联系我们']);
  const lines = (await main.locator('dl').innerText()).split(/\n+/);
  assert.deepEqual(lines, [
    '怎么绑定教练？', '找你的教练要邀请码，登录后按提示输入。',
    '视频没传上去怎么办？', '视频先存在手机里，不会丢。连上网后回到那一组，点视频重试。',
    '换手机后记录还在吗？', '在。用同一个账号登录就能看到。',
    '怎么导出或删除我的数据？', '设置 → 导出训练数据；注销账号会删除账号和全部数据。'
  ]);
  const section = main.locator('section').filter({ has: page.getByRole('heading', { name: '联系我们' }) });
  const email = section.getByRole('link', { name: 'privacy@meetpr.cn', exact: true });
  assert(await email.isVisible() && await email.getAttribute('href') === 'mailto:privacy@meetpr.cn',
    page.url() + ' 联系邮箱不可见或 mailto 链接错误');
  assert(await section.locator('form').isVisible(), '/support/ 联系我们缺少表单');
}

async function checkLegal(page, url) {
  const canonical = await readFile(path.join(cn, '..', url, 'index.html'), 'utf8');
  const equal = await page.evaluate(html => {
    const source = new DOMParser().parseFromString(html, 'text/html').querySelector('main');
    const dest = document.querySelector('main.doc');
    const header = source.querySelector('header');
    const sameHeader = ['h1', 'p'].every(sel =>
      header.querySelector(sel).textContent === dest.querySelector('header ' + sel).textContent);
    header.remove();
    return sameHeader && source.textContent.trim() === dest.querySelector('article').textContent.trim();
  }, canonical);
  assert(equal, url + ' 协议逐字比对');
}

async function checkInApp(page) {
  const allowed = [...legalPages, '/support'].map(url => url + '/');
  const visits = new Set(['/privacy/?from=app', '/terms/?from=app']);
  for (const path of visits) {
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200);
    const url = new URL(page.url()).pathname.slice(0, -1);
    assert(await page.locator('.nav').isHidden(), url + ' App 内仍显示主导航');
    assert.equal(await page.locator('main').evaluate(el => el.getBoundingClientRect().top), 0, url + ' 导航仍占位');
    const footer = page.locator('.foot');
    assert.equal((await footer.innerText()).replace(/\s+/g, ' ').trim(),
      '© 2026 竹越科技（杭州）有限公司 浙ICP备2026105140号-1');
    assert.equal(await footer.locator('a:visible').count(), 1);
    assert.equal(await footer.locator('a:visible').getAttribute('href'), 'https://beian.miit.gov.cn/');
    if (legalPages.includes(url)) await checkLegal(page, url);
    if (url === '/support') {
      await checkSupport(page);
      await checkForm(page, 'support-in-app', page.viewportSize().width);
      assert.match(await page.locator('.done:visible').innerText(), /返回首页/);
      assert.equal(await page.locator('.done a').count(), 0);
    }

    // 也查暂时隐藏的正文链接，例如帮助中心提交成功后才出现的「返回首页」。
    const links = page.locator('a[href]:visible, main a[href]');
    for (const href of await links.evaluateAll(nodes => nodes.map(a => a.href))) {
      const target = new URL(href);
      if (target.protocol === 'mailto:' || href === 'https://beian.miit.gov.cn/') continue;
      const edge = path + ' → ' + href;
      assert([origin, 'https://meetpr.cn'].includes(target.origin), edge);
      assert(allowed.includes(target.pathname), edge);
      assert.equal(target.searchParams.get('from'), 'app', edge);
      assert.notEqual(target.hash, '#pricing', edge);
      visits.add(target.pathname + target.search);
    }
  }
  assert.deepEqual(new Set([...visits].map(path => new URL(path, origin).pathname)), new Set(allowed));

  await page.goto(origin + '/privacy/?from=app#injury-consent');
  await page.waitForFunction(() => {
    const rect = document.querySelector('#injury-consent:target')?.getBoundingClientRect();
    return rect && rect.top >= 0 && rect.bottom <= innerHeight;
  }, null, { timeout: 5000 });
  if (page.viewportSize().width >= 1024) {
    const toc = page.locator('.doc__toc a[href="#s1"]');
    await toc.click();
    await page.waitForURL(origin + '/privacy/?from=app#s1');
    await page.locator('.doc__toc a.is-on[href="#s1"]').waitFor();
    await page.goto(origin + '/privacy/index.html?from=app');
    assert(await toc.isVisible(), '显式 index.html 入口的目录链接丢失');
  }
  console.log('App 内导航、页脚、递归链接、帮助表单与锚点通过', page.viewportSize().width, [...visits]);
}

async function capture(page, name, width, fullPage = false) {
  const directory = path.join(evidence, name.startsWith('support') ? '002' : '001');
  await page.screenshot({ path: path.join(directory, name + '-' + width + '.png'), fullPage });
}

async function checkReview(page, section) {
  const { width, height } = page.viewportSize();
  const size = `${width}×${height}`;
  assert(await section.locator('.cmp').isVisible(), size + ' 告别微信与表格：.cmp 不可见');
  assert.equal(await page.locator('.mac').count(), 0);
  if (width >= 1024) {
    const zoom = await section.locator('.wrap').evaluate(el => el.style.zoom);
    const font = await section.locator('.cmp-grid').evaluate(el => getComputedStyle(el).fontSize);
    console.log(size, '.cmp-grid', font, '.wrap style.zoom', JSON.stringify(zoom));
    assert.equal(zoom, '', size + ' 对照卡被整体缩小');
    assert(parseFloat(font) >= 11.5, size + ' 对照卡字号过小');
  }
  const panels = section.locator('.cmp .ws');
  assert.equal(await panels.count(), 3);
  const overflow = await panels.locator('*:visible').evaluateAll(nodes => nodes.filter(el => {
    const box = el.getBoundingClientRect();
    const frame = el.closest('.ws').getBoundingClientRect();
    return box.left < frame.left - 1 || box.top < frame.top - 1 ||
      box.right > frame.right + 1 || box.bottom > frame.bottom + 1;
  }).map(el => el.outerHTML.slice(0, 100)));
  assert.deepEqual(overflow, [], size + ' 对照卡元素超出 .ws');

  if (width <= 430) {
    const issues = await section.locator('.cmp-card--main').evaluate(card => {
      const box = selector => card.querySelector(selector).getBoundingClientRect();
      const inside = (r, frame) => r.width > 0 && r.height > 0 &&
        r.left >= frame.left && r.right <= frame.right && r.top >= frame.top && r.bottom <= frame.bottom;
      const range = document.createRange();
      const textBox = el => {
        range.selectNodeContents(el);
        return range.getBoundingClientRect();
      };
      const problems = [];
      const scene = box('.cmp-old');
      const rows = [...card.querySelectorAll('.sheet tr')];
      if (rows.length !== 4 || rows.some(row => row.cells.length !== 4 || !inside(row.getBoundingClientRect(), scene))) {
        problems.push('表格未完整显示四行');
      }
      const covers = ['.question', '.wechat-video'].map(selector => [selector, box(selector)]);
      for (const td of card.querySelectorAll('.sheet td')) {
        const r = textBox(td);
        if (!inside(r, scene)) problems.push(td.textContent + ' 未完整显示');
        for (const [selector, cover] of covers) {
          if (r.left < cover.right && r.right > cover.left && r.top < cover.bottom && r.bottom > cover.top) {
            problems.push(selector + ' 遮挡 ' + td.textContent);
          }
        }
      }
      // 选中组的动作和重量各占一行，普通组的动作和组次同行。
      const plan = box('.rv-plan');
      const lines = card.querySelectorAll('.rv-plan p:not(.current-set), .current-set > strong, .current-set > b');
      if (lines.length !== 4) problems.push('计划栏缺行');
      for (const line of lines) {
        const r = textBox(line);
        if (r.height > parseFloat(getComputedStyle(line).lineHeight) + 1 || !inside(r, plan)) {
          problems.push(line.innerText.replace(/\s+/g, ' ') + ' 折行或越界');
        }
      }
      if (!inside(box('.rv-player time'), box('.rv-player'))) problems.push('时间超出播放器');
      return problems;
    });
    assert(!issues.length, size + ' 计划反馈：' + issues.join('，'));
    console.log(size, '计划反馈：表格四行完整无遮挡，计划各行无折行，时间在播放器内');
  }
}

async function checkHome(page, width) {
  const desktop = width === 1440;
  assert.equal(await page.locator('html').evaluate(el => el.classList.contains('snap')), desktop);
  const hero = page.frameLocator('#app');
  if (desktop) {
    await hero.locator('#L-g1').waitFor({ state: 'attached' });
    await page.waitForFunction(() => document.querySelector('#app').contentDocument.querySelector('.L.on'));
  } else {
    assert(await page.locator('.stage__thumb').isVisible());
    assert.equal(await page.locator('#app').getAttribute('src'), null);
  }
  await capture(page, 'home', width);
  if (desktop) {
    await page.waitForFunction(() => window.__loopMs > 0, null, { timeout: 35000 });
    const loopMs = await page.evaluate(() => window.__loopMs);
    assert(loopMs <= 30000, '首屏循环超时 ' + loopMs + ' ms');
    console.log('首屏完整循环', loopMs, 'ms');
  }
  const sections = page.locator('main > section');
  const names = ['plan', 'app', 'review', 'pricing', 'steps', 'trial-vs-vip', 'faq', 'close'];
  assert.equal(await sections.count(), names.length);
  for (const [i, name] of names.entries()) {
    await sections.nth(i).evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
    if (name === 'plan') {
      if (desktop) {
        const plan = page.frameLocator('.shot__live iframe');
        const entry = plan.locator('.block-plan-menu .plan-menu-new');
        const editor = plan.locator('#L-e3.pa-on .block-edit-head');
        const action = plan.locator('#L-g5.pa-on .block-primary');
        // 每一步只等本轮，避免错序后等到下一轮也能通过。
        const step = { timeout: 8000 };
        await entry.or(editor).waitFor(step);
        assert(await entry.isVisible(), '卖点一应先打开周期菜单，再进入单日浮卡');
        assert.deepEqual(await plan.locator('.plan-menu-row small').allTextContents(),
          ['11-02 · 已发布', '11-30 · 已发布 · 学员正在练']);
        assert.equal(await action.textContent(step), '更新计划', '菜单与顶栏应同时显示当前周期已发布');
        await plan.locator('#L-im.on [data-im="b"] .import-dialog').waitFor(step);
        await editor.waitFor(step);
        await action.filter({ hasText: /^发布给学员$/ }).waitFor(step);
        await action.filter({ hasText: /^更新计划$/ }).waitFor(step);
        await plan.locator('#L-tr.pa-on .tracking-bar-chart').first().waitFor(step);
        await entry.waitFor(step);
        console.log('教练网页端完整循环，导入 → 单日浮卡 → 已发布 → 追踪 → 导入入口');
      } else assert(await page.locator('.shot--plan img').isVisible());
    }
    if (name === 'app') {
      await page.locator('.aa__poster').waitFor({ state: 'hidden' });
      await page.locator('.aa__steps li:nth-child(2) button.on').waitFor({ state: 'attached' });
    }
    if (name === 'steps') await page.locator('.steps__list li:nth-child(2).is-done').waitFor();
    await page.waitForTimeout(850);
    if (name === 'review') await checkReview(page, sections.nth(i));
    await capture(page, 'home-' + name, width);
  }
}

await checkAssets();
const links = new Set();
const exe = process.env.CHROME_BIN;
for (const { width, height, fitOnly } of [
  { width: 1440, height: 790, fitOnly: true },
  { width: 1470, height: 830, fitOnly: true },
  { width: 360, height: 800, fitOnly: true },
  { width: 500, height: 900, fitOnly: true },
  { width: 540, height: 900, fitOnly: true },
  { width: 600, height: 900, fitOnly: true },
  { width: 620, height: 900, fitOnly: true },
  { width: 640, height: 900, fitOnly: true },
  { width: 1440, height: 900 },
  { width: 390, height: 844 }
]) {
  const browser = await chromium.launch({
    executablePath: exe || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: process.env.CHROME_SINGLE_PROCESS === '1' ? ['--single-process', '--disable-gpu'] : []
  });
  try {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'zh-CN' });
    const errors = [];
    page.on('pageerror', e => { console.error(e); errors.push(e.message); });
    await page.route('**/*', route => serve(route, errors));
    if (fitOnly) {
      await page.goto(origin);
      await page.evaluate(() => document.fonts.ready);
      const section = page.locator('main > section').filter({ hasText: '告别微信与表格' });
      await section.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
      await page.waitForTimeout(1500);
      await checkReview(page, section);
      assert.deepEqual(errors, []);
      continue;
    }
    const network = await page.context().newCDPSession(page);
    await network.send('Network.enable');
    let transferred = 0, requests = 0;
    network.on('Network.loadingFinished', event => {
      transferred += event.encodedDataLength;
      requests++;
    });
    for (const url of pages) {
      const response = await page.goto(origin + (directoryPages.includes(url) ? url + '/' : url));
      assert.equal(response.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState('networkidle');
      const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      assert.deepEqual(dimensions, [width, width], url + ' 横向溢出');
      await checkLinks(page, links);
      if (url === '/') {
        const html = (await stat(files.get('/'))).size;
        console.log('首页冷载（CDP，未压缩，含响应头、子帧及媒体）', width, transferred, 'B /', requests, '次请求，HTML', html, 'B');
        assert(html <= 300000 && transferred > html && transferred < 8000000);
        await network.detach();
        await checkHome(page, width);
      } else {
        if (url === '/contact') assert.doesNotMatch(await page.content(), /@meetpr\.cn/i);
        if (url === '/support') await checkSupport(page);
        if (legalPages.includes(url)) await checkLegal(page, url);
        await capture(page, url.slice(1).replace('/', '-').replace('.html', ''), width, true);
        if (url === '/support' || (url === '/contact' && width === 1440)) {
          await checkForm(page, url.slice(1), width);
        }
      }
      console.log('通过', width, url);
    }
    const missing = await page.goto(origin + '/missing-site-check');
    assert.equal(missing.status(), 404);
    assert(await page.getByRole('heading', { name: '这个页面不存在' }).isVisible());
    if (width === 1440) {
      await page.route('**/track-snap.*.html', route => route.abort());
      await page.goto(origin);
      await page.locator('.shot--plan').scrollIntoViewIfNeeded();
      await page.locator('.shot--plan img').waitFor();
      assert(await page.locator('.shot__live').isHidden());
    }
    await checkInApp(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
console.log(`协议 ${legalPages.length}/${legalPages.length}，支持页逐字匹配，${pages.length} 页 × 两种宽度无溢出、无脚本错误；站内页面和锚点`, links.size, '个，表单三态通过');
