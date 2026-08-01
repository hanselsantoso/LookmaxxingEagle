import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    setupFiles: ['@testing-library/jest-dom/vitest'],
    // Required so @testing-library/react's auto-cleanup (which checks
    // `typeof afterEach === 'function'` as a global) runs between tests;
    // without this, DOM nodes from prior tests in the same file leak
    // into later tests (e.g. render() called 3x -> "found multiple
    // elements" failures unrelated to the component under test).
    globals: true,
  },
});
