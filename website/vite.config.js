import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The design kit lives in public/assets (plain files the page loads as they are), so the
// bundle goes to /_app to keep the two apart.
export default defineConfig({
  plugins: [react()],
  build: {
    assetsDir: '_app',
    chunkSizeWarningLimit: 900,
  },
});
