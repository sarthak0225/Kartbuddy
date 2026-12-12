import "./load-env";
import postgres from "postgres";

async function main() {
  const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("Set MIGRATION_DATABASE_URL or DATABASE_URL first.");
  }

  const isLocal =
    url.includes("127.0.0.1") || url.includes("localhost") || url.includes("0.0.0.0");

  const sql = postgres(url, {
    max: 1,
    prepare: false,
    ssl: isLocal ? false : "require",
  });

  try {
    // Supabase exposes the public schema through its Data API. The app talks to
    // Postgres directly as the table owner, so enabling RLS with no policies
    // locks down anon/authenticated access without changing app behaviour.
    await sql.unsafe(`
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

    const tables = await sql`
      select tablename, rowsecurity
      from pg_tables
      where schemaname = 'public'
      order by tablename
    `;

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
    await sql.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
