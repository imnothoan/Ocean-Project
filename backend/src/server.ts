import { createApp } from './app.js';
import { env } from './config/env.js';

createApp().listen(env.PORT, '0.0.0.0', () => {
  console.log(`Ocean Project API listening on http://localhost:${env.PORT}`);
});
