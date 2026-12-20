import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  // Build every environment with one `vite build`.
  builder: {},
  environments: {
    client: { build: { outDir: 'dist' } },
    // The ssr environment makes the plugin emit remoteEntry.ssr.js next to the
    // browser remoteEntry.js; the host's Node server runs that one.
    ssr: {
      build: { outDir: 'dist', emptyOutDir: false, ssr: './src/App.tsx' },
    },
  },
  plugins: [
    federation({
      dts: false,
      name: 'chat',
      filename: 'remoteEntry.js',
      // mf-manifest.json lists each expose's CSS files, which the host renders
      // as <link> tags in the server HTML.
      manifest: true,
      exposes: {
        './App': './src/App.tsx',
        './loader': './src/loader.ts',
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
        'react-router': { singleton: true, requiredVersion: '^8.0.0' },
      },
    }),
    react(),
    tsconfigPaths(),
  ],
  build: { target: 'chrome89' },
  server: { port: 4174, cors: true, origin: 'http://localhost:4174' },
  preview: { port: 4174, cors: true },
})
