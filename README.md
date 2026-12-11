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

Phases 0–4 done. On top of the content pipeline, component library, search,
command reference, and bookmarks/progress from earlier phases, Phase 4
added:

- **Visual identity** — an indigo accent (not macOS's own system blue) and a Fraunces serif for headings, paired with Geist Sans/Mono.
- **A real homepage** — hero, a data-driven "start here" (whichever module actually has guides yet), and a catalog of every published guide.
- **Mobile** — a slide-in nav drawer below `md` (the sidebar is otherwise unreachable on a phone), responsive header, components that already reflowed correctly.
- **Accessibility** — the ⌘K command palette is now fully keyboard-operable (arrow keys + Enter, proper combobox/listbox ARIA); all Framer Motion animations already respected `prefers-reduced-motion`.
- **Print stylesheet** — guide pages print cleanly: chrome and action buttons hidden, colors forced to light mode regardless of the active theme.
- **A real bug fix**: `npm run sync-content` used to wipe and reinsert every guide with fresh ids on each run, which broke (or outright failed, via a `FOREIGN KEY` error) any existing bookmark/progress data. It now upserts by natural key (slug/name) so ids stay stable — see `docs/04-DATA-MODEL.md`.

**Phase 5 (content authoring) is underway.** Modules 0–8 (Orientation, The
Shell & Terminal, The Filesystem, Processes, Memory & the Kernel, Networking,
Security & Privacy, System Configuration, Developer Tooling, and Automation &
Scripting) are complete: 76 guides, each with an animated step-through diagram.
6 guides remain in Module 9 (see
[docs/02-CONTENT-OUTLINE.md](docs/02-CONTENT-OUTLINE.md)).

Visit `/dev/components` (not in the nav) to see every MDX component with
sample data. After editing content, resync with:

```bash
npm run sync-content
```
