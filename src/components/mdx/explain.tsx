import type { ReactNode } from "react";

// A static annotated breakdown — e.g. explaining what each digit of a
// chmod mode means. Distinct from <PermissionBits>, which is interactive;
// <Explain> is for "here's what this specific example means" prose.
export function Explain({ of, children }: { of: string; children: ReactNode }) {
  return (
    <div className="my-6 rounded-lg border bg-muted/30 p-4">
      <p className="mb-3 font-mono text-sm font-semibold">{of}</p>
      <dl className="space-y-2">{children}</dl>
    </div>
  );
}

export function Bit({
  position,
  value,
  meaning,
}: {
  position: string;
  value: string;
  meaning: string;
}) {
  return (
    <div className="flex items-baseline gap-3 text-sm">
      <dt className="w-20 shrink-0 font-medium capitalize text-muted-foreground">
        {position}
      </dt>
      <dd className="m-0">
        <code className="rounded bg-muted px-1 py-0.5 font-mono">{value}</code>{" "}
        — {meaning}
      </dd>
    </div>
  );
}
