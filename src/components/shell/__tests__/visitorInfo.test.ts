import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeThemeSettings } from "@/utils/themeSettings";
import { draftFromSettings, draftToThemeSettings } from "@/pages/ThemeManage/utils";
import { getVisitorGeo, maskVisitorIp, visitorClient } from "../visitorInfo";

describe("访客信息卡片", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("默认显示，保存后保留关闭状态", () => {
    const draft = draftFromSettings(normalizeThemeSettings({}));
    expect(draft.visitorInfoCardEnabled).toBe(true);
    draft.visitorInfoCardEnabled = false;
    expect(normalizeThemeSettings(draftToThemeSettings(draft)).visitorInfoCardEnabled).toBe(false);
  });

  it("收起时遮罩 IPv4 第三段和 IPv6 后缀", () => {
    expect(maskVisitorIp("203.0.113.9")).toBe("203.0.***.9");
    expect(maskVisitorIp("2001:db8::1")).toBe("2001:db8::*");
    expect(maskVisitorIp("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2:*");
  });

  it("设备与浏览器识别", () => {
    expect(visitorClient("Windows Chrome/120 Edg/120")).toEqual({ device: "桌面设备", browser: "Edge" });
    expect(visitorClient("iPhone Safari/604")).toEqual({ device: "iPhone", browser: "Safari" });
  });

  it("失败才切换服务，识别运营商和国旗", async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(
      Response.json({ ip: "203.0.113.9", country: "中国", city: "上海", country_code: "CN", connection: { isp: "ISP" } }),
    );
    vi.stubGlobal("fetch", fetcher);
    expect(await getVisitorGeo(new AbortController().signal)).toEqual({
      ip: "203.0.113.9", countryCode: "cn", location: "中国 · 上海", isp: "ISP",
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("取消后不再查询，所有服务失败时返回空结果", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetcher);
    const controller = new AbortController();
    controller.abort();
    expect(await getVisitorGeo(controller.signal)).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
    expect(await getVisitorGeo(new AbortController().signal)).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(5);
  });
});
