import * as runtime from "react/jsx-runtime";
import type { ComponentType } from "react";
import { Callout, Pitfall } from "./callout";
import { Terminal } from "./terminal";

// Velite compiles each guide's MDX body to a "function-body" JS string
// (the `code` field from `s.mdx()`). Running it ourselves, rather than
// shipping @next/mdx's own MDX pipeline, is what lets content stay in
// files while still being validated/indexed by Velite+SQLite.
// See docs/01-ARCHITECTURE.md §2.
const sharedComponents = {
  Callout,
  Pitfall,
  Terminal,
};

function useMDXComponent(code: string): ComponentType<{ components?: Record<string, ComponentType> }> {
  const fn = new Function(code);
  return fn({ ...runtime }).default;
}

export function MDXContent({
  code,
  components,
}: {
  code: string;
  components?: Record<string, ComponentType>;
}) {
  const Component = useMDXComponent(code);
  return <Component components={{ ...sharedComponents, ...components }} />;
}
