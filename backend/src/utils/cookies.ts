import crypto from 'crypto';
import { Response } from 'express';
import { env } from '../config/env';

export function setAuthCookies(res: Response, jwtToken: string): string {
  const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
  const csrfToken = crypto.randomBytes(24).toString('hex');

  res.cookie(env.cookieName, jwtToken, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: maxAgeMs,
    path: '/',
  });

  res.cookie(env.csrfCookieName, csrfToken, {
    httpOnly: false,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: maxAgeMs,
    path: '/',
  });

  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  });
  res.clearCookie(env.csrfCookieName, {
    httpOnly: false,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  });
}
