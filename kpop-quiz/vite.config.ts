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
      // And the 3D models of Rush Runner and Ludo, so they work in the car too. The two worlds of the new look (2.7 MB with the
      // covers of the games) join them once that look is offered to everybody (`ready: true`); until then nobody downloads them unasked.
      const islands = /^\s*ready: true/m.test(readFileSync(new URL('./src/looks/islands/look.ts', import.meta.url), 'utf8'));
      const plain = ['blockly-media', 'models/rush', 'models/ludo', 'models/ludo/faces', ...(islands ? ['models/islands', 'models/islands/pictures'] : [])].flatMap(dir => {
        const at = new URL(`./public/${dir}/`, import.meta.url);
        return existsSync(at) ? readdirSync(at, { withFileTypes: true }).filter(f => f.isFile()).map(({ name: f }) => ({ url: `/${dir}/${f}`, file: new URL(f, at) })) : [];
      });
      const files = [...Object.keys(bundle).filter(f => (islands ? /\.(js|css|woff2|webp)$/ : /\.(js|css|woff2)$/).test(f)).map(f => `/${f}`), ...plain.map(p => p.url)].sort();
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

/** The live site's headers (netlify.toml), so the end-to-end tests run under the same security rules. */
function liveHeaders(): Record<string, string> {
  const file = new URL('../netlify.toml', import.meta.url);
  if (!existsSync(file)) return {};
  const block = /for = "\/\*"\s*\[headers\.values\]([\s\S]*?)\n\[/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
  return Object.fromEntries([...block.matchAll(/^\s*([\w-]+) = "(.*)"$/gm)].map(m => [m[1], m[2]]));
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
  preview: { headers: liveHeaders() },
  build: {
    // Three.js, Blockly and the detailed coastline are big, but each loads only with its own game.
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
