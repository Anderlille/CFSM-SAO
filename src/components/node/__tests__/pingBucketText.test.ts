import { describe, expect, it } from "vitest";
import { formatHealthBucketTooltip, formatPingLatency, formatPingLoss } from "../pingBucketText";

describe("方格和曲线的读数格式", () => {
  it("延迟最多一位小数，整数不补零", () => {
    expect([0, 60, 60.4, 60.48].map(formatPingLatency)).toEqual(["0", "60", "60.4", "60.5"]);
  });

  it("平均丢包固定一位，时段值最多一位，保留方格的丢包数量", () => {
    expect(formatPingLoss(0, "average")).toBe("0.0");
    expect(formatPingLoss(0, "bucket")).toBe("0");
    expect(formatPingLoss(3.04, "average")).toBe("3.0");
    expect(formatPingLoss(15.78, "bucket")).toBe("15.8");
    const bucket = { index: 0, startAt: 0, endAt: 60_000, value: 60.4, loss: 16, lost: 4, total: 24 };
    expect(formatHealthBucketTooltip(bucket, "loss")).toMatch(/16% · 4\/24$/);
    expect(formatHealthBucketTooltip(bucket, "latency")).toMatch(/60\.4 ms$/);
  });
});
