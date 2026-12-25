// 访客信息行为参考 Tokinx/cf-server-monitor-theme-emerald 的 VisitorInfoCard.vue。
export function maskVisitorIp(ip: string) {
  if (!ip.includes(":")) {
    return ip.replace(/^(\d+\.\d+\.)(\d+)(\.\d+)$/, (_, prefix, part, suffix) =>
      prefix + "*".repeat(part.length) + suffix);
  }
  const [address, scope] = ip.split("%");
  const prefix = address.split("::")[0].split(":").slice(0, 4).join(":");
  return prefix + (address.includes("::") ? "::*" : ":*") + (scope ? "%" + scope : "");
}

export function visitorClient(ua: string) {
  const device = /android/i.test(ua) ? "Android 手机"
    : /iphone|ipod/i.test(ua) ? "iPhone"
    : /ipad/i.test(ua) ? "iPad"
    : /tablet/i.test(ua) ? "平板电脑" : "桌面设备";
  const browser = /Edg\/\d/i.test(ua) ? "Edge"
    : /OPR\/\d/i.test(ua) ? "Opera"
    : /Chrome\/\d/i.test(ua) ? "Chrome"
    : /Firefox\/\d/i.test(ua) ? "Firefox"
    : /Safari/i.test(ua) ? "Safari" : "未知浏览器";
  return { device, browser };
}

type Fields = Record<string, unknown>;

function fields(value: unknown): Fields {
  return value && typeof value === "object" ? value as Fields : {};
}

function firstText(...values: unknown[]) {
  return values.find((v): v is string => typeof v === "string" && !!v.trim())?.trim() ?? "";
}

function parseGeo(raw: unknown) {
  const response = fields(raw);
  if (response.success === false || response.error || (response.code != null && response.code !== 0)) return null;
  const data = response.code === 0 ? fields(response.data) : response;
  const ip = firstText(data.ip);
  if (!ip || !/^[a-f\d.:]+$/i.test(ip) || !/[.:]/.test(ip)) return null;
  const connection = fields(data.connection);
  const asn = fields(data.asn);
  const dc = fields(data.datacenter);
  const location = fields(data.location);
  const country = firstText(location.country, data.country_name, data.country, dc.country);
  const city = firstText(location.city, location.state, data.city, data.region, data.province, dc.city, dc.region);
  const code = firstText(location.country_code, data.country_code, data.countryCode, asn.country, dc.country);
  return {
    ip,
    location: [country, city].filter(Boolean).join(" · ") || "未知位置",
    countryCode: /^[a-z]{2}$/i.test(code) ? code.toLowerCase() : "",
    isp: firstText(data.isp, data.organization, data.asn_organization, connection.isp, connection.org,
      asn.org, fields(data.company).name, dc.datacenter, asn.descr, data.org) || "未知运营商",
  };
}

const providers = [
  "https://api.ip.sb/geoip",
  "https://ipwho.is/",
  "https://api.ipapi.is/",
  "https://ipapi.co/json/",
  "https://api.vore.top/api/IPdata",
];

export async function getVisitorGeo(signal: AbortSignal) {
  for (const url of providers) {
    if (signal.aborted) return null;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, url === providers.at(-1) ? 5000 : 4000);
    try {
      const response = await fetch(url, {
        signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer",
      });
      if (!response.ok) continue;
      const geo = parseGeo(await response.json());
      if (geo) return geo;
    } catch {
      // 当前服务超时或返回内容不可用时，按顺序尝试下一家。
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }
  }
  return null;
}
