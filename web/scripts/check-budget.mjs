// Initial-JS budget: the scripts index.html loads (entry + modulepreloads) and everything they import statically,
// gzipped. Dynamic import() chunks are not initial. Sizes are in kB = 1000 bytes, as Vite's build report prints them.
// Usage: node scripts/check-budget.mjs [distDir=dist] [limitKB=350]. Exits 1 when over.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const dist = resolve(process.argv[2] ?? 'dist')
const limit = Number(process.argv[3] ?? 350)

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const queue = [...html.matchAll(/\b(?:src|href)="([^"]+\.js)"/g)].map((m) => join(dist, m[1]))
const seen = new Set()
let total = 0
while (queue.length) {
  const file = queue.pop()
  if (seen.has(file)) continue
  seen.add(file)
  const code = readFileSync(file)
  const gz = gzipSync(code).length
  total += gz
  console.log(`${(gz / 1000).toFixed(2).padStart(8)} kB gz  ${file.slice(dist.length + 1).replaceAll('\\', '/')}`)
  // `import"./x.js"`, `import{a}from"./x.js"`, `export*from"./x.js"`; `import("./x.js")` has no quote right after the keyword/from.
  for (const m of code.toString('utf8').matchAll(/\b(?:import|export)\s*(?:[\w$*{},\s]*?\bfrom\s*)?["']([^"']+\.js)["']/g))
    queue.push(resolve(dirname(file), m[1]))
}

const kb = total / 1000
console.log(`${kb.toFixed(2).padStart(8)} kB gz  initial JS (budget ${limit} kB)`)
if (kb > limit) {
  console.error(`over budget by ${(kb - limit).toFixed(2)} kB`)
  process.exit(1)
}
