// Self-check: node --experimental-strip-types src/lib/beat.check.ts
import assert from 'node:assert/strict'
import { BLOOMS, START, TOTAL_BEATS, beat } from './beat.ts'

assert.equal(beat(1), 15)
assert.ok(TOTAL_BEATS / 2 >= 30 && TOTAL_BEATS / 2 <= 45, 'length 30-45 s')
for (let i = 1; i < BLOOMS.length; i++) assert.ok(BLOOMS[i] - BLOOMS[i - 1] >= 8, 'max one bloom per 8 beats')
assert.deepEqual(Object.values(START), [0, 12, 20, 32, 40, 56, 64])
console.log('beat ok', TOTAL_BEATS, 'beats')
