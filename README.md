# macOS Mastery Guide

A self-hosted, interactive "guide book" web app that teaches macOS from the command line down to the kernel — every command, the filesystem, process model, networking, security, and configuration — each topic as a deep-dive article with working examples, diagrams, and animations of *what actually happens* when you run a command.

Built with Next.js (App Router) + MDX content, synced into a local SQLite database for search, cross-referenced commands, and progress tracking.

## Planning

Read [docs/README.md](docs/README.md) first — it indexes the full plan:

- [docs/01-ARCHITECTURE.md](docs/01-ARCHITECTURE.md) — stack and why
- [docs/02-CONTENT-OUTLINE.md](docs/02-CONTENT-OUTLINE.md) — the 82-guide syllabus
- [docs/03-ROADMAP.md](docs/03-ROADMAP.md) — build phases
- [docs/04-DATA-MODEL.md](docs/04-DATA-MODEL.md) — frontmatter + SQLite schema
- [docs/05-COMPONENT-SPEC.md](docs/05-COMPONENT-SPEC.md) — the reusable interactive components

## Getting started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Status

Phases 0–3 done. On top of the content pipeline and component library:

- **Search** — ⌘K command palette, backed by a standalone SQLite FTS5 table (`/api/search`).
- **Command Reference** — `/commands` and `/commands/[name]`, aggregating every guide that mentions a command.
- **Module landing pages** — `/modules/[slug]`, listing a module's guides with read-progress indicators.
- **Bookmarks & progress** — per-guide Bookmark / Mark as read buttons (Server Actions), rolled up at `/progress`. Single local user, no auth, per `docs/01-ARCHITECTURE.md`.
- **Related guides, breadcrumbs, prev/next** — on every guide page.

4 real guides now exist (`file-permissions-deep-dive`, `acls-on-macos`,
`extended-attributes-xattr`, `zsh-vs-bash`) to exercise all of the above.
Visit `/dev/components` (not in the nav) to see every MDX component with
sample data. After editing content, resync with:

```bash
npm run sync-content
```

See [docs/03-ROADMAP.md](docs/03-ROADMAP.md) for Phase 4 (polish & visual identity) next.
