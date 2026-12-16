import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The React runtime is hosted beside the legacy public frontend on GitHub Pages.
  // Relative chunk URLs keep lazy-loaded features rooted at this React asset directory.
  base: './',
  build: {
    outDir: 'github/assets/react',
    emptyOutDir: true,
    manifest: true,
    sourcemap: true,
    target: 'es2022',
    cssCodeSplit: false,
    rollupOptions: {
      input: 'src/main.tsx',
      output: {
        entryFileNames: 'assets/wmk-react.js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return 'assets/wmk-react.css';
          return 'assets/[name]-[hash][extname]';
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
