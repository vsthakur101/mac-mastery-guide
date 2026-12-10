import { defineConfig, defineCollection, s } from "velite";
import rehypePrettyCode from "rehype-pretty-code";
import remarkGfm from "remark-gfm";
import { remarkMermaid } from "./src/lib/remark-mermaid";

// Mirrors docs/04-DATA-MODEL.md §1 (frontmatter contract) and
// docs/02-CONTENT-OUTLINE.md (the 10 module slugs).
const MODULES = [
  "orientation",
  "shell",
  "filesystem",
  "processes-kernel",
  "networking",
  "security",
  "system-config",
  "dev-tooling",
  "automation",
  "troubleshooting",
] as const;

const guides = defineCollection({
  name: "Guide",
  pattern: "guides/**/*.mdx",
  schema: s
    .object({
      title: s.string().max(140),
      slug: s.slug("guides"),
      module: s.enum(MODULES),
      order: s.number(),
      difficulty: s.enum(["beginner", "intermediate", "advanced"]),
      summary: s.string().max(280),
      commands: s.array(s.string()).default([]),
      tags: s.array(s.string()).default([]),
      related: s.array(s.string()).default([]),
      macosVersions: s.array(s.string()).default([]),
      lastVerified: s.isodate(),
      status: s.enum(["draft", "published", "needs-review"]).default("draft"),
      code: s.mdx(),
      excerpt: s.excerpt(),
      metadata: s.metadata(),
    })
    .transform((data) => ({ ...data, permalink: `/guides/${data.slug}` })),
});

export default defineConfig({
  root: "content",
  collections: { guides },
  mdx: {
    remarkPlugins: [remarkGfm, remarkMermaid],
    rehypePlugins: [
      [
        rehypePrettyCode,
        {
          theme: { dark: "github-dark", light: "github-light" },
          keepBackground: false,
        },
      ],
    ],
  },
});
