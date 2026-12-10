import { Suspense } from "react";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { commands, guideCommands } from "@/db/schema";

export default function CommandsPage() {
  return (
    <div className="paper-sheet mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold">Command Reference</h1>
      <p className="mt-2 text-muted-foreground">
        Every command covered somewhere in the guides, in one place.
      </p>
      <Suspense fallback={<ListSkeleton />}>
        <CommandList />
      </Suspense>
    </div>
  );
}

async function CommandList() {
  const rows = await db
    .select({
      name: commands.name,
      shortDescription: commands.shortDescription,
      guideCount: sql<number>`count(${guideCommands.guideId})`,
    })
    .from(commands)
    .leftJoin(guideCommands, sql`${guideCommands.commandId} = ${commands.id}`)
    .groupBy(commands.id)
    .orderBy(commands.name);

  return (
    <ul className="mt-8 divide-y rounded-lg border">
      {rows.map((row) => (
        <li key={row.name}>
          <Link
            href={`/commands/${row.name}`}
            className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-muted"
          >
            <div>
              <code className="font-semibold">{row.name}</code>
              {row.shortDescription && (
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {row.shortDescription}
                </p>
              )}
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">
              {row.guideCount} {row.guideCount === 1 ? "guide" : "guides"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-8 space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-accent/60" />
      ))}
    </div>
  );
}
