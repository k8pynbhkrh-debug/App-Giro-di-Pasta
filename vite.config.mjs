import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Trägt die gebauten Dateien (JS/CSS/Schriften mit Hash im Namen) in den
// Service Worker ein, damit das Spiel nach dem ersten Laden offline läuft.
// Die Cache-Version bekommt eine Prüfsumme über den Inhalt aller gebauten Dateien
// (auch Bilder, HTML, Manifest) – jede Änderung erneuert den Cache, ohne dass
// CACHE_VERSION von Hand hochgezählt werden muss. Alte Caches räumt der SW weg.
function precacheBuildAssets() {
  let outDir = 'dist';
  let assets = [];

  return {
    name: 'giro-precache-build-assets',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    generateBundle(_options, bundle) {
      assets = Object.values(bundle)
        // Leere Chunks (privacy/support ohne eigenes JS) schreibt Vite nicht – nicht vorab laden.
        .filter(item => !(item.type === 'chunk' && item.code.trim() === ''))
        .map(item => item.fileName)
        .filter(fileName => /\.(js|css|woff2)$/.test(fileName))
        .sort()
        .map(fileName => `./${fileName}`);
    },
    async closeBundle() {
      const swPath = resolve(outDir, 'service-worker.js');
      const source = await readFile(swPath, 'utf8');
      const marker = 'const BUILD_ASSETS = [];';
      if (!source.includes(marker)) {
        throw new Error(`service-worker.js: Platzhalter "${marker}" fehlt`);
      }
      const hash = createHash('sha256').update(source).update(assets.join('|'));
      for (const relPath of (await readdir(outDir, { recursive: true })).sort()) {
        const filePath = resolve(outDir, relPath);
        if (filePath === swPath || !(await stat(filePath)).isFile()) continue;
        hash.update(relPath).update(await readFile(filePath));
      }
      const buildHash = hash.digest('hex').slice(0, 10);
      const output = source
        .replace(marker, `const BUILD_ASSETS = ${JSON.stringify(assets)};`)
        .replace(/const CACHE_VERSION = "([^"]+)";/, `const CACHE_VERSION = "$1-${buildHash}";`);
      await writeFile(swPath, output);
    }
  };
}

export default defineConfig({
  plugins: [precacheBuildAssets()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        support: resolve(__dirname, 'support.html')
      }
    }
  }
});
