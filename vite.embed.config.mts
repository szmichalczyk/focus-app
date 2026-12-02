import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// The screens on focusformac.app: the renderer with demo data, built into out/embed/ and filmed by
// scripts/render-landing.mjs (npm run render:landing).
export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: {
    outDir: 'out/embed',
    emptyOutDir: true,
    rollupOptions: { input: path.resolve(__dirname, 'embed.html') },
  },
});
