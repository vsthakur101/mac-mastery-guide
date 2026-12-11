import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { categories, commands, guideCommands, guides } from "@/db/schema";
import { sqlite } from "@/db/client";

export function generateStaticParams() {
  const rows = sqlite.prepare("SELECT name FROM commands").all() as {
    name: string;
  }[];
  return rows.map((row) => ({ name: row.name }));
}

// Nothing about the requested command name can be shown before the DB
// lookup confirms it exists — the static shell here is genuinely empty.
export const instant = false;

export default function CommandPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  return (
    <div className="paper-sheet mx-auto px-6 py-10">
      <Suspense fallback={<CommandSkeleton />}>
        <CommandBody params={params} />
      </Suspense>
    </div>
  );
}

async function CommandBody({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;

  const [command] = await db
    .select()
    .from(commands)
    .where(eq(commands.name, name));
  if (!command) notFound();

  const referencingGuides = await db
    .select({
      slug: guides.slug,
      title: guides.title,
      summary: guides.summary,
      categoryTitle: categories.title,
    })
    .from(guideCommands)
    .innerJoin(guides, eq(guideCommands.guideId, guides.id))
    .innerJoin(categories, eq(guides.categoryId, categories.id))
    .where(eq(guideCommands.commandId, command.id))
    .orderBy(guides.title);

  return (
    <>
      <Link
        href="/commands"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Command Reference
      </Link>
      <h1 className="mt-2 font-mono text-3xl font-bold">{command.name}</h1>
      {command.shortDescription && (
        <p className="mt-2 text-muted-foreground">
          {command.shortDescription}
        </p>
      )}

      <h2 className="mt-8 text-lg font-semibold">
        Covered in {referencingGuides.length}{" "}
        {referencingGuides.length === 1 ? "guide" : "guides"}
      </h2>
      {referencingGuides.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          No published guide mentions this command yet.
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-lg border">
          {referencingGuides.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={`/guides/${guide.slug}`}
                className="block px-4 py-3 hover:bg-muted"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{guide.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {guide.categoryTitle}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                  {guide.summary}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CommandSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-4 w-32 animate-pulse rounded bg-accent/60" />
      <div className="h-8 w-48 animate-pulse rounded bg-accent" />
      <div className="h-4 w-full animate-pulse rounded bg-accent/60" />
    </div>
  );
}
