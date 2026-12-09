import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: parseNumber(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseNumber(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'shopsphere_db',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_fallback_change_in_production_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  cookieName: process.env.COOKIE_NAME || 'shopsphere_token',
  csrfCookieName: process.env.CSRF_COOKIE_NAME || 'shopsphere_csrf',
  shipping: {
    freeThreshold: parseNumber(process.env.FREE_SHIPPING_THRESHOLD, 100),
    flatRate: parseNumber(process.env.FLAT_SHIPPING_RATE, 10),
  },
};
