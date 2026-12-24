import { describe, expect, it } from "vitest";
import { normalizeThemeSettings } from "@/utils/themeSettings";
import { draftFromSettings, draftToThemeSettings } from "@/pages/ThemeManage/utils";
import { curveSample, curveY } from "../pingCurve";

const colors = normalizeThemeSettings({
  pingLatencyThresholds: { excellent: 30, good: 60, moderate: 90, elevated: 150 },
  pingLatencyColors: { excellent: "#118833", good: "#88bb22", moderate: "#ffaa11", elevated: "#ff8800", critical: "#cc0022" },
  pingLossThresholds: { low: 4, medium: 12 },
  pingLossColors: { zero: "#008877", low: "#ddaa00", medium: "#dd5500", high: "#bb2222" },
});
const bucket = { index: 0, total: 100, lost: 0, startAt: 0, endAt: 60_000, value: 0, loss: 0 };

describe("三网曲线", () => {
  it("旧设置默认保留光柱，独立保存曲线开关", () => {
    const draft = draftFromSettings(colors);
    expect(draft.enableThreeNetCurve).toBe(false);
    draft.enableThreeNetCurve = true;
    expect(normalizeThemeSettings(draftToThemeSettings(draft))).toMatchObject({
      enableThreeNetCurve: true,
      enablePingLatencyHatch: colors.enablePingLatencyHatch,
      enablePingLossHatch: colors.enablePingLossHatch,
      pingLatencyColors: colors.pingLatencyColors,
      pingLossColors: colors.pingLossColors,
    });
  });

  it("按每个时段各自的阈值选色，延迟和丢包互不覆盖", () => {
    const samples = [30, 60, 90, 150, 151].map((value, i) =>
      curveSample({ ...bucket, value, loss: [13, 4, 0, 12, 0][i] }, colors));
    expect(samples.map(s => s.latencyColor)).toEqual(["#118833", "#88bb22", "#ffaa11", "#ff8800", "#cc0022"]);
    expect(samples.map(s => s.lossColor)).toEqual(["#bb2222", "#ddaa00", "#008877", "#dd5500", "#008877"]);
  });

  it("区分零延迟、缺样、不可达与离线", () => {
    expect(curveSample(bucket, colors)).toMatchObject({ latency: 0, loss: 0 });
    expect(curveSample({ ...bucket, total: 0 }, colors)).toMatchObject({ latency: null, loss: null });
    expect(curveSample({ ...bucket, loss: 100 }, colors)).toMatchObject({
      latency: null, loss: 100, lossColor: "#bb2222",
    });
    expect(curveSample({ ...bucket, offline: true }, colors)).toMatchObject({
      latency: null, loss: null, offline: true, lossColor: "#bb2222",
    });
  });

  it("缺样处不连线，丢包和延迟的绘制区域不重叠", () => {
    const point = (value: number | null, loss: number | null) =>
      curveY(curveSample({ ...bucket, value, loss }, colors), 100, 36);
    expect(point(null, null)).toEqual({ latency: null, loss: null });
    expect(point(80, 2).latency!).toBeLessThan(point(20, 1).latency!);
    expect(point(0, 0).latency!).toBeLessThan(point(null, 100).loss!);
    expect(point(40, 0.5).loss!).toBeLessThan(point(40, 0).loss!);
  });
});
