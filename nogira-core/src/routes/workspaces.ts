import { Router } from 'express';
import { db } from '../storage/db.js';

const router = Router();

router.get('/', (req, res) => {
  const auth = req.headers.authorization;
  const userId = db.users[0]?.id || null; // Simplified: use first user if exists
  if (!userId) return res.json([]);
  const list = db.workspaces.filter(w => w.userId === userId).map(({ userId: _u, ...rest }) => rest);
  res.json(list);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const ws = db.workspaces.find(w => w.id === id);
  if (!ws) return res.status(404).json({ message: 'Not found' });
  const { userId: _u, ...rest } = ws;
  res.json(rest);
});

export default router;


