// Registers @testing-library/jest-dom's matchers on Vitest's `expect` for the
// type checker. The runtime import lives in @repo/vitest-config's setup file,
// which is outside this package's tsconfig program.
import '@testing-library/jest-dom/vitest'
