/** The running order. Everything plays by itself; nobody has to find the next thing to click. */
export const SHOW = [
  { scene: "blast", ms: 1500 },
  { scene: "disco", ms: 3000 },
  { scene: "hero", ms: 2800 },
  { scene: "solitaire", ms: 3000 },
  { scene: "memes", ms: 3600 },
  { scene: "everything", ms: 2900 },
  { scene: "silence", ms: 1700 },
] as const;

export type SceneName = (typeof SHOW)[number]["scene"];
export const SHOW_MS = SHOW.reduce((total, { ms }) => total + ms, 0);
/** Each meme gets the same share of its scene. */
export const MEME_CUTS = 4;
export const MEME_MS = SHOW.find(({ scene }) => scene === "memes")!.ms / MEME_CUTS;

export const random = (min: number, max: number) => min + Math.random() * (max - min);
export const pick = <T,>(items: readonly T[], index: number) => items[index % items.length];
