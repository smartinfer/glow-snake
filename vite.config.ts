/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dependencies may live in an ancestor directory (shared, read-only); caches
// are kept outside the project so test and build runs write nothing here.
export default defineConfig({
  plugins: [react()],
  cacheDir: '../.vite-cache',
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: { outDir: 'dist', emptyOutDir: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', '*.test.{ts,tsx}', '.oracle_*.test.{ts,tsx}'],
    passWithNoTests: false,
  },
})
