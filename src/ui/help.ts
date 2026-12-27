import {h} from './dom'
import {read, write} from './storage'

const KEY = 'tidy-help-seen'
const row = (keys: string, text: string) => h('tr', {}, h('th', {scope: 'row'}, keys), h('td', {}, text))

export function openHelp() {
  if (document.querySelector('.help')) return
  const el = h(
    'dialog',
    {class: 'panel help'},
    h('h2', {}, '怎麼玩'),
    h('p', {}, '把地上的東西撿起來，放回同一類的架子。造型和顏色不同沒關係，拿起來時會告訴你它是哪一類。'),
    h('table', {}, row('W A S D', '走路'), row('滑鼠左鍵', '撿東西；點架子就放上去'), row('滑鼠右鍵', '放下最後拿的那件'), row('1～6', '表情'), row('M', '開關聲音'), row('H', '打開這個說明')),
    h('p', {}, '放滿一排或整理完一區，全隊會一起學會新能力。放錯只會彈出來，不扣分也不限時。'),
    h('button', {type: 'button', class: 'primary', onClick: () => el.close()}, '知道了')
  )
  el.addEventListener('close', () => el.remove())
  document.body.append(el)
  el.showModal()
}

/** 第一次進遊戲時自動打開一次 */
export function helpOnce() {
  if (read<boolean>('localStorage', KEY)) return
  write('localStorage', KEY, true)
  openHelp()
}
