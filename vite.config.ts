
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  // Keep the existing Google Apps Script asset URLs stable.
  base: './',

  publicDir: 'public',

  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    sourcemap: true,
    target: 'es2022',

    // Keep all React styles in one CSS file.
    cssCodeSplit: false,

    rollupOptions: {
      input: 'src/main.tsx',

      output: {
        // Stable React entry URL used by Google Apps Script.
        entryFileNames: 'assets/react/assets/wmk-react.js',

        // Inline lazy-loaded modules into the single React entry.
        // This prevents shared React modules from being imported
        // through a second URL without the original query string.
        inlineDynamicImports: true,

        // Keep generated assets in the existing asset directory.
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
