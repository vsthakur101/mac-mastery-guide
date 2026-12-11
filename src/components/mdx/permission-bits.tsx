"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "./use-reduced-motion";

// The interactive rwx/octal visualizer for Module 2's permission guides —
// see docs/05-COMPONENT-SPEC.md. `initial` is a 9-character rwx string like
// "rwxr-xr-x" (owner, group, other, 3 characters each).
const GROUPS = ["owner", "group", "other"] as const;
const BITS = ["r", "w", "x"] as const;

function parse(initial: string): boolean[][] {
  const chars = initial.replace(/[^rwx-]/g, "").padEnd(9, "-").slice(0, 9);
  return GROUPS.map((_, g) =>
    BITS.map((bit, b) => chars[g * 3 + b] === bit),
  );
}

function toSymbolic(bits: boolean[][]): string {
  return bits
    .map((group) => group.map((on, i) => (on ? BITS[i] : "-")).join(""))
    .join("");
}

function toOctal(bits: boolean[][]): string {
  return bits
    .map((group) => group.reduce((sum, on, i) => sum + (on ? [4, 2, 1][i] : 0), 0))
    .join("");
}

export function PermissionBits({ initial = "rwxr-xr-x" }: { initial?: string }) {
  const [bits, setBits] = useState(() => parse(initial));
  const reducedMotion = useReducedMotion();

  function toggle(groupIndex: number, bitIndex: number) {
    setBits((prev) =>
      prev.map((group, g) =>
        g !== groupIndex
          ? group
          : group.map((on, b) => (b === bitIndex ? !on : on)),
      ),
    );
  }

  const octal = toOctal(bits);

  return (
    <div data-interactive="" className="my-6 rounded-lg border p-4">
      <div className="grid grid-cols-3 gap-4 text-center">
        {GROUPS.map((groupName, g) => (
          <div key={groupName}>
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {groupName}
            </p>
            <div className="flex justify-center gap-1">
              {BITS.map((bit, b) => {
                const on = bits[g][b];
                return (
                  <motion.button
                    key={bit}
                    type="button"
                    onClick={() => toggle(g, b)}
                    whileTap={reducedMotion ? undefined : { scale: 0.9 }}
                    aria-pressed={on}
                    aria-label={`${groupName} ${bit}`}
                    className={`flex h-9 w-9 items-center justify-center rounded-md border font-mono text-sm font-medium transition-colors ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    {bit}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col items-center gap-1 border-t pt-4 text-center">
        <p className="font-mono text-lg">
          {toSymbolic(bits)} <span className="text-muted-foreground">({octal})</span>
        </p>
        <p className="font-mono text-sm text-muted-foreground">
          chmod {octal} file
        </p>
      </div>
    </div>
  );
}
