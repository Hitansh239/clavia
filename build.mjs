#!/usr/bin/env node
/**
 * Copies the site's pages from src/ into dist/, which Vercel serves.
 *
 *   /               src/qa/index.html      the site's page: the menu, and copies of the QA pages (src/qa/pages)
 *   #/, #/review-tables   src/clavia-rt.html   the artifact Clavia (RT), byte for byte: New Chat and Review Tables, in a frame
 *   #/repository    src/vault.html.gz      Repository, shown in a frame; kept compressed, unpacked here
 *   Settings        src/settings-proto.html, which frames src/settings-qa-pages.html
 *
 * Zero dependencies. Run: node build.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

cpSync(join(src, 'qa'), join(dist, 'qa'), { recursive: true });
cpSync(join(src, 'qa', 'index.html'), join(dist, 'index.html'));
for (const page of ['settings-proto.html', 'settings-qa-pages.html', 'clavia-rt.html']) {
  cpSync(join(src, page), join(dist, page));
}
writeFileSync(join(dist, 'vault.html'), gunzipSync(readFileSync(join(src, 'vault.html.gz'))));

console.log('dist/ built: index, vault, settings-proto, settings-qa-pages, clavia-rt, qa/');
