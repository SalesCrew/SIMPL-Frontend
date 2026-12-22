/* The word cloud: every word gets a size by how often it was used, then finds the free spot nearest to the
   middle, biggest first. Lengths are in cqw (the story is 100 wide), measured from the middle of the cloud. */

export type CloudWord = { w: string; n: number };
export type PlacedWord = CloudWord & { x: number; y: number; size: number; width: number; upright: boolean };
/** Width of a word at font size 1. */
export type Measure = (word: string) => number;

const EDGE = 50;
/** Small words may run over the left and right edge this far, like in a printed cloud. */
const BLEED = 6;
/** Air between two words: more from word to word than from line to line. */
const GAP = 0.7;
const GAP_ALONG = 1.9;
const TOP = 0.37; // from the middle of the line up to the capitals, and down to the baseline
const roughly: Measure = (word) => word.length * 0.56;

export type Box = { l: number; r: number; t: number; b: number };
export const hits = (a: Box, b: Box) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

function inkOf(word: string, size: number, width: number, upright: boolean): Box {
  const up = (/[ÄÖÜ]/.test(word) ? TOP + 0.17 : TOP) * size + GAP / 2;
  const down = (/[gjpqyQ]/.test(word) ? TOP + 0.19 : TOP) * size + GAP / 2;
  const half = width / 2 + GAP_ALONG / 2;
  // Upright words read from bottom to top: their capitals point left.
  return upright ? { l: -up, r: down, t: -half, b: half } : { l: -half, r: half, t: -up, b: down };
}

/** The room a placed word needs, air included. */
export function inkBox(p: PlacedWord): Box {
  const ink = inkOf(p.w, p.size, p.width, p.upright);
  return { l: p.x + ink.l, r: p.x + ink.r, t: p.y + ink.t, b: p.y + ink.b };
}

/** One try at a given size. Gives up (null) as soon as more than `spare` words found no room. */
function place(words: CloudWord[], height: number, scale: number, measure: Measure, spare: number): PlacedWord[] | null {
  const max = words[0].n;
  const top = Math.min(20, 82 / measure(words[0].w));
  const boxes: Box[] = [];
  const placed: PlacedWord[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const unit = measure(word.w);
    // The winner fills the width; nobody else comes close to it, even with as many mentions.
    const size = i === 0 ? top : Math.min(top * 0.72, (2.1 + 8.6 * (word.n / max) ** 1.05) * scale);
    const width = unit * size;
    const upright = i > 5 && i % 4 === 2 && width < height * 0.3;
    const ink = inkOf(word.w, size, width, upright);
    const bleed = i > 12 ? BLEED : -3;
    let found = false;
    // An oval spiral as tall as the room, starting on another side for every word.
    for (let step = 0; step < 1500 && !found; step++) {
      const turn = step * 0.21;
      const far = step * 0.045;
      const x = Math.cos(turn + i * 2.4) * far;
      const y = Math.sin(turn + i * 2.4) * far * Math.max(1, height / (2 * EDGE));
      const box = { l: x + ink.l, r: x + ink.r, t: y + ink.t, b: y + ink.b };
      if (box.l < -EDGE - bleed || box.r > EDGE + bleed || box.t < -height / 2 || box.b > height / 2) continue;
      if (boxes.some((other) => hits(box, other))) continue;
      boxes.push(box);
      placed.push({ ...word, x, y, size, width, upright });
      found = true;
    }
    if (!found && i + 1 - placed.length > spare) return null;
  }
  return placed;
}

const SCALES = [1.5, 1.35, 1.2, 1.1, 1, 0.9, 0.8];
const MOST = 90;

/** The largest cloud in which nearly every word finds room. Words come most used first. */
export function layoutCloud(all: CloudWord[], height: number, measure: Measure = roughly): PlacedWord[] {
  const words = all.slice(0, MOST);
  if (!words.length) return [];
  const spare = Math.floor(words.length * 0.06);
  for (const scale of SCALES) {
    const placed = place(words, height, scale, measure, spare);
    if (placed) return placed;
  }
  // Too little room even for small words: show the ones that fit.
  return place(words, height, SCALES[SCALES.length - 1], measure, words.length) ?? [];
}
