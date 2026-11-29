// Builds web/public/img from the source photos and screenshots. Run from web/:  npm run images
//
// Photos get resize, EXIF auto-orient, re-encode and (for one) a plain crop. Nothing else: no retouching, filters, colour
// grading or upscaling, and no metadata is written. Source photos live in the untracked "frontend/public/my images" folder.
// MeetAssist's README screenshots come from a clone of github.com/11prem/MeetAssist:  MEETASSIST_DIR=/path/to/MeetAssist npm run images
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const out = path.join(root, 'web', 'public', 'img')
const photos = path.join(root, 'frontend', 'public', 'my images')
const meetassist = process.env.MEETASSIST_DIR && path.join(process.env.MEETASSIST_DIR, 'assets')

const WIDTHS = [640, 1080, 1600]
const JPG_BUDGET = 350 * 1024 // the largest jpg of each photo
const rows = []

fs.mkdirSync(out, { recursive: true })

const save = async (pipeline, file) => {
  const info = await pipeline.toFile(path.join(out, file))
  rows.push({ file, width: info.width, height: info.height, kb: +(info.size / 1024).toFixed(1) })
  return info
}

/** avif + webp + jpg at each WIDTHS tier. A tier wider than the source is capped at the source width (no enlarging). */
async function photo(name, source, crop) {
  const file = path.join(photos, source)
  const meta = await sharp(file).metadata()
  if (crop && (meta.orientation ?? 1) !== 1) throw new Error(`${source}: crop numbers assume an upright source`)
  const fromWidth = crop?.width ?? meta.width
  const tiers = [...new Set(WIDTHS.map((w) => Math.min(w, fromWidth)))]
  let largestJpg = 0
  for (const w of tiers) {
    const img = () => {
      const s = sharp(file).rotate() // EXIF auto-orient
      return (crop ? s.extract(crop) : s).resize({ width: w, withoutEnlargement: true })
    }
    await save(img().avif({ quality: 50, effort: 6 }), `${name}-${w}.avif`)
    await save(img().webp({ quality: 78, effort: 6 }), `${name}-${w}.webp`)
    largestJpg = (await save(img().jpeg({ quality: 76, mozjpeg: true }), `${name}-${w}.jpg`)).size
  }
  if (largestJpg > JPG_BUDGET) throw new Error(`${name}: largest jpg is ${(largestJpg / 1024).toFixed(0)} KB, budget 350 KB`)
}

/** One webp at up to 1600 px wide, optionally with a plain crop first. */
const shot = (file, name, crop) => {
  const s = sharp(file)
  return save((crop ? s.extract(crop) : s).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82, effort: 6 }), `${name}.webp`)
}

// Terracotta is used whole (3:4). The blazer original is 1080 x 2158; a 3:4 crop keeps the face in the upper third.
await photo('terracotta', 'shared image (3).jpg')
await photo('blazer', 'shared image (4).jpg', { left: 0, top: 400, width: 1080, height: 1440 })

await shot(path.join(root, 'frontend', 'public', 'images', 'Resolve_AI.png'), 'resolve-ai')
if (meetassist) {
  // The README screenshots carry a strip of window dots above the app; the 60 px crop drops it and nothing of the app.
  const strip = { left: 0, top: 60, width: 2640, height: 1440 }
  await shot(path.join(meetassist, 'screenshot-transcript.png'), 'meetassist-transcript', strip)
  await shot(path.join(meetassist, 'screenshot-summary.png'), 'meetassist-summary', strip)
} else {
  console.warn('MEETASSIST_DIR not set: skipped the MeetAssist screenshots')
}

console.table(rows)
