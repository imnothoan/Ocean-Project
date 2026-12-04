// Applies db/migrations/*.sql in name order, once each, then db/seed/*.sql.
// `--reset` drops everything first (local development only).
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function migrate(connectionString: string, { reset = false, seed = true, log = console.log } = {}) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    if (reset) {
      await client.query(`drop schema if exists public, private, auth, storage, app_meta cascade; create schema public;`);
      log('Database reset.');
    }
    await client.query(`create schema if not exists app_meta;
      create table if not exists app_meta.migrations (name text primary key, applied_at timestamptz not null default now())`);
    const done = new Set((await client.query<{ name: string }>('select name from app_meta.migrations')).rows.map(r => r.name));
    const folders = seed ? ['migrations', 'seed'] : ['migrations'];
    for (const folder of folders) {
      const dir = path.join(root, 'db', folder);
      const files = (await readdir(dir).catch(() => [])).filter(f => f.endsWith('.sql')).sort();
      for (const file of files) {
        const name = `${folder}/${file}`;
        if (done.has(name)) continue;
        const sql = await readFile(path.join(dir, file), 'utf8');
        try {
          await client.query('begin');
          await client.query(sql);
          await client.query('insert into app_meta.migrations(name) values ($1)', [name]);
          await client.query('commit');
          log(`applied ${name}`);
        } catch (error) {
          await client.query('rollback');
          throw new Error(`${name}: ${(error as Error).message}`);
        }
      }
    }
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { env } = await import('../config/env.js');
  migrate(env.databaseUrl, { reset: process.argv.includes('--reset') })
    .then(() => console.log('Database is up to date.'))
    .catch(error => {
      console.error(error.message);
      process.exit(1);
    });
}
