/**
 * Every page sits on its own dark scene in SIMPL's colours. Between pages the background and three
 * soft colour fields travel to their new place, so a page change reads as one continuous move.
 */
export type SceneKey =
  | "cover" | "total" | "months" | "people" | "week" | "weekend" | "clock" | "read" | "done"
  | "records" | "word" | "text" | "talk" | "awards" | "awards2" | "origin" | "letter" | "outro";

type Field = { color: string; x: string; y: string; scale: number };
export type Scene = { bg: string; fields: [Field, Field, Field] };
const f = (color: string, x: string, y: string, scale: number): Field => ({ color, x, y, scale });

export const SCENES: Record<SceneKey, Scene> = {
  cover: { bg: "#04140d", fields: [f("#33765b", "-36%", "-30%", 1.2), f("#8cac79", "44%", "34%", 0.8), f("#1d5a42", "-20%", "66%", 0.7)] },
  total: { bg: "#06201a", fields: [f("#2f8a63", "34%", "-38%", 1.15), f("#c5dbb8", "-44%", "40%", 0.6), f("#0f3d2b", "40%", "62%", 1)] },
  months: { bg: "#071a12", fields: [f("#33765b", "-38%", "-20%", 1.05), f("#d2ac76", "46%", "-42%", 0.6), f("#123f2e", "20%", "62%", 1.1)] },
  people: { bg: "#0d170f", fields: [f("#8cac79", "40%", "-34%", 1), f("#d2ac76", "-46%", "22%", 0.7), f("#33765b", "6%", "70%", 0.9)] },
  week: { bg: "#06171a", fields: [f("#3f8f7a", "-34%", "-34%", 1.1), f("#8ba9cf", "46%", "18%", 0.7), f("#0e3a30", "-8%", "72%", 0.9)] },
  weekend: { bg: "#100c1a", fields: [f("#84639c", "-30%", "-30%", 1), f("#b095c4", "44%", "26%", 0.6), f("#1d5a42", "-16%", "70%", 0.9)] },
  clock: { bg: "#06111a", fields: [f("#506f98", "36%", "-40%", 1.1), f("#8ba9cf", "-44%", "30%", 0.6), f("#33765b", "30%", "64%", 0.8)] },
  read: { bg: "#05190f", fields: [f("#33765b", "-34%", "-12%", 1.1), f("#45c28f", "44%", "-44%", 0.7), f("#0e3a2a", "22%", "62%", 1.1)] },
  done: { bg: "#04140d", fields: [f("#8cac79", "44%", "-30%", 0.9), f("#33765b", "-46%", "26%", 1.15), f("#c5dbb8", "8%", "72%", 0.5)] },
  records: { bg: "#08160f", fields: [f("#45c28f", "-36%", "-34%", 0.95), f("#d2ac76", "40%", "48%", 0.8), f("#1d5a42", "36%", "-10%", 0.9)] },
  word: { bg: "#190d11", fields: [f("#a46171", "-32%", "-32%", 1.05), f("#cf98a3", "46%", "18%", 0.6), f("#33765b", "-8%", "72%", 0.8)] },
  text: { bg: "#17120a", fields: [f("#9b7340", "34%", "-36%", 1.05), f("#efd4b0", "-44%", "34%", 0.5), f("#33765b", "36%", "66%", 0.8)] },
  talk: { bg: "#08121d", fields: [f("#506f98", "-38%", "-30%", 1.05), f("#c2d5ee", "44%", "22%", 0.5), f("#33765b", "-10%", "70%", 0.9)] },
  awards: { bg: "#120f07", fields: [f("#b8892e", "-30%", "-30%", 1), f("#f0cf7a", "44%", "24%", 0.55), f("#33765b", "-16%", "70%", 0.9)] },
  awards2: { bg: "#0f0a17", fields: [f("#84639c", "34%", "-34%", 1), f("#d8c4e8", "-44%", "28%", 0.5), f("#33765b", "20%", "70%", 0.9)] },
  origin: { bg: "#04140d", fields: [f("#33765b", "30%", "-42%", 1.25), f("#8cac79", "-44%", "10%", 0.7), f("#c5dbb8", "30%", "64%", 0.5)] },
  letter: { bg: "#150b10", fields: [f("#a46171", "-30%", "-36%", 1.1), f("#f0cf7a", "42%", "34%", 0.45), f("#33765b", "-12%", "74%", 0.95)] },
  outro: { bg: "#245c45", fields: [f("#8cac79", "-32%", "-36%", 1.1), f("#123f2e", "42%", "46%", 1.25), f("#c5dbb8", "-36%", "72%", 0.45)] },
};
