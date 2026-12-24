// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { normalizeThemeSettings, STATUS_BAR_PRESETS } from "@/utils/themeSettings";
import { useThemeSettings } from "@/hooks/useThemeSettings";
import { healthBarSlotModel } from "../nodeCardShared";
import { draftFromSettings, draftToThemeSettings } from "@/pages/ThemeManage/utils";
import { CompactHealthBars } from "../CompactNodeCard";
import { MiniHealthBars } from "../MiniNodeCard";

vi.mock("@/hooks/useThemeSettings", () => ({ useThemeSettings: vi.fn() }));
vi.mock("@/hooks/useAppearance", () => ({ useAppearance: () => "light" }));

const buckets = [0, 1, 5, 25, null, null].map((loss, index) => ({
  index, loss, value: [0, 36, 60, 61, 220, 220][index], total: loss == null ? 0 : 100, lost: loss ?? 0,
  startAt: null, endAt: null, offline: index === 5,
}));

function renderBars(enabled: boolean, kind: "latency" | "loss" = "loss", latencyHatch = false) {
  vi.mocked(useThemeSettings).mockReturnValue({
    ...normalizeThemeSettings({
      enablePingLossHatch: enabled,
      enablePingLatencyHatch: latencyHatch,
      pingLossColors: {
        zero: "#00aa00", loss: "#abcdef", low: "#eab308", medium: "#ea4f2e", high: "#e52c2c",
      },
    }),
    isReady: true, isLoading: false, isError: false,
  });
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(
    <>
      <CompactHealthBars buckets={buckets} kind={kind} />
      <MiniHealthBars buckets={buckets} kind={kind} />
    </>,
  );
  return {
    root,
    compact: Array.from(root.querySelectorAll<HTMLElement>(".compact-node-health-bar")),
    mini: Array.from(root.querySelectorAll(".mini-health-bar")),
  };
}

describe("loss bar fill", () => {
  it.each([
    ["default", ["#eab308", "#f97316", "#ef4444"], 1.3, 2.4],
    ["eva", ["#f58d39", "#ea4f2e", "#e52c2c"], 1.2, 3],
    ["divergence", ["#eab308", "#c2410c", "#dc2626"], 1.1, 3.2],
    ["aurora", ["#dce5da", "#dce5da", "#dce5da"], 1, 3.6],
  ] as const)("keeps %s tier colors under the preset hatch, including saved settings",
    (id, expected, lineWidth, step) => {
      const preset = STATUS_BAR_PRESETS.find(p => p.id === id)!.lossColors;
      // 旧版完整保存后 loss 等于 low；未保存的预设则没有 loss。
      for (const oldLoss of [undefined, preset.low, preset.loss]) {
        const settings = normalizeThemeSettings({
          matrixColorTheme: "aurora",
          pingLossColors: { ...preset, loss: oldLoss },
        });
        const options = {
          lossColors: settings.pingLossColors,
          lossThresholds: settings.pingLossThresholds,
        };
        for (const isDark of [true, false]) {
          const plain = buckets.map(bucket => healthBarSlotModel(bucket, "loss", { ...options, isDark }));
          expect(plain.every(slot => !slot.hatch)).toBe(true);
          expect(plain.slice(1, 4).map(slot => slot.color)).toEqual(
            id === "aurora" && isDark ? Array(3).fill("#1c251b") : expected,
          );
          const slots = buckets.map(bucket => healthBarSlotModel(bucket, "loss", {
            ...options, isDark, enablePingLossHatch: true,
          }));
          expect(slots.map(slot => slot.color)).toEqual(plain.map(slot => slot.color));
          expect(slots[0].color).toBe(preset.zero);
          expect(slots[0].hatch).toBeUndefined();
          expect(slots[4].hatch).toBeUndefined();
          const tiers = slots.slice(1, 4);
          expect(new Set(tiers.map(slot => slot.hatch?.background)).size).toBe(id === "aurora" ? 1 : 3);
          expect(new Set(tiers.map(slot => slot.hatch?.stroke)).size).toBe(id === "aurora" ? 1 : 3);
          for (const i of [1, 2, 3, 5]) {
            expect(slots[i].hatch).toMatchObject({
              lineWidth, spacing: step / Math.SQRT2, accent: expect.any(String),
            });
          }
          expect(slots[5]).toEqual(slots[3]);
        }
      }
    });

  it.each([
    ["default", 3, true, "#3b1616", "rgba(248, 113, 113, 0.75)", "rgba(248, 113, 113, 0.6)"],
    ["eva", 1, false, "#ffedd5", "rgba(234, 88, 12, 0.9)", "rgba(234, 88, 12, 0.65)"],
  ] as const)("uses the original %s hatch background and both strokes", (id, index, isDark, background, stroke, accent) => {
    const slot = healthBarSlotModel(buckets[index], "loss", {
      lossColors: STATUS_BAR_PRESETS.find(p => p.id === id)!.lossColors,
      enablePingLossHatch: true,
      isDark,
    });
    expect(slot.hatch).toMatchObject({ background, stroke, accent });
  });

  it("keeps threshold boundaries and custom colors with a legacy single loss color", () => {
    const options = {
      lossColors: { zero: "#10b981", loss: "#ef4444", low: "#fff100", medium: "#f97316", high: "#ef4444" },
      lossThresholds: { low: 2, medium: 7 },
      enablePingLossHatch: true,
    };
    expect([0, 2, 2.1, 7, 7.1, 100].map(loss =>
      healthBarSlotModel({ ...buckets[1], loss }, "loss", options).color
    )).toEqual(["#10b981", "#fff100", "#f97316", "#f97316", "#ef4444", "#ef4444"]);
  });

  it.each([false, true])("preserves hatch=%s when saving and reloading a theme", (enabled) => {
    const draft = draftFromSettings(normalizeThemeSettings({ matrixColorTheme: "eva" }));
    draft.enablePingLossHatch = enabled;
    const saved = draftToThemeSettings(draft);
    expect(normalizeThemeSettings(saved).enablePingLossHatch).toBe(enabled);
  });

  it("uses the sample, not its color, to distinguish loss from healthy and missing slots", () => {
    const options = {
      enablePingLossHatch: true,
      lossColors: { zero: "#fff", low: "#fff", medium: "#fff", high: "#fff" },
    };
    const slots = buckets.map(bucket => healthBarSlotModel(bucket, "loss", options));
    expect(slots.map(slot => !!slot.hatch)).toEqual([false, true, true, true, false, true]);
    expect(slots[1].hatch?.stroke).toContain("rgba(0, 0, 0");
    expect(slots[1].hatch?.background).toBe(slots[1].color);
  });

  it("uses the dark matcha background for the hatch without changing zero loss", () => {
    const options = {
      enablePingLossHatch: true,
      isDark: true,
      lossColors: { zero: "#82dd2d", low: "#dce5da", medium: "#dce5da", high: "#dce5da" },
    };
    expect(healthBarSlotModel(buckets[0], "loss", options).color).toBe("#82dd2d");
    expect(healthBarSlotModel(buckets[2], "loss", options)).toMatchObject({
      color: "#1c251b", hatch: { stroke: expect.any(String) },
    });
  });

  it("hatches loss and offline bars only on compact cards", () => {
    const { compact } = renderBars(true);
    expect(compact.map(bar => bar.getAttribute("style")?.includes("repeating-linear-gradient")))
      .toEqual([false, true, true, true, false, true]);
  });

  it("uses per-tier SVG patterns for loss and offline bars only on mini cards", () => {
    const { root, mini } = renderBars(true);
    const fills = mini.map(bar => bar.getAttribute("fill"));
    expect(fills.map(fill => fill?.startsWith("url("))).toEqual([false, true, true, true, false, true]);
    expect(fills[5]).toBe(fills[3]);
    expect(fills.slice(1, 4).map(fill => {
      const id = fill?.slice(5, -1);
      return root.querySelector(`pattern[id="${id}"] rect`)?.getAttribute("fill");
    })).toEqual(["#eab308", "#ea4f2e", "#e52c2c"]);
  });

  it("preserves the three loss colors when disabled and keeps the loss switch independent of latency", () => {
    const { mini, compact } = renderBars(false);
    expect(mini.slice(1, 4).map(bar => bar.getAttribute("fill")))
      .toEqual(["#eab308", "#ea4f2e", "#e52c2c"]);
    expect(compact.every(bar => !bar.style.backgroundImage)).toBe(true);
    const { root } = renderBars(true, "latency");
    expect(root.querySelector("pattern")).toBeNull();
    expect(root.innerHTML).not.toContain("repeating-linear-gradient");
  });
});

describe("latency bar fill", () => {
  it("defaults to solid even for themes with hatched loss bars", () => {
    expect(normalizeThemeSettings({ enablePingLossHatch: true }).enablePingLatencyHatch).toBe(false);
  });

  it.each([true, false])("saves latency hatch=%s independently of loss", enabled => {
    const draft = draftFromSettings(normalizeThemeSettings({ enablePingLossHatch: !enabled }));
    draft.enablePingLatencyHatch = enabled;
    expect(normalizeThemeSettings(draftToThemeSettings(draft))).toMatchObject({
      enablePingLatencyHatch: enabled, enablePingLossHatch: !enabled,
    });
  });

  it.each([true, false])("keeps the five latency tiers including 0 ms in dark mode=%s", isDark => {
    const options = {
      latencyColors: { excellent: "#0a0", good: "#ccff11", moderate: "#299ae2", elevated: "#222", critical: "#e42" },
      latencyThresholds: { excellent: 20, good: 40, moderate: 60, elevated: 80 },
      enablePingLatencyHatch: true, isDark,
    };
    const slots = [0, 20, 21, 40, 41, 60, 61, 80, 81].map(value =>
      healthBarSlotModel({ ...buckets[0], value }, "latency", options));
    expect(slots.map(slot => slot.color)).toEqual([
      "#0a0", "#0a0", "#ccff11", "#ccff11", "#299ae2", "#299ae2", "#222", "#222", "#e42",
    ]);
    expect(slots[0]).toEqual(healthBarSlotModel(buckets[0], "latency", {
      ...options, enablePingLatencyHatch: false,
    }));
    expect(slots.slice(0, 2).map(slot => slot.hatch)).toEqual([undefined, undefined]);
    expect(slots.slice(2).every(slot => slot.hatch?.lineWidth === 1.1)).toBe(true);
    expect(new Set(slots.slice(2).map(slot => slot.hatch?.background)).size).toBe(4);
    for (const value of [null, -1, NaN, Infinity]) {
      expect(healthBarSlotModel({ ...buckets[0], value }, "latency", options).hatch).toBeUndefined();
    }
    expect(healthBarSlotModel(buckets[5], "latency", options).hatch).toBeUndefined();
  });

  it("uses the excellent threshold even if two tiers share a color", () => {
    const options = {
      enablePingLatencyHatch: true, enablePingLossHatch: true,
      latencyColors: { excellent: "#0a0", good: "#0a0", moderate: "#ff0", elevated: "#f80", critical: "#f00" },
    };
    const slots = [0, 0.1, 36, 60, 60.1].map(value =>
      healthBarSlotModel({ ...buckets[2], value }, "latency", options));
    expect(slots.every(slot => slot.active && slot.color === "#0a0")).toBe(true);
    expect(slots.map(slot => !!slot.hatch)).toEqual([false, false, false, false, true]);
    expect(new Set(slots.map(slot => slot.heightFraction)).size).toBe(1);
  });

  it("keeps the whole excellent tier solid on compact and mini cards independently of the loss switch", () => {
    const { compact, mini } = renderBars(false, "latency", true);
    const expected = [false, false, false, true, true, false];
    expect(compact.map(bar => bar.getAttribute("style")?.includes("repeating-linear-gradient"))).toEqual(expected);
    expect(mini.map(bar => bar.getAttribute("fill")?.startsWith("url("))).toEqual(expected);
    expect(renderBars(false, "loss", true).root.innerHTML).not.toContain("pattern");
  });
});
