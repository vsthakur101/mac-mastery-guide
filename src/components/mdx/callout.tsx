import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const STYLES = {
  tip: "border-primary bg-primary/8",
  warning: "border-amber-600 bg-amber-600/10",
  pitfall: "border-destructive bg-destructive/10",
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
        "my-6 border-l-4 px-4 py-3 text-[0.92em] leading-relaxed",
        STYLES[type],
      )}
    >
      <p className="mb-1 font-sans text-xs font-semibold tracking-wide uppercase opacity-80">
        {LABELS[type]}
      </p>
      <div className="[&>p]:m-0">{children}</div>
    </div>
  );
}

export function Pitfall({ children }: { children: ReactNode }) {
  return <Callout type="pitfall">{children}</Callout>;
}
