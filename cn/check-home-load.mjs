// Cold navigation and section visibility from composited pixels. Run from the repo root.
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { setTimeout as sleep } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const pw = require.resolve('playwright-core', { paths: ['cn',
  path.join(homedir(), 'Projects/scratch/2026-11-29-coach-user-path/env/shooter')] });
const { chromium } = require(pw);
const { jpegjs } = require(path.join(path.dirname(pw), 'lib/utilsBundle.js'));
const viewport = { width: +(process.env.WIDTH || 1450), height: +(process.env.HEIGHT || 840) };
const dpr = +(process.env.DPR || 2);
const rate = +(process.env.MBPS || 8) * 125; // wire bytes per millisecond
const rtt = +(process.env.RTT || 80);
const cpu = +(process.env.CPU || (process.env.FLASH ? 1 : 4));
const origin = 'https://meetpr.test';
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp',
  svg: 'image/svg+xml', ttf: 'font/ttf', mp4: 'video/mp4', jpg: 'image/jpeg' };
const dist = process.env.DIST || 'cn/dist';
const errors = [];
const queue = [];
const active = [];
let bytes = 0, last = performance.now();
// Six HTTP/1.1 connections with one shared downlink. HTML alone is compressed on the wire.
function advance() {
  const now = performance.now(), dt = now - last;
  last = now;
  const downloading = active.filter(item => now >= item.start);
  for (const item of downloading) {
    const sent = Math.min(item.left, dt * rate / downloading.length);
    item.left -= sent;
    bytes += sent;
    if (item.left === 0) {
      active.splice(active.indexOf(item), 1);
      item.done();
    }
  }
  while (active.length < 6 && queue.length) active.push({ ...queue.shift(), start: now + rtt });
}
const timer = setInterval(advance, 5);
timer.unref();
async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (process.env.FAIL_SNAP && /^assets\/snap\.[a-f0-9]+\.js$/.test(name)) return route.abort('failed');
  let body = await readFile(path.join(dist, name));
  if (process.env.PENDING_POSTER && name.startsWith('assets/feat-plan-full-n.')) return;
  if (process.env.PENDING && /assets\/(?:app|plan)-doc\..*\.html$/.test(name)) return;
  const ext = name.split('.').at(-1);
  const headers = { 'content-type': types[ext] };
  const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range || '');
  if (range) {
    const end = range[2] ? Math.min(+range[2], body.length - 1) : body.length - 1;
    headers['content-range'] = 'bytes ' + range[1] + '-' + end + '/' + body.length;
    body = body.subarray(+range[1], end + 1);
  }
  const length = ext === 'html' ? gzipSync(body).length : body.length;
  await new Promise(done => queue.push({ left: length, done }));
  await route.fulfill({ status: range ? 206 : 200, headers, body });
}

const names = ['hero', 'plan', 'app', 'review', 'pricing', 'steps', 'trial-vs-vip', 'faq', 'close'];

// Installed before the site scripts. Sample in the renderer's own clock domain. An
// automation round trip while the main thread is busy is not a presentation timestamp.
function installSampler() {
  if (window !== top) return;
  window.measureHomeSection = function (index) {
    const section = index < 0 ? null : document.querySelectorAll('main > section')[index];
    section?.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (index >= 0 && !section) throw new Error('Missing section ' + index);
    const start = index < 0 ? performance.timeOrigin : performance.timeOrigin + performance.now();
    const samples = [];
    return new Promise(resolve => {
      function tick() {
        const target = section || document.querySelector('header.hero');
        const title = target?.querySelector('h1,h2');
        const heading = title?.getBoundingClientRect();
        const selector = ['#stage', '.shot--plan .shot__win', '.aa__screen', '.cmp-card--main .cmp-new'][index + 1];
        const region = selector && target?.querySelector(selector);
        const rect = region?.getBoundingClientRect();
        const navBottom = document.querySelector('nav')?.getBoundingClientRect().bottom || 0;
        const blocks = index < 0 ? (title ? [title] : []) : target.querySelectorAll(':scope > .wrap > *');
        const opaque = !!heading && heading.bottom > navBottom && heading.top < innerHeight &&
          Array.from(blocks).every(el => +getComputedStyle(el).opacity >= 0.995);
        const media = !selector || !!region && Array.from(region.querySelectorAll('iframe,img,video')).some(el => {
          if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
          if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0;
          if (el.tagName === 'VIDEO') return el.readyState >= 2;
          return !!el.contentDocument?.querySelector('.L.on, .L.pa-on');
        });
        const now = performance.timeOrigin + performance.now();
        // The sparse week view keeps its controls near the top of the tilted display.
        // Include that strip while keeping the rounded bezel outside the pixel sample.
        const topInset = index === 0 ? .06 : .15;
        samples.push({ now, y: scrollY, opaque, media, navBottom, rect: rect && [
          rect.left + .12 * rect.width, Math.max(navBottom + 8, rect.top + topInset * rect.height),
          rect.right - .12 * rect.width,
          Math.min(rect.bottom - .15 * rect.height, index < 0 ? heading?.top - 30 : innerHeight)
        ] });
        if (now - start >= (index < 1 ? 2600 : 1300)) resolve({ start, end: now, samples });
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  };
  window.firstHomeSection = window.measureHomeSection(-1);
}

function edges(bitmap, left, top, right, bottom) {
  const { width, height, data } = bitmap;
  const sx = width / viewport.width, sy = height / viewport.height;
  let count = 0;
  for (let y = Math.max(0, Math.ceil(top * sy)); y < Math.min(height, bottom * sy); y++) {
    for (let x = Math.max(1, Math.ceil(left * sx)); x < Math.min(width, right * sx); x++) {
      const k = (y * width + x) * 4;
      if (Math.abs(data[k + 1] - data[k - 3]) > 34) count++;
    }
  }
  return count;
}

function decode(frame) {
  return jpegjs.decode(Buffer.from(frame.data, 'base64'));
}

// A retained compositor frame stays on screen until its successor. Exclude the
// navigation bar and rounded corners. Also require visible navigation in a blank frame.
function longestBlank(frames, end) {
  let since, longest = 0;
  for (const frame of frames) {
    const bitmap = decode(frame);
    const body = edges(bitmap, 12, 90, viewport.width - 12, viewport.height - 8);
    const nav = edges(bitmap, 12, 3, viewport.width - 12, 65);
    if (body < 16 && nav >= 16) since ??= frame.time;
    else if (since !== undefined) {
      longest = Math.max(longest, frame.time - since);
      since = undefined;
    }
  }
  if (since !== undefined) longest = Math.max(longest, end - since);
  return Math.round(longest);
}

async function reportSection(name, interval, allFrames) {
  const { start, end, samples } = interval;
  const frames = allFrames.filter(f => f.time >= start && f.time <= end);
  let visible, heading, lastFrame, decodedFrame, bitmap, evidence;
  let cursor = 0;
  // Require the product to stay visible through the rest of this first-scene window.
  // A poster that disappears into an empty iframe resets the clock.
  for (const sample of samples) {
    while (cursor < frames.length && frames[cursor].time <= sample.now) lastFrame = frames[cursor++];
    if (!lastFrame || Math.abs(lastFrame.y - sample.y) > 2) {
      visible = undefined;
      continue;
    }
    if (lastFrame !== decodedFrame) {
      bitmap = decode(lastFrame);
      decodedFrame = lastFrame;
    }
    if (sample.opaque) heading ??= sample.now;
    const details = !sample.rect || edges(bitmap, ...sample.rect) >= 35;
    const hasBody = edges(bitmap, 12, sample.navBottom + 10, viewport.width - 12, viewport.height - 8) >= 16;
    if ((name === 'hero' || sample.opaque) && sample.media && details && hasBody) {
      if (visible === undefined) {
        visible = sample.now;
        evidence = lastFrame;
      }
    } else visible = undefined;
  }
  if (visible !== undefined && process.env.CAPTURE) {
    await writeFile(path.join(process.env.CAPTURE, name + '.jpg'), Buffer.from(evidence.data, 'base64'));
  }
  const blankMs = longestBlank(frames, end);
  const contentMs = visible === undefined ? null : Math.round(visible - start);
  console.log(JSON.stringify({ section: name, contentMs, opaqueMs: heading === undefined ? null : Math.round(heading - start),
    blankMs, observedMs: Math.round(end - start), frames: frames.length }));
  return contentMs !== null && contentMs <= (name === 'hero' ? 1500 : 1000) && blankMs <= 1000;
}

// Same wheel gesture and rAF geometry/opacity thresholds as the acceptance probe.
async function checkEntrances(page) {
  await page.waitForLoadState('load');
  await sleep(2500);
  await page.evaluate(() => {
    const sections = Array.from(document.querySelectorAll('main > section'));
    // 265f10f's first-block transition, sampled on the same vsync and scroll as each real section.
    // Empty, out-of-flow controls have no pixels and leave the actual sections untouched.
    const controls = new Map(sections.map(section => {
      const control = document.createElement('span');
      control.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;opacity:0;transform:translateY(28px);' +
        'transition:opacity .6s ease,transform .75s cubic-bezier(.2,.7,.2,1)';
      document.body.append(control);
      return [section, control];
    }));
    const referenceObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        controls.get(entry.target).style.opacity = '1';
        controls.get(entry.target).style.transform = 'none';
        referenceObserver.unobserve(entry.target);
      }
    }, { threshold: .22 });
    sections.forEach(section => referenceObserver.observe(section));
    window.entryFrames = sections.map(() => []);
    window.entryMotion = sections.map(() => null);
    window.motionErrors = [];
    window.preEntryPx = sections.map(() => 0);
    function motionMatches(block, i) {
      const animations = block.getAnimations();
      return ['opacity', 'transform'].every((property, j) => {
        const anim = animations.find(a => a.effect.getKeyframes()[0][property] !== undefined);
        if (!anim) {
          window.motionErrors.push({ block: block.className, missing: property });
          return false;
        }
        const frames = anim.effect.getKeyframes(), timing = anim.effect.getTiming();
        const ease = ['ease', 'cubic-bezier(0.2, 0.7, 0.2, 1)'][j];
        const from = frames[0][property], to = frames.at(-1)[property];
        // Chromium serializes transition keyframes after CSS zoom and animation keyframes before zoom.
        const offset = anim instanceof CSSTransition ? 28 * block.currentCSSZoom : 28;
        const endpoints = j === 0 ? +from === 0 && +to === 1 :
          Math.abs(new DOMMatrix(from).m42 - offset) < .001 && (to === 'none' || new DOMMatrix(to).isIdentity);
        const matches = endpoints && (timing.easing === ease || frames[0].easing === ease) &&
          timing.duration === [600, 750][j] && timing.delay === Math.min(i, 3) * 100;
        if (!matches) window.motionErrors.push({ block: block.className, property, from, to,
          easing: frames[0].easing, duration: timing.duration, delay: timing.delay, zoom: block.currentCSSZoom });
        return matches;
      });
    }
    function record() {
      const now = performance.now();
      sections.forEach((section, i) => {
        const box = section.getBoundingClientRect();
        if (box.top >= innerHeight || box.bottom <= 0) return;
        const children = Array.from(section.querySelector('.wrap').children);
        if (window.entryMotion[i] === null) {
          if (section.classList.contains('is-in')) window.entryMotion[i] = children.every(motionMatches);
          else for (const child of children) {
            if (+getComputedStyle(child).opacity <= .9) continue;
            const rect = child.getBoundingClientRect();
            const px = Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top);
            window.preEntryPx[i] = Math.max(window.preEntryPx[i], Math.round(px));
          }
        }
        const block = children.find(el => el.getBoundingClientRect().height > 10) || children[0];
        const rect = block.getBoundingClientRect();
        const px = Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top));
        window.entryFrames[i].push({ time: Math.round(now), px: Math.round(px),
          referenceOpacity: +Number(getComputedStyle(controls.get(section)).opacity).toFixed(2),
          opacity: +Number(getComputedStyle(block).opacity).toFixed(2) });
      });
      requestAnimationFrame(record);
    }
    record();
  });
  await page.mouse.move(700, 400);
  for (let i = 1; i < names.length; i++) {
    await page.mouse.wheel(0, viewport.height);
    await sleep(1800);
  }
  const { sections, motion, preEntry } = await page.evaluate(() => ({
    sections: window.entryFrames, motion: window.entryMotion, preEntry: window.preEntryPx
  }));
  const invalid = await page.evaluate(() => window.motionErrors);
  if (invalid.length) console.error('入场关键帧与定稿不符', invalid);
  const reference = process.env.FLASH_BASELINE_MS?.split(',').map(Number);
  if (reference && (reference.length !== 8 || reference.some(ms => !Number.isFinite(ms)))) throw new Error('需要八节基线毫秒值');
  if (sections.length !== 8) throw new Error('必须采到八个分节');
  for (const [i, rows] of sections.entries()) {
    const start = rows[0]?.time;
    const drop = rows.findIndex(row => row.px > 0 && row.opacity < .3);
    const before = drop < 0 ? rows : rows.slice(0, drop);
    const preShownPx = before.reduce((max, row) => row.opacity > .9 ? Math.max(max, row.px) : max, preEntry[i]);
    const opaque = drop < 0 ? undefined : rows.slice(drop).find(row => row.px > 0 && row.opacity > .99);
    const opaqueAtMs = opaque ? opaque.time - start : null;
    const ref = rows.find(row => row.px > 0 && row.referenceOpacity > .99);
    const referenceMs = ref ? ref.time - start : null;
    console.log(JSON.stringify({ sec: i + 1, preShownPx, dropAtMs: drop < 0 ? null : rows[drop].time - start,
      opaqueAtMs, referenceMs, motionOK: motion[i] }));
    if (preShownPx || opaqueAtMs === null || !motion[i] || referenceMs === null || Math.abs(referenceMs - opaqueAtMs) > 1000 / 30 ||
        (reference && Math.abs(opaqueAtMs - reference[i]) > 1000 / 30)) process.exitCode = 1;
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN,
  args: process.env.CHROME_SINGLE_PROCESS === '1' ? ['--single-process', '--disable-gpu'] : [] });
const deadline = setTimeout(() => {
  console.error('首页可见性检查超过 60 秒，采样未完成');
  process.exitCode = 1;
  void browser.close();
}, 60000);
try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: dpr, locale: 'zh-CN' });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  let inFlight = 0, lastResponse = performance.now();
  await page.route('**/*', async route => {
    inFlight++;
    try { await serve(route); }
    finally { inFlight--; lastResponse = performance.now(); }
  });
  page.on('pageerror', error => errors.push(error.message));
  if (process.env.LATE_REVEAL || process.env.BLOCK_REVEAL) await page.addInitScript(() => {
    const NativeObserver = window.IntersectionObserver;
    window.IntersectionObserver = class extends NativeObserver {
      constructor(callback, options) {
        super((entries, observer) => {
          if (observer.thresholds.some(value => Math.abs(value - .22) < .001) && entries[0].target.matches('main > section')) setTimeout(() => callback(entries, observer), 1600);
          else callback(entries, observer);
        }, options);
      }
    };
  });
  const frames = [];
  const mode = process.env.BLOCK_REVEAL ? 'block' : process.env.FLASH ? 'flash' : process.env.PENDING_POSTER ? 'poster' : process.env.IDLE ? 'idle' : process.env.WHEEL ? 'wheel' : 'sections';
  if (mode === 'sections') await page.addInitScript(installSampler);
  if (mode !== 'idle' && mode !== 'flash') {
    cdp.on('Page.screencastFrame', event => {
      void cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
      frames.push({ time: event.metadata.timestamp * 1000, y: event.metadata.scrollOffsetY, data: event.data });
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 725, maxHeight: 420 });
  }
  await page.goto(origin, { waitUntil: 'commit' });
  if (mode === 'flash') {
    await checkEntrances(page);
  } else if (mode === 'block') {
    await page.waitForFunction(() => document.documentElement.classList.contains('snap') && document.fonts.status === 'loaded');
    await sleep(400);
    const stall = await page.evaluate(async () => {
      const section = document.querySelector('#first-month');
      const heading = section.querySelector('h2');
      section.scrollIntoView({ behavior: 'instant' });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const rect = heading.getBoundingClientRect();
      const opacity = +getComputedStyle(section.firstElementChild.firstElementChild).opacity;
      if (section.classList.contains('is-in')) throw new Error('入场观察器没有迟交');
      const start = performance.now();
      while (performance.now() - start < 1600) { /* deliberate main-thread long task */ }
      return { start: performance.timeOrigin + start, end: performance.timeOrigin + performance.now(),
        opacity, y: scrollY, rect: [rect.left, rect.top, rect.right, rect.bottom] };
    });
    await sleep(200);
    await cdp.send('Page.stopScreencast');
    const during = frames.filter(frame => frame.time >= stall.start && frame.time < stall.end && Math.abs(frame.y - stall.y) < 2);
    const first = during.find(frame => edges(decode(frame), ...stall.rect) >= 25);
    const headingMs = first ? Math.round(first.time - stall.start) : null;
    console.log(JSON.stringify({ busyMs: Math.round(stall.end - stall.start), startingOpacity: stall.opacity,
      framesDuringStall: during.length, headingMs }));
    if (stall.opacity > .01 || headingMs === null || headingMs > 1000) process.exitCode = 1;
  } else if (mode === 'poster') {
    await page.waitForFunction(() => {
      const frame = document.querySelector('#app');
      const layer = frame?.contentDocument?.querySelector('.L.on');
      return layer && frame.checkVisibility({ visibilityProperty: true }) && +getComputedStyle(layer).opacity >= .995;
    }, null, { timeout: 15000 });
    console.log('首屏海报持续待载，活动分镜已显示');
  } else if (mode === 'idle') {
    await page.waitForLoadState('load');
    await page.waitForFunction(() => document.querySelector('#app')?.contentDocument?.querySelector('.L.on'));
    const ready = performance.now();
    while (inFlight || performance.now() - Math.max(ready, lastResponse) < 500) {
      if (!browser.isConnected()) throw new Error('冷载传输量采样超时');
      await sleep(25);
    }
    console.log('idleWireBytes', Math.round(bytes));
  } else if (mode === 'wheel') {
    await page.locator('h1').waitFor();
    const start = Date.now();
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    for (let i = 0; i < 10; i++) {
      await page.mouse.wheel(0, viewport.height);
      await sleep(125);
    }
    await sleep(1250);
    const end = Date.now();
    await cdp.send('Page.stopScreencast');
    const selected = frames.filter(f => f.y > 100 && f.time >= start && f.time <= end);
    const maxScroll = Math.max(0, ...selected.map(f => f.y));
    const blankMs = longestBlank(selected, end);
    console.log(JSON.stringify({ wheelFrames: selected.length, maxScroll: Math.round(maxScroll), blankMs }));
    if (maxScroll < 3 * viewport.height || blankMs > 1000) process.exitCode = 1;
  } else {
    const sections = names.slice(0, Number(process.env.SECTIONS || names.length));
    const intervals = [await page.evaluate(() => window.firstHomeSection)];
    for (let j = 1; j < sections.length; j++) {
      await page.locator('main > section').nth(j - 1).waitFor({ state: 'attached' });
      intervals.push(await page.evaluate(index => window.measureHomeSection(index), j - 1));
    }
    await cdp.send('Page.stopScreencast');
    for (const [j, name] of sections.entries()) {
      if (!await reportSection(name, intervals[j], frames)) process.exitCode = 1;
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
} finally {
  clearTimeout(deadline);
  clearInterval(timer);
  for (const item of [...active, ...queue]) item.done();
  await browser.close();
}
