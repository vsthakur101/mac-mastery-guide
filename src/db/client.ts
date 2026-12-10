import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "./schema";

// A single, process-wide connection. better-sqlite3 is synchronous and
// in-process, so pooling has no meaning here — see docs/01-ARCHITECTURE.md §3.
// `globalThis` caching survives Next.js dev's module-reload-on-edit so we
// don't open a new handle on every hot reload.
const DB_PATH = path.join(process.cwd(), "data", "app.db");

declare global {
  // eslint-disable-next-line no-var
  var __sqlite: Database.Database | undefined;
}

const sqlite = globalThis.__sqlite ?? new Database(DB_PATH);
if (process.env.NODE_ENV !== "production") globalThis.__sqlite = sqlite;

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export { sqlite };
