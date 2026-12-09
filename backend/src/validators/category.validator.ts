import { z } from 'zod';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Category name is required').max(80),
    slug: z.string().trim().max(100).optional(),
    description: z.string().trim().max(500).optional().default(''),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    slug: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
  }),
});
