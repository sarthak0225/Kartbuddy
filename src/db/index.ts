import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Add the Supabase Postgres connection string to .env.local.",
  );
}

const isLocalDatabase =
  connectionString.includes("127.0.0.1") ||
  connectionString.includes("localhost") ||
  connectionString.includes("0.0.0.0");

const globalForDb = globalThis as unknown as {
  kartbuddySql?: ReturnType<typeof postgres>;
};

const sql =
  globalForDb.kartbuddySql ??
  postgres(connectionString, {
    prepare: false,
    max: process.env.NODE_ENV === "production" ? 1 : 5,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: isLocalDatabase ? false : "require",
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.kartbuddySql = sql;
}

export const db = drizzle(sql, { schema });
export type DB = typeof db;
