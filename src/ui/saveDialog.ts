import {decodeSave, encodeSave, type SaveData} from '../core/save'
import {h} from './dom'

const show = (title: string, ...body: (HTMLElement | string)[]) => {
  const el = h('dialog', {class: 'panel'}, h('h2', {}, title), ...body)
  el.addEventListener('close', () => el.remove())
  document.body.append(el)
  el.showModal()
  return el
}

export async function openExport(save: SaveData) {
  const code = await encodeSave(save)
  const area = h('textarea', {readonly: true, rows: 6, 'aria-label': '存檔碼'})
  area.value = code
  const copy = h('button', {type: 'button', class: 'primary', onClick: () => void run()}, '複製存檔碼')
  const run = async () => {
    area.select()
    try {
      await navigator.clipboard.writeText(code)
      copy.textContent = '已複製'
    } catch {
      copy.textContent = '已選取，請按 Ctrl+C'
    }
  }
  const el = show('匯出存檔碼', h('p', {}, '包含三張地圖的進度。貼到記事本保存，之後在大廳匯入就能接著整理。'), area, h('div', {class: 'buttons'}, copy, h('button', {type: 'button', onClick: () => el.close()}, '關閉')))
}

/** apply 會在資料不合理時丟出錯誤，此時目前進度不受影響。 */
export function openImport(apply: (save: SaveData) => void) {
  const area = h('textarea', {rows: 6, 'aria-label': '貼上存檔碼', placeholder: '貼上 TIDY1. 開頭的存檔碼'})
  const note = h('p', {class: 'status error', role: 'status'})
  const run = async () => {
    try {
      apply(await decodeSave(area.value))
      el.close()
    } catch (e) {
      note.textContent = e instanceof Error ? e.message : '讀取失敗'
    }
  }
  const el = show(
    '匯入存檔碼',
    h('p', {}, '會取代這個房間三張地圖目前的進度。'),
    area,
    note,
    h('div', {class: 'buttons'}, h('button', {type: 'button', class: 'primary', onClick: () => void run()}, '匯入並取代'), h('button', {type: 'button', onClick: () => el.close()}, '取消'))
  )
}
