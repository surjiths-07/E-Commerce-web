import { Response } from 'express';
import * as orderService from '../services/order.service';
import { AuthenticatedRequest } from '../types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const order = await orderService.createOrderFromCart(req.user!.id, req.body);
  res.status(201).json({
    success: true,
    data: order,
  });
});

export const listMine = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await orderService.listUserOrders(
    req.user!.id,
    req.query.page ? Number(req.query.page) : 1,
    req.query.limit ? Number(req.query.limit) : 10
  );
  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const getOne = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid order ID.', 400, 'INVALID_ID');
  }
  const order = await orderService.getOrderById(id, req.user!);
  res.status(200).json({
    success: true,
    data: order,
  });
});

export const updateStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const order = await orderService.updateOrderStatus(
    Number(req.params.id),
    req.body.status,
    req.user!
  );
  res.status(200).json({
    success: true,
    data: order,
  });
});
