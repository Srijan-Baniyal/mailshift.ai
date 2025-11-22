import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Force TLS rejection to be disabled for database connections
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Handle SSL configuration for database connection
// Supabase pooler (port 6543) does not support SSL
const sslConfig = process.env.DATABASE_URL?.includes('localhost') || 
                   process.env.DATABASE_URL?.includes(':6543')
  ? false 
  : { 
      rejectUnauthorized: false,
      checkServerIdentity: () => undefined,
    };

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: sslConfig,
});

export const db = drizzle(pool, { schema });