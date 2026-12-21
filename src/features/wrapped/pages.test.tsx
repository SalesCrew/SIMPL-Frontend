import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PERSONAL_ANALYTICS_OWNER_ID } from "../personal-analytics/access";
import { buildPages } from "./pages";
import { canSeeWrapped } from "./source";
import type { WrappedStats } from "./types";

// Made-up numbers: the real snapshot stays out of the public repository.
const stats: WrappedStats = {
  year: 2030, workspace: "Testraum", since: "2030-03-04", asOf: "2030-12-20", cards: 120, done: 110, open: 10, comments: 40,
  months: [{ m: "2030-03", created: 20, done: 10 }, { m: "2030-04", created: 60, done: 55 }, { m: "2030-05", created: 40, done: 45 }],
  creators: [{ name: "Ada", n: 50 }, { name: "Ben", n: 40 }, { name: "Cleo", n: 20 }, { name: "Dan", n: 10 }],
  weekdays: { created: [30, 20, 20, 20, 25, 3, 2], done: [20, 30, 20, 20, 20, 0, 0] },
  hours: { created: Array.from({ length: 24 }, (_, h) => (h === 9 ? 30 : h > 7 && h < 18 ? 9 : 0)), done: Array(24).fill(4) },
  latestDone: "23:10",
  read: { medianMinutes: 200, withinHour: 30, withinFive: 5, total: 100 },
  speed: { medianHours: 5.4, sameDay: 60, total: 110, longestDays: 90, recordDay: { date: "2030-04-02", n: 9 } },
  words: [{ w: "Login", n: 7 }, { w: "Liste", n: 4 }, { w: "Export", n: 3 }],
  text: { descriptions: 9000, comments: 3600, screenshots: 12 },
  discussed: { title: "Eine Karte mit sehr vielen Kommentaren", by: "Ben", comments: 8 },
  milestones: [{ k: 1, by: "Ada", date: "2030-03-04", title: "Start" }, { k: 100, by: "Ben", date: "2030-11-01" }],
  records: {
    fastest: { title: "Tippfehler im Login", by: "Cleo", seconds: 95, date: "2030-04-01" },
    slowest: { title: "Großes Umbauprojekt", by: "Dan", days: 90, date: "2030-03-05", done: "2030-06-03" },
  },
  awards: [[{ icon: "heart", tone: "rose", title: "Nett", name: "Ada", value: "3", note: "mal bitte" }]],
};

const render = (s: WrappedStats) => buildPages(s).map((p) => ({ key: p.key, label: p.label, html: renderToStaticMarkup(<>{p.render({ restart: () => {}, close: () => {} })}</>) }));

describe("SIMPL Wrapped", () => {
  it("renders every page from the numbers, with the letter right before the end", () => {
    const pages = render(stats);
    expect(pages.map((p) => p.key)).toEqual([
      "cover", "total", "months", "people", "week", "weekend", "clock", "read", "done", "records",
      "word", "text", "talk", "awards-0", "origin", "letter", "outro",
    ]);
    const text = (key: string) => pages.find((p) => p.key === key)!.html;
    expect(text("months")).toContain("April");
    expect(text("people")).toContain("Ada");
    expect(text("weekend")).toContain("fast");
    expect(pages.find((p) => p.key === "read")!.label).toContain("3 Stunden");
    expect(text("records")).toContain("1:35");
    expect(text("records")).toContain("Gut Ding braucht Weile.");
    expect(text("letter")).toContain("120 Karten");
    expect(text("done")).toContain("≈ 3"); // 110 cards in 41.6 weeks
    for (const p of pages) expect(p.label.length).toBeGreaterThan(10);
  });

  it("leaves out the records page when there are no records", () => {
    const keys = buildPages({ ...stats, records: undefined }).map((p) => p.key);
    expect(keys).not.toContain("records");
  });

  it("is only for Kilian for now", () => {
    expect(canSeeWrapped(PERSONAL_ANALYTICS_OWNER_ID)).toBe(true);
    expect(canSeeWrapped("8bed383e-0000-0000-0000-000000000000")).toBe(false);
    expect(canSeeWrapped("")).toBe(false);
  });
});
