import type { Plugin } from 'vite'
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

// transformers.js bundles onnxruntime-web, and Vite would emit its ~27 MB wasm into dist/assets. The search worker never loads
// that copy (onnxruntime fetches the wasm from a CDN at runtime), so the file is dead weight. Dropped from the main and worker builds.
const dropOrtWasm: Plugin = {
  name: 'drop-ort-wasm',
  apply: 'build',
  generateBundle(_, bundle) {
    for (const file of Object.keys(bundle)) if (file.endsWith('.wasm')) delete bundle[file]
  },
}

export default defineConfig({
  plugins: [react(), absoluteUrls, dropOrtWasm],
  worker: { format: 'es', plugins: () => [dropOrtWasm] }, // the search worker is a module worker (transformers.js loads its wasm with import())
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
