import { z } from 'zod';

const imageUrlSchema = z.string().trim().min(1).max(500);

export const createProductSchema = z.object({
  body: z
    .object({
      category_id: z.coerce.number().int().positive('Category is required'),
      name: z.string().trim().min(2, 'Product name is required').max(180),
      description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
      price: z.coerce.number().positive('Price must be greater than 0'),
      discount_price: z.preprocess(
        (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
        z.number().positive('Discount price must be greater than 0').nullable()
      ).optional(),
      images: z.array(imageUrlSchema).min(1, 'At least one product image is required'),
      stock_quantity: z.coerce.number().int().min(0, 'Stock cannot be negative'),
      featured: z.coerce.boolean().optional().default(false),
      is_active: z.coerce.boolean().optional().default(true),
    })
    .refine(
      (data) =>
        data.discount_price === undefined ||
        data.discount_price === null ||
        data.discount_price < data.price,
      {
        message: 'Discount price must be strictly less than regular price',
        path: ['discount_price'],
      }
    ),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z
    .object({
      category_id: z.coerce.number().int().positive().optional(),
      name: z.string().trim().min(2).max(180).optional(),
      description: z.string().trim().min(10).max(5000).optional(),
      price: z.coerce.number().positive().optional(),
      discount_price: z.preprocess(
        (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
        z.number().positive().nullable()
      ).optional(),
      images: z.array(imageUrlSchema).min(1).optional(),
      stock_quantity: z.coerce.number().int().min(0).optional(),
      featured: z.coerce.boolean().optional(),
      is_active: z.coerce.boolean().optional(),
    }),
});
