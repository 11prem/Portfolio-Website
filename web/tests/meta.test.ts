import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { content } from '../src/content'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8')
const md = readFileSync(resolve(ROOT, 'public/content.md'), 'utf8')

const metaContent = (key: string) => html.match(new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="([^"]*)"`))?.[1]
const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])

// Markdown section for one project: from its ### heading to the next heading of level 1-3.
const projectSection = (title: string) => md.match(new RegExp(`### ${title}\\n([\\s\\S]*?)(?=\\n#{1,3} |$)`))?.[1] ?? ''

describe('document head', () => {
  it('has the title and English language', () => {
    expect(html).toContain('<html lang="en">')
    expect(html).toContain('<title>Prem B, AI Engineer</title>')
  })

  it('uses the positioning line as the description', () => {
    expect(metaContent('description')).toBe(content.person.positioning)
  })

  it('has Open Graph and Twitter card tags, with a relative og:image when SITE_URL is unset', () => {
    expect(metaContent('og:title')).toBe('Prem B, AI Engineer')
    expect(metaContent('og:description')).toBe(content.person.positioning)
    expect(metaContent('og:image')).toBe('/og.jpg')
    expect(metaContent('twitter:card')).toBe('summary_large_image')
    expect(html).not.toContain('rel="canonical"')
  })

  it('sets theme-color to the base colour', () => {
    expect(metaContent('theme-color')).toBe('#0d0806')
  })
})

describe('JSON-LD Person', () => {
  const person = jsonLd

  it('describes the person, role and employer', () => {
    expect(person).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Prem B',
      jobTitle: 'AI Engineer',
      worksFor: { '@type': 'Organization', name: 'HCLTech' },
      address: { '@type': 'PostalAddress', addressLocality: 'Chennai', addressCountry: 'India' },
    })
  })

  it('lists the GitHub and LinkedIn profiles as sameAs', () => {
    expect(person.sameAs).toEqual([content.person.links.github, content.person.links.linkedin])
  })

  it('does not include the email address', () => {
    expect(JSON.stringify(person)).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })
})

describe('content.md mirror', () => {
  it('contains every project title', () => {
    for (const p of content.projects) expect(md).toContain(`### ${p.title}`)
  })

  it('contains no email address', () => {
    expect(md).not.toContain(content.person.email)
    expect(md).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })

  it('gives NDA projects no links', () => {
    for (const p of content.projects.filter((x) => x.nda)) {
      expect(projectSection(p.title)).toContain(p.story)
      expect(projectSection(p.title)).not.toContain('http')
    }
  })
})

describe('house style', () => {
  it('uses no em dashes anywhere a visitor or crawler reads', () => {
    const llms = readFileSync(resolve(ROOT, 'public/llms.txt'), 'utf8')
    for (const [where, text] of Object.entries({ content: JSON.stringify(content), html, md, llms }))
      expect(text.includes('—'), where).toBe(false)
  })
})
