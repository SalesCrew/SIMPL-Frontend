import { describe, expect, it } from "vitest";
import { changelogEntries } from "./entries";
import { focusPoint, groupByMonth, markerPosition } from "./format";
import { demoCardEntries } from "./demo-links";
import { changelogMeta, entryForCard, visibleTo } from "./meta";
import { FIRST_VISIT_WINDOW_MS, isNew, latestPublishedAt, newSince, readSeen, writeSeen } from "./seen";
import type { ChangelogEntry } from "./types";

describe("changelog bundle", () => {
  it("loads every entry file newest first and bundles the same metadata", () => {
    const ids = Object.keys(import.meta.glob("./entries/*.json")).map((path) => path.slice("./entries/".length, -".json".length));
    expect(changelogEntries.map((entry) => entry.id).sort()).toEqual(ids.sort());
    const times = changelogEntries.map((entry) => Date.parse(entry.publishedAt));
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(changelogMeta).toHaveLength(changelogEntries.length);
    for (const meta of changelogMeta) {
      const entry = changelogEntries.find((item) => item.id === meta.id)!;
      expect(meta).toEqual({ id: entry.id, publishedAt: entry.publishedAt, audience: entry.audience, cardId: entry.cardId });
    }
  });
});

describe("changelog seen state", () => {
  const memory = () => {
    const values = new Map<string, string>();
    return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) };
  };

  it("treats only the last two weeks as new on a first visit, then everything after the last opened entry", () => {
    const now = Date.parse("2026-12-07T12:00:00+01:00");
    expect(newSince(null, now)).toBe(now - FIRST_VISIT_WINDOW_MS);
    expect(isNew({ publishedAt: "2026-11-20T10:00:00+01:00" }, newSince(null, now))).toBe(false);
    expect(isNew({ publishedAt: "2026-11-26T10:00:00+01:00" }, newSince(null, now))).toBe(true);
    const since = newSince("2026-12-01T09:00:00+01:00", now);
    expect(isNew({ publishedAt: "2026-12-01T09:00:00+01:00" }, since)).toBe(false);
    expect(isNew({ publishedAt: "2026-12-01T09:00:01+01:00" }, since)).toBe(true);
  });

  it("stores the newest entry per user and ignores unreadable values", () => {
    const storage = memory();
    expect(readSeen("u1", storage)).toBeNull();
    writeSeen("u1", "2026-12-07T13:10:00+01:00", storage);
    expect(readSeen("u1", storage)).toBe("2026-12-07T13:10:00+01:00");
    expect(readSeen("u2", storage)).toBeNull();
    storage.setItem("simpl.changelog.seen.u3", "kaputt");
    expect(readSeen("u3", storage)).toBeNull();
    expect(latestPublishedAt([{ publishedAt: "2026-11-26T16:15:00+01:00" }, { publishedAt: "2026-12-07T13:10:00+01:00" }])).toBe(
      "2026-12-07T13:10:00+01:00",
    );
    expect(latestPublishedAt([])).toBeNull();
  });

  it("hides admin-only entries from employees", () => {
    const entries = [{ audience: "everyone" as const }, { audience: "admin" as const }];
    expect(entries.filter(visibleTo(false))).toHaveLength(1);
    expect(entries.filter(visibleTo(true))).toHaveLength(2);
  });
});

describe("changelog layout helpers", () => {
  it("places markers on the box corner or the ellipse's upper-left point, inside the image", () => {
    expect(markerPosition({ shape: "box", x: 0.2, y: 0.3, w: 0.1, h: 0.1 })).toEqual({ x: 0.2, y: 0.3 });
    const circle = markerPosition({ shape: "circle", x: 0.4, y: 0.4, w: 0.2, h: 0.2 });
    expect(circle.x).toBeCloseTo(0.5 - 0.1 * Math.SQRT1_2);
    expect(markerPosition({ shape: "box", x: 0, y: 0, w: 0.1, h: 0.1 })).toEqual({ x: 0.02, y: 0.02 });
  });

  it("groups by Vienna month and focuses thumbnails on the first marking", () => {
    const entry = (publishedAt: string) => ({ publishedAt }) as ChangelogEntry;
    const groups = groupByMonth([entry("2026-12-01T00:30:00+01:00"), entry("2026-11-30T23:30:00+01:00")]);
    expect(groups.map((group) => group.month)).toEqual(["Dezember 2026", "November 2026"]);
    const marked = { steps: [{ annotations: [{ shape: "box", x: 0.1, y: 0.2, w: 0.2, h: 0.1, label: "a" }] }] } as ChangelogEntry;
    expect(focusPoint(marked)).toEqual({ x: 0.2, y: 0.25, zoom: 2.5 });
    expect(focusPoint({} as ChangelogEntry)).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
  });
});

describe("card megaphone", () => {
  const meta = [
    { id: "2026-12-01-a", publishedAt: "2026-12-01T10:00:00+01:00", audience: "everyone" as const, cardId: "card-1" },
    { id: "2026-12-05-b", publishedAt: "2026-12-05T10:00:00+01:00", audience: "everyone" as const, cardId: "card-1" },
    { id: "2026-12-06-c", publishedAt: "2026-12-06T10:00:00+01:00", audience: "admin" as const, cardId: "card-2" },
    { id: "2026-12-07-d", publishedAt: "2026-12-07T10:00:00+01:00", audience: "everyone" as const, cardId: null },
  ];

  it("finds the newest entry of a card and hides admin entries from members", () => {
    expect(entryForCard("card-1", false, {}, meta)?.id).toBe("2026-12-05-b");
    expect(entryForCard("card-2", false, {}, meta)).toBeUndefined();
    expect(entryForCard("card-2", true, {}, meta)?.id).toBe("2026-12-06-c");
    expect(entryForCard("card-3", true, {}, meta)).toBeUndefined();
    expect(entryForCard("demo-card", false, { "demo-card": "2026-12-07-d" }, meta)?.id).toBe("2026-12-07-d");
  });

  it("links demo cards only to entries that exist", () => {
    for (const id of Object.values(demoCardEntries)) expect(changelogMeta.map((entry) => entry.id)).toContain(id);
  });
});
