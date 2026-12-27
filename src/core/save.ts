/** 一張地圖的進度 */
export interface MapSave {
  seed: number
  d: number[]
}

/** 全部進度；地圖設計有改動時，對不上的地圖會被略過或拒絕。 */
export interface SaveData {
  v: 1
  map: string
  worlds: Record<string, MapSave>
}

const PREFIX = 'TIDY1.'
/** 正常存檔碼只有幾 KB，超過就不處理 */
const MAX_CODE = 100_000
const MAX_TEXT = 1_000_000

const checksum = (bytes: Uint8Array) => {
  let h = 0x811c9dc5
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193)
  return (h >>> 0).toString(36)
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, max = Infinity): Promise<Uint8Array> {
  const writer = stream.writable.getWriter()
  // 內容損壞時錯誤會從讀取端丟出
  const writing = writer.write(bytes as Uint8Array<ArrayBuffer>).then(() => writer.close())
  writing.catch(() => {})
  const reader = stream.readable.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const {done, value} = await reader.read()
    if (done) break
    size += value.length
    if (size > max) {
      void reader.cancel()
      throw new Error('存檔內容過大')
    }
    parts.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** 內容格式是否正確；數值是否合理由讀取世界時再檢查。 */
export function isSaveData(s: unknown): s is SaveData {
  if (typeof s !== 'object' || s === null) return false
  const {v, map, worlds} = s as SaveData
  if (v !== 1 || typeof map !== 'string' || typeof worlds !== 'object' || worlds === null) return false
  return Object.values(worlds).every(w => Number.isInteger(w?.seed) && Array.isArray(w.d))
}

export async function encodeSave(save: SaveData): Promise<string> {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(save)), new CompressionStream('deflate-raw'))
  let text = ''
  for (const b of bytes) text += String.fromCharCode(b)
  const body = btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${PREFIX}${checksum(bytes)}.${body}`
}

export async function decodeSave(code: string): Promise<SaveData> {
  const clean = code.replace(/\s+/g, '')
  if (!clean.startsWith(PREFIX)) throw new Error('這不是收納勇者團的存檔碼')
  const [sum, body] = clean.slice(PREFIX.length).split('.')
  const broken = new Error('存檔碼不完整，請重新複製一次')
  if (!body || clean.length > MAX_CODE) throw broken
  let save: unknown
  try {
    const bytes = Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
    if (checksum(bytes) !== sum) throw broken
    save = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_TEXT)))
  } catch {
    throw broken
  }
  if (!isSaveData(save)) throw broken
  return save
}
