import Link from "next/link";

// Placeholder homepage — the real landing page is Phase 4
// (docs/03-ROADMAP.md). For now this just gets out of the way of the
// content and sidebar nav.
export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        macOS Mastery Guide
      </h1>
      <p className="mt-3 text-muted-foreground">
        A deep dive into macOS commands, the filesystem, and how the OS
        works internally. Pick a guide from the sidebar, or start here:
      </p>
      <Link
        href="/guides/file-permissions-deep-dive"
        className="mt-6 inline-block rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
      >
        File Permissions Deep Dive →
      </Link>
    </div>
  );
}
