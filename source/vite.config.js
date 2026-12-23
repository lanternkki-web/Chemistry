import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`            -> ../index.html + ../assets  (GitHub Pages)
// `SINGLE=1 npm run build`   -> dist-single/index.html     (one file)
const single = !!process.env.SINGLE
export default defineConfig({
  base: './',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  plugins: single ? [viteSingleFile()] : [],
  build: {
    outDir: single ? 'dist-single' : 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: single ? {} : {
      output: {
        entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor'
          const m = id.match(/src\/(?:data|content)\/([\w-]+)\.(?:js|json)/)
          if (m) return m[1]
        },
      },
    },
  },
})
