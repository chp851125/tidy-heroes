import type {Theme} from './theme'

const found = import.meta.glob<Theme>('./*/index.ts', {eager: true, import: 'theme'})

export const THEMES: Theme[] = Object.values(found).sort((a, b) => a.map.order - b.map.order)
export const themeOf = (id: string): Theme | undefined => THEMES.find(t => t.map.id === id)
