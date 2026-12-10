import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { categories, guides as guidesTable } from "@/db/schema";
import { guides as compiledGuides } from "../../../../.velite";
import { MDXContent } from "@/components/mdx/mdx-content";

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
      title: guidesTable.title,
      difficulty: guidesTable.difficulty,
      readingTimeMinutes: guidesTable.readingTimeMinutes,
      categoryTitle: categories.title,
      categorySlug: categories.slug,
    })
    .from(guidesTable)
    .innerJoin(categories, eq(guidesTable.categoryId, categories.id))
    .where(eq(guidesTable.slug, slug));

  if (!row) notFound();

  return (
    <article className="prose dark:prose-invert mx-auto max-w-3xl px-6 py-10">
      <p className="text-sm font-medium text-muted-foreground uppercase">
        {row.categoryTitle}
      </p>
      <h1>{row.title}</h1>
      <p className="text-sm text-muted-foreground">
        {row.difficulty} · {row.readingTimeMinutes} min read
      </p>
      <MDXContent code={compiled.code} />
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
