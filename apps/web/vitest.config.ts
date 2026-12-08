import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // Full-page tests chain many user-event steps; under `pnpm check` they share the CPU with tsc, lint,
    // the API tests and the build, and Vitest's 5 s default made them fail at random.
    testTimeout: 15_000,
  },
})
