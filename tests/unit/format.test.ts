import { describe, expect, it } from "vitest";
import { addDays, discountLabel, discountPercent, endOfDay, formatPrice, formatValidity, offerState, startOfDay, timeLeft, toDateInput } from "@/lib/format";

describe("discountPercent", () => {
  it.each([[200, 150, 25], [300, 200, 33.33], [100, 100, 0], [0, 0, 0], [100, 120, 0], [100, 0, 0]])("%d to %d is %d%%", (a, b, expected) => {
    expect(discountPercent(a, b)).toBe(expected);
  });
  it("never rounds a label up, and hides labels under 1%", () => {
    expect(discountLabel(39.99)).toBe("39% off");
    expect(discountLabel(0.6)).toBeNull();
  });
});

describe("prices", () => {
  it("uses Indian grouping and shows paise only when present", () => {
    expect(formatPrice(125000)).toBe("₹1,25,000");
    expect(formatPrice(99.5)).toBe("₹99.50");
  });
});

describe("offer days in India time", () => {
  it("round-trips a date through both ends of the day", () => {
    expect(startOfDay("2026-08-15")).toBe("2026-08-14T18:30:00.000Z");
    expect(endOfDay("2026-08-15")).toBe("2026-08-15T18:29:59.000Z");
    expect(toDateInput(startOfDay("2026-08-15"))).toBe("2026-08-15");
    expect(toDateInput(endOfDay("2026-08-15"))).toBe("2026-08-15");
  });
  it("adds days across a month end", () => expect(addDays("2026-02-27", 3)).toBe("2026-03-02"));
  it("describes one-day and longer offers", () => {
    expect(formatValidity(startOfDay("2026-08-15"), endOfDay("2026-08-15"))).toBe("Valid 15 Aug only");
    expect(formatValidity(startOfDay("2026-08-15"), endOfDay("2026-08-17"))).toBe("Valid 15 Aug to 17 Aug");
  });
  it("counts down by calendar day", () => {
    const now = Date.parse("2026-08-15T10:00:00+05:30");
    expect(timeLeft(endOfDay("2026-08-15"), now)).toBe("Ends today");
    expect(timeLeft(endOfDay("2026-08-16"), now)).toBe("Ends tomorrow");
    expect(timeLeft(endOfDay("2026-08-18"), now)).toBe("4 days left");
    expect(timeLeft(endOfDay("2026-08-14"), now)).toBe("Ended");
  });
});

describe("offerState", () => {
  const now = Date.parse("2026-08-15T10:00:00Z");
  const base = { publication_status: "published", starts_at: "2026-08-14T00:00:00Z", expires_at: "2026-08-16T00:00:00Z" };
  it.each([
    ["live", {}], ["draft", { publication_status: "draft" }],
    ["upcoming", { starts_at: "2026-08-15T12:00:00Z" }], ["expired", { expires_at: "2026-08-15T09:00:00Z" }],
  ])("is %s", (state, change) => expect(offerState({ ...base, ...change }, now)).toBe(state));
});
