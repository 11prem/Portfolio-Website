import { describe, expect, it } from 'vitest'
import { chooseCount, shouldDegrade } from '../../src/field/degrade'
import { oklchToLinear, palette } from '../../src/field/palette'

describe('chooseCount', () => {
  it('gives phones and low-core machines 60k, desktops 250k', () => {
    expect(chooseCount({ width: 375, cores: 8 })).toBe(60000)
    expect(chooseCount({ width: 1440, cores: 8 })).toBe(250000)
    expect(chooseCount({ width: 1440, cores: 4 })).toBe(60000)
    expect(chooseCount({ width: 768, cores: 8 })).toBe(60000)
  })
})

describe('shouldDegrade', () => {
  it('degrades when the median frame time exceeds 22 ms', () => {
    expect(shouldDegrade(Array(24).fill(30))).toBe(true)
    expect(shouldDegrade(Array(24).fill(16))).toBe(false)
    // one long GC pause must not trigger it
    expect(shouldDegrade([...Array(23).fill(16), 400])).toBe(false)
  })
})

describe('oklchToLinear', () => {
  it('maps the OKLab reference values for sRGB red and white', () => {
    // Björn Ottosson's reference: sRGB #ff0000 = oklab(0.627955, 0.224863, 0.125846)
    const L = 0.627955
    const C = Math.hypot(0.224863, 0.125846)
    const h = (Math.atan2(0.125846, 0.224863) * 180) / Math.PI
    const [r, g, b] = oklchToLinear(L, C, h)
    expect(r).toBeCloseTo(1, 3)
    expect(g).toBeCloseTo(0, 3)
    expect(b).toBeCloseTo(0, 3)
    oklchToLinear(1, 0, 0).forEach((v) => expect(v).toBeCloseTo(1, 4))
  })

  it('palette holds the token accents in linear RGB', () => {
    expect(palette.agents).toEqual(oklchToLinear(0.78, 0.16, 65))
    expect(palette.contact).toEqual(oklchToLinear(0.64, 0.15, 40))
    // ember amber: red > green > blue
    const [r, g, b] = palette.agents
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(b)
  })
})
