import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
  },
  build: {
    // "npm run build" puts the app inside Spring Boot, so it is served on http://localhost:8080 too
    outDir: '../src/main/resources/static',
    emptyOutDir: true,
  },
});
