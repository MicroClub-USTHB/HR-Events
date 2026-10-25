import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'nodenext' } })],
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    environment: 'node',
    include: ['test-int/**/*.int.spec.ts'],
    globalSetup: ['./test-int/setup/global-setup.ts'],
    setupFiles: ['./test-int/setup/teardown-file.ts'],
    passWithNoTests: true,
  },
});
