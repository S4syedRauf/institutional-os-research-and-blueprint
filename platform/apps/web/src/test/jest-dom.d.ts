/**
 * Type the jest-dom matchers on Vitest 4's `expect` (registered in setup.ts).
 */
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers';

declare module 'vitest' {
  interface Matchers<T = unknown> extends TestingLibraryMatchers<unknown, T> {
    readonly __jestDom?: never;
  }
}
