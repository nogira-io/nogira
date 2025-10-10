import { v4 as uuidv4 } from 'uuid';
import { db } from './db.js';

export function seedDefaultWorkspaces(userId: string) {
  const now = new Date().toISOString();
  const defaults = [
    { name: 'Engineering' },
    { name: 'Marketing' },
    { name: 'Operations' },
    { name: 'Product' }
  ];
  for (const d of defaults) {
    db.workspaces.push({ id: uuidv4(), userId, name: d.name, slug: d.name.toLowerCase(), createdAt: now });
  }
}


