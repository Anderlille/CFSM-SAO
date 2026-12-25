import { describe, expect, it } from "vitest";
import { normalizeThemeSettings } from "@/utils/themeSettings";
import { draftFromSettings, draftToThemeSettings } from "@/pages/ThemeManage/utils";
import { curvePath, curveSample, curveY } from "../pingCurve";

const colors = normalizeThemeSettings({
  pingLatencyThresholds: { excellent: 30, good: 60, moderate: 90, elevated: 150 },
  pingLatencyColors: { excellent: "#118833", good: "#88bb22", moderate: "#ffaa11", elevated: "#ff8800", critical: "#cc0022" },
  pingLossThresholds: { low: 4, medium: 12 },
  pingLossColors: { zero: "#008877", low: "#ddaa00", medium: "#dd5500", high: "#bb2222" },
});
const bucket = { index: 0, total: 100, lost: 0, startAt: 0, endAt: 60_000, value: 0, loss: 0 };

describe("三网曲线", () => {
  it("单线保存曲线开关时保留默认线路、节点绑定和多线槽位", () => {
    const settings = normalizeThemeSettings({
      enableHomepageMultiPing: false, homepageDefaultPingTaskId: 2,
      homepagePingBindings: { "3": ["node-a"] }, homepageMultiPingTaskIds: [1, 3, 4],
    });
    const draft = draftFromSettings(settings);
    draft.enableThreeNetCurve = true;
    expect(normalizeThemeSettings(draftToThemeSettings(draft))).toMatchObject({
      enableHomepageMultiPing: false, enableThreeNetCurve: true, homepageDefaultPingTaskId: 2,
      homepagePingBindings: { "3": ["node-a"] }, homepageMultiPingTaskIds: [1, 3, 4],
    });
  });

  it("单线图在缺样处断开，分段颜色跟随延迟和丢包各自的阈值", () => {
    const samples = [bucket, { ...bucket, value: 80, loss: 3 }, { ...bucket, total: 0 }, { ...bucket, loss: 17 }]
      .map(b => curveSample(b, colors));
    const points = samples.map(s => curveY(s, 80, 36));
    const latency = curvePath(samples, points, "latency", 10, 24);
    const loss = curvePath(samples, points, "loss", 10, 36);
    for (const paths of [latency, loss]) {
      expect(paths.line.match(/M/g)).toHaveLength(2);
      expect(paths.area.match(/Z/g)).toHaveLength(2);
      expect(paths.stops.map(s => s.offset)).toEqual([0.125, 0.375, 0.875]);
    }
    expect(latency.stops[1].color).toBe("#ffaa11");
    expect(loss.stops[1].color).toBe("#ddaa00");
  });

  it("单时段尖峰占满本时段，前后边界直接换色，阴影保持渐变", () => {
    const samples = [bucket, bucket, { ...bucket, value: 260, loss: 20 }, bucket]
      .map(b => curveSample(b, colors));
    const points = samples.map(s => curveY(s, 260, 44));
    for (const metric of ["latency", "loss"] as const) {
      const { strokeStops, stops } = curvePath(samples, points, metric, 10, 44);
      const normal = metric === "latency" ? "#118833" : "#008877";
      const high = metric === "latency" ? "#cc0022" : "#bb2222";
      expect(strokeStops.map(s => s.offset)).toEqual([0, .5, .5, .75, .75, 1]);
      expect(strokeStops.map(s => s.color)).toEqual([normal, normal, high, high, normal, normal]);
      expect(stops.map(s => s.offset)).toEqual([.125, .375, .625, .875]);
    }
  });

  it("全程零丢包时绘制正常档水平线，有丢包时连续连接零值", () => {
    const samples = [0, 0, 6, 0, 0, 4, 0, 0].map(loss => curveSample({ ...bucket, loss }, colors));
    const points = samples.map(s => curveY(s, 80, 36));
    const flat = curvePath(samples.slice(0, 2), points.slice(0, 2), "loss", 10, 36);
    expect(flat.line).toMatch(/^M0 .*H20$/);
    expect(flat.stops.map(stop => stop.color)).toEqual(["#008877", "#008877"]);
    expect(points[0].loss).toEqual(points[1].loss);
    const peaks = curvePath(samples, points, "loss", 10, 36);
    expect(peaks.stops[1]).toEqual({ offset: 1.5 / 8, color: "#008877" });
    expect(peaks.stops[3]).toEqual({ offset: 3.5 / 8, color: "#008877" });
    expect(peaks.line.match(/M/g)).toHaveLength(1);
    expect(peaks.line.match(/C/g)).toHaveLength(7);
    expect(peaks.line).toMatch(/^M0 .*H80$/);
    expect(curvePath(samples, points, "latency", 10, 25).line).not.toBe("");
  });

  it("零丢包线在缺样和离线时断开", () => {
    const samples = [bucket, { ...bucket, total: 0 }, bucket, { ...bucket, offline: true }, bucket]
      .map(b => curveSample(b, colors));
    const points = samples.map(s => curveY(s, 80, 36));
    expect(curvePath(samples, points, "loss", 10, 36).line.match(/M/g)).toHaveLength(3);
  });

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

  it.each([36, 44, 56])("高度 %i 时小比例丢包可见，零值及悬停圆点留出底边", height => {
    const y = (loss: number) => curveY(curveSample({ ...bucket, loss }, colors), 100, height).loss!;
    expect(height - y(0)).toBeGreaterThanOrEqual(5);
    expect(y(0) - y(2)).toBeGreaterThan(4);
    expect(y(0.5)).toBeGreaterThan(y(2));
    expect(y(2)).toBeGreaterThan(y(100));
    expect(y(100)).toBeGreaterThan(curveY(curveSample(bucket, colors), 100, height).latency! + 3);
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
