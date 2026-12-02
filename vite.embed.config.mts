import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// The live screens on focusformac.app: the renderer with demo data, built into docs/demo/ (npm run build:embed).
export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: {
    outDir: 'docs/demo',
    emptyOutDir: true,
    rollupOptions: { input: path.resolve(__dirname, 'embed.html') },
  },
});
