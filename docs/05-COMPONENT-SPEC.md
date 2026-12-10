# Interactive Component Spec

The whole "deep dive with animation, illustration, and diagrams" promise comes from a **small, fixed set of reusable MDX components**, not bespoke art per guide. Every guide is built out of these. Build each once in Phase 2, document it on the `/dev/components` showcase page, then reuse everywhere.

## `<Terminal>`

**Purpose:** show a believable command/output sequence without a real shell.

**Props (sketch):**
```tsx
<Terminal
  prompt="alice@macbook ~ %"
  steps={[
    { command: "ls -l script.sh", output: "-rw-r--r--  1 alice  staff  220 Nov 3 10:02 script.sh" },
    { command: "chmod 755 script.sh", output: "" },
    { command: "ls -l script.sh", output: "-rwxr-xr-x  1 alice  staff  220 Nov 3 10:02 script.sh" },
  ]}
  mode="step"          // "step" = click-through, "autoplay" = types on scroll-into-view
  copyable               // adds a copy-to-clipboard button per real command
/>
```
**Behavior:** typing-animation via Framer Motion (character reveal), blinking cursor, each `step` advances on click or autoplay. Respects `prefers-reduced-motion` by skipping straight to the final state. Never executes anything — purely scripted content the guide author writes and verifies by hand on a real Mac.

## `<Mermaid>`

**Purpose:** standard diagrams authored as text (flowcharts, sequence diagrams, trees) directly in MDX.

**Usage:** a fenced ` ```mermaid ` code block is automatically routed to this component by the MDX component map; no explicit tag needed in guide files. Renders client-side, themed to match light/dark mode, with pan/zoom for large diagrams (boot sequence, kernel layer cake).

## `<FileTreeAnimated>`

**Purpose:** show a directory structure that can expand/collapse or highlight specific nodes in sync with prose, for filesystem-heavy guides.

```tsx
<FileTreeAnimated
  root="/Users/alice"
  tree={[
    { name: "Library", type: "dir", children: [
      { name: "Containers", type: "dir" },
      { name: "Preferences", type: "dir" },
    ]},
    { name: "Desktop", type: "dir" },
  ]}
  highlight={["Library/Containers"]}
  expandedByDefault={["Library"]}
/>
```
**Behavior:** static tree data authored per-guide (not a live scan of any real disk) via the `tree` prop; Framer Motion handles expand/collapse. `root` is just the display label at the top — it was the spec's only prop in the original sketch, which had no way to describe actual structure; `tree`/paths-in-`highlight`/`expandedByDefault` were finalized during Phase 2's build. Highlighted nodes get a persistent accent style rather than a one-shot pulse (simpler, and doesn't fight `prefers-reduced-motion`).

## `<PermissionBits>`

**Purpose:** the canonical interactive `rwx`/octal visualizer for Module 2's permission guides.

```tsx
<PermissionBits initial="rwxr-xr-x" />
```
**Behavior:** clickable bit grid (owner/group/other × r/w/x), live-updates the resulting octal number and the equivalent `chmod` command as the user toggles bits.

## `<Explain>`, `<Callout>`, `<Pitfall>`

**Purpose:** consistent prose-annotation styling, so "common mistake" boxes look the same across all 82 guides instead of ad hoc blockquotes.

```tsx
<Callout type="tip">...</Callout>
<Pitfall>People often run `chmod 777` to "fix" a permission error — this guide explains why that's almost always wrong.</Pitfall>
```

## `<CommandRef>`

**Purpose:** inline, hoverable link from prose to the Command Reference.

```tsx
Running <CommandRef name="lsof" /> shows every open file handle for a process.
```
**Behavior:** looks up `name` against the `commands` table (via a server-provided lookup map, not a client fetch per instance), renders as a styled inline link with a hover tooltip (short description) to `/commands/lsof`.

## `<SyscallDiagram>` (Module 3-specific)

**Purpose:** a specialized diagram for process/kernel guides — shows a horizontal lane diagram (User Space / Kernel / Hardware) with an animated token tracing a syscall's path, for guides like the process lifecycle or Mach ports.

**Behavior:** built on the same primitives as `<FileTreeAnimated>` (SVG + Framer Motion), but lane-based rather than tree-based; kept as its own component because the visual grammar (lanes, not nesting) is genuinely different.

## Build order within Phase 2

1. `<Callout>`/`<Pitfall>`/`<Explain>` first — trivial, unblocks writing real prose immediately.
2. `<Terminal>` — highest-value, used in nearly every guide.
3. `<Mermaid>` wrapper — cheap (mostly configuration), covers most diagram needs immediately.
4. `<CommandRef>` — needs the `commands` table from Phase 1 to exist, but is otherwise simple.
5. `<PermissionBits>` and `<FileTreeAnimated>` — purpose-built, higher effort, needed before Module 2 content starts in earnest.
6. `<SyscallDiagram>` — defer until Module 3 content actually starts; don't build speculatively.

## Non-goals (explicitly out of scope)

- No real sandboxed command execution (no `node-pty`/xterm.js backend) — see [01-ARCHITECTURE.md](01-ARCHITECTURE.md) §11 for why, and revisit only as a deliberate future decision, not an accidental scope creep during Phase 2.
- No per-guide custom illustration work outside this component set — if a guide seems to need something none of these components can express, that's a signal to design a new *reusable* component, not a one-off SVG.
