// Applies each migration once. Illustrative accounts and activity require --demo.
// `--reset` drops everything first (local development only).
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function migrate(connectionString: string, { reset = false, seed = false, log = console.log } = {}) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock(hashtextextended('bluecitizen migrations', 0))");
    const { rows: [database] } = await client.query(
      "select to_regclass('supabase_migrations.schema_migrations') is not null as managed, " +
      "to_regclass('app_meta.migrations') is not null as installed, " +
      "exists(select from pg_tables where schemaname in ('public','private','auth','storage')) as occupied",
    );
    if (database.managed || (!database.installed && database.occupied)) {
      throw new Error('Choose an empty PostgreSQL database or an existing BlueCitizen Express database.');
    }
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
      const files = (await readdir(dir)).filter(f => f.endsWith('.sql')).sort();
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
  migrate(env.databaseUrl, { reset: process.argv.includes('--reset'), seed: process.argv.includes('--demo') })
    .then(() => console.log('Database is up to date.'))
    .catch(error => {
      console.error(error.message);
      process.exit(1);
    });
}
