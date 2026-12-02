/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { contentPlugin } from './scripts/vitePluginContent.ts';
import { pwaPlugin } from './scripts/vitePluginPwa.ts';

// The deploy workflow sets VITE_BASE to "/<repo name>/", so the site works under any owner and repo name.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  // Unit tests don't need the content build (and shouldn't fail on content errors).
  plugins: [react(), ...(process.env.VITEST ? [] : [contentPlugin(), pwaPlugin()])],
  worker: { format: 'es' },
  // Pyodide must not be pre-bundled: it locates its own files at runtime.
  optimizeDeps: { exclude: ['pyodide'] },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
});
