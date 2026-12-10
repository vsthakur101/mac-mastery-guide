import { Suspense } from "react";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { categories, guides } from "@/db/schema";

export default function Home() {
  return (
    <div>
      <section className="border-b bg-gradient-to-b from-muted/50 to-background px-6 py-16 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            macOS Mastery Guide
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            A deep dive into macOS commands, the filesystem, and how the
            operating system actually works underneath — one concept at a
            time, with working examples, not just man-page summaries.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="#start-here"
              className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Start reading
            </Link>
            <Link
              href="/commands"
              className="rounded-md border px-5 py-2.5 text-sm font-medium hover:bg-accent"
            >
              Browse the command reference
            </Link>
          </div>
        </div>
      </section>

      <Suspense fallback={<HomeSkeleton />}>
        <HomeBody />
      </Suspense>
    </div>
  );
}

async function HomeBody() {
  const [cats, publishedGuides] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.order)),
    db
      .select()
      .from(guides)
      .where(eq(guides.status, "published"))
      .orderBy(asc(guides.order)),
  ]);

  const guidesByCategory = new Map<number, typeof publishedGuides>();
  for (const guide of publishedGuides) {
    const list = guidesByCategory.get(guide.categoryId) ?? [];
    list.push(guide);
    guidesByCategory.set(guide.categoryId, list);
  }

  // "Start here" is whichever module (in syllabus order) actually has a
  // published guide yet — not hardcoded to Module 0, since content is
  // still being written module by module (docs/03-ROADMAP.md Phase 5).
  const startHereCategory = cats.find(
    (c) => (guidesByCategory.get(c.id)?.length ?? 0) > 0,
  );
  const startHereGuides = startHereCategory
    ? (guidesByCategory.get(startHereCategory.id) ?? [])
    : [];

  return (
    <div id="start-here" className="mx-auto max-w-3xl px-6 py-16">
      {startHereCategory && (
        <section>
          <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
            Start here
          </p>
          <h2 className="mt-1 font-heading text-2xl font-semibold">
            {startHereCategory.title}
          </h2>
          <ul className="mt-6 divide-y rounded-lg border">
            {startHereGuides.map((guide) => (
              <li key={guide.slug}>
                <Link
                  href={`/guides/${guide.slug}`}
                  className="block px-4 py-3 hover:bg-muted"
                >
                  <div className="font-medium">{guide.title}</div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {guide.summary}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="font-heading text-2xl font-semibold">
          All guides so far
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {publishedGuides.length} published — more are being added, module
          by module.
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {publishedGuides.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={`/guides/${guide.slug}`}
                className="block h-full rounded-lg border px-4 py-3 hover:bg-muted"
              >
                <div className="font-medium">{guide.title}</div>
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {guide.summary}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-16">
      <div className="h-4 w-24 animate-pulse rounded bg-accent/60" />
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-accent/60" />
        ))}
      </div>
    </div>
  );
}
