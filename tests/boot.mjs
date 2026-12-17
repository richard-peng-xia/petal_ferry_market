// Serve only the production folder into a synthetic HTTPS origin. No remote requests.
import { chromium } from 'playwright-core'
import path from 'node:path'
import fs from 'node:fs'
export const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-gpu'],
  headless: true,
})
export const errors = []
export async function boot(size = { width: 1152, height: 768 }) {
  const page = await browser.newPage({
    viewport: size,
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
    if (msg.type() !== 'debug') console.log('console:', msg.text())
  })
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(e.message)
  })
  await page.route('**/*', (r) => {
    const uri = new URL(r.request().url()),
      pathname = uri.pathname === '/' ? '/index.html' : uri.pathname
    const file = path.resolve('dist', '.' + pathname)
    if (
      uri.host !== 'petal.test' ||
      !file.startsWith(path.resolve('dist') + path.sep) ||
      !fs.existsSync(file)
    ) {
      errors.push(uri.href)
      return r.abort()
    }
    return r.fulfill({ path: file })
  })
  await page.goto('https://petal.test/')
  await page.waitForTimeout(600)
  return page
}
