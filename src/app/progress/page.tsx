import { Suspense } from "react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bookmarks, categories, guides, progress } from "@/db/schema";
import { LOCAL_USER_ID } from "@/db/local-user";

export const instant = false;

export default function ProgressPage() {
  return (
    <div className="paper-sheet mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold">Your Progress</h1>
      <Suspense fallback={<ProgressSkeleton />}>
        <ProgressBody />
      </Suspense>
    </div>
  );
}

async function ProgressBody() {
  const [readGuides, bookmarkedGuides, totalGuides] = await Promise.all([
    db
      .select({
        slug: guides.slug,
        title: guides.title,
        categoryTitle: categories.title,
      })
      .from(progress)
      .innerJoin(guides, eq(progress.guideId, guides.id))
      .innerJoin(categories, eq(guides.categoryId, categories.id))
      .where(eq(progress.userId, LOCAL_USER_ID)),
    db
      .select({
        slug: guides.slug,
        title: guides.title,
        categoryTitle: categories.title,
      })
      .from(bookmarks)
      .innerJoin(guides, eq(bookmarks.guideId, guides.id))
      .innerJoin(categories, eq(guides.categoryId, categories.id))
      .where(eq(bookmarks.userId, LOCAL_USER_ID)),
    db
      .select({ slug: guides.slug })
      .from(guides)
      .where(eq(guides.status, "published")),
  ]);

  return (
    <>
      <p className="mt-2 text-muted-foreground">
        {readGuides.length} of {totalGuides.length} guides read.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Bookmarked</h2>
        <GuideLinkList
          guides={bookmarkedGuides}
          empty="Nothing bookmarked yet — look for the Bookmark button on any guide."
        />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Read</h2>
        <GuideLinkList
          guides={readGuides}
          empty="Nothing marked as read yet."
        />
      </section>
    </>
  );
}

function GuideLinkList({
  guides,
  empty,
}: {
  guides: { slug: string; title: string; categoryTitle: string }[];
  empty: string;
}) {
  if (guides.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="mt-4 divide-y rounded-lg border">
      {guides.map((guide) => (
        <li key={guide.slug}>
          <Link
            href={`/guides/${guide.slug}`}
            className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-muted"
          >
            <span className="font-medium">{guide.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {guide.categoryTitle}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ProgressSkeleton() {
  return (
    <div className="mt-8 space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-accent/60" />
      ))}
    </div>
  );
}
