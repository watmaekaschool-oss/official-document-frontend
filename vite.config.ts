import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base:'./', plugins:[react()],
  define:{'process.env.NODE_ENV':'"production"'},
  build:{modulePreload:false,target:'es2022', rollupOptions:{preserveEntrySignatures:'strict',input:'src/main.tsx',output:{format:'es',entryFileNames:'v590/start.js',chunkFileNames:'v590/chunks/[name]-[hash].js'}}}
})
