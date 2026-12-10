import { Suspense } from "react";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { BookmarkIcon, CheckIcon } from "lucide-react";
import { db } from "@/db/client";
import { bookmarks, categories, guides, progress } from "@/db/schema";
import { LOCAL_USER_ID } from "@/db/local-user";
import { CoverSpread } from "@/components/book/cover-spread";

export default function Home() {
  return (
    <Suspense fallback={<div className="book-stage" aria-busy="true" />}>
      <HomeBody />
    </Suspense>
  );
}

async function HomeBody() {
  const rows = await db
    .select({
      slug: guides.slug,
      title: guides.title,
      order: guides.order,
      part: categories.title,
      partSlug: categories.slug,
      bookmarked: bookmarks.userId,
      readStatus: progress.status,
    })
    .from(guides)
    .innerJoin(categories, eq(guides.categoryId, categories.id))
    .leftJoin(bookmarks, and(eq(bookmarks.guideId, guides.id), eq(bookmarks.userId, LOCAL_USER_ID)))
    .leftJoin(progress, and(eq(progress.guideId, guides.id), eq(progress.userId, LOCAL_USER_ID)))
    .where(eq(guides.status, "published"))
    .orderBy(asc(categories.order), asc(guides.order));

  const parts = [...new Set(rows.map((r) => r.partSlug))].map((slug) => rows.filter((r) => r.partSlug === slug));

  return (
    <CoverSpread
      firstHref={rows[0] ? `/guides/${rows[0].slug}` : "/"}
      cover={
        <>
          <div>
            <div className="eyebrow">The interactive field guide</div>
            <h1>
              macOS
              <br />
              Mastery
              <br />
              Guide
            </h1>
            <p>From the command line to the kernel.</p>
          </div>
          <div className="book-cover-stack" aria-hidden="true">
            <span>Interface <b>03</b></span>
            <span>Shell <b>02</b></span>
            <span>Kernel <b>01</b></span>
          </div>
        </>
      }
      contents={
        <>
          <div className="eyebrow">{rows.length} chapters</div>
          <h2 className="contents-title">Contents</h2>
          <nav aria-label="Chapters">
            {parts.map((chapters) => (
              <section key={chapters[0].partSlug} aria-label={chapters[0].part}>
                <h3 className="eyebrow contents-part">
                  <Link href={`/modules/${chapters[0].partSlug}`}>{chapters[0].part}</Link>
                </h3>
                <ol>
                  {chapters.map((chapter) => (
                    <li key={chapter.slug}>
                      <Link href={`/guides/${chapter.slug}`} className="contents-entry">
                        <span className="chapter-number">{String(chapter.order).padStart(2, "0")}</span>
                        <span className="contents-entry-title">{chapter.title}</span>
                        <span className="flex gap-1 self-center text-primary">
                          {chapter.bookmarked != null && <BookmarkIcon className="size-3.5 fill-current" aria-label="Bookmarked" />}
                          {chapter.readStatus === "read" && <CheckIcon className="size-3.5" aria-label="Read" />}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </nav>
        </>
      }
    />
  );
}
