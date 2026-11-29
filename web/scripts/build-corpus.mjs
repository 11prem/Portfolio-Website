// Embeds content.passages and lays them out in 3-D. Run `npm run corpus` after editing the passages; commit the result.
//   src/search/corpus.json: { model, dim, items: [{ id, target, text, vec, pos }] }
// vec is the unit-length sentence embedding (4 dp); pos is its UMAP position, which places the anchors in the field.
import { writeFileSync } from 'node:fs'
import { pipeline } from '@huggingface/transformers'
import umapJs from 'umap-js'
import { content } from '../src/content.ts'
import { rng } from '../src/field/shapes/util.ts'

const MODEL = 'Xenova/all-MiniLM-L6-v2'
const OUT = new URL('../src/search/corpus.json', import.meta.url)
const dp = (v, n) => Number(v.toFixed(n))

// q8, like the browser worker, so the passages and the visitor's query go through the same quantised weights.
const extractor = await pipeline('feature-extraction', MODEL, { dtype: 'q8' })
const out = await extractor(
  content.passages.map((p) => p.text),
  { pooling: 'mean', normalize: true },
)
const vecs = out.tolist()

// Seeded, so the same passages always give the same map.
const umap = new umapJs.UMAP({ nComponents: 3, nNeighbors: 8, minDist: 0.3, random: rng(7) })
const pos = umap.fit(vecs)

const corpus = {
  model: MODEL,
  dim: vecs[0].length,
  items: content.passages.map((p, i) => ({
    id: p.id,
    target: p.target,
    text: p.text,
    vec: vecs[i].map((v) => dp(v, 4)),
    pos: pos[i].map((v) => dp(v, 4)),
  })),
}
const json = JSON.stringify(corpus)
writeFileSync(OUT, json)
console.log(`${corpus.items.length} passages, dim ${corpus.dim}, ${(json.length / 1024).toFixed(0)} KB -> src/search/corpus.json`)
