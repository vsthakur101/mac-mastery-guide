"use client";

import { useEffect, useId, useRef, useState } from "react";

// Renders a ```mermaid fenced block (routed here by
// src/lib/remark-mermaid.ts) client-side, themed to match light/dark mode.
//
// Simplification for Phase 2: re-themes once per mount by reading the
// current `dark` class, not reactively on every theme toggle — acceptable
// since a toggle is rare relative to reading a guide, and the user can
// reload to see a diagram re-themed. Pan/zoom for large diagrams (noted in
// docs/05-COMPONENT-SPEC.md) is deferred, not yet built.
export function Mermaid({ chart }: { chart: string }) {
  const rawId = useId();
  const id = useRef(`mermaid-${rawId.replace(/[:_]/g, "")}`);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      const { default: mermaid } = await import("mermaid");
      const isDark = document.documentElement.classList.contains("dark");
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: isDark ? "dark" : "default",
      });
      try {
        const result = await mermaid.render(id.current, chart);
        if (!cancelled) setSvg(result.svg);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render diagram");
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [chart]);

  if (error) {
    return (
      <pre className="my-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300">
        Mermaid render error: {error}
      </pre>
    );
  }

  return (
    <div className="my-6 overflow-x-auto rounded-lg border p-4">
      {svg ? (
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <p data-pending="" className="text-sm text-muted-foreground">Rendering diagram…</p>
      )}
    </div>
  );
}
