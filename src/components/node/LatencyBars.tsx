import { useCallback, useMemo } from "react";
import { useAppearance } from "@/hooks/useAppearance";
import { useThemeSettings } from "@/hooks/useThemeSettings";
import { CanvasStrip, fillRoundedRect, safeCanvasColor } from "./CanvasStrip";
import {
  getBarGeometry,
  getBarSlot,
  healthBarInteractionModel,
  healthBarSlotModel,
} from "./nodeCardShared";
import type {
  PingLatencyColors,
  PingLatencyThresholds,
  PingOverviewBucket,
} from "@/types/cfsm";

interface LatencyBarsProps {
  buckets: PingOverviewBucket[];
  redrawKey?: string;
  height?: number;
  onHoverIndex?: (index: number | null) => void;
  latencyThresholds?: PingLatencyThresholds;
  latencyColors?: PingLatencyColors;
  enablePingLatencyHatch?: boolean;
}

export function LatencyBars({
  buckets,
  redrawKey,
  height = 16,
  onHoverIndex,
  latencyThresholds,
  latencyColors,
  enablePingLatencyHatch,
}: LatencyBarsProps) {
  const themeSettings = useThemeSettings();
  const isDark = useAppearance() === "dark";
  const effectiveHatch = enablePingLatencyHatch ?? themeSettings.enablePingLatencyHatch;
  const effectiveThresholds = latencyThresholds ?? themeSettings.pingLatencyThresholds;
  const effectiveColors = latencyColors ?? themeSettings.pingLatencyColors;

  const bars = useMemo(
    () => {
      // CSS 色或配置变化时需要重新解析预计算的 canvas 色值。
      void redrawKey;
      return buckets.map((bucket) => {
        const slot = healthBarSlotModel(bucket, "latency", {
          latencyThresholds: effectiveThresholds,
          latencyColors: effectiveColors,
          enablePingLatencyHatch: effectiveHatch,
          isDark,
        });
        return { ...slot, tone: safeCanvasColor(slot.hatch?.background ?? slot.color) };
      });
    },
    [buckets, redrawKey, effectiveThresholds, effectiveColors, effectiveHatch, isDark],
  );

  const getHoverIndex = useCallback(
    (offsetX: number, width: number) => getBarSlot(offsetX, width, bars.length),
    [bars],
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, interaction: { hoverIndex: number | null; hoverProgress: number }) => {
      const { gap, barWidth } = getBarGeometry(width, bars.length);

      bars.forEach(({ heightFraction, alpha, tone, hatch }, index) => {
        const visual = healthBarInteractionModel(
          { active: true, heightFraction, color: tone, alpha },
          interaction.hoverIndex === index,
          interaction.hoverProgress,
        );
        const barHeight = height * visual.heightFraction;
        const x = index * (barWidth + gap);
        const y = height - barHeight;

        ctx.globalAlpha = visual.alpha;
        ctx.fillStyle = tone;
        fillRoundedRect(ctx, x, y, barWidth, barHeight, 2, hatch);
      });

      ctx.globalAlpha = 1;
    },
    [bars],
  );

  return (
    <CanvasStrip
      className="health-bar-row"
      height={height}
      redrawKey={redrawKey}
      getHoverIndex={getHoverIndex}
      onHoverIndex={onHoverIndex}
      draw={draw}
    />
  );
}
