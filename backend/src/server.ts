import { createApp } from './app';
import { testDatabaseConnection } from './config/db';
import { env } from './config/env';

async function bootstrap() {
  try {
    await testDatabaseConnection();
    console.log(`[PillowWorld] Connected to MySQL database "${env.db.database}" at ${env.db.host}:${env.db.port}`);
  } catch (error) {
    console.error('[PillowWorld] Warning: Initial MySQL connection failed:', error);
    console.error('[PillowWorld] Ensure XAMPP MySQL is running and shopsphere_db is imported.');
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[PillowWorld] Backend API server running at http://localhost:${env.port}`);
  });
}

bootstrap();
