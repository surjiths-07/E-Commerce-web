import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { ProductRecord } from '../types';
import { AppError } from '../utils/AppError';
import { parseJsonStringArray, sanitizePlainText } from '../utils/format';

interface ProductRow extends RowDataPacket {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  description: string;
  price: number;
  discount_price: number | null;
  images: string;
  stock_quantity: number;
  rating: number;
  rating_count: number;
  sales_count: number;
  featured: number;
  is_active: number;
  created_at: Date;
  updated_at: Date;
}

function mapProductRow(row: ProductRow): ProductRecord {
  return {
    id: Number(row.id),
    category_id: Number(row.category_id),
    category_name: row.category_name,
    category_slug: row.category_slug,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    discount_price: row.discount_price !== null ? Number(row.discount_price) : null,
    images: parseJsonStringArray(row.images),
    stock_quantity: Number(row.stock_quantity),
    rating: Number(row.rating),
    rating_count: Number(row.rating_count),
    sales_count: Number(row.sales_count),
    featured: Boolean(row.featured),
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export interface ProductQueryParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  featured?: boolean;
  inStock?: boolean;
  includeInactive?: boolean;
  page?: number;
  limit?: number;
}

export async function listProducts(query: ProductQueryParams): Promise<{
  items: ProductRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 12));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!query.includeInactive) {
    conditions.push('p.is_active = 1');
  }

  if (query.search && query.search.trim().length > 0) {
    const term = `%${query.search.trim()}%`;
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)');
    params.push(term, term, term);
  }

  if (query.category && query.category.trim().length > 0) {
    const cat = query.category.trim();
    if (/^\d+$/.test(cat)) {
      conditions.push('p.category_id = ?');
      params.push(Number(cat));
    } else {
      conditions.push('c.slug = ?');
      params.push(cat);
    }
  }

  if (query.minPrice !== undefined && Number.isFinite(query.minPrice)) {
    conditions.push('COALESCE(p.discount_price, p.price) >= ?');
    params.push(query.minPrice);
  }

  if (query.maxPrice !== undefined && Number.isFinite(query.maxPrice)) {
    conditions.push('COALESCE(p.discount_price, p.price) <= ?');
    params.push(query.maxPrice);
  }

  if (query.featured) {
    conditions.push('p.featured = 1');
  }

  if (query.inStock) {
    conditions.push('p.stock_quantity > 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'p.sales_count DESC, p.rating DESC, p.id DESC';
  switch (query.sort) {
    case 'price_asc':
      orderBy = 'COALESCE(p.discount_price, p.price) ASC, p.id DESC';
      break;
    case 'price_desc':
      orderBy = 'COALESCE(p.discount_price, p.price) DESC, p.id DESC';
      break;
    case 'rating':
      orderBy = 'p.rating DESC, p.rating_count DESC';
      break;
    case 'newest':
      orderBy = 'p.created_at DESC, p.id DESC';
      break;
    case 'popular':
    default:
      orderBy = 'p.sales_count DESC, p.featured DESC, p.rating DESC';
      break;
  }

  const [countRows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     ${whereClause}`,
    params
  );

  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const [rows] = await pool.execute<ProductRow[]>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  return {
    items: rows.map(mapProductRow),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getProductById(
  id: number,
  includeInactive = false
): Promise<{ product: ProductRecord; related: ProductRecord[] }> {
  const activeFilter = includeInactive ? '' : 'AND p.is_active = 1';
  const [rows] = await pool.execute<ProductRow[]>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? ${activeFilter}
     LIMIT 1`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const product = mapProductRow(rows[0]);

  const [relatedRows] = await pool.execute<ProductRow[]>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.category_id = ? AND p.id != ? AND p.is_active = 1
     ORDER BY p.sales_count DESC, p.rating DESC
     LIMIT 4`,
    [product.category_id, product.id]
  );

  return {
    product,
    related: relatedRows.map(mapProductRow),
  };
}

export async function createProduct(input: {
  category_id: number;
  name: string;
  description: string;
  price: number;
  discount_price?: number | null;
  images: string[];
  stock_quantity: number;
  featured?: boolean;
  is_active?: boolean;
}): Promise<ProductRecord> {
  const [catRows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM categories WHERE id = ? LIMIT 1',
    [input.category_id]
  );
  if (catRows.length === 0) {
    throw new AppError('Selected category does not exist.', 400, 'CATEGORY_NOT_FOUND');
  }

  const cleanName = sanitizePlainText(input.name);
  const cleanDescription = sanitizePlainText(input.description);
  const imagesJson = JSON.stringify(input.images);

  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO products (
      category_id, name, description, price, discount_price, images,
      stock_quantity, rating, rating_count, sales_count, featured, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 4.80, 1, 0, ?, ?)`,
    [
      input.category_id,
      cleanName,
      cleanDescription,
      input.price,
      input.discount_price ?? null,
      imagesJson,
      input.stock_quantity,
      input.featured ? 1 : 0,
      input.is_active !== false ? 1 : 0,
    ]
  );

  const { product } = await getProductById(result.insertId, true);
  return product;
}

export async function updateProduct(
  id: number,
  input: {
    category_id?: number;
    name?: string;
    description?: string;
    price?: number;
    discount_price?: number | null;
    images?: string[];
    stock_quantity?: number;
    featured?: boolean;
    is_active?: boolean;
  }
): Promise<ProductRecord> {
  const { product: current } = await getProductById(id, true);

  if (input.category_id !== undefined) {
    const [catRows] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM categories WHERE id = ? LIMIT 1',
      [input.category_id]
    );
    if (catRows.length === 0) {
      throw new AppError('Selected category does not exist.', 400, 'CATEGORY_NOT_FOUND');
    }
  }

  const nextPrice = input.price ?? current.price;
  const nextDiscount =
    input.discount_price !== undefined ? input.discount_price : current.discount_price;

  if (nextDiscount !== null && nextDiscount >= nextPrice) {
    throw new AppError(
      'Discount price must be strictly less than regular price.',
      400,
      'INVALID_DISCOUNT_PRICE'
    );
  }

  await pool.execute(
    `UPDATE products
     SET category_id = ?, name = ?, description = ?, price = ?, discount_price = ?,
         images = ?, stock_quantity = ?, featured = ?, is_active = ?
     WHERE id = ?`,
    [
      input.category_id ?? current.category_id,
      input.name !== undefined ? sanitizePlainText(input.name) : current.name,
      input.description !== undefined
        ? sanitizePlainText(input.description)
        : current.description,
      nextPrice,
      nextDiscount,
      JSON.stringify(input.images ?? current.images),
      input.stock_quantity ?? current.stock_quantity,
      (input.featured ?? current.featured) ? 1 : 0,
      (input.is_active ?? current.is_active) ? 1 : 0,
      id,
    ]
  );

  const { product: updated } = await getProductById(id, true);
  return updated;
}

export async function deleteProduct(id: number): Promise<void> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM products WHERE id = ? LIMIT 1',
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  await pool.execute('DELETE FROM products WHERE id = ?', [id]);
}
