import { expect, test, type Page } from '@playwright/test'
import { loaded } from './helpers/ready'

// The UOMi recording is laid on top of the field's dotted screen plane. The plane is measured from what the canvas really
// draws (the page with its DOM hidden, so only the canvas is left), not from any layout number, then compared with the DOM.

type Box = { left: number; top: number; right: number; bottom: number }
type Measured = { dom: Record<string, Box | null> & { screen: Box }; field: Box; vw: number; vh: number; layoutW: number; pad: { left: number; gap: number } }

const SIZES = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1100, height: 800 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1480, height: 850 },
  { width: 1920, height: 1080 },
]
const EDGE_OUT = 3.5 // px the dots may stand outside the video's edge (a dot is up to ~3 px across)
const EDGE_IN = 1 // and px the video's edge may stand outside the dots

const wide = (width: number) => width >= 1024
const w = (b: Box) => b.right - b.left
const h = (b: Box) => b.bottom - b.top
const meets = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

async function measure(page: Page): Promise<Measured> {
  const dom = await page.evaluate(() => {
    const box = (sel: string) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
    }
    const card = document.querySelector('#uomi .card')!
    const cs = getComputedStyle(card)
    return {
      boxes: {
        screen: box('#uomi .screen')!,
        title: box('#uomi-title'),
        kicker: box('#uomi .kicker'),
        lede: box('#uomi .lede'),
        meta: box('#uomi .meta'),
        open: box('#uomi .open'),
        nav: box('header'),
        rail: box('nav[aria-label="Chapters"]'),
      },
      vw: innerWidth,
      vh: innerHeight,
      layoutW: document.body.clientWidth,
      pad: { left: parseFloat(cs.paddingLeft), gap: parseFloat(cs.columnGap) },
    }
  })
  // The canvas alone: hide whatever is not (or does not hold) it, draw, and put it back.
  const hide = (on: boolean) =>
    page.evaluate((hidden) => {
      for (const el of document.getElementById('root')!.children)
        if (!el.querySelector('canvas') && el.localName !== 'canvas') (el as HTMLElement).style.visibility = hidden ? 'hidden' : ''
    }, on)
  await hide(true)
  const png = (await page.screenshot({ type: 'png' })).toString('base64')
  await hide(false)
  const field = await page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
    const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!
    ctx.drawImage(bmp, 0, 0)
    const { data, width, height } = ctx.getImageData(0, 0, bmp.width, bmp.height)
    const rows = new Uint32Array(height)
    const cols = new Uint32Array(width)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        if (Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 40) {
          rows[y]++
          cols[x]++
        }
      }
    const lit = (c: Uint32Array) => Array.from(c).flatMap((n, i) => (n >= 3 ? [i] : [])) // ignore a stray dot
    const [ys, xs] = [lit(rows), lit(cols)]
    return { left: xs[0], right: xs.at(-1)! + 1, top: ys[0], bottom: ys.at(-1)! + 1 }
  }, png)
  return { dom: dom.boxes as Measured['dom'], field, vw: dom.vw, vh: dom.vh, layoutW: dom.layoutW, pad: dom.pad }
}

/** How far the dots stand outside the video's edge on each side (negative: the video's edge is outside the dots). */
const edges = ({ dom, field }: Measured) => [dom.screen.left - field.left, field.right - dom.screen.right, dom.screen.top - field.top, field.bottom - dom.screen.bottom]

for (const { width, height } of SIZES) {
  test(`UOMi recording sits on the field's screen plane, clear of the text, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await loaded(page)
    await page.evaluate(() => {
      const s = document.querySelector('#uomi')!.getBoundingClientRect()
      scrollTo(0, Math.round(scrollY + s.top + (s.height - innerHeight) * 0.35)) // inside the chapter's hold, where the card is pinned
    })
    await expect(page.locator('.clock-slot')).toHaveAttribute('data-chapter', 'uomi')

    // The morph has to finish before the plane is the only shape: poll until the dots are on the video, or give up with the last numbers.
    let m!: Measured
    await expect
      .poll(
        async () => {
          m = await measure(page)
          return edges(m).every((e) => e <= EDGE_OUT && e >= -EDGE_IN)
        },
        { message: 'the dotted plane and the recording share their edges', timeout: 20_000, intervals: [500] },
      )
      .toBe(true)
    const { dom, vw, vh } = m
    const s = dom.screen

    // Inside the viewport, under the nav.
    expect(s.left).toBeGreaterThanOrEqual(0)
    expect(s.right).toBeLessThanOrEqual(vw)
    expect(s.bottom).toBeLessThanOrEqual(vh)
    expect(s.top).toBeGreaterThanOrEqual(dom.nav!.bottom)

    // Never over the copy.
    for (const name of ['kicker', 'title', 'lede', 'meta', 'open']) expect(meets(s, dom[name]!), `.screen meets ${name}`).toBe(false)

    // Nothing of the recording is cropped: the plane has its ratio, and the video is contained in it.
    expect(w(s) / h(s)).toBeCloseTo(780 / 1688, 2)
    expect(await page.locator('#uomi video').evaluate((v) => getComputedStyle(v).objectFit)).toBe('contain')

    // The poster that stands in while the plane loads has exactly the plane's box.
    const poster = await page.evaluate(() => {
      const slot = document.querySelector('#uomi .screen-slot')!
      const img = document.createElement('img')
      img.className = 'screen'
      img.src = slot.querySelector('video')!.getAttribute('poster')!
      slot.append(img)
      const r = img.getBoundingClientRect()
      img.remove()
      return { w: r.width, h: r.height }
    })
    expect(poster.w).toBeCloseTo(w(s), 0)
    expect(poster.h).toBeCloseTo(h(s), 0)

    if (wide(width)) {
      // A hero in the column opposite the text: 70-78% of the height, centred between the left margin and the text, clear of the rail.
      expect(h(s) / vh).toBeGreaterThanOrEqual(0.7)
      expect(h(s) / vh).toBeLessThanOrEqual(0.78)
      const column = [m.pad.left, dom.kicker!.left - m.pad.gap]
      expect(Math.abs((s.left + s.right) / 2 - (column[0] + column[1]) / 2), 'centred in the free column').toBeLessThanOrEqual(20)
      expect(s.right).toBeLessThanOrEqual(column[1])
      expect(s.right).toBeLessThanOrEqual(vw - 165)
      expect(meets(s, dom.rail!)).toBe(false)
    } else {
      // A phone or tablet poster: centred above the text, as large as the band allows.
      expect(Math.abs((s.left + s.right) / 2 - m.layoutW / 2), 'centred').toBeLessThanOrEqual(2)
      if (width === 375) expect(w(s) / width).toBeGreaterThanOrEqual(0.5)
    }
  })
}
