import { Response } from 'express';
import * as productService from '../services/product.service';
import { AuthenticatedRequest } from '../types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const isAdmin = req.user?.role === 'admin';
  const includeInactive = isAdmin && req.query.includeInactive === 'true';

  const result = await productService.listProducts({
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    minPrice:
      req.query.minPrice !== undefined && req.query.minPrice !== ''
        ? Number(req.query.minPrice)
        : undefined,
    maxPrice:
      req.query.maxPrice !== undefined && req.query.maxPrice !== ''
        ? Number(req.query.maxPrice)
        : undefined,
    sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
    featured: req.query.featured === 'true' || req.query.featured === '1',
    inStock: req.query.inStock === 'true' || req.query.inStock === '1',
    includeInactive,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 12,
  });

  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const getOne = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid product ID.', 400, 'INVALID_ID');
  }
  const isAdmin = req.user?.role === 'admin';
  const result = await productService.getProductById(id, isAdmin);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({
    success: true,
    data: product,
  });
});

export const update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const product = await productService.updateProduct(Number(req.params.id), req.body);
  res.status(200).json({
    success: true,
    data: product,
  });
});

export const remove = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid product ID.', 400, 'INVALID_ID');
  }
  await productService.deleteProduct(id);
  res.status(200).json({
    success: true,
    data: { message: 'Product deleted successfully.' },
  });
});
