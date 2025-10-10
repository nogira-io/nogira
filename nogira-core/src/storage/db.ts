type User = { id: string; email: string; password: string; emailVerified: boolean };
type Workspace = { id: string; userId: string; name: string; slug: string; createdAt: string };

export const db: { users: User[]; workspaces: Workspace[] } = {
  users: [],
  workspaces: []
};


