import {beforeEach, expect, it, vi} from 'vitest'

const DAY = 86_400_000
let jar: Map<string, {value: string; until: number}>
let old: Map<string, string>
let lastWrite = ''

beforeEach(() => {
  vi.useFakeTimers({now: 0})
  vi.resetModules()
  jar = new Map()
  old = new Map()
  vi.stubGlobal('location', {protocol: 'https:'})
  vi.stubGlobal('localStorage', {getItem: (k: string) => old.get(k) ?? null, removeItem: (k: string) => old.delete(k)})
  vi.stubGlobal('document', {
    get cookie() {
      return [...jar].filter(([, c]) => c.until > Date.now()).map(([k, c]) => `${k}=${c.value}`).join('; ')
    },
    set cookie(text: string) {
      lastWrite = text
      const [, k, value, age] = /^([^=]+)=([^;]*); Max-Age=(\d+)/.exec(text)!
      jar.set(k, {value, until: Date.now() + Number(age) * 1000})
    }
  })
  return () => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
const load = () => import('../src/ui/cookie')

it('記一週，沒玩就過期', async () => {
  const c = await load()
  c.writeCookie(c.COOKIES.name, '小熊; =%')
  expect(lastWrite).toContain('SameSite=Lax; Secure')
  vi.setSystemTime(7 * DAY - 1)
  expect(c.readCookie(c.COOKIES.name)).toBe('小熊; =%')
  vi.setSystemTime(7 * DAY)
  expect(c.readCookie(c.COOKIES.name)).toBeNull()
})

it('繼續玩就從那天重新算一週，沒有的項目不會冒出來', async () => {
  const c = await load()
  c.writeCookie(c.COOKIES.muted, true)
  vi.setSystemTime(5 * DAY)
  c.renewCookies()
  vi.setSystemTime(12 * DAY - 1)
  expect(c.readCookie(c.COOKIES.muted)).toBe(true)
  expect(c.readCookie(c.COOKIES.help)).toBeNull()
  vi.setSystemTime(12 * DAY)
  expect(c.readCookie(c.COOKIES.muted)).toBeNull()
})

it('舊的 localStorage 搬到 cookie 後清空，不動別的遊戲', async () => {
  old = new Map([['tidy-name', '"小兔"'], ['tidy-turn', '{}'], ['btw-name', '別的遊戲']])
  const c = await load()
  expect(c.readCookie(c.COOKIES.name)).toBe('小兔')
  expect([...old.keys()]).toEqual(['btw-name'])
})

it('內容損毀或停用 cookie 時當作沒有資料', async () => {
  const c = await load()
  jar.set('tidy-name', {value: '%E0%A4%A', until: Infinity})
  expect(c.readCookie(c.COOKIES.name)).toBeNull()
  vi.stubGlobal('document', undefined)
  expect(() => (c.writeCookie(c.COOKIES.name, 'a'), c.renewCookies())).not.toThrow()
  expect(c.readCookie(c.COOKIES.name)).toBeNull()
})
