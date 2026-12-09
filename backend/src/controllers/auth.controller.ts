import { Response } from 'express';
import * as authService from '../services/auth.service';
import { AuthenticatedRequest } from '../types';
import { asyncHandler } from '../utils/asyncHandler';
import { clearAuthCookies, setAuthCookies } from '../utils/cookies';

export const register = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { user, token } = await authService.registerCustomer(req.body);
  const csrfToken = setAuthCookies(res, token);

  res.status(201).json({
    success: true,
    data: {
      user,
      csrfToken,
    },
  });
});

export const login = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { user, token } = await authService.loginUser(req.body);
  const csrfToken = setAuthCookies(res, token);

  res.status(200).json({
    success: true,
    data: {
      user,
      csrfToken,
    },
  });
});

export const logout = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully.' },
  });
});

export const me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

export const forgotPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await authService.requestPasswordReset(req.body.email);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const resetPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.status(200).json({
    success: true,
    data: { message: 'Your password has been reset. You may now log in.' },
  });
});
