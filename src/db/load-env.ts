import { config } from "dotenv";

// Next.js loads .env.local automatically, but standalone tsx scripts do not.
// Keep this module first in the seed import list so DATABASE_URL and the PIN
// pepper are present before src/db/index.ts is evaluated.
config({ path: ".env.local" });
config();
