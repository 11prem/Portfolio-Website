// Builds public/og.jpg (1200x630, JPEG q80) from the intro still. Run once with `node scripts/build-og.mjs`, then commit the output.
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SRC = fileURLToPath(new URL('../public/stills/intro.webp', import.meta.url))
const OUT = fileURLToPath(new URL('../public/og.jpg', import.meta.url))

await sharp(SRC).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(OUT)
