import 'dotenv/config';
import { migrate } from '../src/db/migrate.js';

// Rebuild the test database from the migrations before every run.
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is required for the tests.');
  const target = new URL(url);
  const app = new URL(process.env.DATABASE_URL!);
  if (target.hostname === app.hostname && (target.port || '5432') === (app.port || '5432') && target.pathname === app.pathname) {
    throw new Error('TEST_DATABASE_URL must identify a different database from DATABASE_URL.');
  }
  await migrate(url, { reset: true, seed: true, log: () => undefined });
}
