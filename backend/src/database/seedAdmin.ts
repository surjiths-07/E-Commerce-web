import bcrypt from 'bcryptjs';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import '../config/env';

async function seedAdmin() {
  const name = process.env.ADMIN_NAME?.trim() || 'PillowWorld Admin';
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      'ERROR: ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env or environment variables.'
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ERROR: ADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  try {
    const [existing] = await pool.execute<RowDataPacket[]>(
      'SELECT id, email, role FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    const passwordHash = await bcrypt.hash(password, 12);

    if (existing.length > 0) {
      await pool.execute(
        "UPDATE users SET name = ?, password_hash = ?, role = 'admin' WHERE id = ?",
        [name, passwordHash, existing[0].id]
      );
      console.log(`[PillowWorld] Updated existing user "${email}" as administrator (id=${existing[0].id}).`);
    } else {
      const [result] = await pool.execute<ResultSetHeader>(
        "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
        [name, email, passwordHash]
      );
      console.log(`[PillowWorld] Provisioned new administrator "${email}" (id=${result.insertId}).`);
    }
    process.exit(0);
  } catch (error) {
    console.error('[PillowWorld] Admin provisioning failed:', error);
    process.exit(1);
  }
}

seedAdmin();
