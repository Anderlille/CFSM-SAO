import { getExpireDaysRemaining, resolveExpireTone } from "@/utils/format";

export type ExpireSeverity = "unknown" | "normal" | "soon" | "urgent" | "expired";

/** 与剩余天数文案共用分档，避免文字和颜色的阈值不一致。 */
export function getExpireSeverity(
  iso: string | null | undefined,
  now = Date.now(),
): ExpireSeverity {
  const daysRemaining = getExpireDaysRemaining(iso, now);
  if (daysRemaining == null) return "unknown";
  const tone = resolveExpireTone(daysRemaining);
  if (tone === "ok" || tone === "long") return "normal";
  if (tone === "warn") return "soon";
  return daysRemaining > 0 ? "urgent" : "expired";
}

/** 映射到由主题 CSS 变量动态派生的语义文本色（零硬编码，亮/暗模式全主题满足 WCAG AA）。 */
export function getExpireTextColor(iso: string | null | undefined, now = Date.now()): string {
  switch (getExpireSeverity(iso, now)) {
    case "unknown":
      return "var(--text-tertiary)";
    case "normal":
      return "var(--card-tone-success)";
    case "soon":
      return "var(--card-tone-warning)";
    case "urgent":
    case "expired":
      return "var(--card-tone-danger)";
  }
}
