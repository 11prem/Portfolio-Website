// Hex conversions of web/src/styles/tokens.css (OKLCH, sRGB-encoded). Keep in sync with the site.
export const C = {
  base: '#0d0806', // oklch(14% 0.01 50)
  base2: '#16100d', // oklch(18% 0.012 50)
  ink: '#efeae2', // oklch(94% 0.012 80)
  inkDim: '#a39d97', // oklch(70% 0.012 70)
  rule: 'rgba(239,234,226,0.14)', // ink / 0.14
} as const

export type ChapterId = 'intro' | 'agents' | 'meetassist' | 'search' | 'uomi' | 'migration' | 'contact'

export const ACCENT: Record<ChapterId, string> = {
  intro: '#efeae2', // oklch(94% 0.012 80)
  agents: '#fc9f30', // oklch(78% 0.16 65)
  meetassist: '#5edb81', // oklch(80% 0.17 150)
  search: '#60d8eb', // oklch(82% 0.11 210)
  uomi: '#eadcc9', // oklch(90% 0.03 75)
  migration: '#d6673f', // oklch(64% 0.15 40)
  contact: '#d6673f', // oklch(64% 0.15 40)
}

export const F = {
  display: '"Host Grotesk Variable", sans-serif',
  mono: '"JetBrains Mono Variable", monospace',
} as const
