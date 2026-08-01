// Registers jest-dom's DOM matchers (toHaveAttribute, etc.) on vitest's
// `expect`, both at runtime (via vitest.config.ts test.setupFiles) and for
// the TypeScript compiler (this file is under `src`, which tsconfig.json
// already includes, so its `declare module 'vitest'` augmentation from
// `@testing-library/jest-dom/vitest` applies project-wide).
import '@testing-library/jest-dom/vitest'

// jsdom 27+ delegates window.localStorage to Node's own flag-gated Storage
// implementation and leaves the property undefined without it -- confirmed
// via a throwaway probe test, jsdom logs "ExperimentalWarning: localStorage
// is not available because --localstorage-file was not provided." Nothing in
// this project's tooling (package.json's `test` script, .mise.toml) passes
// that flag, and adding one is out of scope here -- so a minimal spec-shaped
// in-memory Storage polyfill is installed instead, only when the real one
// isn't present. This is what main.tsx's `window.localStorage` StoragePort
// argument resolves to under test, which is what lets
// src/main.wiring.test.tsx's persistence tests exercise the real global end
// to end (main.tsx -> saveBoard -> window.localStorage -> re-read) instead of
// mocking it -- src/data/leaderboard.test.ts sidesteps this same gap by
// injecting its own in-memory StoragePort directly, which is fine for
// leaderboard.ts's pure unit tests but isn't an option for an integration
// test whose entire point is proving main.tsx reaches the real global.
if (typeof window !== 'undefined' && !window.localStorage) {
  class MemoryStorage implements Storage {
    private store = new Map<string, string>();
    get length() {
      return this.store.size;
    }
    clear() {
      this.store.clear();
    }
    getItem(key: string) {
      return this.store.has(key) ? this.store.get(key)! : null;
    }
    key(index: number) {
      return Array.from(this.store.keys())[index] ?? null;
    }
    removeItem(key: string) {
      this.store.delete(key);
    }
    setItem(key: string, value: string) {
      this.store.set(key, String(value));
    }
  }
  Object.defineProperty(window, 'localStorage', {
    value: new MemoryStorage(),
    writable: true,
    configurable: true,
  });
}
