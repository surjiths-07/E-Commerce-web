import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { parseJsonStringArray } from '../utils/format';

interface CartRow extends RowDataPacket {
  id: number;
  product_id: number;
  quantity: number;
  name: string;
  price: number;
  discount_price: number | null;
  images: string;
  stock_quantity: number;
  is_active: number;
  category_name: string;
}

export interface CartSummary {
  items: Array<{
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
  }>;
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

export async function getCart(userId: number): Promise<CartSummary> {
  const [rows] = await pool.execute<CartRow[]>(
    `SELECT ci.id, ci.product_id, ci.quantity,
            p.name, p.price, p.discount_price, p.images, p.stock_quantity, p.is_active,
            c.name AS category_name
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     INNER JOIN categories c ON c.id = p.category_id
     WHERE ci.user_id = ?
     ORDER BY ci.created_at DESC`,
    [userId]
  );

  let subtotal = 0;
  let discountTotal = 0;
  let itemCount = 0;
  let hasStockIssues = false;

  const items = rows.map((row) => {
    const price = Number(row.price);
    const discountPrice = row.discount_price !== null ? Number(row.discount_price) : null;
    const effectivePrice = discountPrice ?? price;
    const quantity = Number(row.quantity);
    const stockQuantity = Number(row.stock_quantity);
    const isActive = Boolean(row.is_active);
    const inStock = isActive && stockQuantity >= quantity && stockQuantity > 0;
    if (!inStock) hasStockIssues = true;

    const lineTotal = Number((effectivePrice * quantity).toFixed(2));
    const lineSavings = Number(((price - effectivePrice) * quantity).toFixed(2));

    subtotal += lineTotal;
    discountTotal += lineSavings;
    itemCount += quantity;

    const imgs = parseJsonStringArray(row.images);

    return {
      id: Number(row.id),
      product_id: Number(row.product_id),
      name: row.name,
      category_name: row.category_name,
      image: imgs[0] || '/img/product/product_list_1.png',
      price,
      discount_price: discountPrice,
      effective_price: effectivePrice,
      quantity,
      stock_quantity: stockQuantity,
      is_active: isActive,
      line_total: lineTotal,
      line_savings: lineSavings,
      in_stock: inStock,
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  discountTotal = Number(discountTotal.toFixed(2));
  const shippingFee =
    subtotal === 0 || subtotal >= env.shipping.freeThreshold ? 0 : env.shipping.flatRate;
  const total = Number((subtotal + shippingFee).toFixed(2));

  return {
    items,
    summary: {
      itemCount,
      subtotal,
      discountTotal,
      shippingFee,
      freeShippingThreshold: env.shipping.freeThreshold,
      total,
      hasStockIssues,
    },
  };
}

export async function addToCart(
  userId: number,
  productId: number,
  quantity: number
): Promise<CartSummary> {
  const [productRows] = await pool.execute<RowDataPacket[]>(
    'SELECT id, name, stock_quantity, is_active FROM products WHERE id = ? LIMIT 1',
    [productId]
  );

  if (productRows.length === 0 || !productRows[0].is_active) {
    throw new AppError('Product is unavailable or does not exist.', 404, 'PRODUCT_NOT_FOUND');
  }

  const availableStock = Number(productRows[0].stock_quantity);
  if (availableStock <= 0) {
    throw new AppError('This product is currently out of stock.', 400, 'OUT_OF_STOCK');
  }

  const [existingRows] = await pool.execute<RowDataPacket[]>(
    'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? LIMIT 1',
    [userId, productId]
  );

  const currentQty = existingRows.length > 0 ? Number(existingRows[0].quantity) : 0;
  const targetQty = currentQty + quantity;

  if (targetQty > availableStock) {
    throw new AppError(
      `Only ${availableStock} unit(s) of "${productRows[0].name}" available in stock.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  if (existingRows.length > 0) {
    await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [
      targetQty,
      existingRows[0].id,
      userId,
    ]);
  } else {
    await pool.execute(
      'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
      [userId, productId, targetQty]
    );
  }

  return getCart(userId);
}

export async function updateCartItem(
  userId: number,
  cartItemId: number,
  quantity: number
): Promise<CartSummary> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT ci.id, ci.product_id, p.name, p.stock_quantity, p.is_active
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     WHERE ci.id = ? AND ci.user_id = ?
     LIMIT 1`,
    [cartItemId, userId]
  );

  if (rows.length === 0) {
    throw new AppError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');
  }

  const item = rows[0];
  if (!item.is_active) {
    throw new AppError('This product is no longer available.', 400, 'PRODUCT_INACTIVE');
  }

  const availableStock = Number(item.stock_quantity);
  if (quantity > availableStock) {
    throw new AppError(
      `Only ${availableStock} unit(s) of "${item.name}" available in stock.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [
    quantity,
    cartItemId,
    userId,
  ]);

  return getCart(userId);
}

export async function removeCartItem(
  userId: number,
  cartItemId: number
): Promise<CartSummary> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM cart_items WHERE id = ? AND user_id = ? LIMIT 1',
    [cartItemId, userId]
  );

  if (rows.length === 0) {
    throw new AppError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');
  }

  await pool.execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [
    cartItemId,
    userId,
  ]);

  return getCart(userId);
}
