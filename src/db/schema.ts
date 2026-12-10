import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";

// Mirrors docs/04-DATA-MODEL.md §2. Everything here except the "user-local
// state" block at the bottom is rebuilt from content on every
// `npm run sync-content` — never hand-edit these tables.

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  order: integer("order").notNull(),
});

export const guides = sqliteTable("guides", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id),
  order: integer("order").notNull(),
  difficulty: text("difficulty").notNull(), // beginner | intermediate | advanced
  summary: text("summary").notNull(),
  excerpt: text("excerpt").notNull(),
  readingTimeMinutes: integer("reading_time_minutes").notNull(),
  status: text("status").notNull(), // draft | published | needs-review
  lastVerified: text("last_verified").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  label: text("label").notNull(),
});

export const guideTags = sqliteTable(
  "guide_tags",
  {
    guideId: integer("guide_id")
      .notNull()
      .references(() => guides.id),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id),
  },
  (t) => [primaryKey({ columns: [t.guideId, t.tagId] })],
);

export const commands = sqliteTable("commands", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  shortDescription: text("short_description"),
});

export const guideCommands = sqliteTable(
  "guide_commands",
  {
    guideId: integer("guide_id")
      .notNull()
      .references(() => guides.id),
    commandId: integer("command_id")
      .notNull()
      .references(() => commands.id),
  },
  (t) => [primaryKey({ columns: [t.guideId, t.commandId] })],
);

export const guideRelated = sqliteTable(
  "guide_related",
  {
    guideId: integer("guide_id")
      .notNull()
      .references(() => guides.id),
    relatedGuideId: integer("related_guide_id")
      .notNull()
      .references(() => guides.id),
  },
  (t) => [primaryKey({ columns: [t.guideId, t.relatedGuideId] })],
);

// ---- user-local state (NOT rebuilt from content; genuinely persistent) ----

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull(),
});

export const bookmarks = sqliteTable(
  "bookmarks",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    guideId: integer("guide_id")
      .notNull()
      .references(() => guides.id),
    createdAt: text("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.guideId] })],
);

export const progress = sqliteTable(
  "progress",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    guideId: integer("guide_id")
      .notNull()
      .references(() => guides.id),
    status: text("status").notNull(), // read | in-progress
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.guideId] })],
);

export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  guideId: integer("guide_id")
    .notNull()
    .references(() => guides.id),
  body: text("body").notNull(),
  updatedAt: text("updated_at").notNull(),
});
