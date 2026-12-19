import { defineConfig } from 'vite';

// base './' để chạy được ở mọi đường dẫn (tên miền riêng, Vercel, Netlify hay GitHub Pages /WMS/)
export default defineConfig({
  base: './',
  build: { outDir: 'dist', emptyOutDir: true }
});
