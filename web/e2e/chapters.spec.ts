import { expect, test } from '@playwright/test'
import { findOverflow } from './helpers/overflow'

const ORDER = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']

test('chapter sections are in film order', async ({ page }) => {
  await page.goto('/')
  const ids = await page.locator('main > section').evaluateAll((els) => els.map((el) => el.id))
  expect(ids).toEqual(ORDER)
})

test('deep link opens panel', async ({ page }) => {
  await page.goto('/#project=meetassist')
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
    await expect(page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0)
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
  await expect(page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'About' }).click()
  await expect(page.locator('#about')).toBeFocused({ timeout: 5000 })
  const outline = await page.locator('#about').evaluate((el) => getComputedStyle(el).outlineStyle)
  expect(outline).toBe('none')
})
