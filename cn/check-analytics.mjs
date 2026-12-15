import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), 'dist')
const { chromium } = createRequire(import.meta.url)('playwright-core')
const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }) })
try {
  for (const consent of [null, '2.2', '2.3', 'blocked', '2.4']) {
    const expected = consent === '2.4' ? [{name:'visit',build:'cn-003'},{name:'trial',build:'cn-003'}] : []
    const page = await browser.newPage()
    const sent = []
    await page.route('**/*', async route => {
      const req = route.request()
      const url = new URL(req.url())
      if (url.href === 'https://app.meetpr.cn/events/site') {
        if (req.method() === 'POST') {
          sent.push(req.postDataJSON())
          for (const header of ['authorization', 'cookie', 'referer']) assert.equal(await req.headerValue(header), null)
        }
        return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'https://meetpr.cn','Access-Control-Allow-Headers':'content-type'}})
      }
      if (url.origin !== 'https://meetpr.cn') return route.abort()
      return route.fulfill({path:join(root, url.pathname === '/' ? 'index.html' : url.pathname)})
    })
    await page.context().addCookies([{name:'session',value:'synthetic',url:'https://app.meetpr.cn'}])
    await page.addInitScript(value => {
      if (window !== window.top) return
      if (value === 'blocked') Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('blocked') }
      })
      else if(value) sessionStorage.setItem('meetpr.siteConsent',value)
      localStorage.setItem('mpw.accessToken','synthetic')
      document.addEventListener('click', e => e.preventDefault())
    },consent)
    await page.goto('https://meetpr.cn/?secret=private#token')
    await page.locator('.hero__cta a').click()
    if (expected.length) {
      for (let i = 0; i < 50 && sent.length < 2; i++) await page.waitForTimeout(100)
    }
    sent.sort((a,b)=>b.name.localeCompare(a.name))
    assert.deepEqual(sent, expected, `visit and trial with consent ${consent}`)
    if (consent !== 'blocked') await page.evaluate(()=>sessionStorage.removeItem('meetpr.siteConsent'))
    await page.locator('.hero__cta a').click()
    await page.waitForTimeout(150)
    assert.equal(sent.length, expected.length, `withdrawal after consent ${consent}`)
    await page.close()
  }
  const html = await readFile(join(root,'index.html'),'utf8')
  assert.match(html,/site-counts\./)
  console.log('No consent, stale consent, synthetic consent, withdrawal and no identity headers passed')
} finally { await browser.close() }
