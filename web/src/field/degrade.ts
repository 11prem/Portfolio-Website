export const COUNT_DESKTOP = 250_000
export const COUNT_LITE = 60_000

/** Phones (≤ 768 px) and machines with ≤ 4 cores get the light field. */
export function chooseCount({ width, cores }: { width: number; cores: number }): number {
  return width <= 768 || cores <= 4 ? COUNT_LITE : COUNT_DESKTOP
}

/** Median, not mean, so one GC pause or tab switch can't trigger a downgrade. */
export function shouldDegrade(frameTimesMs: number[]): boolean {
  if (frameTimesMs.length === 0) return false
  const s = [...frameTimesMs].sort((a, b) => a - b)
  const m = s.length >> 1
  const median = s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
  return median > 22
}
