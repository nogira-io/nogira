import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../storage/db.js';
import { seedDefaultWorkspaces } from '../storage/seed.js';

const router = Router();

router.post('/register', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });

  const exists = db.users.find(u => u.email === email);
  if (exists) return res.status(409).json({ success: false, message: 'User with this email already exists' });

  const id = uuidv4();
  const hashed = await bcrypt.hash(password, 10);
  db.users.push({ id, email, password: hashed, emailVerified: true });

  seedDefaultWorkspaces(id);

  return res.status(201).json({ success: true, message: 'Account created', user: { id, email } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });

  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password' });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ success: false, message: 'Invalid email or password' });

  const token = jwt.sign({ userId: user.id, email: user.email }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '24h' });
  return res.json({ success: true, message: 'Login successful', token, user: { id: user.id, email: user.email } });
});

export default router;


