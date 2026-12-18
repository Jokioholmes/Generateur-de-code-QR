import { defineConfig } from 'vite';

// Relative URLs make the same build work on GitHub Pages project sites,
// which are served from a /repository-name/ sub-path.
export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    // Allow the sandbox preview URL; this only affects the local dev server.
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
