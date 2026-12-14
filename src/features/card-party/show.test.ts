import { describe, expect, it } from "vitest";
import { MEME_CUTS, MEME_MS, SHOW, SHOW_MS } from "./show";

describe("running order of the party", () => {
  it("stays a short interruption and ends with silence", () => {
    // The interface needs about another second to fly back together.
    expect(SHOW_MS).toBeGreaterThanOrEqual(15_000);
    expect(SHOW_MS).toBeLessThanOrEqual(19_000);
    expect(SHOW.at(-1)?.scene).toBe("silence");
  });

  it("never cuts faster than the flash limit of three per second", () => {
    expect(MEME_MS).toBeGreaterThan(340);
    expect(MEME_MS * MEME_CUTS).toBe(SHOW.find(({ scene }) => scene === "memes")?.ms);
  });
});
