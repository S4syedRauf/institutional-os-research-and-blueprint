import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

export default defineConfig({
  // SWC so NestJS decorator metadata works in tests.
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['db/test/**/*.test.ts', 'apps/*/test/**/*.test.ts', 'packages/*/test/**/*.test.ts', 'scripts/**/*.test.ts'],
    globalSetup: ['db/test/global-setup.ts'],
    // Integration tests share one database; run files serially for determinism.
    fileParallelism: false,
    testTimeout: 20000,
  },
});
