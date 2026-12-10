# Data Model — Frontmatter Contract + SQLite Schema

Content (prose, MDX components) lives in files under `content/guides/**/*.mdx`. SQLite stores everything needed to *index, link, and track* that content, synced from frontmatter on every build. The database is always disposable and rebuildable from the content files, except for the user-local tables (`bookmarks`, `progress`, `notes`), which are the only genuinely persistent user data.

## 1. MDX frontmatter schema (validated by Velite/Zod)

Every guide file starts with frontmatter like:

```yaml
---
title: "File Permissions Deep Dive"
slug: "file-permissions-deep-dive"
module: "filesystem"          # must match a categories.slug
order: 16                      # position within its module
difficulty: "intermediate"     # beginner | intermediate | advanced
summary: "What rwx, octal notation, chmod and chown actually change on disk."
commands: ["chmod", "chown", "chgrp", "ls", "stat"]
tags: ["permissions", "gui-vs-cli"]
related: ["acls-on-macos", "extended-attributes-xattr"]   # other guide slugs
macosVersions: ["Sonoma", "Sequoia", "Tahoe"]  # which versions this was verified on
lastVerified: "2026-11-01"
status: "published"            # draft | published | needs-review
---
```

Zod schema sketch:

```ts
const guideSchema = z.object({
  title: z.string(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  module: z.enum([
    "orientation", "shell", "filesystem", "processes-kernel",
    "networking", "security", "system-config", "dev-tooling",
    "automation", "troubleshooting",
  ]),
  order: z.number().int(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  summary: z.string().max(280),
  commands: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  related: z.array(z.string()).default([]),
  macosVersions: z.array(z.string()).default([]),
  lastVerified: z.string(), // ISO date
  status: z.enum(["draft", "published", "needs-review"]).default("draft"),
});
```

Velite emits, per guide: the validated frontmatter object, the compiled MDX body, a plain-text excerpt (for search indexing), and a computed `readingTime`.

## 2. SQLite schema (Drizzle)

```ts
// categories — the 10 modules
categories: {
  id: integer primary key,
  slug: text unique,       // "filesystem"
  title: text,             // "The Filesystem, Deep Dive"
  order: integer,
}

// guides — synced metadata, one row per MDX file
guides: {
  id: integer primary key,
  slug: text unique,
  title: text,
  categoryId: integer -> categories.id,
  order: integer,
  difficulty: text,          // beginner | intermediate | advanced
  summary: text,
  excerpt: text,              // plain-text body excerpt, for FTS
  readingTimeMinutes: integer,
  status: text,                // draft | published | needs-review
  lastVerified: text,          // ISO date
  updatedAt: text,
}

// tags + join table
tags: { id integer primary key, slug text unique, label text }
guide_tags: { guideId -> guides.id, tagId -> tags.id }  // composite PK

// commands — the cross-guide command reference
commands: {
  id: integer primary key,
  name: text unique,       // "chmod"
  shortDescription: text,  // optional, hand-curated separately from guides
}
guide_commands: { guideId -> guides.id, commandId -> commands.id }  // composite PK

// related guides (self-referential many-to-many, directional for simplicity)
guide_related: { guideId -> guides.id, relatedGuideId -> guides.id }

// full-text search (SQLite FTS5 virtual table). Standalone, not an
// "external content" table tied to `guides` via content_rowid: an
// external-content table computes deletions by re-reading the referenced
// content-table row, which breaks for a wipe-and-reinsert sync once the
// `guides` row a stale index entry pointed at is already gone (this was
// discovered the hard way during Phase 1 — it corrupts the FTS index).
// Duplicating a little text costs nothing at this content volume, and a
// plain `DELETE FROM guides_fts` on a standalone table always just works.
guides_fts: VIRTUAL TABLE USING fts5(guide_id UNINDEXED, title, summary, excerpt)

// ---- user-local state (NOT rebuilt from content; genuinely persistent) ----
users: { id integer primary key, name text, createdAt text }
  // single local-use row for now; exists so multi-profile is possible later

bookmarks: { userId -> users.id, guideId -> guides.id, createdAt text }
progress:  { userId -> users.id, guideId -> guides.id, status text /* read | in-progress */, updatedAt text }
notes:     { id integer primary key, userId -> users.id, guideId -> guides.id, body text, updatedAt text }
```

## 3. Sync flow

```
content/guides/**/*.mdx
        │  (Velite build)
        ▼
.velite/guides.json   (validated metadata + compiled MDX + excerpt)
        │  (scripts/sync-content.ts)
        ▼
SQLite: categories, guides, tags, guide_tags, commands,
        guide_commands, guide_related, guides_fts
```

`scripts/sync-content.ts` runs after every Velite build (wire it into the `build`/`dev` npm scripts) and keeps the *content-derived* tables in step with the MDX frontmatter. `categories`/`guides`/`commands`/`tags` are **upserted by their natural key** (slug or name), not wiped and reinserted — `bookmarks`/`progress`/`notes` reference `guides.id` by foreign key, and reinserting every guide with a fresh autoincrement id on each run would silently invalidate (or, with that FK in place, outright fail on) all existing user-local data. `guide_tags`/`guide_commands`/`guide_related` are plain join tables nothing else references, so those are still safely rebuilt from scratch each run. A guide removed from content entirely is deleted, cascading its bookmarks/progress/notes with it — the one case where a sync does intentionally touch user-local data.

## 4. Why this split (content-in-files, index-in-DB)

- Content stays reviewable/diffable in git as plain text files — not locked inside a database.
- SQLite is queried for everything that requires *looking across* guides (search, "which guides mention `lsof`", related-guide suggestions, module tables of contents) — doing that by re-scanning files on every request would be slow and clumsy; doing it by hand-maintaining cross-links inside each MDX file would drift immediately.
- The one-way sync (files → DB, never DB → files) means there's never a question of which copy is authoritative.
