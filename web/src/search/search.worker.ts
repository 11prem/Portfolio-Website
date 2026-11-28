import { env, pipeline } from '@huggingface/transformers'

// The same model and pooling build-corpus.mjs used for the passages, so query and corpus share one space.
// Messages out: {type:'ready'} | {type:'vec', id, vec} | {type:'error', id?, message}. In: {type:'embed', id, text}.
const post = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m)

env.allowLocalModels = false // fetch from the Hub; never probe this site's own origin for model files

const extractor = pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' })
extractor.then(
  () => post({ type: 'ready' }),
  (e) => post({ type: 'error', message: String(e) }),
)

self.onmessage = async ({ data }: MessageEvent<{ type: 'embed'; id: number; text: string }>) => {
  try {
    const out = await (await extractor)(data.text, { pooling: 'mean', normalize: true })
    post({ type: 'vec', id: data.id, vec: Array.from(out.data as Float32Array) })
  } catch (e) {
    post({ type: 'error', id: data.id, message: String(e) })
  }
}
