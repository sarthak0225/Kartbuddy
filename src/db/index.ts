import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Add the Supabase Postgres connection string to .env.local.",
  );
}

// pg treats sslmode=require as verify-full in some versions. We set explicit
// SSL options below (Supabase's pooler uses its own CA chain), so drop it.
const databaseUrl = new URL(connectionString);
databaseUrl.searchParams.delete("sslmode");
const normalizedConnectionString = databaseUrl.toString();

const isLocalDatabase =
  normalizedConnectionString.includes("127.0.0.1") ||
  normalizedConnectionString.includes("localhost") ||
  normalizedConnectionString.includes("0.0.0.0");

const globalForDb = globalThis as unknown as {
  kartbuddyPool?: Pool;
};

const pool =
  globalForDb.kartbuddyPool ??
  new Pool({
    connectionString: normalizedConnectionString,
    // Serverless instances can safely hold a few pooled connections. A single
    // connection deadlocks when a page runs multiple queries with Promise.all.
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 15_000,
    ssl: isLocalDatabase ? false : { rejectUnauthorized: false },
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.kartbuddyPool = pool;
}

export const db = drizzle(pool, { schema });
export type DB = typeof db;
