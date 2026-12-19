import { defineConfig } from 'vite';

export default defineConfig({
  // The production HTML is served from a project subpath (GitHub Pages).
  // Vite rewrites root-relative public assets to relative URLs in dist/.
  base: './',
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
