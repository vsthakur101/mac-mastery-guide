# Roadmap — Phases & Steps

Each phase has a concrete "done" definition. Build in order; don't start Phase 2 content work until Phase 1's pipeline actually renders one real end-to-end guide.

## Phase 0 — Project Setup

**Goal:** an empty but correctly-configured repo.

1. `npx create-next-app@latest` — TypeScript, App Router, Tailwind, ESLint, `src/` directory.
2. Init git, set up `.gitignore` (include `data/*.db`, `data/*.db-journal` — the SQLite file is generated, not committed; commit a `data/.gitkeep` instead).
3. Install core deps: `velite`, `better-sqlite3`, `drizzle-orm`, `drizzle-kit`, `mermaid`, `motion` (Framer Motion), `shiki`, shadcn/ui CLI + Tailwind v4 setup.
4. Configure `tsconfig.json` paths (`@/*`), ESLint/Prettier rules.
5. Decide and record final project name, repo visibility (local-only vs pushed to GitHub), and Node version (`.nvmrc`).

**Done when:** `pnpm dev` serves the stock Next.js starter page with Tailwind working.

## Phase 1 — Content Pipeline + Minimal Shell

**Goal:** one real guide, written in MDX, flows all the way through: file → Velite validation → SQLite sync → rendered page with working nav.

1. Define the Velite config (`velite.config.ts`) and the Zod frontmatter schema (title, slug, category, tags, difficulty, commands, summary, order) — this schema **is** the content contract; write it carefully once (full field list lives in [04-DATA-MODEL.md](04-DATA-MODEL.md)).
2. Create `content/guides/` directory structure mirroring the Module taxonomy from [02-CONTENT-OUTLINE.md](02-CONTENT-OUTLINE.md).
3. Write exactly **one** real guide end to end (suggest: "File permissions deep dive," #16 — it exercises prose, a code block, and one interactive component) to prove the pipeline, not a lorem-ipsum stub.
4. Set up the SQLite schema via `drizzle-kit generate` + `drizzle-kit migrate`; write the `sync-content` script that reads Velite's output JSON and upserts rows into `guides`, `categories`, `tags`, `guide_tags`, and the `commands`/`guide_commands` join.
5. Build the base layout: sidebar nav (grouped by module/category, pulled from SQLite), header, dark/light theme toggle, MDX article renderer wired to the custom component map (even if most components are stubs at this point).
6. Build the guide route (`app/guides/[slug]/page.tsx`) rendering that one real guide with working syntax highlighting (Shiki).

**Done when:** running `pnpm sync-content && pnpm dev` and visiting `/guides/file-permissions-deep-dive` shows a correctly styled article, and the sidebar nav is generated from the database, not hardcoded.

## Phase 2 — The Interactive Component Library

**Goal:** every component type described in [05-COMPONENT-SPEC.md](05-COMPONENT-SPEC.md) exists, is documented with its own usage example, and is used at least once in a real guide.

1. `<Terminal>` — scripted command/output replay with typing animation and step mode.
2. `<Mermaid>` wrapper — client-rendered Mermaid blocks usable directly from MDX fenced code blocks, dark/light themed.
3. `<FileTreeAnimated>` — an animated directory tree that can highlight/expand/collapse to match prose narration.
4. `<PermissionBits>` — the interactive `rwx`/octal visualizer.
5. `<Explain>` / `<Callout>` / `<Pitfall>` — prose-annotation components (tip, warning, "common mistake") with consistent styling.
6. `<CommandRef inline>` — an inline link component that looks up a command name against the `commands` table and renders a hoverable tooltip + link to its reference entry.
7. Build a single **"component showcase" page** (`/dev/components`, not linked in nav, dev-only) exercising every component with sample data — this becomes the regression check whenever a component changes.

**Done when:** the showcase page renders all components correctly, and the one real guide from Phase 1 is updated to use at least 3 of them.

## Phase 3 — Site-Wide Features

**Goal:** the features that only make sense once more than one guide exists.

1. **Search**: FTS5 virtual table + `/api/search` route + a ⌘K command-palette UI (client component, debounced query).
2. **Command Reference index**: `/commands` listing page and `/commands/[name]` detail page aggregating every guide that mentions a given command (populated from the `guide_commands` join).
3. **Category/module landing pages**: `/modules/[slug]` listing all guides in a module in order, with progress indicators.
4. **Bookmarks & "mark as read" progress**: simple local user-state table, no auth (single local user row), toggle buttons on guide pages, a `/progress` dashboard page.
5. **Related guides**: a "see also" block at the bottom of each guide, computed from shared tags/commands (simple scoring query, no ML needed).
6. **Breadcrumbs + previous/next-in-module navigation** on every guide page.

**Done when:** with 3–4 real guides in place, search finds them, the command reference correctly lists which guides mention `chmod`, and marking a guide as read persists across a page reload.

## Phase 4 — Polish & Visual Identity

**Goal:** the app looks and feels like a cohesive, well-crafted reference book, not a Next.js starter with markdown dumped in.

1. Visual design pass: typography scale, color system (light/dark), spacing — macOS-inspired but original, not a System Settings clone.
2. Homepage: a real landing page (not just a redirect to the first guide) introducing the project, surfacing "start here" (Module 0) and a few featured guides.
3. Responsive/mobile pass — sidebar collapses, terminal/diagram components reflow sensibly on narrow screens.
4. Accessibility pass: keyboard navigation for the command palette, proper heading hierarchy, color contrast check, `prefers-reduced-motion` respected by all Framer Motion animations.
5. Print/PDF-friendly stylesheet for guides (many users will want to print a reference page).
6. Performance pass: verify Server Components are doing the heavy lifting, client bundle stays lean (Mermaid/Framer Motion are the heaviest deps — confirm they're code-split per-guide, not in the global bundle).

**Done when:** a cold run through 5 guides on both desktop and mobile, light and dark, feels finished — no unstyled fallback states, no layout jumps.

## Phase 5 — Content Authoring at Scale

**Goal:** go from "the pipeline works" to "the book is actually useful," working through the backlog in [02-CONTENT-OUTLINE.md](02-CONTENT-OUTLINE.md).

1. Ship **Module 0 (Orientation) + Module 1 (Shell & Terminal)** in full first — these are the guides a newcomer needs before anything else, and they're the cheapest to write (least diagram-heavy).
2. Then **Module 2 (Filesystem)** — highest payoff for "deep dive" promise, and where most of the custom interactive components (permission bits, animated file tree) get real use.
3. Then work outward through Modules 3–8 in roughly the order listed, pulling forward any guide a reader is likely to search for early (networking and security troubleshooting guides tend to be in-demand — consider promoting a few Module 9 troubleshooting playbooks earlier if real usage shows people want them).
4. Adopt a **per-guide authoring checklist** (write it once, reuse for all 82): draft prose → identify which interactive components apply → write/verify every command actually works as shown on a real Mac → add related-guides/tags → review against the frontmatter schema → sync and proofread rendered output.
5. Periodically revisit the Command Reference (`/commands`) to spot commands mentioned in passing across many guides that deserve their own dedicated deep-dive guide.

**Done when:** all 82 guides from the outline exist and pass the authoring checklist — or, more realistically, treat this phase as ongoing and revisit the "done" bar after the first ~20 guides ship.

## Phase 6 — Deployment & Maintenance

**Goal:** the app is reachable the way you actually want to use it, and stays correct as macOS itself changes.

1. Pick the deployment target: local-only (`pnpm build && pnpm start`, bookmarked at `localhost:3000`) vs. always-on (small VPS/container or a Mac mini on the home network) — architecture already assumes a persistent Node process, see [01-ARCHITECTURE.md](01-ARCHITECTURE.md) §1/§3.
2. If deploying beyond local: Dockerfile, backup strategy for `data/app.db` (it holds bookmarks/progress — content itself is safe in git), basic uptime/monitoring if it's a personal server.
3. Set a review cadence (e.g. after each annual macOS release) to revisit guides whose commands/behavior may have changed (SIP, TCC, and System Settings internals are the most likely to drift between macOS versions) — track this as a "needs-review" flag per guide rather than a one-time task.
4. Decide whether to open-source it — content this thorough has value beyond one user; not required for v1 but worth a conscious yes/no rather than defaulting into either.

**Done when:** you have a stable URL/bookmark you actually use, and a lightweight process for keeping content accurate across macOS versions.
