import { Response } from 'express';
import * as categoryService from '../services/category.service';
import { AuthenticatedRequest } from '../types';
import { asyncHandler } from '../utils/asyncHandler';

export const list = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const categories = await categoryService.listCategories();
  res.status(200).json({
    success: true,
    data: categories,
  });
});

export const create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({
    success: true,
    data: category,
  });
});

export const update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const category = await categoryService.updateCategory(Number(req.params.id), req.body);
  res.status(200).json({
    success: true,
    data: category,
  });
});

export const remove = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await categoryService.deleteCategory(Number(req.params.id));
  res.status(200).json({
    success: true,
    data: { message: 'Category deleted successfully.' },
  });
});
