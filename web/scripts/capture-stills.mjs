// Renders each chapter's settled field frame (`/?still=<chapter>`) at 1600x900 and writes public/stills/<chapter>.webp.
// Run through `npm run stills` (builds first): it serves dist with `vite preview` on 4180 and stops it when done.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { preview } from 'vite'

// Keep in step with ORDER in src/chapters/Chapter.tsx (tests/a11y/static.test.tsx checks every file exists).
const CHAPTERS = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']
const PORT = 4180
const MAX_BYTES = 120 * 1024
const OUT = fileURLToPath(new URL('../public/stills/', import.meta.url))

mkdirSync(OUT, { recursive: true })
const server = await preview({ preview: { port: PORT, strictPort: true, host: '127.0.0.1' } })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
  for (const id of CHAPTERS) {
    await page.goto(`http://127.0.0.1:${PORT}/?still=${id}`)
    await page.waitForSelector(`html[data-still-ready="${id}"]`, { state: 'attached', timeout: 30_000 })
    await page.waitForTimeout(500) // the frame is drawn on demand; let it present
    const png = await page.screenshot({ type: 'png' })
    let quality = 70
    let webp
    do webp = await sharp(png).webp({ quality, effort: 6 }).toBuffer()
    while (webp.length > MAX_BYTES && (quality -= 5) >= 30)
    if (webp.length > MAX_BYTES) throw new Error(`${id}: ${webp.length} bytes at q${quality + 5} is over ${MAX_BYTES}`)
    writeFileSync(`${OUT}${id}.webp`, webp)
    console.log(`${id}.webp  ${(webp.length / 1024).toFixed(1)} KB  q${quality}`)
  }
} finally {
  await browser.close()
  await server.close()
}
