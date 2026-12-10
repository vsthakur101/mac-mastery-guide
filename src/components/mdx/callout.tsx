import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const STYLES = {
  tip: "border-sky-500/40 bg-sky-500/10 text-sky-900 dark:text-sky-100",
  warning:
    "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100",
  pitfall: "border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-100",
} as const;

const LABELS = {
  tip: "Tip",
  warning: "Warning",
  pitfall: "Common mistake",
} as const;

export function Callout({
  type = "tip",
  children,
}: {
  type?: keyof typeof STYLES;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "my-6 rounded-lg border px-4 py-3 text-sm leading-relaxed",
        STYLES[type],
      )}
    >
      <p className="mb-1 text-xs font-semibold tracking-wide uppercase opacity-80">
        {LABELS[type]}
      </p>
      <div className="[&>p]:m-0">{children}</div>
    </div>
  );
}

export function Pitfall({ children }: { children: ReactNode }) {
  return <Callout type="pitfall">{children}</Callout>;
}
