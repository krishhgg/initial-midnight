import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  // The archived offline games embed the whole scene in each HTML file.
  // Only the source page needs dependency discovery in development.
  optimizeDeps: { entries: ['index.html'] },
  build: { target: 'es2022' },
})
