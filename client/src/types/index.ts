// shared types
export type UserRole = 'owner' | 'admin' | 'test_taker';

export type User = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  candidateId: string | null;
  workspaceId: string;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
};

export type WorkspaceLookup = {
  name: string;
  slug: string;
};
