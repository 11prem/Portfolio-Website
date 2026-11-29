import '@fontsource-variable/host-grotesk'
import '@fontsource-variable/jetbrains-mono'
import { Composition } from 'remotion'
import { beat, FPS, TOTAL_BEATS } from './lib/beat'
import { Reel } from './Reel'

export const Root: React.FC = () => (
  <>
    <Composition id="Reel16x9" component={Reel} durationInFrames={beat(TOTAL_BEATS)} fps={FPS} width={1920} height={1080} />
    <Composition id="Reel9x16" component={Reel} durationInFrames={beat(TOTAL_BEATS)} fps={FPS} width={1080} height={1920} />
  </>
)
