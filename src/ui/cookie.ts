/** 長期記住的小設定，全部放 cookie。最後一次遊玩後 7 天過期。 */
const WEEK = 7 * 24 * 60 * 60
export const COOKIES = {name: 'tidy-name', muted: 'tidy-muted', help: 'tidy-help-seen'} as const
type Key = (typeof COOKIES)[keyof typeof COOKIES]

function raw(key: string): string | null {
  const hit = document.cookie.split('; ').find(c => c.startsWith(`${key}=`))
  return hit ? hit.slice(key.length + 1) : null
}

// 同網域還有其他遊戲，用 path 限定只有這個遊戲看得到
function put(key: Key, value: string) {
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${key}=${value}; Max-Age=${WEEK}; Path=${import.meta.env.BASE_URL}; SameSite=Lax${secure}`
}

/** 瀏覽器停用 cookie 或內容損毀時一律當作沒有資料，不影響遊玩。 */
export function readCookie<T>(key: Key): T | null {
  try {
    return JSON.parse(decodeURIComponent(raw(key) ?? 'null')) as T | null
  } catch {
    return null
  }
}

export function writeCookie(key: Key, value: string | boolean) {
  try {
    put(key, encodeURIComponent(JSON.stringify(value)))
  } catch {
    /* 略過 */
  }
}

/** 有在玩才呼叫：把所有 cookie 的期限改成從現在起算 7 天。只打開網頁不算。 */
export function renewCookies() {
  try {
    for (const key of Object.values(COOKIES)) {
      const value = raw(key)
      if (value !== null) put(key, value)
    }
  } catch {
    /* 略過 */
  }
}

/** 舊版存在 localStorage 的設定搬到 cookie，然後把 localStorage 清乾淨。 */
export function moveOldStorage() {
  try {
    for (const key of Object.values(COOKIES)) {
      const old = localStorage.getItem(key)
      if (old !== null && raw(key) === null) put(key, encodeURIComponent(old))
    }
    for (const key of [...Object.values(COOKIES), 'tidy-turn', 'tidy-save', 'tidy-room']) localStorage.removeItem(key)
  } catch {
    /* 略過 */
  }
}
// 其他模組一載入就會讀設定，所以要在這裡先搬好
moveOldStorage()
