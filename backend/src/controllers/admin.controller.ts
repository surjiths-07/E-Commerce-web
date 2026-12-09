import { Response } from 'express';
import * as adminService from '../services/admin.service';
import { AuthenticatedRequest } from '../types';
import { asyncHandler } from '../utils/asyncHandler';

export const getDashboard = asyncHandler(
  async (_req: AuthenticatedRequest, res: Response) => {
    const stats = await adminService.getAdminDashboard();
    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

export const listUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await adminService.listAdminUsers({
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 20,
  });
  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const listOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await adminService.listAdminOrders({
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 20,
  });
  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});
