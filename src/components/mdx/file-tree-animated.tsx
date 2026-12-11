"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "./use-reduced-motion";

// An animated directory tree for filesystem-heavy guides — see
// docs/05-COMPONENT-SPEC.md. The spec's original sketch only had a `root`
// label with no way to describe structure; finalized here as `root` (the
// label shown at the top) plus `tree` (the actual nested children), since a
// guide author has to supply real folder/file data to show anything.
export type TreeEntry = {
  name: string;
  type: "dir" | "file";
  children?: TreeEntry[];
};

export function FileTreeAnimated({
  root,
  tree,
  highlight = [],
  expandedByDefault = [],
}: {
  root: string;
  tree: TreeEntry[];
  highlight?: string[];
  expandedByDefault?: string[];
}) {
  return (
    <div data-interactive="" className="my-6 rounded-lg border p-4 font-mono text-sm">
      <p className="mb-2 text-muted-foreground">{root}</p>
      <TreeLevel
        entries={tree}
        path=""
        highlight={highlight}
        expandedByDefault={expandedByDefault}
      />
    </div>
  );
}

function TreeLevel({
  entries,
  path,
  highlight,
  expandedByDefault,
}: {
  entries: TreeEntry[];
  path: string;
  highlight: string[];
  expandedByDefault: string[];
}) {
  return (
    <ul className="space-y-0.5 pl-4">
      {entries.map((entry) => {
        const entryPath = path ? `${path}/${entry.name}` : entry.name;
        return (
          <TreeNode
            key={entryPath}
            entry={entry}
            path={entryPath}
            highlight={highlight}
            expandedByDefault={expandedByDefault}
          />
        );
      })}
    </ul>
  );
}

function TreeNode({
  entry,
  path,
  highlight,
  expandedByDefault,
}: {
  entry: TreeEntry;
  path: string;
  highlight: string[];
  expandedByDefault: string[];
}) {
  const hasChildren = entry.type === "dir" && !!entry.children?.length;
  const [expanded, setExpanded] = useState(expandedByDefault.includes(path));
  const isHighlighted = highlight.includes(path);
  const reducedMotion = useReducedMotion();

  return (
    <li>
      <button
        type="button"
        disabled={!hasChildren}
        onClick={() => setExpanded((e) => !e)}
        className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-left ${
          isHighlighted ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : ""
        } ${hasChildren ? "hover:bg-accent" : "cursor-default"}`}
      >
        <span className="w-3 shrink-0 text-muted-foreground">
          {hasChildren ? (expanded ? "▾" : "▸") : entry.type === "dir" ? "▸" : ""}
        </span>
        <span>{entry.name}</span>
      </button>
      <AnimatePresence initial={false}>
        {hasChildren && expanded && (
          <motion.div
            initial={reducedMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <TreeLevel
              entries={entry.children!}
              path={path}
              highlight={highlight}
              expandedByDefault={expandedByDefault}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
