import { NextFunction, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { env } from '../config/env';
import { AuthenticatedRequest, AuthUser } from '../types';
import { AppError } from '../utils/AppError';

interface TokenPayload extends JwtPayload {
  userId: number;
  role: 'admin' | 'customer';
}

function extractToken(req: AuthenticatedRequest): string | null {
  const cookieToken = req.cookies?.[env.cookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      next();
      return;
    }
    const decoded = jwt.verify(token, env.jwt.secret) as TokenPayload;
    if (!decoded || !decoded.userId) {
      next();
      return;
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );
    if (rows.length > 0) {
      req.user = rows[0] as AuthUser;
    }
    next();
  } catch {
    next();
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED');
    }
    let decoded: TokenPayload;
    try {
      decoded = jwt.verify(token, env.jwt.secret) as TokenPayload;
    } catch {
      throw new AppError('Session expired or invalid. Please log in again.', 401, 'INVALID_TOKEN');
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );

    if (rows.length === 0) {
      throw new AppError('Account no longer exists.', 401, 'USER_NOT_FOUND');
    }

    req.user = rows[0] as AuthUser;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    return;
  }
  if (req.user.role !== 'admin') {
    next(new AppError('Administrator privileges required.', 403, 'FORBIDDEN'));
    return;
  }
  next();
}
