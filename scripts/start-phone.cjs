// Warm the first iOS bundle while Expo displays its normal LAN QR code.
const { spawn } = require('node:child_process');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const cli = path.join(path.dirname(require.resolve('expo/package.json')), 'bin', 'cli');
const metro = spawn(process.execPath, [cli, 'start', '--go', '--lan', '--no-dev', '--minify', ...args], {
  cwd: root,
  stdio: 'inherit',
});
const stop = new AbortController();
metro.once('error', error => {
  stop.abort();
  console.error(error.message);
  process.exitCode = 1;
});
metro.once('exit', (code, signal) => {
  stop.abort();
  process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => { stop.abort(); metro.kill(signal); });
}

async function warmIOS() {
  const index = args.findIndex(arg => arg === '--port' || arg === '-p');
  const port = index >= 0 ? args[index + 1] : args.find(arg => arg.startsWith('--port='))?.slice(7) || '8081';
  if (!/^\d+$/.test(port) || args.includes('--android') || args.includes('--help')) return;
  const base = new URL('http://127.0.0.1:' + port);
  const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(180000)]);
  let ready = false;
  while (!ready) {
    await delay(450, undefined, { signal });
    try {
      const status = await fetch(new URL('/status', base), { signal });
      ready = (await status.text()).trim() === 'packager-status:running';
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  const response = await fetch(base, {
    signal, headers: { Accept: 'application/expo+json', 'Expo-Platform': 'ios' },
  });
  if (!response.ok) return;
  const manifest = await response.json();
  const sourceRoot = manifest.extra?.expoClient?._internal?.projectRoot;
  // Expo may have offered a different port because another project is running.
  if (!sourceRoot || path.resolve(sourceRoot) !== root || !manifest.launchAsset?.url) return;
  const asset = new URL(manifest.launchAsset.url);
  const localBundle = new URL(base);
  localBundle.pathname = asset.pathname;
  localBundle.search = asset.search;
  const started = performance.now();
  const bundle = await fetch(localBundle, { signal });
  if (!bundle.ok || !bundle.body) return;
  for await (const _chunk of bundle.body) { /* consume the streamed bundle into Metro's cache */ }
  console.log('iOS bundle ready · ' + ((performance.now() - started) / 1000).toFixed(1) + ' s');
}
warmIOS().catch(() => { /* Expo also bundles on the first device request. */ });
