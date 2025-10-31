import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from './routes/auth.js';
import workspacesRouter from './routes/workspaces.js';
import activitiesRouter from './routes/activities.js';
import boardsRouter from './routes/boards.js';
import workspaceSettingsRouter from './routes/workspace-settings.js';
import systemRouter from './routes/system.js';
import activityTypesRouter from './routes/activity-types.js';
import activityFlowsRouter from './routes/activity-flows.js';
import activityFlowSchemasRouter from './routes/activity-flow-schemas.js';
import fieldOptionsRouter from './routes/field-options.js';
import accessRequestsRouter from './routes/access-requests.js';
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
app.use('/api/activities', activitiesRouter);
app.use('/api/boards', boardsRouter);

// ALL workspace settings operations at /api/workspace-settings/* (reads and writes)
app.use('/api/workspace-settings', workspaceSettingsRouter);
app.use('/api/workspace-settings/activity-types', activityTypesRouter);
app.use('/api/workspace-settings/activity-flows', activityFlowsRouter);
app.use('/api/workspace-settings/activity-flow-schemas', activityFlowSchemasRouter);
app.use('/api/workspace-settings/field-options', fieldOptionsRouter);

// System admin operations
app.use('/api/system', systemRouter);

// Access requests
app.use('/api/access-requests', accessRequestsRouter);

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


