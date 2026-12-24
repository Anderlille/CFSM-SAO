export interface LossHatch {
  stroke: string;
  lineWidth: number;
  spacing: number;
}

/** Canvas、CSS 和 SVG 使用相同的底色、斜纹颜色和垂直于条纹的间距。 */
export function lossBarPaint(
  color: string,
  hatched: boolean,
  dark: boolean,
): { color: string; hatch?: LossHatch } {
  const hex = color.trim().toLowerCase().replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
  const matcha = hex === "#dce5da" || hex === "#1c251b";
  const gold = hex === "#facc15" || hex === "#24160e";
  if (matcha) color = dark ? "#1c251b" : "#dce5da";
  if (gold) color = dark ? "#24160e" : "#facc15";
  if (!hatched) return { color };

  if (matcha) {
    return { color, hatch: {
      stroke: dark ? "rgba(130, 221, 45, 0.55)" : "rgba(100, 125, 95, 0.65)",
      lineWidth: 1.1, spacing: 2.8,
    } };
  }
  if (gold) {
    return { color, hatch: {
      stroke: dark ? "rgba(255, 119, 0, 0.65)" : "rgba(146, 64, 14, 0.75)",
      lineWidth: 1.1, spacing: 2.6,
    } };
  }
  if (hex === "#ef4444" || hex === "#dc2626") {
    return {
      color: dark ? "#3b1616" : "#fee2e2",
      hatch: { stroke: dark ? "#f87171" : "#dc2626", lineWidth: 1.2, spacing: 2.5 },
    };
  }
  if (hex === "#f58d39" || hex === "#f97316") {
    return {
      color: dark ? "#281710" : "#ffedd5",
      hatch: { stroke: dark ? "#f58d39" : "#ea580c", lineWidth: 1.2, spacing: 2.5 },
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
