import { Config } from '@remotion/cli/config'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// Real assets live in the site's public folder; read them in place instead of copying binaries.
Config.setPublicDir('../web/public')
Config.setVideoImageFormat('jpeg')
Config.setJpegQuality(95)

/**
 * Remotion's own Chrome download is blocked on the corporate network, so render with a browser already installed.
 * REMOTION_BROWSER wins; otherwise the newest Playwright headless shell under %LOCALAPPDATA%\ms-playwright,
 * then system Google Chrome. If none is found Remotion falls back to its own download.
 */
function installedBrowser(): string | null {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER
  const pw = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright')
  if (existsSync(pw)) {
    const shells = readdirSync(pw)
      .filter((d) => d.startsWith('chromium_headless_shell-'))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    for (const d of shells) {
      const exe = join(pw, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')
      if (existsSync(exe)) return exe
    }
  }
  const chrome = join(process.env.PROGRAMFILES ?? 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe')
  return existsSync(chrome) ? chrome : null
}

const browser = installedBrowser()
if (browser) Config.setBrowserExecutable(browser)
