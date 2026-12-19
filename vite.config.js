import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';

// Mã nguồn tĩnh nằm ngay thư mục gốc (css/, js/, assets/) để GitHub Pages
// phục vụ thẳng từ nhánh main. Khi build bằng Vite, các thư mục này được chép
// nguyên sang dist/ vì script viết dạng thường (không phải module).
const STATIC = ['css', 'js', 'assets'];

export default defineConfig({
  base: './',
  publicDir: false,
  build: { outDir: 'dist', emptyOutDir: true },
  plugins: [{
    name: 'copy-static',
    apply: 'build',
    closeBundle() {
      for (const d of STATIC) cpSync(d, `dist/${d}`, { recursive: true });
    }
  }]
});
