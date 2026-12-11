"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FitContext } from "../mdx/fit-context";
import { BookFooter, useBookKeys, useSinglePage } from "./book-controls";
import { paginate, type BlockKind } from "./paginate";

// Which footer button to refocus after a turn that crosses into another
// chapter, so keyboard readers don't lose their place.
let refocus: "previous" | "next" | null = null;

// The page position lives in the URL hash, so Back and Forward restore it.
function pageFromHash(count: number) {
  const hash = window.location.hash;
  if (hash === "#end") return count - 1;
  const match = /^#page-(\d+)$/.exec(hash);
  return match ? Math.min(Math.max(Number(match[1]) - 1, 0), count - 1) : 0;
}

export function BookReader({
  slug,
  chapter,
  blocks,
  kinds,
  heading,
  previousHref,
  nextHref,
}: {
  slug: string;
  chapter: number;
  blocks: ReactNode[];
  kinds: BlockKind[];
  heading: ReactNode;
  previousHref: string;
  nextHref: string;
}) {
  const router = useRouter();
  const single = useSinglePage();
  const [pages, setPages] = useState<number[][] | null>(null);
  const [page, setPage] = useState(0);
  // Blocks asked to take less room because they were taller than a page.
  const [fitted, setFitted] = useState<ReadonlySet<number>>(new Set());
  const book = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const anchor = useRef<number | null>(null);
  const size = useRef("");
  const turned = useRef(0);

  // Measure once fonts are ready, then split into pages.
  useLayoutEffect(() => {
    if (pages) return;
    let cancelled = false;
    let timer = 0;
    const attempt = (tries: number) => {
      const box = measure.current;
      // Some diagrams draw after mounting; measure them at their final size.
      if (!cancelled && tries > 0 && box?.querySelector("[data-pending]")) {
        timer = window.setTimeout(() => attempt(tries - 1), 100);
        return;
      }
      // Zero height means this route is hidden; the resize observer retries.
      if (cancelled || !box || box.clientHeight === 0) return;
      const heights = Array.from(box.children, (el) => (el as HTMLElement).offsetHeight);
      const next = paginate(heights, kinds, box.clientHeight);
      // A terminal on an overfull page switches to one step at a time; measure again.
      const tall = next
        .filter((ids) => ids.reduce((sum, id) => sum + heights[id], 0) > box.clientHeight)
        .flat()
        .filter((id) => !fitted.has(id) && box.children[id].querySelector("[data-terminal]"));
      if (tall.length) {
        setFitted(new Set([...fitted, ...tall]));
        return;
      }
      const held = anchor.current;
      setPage(held === null ? pageFromHash(next.length) : Math.max(0, next.findIndex((p) => p.includes(held))));
      // Keep the address naming the page shown, after "#end" or a re-pagination.
      if (window.location.hash === "#end") window.history.replaceState(null, "", `#page-${next.length}`);
      else if (held !== null) {
        const found = Math.max(0, next.findIndex((p) => p.includes(held)));
        window.history.replaceState(null, "", `#page-${found + 1}`);
      }
      setPages(next);
    };
    document.fonts.ready.then(() => attempt(30));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pages, kinds, single, fitted]);

  // A different page size means different page breaks; keep the first block
  // the reader was looking at.
  useEffect(() => {
    const element = book.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const { clientWidth } = element;
      if (!clientWidth) return;
      const next = `${clientWidth}x${single ? "1" : "2"}x${Math.round(parseFloat(getComputedStyle(element.firstElementChild!).height))}`;
      if (size.current && size.current !== next) {
        setPages((current) => {
          if (current) anchor.current = current[Math.min(page, current.length - 1)]?.[0] ?? 0;
          return null;
        });
        // A taller page may have room for every step again.
        setFitted(new Set());
      }
      size.current = next;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [single, page]);

  const count = pages?.length ?? 1;
  const step = single ? 1 : 2;
  const first = Math.min(page, count - 1) - (single ? 0 : Math.min(page, count - 1) % 2);

  useEffect(() => {
    if (!pages) return;
    const sync = () => {
      if (window.location.pathname === `/guides/${slug}`) setPage(pageFromHash(pages.length));
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    // Next keeps visited chapters mounted but hidden. This runs again when one
    // is shown, so follow the address instead of the page it was left on.
    const frame = requestAnimationFrame(sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [pages, slug]);

  const turn = useCallback(
    (direction: 1 | -1) => {
      if (!pages) return;
      const target = first + direction * step;
      if (target >= 0 && target < pages.length) {
        turned.current = direction;
        setPage(target);
        window.history.pushState(null, "", `#page-${target + 1}`);
        return;
      }
      refocus = direction > 0 ? "next" : "previous";
      if (direction > 0) router.push(nextHref);
      else router.push(previousHref.startsWith("/guides/") ? `${previousHref}#end` : previousHref);
    },
    [pages, first, step, nextHref, previousHref, router],
  );
  const previous = useCallback(() => turn(-1), [turn]);
  const next = useCallback(() => turn(1), [turn]);
  useBookKeys(previous, next);

  // The short page turn, skipped when the reader prefers reduced motion.
  useEffect(() => {
    const direction = turned.current;
    turned.current = 0;
    if (!direction || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const visible = book.current?.querySelectorAll<HTMLElement>(".leaf:not([hidden])");
    const leaf = direction > 0 ? visible?.[visible.length - 1] : visible?.[0];
    if (!leaf) return;
    leaf.style.transformOrigin = direction > 0 ? "left" : "right";
    leaf.animate(
      [
        { transform: `perspective(950px) rotateY(${direction * -12}deg)`, filter: "brightness(.92)" },
        { transform: "none", filter: "none" },
      ],
      { duration: 360, easing: "ease-out" },
    );
  }, [page]);

  useEffect(() => {
    if (!pages || !refocus) return;
    document.querySelector<HTMLButtonElement>(`.book-stage[data-slug="${slug}"] [data-turn="${refocus}"]`)?.focus();
    refocus = null;
  }, [pages, slug]);

  const last = Math.min(first + step, count);
  const status = pages
    ? `Chapter ${chapter} · ${last - first > 1 ? `Pages ${first + 1}–${last}` : `Page ${first + 1}`} of ${count}`
    : `Chapter ${chapter}`;

  const leaf = (index: number, ids: number[], hidden: boolean) => (
    <section
      key={index}
      className="leaf"
      data-side={index % 2 ? "right" : "left"}
      hidden={hidden}
      aria-label={`Page ${index + 1}`}
    >
      <div className="leaf-scroll book-prose" tabIndex={0}>
        {ids.map((id) => (
          <div key={id} className="book-block" data-kind={kinds[id]}>
            <FitContext.Provider value={fitted.has(id)}>{blocks[id]}</FitContext.Provider>
          </div>
        ))}
      </div>
      <div className="folio">{ids.length ? `${chapter} · ${index + 1}` : ""}</div>
    </section>
  );

  return (
    <div className="book-stage" data-slug={slug}>
      {heading}
      <div ref={book} className="book" data-measuring={pages ? undefined : ""}>
        {pages ? (
          <>
            {pages.map((ids, i) => leaf(i, ids, i < first || i >= first + step))}
            {/* A chapter ending on a left page still faces a blank right page. */}
            {!single && count % 2 === 1 && leaf(count, [], first !== count - 1)}
          </>
        ) : (
          <>
            <section className="leaf" data-side="left">
              <div ref={measure} className="leaf-scroll book-prose">
                {blocks.map((block, id) => (
                  <div key={id} className="book-block" data-kind={kinds[id]}>
                    <FitContext.Provider value={fitted.has(id)}>{block}</FitContext.Provider>
                  </div>
                ))}
              </div>
              <div className="folio" />
            </section>
            {!single && <section className="leaf" data-side="right" aria-hidden="true" />}
          </>
        )}
      </div>
      <BookFooter status={status} onPrevious={previous} onNext={next} />
    </div>
  );
}
