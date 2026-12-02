// The 5 × 7 block font of the game's intro (vox-client intro::glyph), shared by
// the SVG wordmark and the three.js Ink Drop scene. No React here: the client
// bundle imports it.
export const GLYPHS: Record<string, string[]> = {
  A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  C: [" ####", "#    ", "#    ", "#    ", "#    ", "#    ", " ####"],
  E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
  H: ["#   #", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  I: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "#####"],
  K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"],
  M: ["#   #", "## ##", "# # #", "#   #", "#   #", "#   #", "#   #"],
  N: ["#   #", "##  #", "# # #", "#  ##", "#   #", "#   #", "#   #"],
  " ": ["  ", "  ", "  ", "  ", "  ", "  ", "  "],
};

/** Cells of the wordmark (y = 0 is the top row), and its width in cells, without the dot. */
export function wordmarkCells(text = "MACHINE INK") {
  const cells: { x: number; y: number }[] = [];
  let x = 0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, y) => [...row].forEach((c, dx) => c === "#" && cells.push({ x: x + dx, y })));
    x += g[0].length + 1;
  }
  return { cells, width: x - 1 };
}
