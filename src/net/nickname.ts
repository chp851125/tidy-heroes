export const NAME_MAX = 8

/** 整理玩家暱稱：拿掉控制字元與多餘空白，超過長度就截掉。 */
export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const text = raw.replace(/\s+/g, ' ').replace(/\p{C}/gu, '').trim()
  return [...text].slice(0, NAME_MAX).join('').trim()
}

/** 暱稱重複時在後面加數字。 */
export function uniqueName(name: string, taken: readonly string[]): string {
  if (!taken.includes(name)) return name
  for (let n = 2; ; n++) if (!taken.includes(name + n)) return name + n
}
