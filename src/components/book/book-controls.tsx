"use client";

import { useEffect, useSyncExternalStore } from "react";

// Matches the single-page breakpoint in app/book.css.
const NARROW = "(max-width: 819px)";

export function useSinglePage() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(NARROW);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

// Left and right arrows turn pages, except where a key already means
// something else: inside interactive examples, form fields, and dialogs.
export function useBookKeys(previous: () => void, next: () => void) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target as HTMLElement;
      if (target.closest?.("[data-interactive], input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector("[role='dialog']")) return;
      event.preventDefault();
      if (event.key === "ArrowLeft") previous();
      else next();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previous, next]);
}

export function BookFooter({
  status,
  onPrevious,
  onNext,
  previousDisabled,
  nextLabel = "Next page",
}: {
  status: string;
  onPrevious: () => void;
  onNext: () => void;
  previousDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <nav className="book-footer print-hidden" aria-label="Page navigation">
      <button type="button" className="book-button" data-turn="previous" disabled={previousDisabled} onClick={onPrevious}>
        ← Previous
      </button>
      <span aria-live="polite" className="text-center text-sm text-muted-foreground">
        {status}
      </span>
      <button type="button" className="book-button" data-turn="next" onClick={onNext}>
        {nextLabel} →
      </button>
    </nav>
  );
}
