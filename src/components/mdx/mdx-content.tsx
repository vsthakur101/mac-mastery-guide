import * as runtime from "react/jsx-runtime";
import type { ComponentType } from "react";
import { Callout, Pitfall } from "./callout";
import { Terminal } from "./terminal";
import { Mermaid } from "./mermaid";
import { Explain, Bit } from "./explain";
import { CommandRef } from "./command-ref";
import { LessonDiagram } from "./lesson-diagram";
import { PermissionBits } from "./permission-bits";
import { FileTreeAnimated } from "./file-tree-animated";
import { FlowSteps } from "./flow-steps";

// Velite compiles each guide's MDX body to a "function-body" JS string
// (the `code` field from `s.mdx()`). Running it ourselves, rather than
// shipping @next/mdx's own MDX pipeline, is what lets content stay in
// files while still being validated/indexed by Velite+SQLite.
// See docs/01-ARCHITECTURE.md §2.
// `any` here matches @types/mdx's own `MDXComponents` type: component prop
// shapes genuinely vary (Callout vs Terminal vs plain `h1`/`p` overrides),
// and that's the documented, correct way to type an MDX component map.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MDXComponentMap = Record<string, ComponentType<any>>;

const sharedComponents: MDXComponentMap = {
  Callout,
  Pitfall,
  Terminal,
  Mermaid,
  Explain,
  Bit,
  CommandRef,
  LessonDiagram,
  PermissionBits,
  FileTreeAnimated,
  FlowSteps,
};

function useMDXComponent(code: string): ComponentType<{ components?: MDXComponentMap }> {
  const fn = new Function(code);
  return fn({ ...runtime }).default;
}

export function MDXContent({
  code,
  components,
}: {
  code: string;
  components?: MDXComponentMap;
}) {
  const Component = useMDXComponent(code);
  // This is a Server Component rendered once per request, not a reactive
  // client component re-rendering on state changes, so a fresh function
  // reference each call has no "lost state" consequence — the lint rule
  // can't tell the two cases apart.
  // eslint-disable-next-line react-hooks/static-components
  return <Component components={{ ...sharedComponents, ...components }} />;
}
