import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import adminRoute from './routes/admin.js';
import answersRoute from './routes/answers.js';
import authRoute from './routes/auth.js';
import sessionsRoute from './routes/sessions.js';

const app = new Hono();

app.get('/health', (c) => {
  return c.json({ status: 'ok' });
});

app.route('/api/auth', authRoute);
app.route('/api/sessions', sessionsRoute);
app.route('/api/sessions', answersRoute);
app.route('/api/admin', adminRoute);

serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    console.log(`Server running on http://localhost:${info.port}`);
  },
);
