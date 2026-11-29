import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { content } from '../src/content'

const PROJECT_IDS = ['agents', 'meetassist', 'resolve', 'uomi', 'migration', 'aarcs', 'robotarm']
const BLOCKLIST = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'nda-blocklist.local.txt')

// Field names written in code (see content.types.ts). Any other key is public copy, so paths show its position, never its text.
const FIELDS = new Set(
  `person name title positioning location email links github linkedin resume bio roles org start end summary projects id kicker
  story built stack video webm mp4 poster label images src alt nda href publication venue date education degree school score
  skills languages passages text target chapters search earlier about contact lede`.split(/\s+/),
)

// Every string in the content (and every object key) with a path, so failures can name a field without echoing copy.
const leaves = (v: unknown, path: string): [string, string][] =>
  typeof v === 'string'
    ? [[path, v]]
    : Array.isArray(v)
      ? v.flatMap((x, i) => leaves(x, `${path}[${i}]`))
      : v && typeof v === 'object'
        ? Object.entries(v).flatMap(([k, x], i): [string, string][] => [
            [`${path}[key #${i}]`, k],
            ...leaves(x, FIELDS.has(k) ? `${path}.${k}` : `${path}[value #${i}]`),
          ])
        : []

// 2-4 sentence rule: a break is . ! ? followed by whitespace or the end. "e.g." is not a break; "0.5" never is.
const sentences = (text: string) =>
  text.replace(/\b(e\.g|i\.e|vs)\./gi, '$1').split(/(?<=[.!?])\s+/).filter(Boolean).length

// Blocklist lines that count: trimmed, not blank, not a # comment, with their 1-based line numbers.
const activeTerms = (lines: string[]): [string, number][] =>
  lines.map((raw, i): [string, number] => [raw.trim(), i + 1]).filter(([t]) => t && !t.startsWith('#'))

// Whole-word, case-insensitive match of each blocklist line against the serialised content.
// Known limits: matches JSON-serialised text, curly vs straight apostrophes differ, spacing and dash variants are not normalised.
// Reports paths and line numbers only, never the term: CI logs may be public.
const ndaHits = (value: unknown, lines: string[]): string[] => {
  const all = leaves(value, 'content')
  const serialised = JSON.stringify(value)
  return activeTerms(lines).flatMap(([term, line]) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'iu')
    if (!re.test(serialised)) return []
    const where = all.filter(([, s]) => re.test(s)).map(([p]) => p)
    return (where.length ? where : ['content (serialised)']).map((p) => `${p} matches blocklist line ${line}`)
  })
}

describe('person and roles', () => {
  it('has the fixed identity fields', () => {
    expect(content.person).toMatchObject({
      name: 'Prem B',
      title: 'AI Engineer',
      location: 'Chennai, India',
      email: 'prem112004@gmail.com',
      resume: '/resume/Prem_B_Resume.pdf',
    })
    expect(content.person.positioning).not.toBe('')
    expect(content.person.bio.length).toBeGreaterThan(0)
  })

  it('leads with the current HCLTech role', () => {
    expect(content.roles[0]).toMatchObject({ org: 'HCLTech', title: 'AI Engineer', start: '2026-03', end: 'present' })
  })

  it('uses YYYY-MM dates', () => {
    const ym = /^\d{4}-(0[1-9]|1[0-2])$/
    for (const r of content.roles) {
      expect(r.start).toMatch(ym)
      expect(r.end === 'present' || ym.test(r.end)).toBe(true)
      expect(r.summary).not.toBe('')
    }
  })
})

describe('projects', () => {
  it('covers every project id once', () => {
    expect(content.projects.map((p) => p.id).sort()).toEqual([...PROJECT_IDS].sort())
  })

  it('has a summary, story, build list and stack for each', () => {
    for (const p of content.projects) {
      expect(p.title, p.id).not.toBe('')
      expect(p.kicker, p.id).not.toBe('')
      expect(p.summary, p.id).not.toBe('')
      expect(p.story, p.id).not.toBe('')
      expect(p.built.length, p.id).toBeGreaterThan(0)
      expect(p.stack.length, p.id).toBeGreaterThan(0)
    }
  })

  it('links only over https', () => {
    const hrefs = [
      content.person.links.github,
      content.person.links.linkedin,
      ...content.projects.flatMap((p) => (p.links ?? []).map((l) => l.href)),
    ]
    for (const href of hrefs) expect(href).toMatch(/^https:\/\//)
  })

  it('keeps nda projects free of links, video and images', () => {
    const nda = content.projects.filter((p) => p.nda)
    expect(nda.length).toBeGreaterThan(0)
    for (const p of nda) {
      expect(p.links, p.id).toBeUndefined()
      expect(p.video, p.id).toBeUndefined()
      expect(p.images, p.id).toBeUndefined()
    }
  })
})

describe('passages', () => {
  const { passages } = content

  it('has 60 to 120 passages with unique ids', () => {
    expect(passages.length).toBeGreaterThanOrEqual(60)
    expect(passages.length).toBeLessThanOrEqual(120)
    expect(new Set(passages.map((p) => p.id)).size).toBe(passages.length)
  })

  it('has 2 to 4 sentences each', () => {
    const bad = passages.filter((p) => ![2, 3, 4].includes(sentences(p.text))).map((p) => `${p.id}: ${sentences(p.text)}`)
    expect(bad).toEqual([])
  })

  it('targets resolve to a project, about or earlier', () => {
    const valid = new Set<string>([...PROJECT_IDS, 'about', 'earlier'])
    expect(passages.filter((p) => !valid.has(p.target)).map((p) => p.id)).toEqual([])
  })

  it('counts sentences the way the rule says', () => {
    expect(sentences('One. Two! Three?')).toBe(3)
    expect(sentences('Use a tool, e.g. a linter. It costs 0.5 s.')).toBe(2)
  })
})

describe('guards', () => {
  it('has no emoji code points', () => {
    const emoji = /\p{Extended_Pictographic}/u
    expect(leaves(content, 'content').filter(([, s]) => emoji.test(s)).map(([p]) => p)).toEqual([])
  })

  it('is written in the first person', () => {
    const third = /\b(he|him|his|she|her|hers|himself|herself)\b/i
    expect(leaves(content, 'content').filter(([, s]) => third.test(s)).map(([p]) => p)).toEqual([])
  })

  it('matches blocklist terms whole-word and case-insensitively, without echoing them', () => {
    const doc = { person: { bio: ['Shipped for ACME Corp today', 'acmeology'] } }
    expect(ndaHits(doc, ['# comment', '', 'acme'])).toEqual(['content.person.bio[0] matches blocklist line 3'])
    expect(ndaHits(doc, ['C++'])).toEqual([])
    expect(ndaHits({ summary: 'built in C++ daily' }, ['C++'])).toEqual(['content.summary matches blocklist line 1'])
    expect(activeTerms(['# c', '', ' x ', `${String.fromCharCode(0xfeff)}y`])).toEqual([['x', 3], ['y', 4]])
  })

  it('reports hits in dynamic keys and their values by position, never by text', () => {
    const doc = { skills: { 'Acme Tools': ['uses acme daily'], Other: ['acme'] } }
    const hits = ndaHits(doc, ['acme'])
    expect(hits).toEqual([
      'content.skills[key #0] matches blocklist line 1',
      'content.skills[value #0][0] matches blocklist line 1',
      'content.skills[value #1][0] matches blocklist line 1',
    ])
    expect(hits.join('\n')).not.toMatch(/acme|tools|other/i)
  })

  const hasBlocklist = existsSync(BLOCKLIST)
  if (!hasBlocklist) console.warn('web/nda-blocklist.local.txt not found: NDA guard skipped')
  const blocklist = hasBlocklist ? readFileSync(BLOCKLIST, 'utf8') : ''

  // Messages below carry no file content: they only say what is wrong with the file.
  it.skipIf(!hasBlocklist)('has a blocklist that actually loaded', () => {
    expect(blocklist.includes('\u0000'), 'blocklist contains NUL characters (UTF-16?): save it as UTF-8').toBe(false)
    expect(activeTerms(blocklist.split(/\r?\n/)).length, 'blocklist has no active terms').toBeGreaterThan(0)
  })

  it.skipIf(!hasBlocklist)('contains no NDA blocklist term', () => {
    expect(ndaHits(content, blocklist.split(/\r?\n/))).toEqual([])
  })
})
