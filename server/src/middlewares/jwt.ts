import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface JwtUser {
  sub: number;
  role: 'ADMIN' | 'USER';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

export function requireJwt(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  const token = header.substring('Bearer '.length);
  try {
    const decoded = jwt.verify(token, config.server.jwtSecret) as unknown as JwtUser & { iat: number; exp: number };
    req.user = { sub: decoded.sub, role: decoded.role, status: decoded.status };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function requireApproved(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  if (req.user.status !== 'APPROVED') return res.status(403).json({ error: 'Account not approved' });
  next();
}

