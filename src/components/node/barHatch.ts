export interface BarHatch {
  /** 仅供斜纹绘制使用，不替换已选定的档位色。 */
  background: string;
  stroke: string;
  accent: string;
  lineWidth: number;
  /** 垂直于斜纹方向的间距。 */
  spacing: number;
}

/** 官方光柱以水平步长绘制 45° 斜纹，CSS 和 SVG 需要法向间距。 */
export function officialHatch(background: string, stroke: string, accent: string, lineWidth: number, step: number) {
  return { background, stroke, accent, lineWidth, spacing: step / Math.SQRT2 };
}

/** 延迟的五档颜色均可自定义。用当前档位色调出同色系底色和描线。 */
export function latencyHatch(color: string, dark: boolean): BarHatch {
  const hex = color.trim().replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
  if (!/^#[\da-f]{6}$/i.test(hex)) {
    // 未提供调色板时，延迟颜色是 CSS 变量。
    const ink = dark ? "255, 255, 255" : "0, 0, 0";
    return officialHatch(color, `rgba(${ink}, 0.28)`, `rgba(${ink}, 0.2)`, 1.1, 3.2);
  }
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (target: number, weight: number) =>
    rgb.map(channel => Math.round(channel + (target - channel) * weight)).join(", ");
  const background = `rgb(${mix(dark ? 0 : 255, 0.8)})`;
  const ink = mix(dark ? 255 : 0, 0.15);
  return officialHatch(background, `rgba(${ink}, 0.85)`, `rgba(${ink}, 0.65)`, 1.1, 3.2);
}

/** 取色块沿用官方较疏的单层斜纹，光柱预览使用实际绘制参数。 */
export function barSwatchStyle(color: string, hatch?: BarHatch) {
  return {
    backgroundColor: hatch?.background ?? color,
    backgroundImage: hatch && `repeating-linear-gradient(45deg, ${hatch.stroke} 0 2px, transparent 2px 4.5px)`,
  };
}

export function barHatchGradient({ stroke, accent, lineWidth, spacing }: BarHatch) {
  const start = (lineWidth - 0.5) / 2;
  return [
    `repeating-linear-gradient(135deg, transparent 0 ${start}px, ${accent} ${start}px ${start + 0.5}px, transparent ${start + 0.5}px ${spacing}px)`,
    `repeating-linear-gradient(135deg, ${stroke} 0 ${lineWidth}px, transparent ${lineWidth}px ${spacing}px)`,
  ].join(", ");
}
