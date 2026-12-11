"use client";

// Phase 2: the animated replacement for Phase 1's static version — see
// docs/05-COMPONENT-SPEC.md. Props are unchanged from Phase 1 (plus the new
// `mode`/`copyable` options), so Phase 1 guide content keeps working as-is.
import { useContext, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "./use-reduced-motion";
import { FitContext } from "./fit-context";
import { FlowTransfer, type FlowStep } from "./flow-steps";

type Step = { command: string; output?: string; flow?: FlowStep };

const CHARS_PER_SECOND = 40;

export function Terminal({
  prompt = "%",
  steps,
  mode = "step",
  copyable = false,
}: {
  prompt?: string;
  steps: Step[];
  mode?: "step" | "autoplay";
  copyable?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(1);
  const [replay, setReplay] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Too tall for a book page: show one step at a time, in the same space.
  const tight = useContext(FitContext);
  const fit = tight && steps.length > 1;
  const shown = reducedMotion && !fit ? steps.length : visibleCount;
  const done = shown >= steps.length;

  // Autoplay: reveal one step at a time, each typed out, then pause before
  // the next. Skipped entirely under prefers-reduced-motion (jumps to final
  // state immediately instead) — see docs/05-COMPONENT-SPEC.md's <Terminal>
  // behavior note.
  useEffect(() => {
    if (reducedMotion || mode !== "autoplay" || done) return;
    const current = steps[visibleCount - 1];
    const typingMs = (current.command.length / CHARS_PER_SECOND) * 1000;
    const pauseMs = current.flow ? 1400 : 500;
    const timer = setTimeout(() => {
      setVisibleCount((c) => c + 1);
    }, typingMs + pauseMs);
    return () => clearTimeout(timer);
  }, [visibleCount, mode, done, reducedMotion, steps, replay]);

  function copy(command: string, index: number) {
    navigator.clipboard?.writeText(command);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex((i) => (i === index ? null : i)), 1500);
  }

  return (
    <div data-interactive="" data-terminal="" data-fit={tight ? "" : undefined} className="my-6 overflow-hidden rounded bg-[var(--cover)] text-sm">
      <div key={replay} className={`px-4 py-3 font-mono text-[#f9ebcd] ${fit ? "grid grid-cols-1 print:block" : "space-y-2"}`}>
        {/* Later steps are laid out invisibly so advancing never moves the page. */}
        {steps.map((step, i) => (
          <TerminalLine
            key={`${i}-${i < shown}`}
            pending={i >= shown}
            stacked={fit}
            covered={fit && i < shown - 1}
            prompt={prompt}
            step={step}
            // Only the most-recently-revealed line types out; earlier ones
            // (and anything under reduced motion) render fully immediately.
            animate={!reducedMotion && i === shown - 1}
            reducedMotion={!!reducedMotion}
            copyable={copyable}
            copied={copiedIndex === i}
            onCopy={() => copy(step.command, i)}
          />
        ))}
      </div>
      {(fit || !reducedMotion) && steps.length > 0 && (
        <div className="print-hidden flex items-center border-t border-white/15 font-sans text-xs text-[#d8dcc3]">
          {fit ? (
            <button
              type="button"
              aria-disabled={shown === 1}
              onClick={() => setVisibleCount((count) => Math.max(count - 1, 1))}
              className="min-h-10 px-4 py-2 hover:bg-white/10 aria-disabled:opacity-50"
            >
              ← Previous step
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setVisibleCount(1);
                setReplay((count) => count + 1);
              }}
              className="min-h-10 px-4 py-2 hover:bg-white/10"
            >
              Replay
            </button>
          )}
          {(mode === "step" || fit) && (
            <button
              type="button"
              aria-disabled={done}
              onClick={() => setVisibleCount((count) => Math.min(count + 1, steps.length))}
              className="min-h-10 px-4 py-2 hover:bg-white/10 aria-disabled:opacity-50"
            >
              Next step →
            </button>
          )}
          {fit && (
            <span aria-live="polite" className="ml-auto px-4">
              Step {shown} of {steps.length}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function TerminalLine({
  prompt,
  step,
  animate,
  reducedMotion,
  copyable,
  copied,
  onCopy,
  pending,
  stacked,
  covered,
}: {
  prompt: string;
  step: Step;
  animate: boolean;
  reducedMotion: boolean;
  copyable: boolean;
  copied: boolean;
  onCopy: () => void;
  pending: boolean;
  stacked: boolean;
  covered: boolean;
}) {
  const typedCommand = useTypedText(step.command, animate);
  const [flowReplay, setFlowReplay] = useState(0);
  const complete = !pending && (!animate || typedCommand.length === step.command.length);

  return (
    <motion.div
      className={`${stacked ? "min-w-0 [grid-area:1/1]" : ""} ${pending ? "invisible" : covered ? "invisible print:visible" : ""}`}
      aria-hidden={pending || covered || undefined}
      initial={reducedMotion || pending ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="group flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <span className="text-[#a9b99d] sm:shrink-0 sm:whitespace-nowrap">{prompt}</span>
          {/* The untyped rest holds its space so wrapping doesn't change. */}
          <span className="wrap-anywhere">
            {typedCommand}
            {animate && typedCommand.length < step.command.length && (
              <>
                <span className="invisible">{step.command.slice(typedCommand.length)}</span>
              </>
            )}
          </span>
        </div>
        {copyable && (
          <button
            type="button"
            onClick={onCopy}
            className="shrink-0 text-xs text-[#a9b99d] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      {step.output && (
        <pre data-listing={step.output.split("\n").length >= 8 ? "" : undefined} className={`mt-1 whitespace-pre-wrap text-[#d8dcc3] ${complete ? "" : "invisible"}`}>
          {step.output}
        </pre>
      )}
      {step.flow && (
        <figure className={`not-prose my-3 rounded-md border bg-card p-3 font-sans text-card-foreground ${complete ? "" : "invisible"}`}>
          <FlowTransfer step={step.flow} active={complete} replay={flowReplay} />
          <figcaption className="mt-2 text-xs text-muted-foreground">
            {step.flow.description}
          </figcaption>
          <button
            type="button"
            onClick={() => setFlowReplay((count) => count + 1)}
            className="print-hidden mt-2 rounded border px-2 py-1 text-xs hover:bg-accent motion-reduce:hidden"
          >
            Replay diagram
          </button>
        </figure>
      )}
    </motion.div>
  );
}

// Reveals `text` one character at a time when `animate` is true; otherwise
// returns it in full immediately (reduced motion, or an already-settled
// line). The non-animating case is a plain derived value, not state — it
// needs no effect at all, since it's fully computable from `text` itself.
function useTypedText(text: string, animate: boolean) {
  const [length, setLength] = useState(0);

  useEffect(() => {
    // No reset-to-0 here: each line only ever animates once, right after it
    // first mounts (when `animate` briefly becomes true), and `length`
    // already starts at 0 from useState — it never needs re-zeroing.
    if (!animate) return;
    const intervalMs = 1000 / CHARS_PER_SECOND;
    const id = setInterval(() => {
      setLength((l) => {
        if (l >= text.length) {
          clearInterval(id);
          return l;
        }
        return l + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [text, animate]);

  return useMemo(
    () => (animate ? text.slice(0, length) : text),
    [text, length, animate],
  );
}
