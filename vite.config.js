import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const projectPath = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: projectPath('./app'),
  plugins: [react()],
  build: {
    outDir: projectPath('./dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: { home: projectPath('./app/index.html'), demo: projectPath('./app/demo/index.html') }
    }
  }
});
