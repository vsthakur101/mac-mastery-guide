import * as runtime from "react/jsx-runtime";
import { Children, isValidElement, type ComponentProps, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import type { BlockKind } from "@/components/book/paginate";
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

// Cross-links between guides use client navigation, so the reader keeps its
// place in history.
function MDXLink({ href = "", ...props }: ComponentProps<"a">) {
  return href.startsWith("/") ? <Link href={href} {...props} /> : <a href={href} {...props} />;
}

const sharedComponents: MDXComponentMap = {
  a: MDXLink,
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

function compileMDX(code: string): ComponentType<{ components?: MDXComponentMap }> {
  const fn = new Function(code);
  return fn({ ...runtime }).default;
}

function textOf(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
}

// The guide as a list of top-level blocks, for the book reader to paginate.
// Headings, and lines ending in a colon, stay with whatever follows them.
export function renderMDXBlocks(code: string) {
  const Component = compileMDX(code) as (props: { components: MDXComponentMap }) => ReactNode;
  const tree = Component({ components: sharedComponents });
  const nodes =
    isValidElement<{ children?: ReactNode }>(tree) && tree.type === runtime.Fragment
      ? Children.toArray(tree.props.children)
      : [tree];
  const blocks = nodes.filter((node) => typeof node !== "string" || node.trim() !== "");
  const kinds = blocks.map((node): BlockKind => {
    if (!isValidElement(node)) return "block";
    if (typeof node.type === "string" && /^h[1-6]$/.test(node.type)) return "heading";
    return node.type === "p" && textOf(node).trimEnd().endsWith(":") ? "heading" : "block";
  });
  return { blocks, kinds };
}

export function MDXContent({
  code,
  components,
}: {
  code: string;
  components?: MDXComponentMap;
}) {
  const Component = compileMDX(code);
  // This is a Server Component rendered once per request, not a reactive
  // client component re-rendering on state changes, so a fresh function
  // reference each call has no "lost state" consequence — the lint rule
  // can't tell the two cases apart.
  // eslint-disable-next-line react-hooks/static-components
  return <Component components={{ ...sharedComponents, ...components }} />;
}
