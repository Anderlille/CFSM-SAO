import { useCallback, useMemo } from "react";
import { useThemeSettings } from "@/hooks/useThemeSettings";
import { useAppearance } from "@/hooks/useAppearance";
import { CanvasStrip, fillRoundedRect, safeCanvasColor } from "./CanvasStrip";
import {
  getBarGeometry,
  getBarSlot,
  healthBarInteractionModel,
  healthBarSlotModel,
} from "./nodeCardShared";
import type {
  PingLossColors,
  PingLossThresholds,
  PingOverviewBucket,
} from "@/types/cfsm";

interface QualityBarsProps {
  buckets: PingOverviewBucket[];
  redrawKey?: string;
  height?: number;
  onHoverIndex?: (index: number | null) => void;
  lossThresholds?: PingLossThresholds;
  lossColors?: PingLossColors;
  enablePingLossHatch?: boolean;
}

export function QualityBars({
  buckets,
  redrawKey,
  height = 16,
  onHoverIndex,
  lossThresholds,
  lossColors,
  enablePingLossHatch,
}: QualityBarsProps) {
  const themeSettings = useThemeSettings();
  const appearance = useAppearance();
  const isDark = appearance === "dark";
  const effectiveThresholds = lossThresholds ?? themeSettings.pingLossThresholds;
  const effectiveColors = lossColors ?? themeSettings.pingLossColors;
  const effectiveEnableHatch =
    typeof enablePingLossHatch === "boolean"
      ? enablePingLossHatch
      : (themeSettings.enablePingLossHatch ?? false);

  const bars = useMemo(
    () => {
      // CSS 色或配置变化时需要重新解析预计算的 canvas 色值。
      void redrawKey;
      return buckets.map((bucket) => {
        const slot = healthBarSlotModel(bucket, "loss", {
          lossThresholds: effectiveThresholds,
          lossColors: effectiveColors,
          enablePingLossHatch: effectiveEnableHatch,
          isDark,
        });
        return { ...slot, tone: safeCanvasColor(slot.color) };
      });
    },
    [buckets, redrawKey, effectiveThresholds, effectiveColors, effectiveEnableHatch, isDark],
  );

  const getHoverIndex = useCallback(
    (offsetX: number, width: number) => getBarSlot(offsetX, width, bars.length),
    [bars],
  );

  const draw = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      interaction: { hoverIndex: number | null; hoverProgress: number },
    ) => {
      const { gap, barWidth } = getBarGeometry(width, bars.length);
      bars.forEach((slot, index) => {
        const visual = healthBarInteractionModel(
          slot,
          interaction.hoverIndex === index,
          interaction.hoverProgress,
        );
        const barHeight = height * visual.heightFraction;
        const y = height - barHeight;
        const x = index * (barWidth + gap);
        ctx.globalAlpha = visual.alpha;

        ctx.fillStyle = slot.tone;
        fillRoundedRect(ctx, x, y, barWidth, barHeight, 2);
        if (!slot.hatch) return;

        // fillRoundedRect 留下的圆角路径正好用于裁剪斜纹。
        const { stroke, accent, lineWidth, spacing } = slot.hatch;
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        for (let offset = -barHeight; offset <= barWidth + barHeight; offset += spacing * Math.SQRT2) {
          ctx.moveTo(x + offset, y + barHeight);
          ctx.lineTo(x + offset + barHeight, y);
        }
        ctx.stroke();
        if (accent) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
        ctx.restore();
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
