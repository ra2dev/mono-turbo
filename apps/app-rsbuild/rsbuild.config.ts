import { defineConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'

export default defineConfig({
  plugins: [pluginReact()],
  html: {
    title: 'Rsbuild + @repo/ui',
  },
  server: {
    port: 5174,
  },
  source: {
    entry: {
      index: './src/main.tsx',
    },
  },
})
