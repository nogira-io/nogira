import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from './routes/auth.js';
import workspacesRouter from './routes/workspaces.js';
import usersRouter from './routes/users.js';
import settingsRouter from './routes/settings.js';
import activityTypesRouter from './routes/activity-types.js';
import activitySchemesRouter from './routes/activity-schemes.js';
import activityStatusesRouter from './routes/activity-statuses.js';
import activityFlowsRouter from './routes/activity-flows.js';
import activityFlowSchemasRouter from './routes/activity-flow-schemas.js';
import activitiesRouter from './routes/activities.js';
import fieldsRouter from './routes/fields.js';
import fieldOptionsRouter from './routes/field-options.js';
import fieldSchemesRouter from './routes/field-schemes.js';
import screensRouter from './routes/screens.js';
import screenSchemesRouter from './routes/screen-schemes.js';
import { bootstrapInstance } from './bootstrap.js';
import { createAdminFromEnv } from './admin-recovery.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/workspaces', workspacesRouter);
app.use('/api/users', usersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/activity-types', activityTypesRouter);
app.use('/api/activity-schemes', activitySchemesRouter);
app.use('/api/activity-statuses', activityStatusesRouter);
app.use('/api/activity-flows', activityFlowsRouter);
app.use('/api/activity-flow-schemas', activityFlowSchemasRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/fields', fieldsRouter);
app.use('/api/field-options', fieldOptionsRouter);
app.use('/api/field-schemes', fieldSchemesRouter);
app.use('/api/screens', screensRouter);
app.use('/api/screen-schemes', screenSchemesRouter);

// Bootstrap and start server
async function start() {
  try {
    await bootstrapInstance();
    await createAdminFromEnv(); // Check for emergency admin from env vars
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`✅ NoGira core listening on ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

start();


