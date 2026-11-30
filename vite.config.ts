import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import path from 'node:path';
const shim = (f: string) => path.resolve(__dirname, 'src/shims', f);
export default defineConfig({
  base: '/roster-hr-sample/',
  plugins: [react(), tailwind()],
  define: { 'process.env': '{}', 'process.argv': '[]', 'process.cwd': 'String' },
  resolve: { alias: [
    { find: 'express', replacement: shim('express.ts') },
    { find: 'better-sqlite3', replacement: shim('better-sqlite3.ts') },
    { find: 'node:crypto', replacement: shim('crypto.ts') },
    { find: 'node:fs', replacement: shim('fs.ts') },
    { find: 'node:path', replacement: shim('path.ts') },
  ] },
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true },
});
