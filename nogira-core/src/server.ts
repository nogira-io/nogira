import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from './routes/auth.js';
import workspacesRouter from './routes/workspaces.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3003', credentials: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/workspaces', workspacesRouter);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NoGira core listening on ${PORT}`);
});


