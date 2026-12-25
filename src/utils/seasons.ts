export const seasons = ["spring", "summer", "autumn", "winter"] as const;
export type Season = typeof seasons[number];
export type SeasonalOptions = {
  enabled: boolean;
  season: Season | "auto";
  density: number;
  speed: number;
  opacity: number;
  top: boolean;
  cards: boolean;
  bottom: boolean;
  holiday: boolean;
  interactive: boolean;
  autumnInteractive: boolean;
  summerInteractive: boolean;
  winterInteractive: boolean;
  mobile: boolean;
};

export const defaults: SeasonalOptions = {
  enabled: false, season: "auto", density: 50, speed: 45, opacity: 75,
  top: true, cards: true, bottom: true, holiday: true, interactive: false, autumnInteractive: true, summerInteractive: true, winterInteractive: true, mobile: true,
};

export function normalizeSeasonal(raw?: Partial<SeasonalOptions>, snow = false): SeasonalOptions {
  const result = { ...defaults, enabled: snow };
  for (const key of ["enabled", "top", "cards", "bottom", "holiday", "interactive", "autumnInteractive", "summerInteractive", "winterInteractive", "mobile"] as const) {
    const value = raw?.[key];
    if (typeof value === "boolean") result[key] = value;
  }
  for (const key of ["density", "speed", "opacity"] as const) {
    const value = raw?.[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      result[key] = Math.min(100, Math.max(0, Math.round(value)));
    }
  }
  if (raw?.season === "auto" || (raw?.season && seasons.includes(raw.season))) result.season = raw.season;
  return result;
}

export function seasonAt(choice: SeasonalOptions["season"], date: Date): Season {
  return choice === "auto" ? seasons[Math.floor(((date.getMonth() + 10) % 12) / 3)] : choice;
}

export function festivalAt(date: Date) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  if (day === 101) return "元旦";
  if (day === 214) return "情人节";
  if (day >= 1025 && day <= 1031) return "万圣节";
  if (day >= 1220 && day <= 1226) return "圣诞节";
  try {
    const calendar = new Intl.DateTimeFormat("en-u-ca-chinese", { month: "numeric", day: "numeric" });
    if (calendar.resolvedOptions().calendar === "chinese") {
      const parts = calendar.formatToParts(date);
      const month = parts.find(p => p.type === "month")?.value;
      const dayOfMonth = Number(parts.find(p => p.type === "day")?.value);
      if (month === "1" && dayOfMonth <= 7) return "春节";
      if (month === "8" && dayOfMonth === 15) return "中秋节";
    }
  } catch { /* 不支持农历的浏览器仍可使用公历节日。 */ }
  return "";
}

export type SeasonPreview = Season | "christmas";

export function seasonPreview(search: string, outerSearch: string): SeasonPreview | null {
  const value = new URLSearchParams(search).get("season") ?? new URLSearchParams(outerSearch).get("season");
  if (value === "christmas") return value;
  return seasons.find(id => id === value) ?? null;
}
