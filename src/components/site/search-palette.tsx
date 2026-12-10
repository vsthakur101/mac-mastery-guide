"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "cn";
import type { SearchResult } from "@/db/search";

// Debounce + request-order guard: fetches fire ~150ms after typing settles,
// and a stale response (one that lands after a newer query was already
// sent) is dropped rather than overwriting fresher results.
const DEBOUNCE_MS = 150;

export function SearchPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Only ever set from the fetch's own callback, never synchronously in the
  // effect body — the empty-query case is handled by deriving `results`
  // below instead of resetting this state eagerly.
  const [fetchedResults, setFetchedResults] = useState<SearchResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const latestQueryRef = useRef("");
  const trimmedQuery = query.trim();
  const results = trimmedQuery ? fetchedResults : [];
  // Clamped at render time rather than reset via an effect whenever
  // `results` changes — same derived-state approach as `results` itself.
  const activeResultIndex =
    results.length === 0 ? -1 : Math.min(activeIndex, results.length - 1);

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
    if (!open || !trimmedQuery) return;
    latestQueryRef.current = trimmedQuery;
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`)
        .then((res) => res.json())
        .then((data: { results: SearchResult[] }) => {
          if (latestQueryRef.current === trimmedQuery)
            setFetchedResults(data.results);
        })
        .catch(() => {
          if (latestQueryRef.current === trimmedQuery) setFetchedResults([]);
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [trimmedQuery, open]);

  // Clearing the query on close is a direct response to the dialog's own
  // open/close event, not a derived-state effect — so it belongs in this
  // handler, not in a useEffect keyed on `open`.
  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }

  function onInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[activeResultIndex];
      if (target) {
        setOpen(false);
        router.push(`/guides/${target.slug}`);
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            aria-activedescendant={
              activeResultIndex >= 0
                ? `search-result-${activeResultIndex}`
                : undefined
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search guides…"
            className="w-full border-b bg-transparent px-1 py-2 text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
        {trimmedQuery && (
          <ul id="search-results" role="listbox" className="max-h-80 overflow-y-auto border-t">
            {results.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                No guides match &ldquo;{trimmedQuery}&rdquo;.
              </li>
            )}
            {results.map((result, index) => (
              <li
                key={result.slug}
                id={`search-result-${index}`}
                role="option"
                aria-selected={index === activeResultIndex}
              >
                <Link
                  href={`/guides/${result.slug}`}
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={cn(
                    "block px-4 py-3 hover:bg-muted",
                    index === activeResultIndex && "bg-muted",
                  )}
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
