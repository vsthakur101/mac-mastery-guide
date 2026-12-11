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
import { renderMDXBlocks } from "@/components/mdx/mdx-content";
import { GuideActions } from "@/components/site/guide-actions";
import { BookReader } from "@/components/book/book-reader";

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

  const [related, syllabus] = await Promise.all([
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
      .select({ slug: guidesTable.slug })
      .from(guidesTable)
      .innerJoin(categories, eq(guidesTable.categoryId, categories.id))
      .where(eq(guidesTable.status, "published"))
      .orderBy(asc(categories.order), asc(guidesTable.order)),
  ]);

  const at = syllabus.findIndex((g) => g.slug === slug);
  const contents = "/?view=contents";
  const previousHref = at > 0 ? `/guides/${syllabus[at - 1].slug}` : contents;
  const nextHref = at >= 0 && at < syllabus.length - 1 ? `/guides/${syllabus[at + 1].slug}` : contents;

  const body = renderMDXBlocks(compiled.code);
  const blocks = [
    <header key="title">
      <p className="eyebrow">
        {String(row.order).padStart(2, "0")} /{" "}
        <Link href={`/modules/${row.categorySlug}`}>{row.categoryTitle}</Link>
      </p>
      <h1>{row.title}</h1>
      <p className="font-sans text-sm text-muted-foreground">
        {row.difficulty} · {row.readingTimeMinutes} min read
      </p>
    </header>,
    ...body.blocks,
  ];
  const kinds = ["heading" as const, ...body.kinds];

  if (related.length > 0) {
    blocks.push(
      <aside key="related" className="border-t pt-4">
        <h2>See also</h2>
        <ul>
          {related.map((guide) => (
            <li key={guide.slug}>
              <Link href={`/guides/${guide.slug}`}>{guide.title}</Link>
              <span className="block text-sm text-muted-foreground">{guide.summary}</span>
            </li>
          ))}
        </ul>
      </aside>,
    );
    kinds.push("block");
  }

  return (
    <BookReader
      key={slug}
      slug={slug}
      chapter={row.order}
      blocks={blocks}
      kinds={kinds}
      previousHref={previousHref}
      nextHref={nextHref}
      heading={
        <div className="book-bar print-hidden">
          <Link href={contents} className="book-button">
            Contents
          </Link>
          <GuideActions
            slug={slug}
            bookmarked={row.bookmarked != null}
            read={row.readStatus === "read"}
          />
        </div>
      }
    />
  );
}

function GuideSkeleton() {
  return <div className="book-stage" aria-busy="true" />;
}
