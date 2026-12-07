import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Checks every changelog entry the simpl-changelog skill writes (schema: docs/CHANGELOG_ENTRIES.md).
const root = resolve(process.cwd());
const entryDir = join(root, "src/features/changelog/entries");
const files = readdirSync(entryDir).filter((file) => file.endsWith(".json"));
const raw = files.map((file) => ({ file, entry: JSON.parse(readFileSync(join(entryDir, file), "utf8")) }));
const allowedKeys = ["publishedAt", "audience", "kind", "title", "summary", "area", "cardId", "steps", "sections"];
const fraction = (value) => typeof value === "number" && value >= 0 && value <= 1;

describe("changelog entry files", () => {
  it.each(raw)("$file follows the schema", ({ file, entry }) => {
    expect(file).toMatch(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.json$/);
    expect(Object.keys(entry).filter((key) => !allowedKeys.includes(key))).toEqual([]);
    expect(entry.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?[+-]\d{2}:\d{2}$/);
    expect(file.slice(0, 10)).toBe(entry.publishedAt.slice(0, 10));
    expect(["everyone", "admin"]).toContain(entry.audience);
    expect(["feature", "improvement", "fix"]).toContain(entry.kind);
    expect(entry.title.length).toBeGreaterThan(0);
    expect(entry.title.length).toBeLessThanOrEqual(80);
    expect(entry.summary.length).toBeGreaterThan(0);
    expect(entry.summary.length).toBeLessThanOrEqual(280);
    // Required (the app bundles it to put the megaphone on the card); null when no card belongs to the change.
    expect(Object.hasOwn(entry, "cardId"), "cardId is required (UUID or null)").toBe(true);
    if (entry.cardId !== null) expect(entry.cardId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(entry.steps?.length || entry.sections?.length, "needs steps or sections").toBeTruthy();
    for (const section of entry.sections ?? []) {
      expect(section.title.length).toBeGreaterThan(0);
      expect(section.text || section.items?.length, `${section.title} needs text or items`).toBeTruthy();
      if (section.tone) expect(["default", "tip", "note"]).toContain(section.tone);
    }
  });

  it.each(raw.filter(({ entry }) => entry.steps?.length))("$file has existing, annotated screenshots", ({ file, entry }) => {
    const id = file.slice(0, -5);
    for (const step of entry.steps) {
      expect(step.image).toMatch(new RegExp(`^/changelog/${id}/[a-z0-9-]+\\.(jpg|png|webp)$`));
      const path = join(root, "public", step.image);
      expect(existsSync(path), step.image).toBe(true);
      expect(statSync(path).size, `${step.image} should stay below 600 KB`).toBeLessThan(600_000);
      expect(step.width).toBeGreaterThan(0);
      expect(step.height).toBeGreaterThan(0);
      for (const key of ["alt", "title", "text"]) expect(step[key]?.length, key).toBeGreaterThan(0);
      // Markings are drawn into the image; the JSON only carries their explanations.
      for (const annotation of step.annotations ?? []) {
        expect(Object.keys(annotation).filter((key) => !["label", "text"].includes(key))).toEqual([]);
        expect(annotation.label.length).toBeGreaterThan(0);
      }
      if (step.focus) {
        const { x, y, w, h } = step.focus;
        expect([x, y, w, h].every(fraction)).toBe(true);
        expect(x + w).toBeLessThanOrEqual(1.0001);
        expect(y + h).toBeLessThanOrEqual(1.0001);
      }
    }
  });

  it("only ships screenshots that an entry uses", () => {
    const used = new Set(raw.flatMap(({ entry }) => entry.steps?.map((step) => step.image) ?? []));
    const dir = join(root, "public/changelog");
    const shipped = existsSync(dir)
      ? readdirSync(dir).flatMap((id) => readdirSync(join(dir, id)).map((file) => `/changelog/${id}/${file}`))
      : [];
    expect(shipped.filter((image) => !used.has(image))).toEqual([]);
  });
});
