/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

/**
 * Emits /sw.js (from sw/sw.js) with this build's JS/CSS files to precache and a version
 * derived from them, so every deploy installs a fresh offline cache. See sw/sw.js.
 */
function serviceWorker(): Plugin {
  return {
    name: 'funquest-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Fonts too, so they are stored at install and after every update (the app works offline).
      // Plus Blockly's few media files (Robo Quest), which it would otherwise fetch from blockly.com.
      // And the 3D models of Rush Runner, so the city works in the car too.
      const plain = ['blockly-media', 'models/rush'].flatMap(dir => {
        const at = new URL(`./public/${dir}/`, import.meta.url);
        return existsSync(at) ? readdirSync(at).map(f => ({ url: `/${dir}/${f}`, file: new URL(f, at) })) : [];
      });
      const files = [...Object.keys(bundle).filter(f => /\.(js|css|woff2)$/.test(f)).map(f => `/${f}`), ...plain.map(p => p.url)].sort();
      // Built files carry a hash in their name; the plain ones don't, so their contents count too.
      const hash = createHash('sha1').update(files.join('|'));
      for (const p of plain) hash.update(readFileSync(p.file));
      const version = hash.digest('hex').slice(0, 10);
      const source = readFileSync(new URL('./sw/sw.js', import.meta.url), 'utf8')
        .replaceAll('__VERSION__', version)
        .replaceAll('__PRECACHE__', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
  build: {
    chunkSizeWarningLimit: 600,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
