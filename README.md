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

Phases 0–2 done: the Velite → SQLite content pipeline works end to end, and
the full interactive component library from
[docs/05-COMPONENT-SPEC.md](docs/05-COMPONENT-SPEC.md) is built — animated
`Terminal`, `Mermaid`, `PermissionBits`, `FileTreeAnimated`, `CommandRef`,
`Explain`/`Bit`, `Callout`/`Pitfall`. Visit `/dev/components` (not in the
nav) to see every component with sample data. After editing content, resync
with:

```bash
npm run sync-content
```

See [docs/03-ROADMAP.md](docs/03-ROADMAP.md) for Phase 3 (search, command reference index, bookmarks/progress) next.
