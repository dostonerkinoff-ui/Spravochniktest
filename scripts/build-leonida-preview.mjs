// Builds a self-contained preview for sandboxed hosts (no service worker, relative URLs).
// The full PWA build is `pnpm build`.
import { execFileSync } from 'node:child_process';
import { readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-preview');
execFileSync(
  process.execPath,
  [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--base=./', '--outDir', 'dist-preview', '--emptyOutDir'],
  { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_LEONIDA_PREVIEW: '1', ATLAS_BASE_PATH: './' } },
);
// Files the preview does not use are left out.
for (const path of [
  'assets/gta6-leonida-atlas/basemap.webp',
  'assets/gta6-leonida-atlas/preview.webp',
  'assets/gta6-leonida-atlas/project-preview.webp',
  'assets/gta6-leonida-atlas/ATTRIBUTION.md',
  // Data files are not part of the preview: the owner loads the point base from their own file,
  // and the Atlas community catalogue belongs to the full build.
  'data/leonida/points.v1.json',
  'data/leonida/import-report.json',
  'assets/street-leonida',
])
  await rm(join(out, path), { recursive: true, force: true });
// Drop the project-page chunk, but never a file the entry script imports statically.
const entryHtml = await readFile(join(out, 'index.html'), 'utf8');
const needed = new Set();
const queue = [...entryHtml.matchAll(/(?:src|href)="\.\/assets\/([^"]+\.js)"/g)].map((match) => match[1]);
while (queue.length) {
  const name = queue.pop();
  if (needed.has(name)) continue;
  needed.add(name);
  const code = await readFile(join(out, 'assets', name), 'utf8');
  for (const match of code.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) queue.push(match[1]);
}
for (const name of await readdir(join(out, 'assets'))) {
  if (/^ProjectPage-[^/]+\.(?:js|css)$/.test(name) && !needed.has(name))
    await rm(join(out, 'assets', name));
}
// The preview carries no font files: the same families come from Google Fonts, which sandboxed
// hosts allow. Bundled @font-face rules are removed so they cannot shadow the hosted ones.
for (const name of await readdir(join(out, 'assets'))) {
  if (/\.woff2?$/.test(name)) await rm(join(out, 'assets', name));
  else if (name.endsWith('.css')) {
    const path = join(out, 'assets', name);
    await writeFile(path, (await readFile(path, 'utf8')).replace(/@font-face\{[^}]*\}/g, ''));
  }
}
// Sandboxed hosts sniff the document type and may serve files from an opaque origin.
const indexPath = join(out, 'index.html');
await writeFile(
  indexPath,
  (await readFile(indexPath, 'utf8'))
    .replace(/^<!doctype html>/i, '<!DOCTYPE html>')
    .replace(/ crossorigin(?=[ >])/g, '')
    .replace(
      '</head>',
      '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=Oswald:wght@500&display=swap" />\n  </head>',
    ),
);
async function walk(directory) {
  let files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files = files.concat(await walk(path));
    else files.push({ path: path.slice(out.length + 1), size: (await stat(path)).size });
  }
  return files;
}
const files = await walk(out);
console.log(`Preview: ${files.length} files, ${(files.reduce((sum, file) => sum + file.size, 0) / 1048576).toFixed(1)} MiB → dist-preview/`);
