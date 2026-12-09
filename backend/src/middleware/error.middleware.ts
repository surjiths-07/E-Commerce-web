import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

interface MysqlLikeError extends Error {
  code?: string;
  errno?: number;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  const mysqlErr = err as MysqlLikeError;
  if (mysqlErr?.code === 'ER_DUP_ENTRY') {
    res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_ENTRY',
        message: 'A record with this unique value already exists.',
      },
    });
    return;
  }

  if (mysqlErr?.code === 'ER_ROW_IS_REFERENCED_2' || mysqlErr?.code === 'ER_NO_REFERENCED_ROW_2') {
    res.status(409).json({
      success: false,
      error: {
        code: 'CONSTRAINT_CONFLICT',
        message: 'Operation blocked by related database records.',
      },
    });
    return;
  }

  if (!env.isProd) {
    console.error('Unhandled error:', err);
  }

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}
