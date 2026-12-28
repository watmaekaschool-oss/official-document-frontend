import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base:'./', plugins:[react()],
  define:{'process.env.NODE_ENV':'"production"'},
  build:{target:'es2022', lib:{entry:'src/main.tsx',name:'WMKRelease',formats:['iife'],fileName:()=> 'v590/start.js'}}
})
