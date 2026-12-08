import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TooltipProvider } from "../../components/ui/Tooltip";
import type { Comment } from "../../types";
import { CardCommentCount } from "./CardCommentCount";
import { latestCommentAt, mergeReads, needsStamp, unreadCommentCards } from "./model";
import { demoReads } from "./store";

const comment = (id: string, card_id: string, author_id: string, created_at: string): Comment => ({ id, card_id, author_id, body: "", created_at });
const comments = [
  comment("a", "c1", "anna", "2026-12-09T08:00:00.000000+00:00"),
  comment("b", "c1", "philip", "2026-12-09T09:30:00.123456+00:00"),
  comment("c", "c2", "kilian", "2026-12-09T10:00:00+00:00"),
  comment("d", "c3", "anna", "2026-12-01T10:00:00+00:00"),
];
const start = "2026-12-08T04:28:52Z";

function memoryStorage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) };
}

describe("unread comments", () => {
  it("marks a card when someone else commented and the person has not opened it since", () => {
    expect([...unreadCommentCards(comments, {}, "kilian", start)]).toEqual(["c1"]);
  });

  it("never counts the person's own comments", () => {
    expect(unreadCommentCards(comments, {}, "kilian", start).has("c2")).toBe(false);
  });

  it("treats comments from before the dot existed as read", () => {
    expect(unreadCommentCards(comments, {}, "kilian", start).has("c3")).toBe(false);
    expect(unreadCommentCards(comments, {}, "kilian", null).has("c3")).toBe(true);
  });

  it("opening a card reads every comment on it up to that moment", () => {
    const latest = latestCommentAt(comments, "c1");
    expect(latest).toBe("2026-12-09T09:30:00.123456+00:00");
    const reads = { c1: latest! };
    expect(unreadCommentCards(comments, reads, "kilian", start).has("c1")).toBe(false);
    expect(needsStamp(reads, "c1", latest)).toBe(false);
  });

  it("brings the dot back for a newer comment by someone else", () => {
    const reads = { c1: "2026-12-09T09:30:00.123456+00:00" };
    const later = [...comments, comment("e", "c1", "anna", "2026-12-09T11:00:00+00:00")];
    expect(unreadCommentCards(later, reads, "kilian", start).has("c1")).toBe(true);
    expect(needsStamp(reads, "c1", latestCommentAt(later, "c1"))).toBe(true);
  });

  it("keeps the stamp per person: my reading does not clear Philip's dot", () => {
    const kilianRead = { c1: latestCommentAt(comments, "c1")! };
    expect(unreadCommentCards(comments, kilianRead, "kilian", start).has("c1")).toBe(false);
    expect(unreadCommentCards(comments, {}, "philip", start).has("c1")).toBe(true);
  });

  it("only moves a stamp forward", () => {
    const merged = mergeReads({ c1: "2026-12-09T10:00:00Z", c2: "2026-12-09T08:00:00Z" }, { c1: "2026-12-09T09:00:00Z", c2: "2026-12-09T09:00:00Z" });
    expect(merged).toEqual({ c1: "2026-12-09T10:00:00Z", c2: "2026-12-09T09:00:00Z" });
    expect(needsStamp({}, "c9", null)).toBe(false);
  });

  it("keeps demo stamps per demo person on the device", async () => {
    const store = demoReads(memoryStorage());
    await store.save("kilian", "c1", "2026-12-09T10:00:00Z");
    await store.save("kilian", "c1", "2026-12-09T09:00:00Z");
    expect(await store.load("kilian")).toEqual({ c1: "2026-12-09T10:00:00Z" });
    expect(await store.load("philip")).toEqual({});
  });
});

describe("comment count on the card", () => {
  const render = (unread: boolean) =>
    renderToStaticMarkup(
      <TooltipProvider>
        <CardCommentCount count={2} unread={unread} />
      </TooltipProvider>,
    );

  it("shows a blue dot and names it for screen readers when something is new", () => {
    const html = render(true);
    expect(html).toContain("card-comments-dot");
    expect(html).toContain('aria-label="2 Kommentare, neue ungelesen"');
  });

  it("shows only the count otherwise", () => {
    const html = render(false);
    expect(html).not.toContain("card-comments-dot");
    expect(html).toContain(">2<");
  });
});
