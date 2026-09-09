import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ZylForge marketing site — fully offline-safe build.
// No external asset/CDN dependency: fonts ship via @fontsource, all visuals
// are inline SVG / CSS / canvas.
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
  },
})
