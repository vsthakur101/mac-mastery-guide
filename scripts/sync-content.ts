// Syncs Velite's build output (.velite/guides.json) into SQLite.
// See docs/04-DATA-MODEL.md §3. Wipes and re-inserts every content-derived
// table on each run; never touches users/bookmarks/progress/notes.
import { guides as compiledGuides } from "../.velite";
import { db, sqlite } from "../src/db/client";
import {
  categories,
  commands,
  guideCommands,
  guideRelated,
  guides,
  guideTags,
  tags,
} from "../src/db/schema";

// Hand-curated, not derived from guide content — see docs/05-COMPONENT-SPEC.md
// on <CommandRef>. Only commands actually referenced by a guide need an
// entry; anything missing here just renders without a description.
const COMMAND_DESCRIPTIONS: Record<string, string> = {
  chmod: "Change a file or directory's permission bits or ACL entries.",
  chown: "Change a file's owning user (and optionally group).",
  chgrp: "Change a file's owning group.",
  ls: "List directory contents, with flags to reveal permissions, ACLs, and more.",
  stat: "Print detailed filesystem metadata for a file.",
  sudo: "Run a command as another user, most often the superuser (root).",
  xattr: "Inspect, add, or remove a file's extended attributes.",
  codesign: "Inspect or create a code signature for an app or binary.",
  spctl: "Query or configure Gatekeeper's code-signing policy decisions.",
  zsh: "The Z shell — macOS's default interactive shell since Catalina.",
  bash: "The Bourne-again shell — Unix's long-time default, macOS's until Catalina.",
  chsh: "Change a user's login shell.",
  echo: "Print its arguments (and often the value of an expanded variable).",
};

// Mirrors docs/02-CONTENT-OUTLINE.md's taxonomy and ordering.
const MODULES: { slug: string; title: string; order: number }[] = [
  { slug: "orientation", title: "Orientation: What Is macOS", order: 0 },
  { slug: "shell", title: "The Shell & Terminal", order: 1 },
  { slug: "filesystem", title: "The Filesystem, Deep Dive", order: 2 },
  { slug: "processes-kernel", title: "Processes, Memory & the Kernel", order: 3 },
  { slug: "networking", title: "Networking", order: 4 },
  { slug: "security", title: "Security & Privacy Internals", order: 5 },
  { slug: "system-config", title: "System Configuration & Preferences", order: 6 },
  { slug: "dev-tooling", title: "Package & Developer Tooling", order: 7 },
  { slug: "automation", title: "Automation & Scripting", order: 8 },
  { slug: "troubleshooting", title: "Troubleshooting Playbooks", order: 9 },
];

function run() {
  const now = new Date().toISOString();

  db.transaction((tx) => {
    // Wipe content-derived tables (order matters: children before parents).
    tx.delete(guideCommands).run();
    tx.delete(guideTags).run();
    tx.delete(guideRelated).run();
    tx.delete(guides).run();
    tx.delete(commands).run();
    tx.delete(tags).run();
    tx.delete(categories).run();

    const categoryIdBySlug = new Map<string, number>();
    for (const mod of MODULES) {
      const [row] = tx
        .insert(categories)
        .values({ slug: mod.slug, title: mod.title, order: mod.order })
        .returning({ id: categories.id })
        .all();
      categoryIdBySlug.set(mod.slug, row.id);
    }

    const tagIdBySlug = new Map<string, number>();
    const commandIdByName = new Map<string, number>();
    const guideIdBySlug = new Map<string, number>();

    for (const guide of compiledGuides) {
      const categoryId = categoryIdBySlug.get(guide.module);
      if (!categoryId) {
        throw new Error(
          `Guide "${guide.slug}" has unknown module "${guide.module}" — check MODULES in scripts/sync-content.ts`,
        );
      }

      const [row] = tx
        .insert(guides)
        .values({
          slug: guide.slug,
          title: guide.title,
          categoryId,
          order: guide.order,
          difficulty: guide.difficulty,
          summary: guide.summary,
          excerpt: guide.excerpt,
          readingTimeMinutes: Math.max(1, Math.round(guide.metadata.readingTime)),
          status: guide.status,
          lastVerified: guide.lastVerified,
          updatedAt: now,
        })
        .returning({ id: guides.id })
        .all();
      guideIdBySlug.set(guide.slug, row.id);

      for (const tagSlug of guide.tags) {
        let tagId = tagIdBySlug.get(tagSlug);
        if (!tagId) {
          const [tagRow] = tx
            .insert(tags)
            .values({ slug: tagSlug, label: tagSlug })
            .returning({ id: tags.id })
            .all();
          tagId = tagRow.id;
          tagIdBySlug.set(tagSlug, tagId);
        }
        tx.insert(guideTags).values({ guideId: row.id, tagId }).run();
      }

      for (const commandName of guide.commands) {
        let commandId = commandIdByName.get(commandName);
        if (!commandId) {
          const [cmdRow] = tx
            .insert(commands)
            .values({
              name: commandName,
              shortDescription: COMMAND_DESCRIPTIONS[commandName] ?? null,
            })
            .returning({ id: commands.id })
            .all();
          commandId = cmdRow.id;
          commandIdByName.set(commandName, commandId);
        }
        tx.insert(guideCommands).values({ guideId: row.id, commandId }).run();
      }
    }

    // Second pass for `related`: every guide row must exist first.
    for (const guide of compiledGuides) {
      const guideId = guideIdBySlug.get(guide.slug)!;
      for (const relatedSlug of guide.related) {
        const relatedGuideId = guideIdBySlug.get(relatedSlug);
        if (!relatedGuideId) {
          console.warn(
            `Guide "${guide.slug}" lists related slug "${relatedSlug}" which doesn't exist (yet) — skipping.`,
          );
          continue;
        }
        tx.insert(guideRelated).values({ guideId, relatedGuideId }).run();
      }
    }
  });

  // Rebuild the FTS index from scratch — simplest approach at this content
  // volume (see docs/04-DATA-MODEL.md §2). `guides_fts` is a standalone FTS5
  // table (see scripts/migrate.ts), so a blanket delete is always safe.
  sqlite.exec(`DELETE FROM guides_fts;`);
  sqlite.exec(`
    INSERT INTO guides_fts (guide_id, title, summary, excerpt)
    SELECT id, title, summary, excerpt FROM guides;
  `);

  console.log(`Synced ${compiledGuides.length} guide(s) into data/app.db.`);
}

run();
