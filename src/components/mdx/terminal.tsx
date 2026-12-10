"use client";

// Phase 2: the animated replacement for Phase 1's static version — see
// docs/05-COMPONENT-SPEC.md. Props are unchanged from Phase 1 (plus the new
// `mode`/`copyable` options), so Phase 1 guide content keeps working as-is.
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

type Step = { command: string; output?: string };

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
  const [visibleCount, setVisibleCount] = useState(reducedMotion ? steps.length : mode === "autoplay" ? 0 : 1);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const done = visibleCount >= steps.length;

  // Autoplay: reveal one step at a time, each typed out, then pause before
  // the next. Skipped entirely under prefers-reduced-motion (jumps to final
  // state immediately instead) — see docs/05-COMPONENT-SPEC.md's <Terminal>
  // behavior note.
  useEffect(() => {
    if (reducedMotion || mode !== "autoplay" || done) return;
    const current = steps[visibleCount];
    const typingMs = (current.command.length / CHARS_PER_SECOND) * 1000;
    const pauseMs = 500;
    const timer = setTimeout(() => {
      setVisibleCount((c) => c + 1);
    }, typingMs + pauseMs);
    return () => clearTimeout(timer);
  }, [visibleCount, mode, done, reducedMotion, steps]);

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
      <div className="space-y-2 px-4 py-3 font-mono text-neutral-200">
        {steps.slice(0, Math.max(visibleCount, 1)).map((step, i) => (
          <TerminalLine
            key={i}
            prompt={prompt}
            step={step}
            // Only the most-recently-revealed line types out; earlier ones
            // (and anything under reduced motion) render fully immediately.
            animate={!reducedMotion && i === visibleCount - 1 && mode === "autoplay"}
            copyable={copyable}
            copied={copiedIndex === i}
            onCopy={() => copy(step.command, i)}
          />
        ))}
      </div>
      {mode === "step" && !done && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + 1)}
          className="w-full border-t border-neutral-800 px-4 py-2 text-left text-xs text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
        >
          Next step →
        </button>
      )}
    </div>
  );
}

function TerminalLine({
  prompt,
  step,
  animate,
  copyable,
  copied,
  onCopy,
}: {
  prompt: string;
  step: Step;
  animate: boolean;
  copyable: boolean;
  copied: boolean;
  onCopy: () => void;
}) {
  const typedCommand = useTypedText(step.command, animate);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="group flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <span className="text-neutral-500">{prompt}</span>
          <span>
            {typedCommand}
            {animate && typedCommand.length < step.command.length && (
              <span className="animate-pulse">▌</span>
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
        {step.output && (!animate || typedCommand.length === step.command.length) && (
          <motion.pre
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-1 overflow-hidden whitespace-pre-wrap text-neutral-400"
          >
            {step.output}
          </motion.pre>
        )}
      </AnimatePresence>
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
