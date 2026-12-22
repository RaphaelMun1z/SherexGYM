import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const expoCli = path.join(root, 'node_modules', 'expo', 'bin', 'cli');
const baseUrl = (process.env.PWA_BASE_URL ?? 'SherexGYM/site').replace(/^\/+|\/+$/g, '');

function run(args, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`O comando ${path.basename(args[0])} terminou com código ${result.status ?? 'desconhecido'}.`);
  }
}

run([expoCli, 'export', '--platform', 'web', '--output-dir', 'site'], {
  ...process.env,
  EXPO_BASE_URL: baseUrl,
});
run([path.join(root, 'scripts', 'generate-pwa-assets.mjs')], {
  ...process.env,
  PWA_BASE_URL: baseUrl,
});
