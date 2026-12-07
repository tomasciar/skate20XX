import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = new URL('../.local/ramp-worker/', import.meta.url);
const secret = new URL('.dev.vars', directory);
if (!existsSync(secret)) {
  const password = randomBytes(18).toString('base64url');
  writeFileSync(secret, 'RAMP_PASSWORD=' + password + '\n', {mode: 0o600, flag: 'wx'});
}
console.log('The local preview password is in .local/ramp-worker/.dev.vars');
const wrangler = fileURLToPath(new URL('../node_modules/.bin/wrangler', import.meta.url));
const result = spawnSync(wrangler, ['dev', '--local', '--ip', '127.0.0.1', '--config', 'wrangler.jsonc'], {
  cwd: directory, stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
