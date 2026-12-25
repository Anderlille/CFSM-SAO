import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Clock3 } from "lucide-react";
import { useAppearance } from "@/hooks/useAppearance";
import type { HomepagePingDisplayLine } from "@/types/cfsm";
import { formatPingLatency, formatPingLoss } from "./pingBucketText";
import { formatClockTime } from "@/utils/format";
import { CanvasStrip, safeCanvasColor } from "./CanvasStrip";
import { PingLineSwitcher } from "./PingLineSwitcher";
import { curveFade, curvePath, curveSample, curveSplit, curveY, drawPingCurves, type CurveColors, type CurveSample } from "./pingCurve";
import { resolveTouchBucketIndex, TOUCH_BUCKET_HOLD_MS } from "./touchBucketPick";

function MetricIcon({ metric }: { metric: "latency" | "loss" }) {
  return (
    <svg className={`ping-icon-${metric}`} viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      {metric === "latency" ? (
        <path d="M1 8h4l2-5 3 10 2-5h3" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <g fill="currentColor">
          <rect x="1.5" y="8" width="3" height="6" rx=".7" />
          <rect x="6.5" y="2" width="3" height="12" rx=".7" />
          <rect x="11.5" y="5" width="3" height="9" rx=".7" />
        </g>
      )}
    </svg>
  );
}

type CurveLine = Pick<HomepagePingDisplayLine, "taskName" | "lastValue" | "loss" | "loadState" | "buckets">;

interface PlotProps {
  samples: CurveSample[];
  peak: number;
  height: number;
}

const Plot = memo(function Plot({ samples, peak, height }: PlotProps) {
  const appearance = useAppearance();
  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    drawPingCurves(ctx, w, h, samples, peak, safeCanvasColor("var(--text-tertiary)"));
  }, [samples, peak]);
  return <CanvasStrip height={height} draw={draw} redrawKey={appearance} />;
});

// 迷你卡保持内联 SVG，不为每张卡额外创建画布或尺寸观察器。
const MiniPlot = memo(function MiniPlot({ samples, peak, height }: PlotProps) {
  const id = useId();
  const width = 240;
  const step = width / Math.max(1, samples.length);
  const points = samples.map(sample => curveY(sample, peak, height));
  return (
    <svg aria-hidden width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <pattern id={`${id}-gap`} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6L6 0" stroke="var(--text-tertiary)" opacity=".32" />
        </pattern>
        <pattern id={`${id}-offline`} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" fill={samples.find(s => s.offline || s.loss === 100)?.lossColor} />
        </pattern>
      </defs>
      {samples.map((s, i) => s.latency == null && (
        <rect key={i} x={i * step} width={step} height={s.loss == null ? height : height * curveSplit}
          fill={`url(#${id}-${s.offline || s.loss === 100 ? "offline" : "gap"})`} />
      ))}
      {(["latency", "loss"] as const).map(metric => {
        const paths = curvePath(samples, points, metric, step, metric === "latency" ? height * curveSplit : height);
        if (!paths.line) return null;
        const ink = `url(#${id}-${metric})`;
        const weight = metric === "latency" ? 2 : 1.6;
        return (
          <g key={metric} strokeLinecap="round">
            <linearGradient id={`${id}-${metric}`} gradientUnits="userSpaceOnUse" x2={width}>
              {paths.stops.map(({ offset, color }, i) => (
                <stop key={i} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
            <linearGradient id={`${id}-${metric}-stroke`} gradientUnits="userSpaceOnUse" x2={width}>
              {paths.strokeStops.map(({ offset, color }, i) => (
                <stop key={i} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
            <linearGradient id={`${id}-${metric}-fade`} gradientUnits="userSpaceOnUse"
              x1="0" x2="0" y1={metric === "latency" ? 0 : height * curveSplit}
              y2={Math.floor(metric === "latency" ? height * curveSplit : height) - 1}>
              {curveFade.map(({ offset, alpha }) => <stop key={offset} offset={offset} stopColor="white" stopOpacity={alpha} />)}
            </linearGradient>
            <mask id={`${id}-${metric}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
              <rect width={width} height={height} fill={`url(#${id}-${metric}-fade)`} />
            </mask>
            <path d={paths.area} fill={ink} mask={`url(#${id}-${metric}-mask)`} />
            <path d={paths.line} fill="none" stroke="var(--text-tertiary)" opacity=".12" strokeWidth={weight + 1.2} />
            <path d={paths.line} fill="none" stroke={`url(#${id}-${metric}-stroke)`} strokeWidth={weight} />
          </g>
        );
      })}
    </svg>
  );
});

function readings(line: CurveLine, sample?: CurveSample) {
  if (sample?.offline) return { latency: "离线", loss: "—" };
  const latency = sample ? sample.latency : line.lastValue;
  const loss = sample ? sample.loss : line.loss;
  const empty = !sample && line.loadState === "pending" ? "加载中"
    : !sample && line.loadState === "error" ? "加载失败"
    : loss === 100 ? "不可达" : "无样本";
  return {
    latency: latency == null ? empty : `${formatPingLatency(latency)} ms`,
    loss: loss == null ? "—" : `${formatPingLoss(loss, sample ? "bucket" : "average")}%`,
  };
}

export function PingCurves({ uuid, lines, colors, density = "large" }: {
  uuid?: string;
  lines: CurveLine[];
  colors: CurveColors;
  density?: "large" | "compact" | "mini" | "list";
}) {
  const [index, setIndex] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const height = density === "large" ? 56 : density === "list" ? 36 : 44;
  const CurvePlot = density === "mini" ? MiniPlot : Plot;
  const timeline = lines[0]?.buckets ?? [];
  const count = timeline.length;
  const active = index != null && index < count ? index : null;
  const from = timeline[active ?? 0]?.startAt;
  const to = timeline[active ?? count - 1]?.endAt;
  const period = from != null && to != null
    ? `${formatClockTime(from)} – ${formatClockTime(to)}`
    : active == null ? "暂无数据" : `第 ${active + 1} 个时段`;
  const { rows, peak } = useMemo(() => {
    const rows = lines.map(line => line.buckets.map(bucket => curveSample(bucket, colors)));
    const peak = Math.max(1, ...rows.flatMap(row => row.map(sample => sample.latency ?? 0)));
    return { rows, peak };
  }, [lines, colors]);

  const stopTimer = useCallback(() => {
    if (timer.current != null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stopTimer, [stopTimer]);
  const select = (next: number | null) => {
    stopTimer();
    setIndex(next);
  };
  const release = () => {
    stopTimer();
    timer.current = setTimeout(() => select(null), TOUCH_BUCKET_HOLD_MS);
  };
  const inspect = (event: { clientX: number; currentTarget: HTMLElement }) =>
    select(resolveTouchBucketIndex(event.clientX, event.currentTarget.getBoundingClientRect(), count));

  return (
    <div className="ping-curves" data-density={density} role="group"
      aria-label={lines.length === 1 ? "单线延迟与丢包曲线" : "三网延迟与丢包曲线"}>
      <div className="ping-curve-header tabular" data-active={active != null}>
        <div className="ping-curve-period"><Clock3 size={12} />{density === "list" && active == null ? lines[0]?.taskName : period}</div>
        <span>{active == null ? "最新延迟" : "时段延迟"}</span>
        <span>{active == null ? "平均丢包" : "时段丢包"}</span>
      </div>
      {lines.map((line, slot) => {
        const samples = rows[slot];
        const sample = active == null ? undefined : samples[active];
        const value = readings(line, sample);
        const point = sample && curveY(sample, peak, height);
        return (
          <div key={slot} className="ping-curve-lane">
            <div className="ping-curve-head">
              <div className="ping-curve-source">
                {uuid ? <PingLineSwitcher uuid={uuid} slot={slot} taskName={line.taskName} />
                  : <span className="multi-ping-name">{line.taskName}</span>}
                {line.loadState === "error" && line.lastValue != null && <small>上次数据</small>}
              </div>
              <span className="multi-ping-value tabular"><MetricIcon metric="latency" />{value.latency}</span>
              <span className="multi-ping-value tabular"><MetricIcon metric="loss" />{value.loss}</span>
            </div>
            <div
              className="ping-curve-track"
              role="slider"
              tabIndex={count ? 0 : -1}
              aria-label={`${line.taskName}，左右键查看延迟与丢包`}
              aria-valuemin={1}
              aria-valuemax={Math.max(1, count)}
              aria-valuenow={active == null ? Math.max(1, count) : active + 1}
              aria-valuetext={`${period}，延迟 ${value.latency}，丢包 ${value.loss}`}
              onPointerDown={event => {
                if (!event.isPrimary || event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                inspect(event);
              }}
              onPointerMove={event => {
                if (event.isPrimary && (event.pointerType === "mouse" || event.buttons)) inspect(event);
              }}
              onPointerUp={event => {
                if (!event.isPrimary) return;
                inspect(event);
                release();
              }}
              onClick={event => {
                event.preventDefault();
                event.stopPropagation();
                if (event.detail) inspect(event);
                release();
              }}
              onPointerLeave={event => {
                if (event.pointerType === "mouse") select(null);
              }}
              onPointerCancel={() => select(null)}
              onBlur={() => select(null)}
              onKeyDown={event => {
                const current = active ?? count - 1;
                switch (event.key) {
                  case "Enter":
                  case " ": select(current); release(); break;
                  case "Home": select(0); break;
                  case "End": select(count - 1); break;
                  case "ArrowLeft": select(Math.max(0, current - 1)); break;
                  case "ArrowRight": select(Math.min(count - 1, current + 1)); break;
                  case "Escape": select(null); break;
                  default: return;
                }
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              <CurvePlot samples={samples} peak={peak} height={height} />
              {active != null && sample && point && (
                <span className="ping-curve-guide" style={{ left: `${(active + 0.5) * 100 / count}%` }}>
                  {point.latency != null && <i style={{ top: point.latency, background: sample.latencyColor }} />}
                  {point.loss != null && <i style={{ top: point.loss, background: sample.lossColor }} />}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
