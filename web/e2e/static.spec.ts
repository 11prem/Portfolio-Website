import { expect, test, type Page } from '@playwright/test'
import { loaded } from './helpers/ready'

const still = (page: Page, chapter: string) => page.locator(`.static__img[data-chapter="${chapter}"]`)

test('reduced motion: no canvas, no field chunk, stills follow the chapter, nothing animates over 150 ms', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await loaded(page)

  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('head link[rel="preload"][as="image"][href="/stills/intro.webp"]')).toHaveCount(1)
  expect(scripts.filter((u) => /FieldStage|FieldCanvas/.test(u))).toEqual([])

  await expect(still(page, 'intro')).toHaveCSS('opacity', '1')
  await page.locator('#agents').scrollIntoViewIfNeeded()
  await expect(still(page, 'agents')).toHaveCSS('opacity', '1')
  await expect(still(page, 'intro')).toHaveCSS('opacity', '0')

  const long = await page.evaluate(() => {
    const secs = (v: string) => v.split(',').map((s) => (s.trim().endsWith('ms') ? parseFloat(s) / 1000 : parseFloat(s)))
    // Duration and delay lists cycle against each other, so the i-th transition or animation lasts dur[i] + delay[i].
    const longest = (duration: string, delay: string) => {
      const [d, l] = [secs(duration), secs(delay)]
      return Math.max(...Array.from({ length: Math.max(d.length, l.length) }, (_, i) => d[i % d.length] + l[i % l.length]))
    }
    const bad: string[] = []
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el)
      const t = Math.max(longest(cs.transitionDuration, cs.transitionDelay), longest(cs.animationDuration, cs.animationDelay))
      if (t > 0.15) bad.push(`${el.localName}.${el.getAttribute('class')} ${t}s`)
    }
    for (const a of document.getAnimations()) {
      const t = a.effect?.getComputedTiming()
      if (t && typeof t.duration === 'number' && Number(t.delay) + t.duration > 150) bad.push(`animation ${t.delay}ms + ${t.duration}ms`)
    }
    return bad
  })
  expect(long).toEqual([])
})

test('context loss shows the stills within 500 ms and the text stays readable', async ({ page }) => {
  await page.goto('/')
  await loaded(page)
  await expect(page.locator('canvas')).toHaveCount(1)

  // Timed inside the page, from the loss to a decoded, fully opaque intro still, so test-runner round trips don't count.
  const ms = await page.evaluate(async () => {
    const t0 = performance.now()
    const shown = new Promise<number>((resolve) => {
      const poll = () => {
        const img = document.querySelector<HTMLImageElement>('.static__img[data-chapter="intro"]')
        if (img?.complete && img.naturalWidth > 0 && getComputedStyle(img).opacity === '1') resolve(performance.now() - t0)
        else if (performance.now() - t0 > 5000) resolve(Infinity)
        else requestAnimationFrame(poll)
      }
      poll()
    })
    document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
    return shown
  })
  expect(ms).toBeLessThan(500)
  await expect(page.locator('canvas')).toHaveCount(0)

  await page.locator('#agents').scrollIntoViewIfNeeded()
  await expect(page.locator('#agents h2').first()).toBeVisible()
  await expect(still(page, 'agents')).toHaveCSS('opacity', '1')
})
