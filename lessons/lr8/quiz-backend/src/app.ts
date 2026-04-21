import { Hono } from 'hono';
import adminRoute from './routes/admin.js';
import answersRoute from './routes/answers.js';
import authRoute from './routes/auth.js';
import sessionsRoute from './routes/sessions.js';

export const app = new Hono();

app.get('/health', (c) => c.json({ status: 'ok' }));
app.route('/api/auth', authRoute);
app.route('/api/sessions', sessionsRoute);
app.route('/api/sessions', answersRoute);
app.route('/api/admin', adminRoute);
