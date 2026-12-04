// The SQL regression scripts written for the Supabase schema. Each one creates
// its fixtures inside a transaction, raises an exception when a rule is broken
// and rolls everything back.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { afterAll, beforeAll, describe, it } from 'vitest';

const dir = path.resolve(import.meta.dirname, 'sql');
const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });

beforeAll(() => client.connect());
afterAll(() => client.end());

describe('SQL rules', () => {
  for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    it(file, async () => {
      try {
        await client.query(readFileSync(path.join(dir, file), 'utf8'));
      } finally {
        await client.query('rollback').catch(() => undefined);
        await client.query('reset role').catch(() => undefined);
      }
    });
  }
});
