import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const page = p => resolve(import.meta.dirname, p);

// Multi-page build: every page has its own HTML entry and folder (pretty URLs)
export default defineConfig({
  build: {
    rolldownOptions: {
      input: {
        home: page('index.html'),
        listings: page('listings/index.html'),
        about: page('about/index.html'),
        contact: page('contact/index.html'),
        owner: page('owner/index.html'),
      },
    },
  },
});
