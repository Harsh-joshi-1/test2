import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

let pool: Pool | null = null;
let useMockDb = false;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('neon.tech') || process.env.DATABASE_URL.includes('sslmode=require') 
      ? { rejectUnauthorized: false } 
      : false,
  });

  pool.connect()
    .then((client) => {
      console.log('[DB] Connected to PostgreSQL database successfully.');
      client.release();
    })
    .catch((err) => {
      console.error('[DB] PostgreSQL connection error:', err.message);
      console.log('[DB] Falling back to In-Memory mock database mode.');
      useMockDb = true;
    });
} else {
  console.log('[DB] DATABASE_URL not set. Falling back to In-Memory mock database mode.');
  useMockDb = true;
}

export { pool, useMockDb };

export async function query(text: string, params?: any[]) {
  if (useMockDb || !pool) {
    throw new Error('Database is in mock mode. Queries are not routed to PostgreSQL.');
  }
  return pool.query(text, params);
}
