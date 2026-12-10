import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  bookmarks,
  categories,
  guideRelated,
  guides as guidesTable,
  progress,
} from "@/db/schema";
import { LOCAL_USER_ID } from "@/db/local-user";
import { guides as compiledGuides } from "../../../../.velite";
import { MDXContent } from "@/components/mdx/mdx-content";
import { GuideActions } from "@/components/site/guide-actions";

export function generateStaticParams() {
  return compiledGuides
    .filter((g) => g.status === "published")
    .map((g) => ({ slug: g.slug }));
}

// This page's static shell (everything outside the Suspense boundary) is
// deliberately empty — there's nothing meaningful to show before we know
// which guide was requested. Opt out of Next 16's "instant navigation"
// shell validation for that reason rather than fighting it; the
// <Suspense fallback> below still gives a real loading state.
export const instant = false;

export default function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<GuideSkeleton />}>
      <GuideBody params={params} />
    </Suspense>
  );
}

// Split into its own async component, and `params` awaited inside it, so
// the dynamic read (both the route param and the DB query) stays entirely
// inside the Suspense boundary — see docs/01-ARCHITECTURE.md §12 (Cache
// Components). Awaiting `params` in the page component itself, before the
// boundary, is what Next.js warns about.
async function GuideBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const compiled = compiledGuides.find((g) => g.slug === slug);
  if (!compiled) notFound();

  const [row] = await db
    .select({
      id: guidesTable.id,
      title: guidesTable.title,
      order: guidesTable.order,
      difficulty: guidesTable.difficulty,
      readingTimeMinutes: guidesTable.readingTimeMinutes,
      categoryId: guidesTable.categoryId,
      categoryTitle: categories.title,
      categorySlug: categories.slug,
      bookmarked: bookmarks.userId,
      readStatus: progress.status,
    })
    .from(guidesTable)
    .innerJoin(categories, eq(guidesTable.categoryId, categories.id))
    .leftJoin(
      bookmarks,
      and(
        eq(bookmarks.guideId, guidesTable.id),
        eq(bookmarks.userId, LOCAL_USER_ID),
      ),
    )
    .leftJoin(
      progress,
      and(
        eq(progress.guideId, guidesTable.id),
        eq(progress.userId, LOCAL_USER_ID),
      ),
    )
    .where(eq(guidesTable.slug, slug));

  if (!row) notFound();

  const [related, moduleGuides] = await Promise.all([
    db
      .select({
        slug: guidesTable.slug,
        title: guidesTable.title,
        summary: guidesTable.summary,
      })
      .from(guideRelated)
      .innerJoin(guidesTable, eq(guideRelated.relatedGuideId, guidesTable.id))
      .where(eq(guideRelated.guideId, row.id)),
    db
      .select({ slug: guidesTable.slug, title: guidesTable.title })
      .from(guidesTable)
      .where(eq(guidesTable.categoryId, row.categoryId))
      .orderBy(asc(guidesTable.order)),
  ]);

  const indexInModule = moduleGuides.findIndex((g) => g.slug === slug);
  const prevGuide = indexInModule > 0 ? moduleGuides[indexInModule - 1] : null;
  const nextGuide =
    indexInModule >= 0 && indexInModule < moduleGuides.length - 1
      ? moduleGuides[indexInModule + 1]
      : null;

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <nav className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        {" / "}
        <Link
          href={`/modules/${row.categorySlug}`}
          className="hover:text-foreground"
        >
          {row.categoryTitle}
        </Link>
        {" / "}
        <span>{row.title}</span>
      </nav>

      <div className="prose dark:prose-invert mt-4 max-w-none">
        <h1>{row.title}</h1>
        <p className="text-sm text-muted-foreground">
          {row.difficulty} · {row.readingTimeMinutes} min read
        </p>
      </div>

      <div className="print-hidden mt-4">
        <GuideActions
          slug={slug}
          bookmarked={row.bookmarked != null}
          read={row.readStatus === "read"}
        />
      </div>

      <div className="prose dark:prose-invert mt-6 max-w-none">
        <MDXContent code={compiled.code} />
      </div>

      {related.length > 0 && (
        <div className="mt-10 border-t pt-6">
          <h2 className="text-lg font-semibold">See also</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {related.map((guide) => (
              <li key={guide.slug}>
                <Link
                  href={`/guides/${guide.slug}`}
                  className="block rounded-lg border px-4 py-3 hover:bg-muted"
                >
                  <div className="font-medium">{guide.title}</div>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                    {guide.summary}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(prevGuide || nextGuide) && (
        <div className="print-hidden mt-8 flex items-center justify-between gap-4 border-t pt-6 text-sm">
          {prevGuide ? (
            <Link
              href={`/guides/${prevGuide.slug}`}
              className="min-w-0 hover:text-foreground"
            >
              <div className="text-xs text-muted-foreground">← Previous</div>
              <div className="truncate font-medium">{prevGuide.title}</div>
            </Link>
          ) : (
            <span />
          )}
          {nextGuide && (
            <Link
              href={`/guides/${nextGuide.slug}`}
              className="min-w-0 text-right hover:text-foreground"
            >
              <div className="text-xs text-muted-foreground">Next →</div>
              <div className="truncate font-medium">{nextGuide.title}</div>
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

function GuideSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-6 py-10">
      <div className="h-4 w-24 animate-pulse rounded bg-accent" />
      <div className="h-8 w-2/3 animate-pulse rounded bg-accent" />
      <div className="h-4 w-full animate-pulse rounded bg-accent/60" />
      <div className="h-4 w-full animate-pulse rounded bg-accent/60" />
    </div>
  );
}
