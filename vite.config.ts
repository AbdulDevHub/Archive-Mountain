/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Read env vars without pulling in @types/node just for `process`.
const nodeEnv = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

export default defineConfig({
  // Archive Mountain's build.sh sets BASE_PATH to the subfolder the static deploy serves this app from.
  base: nodeEnv.BASE_PATH ?? '/',
  plugins: [react()],
  // three.js lives in the lazy-loaded World chunk (~280 kB gzip); that is expected.
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
