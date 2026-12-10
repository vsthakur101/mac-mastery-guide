# macOS Mastery Guide — Project Plan

A self-hosted, interactive "guide book" web app that teaches macOS from the command line down to the kernel: every command, the filesystem, process model, networking, security, and configuration — each topic as a deep-dive article with working examples, diagrams, and small animations/illustrations of *what actually happens* when you run a command.

This folder is the planning workspace. It contains no code yet — it's the blueprint you (or a future coding session) will build from.

## How to read this folder

Read in this order:

1. **[01-ARCHITECTURE.md](01-ARCHITECTURE.md)** — the tech stack and why: Next.js, the content pipeline (Markdown/MDX), SQLite, diagram/animation tooling, search.
2. **[02-CONTENT-OUTLINE.md](02-CONTENT-OUTLINE.md)** — the actual syllabus. Every module, chapter, and guide this project should eventually contain, with the specific commands/topics each one covers.
3. **[03-ROADMAP.md](03-ROADMAP.md)** — the build plan: phases, steps, and what "done" looks like for each phase, in build order.
4. **[04-DATA-MODEL.md](04-DATA-MODEL.md)** — the SQLite schema and the Markdown frontmatter contract that ties content files to the database.
5. **[05-COMPONENT-SPEC.md](05-COMPONENT-SPEC.md)** — the specific interactive building blocks guides are made of (live terminal, animated filesystem tree, syscall/process diagrams, etc.) and how each is authored once and reused everywhere.

## One-paragraph concept

Content lives as Markdown/MDX files in the repo (one file per guide), organized by module. A build-time pipeline (Velite) reads every guide, validates its frontmatter against a schema, and syncs the *metadata* (title, category, tags, difficulty, related commands, search text) into a local SQLite database. The Next.js app renders guides from the parsed MDX at request time, but all cross-cutting features — search, "commands reference" lookups, related-guide suggestions, bookmarks/progress, tag browsing — are backed by SQLite queries, not by re-scanning files. Guides are written once using a small fixed set of custom MDX components (`<Terminal>`, `<DiagramSyscall>`, `<FileTreeAnimated>`, `<Explain>`, etc.) so every deep dive has the same visual language instead of one-off illustrations per page.

## Status

Planning only — no code written yet. Next action: Phase 0 in [03-ROADMAP.md](03-ROADMAP.md).
