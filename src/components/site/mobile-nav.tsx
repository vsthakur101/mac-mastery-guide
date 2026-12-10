"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

// Below `md` the header links are hidden (see layout.tsx); this sheet holds
// them, plus the chapter list for jumping straight to another chapter.
export function MobileNav({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  // One delegated handler closes the sheet on any link click inside it,
  // including links in `children` (the server-rendered sidebar nav) —
  // simpler than threading an onClose callback through that tree.
  function closeOnLinkClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon-sm" className="md:hidden" />
        }
      >
        <MenuIcon className="size-5" />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 gap-0 p-0">
        <SheetHeader className="border-b">
          <SheetTitle>macOS Mastery Guide</SheetTitle>
        </SheetHeader>
        <nav
          onClick={closeOnLinkClick}
          className="flex flex-col gap-0.5 border-b p-4 text-sm"
        >
          <Link
            href="/?view=contents"
            className="rounded-md px-2 py-1.5 hover:bg-accent"
          >
            Contents
          </Link>
          <Link
            href="/commands"
            className="rounded-md px-2 py-1.5 hover:bg-accent"
          >
            Commands
          </Link>
          <Link
            href="/progress"
            className="rounded-md px-2 py-1.5 hover:bg-accent"
          >
            Progress
          </Link>
        </nav>
        <div onClick={closeOnLinkClick} className="flex-1 overflow-y-auto">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
