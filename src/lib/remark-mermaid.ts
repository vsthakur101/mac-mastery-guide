import { visit } from "unist-util-visit";
import type { Root } from "mdast";

// Rewrites fenced ```mermaid code blocks into `<Mermaid chart="...">` MDX
// JSX nodes, before rehype-pretty-code ever sees them — so Shiki never
// tries (and fails) to syntax-highlight diagram source, and guide authors
// never write the <Mermaid> tag by hand. See docs/05-COMPONENT-SPEC.md.
export function remarkMermaid() {
  return (tree: Root) => {
    visit(tree, "code", (node, index, parent) => {
      if (node.lang !== "mermaid" || !parent || index == null) return;
      parent.children[index] = {
        type: "mdxJsxFlowElement",
        name: "Mermaid",
        attributes: [
          { type: "mdxJsxAttribute", name: "chart", value: node.value },
        ],
        children: [],
        // mdast-util-mdx-jsx requires `data` to be absent or this shape;
        // leaving it undefined is fine.
      } as unknown as (typeof parent.children)[number];
    });
  };
}
