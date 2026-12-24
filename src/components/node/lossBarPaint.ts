import type { PingLossColors } from "@/types/cfsm";
import { lossStylePreset } from "@/utils/themeSettings";

export interface LossHatch {
  stroke: string;
  accent?: string;
  lineWidth: number;
  /** 垂直于斜纹方向的间距。 */
  spacing: number;
}

/** 官方光柱以水平步长绘制 45° 斜纹，CSS 和 SVG 需要法向间距。 */
function officialHatch(stroke: string, accent: string | undefined, lineWidth: number, step: number) {
  return { stroke, accent, lineWidth, spacing: step / Math.SQRT2 };
}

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
    return { color, hatch: officialHatch(
      dark ? "rgba(130, 221, 45, 0.35)" : "rgba(100, 125, 95, 0.45)",
      dark ? "rgba(110, 140, 105, 0.4)" : "rgba(120, 140, 115, 0.5)",
      1, 3.6,
    ) };
  }
  if (gold) {
    return { color, hatch: officialHatch(
      dark ? "rgba(255, 119, 0, 0.45)" : "rgba(146, 64, 14, 0.75)",
      dark ? "rgba(255, 119, 0, 0.35)" : "rgba(146, 64, 14, 0.55)",
      1.1, 3.2,
    ) };
  }
  // 颜色已按丢包率选定。预设只决定斜纹的线宽和间距，不得覆盖分档底色。
  const preset = colors && lossStylePreset(colors);
  const rgb = Number.parseInt(hex.slice(1), 16);
  const brightness = (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114;
  const stroke = brightness > 95 ? "rgba(0, 0, 0, 0.46)" : "rgba(255, 255, 255, 0.52)";
  if (preset?.id === "default") return { color, hatch: officialHatch(stroke, undefined, 1.3, 2.4) };
  if (preset?.id === "eva") return { color, hatch: officialHatch(stroke, undefined, 1.2, 3) };
  if (preset?.id === "divergence") return { color, hatch: officialHatch(stroke, undefined, 1.1, 3.2) };
  return { color, hatch: { stroke, lineWidth: 1.15, spacing: 2.7 } };
}

export function lossHatchGradient({ stroke, lineWidth, spacing }: LossHatch) {
  return `repeating-linear-gradient(135deg, ${stroke} 0 ${lineWidth}px, transparent ${lineWidth}px ${spacing}px)`;
}
