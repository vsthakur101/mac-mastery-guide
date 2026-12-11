"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bookmarks, categories, guides, progress } from "@/db/schema";
import { LOCAL_USER_ID } from "@/db/local-user";

async function getGuideRef(guideSlug: string) {
  const [row] = await db
    .select({ id: guides.id, categorySlug: categories.slug })
    .from(guides)
    .innerJoin(categories, eq(guides.categoryId, categories.id))
    .where(eq(guides.slug, guideSlug));
  return row;
}

function revalidateGuide(guideSlug: string, categorySlug: string) {
  revalidatePath("/");
  revalidatePath(`/guides/${guideSlug}`);
  revalidatePath(`/modules/${categorySlug}`);
  revalidatePath("/progress");
}

export async function toggleBookmark(guideSlug: string) {
  const guide = await getGuideRef(guideSlug);
  if (!guide) return;

  const [existing] = await db
    .select()
    .from(bookmarks)
    .where(
      and(eq(bookmarks.userId, LOCAL_USER_ID), eq(bookmarks.guideId, guide.id)),
    );

  if (existing) {
    await db
      .delete(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, LOCAL_USER_ID),
          eq(bookmarks.guideId, guide.id),
        ),
      );
  } else {
    await db.insert(bookmarks).values({
      userId: LOCAL_USER_ID,
      guideId: guide.id,
      createdAt: new Date().toISOString(),
    });
  }

  revalidateGuide(guideSlug, guide.categorySlug);
}

export async function toggleRead(guideSlug: string) {
  const guide = await getGuideRef(guideSlug);
  if (!guide) return;

  const [existing] = await db
    .select()
    .from(progress)
    .where(
      and(eq(progress.userId, LOCAL_USER_ID), eq(progress.guideId, guide.id)),
    );

  if (existing?.status === "read") {
    await db
      .delete(progress)
      .where(
        and(
          eq(progress.userId, LOCAL_USER_ID),
          eq(progress.guideId, guide.id),
        ),
      );
  } else {
    const now = new Date().toISOString();
    await db
      .insert(progress)
      .values({
        userId: LOCAL_USER_ID,
        guideId: guide.id,
        status: "read",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [progress.userId, progress.guideId],
        set: { status: "read", updatedAt: now },
      });
  }

  revalidateGuide(guideSlug, guide.categorySlug);
}
