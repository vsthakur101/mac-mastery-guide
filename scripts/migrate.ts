import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db, sqlite } from "../src/db/client";

migrate(db, { migrationsFolder: "./drizzle" });

// This app has no auth system (see docs/01-ARCHITECTURE.md) — bookmarks and
// progress always belong to this single local user, row id 1, seeded once
// here so later inserts can reference userId 1 without checking it exists.
sqlite
  .prepare(
    `INSERT OR IGNORE INTO users (id, name, created_at) VALUES (1, 'You', ?)`,
  )
  .run(new Date().toISOString());

// FTS5 virtual tables aren't representable in Drizzle's schema, so they're
// created here with raw SQL instead of a generated migration. Safe to
// re-run: CREATE VIRTUAL TABLE IF NOT EXISTS is idempotent.
//
// This is a standalone FTS5 table (not an "external content" one tied to
// `guides` via content_rowid) deliberately: external-content FTS5 tables
// compute deletions by re-reading the referenced content-table row, which
// breaks for our "wipe and re-insert everything" sync strategy once the
// `guides` rows a stale index entry pointed at are already gone. Duplicating
// a few hundred guides' worth of title/summary/excerpt text costs nothing
// at this scale, and a plain `DELETE FROM guides_fts` always just works.
sqlite.exec(`
  CREATE VIRTUAL TABLE IF NOT EXISTS guides_fts USING fts5(
    guide_id UNINDEXED,
    title,
    summary,
    excerpt
  );
`);

console.log("Migrations applied and guides_fts ensured.");
