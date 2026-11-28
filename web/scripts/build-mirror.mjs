// Writes public/content.md (Markdown mirror), llms.txt and robots.txt from src/content.ts. Runs as `prebuild`; commit the output.
// sitemap.xml and the absolute URLs in llms.txt and robots.txt need SITE_URL, which is unset until a domain exists.
import { rmSync, writeFileSync } from 'node:fs'
import { content } from '../src/content.ts'

const PUB = new URL('../public/', import.meta.url)
const SITE_URL = process.env.SITE_URL?.replace(/\/+$/, '') ?? ''
const p = content.person
const md = []
const h = (level, text) => md.push(`${'#'.repeat(level)} ${text}`, '')
const para = (text) => md.push(text, '')
const list = (items) => md.push(...items.map((i) => `- ${i}`), '')

h(1, `${p.name} — ${p.title}`)
para(p.positioning)
list([`Location: ${p.location}`, `GitHub: ${p.links.github}`, `LinkedIn: ${p.links.linkedin}`, `Resume: ${p.resume}`])

h(2, 'About')
p.bio.forEach(para)

h(2, 'Experience')
for (const r of content.roles) {
  h(3, `${r.title} at ${r.org}`)
  para(`${r.start} to ${r.end}`)
  para(r.summary)
}

h(2, 'Projects')
for (const proj of content.projects) {
  h(3, proj.title)
  para(proj.summary)
  para(proj.story)
  if (proj.nda) continue // client work: title, summary and story only, no links
  para('**Built:**')
  list(proj.built)
  para(`**Stack:** ${proj.stack.join(', ')}`)
  if (proj.links?.length) list(proj.links.map((l) => `[${l.label}](${l.href})`))
}

h(2, 'Publication')
para(`${content.publication.title}. ${content.publication.venue}, ${content.publication.date}.`)
para(content.publication.summary)

h(2, 'Education')
list(content.education.map((e) => `${e.degree}, ${e.school}, ${e.start} to ${e.end}. ${e.score}`))

h(2, 'Skills')
for (const [group, items] of Object.entries(content.skills)) para(`**${group}:** ${items.join(', ')}`)

h(2, 'Languages')
list(content.languages)

writeFileSync(new URL('content.md', PUB), md.join('\n'))

writeFileSync(
  new URL('llms.txt', PUB),
  [
    `# ${p.name}`,
    '',
    `> ${p.positioning}`,
    '',
    '## Profile',
    '',
    `- [Full profile in Markdown](${SITE_URL}/content.md): roles, projects, publication, education, skills`,
    `- [Resume (PDF)](${SITE_URL}${p.resume})`,
    '',
  ].join('\n'),
)

writeFileSync(
  new URL('robots.txt', PUB),
  ['User-agent: *', 'Allow: /', ...(SITE_URL ? [`Sitemap: ${SITE_URL}/sitemap.xml`] : []), ''].join('\n'),
)

if (SITE_URL) {
  writeFileSync(
    new URL('sitemap.xml', PUB),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      `  <url><loc>${SITE_URL}/</loc></url>`,
      '</urlset>',
      '',
    ].join('\n'),
  )
} else {
  rmSync(new URL('sitemap.xml', PUB), { force: true })
}
