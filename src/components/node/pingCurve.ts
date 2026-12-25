import type { PingOverviewBucket } from "@/types/cfsm";
import { resolveCustomLatencyColor, resolveCustomLossColor } from "@/utils/metricTone";
import type { ResolvedThemeSettings } from "@/utils/themeSettings";

export type CurveColors = Pick<ResolvedThemeSettings,
  "pingLatencyColors" | "pingLatencyThresholds" | "pingLossColors" | "pingLossThresholds"
>;

export function curveSample(bucket: PingOverviewBucket, colors: CurveColors) {
  const hasSample = !bucket.offline && bucket.total > 0;
  const loss = hasSample && bucket.loss != null && Number.isFinite(bucket.loss) && bucket.loss >= 0
    ? Math.min(bucket.loss, 100) : null;
  const latency = hasSample && loss !== 100 && bucket.value != null && Number.isFinite(bucket.value) && bucket.value >= 0
    ? bucket.value : null;
  return {
    latency,
    loss,
    latencyColor: resolveCustomLatencyColor(latency, colors.pingLatencyThresholds, colors.pingLatencyColors),
    lossColor: resolveCustomLossColor(bucket.offline ? 100 : loss, colors.pingLossThresholds, colors.pingLossColors),
    offline: !!bucket.offline,
  };
}

export type CurveSample = ReturnType<typeof curveSample>;

export const curveFade = [
  { offset: 0, alpha: 0.17 },
  { offset: 0.55, alpha: 0.065 },
  { offset: 1, alpha: 0 },
];

// 上下轨道共用分界，给丢包留出足够高度。固定对数刻度让低丢包峰可见，
// 各线路仍可直接比较，读数和分档颜色始终使用原始百分比。
export const curveSplit = 0.56;
const lossScale = Math.log1p(100 * 10);
export function curveY(sample: CurveSample, peak: number, height: number) {
  return {
    latency: sample.latency == null ? null : height * (curveSplit - 0.08) - (height * (curveSplit - 0.08) - 4) * sample.latency / peak,
    loss: sample.loss == null ? null : height - 5 - (height * (1 - curveSplit) - 6) * Math.log1p(sample.loss * 10) / lossScale,
  };
}

/** Canvas 和迷你卡 SVG 共用曲线路径。缺样处断开，每格按本时段的颜色绘制。 */
export function curvePath(
  samples: CurveSample[], points: ReturnType<typeof curveY>[], metric: "latency" | "loss",
  step: number, baseline: number,
) {
  const stops: { offset: number; color: string }[] = [];
  const strokeStops: typeof stops = [];
  let line = "";
  let area = "";
  let start = 0;
  let run = "";
  points.forEach((point, index) => {
    const y = point[metric];
    if (y == null) return;
    const x = index * step;
    const color = metric === "latency" ? samples[index].latencyColor : samples[index].lossColor;
    // 阴影保留中心间渐变。曲线在时段边界放置同位置的两个色标，
    // 使分档与滑动选中的时段一致，避免跨档混色。
    stops.push({ offset: (index + 0.5) / samples.length, color });
    const last = strokeStops.at(-1);
    if (last?.color === color) {
      last.offset = (index + 1) / samples.length;
    } else {
      strokeStops.push({ offset: index / samples.length, color },
        { offset: (index + 1) / samples.length, color });
    }
    const previous = points[index - 1]?.[metric];
    if (previous == null) {
      start = x;
      run = `M${x} ${y}H${x + step / 2}`;
    } else {
      // 水平切线连接相邻样本，不越过局部峰值。
      run += `C${x} ${previous} ${x} ${y} ${x + step / 2} ${y}`;
    }
    if (points[index + 1]?.[metric] == null) {
      run += `H${x + step}`;
      line += run;
      area += `${run}V${baseline}H${start}Z`;
    }
  });
  return { line, area, stops, strokeStops };
}

export function drawPingCurves(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  samples: CurveSample[], peak: number, neutral: string,
) {
  if (!samples.length) return;
  const step = width / samples.length;
  const points = samples.map(sample => curveY(sample, peak, height));
  ctx.save();
  // 离线和完全不可达用点阵，缺样格用斜线。完整丢包仍在下方显示真实的 100%。
  samples.forEach((sample, i) => {
    if (sample.latency != null) return;
    const missing = !sample.offline && sample.loss == null;
    const left = i * step;
    const bottom = sample.loss == null ? height : height * curveSplit;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, step, bottom);
    ctx.clip();
    ctx.fillStyle = missing ? neutral : sample.lossColor;
    ctx.globalAlpha = missing ? 0.06 : 0.1;
    ctx.fillRect(left, 0, step, bottom);
    if (missing) {
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = neutral;
      ctx.beginPath();
      for (let x = left - bottom; x < left + step; x += 6) {
        ctx.moveTo(x, bottom);
        ctx.lineTo(x + bottom, 0);
      }
      ctx.stroke();
    } else {
      ctx.globalAlpha = 0.65;
      for (let x = left + 2; x < left + step; x += 4) {
        for (let y = 2; y < bottom; y += 4) ctx.fillRect(x, y, 1.4, 1.4);
      }
    }
    ctx.restore();
  });

  for (const metric of ["latency", "loss"] as const) {
    const baseline = metric === "latency" ? height * curveSplit : height;
    const paths = curvePath(samples, points, metric, step, baseline);
    if (!paths.line) continue;
    const ink = ctx.createLinearGradient(0, 0, width, 0);
    for (const { offset, color } of paths.stops) {
      ink.addColorStop(offset, color);
    }
    const line = new Path2D(paths.line);
    const area = new Path2D(paths.area);
    ctx.save();
    ctx.clip(area);
    // 在裁剪边界之前渐隐至透明，避免半透明底边形成细横线。
    const end = Math.floor(baseline) - 1;
    const fade = ctx.createLinearGradient(0, metric === "latency" ? 0 : height * curveSplit, 0, end);
    for (const { offset, alpha } of curveFade) fade.addColorStop(offset, `rgba(0,0,0,${alpha})`);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, width, end);
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, baseline);
    ctx.restore();
    const weight = metric === "latency" ? 2 : 1.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // 浅色背景下也能辨认抹茶等低对比度配色，不改变曲线本身的档位色。
    ctx.globalAlpha = metric === "latency" ? 0.12 : 0.06;
    ctx.strokeStyle = neutral;
    ctx.lineWidth = weight + 1.2;
    ctx.stroke(line);
    ctx.globalAlpha = 1;
    const stroke = ctx.createLinearGradient(0, 0, width, 0);
    for (const { offset, color } of paths.strokeStops) stroke.addColorStop(offset, color);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = weight;
    ctx.stroke(line);
  }
  ctx.restore();
}
