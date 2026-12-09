import { z } from 'zod';

export const addToCartSchema = z.object({
  body: z.object({
    product_id: z.coerce.number().int().positive('Invalid product ID'),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(99).default(1),
  }),
});

export const updateCartItemSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Invalid cart item ID'),
  }),
  body: z.object({
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(99),
  }),
});
