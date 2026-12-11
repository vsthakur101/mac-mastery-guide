"use client";

// Phase 2: the animated replacement for Phase 1's static version — see
// docs/05-COMPONENT-SPEC.md. Props are unchanged from Phase 1 (plus the new
// `mode`/`copyable` options), so Phase 1 guide content keeps working as-is.
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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

  const shown = reducedMotion ? steps.length : visibleCount;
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
    <div className="my-6 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 text-sm shadow-sm">
      <div className="flex items-center gap-1.5 border-b border-neutral-800 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
      </div>
      <div key={replay} className="space-y-2 px-4 py-3 font-mono text-neutral-200">
        {steps.slice(0, shown).map((step, i) => (
          <TerminalLine
            key={i}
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
      {!reducedMotion && steps.length > 0 && (
        <div className="print-hidden flex border-t border-neutral-800 text-xs text-neutral-400">
          <button
            type="button"
            onClick={() => {
              setVisibleCount(1);
              setReplay((count) => count + 1);
            }}
            className="px-4 py-2 hover:bg-neutral-900 hover:text-neutral-200"
          >
            Replay
          </button>
          {mode === "step" && (
            <button
              type="button"
              disabled={done}
              onClick={() => setVisibleCount((count) => count + 1)}
              className="px-4 py-2 hover:bg-neutral-900 hover:text-neutral-200 disabled:opacity-50"
            >
              Next step →
            </button>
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
}: {
  prompt: string;
  step: Step;
  animate: boolean;
  reducedMotion: boolean;
  copyable: boolean;
  copied: boolean;
  onCopy: () => void;
}) {
  const typedCommand = useTypedText(step.command, animate);
  const [flowReplay, setFlowReplay] = useState(0);
  const complete = !animate || typedCommand.length === step.command.length;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="group flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <span className="text-[#a9b99d] sm:shrink-0 sm:whitespace-nowrap">{prompt}</span>
          {/* The untyped rest holds its space so wrapping doesn't change. */}
          <span className="wrap-anywhere">
            {pending ? step.command : typedCommand}
            {!pending && animate && typedCommand.length < step.command.length && (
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
            className="shrink-0 text-xs text-neutral-500 opacity-0 transition-opacity group-hover:opacity-100 hover:text-neutral-300"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <AnimatePresence>
        {step.output && complete && (
          <motion.pre
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-1 overflow-hidden whitespace-pre-wrap text-neutral-400"
          >
            {step.output}
          </motion.pre>
        )}
      </AnimatePresence>
      {step.flow && complete && (
        <figure className="not-prose my-3 rounded-md border bg-card p-3 font-sans text-card-foreground">
          <FlowTransfer step={step.flow} active replay={flowReplay} />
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
