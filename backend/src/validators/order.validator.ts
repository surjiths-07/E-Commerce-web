import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    full_name: z.string().trim().min(2, 'Full name is required').max(100),
    phone: z.string().trim().min(6, 'Valid phone number is required').max(30),
    address_line1: z.string().trim().min(4, 'Street address is required').max(255),
    address_line2: z.string().trim().max(255).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(100),
    state: z.string().trim().min(2, 'State / Province is required').max(100),
    postal_code: z.string().trim().min(3, 'Postal code is required').max(20),
    country: z.string().trim().min(2, 'Country is required').max(100),
    payment_method: z.literal('COD').default('COD'),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum([
      'Pending',
      'Confirmed',
      'Processing',
      'Shipped',
      'Delivered',
      'Cancelled',
    ]),
  }),
});
