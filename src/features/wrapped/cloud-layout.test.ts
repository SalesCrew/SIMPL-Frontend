import { describe, expect, it } from "vitest";
import { hits, inkBox, layoutCloud } from "./cloud-layout";

// Made-up words: the real ones stay out of the public repository.
const SYLLABLES = ["ta", "ber", "lin", "mo", "sch", "ung", "ka", "rei", "fen", "do"];
const many = (count: number) => Array.from({ length: count }, (_, i) => ({
  w: `${SYLLABLES[i % 10]}${SYLLABLES[(i * 3 + 1) % 10]}${i % 3 ? SYLLABLES[(i * 7 + 2) % 10] : ""}${i}`.replace(/^./, (c) => c.toUpperCase()),
  n: Math.max(2, Math.round(40 / (1 + i * 0.35))),
}));

describe("word cloud layout", () => {
  it("puts the winner in the middle as the biggest word and finds room for nearly all the others", () => {
    for (const height of [90, 120, 150]) {
      const words = many(70);
      const placed = layoutCloud(words, height);
      expect(placed.length).toBeGreaterThanOrEqual(66);
      expect(placed[0]).toMatchObject({ w: words[0].w, x: 0, y: 0, upright: false });
      expect(Math.max(...placed.slice(1).map((p) => p.size))).toBeLessThan(placed[0].size * 0.75);
      // More mentions never means a smaller word.
      placed.slice(1).forEach((p, i, rest) => i && expect(p.size).toBeLessThanOrEqual(rest[i - 1].size));
    }
  });

  it("never lets two words touch, and only small words run over the edge, and only a little", () => {
    const placed = layoutCloud(many(80), 130);
    const boxes = placed.map(inkBox);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)));
    boxes.forEach((box, i) => {
      expect(box.t).toBeGreaterThanOrEqual(-65);
      expect(box.b).toBeLessThanOrEqual(65);
      expect(Math.max(-box.l, box.r)).toBeLessThanOrEqual(i > 12 ? 56 : 47);
    });
    expect(boxes.some((box) => box.l < -50 || box.r > 50)).toBe(true);
    expect(placed.some((p) => p.upright)).toBe(true);
  });

  it("works with a handful of words, with a tie at the top, with a very long winner and with far too many", () => {
    expect(layoutCloud([], 120)).toEqual([]);
    expect(layoutCloud([{ w: "Login", n: 7 }], 120).map((p) => p.w)).toEqual(["Login"]);
    const tie = layoutCloud([{ w: "Donaudampfschifffahrtskapitän", n: 9 }, { w: "Export", n: 9 }, { w: "Liste", n: 9 }], 120);
    expect(tie.map((p) => p.w)).toEqual(["Donaudampfschifffahrtskapitän", "Export", "Liste"]);
    expect(tie[0].width).toBeLessThanOrEqual(82.01);
    expect(tie[1].size).toBeLessThan(tie[0].size);
    expect(layoutCloud(many(400), 120).length).toBeLessThanOrEqual(90);
    // Hardly any room: whatever fits, never an error.
    expect(layoutCloud(many(60), 12).length).toBeLessThan(60);
  });
});
