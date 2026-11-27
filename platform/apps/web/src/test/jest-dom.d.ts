/**
 * Type the jest-dom matchers on Vitest 4's `expect` (registered in setup.ts).
 */
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers';

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type
  interface Matchers<T = any> extends TestingLibraryMatchers<unknown, T> {}
}
