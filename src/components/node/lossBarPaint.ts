import type { PingLossColors } from "@/types/cfsm";
import { lossStylePreset } from "@/utils/themeSettings";

export interface LossHatch {
  /** 仅供斜纹绘制使用，不替换已选定的丢包档位色。 */
  background: string;
  stroke: string;
  accent: string;
  lineWidth: number;
  /** 垂直于斜纹方向的间距。 */
  spacing: number;
}

/** 官方光柱以水平步长绘制 45° 斜纹，CSS 和 SVG 需要法向间距。 */
function officialHatch(background: string, stroke: string, accent: string, lineWidth: number, step: number) {
  return { background, stroke, accent, lineWidth, spacing: step / Math.SQRT2 };
}

// 官方红、橙斜纹的底色与线色。二开新增的黄、橙红等档位各自使用同色系的明暗色。
type Tint = { light: [string, string]; dark: [string, string] };
const orange: Tint = { light: ["#ffedd5", "234, 88, 12"], dark: ["#281710", "245, 141, 57"] };
const red: Tint = { light: ["#fee2e2", "220, 38, 38"], dark: ["#3b1616", "248, 113, 113"] };
const tierTints: Record<string, Tint> = {
  "#eab308": { light: ["#fef3c7", "180, 123, 4"], dark: ["#2b210c", "250, 204, 21"] },
  "#f97316": orange,
  "#f58d39": orange,
  "#ea4f2e": { light: ["#ffe5d9", "218, 65, 28"], dark: ["#341912", "251, 99, 56"] },
  "#c2410c": { light: ["#ffdfbf", "168, 55, 8"], dark: ["#35190c", "255, 114, 33"] },
  "#ef4444": red,
  "#e52c2c": red,
  "#dc2626": red,
};

export function lossBarPaint(
  color: string,
  hatched: boolean,
  dark: boolean,
  colors?: PingLossColors,
): { color: string; hatch?: LossHatch } {
  const hex = color.trim().toLowerCase().replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
  const single = !colors || (colors.low === colors.medium && colors.medium === colors.high);
  const matcha = single && (hex === "#dce5da" || hex === "#1c251b");
  const gold = single && (hex === "#facc15" || hex === "#24160e");
  if (matcha) color = dark ? "#1c251b" : "#dce5da";
  if (gold) color = dark ? "#24160e" : "#facc15";
  if (!hatched) return { color };

  if (matcha) {
    return { color, hatch: officialHatch(color,
      dark ? "rgba(130, 221, 45, 0.35)" : "rgba(100, 125, 95, 0.45)",
      dark ? "rgba(110, 140, 105, 0.4)" : "rgba(120, 140, 115, 0.5)",
      1, 3.6,
    ) };
  }
  if (gold) {
    return { color, hatch: officialHatch(color,
      dark ? "rgba(255, 119, 0, 0.45)" : "rgba(146, 64, 14, 0.75)",
      dark ? "rgba(255, 119, 0, 0.35)" : "rgba(146, 64, 14, 0.55)",
      1.1, 3.2,
    ) };
  }
  const preset = colors && lossStylePreset(colors);
  const tint = tierTints[hex];
  if (preset && tint) {
    const [background, ink] = dark ? tint.dark : tint.light;
    const line = (alpha: number) => `rgba(${ink}, ${alpha})`;
    if (preset.id === "default") {
      return { color, hatch: officialHatch(background, line(0.75), line(0.6), 1.3, 2.4) };
    }
    if (preset.id === "eva") {
      return { color, hatch: officialHatch(background, line(dark ? 0.95 : 0.9), line(dark ? 0.75 : 0.65), 1.2, 3) };
    }
    if (preset.id === "divergence") {
      return { color, hatch: officialHatch(background, line(dark ? 0.45 : 0.75), line(dark ? 0.35 : 0.55), 1.1, 3.2) };
    }
  }
  // 官方自选色保留原底色，只叠加两道低透明度线条。
  return { color, hatch: officialHatch(color,
    dark ? "rgba(255, 255, 255, 0.28)" : "rgba(0, 0, 0, 0.22)",
    dark ? "rgba(255, 255, 255, 0.2)" : "rgba(0, 0, 0, 0.15)",
    1, 3.2,
  ) };
}

export function lossHatchGradient({ stroke, accent, lineWidth, spacing }: LossHatch) {
  const start = (lineWidth - 0.5) / 2;
  return [
    `repeating-linear-gradient(135deg, transparent 0 ${start}px, ${accent} ${start}px ${start + 0.5}px, transparent ${start + 0.5}px ${spacing}px)`,
    `repeating-linear-gradient(135deg, ${stroke} 0 ${lineWidth}px, transparent ${lineWidth}px ${spacing}px)`,
  ].join(", ");
}
