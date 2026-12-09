import { Response } from 'express';
import * as cartService from '../services/cart.service';
import { AuthenticatedRequest } from '../types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const getCart = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const cart = await cartService.getCart(req.user!.id);
  res.status(200).json({
    success: true,
    data: cart,
  });
});

export const addToCart = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const cart = await cartService.addToCart(
    req.user!.id,
    Number(req.body.product_id),
    Number(req.body.quantity)
  );
  res.status(200).json({
    success: true,
    data: cart,
  });
});

export const updateItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const cart = await cartService.updateCartItem(
    req.user!.id,
    Number(req.params.id),
    Number(req.body.quantity)
  );
  res.status(200).json({
    success: true,
    data: cart,
  });
});

export const removeItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid cart item ID.', 400, 'INVALID_ID');
  }
  const cart = await cartService.removeCartItem(req.user!.id, id);
  res.status(200).json({
    success: true,
    data: cart,
  });
});
