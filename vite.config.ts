import { defineConfig } from 'vite';
import { resolve } from 'node:path';
/** relative base: the same build runs at a domain root, under /Bounty-Blues-Pinball/ or from any folder */
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { input: { site: resolve(__dirname, 'index.html'), play: resolve(__dirname, 'play/index.html') } } },
});
