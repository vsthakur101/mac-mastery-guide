# Architecture & Tech Stack

## 1. Framework

**Next.js 15, App Router, TypeScript.** Server Components for guide pages (fast, SEO-friendly, no client JS needed just to read an article); Client Components only for the interactive pieces (animated terminal, diagram pan/zoom, search box, progress toggles).

Rendered as a standard Node server (not static export, not edge runtime) — see §3 for why: SQLite needs a persistent filesystem and a long-lived process, which rules out serverless/edge deployment targets. Run it with `next start` behind any always-on host (a Mac mini, a small VPS, or a Docker container), or locally via `next dev` since this is first and foremost a personal/local tool.

## 2. Content pipeline: Markdown/MDX + a content-layer tool

**Decision: author content as MDX files in the repo; process them at build time with [Velite](https://velite.js.org/).**

Why MDX over plain Markdown: guides need embedded interactive components (a live-looking terminal, a clickable diagram), not just prose + images. MDX lets a guide file do:

```mdx
### What `chmod 755` actually changes

<Terminal
  command="ls -l script.sh && chmod 755 script.sh && ls -l script.sh"
  output={["-rw-r--r--  1 alice  staff  220 ...", "-rwxr-xr-x  1 alice  staff  220 ..."]}
/>

<Explain of="755">
  <Bit position="owner" value="rwx" meaning="read, write, execute" />
  <Bit position="group" value="r-x" meaning="read, execute" />
  <Bit position="other" value="r-x" meaning="read, execute" />
</Explain>
```

Why Velite over the alternatives:
- **Contentlayer** is unmaintained (archived) — ruled out.
- **next-mdx-remote** compiles MDX at request time with no validation layer; fine for a handful of pages, painful once there are 150+ guides needing consistent frontmatter (category, difficulty, tags, related commands).
- **Fumadocs** is a complete, opinionated docs framework (content source + search + UI) built for exactly this kind of site and is worth evaluating directly as a foundation in Phase 1 — but this plan defaults to the lower-level Velite + hand-built UI path so the SQLite layer and the custom visual components stay first-class, not bolted onto someone else's framework. Revisit Fumadocs if Phase 1 shows the hand-built shell is eating too much time.
- **Velite** validates every MDX file's frontmatter against a Zod schema at build time (a guide with a typo'd category fails the build, not silently renders wrong), and emits both the compiled MDX *and* clean JSON metadata for every file — which is exactly the shape we sync into SQLite.

## 3. Database: SQLite

**Driver: `better-sqlite3`. Query layer: Drizzle ORM. Migrations: `drizzle-kit`.**

- `better-sqlite3` is synchronous and in-process — no connection pool, no network hop, ideal for a single-writer local app and the fastest of the Node SQLite drivers.
- Drizzle gives typed queries and schema-as-code without an opaque query engine (Prisma's binary engine is unnecessary weight for a local SQLite file).
- A native addon like `better-sqlite3` needs a persistent filesystem and a normal Node process — confirms the "no edge/serverless" decision in §1.

**What actually lives in SQLite** (see [04-DATA-MODEL.md](04-DATA-MODEL.md) for full schema):
- Synced *metadata* about every guide (title, slug, category, tags, difficulty, commands covered) — the content/prose itself stays in the MDX files, SQLite is the index, not the source of truth.
- Full-text search index (SQLite FTS5) over titles, summaries, and command names.
- A structured **command reference** table (one row per Unix/macOS command, e.g. `chmod`, `launchctl`, `dscl`) so commands can be looked up and cross-linked independent of which guide mentions them.
- User-local state: bookmarks, "marked as read" progress, personal notes — this is a single-user local tool, so no auth system is needed, just a `users` table with one row reserved for future multi-profile use.

Content stays the source of truth; the DB is rebuilt from content on every build (`pnpm sync-content`), so it's always safe to delete `data/app.db` and regenerate it.

## 4. Diagrams

Two tiers, used for different jobs:

1. **Mermaid** (via `mermaid` npm package, rendered client-side into SVG) for anything that's naturally a graph: process trees, boot sequence, directory hierarchy, network packet flow, the XNU kernel's layered architecture. Fast to author directly in MDX as a fenced ` ```mermaid ` block.
2. **Hand-built SVG/React diagram components** for anything Mermaid can't express well or that needs to be *interactive* (e.g., a permission-bits visualizer where clicking a bit flips it and shows the resulting `chmod` number, or a memory-map diagram with hoverable regions). These live as a small fixed component library (see [05-COMPONENT-SPEC.md](05-COMPONENT-SPEC.md)) so new guides reuse them instead of each guide getting a bespoke illustration.

## 5. Animation

**Framer Motion (`motion` package)** for all UI animation: the typed-out terminal effect, a filesystem tree that animates as you `cd`/`mkdir` through it, step-through "process lifecycle" sequences, diagram elements that highlight in sequence as prose explains them. Framer Motion over Lottie because every animation here is *data-driven from the guide's own content* (type this command → see this directory change) rather than a fixed pre-rendered clip; Lottie is kept as a fallback only for genuinely illustrative/decorative pieces (e.g. a hero animation on the homepage) if hand-animating in Framer Motion is overkill for those.

## 6. "Live-looking" terminal component

Not a real shell (no sandboxed command execution — that's a security and scope rabbit hole for what is fundamentally a content site). Instead, a `<Terminal>` component that:
- Takes an authored `command` + `output` (or a scripted sequence of command/output pairs) and types/replays it with a believable cursor-blink/typing animation.
- Supports a "step" mode for multi-command walkthroughs (click "next" to run the next line), so a guide can narrate a 5-step process (e.g., `diskutil list` → `diskutil info disk1` → ...) one step at a time alongside prose.
- Optionally supports **"try it yourself"** copy-to-clipboard of the real command, since the user is meant to actually run these on their own Mac — the point is teaching real commands, not sandboxing them.

## 7. Search

SQLite FTS5 virtual table over guide titles/summaries/body-text-excerpt and command names, queried server-side; a simple `/search?q=` route backs a command-palette-style (⌘K) search UI. No external search service (Algolia/Meilisearch) needed at this scale (low hundreds of documents, single user) — revisit only if content volume or multi-user usage grows far beyond plan.

## 8. Code highlighting

**Shiki** (same highlighter VS Code uses) for all code/command blocks — accurate bash/zsh/plist/JSON highlighting, themeable to match the site's dark/light mode.

## 9. Styling / UI

**Tailwind CSS v4 + shadcn/ui** for layout, nav, sidebar, cards, and the search palette — gives a fast, consistent "documentation site" look without hand-building every primitive, while staying easy to theme (macOS-inspired light/dark, SF-Pro-adjacent type stack).

## 10. Stack summary table

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router, TS) | Server Components for content, client islands for interactivity |
| Content format | MDX | needs embedded interactive components, not just prose |
| Content layer | Velite | schema-validated frontmatter, build-time metadata export, actively maintained |
| Database | SQLite (`better-sqlite3` + Drizzle) | local-first, zero-ops, synchronous, typed queries |
| Diagrams | Mermaid + custom SVG/React components | Mermaid for standard graphs, custom for interactive ones |
| Animation | Framer Motion | content-driven step animations, not pre-rendered clips |
| Terminal demo | custom `<Terminal>` component | authored, replayable, not a real sandboxed shell |
| Search | SQLite FTS5 | sufficient at this scale, zero extra infra |
| Code highlighting | Shiki | accurate, theme-matched |
| Styling | Tailwind v4 + shadcn/ui | fast, consistent, themeable |
| Deployment target | long-lived Node process (local, Mac mini, or small VPS/container) | SQLite + `better-sqlite3` need a persistent filesystem, rules out edge/serverless |

## 11. Open decisions to revisit mid-build

- Whether to adopt Fumadocs wholesale instead of hand-building the shell (re-evaluate after Phase 1).
- Whether command "try it yourself" execution should ever extend to an actual sandboxed PTY (e.g. via `node-pty` + xterm.js) for a handful of safe, read-only commands — explicitly out of scope for v1, noted here so it isn't forgotten.

## 12. Next.js 16 specifics: Cache Components

The scaffold generated by `create-next-app` for this project ships with `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts` (Next.js 16's stabilized Partial Prerendering model — this is current for Next.js 16, not Next.js 15 as originally assumed when this plan was drafted). Two consequences for Phase 1+:

- Data fetching (including SQLite reads via Drizzle in a Server Component) is **dynamic by default**. Nothing needs a `"use cache"` directive just to work — but any dynamic read that isn't wrapped in a `<Suspense>` boundary will fail the build, because Next.js needs to know what static shell to prerender around it. Every guide/category/search page that queries SQLite directly in the page component should wrap that query in its own small Server Component with a `<Suspense fallback=...>` around it, rather than awaiting the query at the top of `page.tsx`.
- Add `"use cache"` (with `cacheLife`/`cacheTag` as needed) deliberately where it earns something — e.g. the compiled MDX body of a `published` guide rarely changes between edits, so caching the guide-render step and tagging it by slug (invalidate via `revalidateTag` from the `sync-content` script) is a reasonable optimization to add once Phase 3 search/related-guides are in place, not something to reach for by default in Phase 1.
- `cacheComponents` requires the Node.js runtime (no edge/`runtime: 'edge'` route segments) — already consistent with the §1/§3 decision to run this as a long-lived Node process for `better-sqlite3`.
- Cache Components also brings **"instant navigation" validation** (dev-only, on by default for every page/layout): it warns in the dev overlay whenever a route's static shell — everything outside its own `<Suspense>` — is empty, since that means a link to it can never render instantly. A guide page's shell genuinely *is* empty (nothing to show before the DB lookup resolves which guide it is), so `app/guides/[slug]/page.tsx` opts out with `export const instant = false`. Reach for the same export on any other route whose entire body is one big dynamic read, rather than treating the warning as a bug to work around.
