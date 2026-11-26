import { describe, expect, it } from "vitest";
import { calendarDays, inputDay, monthShift, parseDay, relativeDeadline, shiftDay, viennaToday, weekDeadline } from "./deadline";

describe("urgent deadline calendar rules", () => {
  it("uses Vienna's current day, including winter midnight and daylight saving", () => {
    expect(viennaToday(new Date("2026-11-25T23:30:00Z"))).toBe("2026-11-26");
    expect(viennaToday(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02");
    expect(shiftDay("2026-03-28", 1)).toBe("2026-03-29");
    expect(shiftDay("2026-10-25", 1)).toBe("2026-10-26");
  });
  it("keeps end-of-workweek on Friday and never returns a past deadline", () => {
    expect(weekDeadline("2026-11-26")).toBe("2026-11-27");
    expect(weekDeadline("2026-11-27")).toBe("2026-11-27");
    expect(weekDeadline("2026-11-28")).toBe("2026-12-04");
    expect(weekDeadline("2026-11-29")).toBe("2026-12-04");
    expect(weekDeadline("2026-11-30")).toBe("2026-12-04");
  });
  it("validates typed dates instead of rolling impossible dates into the next month", () => {
    expect(parseDay("31.11.2026")).toBeNull();
    expect(parseDay("29.02.2027")).toBeNull();
    expect(parseDay("29.02.2028")).toBe("2028-02-29");
    expect(parseDay("1.12.2026")).toBe("2026-12-01");
    expect(parseDay("2026-11-27")).toBe("2026-11-27");
    expect(parseDay("")).toBeNull();
    expect(inputDay("2026-12-01")).toBe("01.12.2026");
  });
  it("uses a stable Monday-first six-row calendar across month and year boundaries", () => {
    const days = calendarDays("2026-11");
    expect(days).toHaveLength(42);
    expect(days[0]).toBe("2026-10-26");
    expect(days.at(-1)).toBe("2026-12-06");
    expect(monthShift("2026-12", 1)).toBe("2027-01");
    expect(monthShift("2027-01", -1)).toBe("2026-12");
    expect(relativeDeadline("2026-11-27", "2026-11-26")).toBe("Morgen");
  });
});
