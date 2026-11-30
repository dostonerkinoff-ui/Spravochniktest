import { existsSync } from 'node:fs';
import { configDefaults, defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

// The point base may be absent from a copy of the repository. Tests that check the real
// 6,512 records run wherever the files are present and are left out where they are not.
const hasOwnerData = existsSync('public/data/leonida/points.v1.json') && existsSync('data/sources/public-base/gta6_leonida_all_coordinates.json');
const needsOwnerData = ['tests/unit/leonida-points.test.ts', 'tests/unit/leonida-search.test.ts', 'tests/unit/leonida-tools.test.ts', 'tests/unit/leonida-user-base.test.ts', 'tests/unit/leonida-collections.test.ts', 'tests/unit/leonida-descriptions.test.ts', 'tests/unit/leonida-events.test.ts', 'tests/unit/leonida-characters.test.ts', 'tests/unit/leonida-codes.test.ts', 'tests/unit/leonida-gamemap.test.ts'];

export default defineConfig({
  resolve: {
    alias: {
      'virtual:atlas-account': fileURLToPath(
        new URL('./src/capabilities/GuestExtension.tsx', import.meta.url),
      ),
      '@features': fileURLToPath(new URL('./src/features', import.meta.url)),
      '@lib': fileURLToPath(new URL('./src/lib', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'], exclude: [...configDefaults.exclude, ...(hasOwnerData ? [] : needsOwnerData)], environment: 'node' },
});
