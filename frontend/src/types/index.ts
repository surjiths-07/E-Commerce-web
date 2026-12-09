export type UserRole = 'admin' | 'customer';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  product_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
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
  created_at?: string;
  updated_at?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  category_name: string;
  image: string;
  price: number;
  discount_price: number | null;
  effective_price: number;
  quantity: number;
  stock_quantity: number;
  is_active: boolean;
  line_total: number;
  line_savings: number;
  in_stock: boolean;
}

export interface CartSummary {
  items: CartItem[];
  summary: {
    itemCount: number;
    subtotal: number;
    discountTotal: number;
    shippingFee: number;
    freeShippingThreshold: number;
    total: number;
    hasStockIssues: boolean;
  };
}

export interface Address {
  id: number;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Order {
  id: number;
  user_id: number;
  customer_name?: string;
  customer_email?: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  payment_method: 'COD';
  payment_status: string;
  created_at: string;
  updated_at: string;
  address: Address;
  items: OrderItem[];
}

export interface AdminDashboardData {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
  };
  lowStockProducts: Array<{
    id: number;
    name: string;
    category_name: string;
    stock_quantity: number;
    price: number;
    discount_price: number | null;
    image: string;
    is_active: boolean;
  }>;
  recentOrders: Array<{
    id: number;
    customer_name: string;
    customer_email: string;
    total: number;
    status: OrderStatus;
    payment_method: string;
    payment_status: string;
    created_at: string;
  }>;
  salesAnalytics: Array<{
    day: string;
    order_count: number;
    revenue: number;
  }>;
  statusBreakdown: Array<{
    status: OrderStatus;
    count: number;
    amount: number;
  }>;
  topCategories: Array<{
    id: number;
    name: string;
    product_count: number;
    total_sales: number;
  }>;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  orders_count: number;
  total_spent: number;
  created_at: string;
}

export interface AdminOrderSummary {
  id: number;
  user_id: number;
  customer_name: string;
  customer_email: string;
  shipping_recipient: string;
  shipping_phone: string;
  shipping_city: string;
  shipping_country: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  payment_method: string;
  payment_status: string;
  items_count: number;
  created_at: string;
  updated_at: string;
}
