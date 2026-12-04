import 'dotenv/config';
import { migrate } from '../src/db/migrate.js';

// Rebuild the test database from the migrations before every run.
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is required for the tests.');
  await migrate(url, { reset: true, log: () => undefined });
}
