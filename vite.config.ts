import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Vercel publishes dist/ as the site root. Keep the GAS-facing URL stable:
  // /assets/react/assets/wmk-react.js and /assets/react/assets/wmk-react.css.
  // The relative base keeps lazy-loaded chunks beside the React entry bundle.
  base: './',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    sourcemap: true,
    target: 'es2022',
    cssCodeSplit: false,
    rollupOptions: {
      input: 'src/main.tsx',
      output: {
        entryFileNames: 'assets/react/assets/wmk-react.js',
        chunkFileNames: 'assets/react/assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'assets/react/assets/wmk-react.css';
          }
          return 'assets/react/assets/[name]-[hash][extname]';
        },
      },
    },
  },
  test: {
    include: ['tests/react/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: [],
    clearMocks: true,
  },
});
