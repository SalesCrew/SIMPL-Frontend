import { describe, expect, it, vi } from "vitest";
import { acknowledgeTour, readMarker, shouldShowTour, type TourDeps } from "./acknowledgement";
import { changelogTour } from "./tours";

const tour = "was-ist-neu";
const user = "u1";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

function deps(overrides: Partial<TourDeps> = {}): TourDeps {
  return { demo: false, storage: memoryStorage(), load: vi.fn(async () => false), save: vi.fn(async () => {}), ...overrides };
}

describe("feature tour stamp", () => {
  it("shows the tour when the database has no stamp", async () => {
    const d = deps();
    expect(await shouldShowTour(tour, user, d)).toBe(true);
    expect(d.load).toHaveBeenCalledWith(tour, user);
  });

  it("hides the tour once stamped and remembers that on the device", async () => {
    const d = deps({ load: vi.fn(async () => true) });
    expect(await shouldShowTour(tour, user, d)).toBe(false);
    expect(readMarker(tour, user, d.storage)).toBe("done");
    expect(await shouldShowTour(tour, user, d)).toBe(false);
    expect(d.load).toHaveBeenCalledTimes(1);
  });

  it("does not interrupt when the stamp cannot be read", async () => {
    const d = deps({ load: vi.fn(async () => Promise.reject(new Error("offline"))) });
    expect(await shouldShowTour(tour, user, d)).toBe(false);
    expect(readMarker(tour, user, d.storage)).toBeNull();
  });

  it("stamps the database on Alles klar", async () => {
    const d = deps();
    await acknowledgeTour(tour, user, d);
    expect(d.save).toHaveBeenCalledWith(tour, user);
    expect(readMarker(tour, user, d.storage)).toBe("done");
  });

  it("keeps a failed stamp pending, hides the tour and retries on the next start", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const d = deps({ save });
    await acknowledgeTour(tour, user, d);
    expect(readMarker(tour, user, d.storage)).toBe("pending");
    expect(await shouldShowTour(tour, user, d)).toBe(false);
    await vi.waitFor(() => expect(readMarker(tour, user, d.storage)).toBe("done"));
    expect(save).toHaveBeenCalledTimes(2);
    expect(d.load).not.toHaveBeenCalled();
  });

  it("keeps the stamp per person and per tour", async () => {
    const d = deps();
    await acknowledgeTour(tour, user, d);
    expect(await shouldShowTour(tour, "u2", d)).toBe(true);
    expect(await shouldShowTour("another-tour", user, d)).toBe(true);
  });

  it("uses only the device marker in the local demo", async () => {
    const d = deps({ demo: true });
    expect(await shouldShowTour(tour, user, d)).toBe(true);
    await acknowledgeTour(tour, user, d);
    expect(await shouldShowTour(tour, user, d)).toBe(false);
    expect(d.load).not.toHaveBeenCalled();
    expect(d.save).not.toHaveBeenCalled();
  });
});

describe("Was ist neu tour", () => {
  it("has a picture, a title and a short text on every step", () => {
    expect(changelogTour.steps.length).toBeGreaterThanOrEqual(3);
    for (const step of changelogTour.steps) {
      expect(step.image).toBeTruthy();
      expect(step.alt.length).toBeGreaterThan(10);
      expect(step.title.length).toBeLessThanOrEqual(40);
      expect(step.text.length).toBeLessThanOrEqual(240);
    }
  });
});
