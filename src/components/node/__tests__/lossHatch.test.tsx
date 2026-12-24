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
  index, loss, value: 30, total: loss == null ? 0 : 100, lost: loss ?? 0,
  startAt: null, endAt: null, offline: index === 5,
}));

function renderBars(enabled: boolean, kind: "latency" | "loss" = "loss") {
  vi.mocked(useThemeSettings).mockReturnValue({
    ...normalizeThemeSettings({
      enablePingLossHatch: enabled,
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
    ["default", "#ef4444", "#fee2e2", "#3b1616", 1.3, 2.4],
    ["eva", "#f58d39", "#ffedd5", "#281710", 1.2, 3],
    ["divergence", "#facc15", "#facc15", "#24160e", 1.1, 3.2],
    ["aurora", "#dce5da", "#dce5da", "#1c251b", 1, 3.6],
  ] as const)("matches the upstream %s hatch after switching presets or loading old settings",
    (id, loss, light, dark, lineWidth, step) => {
      const preset = STATUS_BAR_PRESETS.find(p => p.id === id)!.lossColors;
      expect(preset.loss).toBe(loss);
      // 旧版完整保存后 loss 等于 low；未保存的预设则没有 loss。
      for (const oldLoss of [undefined, preset.low, preset.loss]) {
        const settings = normalizeThemeSettings({
          matrixColorTheme: "aurora",
          pingLossColors: { ...preset, loss: oldLoss },
        });
        expect(settings.pingLossColors.loss).toBe(loss);
        const options = {
          lossColors: settings.pingLossColors,
          lossThresholds: settings.pingLossThresholds,
        };
        const plain = buckets.slice(1, 4).map(bucket =>
          healthBarSlotModel(bucket, "loss", options).color);
        expect(plain).toEqual([preset.low, preset.medium, preset.high]);
        for (const isDark of [true, false]) {
          const slots = buckets.map(bucket => healthBarSlotModel(bucket, "loss", {
            ...options, isDark, enablePingLossHatch: true,
          }));
          expect(slots[0].color).toBe(preset.zero);
          expect(slots[0].hatch).toBeUndefined();
          expect(slots[4].hatch).toBeUndefined();
          expect(slots[1]).toMatchObject({
            color: isDark ? dark : light,
            hatch: { lineWidth, spacing: step / Math.SQRT2, accent: expect.any(String) },
          });
          for (const i of [2, 3, 5]) expect(slots[i]).toEqual(slots[1]);
        }
      }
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

  it("preserves the three loss colors when disabled and never stripes latency", () => {
    const { mini, compact } = renderBars(false);
    expect(mini.slice(1, 4).map(bar => bar.getAttribute("fill")))
      .toEqual(["#eab308", "#ea4f2e", "#e52c2c"]);
    expect(compact.every(bar => !bar.style.backgroundImage)).toBe(true);
    const { root } = renderBars(true, "latency");
    expect(root.querySelector("pattern")).toBeNull();
    expect(root.innerHTML).not.toContain("repeating-linear-gradient");
  });
});
