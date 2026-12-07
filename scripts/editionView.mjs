import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const game = fileURLToPath(new URL('../', import.meta.url));
export const rampPack = join(game, 'editions/ramp');

// Preserve relative imports across the two source trees. The edition supplies just its overrides.
function linkTree(source, target) {
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name), to = join(target, entry.name);
    if (entry.isDirectory()) linkTree(from, to);
    else {
      if (existsSync(to)) rmSync(to);
      symlinkSync(from, to);
    }
  }
}

export function createEditionView(pack, edition) {
  const root = mkdtempSync(join(tmpdir(), 'skate20xx-edition-'));
  function dispose() {
    process.off('exit', dispose);
    rmSync(root, { recursive: true, force: true });
  }
  process.once('exit', dispose);
  for (const folder of ['src', 'tests', 'scripts', 'docs', 'public']) {
    linkTree(join(game, folder), join(root, folder));
    if (existsSync(join(pack, folder))) linkTree(join(pack, folder), join(root, folder));
  }
  for (const file of ['index.html', 'tsconfig.json', 'package.json', 'node_modules']) {
    symlinkSync(join(game, file), join(root, file));
  }
  return { root, dispose, config: {
    root, configFile: false, resolve: { preserveSymlinks: true },
    cacheDir: join(root, '.vite-' + edition),
    server: {
      fs: {
        allow: [root, game, pack],
        deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml',
          '**/.git/**', '**/.dev.vars*', '**/editions/**', '**/.local/**'],
      },
      watch: { usePolling: true, interval: 300 },
    },
  }};
}
