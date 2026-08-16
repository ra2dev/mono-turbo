import baseConfig from '@repo/vite-config'
import { defineConfig, mergeConfig } from 'vite'

export default mergeConfig(
  baseConfig,
  defineConfig({
    server: { port: 5173 },
  })
)
