import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const DEV_FALLBACK_SECRET = 'campus-intelligence-dev-secret-2026';

export function getJwtSecret(): string {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    console.warn('WARNING: JWT_SECRET is not set in production environment. Using fallback secret.');
  }
  return DEV_FALLBACK_SECRET;
}

export interface AuthPayload {
  id: string;
  role: string;
  name: string;
  email?: string | null;
  registerNumber?: string | null;
  department?: string | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export function signAuthToken(user: AuthPayload): string {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email ?? null,
      registerNumber: user.registerNumber ?? null,
      department: user.department ?? null,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function authenticateJWT(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthPayload;
    req.user = decoded;
    return next();
  } catch (err: any) {
    if (err?.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
}

export function authorizeRoles(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied for your role.' });
    }
    return next();
  };
}

export async function findUserForLogin(prisma: PrismaClient, rawUsername: string) {
  const username = rawUsername.trim();
  const lower = username.toLowerCase();
  const upper = username.toUpperCase();

  return prisma.user.findFirst({
    where: {
      OR: [
        { email: username },
        { email: lower },
        { email: `${lower}@campus.com` },
        { registerNumber: username },
        { registerNumber: upper },
        { name: username },
        { name: lower },
      ],
    },
  });
}
