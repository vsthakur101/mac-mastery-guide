"use client";

import { useRef, useState } from "react";
import { useInView } from "motion/react";

export type FlowStep = {
  from: string;
  to: string;
  signal: string;
  description: string;
  kind?: "change";
};

export function FlowSteps({ steps }: { steps: [FlowStep, ...FlowStep[]] }) {
  const [active, setActive] = useState(0);
  const [replay, setReplay] = useState(0);

  return (
    <figure data-interactive="" className="not-prose my-6 overflow-hidden rounded-lg border bg-card p-4">
      <ol className="space-y-2">
        {steps.map((step, index) => (
          <li key={index}>
            <button
              type="button"
              aria-current={active === index ? "step" : undefined}
              onClick={() => {
                setActive(index);
                setReplay((count) => count + 1);
              }}
              className="w-full rounded-md border p-2 hover:bg-accent aria-[current=step]:border-primary aria-[current=step]:bg-accent sm:p-3"
            >
              <FlowTransfer step={step} active={active === index} replay={replay} />
            </button>
          </li>
        ))}
      </ol>
      <figcaption aria-live="polite" className="mt-4 text-sm">
        {steps[active].description}
      </figcaption>
      <div className="print-hidden mt-4 flex flex-wrap gap-2 text-sm">
        <button type="button" className="rounded border px-3 py-1.5 hover:bg-accent" onClick={() => setReplay((count) => count + 1)}>
          Replay step
        </button>
        <button
          type="button"
          className="rounded border px-3 py-1.5 hover:bg-accent aria-disabled:opacity-50"
          aria-disabled={active === steps.length - 1}
          onClick={() => setActive((index) => Math.min(index + 1, steps.length - 1))}
        >
          Next step
        </button>
      </div>
    </figure>
  );
}

export function FlowTransfer({
  step,
  active,
  replay,
}: {
  step: FlowStep;
  active: boolean;
  replay: number;
}) {
  const stateChange = step.kind === "change";
  const diagram = useRef<HTMLSpanElement>(null);
  const inView = useInView(diagram, { once: true });

  return (
    <span ref={diagram} className="grid grid-cols-[minmax(0,1fr)_minmax(4rem,1.4fr)_minmax(0,1fr)] items-center gap-2 text-center text-xs wrap-anywhere sm:text-sm">
      <span className="rounded bg-background px-1 py-2 font-mono">{step.from}</span>
      <span>
        <span className="text-muted-foreground">{step.signal}</span>
        <span aria-hidden="true" className="relative mt-1 block h-2">
          <span className="absolute inset-x-0 top-1/2 h-px bg-current opacity-40" />
          <span className="absolute right-0 top-1/2 size-1.5 -translate-y-1/2 rotate-45 border-t border-r" />
          {active && !stateChange && inView && (
            <span
              key={replay}
              className="absolute top-1/2 right-1 size-2 -translate-y-1/2 rounded-full bg-primary motion-safe:animate-[flow-packet_900ms_ease-in-out_both]"
            />
          )}
        </span>
      </span>
      <span
        key={stateChange ? replay : undefined}
        className={active && stateChange && inView
          ? "rounded bg-accent px-1 py-2 font-mono motion-safe:animate-[flow-change_700ms_ease-out]"
          : "rounded bg-background px-1 py-2 font-mono"}
      >
        {step.to}
      </span>
    </span>
  );
}
