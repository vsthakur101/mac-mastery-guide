"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "./use-reduced-motion";

// Editorial, stepped diagram following the diagram-design skill's connector and
// motion rules: complete when static, orthogonal connectors, at most 8 steps.
type Node = [id: string, col: number, row: number, name: string, sub: string, focal?: number];
type Edge = [from: string, to: string, label: string, caption: string];

const W = 160;
const H = 56;
// Tight enough for a three-column diagram to fit one book page.
const GAP_X = 96;
const GAP_Y = 36;
const PAD = 12;
const HOLD_MS = 1600;

function route(nodes: Node[], edges: Edge[], [from, to]: Edge) {
  const a = nodes.find((n) => n[0] === from)!;
  const b = nodes.find((n) => n[0] === to)!;
  const left = (n: Node) => PAD + n[1] * (W + GAP_X);
  const top = (n: Node) => PAD + n[2] * (H + GAP_Y);
  // A reply on the same pair of boxes runs parallel, never on the same stroke.
  const paired = edges.some((e) => e[0] === to && e[1] === from);

  if (a[2] === b[2]) {
    const forward = b[1] > a[1];
    const shift = paired ? (forward ? -8 : 8) : 0;
    const y = top(a) + H / 2 + shift;
    const x1 = left(a) + (forward ? W : 0);
    const x2 = left(b) + (forward ? 0 : W);
    return { d: `M${x1} ${y}H${x2}`, x: (x1 + x2) / 2, y: shift > 0 ? y + 15 : y - 9, anchor: "middle" as const };
  }

  const down = b[2] > a[2];
  if (a[1] === b[1]) {
    const shift = paired ? (down ? -8 : 8) : 0;
    const x = left(a) + W / 2 + shift;
    const y1 = top(a) + (down ? H : 0);
    const y2 = top(b) + (down ? 0 : H);
    return { d: `M${x} ${y1}V${y2}`, x: shift < 0 ? x - 8 : x + 8, y: (y1 + y2) / 2 + 3, anchor: shift < 0 ? ("end" as const) : ("start" as const) };
  }

  // Elbow: leave from the side, then enter the target from above or below.
  const forward = b[1] > a[1];
  const x1 = left(a) + (forward ? W : 0);
  const y1 = top(a) + H / 2;
  const x2 = left(b) + W / 2;
  const y2 = top(b) + (down ? 0 : H);
  const bendX = x2 + (forward ? -8 : 8);
  const bendY = y1 + (down ? 8 : -8);
  return { d: `M${x1} ${y1}H${bendX}Q${x2} ${y1} ${x2} ${bendY}V${y2}`, x: (x1 + x2) / 2, y: y1 - 9, anchor: "middle" as const };
}

const control = "min-h-11 min-w-11 rounded-md border px-3 text-sm hover:bg-accent aria-disabled:opacity-40";

export function LessonDiagram({ title, nodes, edges }: { title: string; nodes: Node[]; edges: Edge[] }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reducedMotion = useReducedMotion();
  // null is the complete static frame: server render, print and no-JavaScript.
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const total = edges.length;
  const shown = step ?? total;
  const running = playing && shown < total;
  const scroller = useRef<HTMLDivElement>(null);

  // On narrow screens, keep the connector being explained in view.
  useEffect(() => {
    const box = scroller.current;
    if (!box || step === null) return;
    const [from, to] = edges[Math.max(step, 1) - 1];
    const cols = nodes.filter((n) => n[0] === from || n[0] === to).map((n) => n[1]);
    const center = PAD + ((cols[0] + cols[1]) / 2) * (W + GAP_X) + W / 2;
    const scale = box.scrollWidth / (PAD * 2 + Math.max(...nodes.map((n) => n[1])) * (W + GAP_X) + W);
    box.scrollTo({ left: center * scale - box.clientWidth / 2, behavior: reducedMotion ? "auto" : "smooth" });
  }, [step, nodes, edges, reducedMotion]);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStep(shown + 1), shown === 0 ? 500 : HOLD_MS);
    return () => clearTimeout(timer);
  }, [running, shown]);

  function goTo(next: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(total, next)));
  }

  function play() {
    if (shown >= total) setStep(0);
    setPlaying(true);
  }

  function onKeyDown(event: KeyboardEvent) {
    const next = { ArrowRight: shown + 1, ArrowLeft: shown - 1, Home: 0, End: total }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    goTo(next);
  }

  const width = PAD * 2 + Math.max(...nodes.map((n) => n[1])) * (W + GAP_X) + W;
  const height = PAD * 2 + Math.max(...nodes.map((n) => n[2])) * (H + GAP_Y) + H;
  const lit = (id: string) =>
    edges[0][0] === id || edges.slice(0, shown).some((e) => e[0] === id || e[1] === id);
  const dim = (on: boolean) => ({ opacity: on ? 1 : 0.15, transition: "opacity 480ms cubic-bezier(.2,.8,.2,1)" });

  return (
    <motion.figure
      data-lesson-diagram=""
      data-interactive=""
      onKeyDown={onKeyDown}
      viewport={{ once: true, amount: 0.3 }}
      onViewportEnter={() => {
        // Never override a step the reader already chose.
        if (reducedMotion || step !== null) return;
        setStep(0);
        setPlaying(true);
      }}
      className="not-prose my-8 overflow-hidden rounded-lg border bg-card"
    >
      <p className="border-b px-4 py-3 font-heading text-base font-semibold">{title}</p>
      <div ref={scroller} className="overflow-x-auto bg-background">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby={`${uid}-title ${uid}-desc`}
          className="mx-auto block h-auto w-full"
          style={{ minWidth: width * 0.72, maxWidth: width }}
        >
          <title id={`${uid}-title`}>{title}</title>
          <desc id={`${uid}-desc`}>{edges.map((e) => e[3]).join(" ")}</desc>
          <defs>
            {["muted-foreground", "primary"].map((tone) => (
              <marker key={tone} id={`${uid}-${tone}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto">
                <path d="M0 0L8 4L0 8Z" fill={`var(--${tone})`} />
              </marker>
            ))}
          </defs>

          {edges.map((edge, i) => {
            const { d, x, y, anchor } = route(nodes, edges, edge);
            const active = step !== null && shown === i + 1;
            const tone = active ? "primary" : "muted-foreground";
            const labelWidth = edge[2].length * 6.6 + 6;
            const labelX = anchor === "middle" ? x - labelWidth / 2 : anchor === "start" ? x - 4 : x - labelWidth + 4;
            return (
              <g key={i} data-diagram-item="" style={dim(i < shown)}>
                <path
                  key={active ? "active" : "idle"}
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke={`var(--${tone})`}
                  strokeWidth={active ? 2 : 1.25}
                  strokeDasharray={active ? 1 : undefined}
                  markerEnd={`url(#${uid}-${tone})`}
                  className={active ? "motion-safe:animate-[diagram-draw_600ms_ease-out_both]" : undefined}
                />
                {active && (
                  <circle
                    r={4}
                    fill="var(--primary)"
                    aria-hidden="true"
                    className="motion-reduce:hidden motion-safe:animate-[diagram-token_900ms_ease-in-out_both]"
                    style={{ offsetPath: `path("${d}")` }}
                  />
                )}
                <rect x={labelX} y={y - 10} width={labelWidth} height={14} fill="var(--background)" />
                <text x={x} y={y} textAnchor={anchor} fontSize={11} className="font-mono" fill={`var(--${tone})`}>
                  {edge[2]}
                </text>
              </g>
            );
          })}

          {nodes.map(([id, col, row, name, sub, focal]) => {
            const x = PAD + col * (W + GAP_X);
            const y = PAD + row * (H + GAP_Y);
            const arriving = step !== null && shown > 0 && edges[shown - 1][1] === id;
            return (
              <g key={id} data-diagram-item="" style={dim(lit(id))}>
                <rect x={x} y={y} width={W} height={H} rx={6} fill="var(--background)" />
                <rect
                  x={x}
                  y={y}
                  width={W}
                  height={H}
                  rx={6}
                  fill={focal ? "color-mix(in oklab, var(--primary) 8%, transparent)" : "var(--card)"}
                  stroke={focal || arriving ? "var(--primary)" : "var(--border)"}
                  strokeWidth={arriving ? 2.5 : 1}
                />
                <text x={x + W / 2} y={y + 24} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--foreground)">
                  {name}
                </text>
                <text x={x + W / 2} y={y + 42} textAnchor="middle" fontSize={10.5} className="font-mono" fill="var(--muted-foreground)">
                  {sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <figcaption className="border-t p-4">
        <div className="print-hidden mb-3 flex flex-wrap items-center gap-2 motion-reduce:hidden">
          <button type="button" className={control} onClick={() => (running ? setPlaying(false) : play())}>
            {running ? "Pause" : "Play"}
          </button>
          <button type="button" className={control} aria-disabled={shown === 0} onClick={() => goTo(shown - 1)}>
            Previous
          </button>
          <button type="button" className={control} aria-disabled={shown === total} onClick={() => goTo(shown + 1)}>
            Next
          </button>
          <button type="button" className={control} onClick={() => { setStep(0); setPlaying(true); }}>
            Replay
          </button>
          <span role="status" aria-live={running ? "off" : "polite"} className="ml-auto font-mono text-xs text-muted-foreground">
            Step {shown} of {total}
          </span>
        </div>
        <ol className="space-y-1 text-sm">
          {edges.map((edge, i) => (
            <li key={i}>
              <button
                type="button"
                aria-current={step !== null && shown === i + 1 ? "step" : undefined}
                onClick={() => goTo(i + 1)}
                className="flex w-full gap-3 rounded-md px-2 py-1.5 text-left hover:bg-accent aria-[current=step]:bg-accent"
              >
                <span className="font-mono text-muted-foreground">{i + 1}</span>
                <span>{edge[3]}</span>
              </button>
            </li>
          ))}
        </ol>
      </figcaption>
    </motion.figure>
  );
}
