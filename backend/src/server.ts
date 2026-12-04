import 'dotenv/config';
import { z } from 'zod';

const mode = z.enum(['supabase', 'postgres']).default('supabase').parse(process.env.OCEAN_BACKEND);
const port = z.coerce.number().int().min(1).max(65535).default(4000).parse(process.env.PORT);
const app =
  mode === 'supabase'
    ? (await import('./hosted/app.js')).createHostedApp()
    : (await import('./app.js')).createApp();
app.listen(port, '0.0.0.0', () => console.log(`BlueCitizen API · ${mode} · port ${port}`));
