// Turns out/uomi-raw.webm (from the capture spec) into web/public/video/uomi.{webm,mp4,jpg}.
// Trims the dev-bundle load off the front, resamples to 30 fps, and fails if either video is over the 3 MB budget.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import ffmpeg from 'ffmpeg-static'

const BUDGET = 3 * 1024 * 1024
const raw = path.resolve('out/uomi-raw.webm')
const meta = JSON.parse(fs.readFileSync(path.resolve('out/uomi-meta.json'), 'utf8'))
const dest = path.resolve('../web/public/video')
fs.mkdirSync(dest, { recursive: true })

const trim = ['-ss', String(meta.start), '-t', String(meta.end - meta.start + 0.4)]
const common = ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, ...trim, '-vf', 'fps=30,format=yuv420p', '-an']
const run = (args) => {
  const r = spawnSync(ffmpeg, args, { stdio: 'inherit' })
  if (r.status !== 0) throw new Error('ffmpeg failed: ' + args.join(' '))
}

run([...common, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '1', path.join(dest, 'uomi.webm')])
run([...common, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '21', '-movflags', '+faststart', path.join(dest, 'uomi.mp4')])
// The poster is a frame of the clip itself (the Home screen), so it can never drift from the footage.
run(['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(meta.poster), '-i', raw, '-frames:v', '1', '-q:v', '3', path.join(dest, 'uomi.jpg')])

for (const f of ['uomi.webm', 'uomi.mp4', 'uomi.jpg']) {
  const size = fs.statSync(path.join(dest, f)).size
  console.log(`${f}  ${(size / 1024).toFixed(0)} KB`)
  if (f !== 'uomi.jpg' && size > BUDGET) throw new Error(`${f} is over the 3 MB budget`)
}
