/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site under /<repository>/: the deploy workflow sets VITE_BASE.
// Each deploy also stamps its file names with the commit: a chunk whose content did not
// change keeps its content hash, and a CDN edge that kept a broken (empty) copy of that
// URL from an earlier deploy would otherwise keep serving it.
const stamp = (process.env.GITHUB_SHA ?? '').slice(0, 7);
const suffix = stamp ? `-${stamp}` : '';

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  css: {
    modules: {
      localsConvention: 'camelCaseOnly',
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rolldownOptions: {
      output: {
        entryFileNames: `assets/[name]-[hash]${suffix}.js`,
        chunkFileNames: `assets/[name]-[hash]${suffix}.js`,
        assetFileNames: `assets/[name]-[hash]${suffix}[extname]`,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: {
      modules: { classNameStrategy: 'non-scoped' },
    },
  },
});
