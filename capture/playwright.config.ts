import { defineConfig } from '@playwright/test'

// Separate from web/playwright.config.ts on purpose: web's testDir is e2e/, so `npm run e2e` in web/ never sees this.
// Run from capture/: `npx playwright test`, then `node encode.mjs`. See the header of uomi-capture.spec.ts.
export default defineConfig({
  testDir: '.',
  testMatch: 'uomi-capture.spec.ts',
  outputDir: 'out/pw',
  timeout: 180_000,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.UOMI_URL ?? 'http://localhost:8081',
    // Without this the screencast is 390x844 whatever deviceScaleFactor says; with it, frames are the real 780x1688.
    launchOptions: { args: ['--force-device-scale-factor=2'] },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
