import { defineConfig } from 'vite';

export default defineConfig({
  // Relative URLs work both for a project subpath and for legacy Pages root.
  base: './',
  plugins: [
    {
      name: 'skyforge-classic-public-paths',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // The repository root is a valid legacy Pages source, where assets
          // live in public/. Vite serves the same files at / and copies their
          // contents to dist/, so browser URLs drop the public/ prefix there.
          return html.replaceAll('./public/', './');
        },
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    // Arena previews are reached through a generated sandbox hostname.
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  build: {
    // The restored engine is loaded as classic scripts from /public. Keep the
    // production HTML and public assets intact instead of emitting an empty
    // chunk for the unused npm Three.js dependency.
  },
});
