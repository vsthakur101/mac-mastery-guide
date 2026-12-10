"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SearchResult } from "@/db/search";

// Debounce + request-order guard: fetches fire ~150ms after typing settles,
// and a stale response (one that lands after a newer query was already
// sent) is dropped rather than overwriting fresher results.
const DEBOUNCE_MS = 150;

export function SearchPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const latestQueryRef = useRef("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    latestQueryRef.current = trimmed;
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(trimmed)}`)
        .then((res) => res.json())
        .then((data: { results: SearchResult[] }) => {
          if (latestQueryRef.current === trimmed) setResults(data.results);
        })
        .catch(() => {
          if (latestQueryRef.current === trimmed) setResults([]);
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, open]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="outline"
        size="sm"
        className="gap-2 text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <SearchIcon className="size-4" />
        <span className="hidden sm:inline">Search guides…</span>
        <kbd className="ml-2 rounded border bg-muted px-1.5 py-0.5 text-xs">
          ⌘K
        </kbd>
      </Button>
      <DialogContent className="top-[20%] max-w-lg translate-y-0 p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">Search guides</DialogTitle>
        <DialogDescription className="sr-only">
          Search across every guide by title, summary, and content.
        </DialogDescription>
        <div className="p-3">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search guides…"
            className="w-full border-b bg-transparent px-1 py-2 text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
        {query.trim() && (
          <ul className="max-h-80 overflow-y-auto border-t">
            {results.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                No guides match &ldquo;{query.trim()}&rdquo;.
              </li>
            )}
            {results.map((result) => (
              <li key={result.slug}>
                <Link
                  href={`/guides/${result.slug}`}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 hover:bg-muted"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{result.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {result.categoryTitle}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                    {result.summary}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
