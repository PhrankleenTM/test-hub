// checks the login cookie
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { query } from '../db';

export type AuthUser = {
  userId: string;
  workspaceId: string;
  role: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ error: 'You are not logged in' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as AuthUser & { iat?: number };

    // a password change ends old sessions
    const userResult = await query('SELECT password_changed_at FROM users WHERE id = $1', [
      payload.userId,
    ]);
    const user = userResult.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Your session is invalid, please log in again' });
    }

    const changedAtSeconds = Math.floor(new Date(user.password_changed_at).getTime() / 1000);
    if ((payload.iat ?? 0) < changedAtSeconds) {
      return res
        .status(401)
        .json({ error: 'Your password changed, please log in again' });
    }

    req.user = { userId: payload.userId, workspaceId: payload.workspaceId, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: 'Your session is invalid, please log in again' });
  }
}
