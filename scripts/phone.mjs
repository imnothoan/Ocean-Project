// Start the phone app and its API together on the presenting laptop.
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { access, readFile, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const backend = path.join(root, 'backend');
const frontend = path.join(root, 'frontend');
const children = new Set();
let interrupted = false;
function stopChildren() {
  for (const child of children) child.kill();
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    interrupted = true;
    stopChildren();
  });
}

function run(command, args, cwd, env = process.env) {
  const child = spawn(command, args, { cwd, env, stdio: 'inherit' });
  children.add(child);
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => {
      children.delete(child);
      if (code === 0 || interrupted) resolve();
      else reject(new Error(`${path.basename(command)} ${args[0]} stopped (${code ?? signal}).`));
    });
  });
}

async function dependencies(dir) {
  const hash = createHash('sha256').update(await readFile(path.join(dir, 'package-lock.json'))).digest('hex');
  const stamp = path.join(dir, 'node_modules', '.phone-lock');
  const current = await readFile(stamp, 'utf8').catch(() => '');
  if (current === hash) return;
  console.log('Installing ' + path.basename(dir) + ' dependencies…');
  await run(process.execPath, [process.env.npm_execpath, 'ci', '--no-fund', '--no-audit'], dir);
  if (!interrupted) await writeFile(stamp, hash);
}

async function configuration() {
  const config = path.join(backend, '.env');
  try {
    const template = await readFile(path.join(backend, '.env.example'), 'utf8');
    await writeFile(config, template.replace('JWT_SECRET=change-me-in-production',
      'JWT_SECRET=' + randomBytes(48).toString('hex')), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return { ...parseEnv(await readFile(config, 'utf8')), ...process.env };
}

function reachable(port, host) {
  return new Promise(resolve => {
    const socket = net.connect({ port, host });
    const finish = ok => { socket.destroy(); resolve(ok); };
    socket.setTimeout(1200, () => finish(false));
    socket.once('error', () => finish(false));
    socket.once('connect', () => finish(true));
  });
}

async function waitForApi(port, mode, origin) {
  const deadline = Date.now() + 45000;
  const target = `http://127.0.0.1:${port}/api/health`;
  while (!interrupted && Date.now() < deadline) {
    let response;
    try {
      response = await fetch(target, { signal: AbortSignal.timeout(Math.min(6000, deadline - Date.now())) });
    } catch {
      // A freshly started API and a slow first query can both need another attempt.
    }
    if (response?.ok) {
      const info = await response.json().catch(() => null);
      if (info?.service !== 'bluecitizen-api' || info.provider !== mode ||
          (mode === 'supabase' && info.origin !== origin)) {
        throw new Error(`Port ${port} serves a different application or database. Check PORT in backend/.env.`);
      }
      if (info.database === 'up') return;
    } else if (response?.status === 404) {
      throw new Error(`Port ${port} has no BlueCitizen API. Choose a different PORT in backend/.env.`);
    }
    if (!interrupted) await delay(300);
  }
  if (!interrupted) throw new Error('The API could not read the selected database. Check your internet connection and the API terminal.');
}

// Keep the optional Python model off the critical path for the Expo QR.
// Never download weights here or bypass moderation when it is unavailable.
async function prepareComments(env) {
  if (env.AI_SERVICE_URL) return;
  const port = Number(env.COMMENT_PORT || 8001);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === Number(env.PORT || 4000)) {
    console.warn('Check COMMENT_PORT in backend/.env. It must use a separate, valid port.');
    return;
  }
  const local = `http://127.0.0.1:${port}`;
  env.AI_SERVICE_URL = local;
  const existing = await reachable(port, '127.0.0.1');
  let stopped = false;
  if (!existing) {
    const ai = path.join(backend, 'ai');
    const python = path.join(ai, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
    await Promise.all([access(python), access(path.join(ai, 'models/toxic/phobert.onnx'))]);
    if (interrupted) return;
    const warn = () => {
      stopped = true;
      if (!interrupted) console.warn('Comment service stopped. Check backend/ai/README.md.');
    };
    void run(python, ['-m', 'uvicorn', 'server:app', '--host', '127.0.0.1', '--port', String(port)], ai)
      .then(warn, warn);
  }
  const deadline = Date.now() + 60000;
  while (!interrupted && !stopped && Date.now() < deadline) {
    const health = await fetch(local + '/health/toxic', { signal: AbortSignal.timeout(2500) })
      .then(response => response.ok ? response.json() : null).catch(() => null);
    if (health?.status === 'ok' && health.model === 'PhoBERT') {
      console.log('Comment moderation ready · PhoBERT');
      return;
    }
    if (existing) break;
    await delay(750);
  }
  if (!interrupted && !stopped) console.warn(`Comment service not ready on port ${port}. Check backend/ai/README.md.`);
}

async function start() {
  const env = await configuration();
  const port = Number(env.PORT || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Check PORT in backend/.env.');
  const mode = env.OCEAN_BACKEND || 'supabase';
  if (!['supabase', 'postgres'].includes(mode)) throw new Error('OCEAN_BACKEND must be supabase or postgres.');
  // Keep the laptop-only thumbnail cache out of the app bundle and Git.
  if (mode === 'supabase') env.OCEAN_AVATAR_CACHE_DIR ??= path.join(backend, 'node_modules', '.cache', 'ocean-avatars');
  const origin = (env.SUPABASE_URL || 'https://eennwumflulpfhcfzupe.supabase.co').replace(/\/+$/, '');
  const db = mode === 'postgres' ? new URL(env.DATABASE_URL) : null;
  if (db && ['localhost', '127.0.0.1'].includes(db.hostname) && db.port === '5433' &&
      !(await reachable(5433, '127.0.0.1'))) {
    console.log('Starting PostgreSQL on the laptop…');
    await run('docker', ['compose', 'up', '-d', '--wait', 'db'], backend);
  }
  for (const dir of [backend, frontend]) {
    if (interrupted) return;
    await dependencies(dir);
  }
  if (interrupted) return;
  const tsx = path.join(backend, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  if (mode === 'postgres') await run(process.execPath, [tsx, 'src/db/migrate.ts'], backend, env);
  if (interrupted) return;
  void prepareComments(env).catch(() => {
    if (!interrupted) console.warn('Posting comments needs PhoBERT. Run bash setup_ai.sh once, then restart npm run phone.');
  });
  let api;
  if (!(await reachable(port, '127.0.0.1'))) {
    api = run(process.execPath, [tsx, 'src/server.ts'], backend, env).then(() => {
      if (!interrupted) throw new Error('The API stopped. Restart npm run phone.');
    });
  }
  const ready = waitForApi(port, mode, origin);
  await (api ? Promise.race([api, ready]) : ready);
  if (interrupted) return;
  console.log(`API ready · ${mode === 'supabase' ? origin : 'local PostgreSQL'} · port ${port}. Connect the phone to this laptop’s Wi-Fi and scan the Expo QR.`);
  const scope = mode === 'supabase' ? 'sb-' + new URL(origin).hostname.split('.')[0] + '-auth-token' : 'ocean-api-session';
  const metroEnv = { ...process.env, EXPO_PUBLIC_API_PORT: String(port), EXPO_PUBLIC_AUTH_SCOPE: scope, EXPO_PUBLIC_SUPABASE_URL: origin };
  const metro = run(process.execPath, ['scripts/start-phone.cjs', ...process.argv.slice(2)], frontend, metroEnv);
  await (api ? Promise.race([api, metro]) : metro);
}

try {
  await start();
} catch (error) {
  if (!interrupted) {
    console.error(error.code === 'ENOENT' && error.path === 'docker'
      ? 'Start Docker Desktop for the local database, or configure DATABASE_URL in backend/.env.'
      : error.message);
    process.exitCode = 1;
  }
} finally {
  interrupted = true;
  stopChildren();
}
