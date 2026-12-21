export type Tone = "green" | "blue" | "purple" | "orange" | "rose";
export type AwardIcon = "sunrise" | "scissors" | "scroll" | "heart" | "camera" | "text" | "coffee" | "message";

export interface Award {
  icon: AwardIcon;
  tone: Tone;
  title: string;
  name: string;
  value: string;
  note: string;
}

/** Everything the year story shows; one workspace, one calendar year, first names only. */
export interface WrappedStats {
  year: number;
  workspace: string;
  /** Day of the first card (ISO date). */
  since: string;
  /** Day the numbers were taken. */
  asOf: string;
  cards: number;
  done: number;
  open: number;
  comments: number;
  months: { m: string; created: number; done: number }[];
  /** Most cards first. */
  creators: { name: string; n: number }[];
  /** Monday to Sunday. */
  weekdays: { created: number[]; done: number[] };
  /** 0 to 23 o'clock, Vienna time. */
  hours: { created: number[]; done: number[] };
  latestDone: string;
  read: { medianMinutes: number; withinHour: number; withinFive: number; total: number };
  speed: { medianHours: number; sameDay: number; total: number; longestDays: number; recordDay: { date: string; n: number } };
  /** Most frequent words in card titles, most first. */
  words: { w: string; n: number }[];
  text: { descriptions: number; comments: number; screenshots: number };
  discussed: { title: string; by: string; comments: number };
  milestones: { k: number; by: string; date: string; title?: string }[];
  /** Fastest and slowest finished card. Cards that were already done when created do not count. */
  records?: {
    fastest: { title: string; by: string; seconds: number; date: string };
    slowest: { title: string; by: string; days: number; date: string; done: string };
  };
  /** Award pages, each with up to four awards. */
  awards: Award[][];
}
