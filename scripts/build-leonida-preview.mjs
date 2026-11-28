// Builds a self-contained preview for sandboxed hosts (no service worker, relative URLs,
// no 3D explorer assets). The full PWA build is `pnpm build`.
import { execFileSync } from 'node:child_process';
import { readdir, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-preview');
execFileSync(
  process.execPath,
  [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--base=./', '--outDir', 'dist-preview', '--emptyOutDir'],
  { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_LEONIDA_PREVIEW: '1', ATLAS_BASE_PATH: './' } },
);
// The 3D explorer is not reachable in the preview, so its code and textures are left out.
for (const path of [
  'assets/street-leonida/maps/gtadb-yanis-16-z5',
  'assets/street-leonida/facades',
  'assets/street-leonida/surfaces',
  'assets/street-leonida/vegetation',
  'assets/street-leonida/textures',
  'assets/street-leonida/sprites',
  'assets/gta6-leonida-atlas/basemap.webp',
  'assets/gta6-leonida-atlas/preview.webp',
  'assets/gta6-leonida-atlas/project-preview.webp',
])
  await rm(join(out, path), { recursive: true, force: true });
for (const name of await readdir(join(out, 'assets'))) {
  if (/^(?:ExplorerView|walk-[a-z-]+|ProjectPage|three[\w.-]*)-[^/]+\.(?:js|css)$/.test(name))
    await rm(join(out, 'assets', name));
}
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
