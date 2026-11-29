/**
 * Records the UOMi demo-mode walkthrough that becomes web/public/video/uomi.{webm,mp4,jpg}.
 *
 * Source: github.com/11prem/UOMi at tag v0.2.0 (the last release with demo mode; later commits removed it).
 *   git clone https://github.com/11prem/UOMi && git -C UOMi checkout v0.2.0
 *   cd UOMi/mobile && npm ci && CI=1 BROWSER=none npx expo start --web --port 8081
 * Demo mode keeps its sample data in the browser, so every run starts from the same seed and nothing leaves the machine.
 *
 * Then, from capture/:  npm i && npx playwright test && node encode.mjs
 * Writes out/uomi-raw.webm and out/uomi-meta.json (the trim offsets); encode.mjs turns those into the three public files.
 */
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

// Public demo credentials from the UOMi README. They only ever go to a local dev server, never to a remote host.
const DEMO_USER = 'kabir.r'
const DEMO_PASS = 'demo1234'

const VIEWPORT = { width: 390, height: 844 }
const OUT = path.resolve('out')

test('record the UOMi walkthrough', async ({ browser, baseURL }) => {
  const host = new URL(baseURL ?? '').hostname
  expect(['localhost', '127.0.0.1'], 'demo credentials are only for a local dev server').toContain(host)

  fs.rmSync(path.join(OUT, 'raw'), { recursive: true, force: true })
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'light',
    // Playwright's default video size is the viewport scaled into 800x800 (about 370 px wide); ask for the full 2x frame.
    recordVideo: { dir: path.join(OUT, 'raw'), size: { width: VIEWPORT.width * 2, height: VIEWPORT.height * 2 } },
  })
  const page = await ctx.newPage()
  const t0 = Date.now()
  const now = () => (Date.now() - t0) / 1000
  const hold = (ms: number) => page.waitForTimeout(ms)
  const meta: Record<string, number> = {}

  const welcomeSignIn = page.getByRole('button', { name: 'Sign in', exact: true })

  // 1. Welcome
  await page.goto('/')
  await welcomeSignIn.first().waitFor({ timeout: 120_000 })
  await hold(300) // let the first paint settle
  meta.start = now() // everything before this is the dev bundle loading, trimmed by encode.mjs
  await hold(900)

  // 2. Sign in
  await welcomeSignIn.first().tap()
  await hold(600)
  await page.getByLabel('Username').pressSequentially(DEMO_USER, { delay: 70 })
  await page.getByLabel('Password', { exact: true }).pressSequentially(DEMO_PASS, { delay: 70 })
  await hold(700)
  await welcomeSignIn.last().tap()

  // 3. Home
  const flat = page.getByRole('button', { name: /^Flat 4B, NO/ })
  await flat.waitFor()
  await hold(900)
  meta.poster = now()
  await hold(200)

  // 4. A space
  await flat.tap()
  await page.getByRole('button', { name: 'Add expense' }).waitFor()
  await hold(900)

  // 5. Add an expense, split by shares (you take two of four)
  await page.getByRole('button', { name: 'Add expense' }).tap()
  await page.getByLabel('Description').pressSequentially('Pizza night', { delay: 60 })
  await page.getByLabel('Amount').pressSequentially('1260', { delay: 90 })
  await hold(600)
  await page.getByText('Shares', { exact: true }).tap()
  await hold(700)
  await page.getByLabel('Shares for Kabir Rao').fill('2')
  await hold(900)
  await page.getByRole('button', { name: 'Save expense' }).tap()
  await page.getByText('Pizza night').first().waitFor()
  await hold(900)

  // 6. Settle up
  await page.getByRole('button', { name: 'Settle up', exact: true }).tap()
  await page.getByRole('button', { name: 'Record payment' }).waitFor()
  await hold(900)
  await page.getByRole('button', { name: 'Record payment' }).tap()
  await page.getByText('Waiting for Rohan to confirm').waitFor()
  await hold(900)

  // 7. Notifications
  await page.getByRole('button', { name: /^Back/ }).last().tap()
  await hold(600)
  await page.getByRole('tab', { name: /^Notifications/ }).tap()
  await page.getByRole('button', { name: /^Accept share: Swetha added/ }).last().waitFor()
  await hold(900)
  await page.getByRole('button', { name: /^Accept share: Swetha added/ }).last().tap()
  await hold(900)
  meta.end = now()

  const video = page.video()!
  await ctx.close() // flushes the recording
  fs.mkdirSync(OUT, { recursive: true })
  await video.saveAs(path.join(OUT, 'uomi-raw.webm'))
  fs.writeFileSync(path.join(OUT, 'uomi-meta.json'), JSON.stringify(meta, null, 2))
})
