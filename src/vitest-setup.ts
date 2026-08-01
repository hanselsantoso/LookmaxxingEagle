// Registers jest-dom's DOM matchers (toHaveAttribute, etc.) on vitest's
// `expect`, both at runtime (via vitest.config.ts test.setupFiles) and for
// the TypeScript compiler (this file is under `src`, which tsconfig.json
// already includes, so its `declare module 'vitest'` augmentation from
// `@testing-library/jest-dom/vitest` applies project-wide).
import '@testing-library/jest-dom/vitest'
