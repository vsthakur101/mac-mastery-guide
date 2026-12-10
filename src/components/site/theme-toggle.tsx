"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

// Minimal light/dark toggle for Phase 1 — no next-themes dependency yet.
// Pairs with the inline script in layout.tsx that sets the class before
// paint, so this just needs to read the class that's already there.
export function ThemeToggle() {
  const [isDark, setIsDark] = useState<boolean | null>(null);

  useEffect(() => {
    // Deliberately setting state from an effect, not computing it during
    // render: the server has no `document`, so the first client render
    // must also return `null` to match the server-rendered HTML exactly,
    // then switch to the real value right after mount. Reading
    // `document.documentElement` during render instead would read correctly
    // on the client but mismatch the server's output, which is the actual
    // bug the lint rule is otherwise right to warn about.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setIsDark(next);
  }

  return (
    <Button variant="ghost" size="sm" onClick={toggle} aria-label="Toggle theme">
      {isDark === null ? null : (
        <>
          <span>{isDark ? "☀️" : "🌙"}</span>
          <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
        </>
      )}
    </Button>
  );
}
