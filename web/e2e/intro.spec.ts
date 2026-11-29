import { expect, test, type Page } from '@playwright/test'
import { loaded } from './helpers/ready'

// The wordmark and its subline are dots on the canvas, so their bounds are measured the way uomi-screen.spec measures the
// screen plane: draw the canvas alone and look at the pixels. Every visible piece of intro text must have none of them inside its box.

const SIZES = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]
const TEXT = ['.intro__line', '.intro__meta span', '.intro__foot .open', '.intro__title', 'header', '.clock']

type Box = { sel: string; left: number; top: number; right: number; bottom: number }

/** For each visible text box in the intro: how many field pixels (not the ground colour) are inside it. */
async function dotsInside(page: Page): Promise<{ sel: string; dots: number }[]> {
  const boxes = await page.evaluate((sels) => {
    return sels.flatMap((sel) =>
      [...document.querySelectorAll(sel)]
        .map((el) => ({ sel, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 2 && r.height > 2) // a visually hidden heading is 1px: not drawn, so not text on screen
        .map(({ sel, r }): Box => ({ sel, left: r.left, top: r.top, right: r.right, bottom: r.bottom })),
    )
  }, TEXT)
  const hide = (on: boolean) =>
    page.evaluate((hidden) => {
      for (const el of document.getElementById('root')!.children)
        if (!el.querySelector('canvas') && el.localName !== 'canvas') (el as HTMLElement).style.visibility = hidden ? 'hidden' : ''
    }, on)
  await hide(true)
  const png = (await page.screenshot({ type: 'png' })).toString('base64')
  await hide(false)
  return page.evaluate(
    async ([b64, list]) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
      const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!
      ctx.drawImage(bmp, 0, 0)
      const { data, width, height } = ctx.getImageData(0, 0, bmp.width, bmp.height)
      return (list as Box[]).map((b) => {
        let dots = 0
        for (let y = Math.max(0, Math.floor(b.top)); y < Math.min(height, Math.ceil(b.bottom)); y++)
          for (let x = Math.max(0, Math.floor(b.left)); x < Math.min(width, Math.ceil(b.right)); x++) {
            const i = (y * width + x) * 4
            if (Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 40) dots++
          }
        return { sel: b.sel, dots }
      })
    },
    [png, boxes] as const,
  )
}

for (const { width, height } of SIZES) {
  test(`the intro's text never touches the field wordmark or its subline at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await loaded(page)
    await expect(page.locator('html')).not.toHaveAttribute('data-still-lost', '')
    // The wordmark has to be drawn before there is anything to measure.
    await expect
      .poll(async () => (await dotsInside(page)).length, { message: 'visible intro text boxes were found' })
      .toBeGreaterThan(3)
    await page.waitForTimeout(1500) // settle: the field may still be morphing in
    const inside = await dotsInside(page)
    for (const { sel, dots } of inside) expect(dots, `${sel} has wordmark dots inside its box`).toBeLessThanOrEqual(3)
  })
}

test('the heading stays in the DOM for search and screen readers, but is not drawn while the field carries the wordmark', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await loaded(page)
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toHaveText('Prem B, AI Engineer')
  const box = await h1.boundingBox()
  expect(box!.width).toBeLessThanOrEqual(2)
})
