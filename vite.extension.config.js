import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: resolve(__dirname, 'extension'),
  envDir: __dirname,
  base: './',
  publicDir: resolve(__dirname, 'extension/public'),
  plugins: [vue()],
  css: {
    postcss: resolve(__dirname, 'extension/postcss.config.js'),
  },
  build: {
    outDir: resolve(__dirname, 'dist-extension'),
    emptyOutDir: true,
    minify: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'extension/popup.html'),
        sidepanel: resolve(__dirname, 'extension/sidepanel.html'),
        capture: resolve(__dirname, 'extension/capture.html'),
        background: resolve(__dirname, 'extension/src/background.js'),
        'content-sync': resolve(__dirname, 'extension/src/content-sync.js'),
        'content-selection': resolve(__dirname, 'extension/src/content-selection.js'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background') return 'background.js'
          if (chunkInfo.name === 'content-sync') return 'content-sync.js'
          if (chunkInfo.name === 'content-selection') return 'content-selection.js'
          return 'assets/[name]-[hash].js'
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
})
