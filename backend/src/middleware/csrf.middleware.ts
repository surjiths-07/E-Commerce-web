import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  const allowedOrigins = new Set([
    env.clientUrl,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
  ]);

  if (origin && !allowedOrigins.has(origin)) {
    next(new AppError('Cross-origin request blocked.', 403, 'CSRF_ORIGIN_MISMATCH'));
    return;
  }

  // Enforce double-submit CSRF token when a browser session uses cookies with an Origin header
  const hasAuthCookie = Boolean(req.cookies?.[env.cookieName]);
  const csrfCookie = req.cookies?.[env.csrfCookieName];
  const csrfHeader =
    (req.headers['x-csrf-token'] as string | undefined) ||
    (req.headers['x-xsrf-token'] as string | undefined);

  if (origin && hasAuthCookie && csrfCookie && csrfHeader !== csrfCookie) {
    next(new AppError('Invalid or missing CSRF token.', 403, 'CSRF_TOKEN_INVALID'));
    return;
  }

  next();
}
