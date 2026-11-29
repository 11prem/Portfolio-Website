import { expect, type Page } from '@playwright/test'

// The page has mounted and its loader has left. Wait for the banner first: before React mounts there is no loader at all,
// so "loader count is 0" alone passes at once and the test would race the mount. The loader itself waits on the WebGL chunk and
// shapes, which is slow under software GL with parallel workers, hence the generous timeout.
export async function loaded(page: Page): Promise<void> {
  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0, { timeout: 20_000 })
}
