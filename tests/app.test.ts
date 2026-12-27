import {expect, it} from 'vitest'
import {APP_ID, MAX_PLAYERS} from '../src/config/app'

it('連線識別與人數上限', () => {
  expect(APP_ID).toBe('tidy-heroes')
  expect(MAX_PLAYERS).toBe(6)
})
