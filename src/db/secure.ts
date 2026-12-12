import "./load-env";
import { Client } from "pg";

async function main() {
  const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("Set MIGRATION_DATABASE_URL or DATABASE_URL first.");
  }

  const isLocal =
    url.includes("127.0.0.1") ||
    url.includes("localhost") ||
    url.includes("0.0.0.0");

  const databaseUrl = new URL(url);
  databaseUrl.searchParams.delete("sslmode");

  const client = new Client({
    connectionString: databaseUrl.toString(),
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    // Supabase exposes the public schema through its Data API. The app talks to
    // Postgres directly as the table owner, so enabling RLS with no policies
    // locks down anon/authenticated access without changing app behaviour.
    await client.query(`
      do $$
      declare
        table_row record;
      begin
        for table_row in
          select tablename from pg_tables where schemaname = 'public'
        loop
          execute format(
            'alter table public.%I enable row level security',
            table_row.tablename
          );
        end loop;
      end
      $$;
    `);

    const { rows: tables } = await client.query<{
      tablename: string;
      rowsecurity: boolean;
    }>(`
      select tablename, rowsecurity
      from pg_tables
      where schemaname = 'public'
      order by tablename
    `);

    const insecure = tables.filter((table) => !table.rowsecurity);
    if (insecure.length > 0) {
      throw new Error(
        `RLS is still disabled on: ${insecure
          .map((table) => table.tablename)
          .join(", ")}`,
      );
    }

    console.log(`RLS enabled on ${tables.length} public tables.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
