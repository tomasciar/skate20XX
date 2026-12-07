import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, join, resolve } from 'node:path';
import { build, createServer } from 'vite';
import { createEditionView, game, rampPack } from './editionView.mjs';

const [command, edition = 'dlc'] = process.argv.slice(2);
if (!['dev', 'build', 'test'].includes(command)) throw Error('Expected dev, build, or test.');
if (!['dlc', 'ramp'].includes(edition)) throw Error('Unknown edition.');
function privateCheckout() {
  const checkout = process.env.SKATE_DLC_DIR ? resolve(process.env.SKATE_DLC_DIR)
    : [resolve(game, '../skate20XX-dlc'), join(game, '.local/skate20XX-dlc')].find(path => existsSync(path));
  if (!checkout || !existsSync(join(checkout, 'src/player/characters/edition.ts'))) {
    throw Error('Missing private DLC. Check the companion checkout or SKATE_DLC_DIR.');
  }
  return checkout;
}
const pack = edition === 'ramp' ? rampPack : privateCheckout();
const { root, config } = createEditionView(pack, edition);
function run(program, args) {
  const child = spawnSync(program, args, { cwd: root, stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}

if (command === 'test') {
  const files = readdirSync(join(root, 'tests')).filter(file => file.endsWith('.test.ts'));
  run(process.execPath, ['--preserve-symlinks', '--preserve-symlinks-main', '--experimental-strip-types', '--test',
    ...files.map(file => join(root, 'tests', file))]);
} else if (command === 'build') {
  const tsc = join(game, 'node_modules/.bin/tsc');
  run(tsc, ['--project', join(root, 'tsconfig.json')]);
  if (edition === 'ramp') {
    run(tsc, ['--project', join(game, 'tsconfig.json')]);
    const outDir = join(game, process.argv.includes('--local-output') ? '.local/dist-ramp' : 'dist');
    await build({ root: game, build: { outDir, emptyOutDir: true } });
    await build({ ...config, base: '/ramp/', build: { outDir: join(outDir, 'ramp'), emptyOutDir: true } });
  } else {
    await build({ ...config, build: { outDir: join(game, '.local/dist-dlc'), emptyOutDir: true } });
  }
} else {
  const server = await createServer(config);
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
    await server.close();
    process.exit(0);
  });
  await server.listen();
  console.log('Developing', basename(pack));
  server.printUrls();
}
