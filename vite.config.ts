import {defineConfig} from 'vite'

export default defineConfig({
  base: '/tidy-heroes/',
  build: {target: 'es2022', chunkSizeWarningLimit: 2000}
})
