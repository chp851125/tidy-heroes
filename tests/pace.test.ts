import {expect, it} from 'vitest'
import {powersOf} from '../src/core/abilities'
import {THEMES} from '../src/themes'
import {simulate} from './pace'

it.each(THEMES)('$map.name：2 人約 30 分鐘整理完（估算）', ({map}) => {
  const {minutes} = simulate(map, 2, powersOf)
  expect(minutes).toBeGreaterThan(20)
  expect(minutes).toBeLessThan(36)
})
