import { Request } from 'express';

export type UserRole = 'admin' | 'customer';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'cancelled' | 'failed';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: Date | string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export interface CategoryRecord {
  id: number;
  name: string;
  slug: string;
  description: string;
  product_count?: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface ProductRecord {
  id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  name: string;
  description: string;
  price: number;
  discount_price: number | null;
  images: string[];
  stock_quantity: number;
  rating: number;
  rating_count: number;
  sales_count: number;
  featured: boolean;
  is_active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}
