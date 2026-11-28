// Renders the LEONIDA app icons (original artwork) from one SVG. Run after changing the design.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** A sun setting into the gulf: `inset` leaves a safe zone for maskable icons. */
function icon(inset) {
  const s = (1 - inset * 2).toFixed(3);
  const t = (512 * inset).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b1340"/><stop offset="0.45" stop-color="#4a1d58"/>
      <stop offset="0.78" stop-color="#b33b6f"/><stop offset="1" stop-color="#f08a55"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe08a"/><stop offset="0.55" stop-color="#ffb054"/><stop offset="1" stop-color="#ff6fae"/>
    </linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3b1a55"/><stop offset="1" stop-color="#06171f"/>
    </linearGradient>
    <clipPath id="above"><rect x="0" y="0" width="512" height="330"/></clipPath>
  </defs>
  <rect width="512" height="512" fill="url(#sky)"/>
  <g transform="translate(${t} ${t}) scale(${s})">
    <g clip-path="url(#above)">
      <circle cx="256" cy="262" r="150" fill="url(#sun)"/>
      <rect x="96" y="238" width="320" height="10" fill="#7a2a66"/>
      <rect x="96" y="268" width="320" height="15" fill="#7a2a66"/>
      <rect x="96" y="301" width="320" height="22" fill="#7a2a66"/>
    </g>
    <rect x="-200" y="330" width="912" height="400" fill="url(#sea)"/>
    <g stroke="#ffb6d5" stroke-linecap="round" opacity="0.7">
      <line x1="150" x2="362" y1="362" y2="362" stroke-width="9"/>
      <line x1="186" x2="326" y1="394" y2="394" stroke-width="7"/>
      <line x1="220" x2="292" y1="424" y2="424" stroke-width="5"/>
    </g>
  </g>
</svg>`;
}

const plain = icon(0);
await writeFile(join(root, 'public/icons/leonida.svg'), plain);
for (const [name, size, svg] of [
  ['icon-192.png', 192, plain],
  ['icon-512.png', 512, plain],
  ['icon-maskable-512.png', 512, icon(0.1)],
  ['apple-touch-icon.png', 180, plain],
]) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(join(root, 'public/icons', name));
}
console.log('LEONIDA icons written to public/icons');
