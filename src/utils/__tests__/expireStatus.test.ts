import { describe, expect, it } from "vitest";
import { getExpireSeverity, getExpireTextColor } from "../expireStatus";

const NOW = Date.UTC(2026, 5, 1, 0, 0, 0);
const DAY_MS = 86_400_000;

function isoInDays(days: number) {
  return new Date(NOW + days * DAY_MS).toISOString();
}

describe("expireStatus semantic tiers", () => {
  it("classifies remaining days into discrete semantic severities", () => {
    expect(getExpireSeverity(null, NOW)).toBe("unknown");
    expect(getExpireSeverity("", NOW)).toBe("unknown");
    expect(getExpireSeverity(isoInDays(34), NOW)).toBe("normal");
    expect(getExpireSeverity(isoInDays(40000), NOW)).toBe("normal");
    expect(getExpireSeverity(isoInDays(30), NOW)).toBe("normal");
    expect(getExpireSeverity(isoInDays(15), NOW)).toBe("normal");
    expect(getExpireSeverity(isoInDays(14), NOW)).toBe("soon");
    expect(getExpireSeverity(isoInDays(8), NOW)).toBe("soon");
    expect(getExpireSeverity(isoInDays(7), NOW)).toBe("urgent");
    expect(getExpireSeverity(isoInDays(3), NOW)).toBe("urgent");
    expect(getExpireSeverity(isoInDays(0), NOW)).toBe("expired");
    expect(getExpireSeverity(isoInDays(-2), NOW)).toBe("expired");
  });

  it("maps every expiry state to pure CSS semantic tokens without hardcoded colors", () => {
    expect(getExpireTextColor(null, NOW)).toBe("var(--text-tertiary)");
    for (const days of [15, 18, 30, 31, 36500, 36501]) {
      expect(getExpireTextColor(isoInDays(days), NOW)).toBe("var(--card-tone-success)");
    }
    for (const days of [8, 10, 14]) {
      expect(getExpireTextColor(isoInDays(days), NOW)).toBe("var(--card-tone-warning)");
    }
    for (const days of [7, 5, 1, 0, -1]) {
      expect(getExpireTextColor(isoInDays(days), NOW)).toBe("var(--card-tone-danger)");
    }
  });
});
