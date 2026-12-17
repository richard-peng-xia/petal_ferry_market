import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const compiled = await build({
  entryPoints: ['src/art.ts'],
  format: 'iife',
  globalName: 'Art',
  bundle: true,
  write: false,
})
await page.addScriptTag({ content: compiled.outputFiles[0].text })
for (const n of [180, 192, 512]) {
  const png = await page.evaluate((n) => Art.iconFile(n).toDataURL(), n)
  fs.writeFileSync(
    'public/' + (n === 180 ? 'apple-touch-icon' : 'icon-' + n) + '.png',
    Buffer.from(png.split(',')[1], 'base64'),
  )
}
await browser.close()
