import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, Clock3, Unplug } from "lucide-react";
import { useAppearance } from "@/hooks/useAppearance";
import type { HomepagePingDisplayLine } from "@/types/cfsm";
import { formatClockTime, trimFixed } from "@/utils/format";
import { CanvasStrip, safeCanvasColor } from "./CanvasStrip";
import { PingLineSwitcher } from "./PingLineSwitcher";
import { curveSample, curveY, drawPingCurves, type CurveColors, type CurveSample } from "./pingCurve";
import { resolveTouchBucketIndex, TOUCH_BUCKET_HOLD_MS } from "./touchBucketPick";

type CurveLine = Pick<HomepagePingDisplayLine, "taskName" | "lastValue" | "loss" | "loadState" | "buckets">;

const Plot = memo(function Plot({ samples, peak, height }: {
  samples: CurveSample[];
  peak: number;
  height: number;
}) {
  const appearance = useAppearance();
  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    drawPingCurves(ctx, w, h, samples, peak, safeCanvasColor("var(--text-tertiary)"));
  }, [samples, peak]);
  return <CanvasStrip height={height} draw={draw} redrawKey={appearance} />;
});

function readings(line: CurveLine, sample?: CurveSample) {
  if (sample?.offline) return { latency: "离线", loss: "—" };
  const latency = sample ? sample.latency : line.lastValue;
  const loss = sample ? sample.loss : line.loss;
  const empty = !sample && line.loadState === "pending" ? "加载中"
    : !sample && line.loadState === "error" ? "加载失败"
    : loss === 100 ? "不可达" : "无样本";
  return {
    latency: latency == null ? empty : `${trimFixed(latency, 1)} ms`,
    loss: loss == null ? "—" : `${trimFixed(loss, 2)}%`,
  };
}

export function PingCurves({ uuid, lines, colors, compact = false }: {
  uuid?: string;
  lines: CurveLine[];
  colors: CurveColors;
  compact?: boolean;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const height = compact ? 36 : 44;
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
    <div className="ping-curves" role="group" aria-label="三网延迟与丢包曲线">
      <div className="ping-curve-header tabular" data-active={active != null}>
        <Clock3 size={12} />{period}
        <span><Activity size={12} />{active == null ? "最新延迟" : "时段延迟"}</span>
        <span><Unplug size={11} />{active == null ? "平均丢包" : "时段丢包"}</span>
      </div>
      {lines.map((line, slot) => {
        const samples = rows[slot];
        const sample = active == null ? undefined : samples[active];
        const value = readings(line, sample);
        const point = sample && curveY(sample, peak, height);
        return (
          <div key={slot} className="ping-curve-lane">
            <div className="ping-curve-head">
              {uuid ? <PingLineSwitcher uuid={uuid} slot={slot} taskName={line.taskName} />
                : <span className="multi-ping-name">{line.taskName}</span>}
              {line.loadState === "error" && line.lastValue != null && <small>上次数据</small>}
              <span className="multi-ping-value tabular"><Activity size={12} />{value.latency}</span>
              <span className="multi-ping-value tabular"><Unplug size={11} />{value.loss}</span>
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
              <Plot samples={samples} peak={peak} height={height} />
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
