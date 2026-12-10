import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2Icon, CircleIcon } from "lucide-react";
import { db, sqlite } from "@/db/client";
import { categories, guides, progress } from "@/db/schema";
import { LOCAL_USER_ID } from "@/db/local-user";
import { cn } from "cn";

export function generateStaticParams() {
  const rows = sqlite.prepare("SELECT slug FROM categories").all() as {
    slug: string;
  }[];
  return rows.map((row) => ({ slug: row.slug }));
}

// The requested module's own title can't be shown before the DB confirms
// the slug exists, so — as with /guides/[slug] — the shell is empty.
export const instant = false;

export default function ModulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="paper-sheet mx-auto px-6 py-10">
      <Suspense fallback={<ModuleSkeleton />}>
        <ModuleBody params={params} />
      </Suspense>
    </div>
  );
}

async function ModuleBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug));
  if (!category) notFound();

  const moduleGuides = await db
    .select({
      slug: guides.slug,
      title: guides.title,
      summary: guides.summary,
      difficulty: guides.difficulty,
      readingTimeMinutes: guides.readingTimeMinutes,
      status: progress.status,
    })
    .from(guides)
    .leftJoin(
      progress,
      and(eq(progress.guideId, guides.id), eq(progress.userId, LOCAL_USER_ID)),
    )
    .where(eq(guides.categoryId, category.id))
    .orderBy(guides.order);

  const readCount = moduleGuides.filter((g) => g.status === "read").length;

  return (
    <>
      <Link
        href="/"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← All modules
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{category.title}</h1>
      <p className="mt-2 text-muted-foreground">
        {readCount} of {moduleGuides.length} read
      </p>

      <ul className="mt-8 divide-y rounded-lg border">
        {moduleGuides.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/guides/${guide.slug}`}
              className="flex items-start gap-3 px-4 py-3 hover:bg-muted"
            >
              {guide.status === "read" ? (
                <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-green-600 dark:text-green-500" />
              ) : (
                <CircleIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "font-medium",
                      guide.status === "read" && "text-muted-foreground",
                    )}
                  >
                    {guide.title}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {guide.difficulty} · {guide.readingTimeMinutes} min
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                  {guide.summary}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function ModuleSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-4 w-24 animate-pulse rounded bg-accent/60" />
      <div className="h-8 w-64 animate-pulse rounded bg-accent" />
      <div className="h-4 w-full animate-pulse rounded bg-accent/60" />
    </div>
  );
}
