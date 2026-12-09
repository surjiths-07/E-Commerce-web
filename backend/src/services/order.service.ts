import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, withTransaction } from '../config/db';
import { env } from '../config/env';
import { AuthUser, OrderStatus } from '../types';
import { AppError } from '../utils/AppError';
import { parseJsonStringArray, sanitizePlainText } from '../utils/format';

export interface ShippingInput {
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  payment_method: 'COD';
}

interface LockedCartProductRow extends RowDataPacket {
  cart_item_id: number;
  product_id: number;
  quantity: number;
  name: string;
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  is_active: number;
}

interface OrderRow extends RowDataPacket {
  id: number;
  user_id: number;
  address_id: number;
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  created_at: Date;
  updated_at: Date;
  customer_name?: string;
  customer_email?: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  payment_method: 'COD';
  payment_status: string;
}

interface OrderItemRow extends RowDataPacket {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  product_images?: string | null;
}

async function attachOrderItems(orders: OrderRow[]) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');

  const [itemRows] = await pool.execute<OrderItemRow[]>(
    `SELECT oi.id, oi.order_id, oi.product_id, oi.product_name, oi.quantity, oi.unit_price,
            p.images AS product_images
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id IN (${placeholders})
     ORDER BY oi.id ASC`,
    orderIds
  );

  const itemsByOrder = new Map<number, Array<Record<string, unknown>>>();
  for (const item of itemRows) {
    const imgs = item.product_images ? parseJsonStringArray(item.product_images) : [];
    const list = itemsByOrder.get(item.order_id) || [];
    list.push({
      id: Number(item.id),
      product_id: item.product_id !== null ? Number(item.product_id) : null,
      product_name: item.product_name,
      product_image: imgs[0] || '/img/product/product_list_1.png',
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
      line_total: Number((Number(item.unit_price) * Number(item.quantity)).toFixed(2)),
    });
    itemsByOrder.set(item.order_id, list);
  }

  return orders.map((order) => ({
    id: Number(order.id),
    user_id: Number(order.user_id),
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    subtotal: Number(order.subtotal),
    shipping_fee: Number(order.shipping_fee),
    total: Number(order.total),
    status: order.status,
    payment_method: order.payment_method || 'COD',
    payment_status: order.payment_status || 'pending',
    created_at: order.created_at,
    updated_at: order.updated_at,
    address: {
      id: Number(order.address_id),
      full_name: order.full_name,
      phone: order.phone,
      address_line1: order.address_line1,
      address_line2: order.address_line2,
      city: order.city,
      state: order.state,
      postal_code: order.postal_code,
      country: order.country,
    },
    items: itemsByOrder.get(order.id) || [],
  }));
}

export async function createOrderFromCart(userId: number, shipping: ShippingInput) {
  const orderId = await withTransaction(async (conn) => {
    // Lock cart items and referenced product rows to prevent race conditions
    const [rows] = await conn.execute<LockedCartProductRow[]>(
      `SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity,
              p.name, p.price, p.discount_price, p.stock_quantity, p.is_active
       FROM cart_items ci
       INNER JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ?
       ORDER BY ci.product_id ASC
       FOR UPDATE`,
      [userId]
    );

    if (rows.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400, 'CART_EMPTY');
    }

    let subtotal = 0;
    for (const item of rows) {
      if (!item.is_active) {
        throw new AppError(
          `"${item.name}" is no longer available for purchase.`,
          409,
          'PRODUCT_UNAVAILABLE'
        );
      }
      if (Number(item.stock_quantity) < Number(item.quantity)) {
        throw new AppError(
          `Insufficient stock for "${item.name}". Available: ${item.stock_quantity}, requested: ${item.quantity}.`,
          409,
          'INSUFFICIENT_STOCK'
        );
      }
      const unitPrice =
        item.discount_price !== null ? Number(item.discount_price) : Number(item.price);
      subtotal += unitPrice * Number(item.quantity);
    }

    subtotal = Number(subtotal.toFixed(2));
    const shippingFee =
      subtotal >= env.shipping.freeThreshold ? 0 : env.shipping.flatRate;
    const total = Number((subtotal + shippingFee).toFixed(2));

    const [addressResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO addresses (user_id, full_name, phone, address_line1, address_line2, city, state, postal_code, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        sanitizePlainText(shipping.full_name),
        sanitizePlainText(shipping.phone),
        sanitizePlainText(shipping.address_line1),
        sanitizePlainText(shipping.address_line2 || ''),
        sanitizePlainText(shipping.city),
        sanitizePlainText(shipping.state),
        sanitizePlainText(shipping.postal_code),
        sanitizePlainText(shipping.country),
      ]
    );

    const [orderResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO orders (user_id, address_id, subtotal, shipping_fee, total, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [userId, addressResult.insertId, subtotal, shippingFee, total]
    );

    const newOrderId = orderResult.insertId;

    for (const item of rows) {
      const unitPrice =
        item.discount_price !== null ? Number(item.discount_price) : Number(item.price);

      await conn.execute(
        `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price)
         VALUES (?, ?, ?, ?, ?)`,
        [newOrderId, item.product_id, item.name, item.quantity, unitPrice]
      );

      const [stockUpdate] = await conn.execute<ResultSetHeader>(
        `UPDATE products
         SET stock_quantity = stock_quantity - ?, sales_count = sales_count + ?
         WHERE id = ? AND stock_quantity >= ?`,
        [item.quantity, item.quantity, item.product_id, item.quantity]
      );

      if (stockUpdate.affectedRows !== 1) {
        throw new AppError(
          `Stock changed during checkout for "${item.name}". Please review your cart.`,
          409,
          'CONCURRENT_STOCK_CONFLICT'
        );
      }
    }

    await conn.execute(
      `INSERT INTO payments (order_id, method, status, amount)
       VALUES (?, 'COD', 'pending', ?)`,
      [newOrderId, total]
    );

    await conn.execute('DELETE FROM cart_items WHERE user_id = ?', [userId]);

    return newOrderId;
  });

  return getOrderById(orderId, { id: userId, name: '', email: '', role: 'customer' });
}

export async function listUserOrders(userId: number, page = 1, limit = 10) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const [countRows] = await pool.execute<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM orders WHERE user_id = ?',
    [userId]
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.execute<OrderRow[]>(
    `SELECT o.*, a.full_name, a.phone, a.address_line1, a.address_line2, a.city, a.state, a.postal_code, a.country,
            p.method AS payment_method, p.status AS payment_status
     FROM orders o
     INNER JOIN addresses a ON a.id = o.address_id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.user_id = ?
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ${safeLimit} OFFSET ${offset}`,
    [userId]
  );

  return {
    items: await attachOrderItems(rows),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function getOrderById(orderId: number, requester: AuthUser) {
  const [rows] = await pool.execute<OrderRow[]>(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
            a.full_name, a.phone, a.address_line1, a.address_line2, a.city, a.state, a.postal_code, a.country,
            p.method AS payment_method, p.status AS payment_status
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     INNER JOIN addresses a ON a.id = o.address_id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.id = ?
     LIMIT 1`,
    [orderId]
  );

  if (rows.length === 0) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  const order = rows[0];
  if (requester.role !== 'admin' && Number(order.user_id) !== Number(requester.id)) {
    throw new AppError('You do not have permission to view this order.', 403, 'FORBIDDEN');
  }

  const enriched = await attachOrderItems([order]);
  return enriched[0];
}

export async function updateOrderStatus(
  orderId: number,
  nextStatus: OrderStatus,
  requester: AuthUser
) {
  await withTransaction(async (conn) => {
    const [rows] = await conn.execute<RowDataPacket[]>(
      'SELECT id, user_id, status FROM orders WHERE id = ? LIMIT 1 FOR UPDATE',
      [orderId]
    );

    if (rows.length === 0) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    const order = rows[0];
    const currentStatus = order.status as OrderStatus;

    if (requester.role !== 'admin') {
      if (Number(order.user_id) !== Number(requester.id)) {
        throw new AppError('You do not have permission to modify this order.', 403, 'FORBIDDEN');
      }
      if (nextStatus !== 'Cancelled') {
        throw new AppError(
          'Customers can only cancel eligible orders.',
          403,
          'FORBIDDEN_STATUS_CHANGE'
        );
      }
      if (currentStatus !== 'Pending' && currentStatus !== 'Confirmed') {
        throw new AppError(
          `Orders in "${currentStatus}" status can no longer be cancelled.`,
          400,
          'CANCELLATION_NOT_ELIGIBLE'
        );
      }
    }

    if (currentStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
      throw new AppError('Cancelled orders cannot be reopened.', 400, 'ORDER_ALREADY_CANCELLED');
    }

    if (currentStatus === 'Delivered' && nextStatus === 'Cancelled') {
      throw new AppError('Delivered orders cannot be cancelled.', 400, 'ORDER_ALREADY_DELIVERED');
    }

    if (currentStatus === nextStatus) {
      return;
    }

    if (nextStatus === 'Cancelled') {
      const [items] = await conn.execute<RowDataPacket[]>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [orderId]
      );

      for (const item of items) {
        if (item.product_id !== null) {
          await conn.execute(
            `UPDATE products
             SET stock_quantity = stock_quantity + ?,
                 sales_count = GREATEST(CAST(sales_count AS SIGNED) - ?, 0)
             WHERE id = ?`,
            [item.quantity, item.quantity, item.product_id]
          );
        }
      }

      await conn.execute("UPDATE payments SET status = 'cancelled' WHERE order_id = ?", [orderId]);
    } else if (nextStatus === 'Delivered') {
      await conn.execute("UPDATE payments SET status = 'paid' WHERE order_id = ?", [orderId]);
    }

    await conn.execute('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, orderId]);
  });

  return getOrderById(orderId, requester);
}
