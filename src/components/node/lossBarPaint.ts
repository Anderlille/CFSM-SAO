import type { PingLossColors } from "@/types/cfsm";
import { matchingLossPreset } from "@/utils/themeSettings";

export interface LossHatch {
  stroke: string;
  accent?: string;
  lineWidth: number;
  /** 垂直于斜纹方向的间距。 */
  spacing: number;
}

/** 官方光柱以水平步长绘制 45° 斜纹，CSS 和 SVG 需要法向间距。 */
function officialHatch(stroke: string, accent: string, lineWidth: number, step: number) {
  return { stroke, accent, lineWidth, spacing: step / Math.SQRT2 };
}

export function lossBarPaint(
  color: string,
  hatched: boolean,
  dark: boolean,
  colors?: PingLossColors,
): { color: string; hatch?: LossHatch } {
  // 预设开启斜纹时使用官方统一警示色。纯色模式和自定义三档保留各自的分档色。
  if (hatched && colors) {
    const preset = matchingLossPreset(colors);
    if (preset?.loss) color = colors.loss && colors.loss !== colors.low ? colors.loss : preset.loss;
  }
  const hex = color.trim().toLowerCase().replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
  const matcha = hex === "#dce5da" || hex === "#1c251b";
  const gold = hex === "#facc15" || hex === "#24160e";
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
  if (hex === "#ef4444" || hex === "#dc2626") {
    return {
      color: dark ? "#3b1616" : "#fee2e2",
      hatch: officialHatch(
        dark ? "rgba(248, 113, 113, 0.75)" : "rgba(220, 38, 38, 0.75)",
        dark ? "rgba(248, 113, 113, 0.6)" : "rgba(220, 38, 38, 0.6)",
        1.3, 2.4,
      ),
    };
  }
  if (hex === "#f58d39" || hex === "#f97316") {
    return {
      color: dark ? "#281710" : "#ffedd5",
      hatch: officialHatch(
        dark ? "rgba(245, 141, 57, 0.95)" : "rgba(234, 88, 12, 0.9)",
        dark ? "rgba(245, 141, 57, 0.75)" : "rgba(234, 88, 12, 0.65)",
        1.2, 3,
      ),
    };
  }
  // 其余分档色和自定义色保留原底色，按亮度选择对比色，避免深色底上画黑线。
  const rgb = Number.parseInt(hex.slice(1), 16);
  const brightness = (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114;
  return { color, hatch: {
    stroke: brightness > 145 ? "rgba(0, 0, 0, 0.42)" : "rgba(255, 255, 255, 0.58)",
    lineWidth: 1.15, spacing: 2.7,
  } };
}

export function lossHatchGradient({ stroke, lineWidth, spacing }: LossHatch) {
  return `repeating-linear-gradient(135deg, ${stroke} 0 ${lineWidth}px, transparent ${lineWidth}px ${spacing}px)`;
}
