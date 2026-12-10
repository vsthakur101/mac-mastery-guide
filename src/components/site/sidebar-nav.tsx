import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { categories, guides } from "@/db/schema";

// Server Component: the nav comes from SQLite, not a hardcoded list, so it
// stays correct as guides are added by `npm run sync-content` — see
// docs/03-ROADMAP.md Phase 1, step 5.
export async function SidebarNav() {
  const [cats, pubGuides] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.order)),
    db
      .select()
      .from(guides)
      .where(eq(guides.status, "published"))
      .orderBy(asc(guides.order)),
  ]);

  const guidesByCategory = new Map<number, typeof pubGuides>();
  for (const guide of pubGuides) {
    const list = guidesByCategory.get(guide.categoryId) ?? [];
    list.push(guide);
    guidesByCategory.set(guide.categoryId, list);
  }

  return (
    <nav className="space-y-6 overflow-y-auto p-4 text-sm">
      {cats.map((category) => {
        const categoryGuides = guidesByCategory.get(category.id);
        if (!categoryGuides || categoryGuides.length === 0) return null;
        return (
          <div key={category.slug}>
            <Link
              href={`/modules/${category.slug}`}
              className="mb-2 block px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:text-foreground"
            >
              {category.title}
            </Link>
            <ul className="space-y-0.5">
              {categoryGuides.map((guide) => (
                <li key={guide.slug}>
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="block rounded-md px-2 py-1.5 text-foreground/80 hover:bg-accent hover:text-foreground"
                  >
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function SidebarSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-3 w-24 animate-pulse rounded bg-accent" />
          <div className="h-3 w-full animate-pulse rounded bg-accent/60" />
        </div>
      ))}
    </div>
  );
}
