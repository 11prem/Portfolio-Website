import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

// A fake dist: the entry statically imports `static.js` and dynamically imports `lazy.js`. Random bytes don't compress,
// so gzip size is about the byte size.
const dist = mkdtempSync(join(tmpdir(), 'budget-'))
afterAll(() => rmSync(dist, { recursive: true, force: true }))
const put = (name: string, body: string | Buffer) => writeFileSync(join(dist, 'assets', name), body)
mkdirSync(join(dist, 'assets'))
writeFileSync(join(dist, 'index.html'), '<script type="module" src="/assets/entry.js"></script>')
put('entry.js', 'import{a}from"./static.js";import("./lazy.js").then(a);')
put('static.js', randomBytes(4000))
put('lazy.js', randomBytes(20000))

const run = (limitKB: number) => spawnSync('node', ['scripts/check-budget.mjs', dist, String(limitKB)], { encoding: 'utf8' })

describe('check-budget', () => {
  it('counts the entry and its static imports, not dynamic chunks, and passes under the limit', () => {
    const r = run(10) // 4 kB static; with lazy.js counted it would be 24 kB
    expect(r.status).toBe(0)
    expect(r.stdout).toContain('assets/static.js')
    expect(r.stdout).not.toContain('lazy.js')
  })

  it('fails above the limit', () => {
    const r = run(3)
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('over budget')
  })
})
