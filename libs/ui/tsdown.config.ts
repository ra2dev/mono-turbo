import { createHash } from 'node:crypto'
import path from 'node:path'
import { defineConfig } from 'tsdown'

const packageRoot = import.meta.dirname

/**
 * Scope a CSS-module class to a hash of its *package-relative* path.
 *
 * Both the old esbuild plugin and Lightning CSS's default hash derive from the
 * absolute file path, so class names changed with the checkout location — the
 * committed `dist` had `/Users/<someone>/...` baked into its hashes and CI
 * produced different output again. Hashing the relative path makes the build
 * reproducible on every machine.
 */
function generateScopedName(name: string, filename: string): string {
  const relative = path
    .relative(packageRoot, filename)
    .split(path.sep)
    .join('/')
  const hash = createHash('sha256')
    .update(relative)
    .digest('base64url')
    .slice(0, 6)

  return `${hash}_${name}`
}

/**
 * `@tsdown/css` gives Rolldown first-class CSS-modules support: each
 * `*.module.css` is scoped, its class map is inlined into the JS chunk, and the
 * compiled CSS is extracted to one stylesheet, exposed as `@repo/ui/styles.css`.
 * That replaces the ~60-line hand-written esbuild plugin this library used to
 * carry.
 */
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  treeshake: true,
  sourcemap: false,
  // React is a peer dependency; never bundle it.
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime'],
  },
  css: {
    // Lightning CSS (the default transformer) only accepts a *string* pattern
    // for scoped names, and none of its placeholders are path-independent.
    // PostCSS accepts the function above.
    transformer: 'postcss',
    modules: {
      generateScopedName,
    },
  },
})
