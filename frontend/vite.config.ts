import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  test: { environment: 'jsdom' },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 3000,
    strictPort: true,
    // Same origin as the app, so cookies work without CORS. The Origin header is kept.
    proxy: { '/api': { target: 'http://localhost:3001', changeOrigin: false } },
  },
});
