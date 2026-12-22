import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PERSONAL_ANALYTICS_OWNER_ID } from "../personal-analytics/access";
import { buildPages } from "./pages";
import { StoryPlayer } from "./Player";
import { canPreviewWrapped, isWrappedStats, withProjects, WRAPPED_STARTS_AT } from "./source";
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
  awards: [[{ icon: "spark", tone: "green", title: "Funke", name: "Bo", value: "X", note: "angestoßen" }, { icon: "heart", tone: "rose", title: "Nett", name: "Ada", value: "3", note: "mal bitte" }]],
  projects: [
    { name: "Alpha", cards: 30, label: "Alpha App", stage: "produktion", logo: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E" },
    { name: "Beta", cards: 12, stage: "test" },
    { name: "Gamma", cards: 4, stage: "planung" },
  ],
};

const render = (s: WrappedStats) => buildPages(s).map((p) => ({ key: p.key, label: p.label, html: renderToStaticMarkup(<>{p.render({ restart: () => {}, close: () => {} })}</>) }));

describe("SIMPL Wrapped", () => {
  it("renders every page from the numbers, with the letter and Christmas right before the end", () => {
    const pages = render(stats);
    expect(pages.map((p) => p.key)).toEqual([
      "cover", "total", "months", "projects", "people", "week", "clock", "read", "done", "records",
      "word", "text", "talk", "awards-0", "origin", "letter", "xmas", "sign", "outro",
    ]);
    const text = (key: string) => pages.find((p) => p.key === key)!.html;
    expect(text("months")).toContain("April");
    expect(text("people")).toContain("Ada");
    expect(pages.find((p) => p.key === "read")!.label).toContain("3 Stunden");
    expect(text("records")).toContain("1:35");
    expect(text("records")).toContain("Gut Ding braucht Weile.");
    expect(text("letter")).toContain("120 Karten");
    expect(text("done")).toContain("≈ 3"); // 110 cards in 41.6 weeks
    expect(pages.find((p) => p.key === "projects")!.label).toContain("3 Projekte dieses Jahr");
    expect(text("projects")).toContain("Alpha App");
    expect(text("projects")).toContain("In Testphase");
    expect(text("projects")).toContain("schon in Produktion");
    expect(text("outro")).toContain("Projekte");
    // The word cloud: the winner is marked, every word is there.
    expect(text("word")).toMatch(/class="win"[^>]*>Login</);
    expect(text("word")).toMatch(/class="t0"[^>]*>Liste</);
    expect(text("word")).toContain(">Export<");
    expect(text("xmas")).toContain("Weihnachten");
    expect(text("xmas")).toContain("Rutsch!");
    expect(text("sign")).toContain('aria-label="SIMPL"'); // the logo sting, between Christmas and the outro
    expect(text("sign")).toContain("Wrapped 2030");
    expect(text("awards-0")).toContain("lucide-sparkles"); // the spark icon renders, not an empty circle
    for (const p of pages) {
      expect(p.label.length).toBeGreaterThan(10);
      // No dashes anywhere the team reads or hears.
      expect(p.html + p.label).not.toMatch(/[–—]/);
    }
  });

  it("leaves out the records and projects pages when that data is missing", () => {
    const keys = buildPages({ ...stats, records: undefined, projects: undefined }).map((p) => p.key);
    expect(keys).not.toContain("records");
    expect(keys).not.toContain("projects");
  });

  it("adds names, stages and logos to the projects and drops anything unsafe", () => {
    const merged = withProjects({ ...stats, projects: [{ name: "Alpha", cards: 3 }, { name: "Beta", cards: 2 }, { name: 5, cards: 1 } as never] }, {
      projects: {
        Alpha: { label: "Alpha App", stage: "test", logo: "https://tracker.example/logo.png" },
        Beta: { stage: "fertig", logo: "/images/simple-mark.png" },
      },
    });
    expect(merged.projects).toEqual([
      { name: "Alpha", cards: 3, label: "Alpha App", stage: "test", logo: undefined },
      { name: "Beta", cards: 2, label: undefined, stage: undefined, logo: "/images/simple-mark.png" },
    ]);
  });

  it("adds apps that only live in the extras, after the counted ones and in their order", () => {
    const merged = withProjects({ ...stats, projects: [{ name: "Alpha", cards: 3 }] }, {
      projects: {
        Zed: { label: "Zed Tool", stage: "test", order: 2, kind: "tool", logo: "/images/zed.png", fill: true },
        Yon: { stage: "arbeit", order: 1, kind: "app", fill: true, logo: "javascript:alert(1)" },
        Nope: { label: "Ohne Phase" },
      },
    });
    expect(merged.projects?.map((p) => [p.name, p.cards, p.stage])).toEqual([["Alpha", 3, undefined], ["Yon", 0, "arbeit"], ["Zed", 0, "test"]]);
    expect(merged.projects?.map((p) => [p.name, p.kind, p.fill, p.logo])).toEqual([
      ["Alpha", undefined, undefined, undefined],
      ["Yon", undefined, undefined, undefined],
      ["Zed", "tool", true, "/images/zed.png"],
    ]);
    const html = renderToStaticMarkup(<>{buildPages(merged).find((p) => p.key === "projects")!.render({ restart: () => {}, close: () => {} })}</>);
    expect(html).toContain("Zed Tool");
    expect(html).not.toContain("0 Karten");
  });

  it("breaks an app into a half and two quarters on three stages", () => {
    const merged = withProjects({ ...stats, projects: [{ name: "Alpha", cards: 3 }, { name: "Beta", cards: 2 }, { name: "Gamma", cards: 1 }] }, {
      projects: {
        Alpha: { stage: "arbeit", split: { half: "r", quarters: ["test", "produktion"] }, logo: "data:image/svg+xml,%3Csvg%20fill='%23123456'%3E%3C/svg%3E" },
        Beta: { stage: "produktion", split: { half: "r", quarters: ["produktion"] } },
        Gamma: { stage: "test", split: { quarters: ["test", "irgendwo"] } },
      },
    });
    expect(merged.projects?.map((p) => p.split)).toEqual([{ half: "r", quarters: ["test", "produktion"] }, undefined, undefined]);
    const page = buildPages(merged).find((p) => p.key === "projects")!;
    expect(page.label).toContain("Alpha zur Hälfte In Arbeit, ein Viertel In Testphase, ein Viertel In Produktion");
    const html = renderToStaticMarkup(<>{page.render({ restart: () => {}, close: () => {} })}</>);
    expect(html.match(/wr-app piece \w+/g)).toEqual(["wr-app piece half", "wr-app piece first", "wr-app piece second"]);
    expect(html).toContain("split-whole");
    expect(html).toContain("--c:#123456");
    const plain = html.replace(/<[^>]+>/g, "");
    expect(plain).toContain("In Arbeit½");
    expect(plain).toContain("In Testphase1¼");
    expect(plain).toContain("In Produktion1¼");
    expect(plain).toContain("1¼ laufen schon in Produktion.");
  });

  it("starts for everyone on 22 December 2026 at 18:40 in Vienna, Kilian can look earlier", () => {
    expect(new Date(WRAPPED_STARTS_AT).toISOString()).toBe("2026-12-22T17:40:00.000Z");
    expect(canPreviewWrapped(PERSONAL_ANALYTICS_OWNER_ID)).toBe(true);
    expect(canPreviewWrapped("8bed383e-0000-0000-0000-000000000000")).toBe(false);
    expect(canPreviewWrapped("")).toBe(false);
  });

  it("only accepts complete numbers from the database", () => {
    expect(isWrappedStats(stats)).toBe(true);
    expect(isWrappedStats(null)).toBe(false);
    expect(isWrappedStats({ ...stats, cards: 0 })).toBe(false);
    expect(isWrappedStats({ ...stats, hours: { created: [1, 2], done: [] } })).toBe(false);
    expect(isWrappedStats({ ...stats, discussed: undefined })).toBe(false);
  });

  it("hides the close button on the first viewing and keeps upcoming bars empty", () => {
    const pages = buildPages(stats);
    const first = renderToStaticMarkup(<StoryPlayer pages={pages} chip="SIMPL" title="x" closable={false} onClose={() => {}} />);
    const again = renderToStaticMarkup(<StoryPlayer pages={pages} chip="SIMPL" title="x" onClose={() => {}} />);
    expect(first).not.toContain('aria-label="Schließen"');
    expect(again).toContain('aria-label="Schließen"');
    expect(first.match(/scaleX\(0\)/g)).toHaveLength(pages.length - 1);
  });
});
