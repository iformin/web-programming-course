import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import authRoute from './routes/auth.js';

const app = new Hono();

app.get('/health', (c) => {
  return c.json({ status: 'ok' });
});

app.route('/api/auth', authRoute);

serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    console.log(`Server running on http://localhost:${info.port}`);
  }
);
