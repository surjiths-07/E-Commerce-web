import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, withTransaction } from '../config/db';
import { env } from '../config/env';
import { AuthUser } from '../types';
import { AppError } from '../utils/AppError';
import { sanitizePlainText } from '../utils/format';

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'customer';
  created_at: Date;
}

interface ResetTokenRow extends RowDataPacket {
  id: number;
  user_id: number;
  expires_at: Date;
}

function signToken(user: AuthUser): string {
  const options: SignOptions = {
    expiresIn: env.jwt.expiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ userId: user.id, role: user.role }, env.jwt.secret, options);
}

export async function registerCustomer(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const cleanName = sanitizePlainText(input.name);
  const normalizedEmail = input.email.trim().toLowerCase();

  const [existing] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  if (existing.length > 0) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  // Public registration strictly assigns 'customer' role; admin provisioning is CLI-only.
  const [result] = await pool.execute<ResultSetHeader>(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')",
    [cleanName, normalizedEmail, passwordHash]
  );

  const [rows] = await pool.execute<UserRow[]>(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
    [result.insertId]
  );

  const user: AuthUser = {
    id: rows[0].id,
    name: rows[0].name,
    email: rows[0].email,
    role: rows[0].role,
    created_at: rows[0].created_at,
  };

  return { user, token: signToken(user) };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const [rows] = await pool.execute<UserRow[]>(
    'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const row = rows[0];
  const matches = await bcrypt.compare(input.password, row.password_hash);
  if (!matches) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const user: AuthUser = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    created_at: row.created_at,
  };

  return { user, token: signToken(user) };
}

export async function requestPasswordReset(email: string): Promise<{
  message: string;
  devResetToken?: string;
}> {
  const normalizedEmail = email.trim().toLowerCase();

  const [rows] = await pool.execute<UserRow[]>(
    'SELECT id, email FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  const genericMessage =
    'If an account exists with that email, password reset instructions have been generated.';

  if (rows.length === 0) {
    return { message: genericMessage };
  }

  const userId = rows[0].id;
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  await withTransaction(async (conn) => {
    await conn.execute('DELETE FROM password_reset_tokens WHERE user_id = ?', [userId]);
    await conn.execute(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))',
      [userId, tokenHash]
    );
  });

  if (!env.isProd) {
    return {
      message: genericMessage,
      devResetToken: rawToken,
    };
  }

  return { message: genericMessage };
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

  await withTransaction(async (conn) => {
    const [rows] = await conn.execute<ResetTokenRow[]>(
      'SELECT id, user_id, expires_at FROM password_reset_tokens WHERE token_hash = ? AND expires_at > NOW() LIMIT 1 FOR UPDATE',
      [tokenHash]
    );

    if (rows.length === 0) {
      throw new AppError(
        'Password reset token is invalid or has expired.',
        400,
        'INVALID_RESET_TOKEN'
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await conn.execute('UPDATE users SET password_hash = ? WHERE id = ?', [
      passwordHash,
      rows[0].user_id,
    ]);
    await conn.execute('DELETE FROM password_reset_tokens WHERE user_id = ?', [
      rows[0].user_id,
    ]);
  });
}
