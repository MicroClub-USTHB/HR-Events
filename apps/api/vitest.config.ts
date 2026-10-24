import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'nodenext' } })],
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    environment: 'node',
    include: ['test/**/*.spec.ts'],
    passWithNoTests: true,
    hookTimeout: 30000,
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.module.ts',
        'src/**/*.enum.ts',
        'src/**/*.interface.ts',
        'src/**/*.constant.ts',
        'src/**/*.controller.ts',
        'src/**/*.repository.ts',
        'src/**/*.table.ts',
        'src/router/**',
        'src/configs/**',
        'src/main.ts',
      ],
    },
  },
});
