import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Absolute-URL tags exist only once SITE_URL is set (no production domain yet).
const siteUrl = process.env.SITE_URL?.replace(/\/+$/, '')
const absoluteUrls = {
  name: 'absolute-url-tags',
  transformIndexHtml: (html: string) =>
    siteUrl
      ? html
          .replace('content="/og.jpg"', `content="${siteUrl}/og.jpg"`)
          .replace('</head>', `    <link rel="canonical" href="${siteUrl}/" />\n    <meta property="og:url" content="${siteUrl}/" />\n  </head>`)
      : html,
}

export default defineConfig({
  plugins: [react(), absoluteUrls],
  worker: { format: 'es' }, // the search worker is a module worker (transformers.js loads its wasm with import())
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
