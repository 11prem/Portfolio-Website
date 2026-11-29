import { expect, test } from '@playwright/test'
import { findOverflow } from './helpers/overflow'
import { loaded } from './helpers/ready'

const ORDER = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']

test('chapter sections are in film order', async ({ page }) => {
  await page.goto('/')
  const ids = await page.locator('main > section').evaluateAll((els) => els.map((el) => el.id))
  expect(ids).toEqual(ORDER)
})

test('deep link opens panel', async ({ page }) => {
  await page.goto('/#project=meetassist')
  await loaded(page) // Escape and the exit slide need a free main thread; the field's shapes are still building until the loader leaves
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'MeetAssist' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(new URL(page.url()).hash).toBe('')
})

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`panel opens from a chapter and nothing overflows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await loaded(page)
    const trigger = page.locator('#uomi').getByRole('button', { name: /open project/i })
    await trigger.scrollIntoViewIfNeeded()
    await trigger.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'UOMi' })).toBeVisible()
    await expect.poll(() => findOverflow(page), { message: 'nothing wider than the viewport once the sheet lands' }).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
}

test('a rail jump moves focus to the chapter without a visible ring', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await loaded(page)
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'About' }).click()
  await expect(page.locator('#about')).toBeFocused({ timeout: 5000 })
  const outline = await page.locator('#about').evaluate((el) => getComputedStyle(el).outlineStyle)
  expect(outline).toBe('none')
})

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`search lists MeetAssist for "offline speech recognition", opens it, and nothing overflows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await loaded(page)
    const input = page.getByLabel('Search the passages')
    await input.scrollIntoViewIfNeeded()
    await input.fill('offline speech recognition')
    // The model may still be loading (or fall back to keywords after 15 s); either way results arrive.
    const hits = page.locator('#search .hit')
    await expect(hits.first()).toBeVisible({ timeout: 25_000 })
    await expect(hits.filter({ hasText: 'MeetAssist' }).first()).toBeVisible()
    await expect(page.locator('#search .hit__meta').first()).toContainText(/\d\.\d\d/)
    await expect.poll(() => findOverflow(page), { message: 'results stay inside the viewport' }).toEqual([])
    await hits.filter({ hasText: 'MeetAssist' }).first().click()
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'MeetAssist' })).toBeVisible()
  })
}

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`mic demo: with no microphone it runs its demo signal, stops on request, and nothing overflows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    // Headless Chromium asks the host's real audio stack, which answers late (minutes, with parallel workers) or not at all, so the
    // microphone is stubbed as absent: the outcome no longer depends on the machine running the test.
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no microphone', 'NotFoundError'))
    })
    await page.goto('/')
    await loaded(page)
    const go = page.getByRole('button', { name: 'Try it: nothing leaves your browser' })
    await go.scrollIntoViewIfNeeded()
    await go.click()
    await expect(page.locator('#meetassist [role=status]')).toContainText('showing a demo signal')
    await expect(page.locator('#meetassist .mic__state')).toContainText(/· \d+ segments?/)
    await expect(page.locator('#meetassist .mic__word')).toHaveText(/^(speech|silence)$/)
    await expect(page.locator('#meetassist .mic__meter span')).toHaveCount(28)
    await expect.poll(() => findOverflow(page), { message: 'the longest state line stays inside the viewport' }).toEqual([])
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(page.locator('#meetassist [role=status]')).toHaveText('')
    await expect(go).toBeVisible()
  })
}
