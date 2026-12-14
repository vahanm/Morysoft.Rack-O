import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

// Test builds (RUNGLY_TEST=1, set by the test deploy) add a noindex meta as a second guard; the server header is
// the first (Morysoft.Studio docs/web-and-policies.md).
const testMeta = (): Plugin => ({
  name: 'rungly-test-meta',
  transformIndexHtml: (html) =>
    process.env.RUNGLY_TEST === '1'
      ? html.replace('</head>', '  <meta name="robots" content="noindex, nofollow, noarchive">\n</head>')
      : html,
});

export default defineConfig({
  base: './',
  plugins: [preact(), testMeta()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { port: 5194, host: true },
  build: { outDir: 'dist', emptyOutDir: true },
});