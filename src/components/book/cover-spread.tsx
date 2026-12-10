"use client";

import { Suspense, useCallback, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookFooter, useBookKeys, useSinglePage } from "./book-controls";

// The opening spread: cover on the left, contents on the right. Narrow
// screens show one of the two at a time, chosen by `?view=contents`.
export function CoverSpread(props: { cover: ReactNode; contents: ReactNode; firstHref: string }) {
  return (
    <Suspense fallback={<Spread {...props} view={1} />}>
      <CurrentSpread {...props} />
    </Suspense>
  );
}

function CurrentSpread(props: { cover: ReactNode; contents: ReactNode; firstHref: string }) {
  const view = useSearchParams().get("view") === "contents" ? 2 : 1;
  return <Spread {...props} view={view} />;
}

function Spread({
  cover,
  contents,
  firstHref,
  view,
}: {
  cover: ReactNode;
  contents: ReactNode;
  firstHref: string;
  view: 1 | 2;
}) {
  const router = useRouter();
  const single = useSinglePage();

  const previous = useCallback(() => {
    if (single && view === 2) window.history.pushState(null, "", "/");
  }, [single, view]);
  const next = useCallback(() => {
    if (single && view === 1) window.history.pushState(null, "", "/?view=contents");
    else router.push(firstHref);
  }, [single, view, router, firstHref]);
  useBookKeys(previous, next);

  return (
    <div className="book-stage">
      <div className="book book-spread" data-view={view}>
        <section className="leaf book-cover" data-side="left" aria-label="Cover">
          {cover}
        </section>
        <section className="leaf" data-side="right" aria-label="Contents">
          <div className="leaf-scroll" tabIndex={0}>
            {contents}
          </div>
          <div className="folio" />
        </section>
      </div>
      <BookFooter
        status={single && view === 1 ? "Cover" : "Contents"}
        onPrevious={previous}
        onNext={next}
        previousDisabled={!single || view === 1}
      />
    </div>
  );
}
