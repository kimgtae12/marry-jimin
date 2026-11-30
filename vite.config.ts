import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  // GitHub Pages(https://kimgtae12.github.io/marry-jimin/) 하위 경로로 배포
  base: command === 'build' ? '/marry-jimin/' : '/',
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { host: true },
  build: {
    rollupOptions: {
      // 청첩장 + 관리자 페이지 (/darkroom/ 게스트스냅, /guestlist/ 참석여부)
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        darkroom: fileURLToPath(new URL('./darkroom/index.html', import.meta.url)),
        guestlist: fileURLToPath(new URL('./guestlist/index.html', import.meta.url)),
      },
    },
  },
}))
