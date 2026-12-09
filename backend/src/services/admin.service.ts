import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { parseJsonStringArray } from '../utils/format';

export async function getAdminDashboard() {
  const [[summaryRow]] = await pool.execute<RowDataPacket[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN total ELSE 0 END), 0) AS totalRevenue,
       COUNT(*) AS totalOrders,
       SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pendingOrders,
       SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS deliveredOrders,
       SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelledOrders
     FROM orders`
  );

  const [[productCountRow]] = await pool.execute<RowDataPacket[]>(
    'SELECT COUNT(*) AS totalProducts FROM products'
  );

  const [[customerCountRow]] = await pool.execute<RowDataPacket[]>(
    "SELECT COUNT(*) AS totalCustomers FROM users WHERE role = 'customer'"
  );

  const [lowStockRows] = await pool.execute<RowDataPacket[]>(
    `SELECT p.id, p.name, p.stock_quantity, p.price, p.discount_price, p.images, p.is_active,
            c.name AS category_name
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.stock_quantity <= 5
     ORDER BY p.stock_quantity ASC, p.id ASC
     LIMIT 10`
  );

  const [recentOrdersRows] = await pool.execute<RowDataPacket[]>(
    `SELECT o.id, o.subtotal, o.shipping_fee, o.total, o.status, o.created_at,
            u.name AS customer_name, u.email AS customer_email,
            p.status AS payment_status, p.method AS payment_method
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     LEFT JOIN payments p ON p.order_id = o.id
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT 8`
  );

  const [salesAnalyticsRows] = await pool.execute<RowDataPacket[]>(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day,
            COUNT(*) AS order_count,
            COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN total ELSE 0 END), 0) AS revenue
     FROM orders
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY day ASC`
  );

  const [statusBreakdownRows] = await pool.execute<RowDataPacket[]>(
    `SELECT status, COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount
     FROM orders
     GROUP BY status`
  );

  const [topCategoriesRows] = await pool.execute<RowDataPacket[]>(
    `SELECT c.id, c.name, COUNT(p.id) AS product_count, COALESCE(SUM(p.sales_count), 0) AS total_sales
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY total_sales DESC`
  );

  return {
    metrics: {
      totalRevenue: Number(summaryRow?.totalRevenue || 0),
      totalOrders: Number(summaryRow?.totalOrders || 0),
      totalProducts: Number(productCountRow?.totalProducts || 0),
      totalCustomers: Number(customerCountRow?.totalCustomers || 0),
      pendingOrders: Number(summaryRow?.pendingOrders || 0),
      deliveredOrders: Number(summaryRow?.deliveredOrders || 0),
      cancelledOrders: Number(summaryRow?.cancelledOrders || 0),
    },
    lowStockProducts: lowStockRows.map((row) => ({
      id: Number(row.id),
      name: row.name,
      category_name: row.category_name,
      stock_quantity: Number(row.stock_quantity),
      price: Number(row.price),
      discount_price: row.discount_price !== null ? Number(row.discount_price) : null,
      image: parseJsonStringArray(row.images)[0] || '/img/product/product_list_1.png',
      is_active: Boolean(row.is_active),
    })),
    recentOrders: recentOrdersRows.map((row) => ({
      id: Number(row.id),
      customer_name: row.customer_name,
      customer_email: row.customer_email,
      total: Number(row.total),
      status: row.status,
      payment_method: row.payment_method || 'COD',
      payment_status: row.payment_status || 'pending',
      created_at: row.created_at,
    })),
    salesAnalytics: salesAnalyticsRows.map((row) => ({
      day: row.day,
      order_count: Number(row.order_count),
      revenue: Number(row.revenue),
    })),
    statusBreakdown: statusBreakdownRows.map((row) => ({
      status: row.status,
      count: Number(row.count),
      amount: Number(row.amount),
    })),
    topCategories: topCategoriesRows.map((row) => ({
      id: Number(row.id),
      name: row.name,
      product_count: Number(row.product_count),
      total_sales: Number(row.total_sales),
    })),
  };
}

export async function listAdminUsers(query: {
  search?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (query.search && query.search.trim().length > 0) {
    const term = `%${query.search.trim()}%`;
    conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
    params.push(term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM users u ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT u.id, u.name, u.email, u.role, u.created_at,
            COUNT(o.id) AS orders_count,
            COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total ELSE 0 END), 0) AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     ${whereClause}
     GROUP BY u.id
     ORDER BY u.created_at DESC
     LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  return {
    items: rows.map((row) => ({
      id: Number(row.id),
      name: row.name,
      email: row.email,
      role: row.role,
      orders_count: Number(row.orders_count),
      total_spent: Number(row.total_spent),
      created_at: row.created_at,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listAdminOrders(query: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (query.status && query.status !== 'All') {
    conditions.push('o.status = ?');
    params.push(query.status);
  }

  if (query.search && query.search.trim().length > 0) {
    const term = `%${query.search.trim()}%`;
    conditions.push('(u.name LIKE ? OR u.email LIKE ? OR CAST(o.id AS CHAR) LIKE ?)');
    params.push(term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT o.id, o.user_id, o.subtotal, o.shipping_fee, o.total, o.status, o.created_at, o.updated_at,
            u.name AS customer_name, u.email AS customer_email,
            a.full_name, a.phone, a.city, a.country,
            p.method AS payment_method, p.status AS payment_status,
            COUNT(oi.id) AS items_count
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     INNER JOIN addresses a ON a.id = o.address_id
     LEFT JOIN payments p ON p.order_id = o.id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${whereClause}
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  return {
    items: rows.map((row) => ({
      id: Number(row.id),
      user_id: Number(row.user_id),
      customer_name: row.customer_name,
      customer_email: row.customer_email,
      shipping_recipient: row.full_name,
      shipping_phone: row.phone,
      shipping_city: row.city,
      shipping_country: row.country,
      subtotal: Number(row.subtotal),
      shipping_fee: Number(row.shipping_fee),
      total: Number(row.total),
      status: row.status,
      payment_method: row.payment_method || 'COD',
      payment_status: row.payment_status || 'pending',
      items_count: Number(row.items_count),
      created_at: row.created_at,
      updated_at: row.updated_at,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
