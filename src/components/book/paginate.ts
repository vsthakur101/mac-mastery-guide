export type BlockKind = "heading" | "block";

// Packs measured blocks into pages. Blocks are never split, and a heading (or
// lead-in line) always travels with the block that follows it. A unit taller
// than a page gets a page to itself, which then scrolls.
export function paginate(heights: number[], kinds: BlockKind[], available: number): number[][] {
  const pages: number[][] = [[]];
  let used = 0;
  for (let start = 0; start < heights.length; ) {
    let end = start;
    let height = heights[start];
    while (kinds[end] === "heading" && end + 1 < heights.length) height += heights[++end];
    if (used > 0 && used + height > available) {
      pages.push([]);
      used = 0;
    }
    for (let i = start; i <= end; i++) pages[pages.length - 1].push(i);
    used += height;
    start = end + 1;
  }
  return pages;
}
