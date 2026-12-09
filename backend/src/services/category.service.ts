import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { CategoryRecord } from '../types';
import { AppError } from '../utils/AppError';
import { sanitizePlainText, slugify } from '../utils/format';

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  description: string;
  product_count: number;
  created_at: Date;
  updated_at: Date;
}

export async function listCategories(): Promise<CategoryRecord[]> {
  const [rows] = await pool.execute<CategoryRow[]>(
    `SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
            COUNT(CASE WHEN p.is_active = 1 THEN 1 END) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name ASC`
  );
  return rows;
}

export async function createCategory(input: {
  name: string;
  slug?: string;
  description?: string;
}): Promise<CategoryRecord> {
  const cleanName = sanitizePlainText(input.name);
  const cleanSlug = slugify(input.slug || cleanName);
  const cleanDesc = sanitizePlainText(input.description || '');

  if (!cleanSlug) {
    throw new AppError('Category slug could not be generated.', 400, 'INVALID_SLUG');
  }

  const [result] = await pool.execute<ResultSetHeader>(
    'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
    [cleanName, cleanSlug, cleanDesc]
  );

  const [rows] = await pool.execute<CategoryRow[]>(
    `SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at, 0 AS product_count
     FROM categories c WHERE c.id = ? LIMIT 1`,
    [result.insertId]
  );

  return rows[0];
}

export async function updateCategory(
  id: number,
  input: { name?: string; slug?: string; description?: string }
): Promise<CategoryRecord> {
  const [existing] = await pool.execute<CategoryRow[]>(
    'SELECT * FROM categories WHERE id = ? LIMIT 1',
    [id]
  );
  if (existing.length === 0) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }

  const current = existing[0];
  const nextName = input.name !== undefined ? sanitizePlainText(input.name) : current.name;
  const nextSlug =
    input.slug !== undefined
      ? slugify(input.slug)
      : input.name !== undefined
      ? slugify(nextName)
      : current.slug;
  const nextDesc =
    input.description !== undefined
      ? sanitizePlainText(input.description)
      : current.description;

  await pool.execute(
    'UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?',
    [nextName, nextSlug, nextDesc, id]
  );

  const [rows] = await pool.execute<CategoryRow[]>(
    `SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
            COUNT(CASE WHEN p.is_active = 1 THEN 1 END) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     WHERE c.id = ?
     GROUP BY c.id
     LIMIT 1`,
    [id]
  );

  return rows[0];
}

export async function deleteCategory(id: number): Promise<void> {
  const [existing] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM categories WHERE id = ? LIMIT 1',
    [id]
  );
  if (existing.length === 0) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }

  const [productRefs] = await pool.execute<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?',
    [id]
  );

  if (Number(productRefs[0]?.cnt || 0) > 0) {
    throw new AppError(
      'Cannot delete category while products are assigned to it. Reassign or remove those products first.',
      409,
      'CATEGORY_HAS_PRODUCTS'
    );
  }

  await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
}
