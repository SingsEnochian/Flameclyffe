import { defineConfig } from 'vite';
import {resolve} from 'node:path';

export default defineConfig({
  root: 'apps/wayglass',
  base: './',
  build: {
    outDir: '../../dist/wayglass',
    emptyOutDir: true,
    rollupOptions: {input: {
      main: resolve('apps/wayglass/index.html'),
      earthGateBreath: resolve('apps/wayglass/earth-gate-breath.html'),
    }},
  },
  server: {
    host: '127.0.0.1',
    port: 5186,
    strictPort: true,
    proxy: {
      '/api/v1': 'http://127.0.0.1:3000',
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4186,
    strictPort: true,
  },
});
