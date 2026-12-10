"use client";

import { useTransition } from "react";
import { BookmarkIcon, CheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleBookmark, toggleRead } from "@/app/guides/[slug]/actions";
import { cn } from "cn";

export function GuideActions({
  slug,
  bookmarked,
  read,
}: {
  slug: string;
  bookmarked: boolean;
  read: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={bookmarked ? "default" : "outline"}
        size="sm"
        disabled={isPending}
        onClick={() => startTransition(async () => toggleBookmark(slug))}
      >
        <BookmarkIcon className={cn("size-4", bookmarked && "fill-current")} />
        {bookmarked ? "Bookmarked" : "Bookmark"}
      </Button>
      <Button
        variant={read ? "default" : "outline"}
        size="sm"
        disabled={isPending}
        onClick={() => startTransition(async () => toggleRead(slug))}
      >
        <CheckIcon className="size-4" />
        {read ? "Read" : "Mark as read"}
      </Button>
    </div>
  );
}
