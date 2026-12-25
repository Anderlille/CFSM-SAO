import { useEffect, useState } from "react";
import { Building2, Clock4, Globe, Monitor, Network, PanelsTopLeft } from "lucide-react";
import { hostAssetUrl } from "@/services/cfsm/config";
import { getVisitorGeo, maskVisitorIp, visitorClient } from "./visitorInfo";
import "./visitor-info.css";

export function VisitorInfoCard() {
  const [expanded, setExpanded] = useState(false);
  const [flagError, setFlagError] = useState(false);
  const [geo, setGeo] = useState<Awaited<ReturnType<typeof getVisitorGeo>>>();
  const [client] = useState(() => visitorClient(navigator.userAgent));
  const [visitTime] = useState(() => new Intl.DateTimeFormat("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date()));

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void getVisitorGeo(signal).then(result => {
      if (!signal.aborted) setGeo(result);
    });
    return () => controller.abort();
  }, []);

  const rows = [
    { label: "来源", icon: Globe, value: geo?.location ?? "网络访客" },
    { label: "设备", icon: Monitor, value: client.device, detail: true },
    { label: "IP", icon: Network, value: geo ? (expanded ? geo.ip : maskVisitorIp(geo.ip)) : "暂无法获取" },
    { label: "浏览器", icon: PanelsTopLeft, value: client.browser },
    { label: "运营商", icon: Building2, value: geo?.isp ?? "网络信息不可用", detail: true },
    { label: "访问时间", icon: Clock4, value: visitTime, detail: true },
  ];

  return (
    <button type="button" className="visitor-info-card" aria-expanded={expanded}
      aria-label={expanded ? "收起访客信息" : "展开访客信息"} aria-busy={geo === undefined}
      onClick={() => setExpanded(open => !open)}>
      {rows.filter(row => expanded || !row.detail).map(({ label, icon: Icon, value }, index) => (
        <span className="visitor-info-item" key={label} style={{ animationDelay: index * 28 + "ms" }}>
          {index === 0 && geo?.countryCode && !flagError ? (
            <img src={hostAssetUrl(`/flags/${geo.countryCode}.svg`)} alt={geo.countryCode.toUpperCase()}
              onError={() => setFlagError(true)} />
          ) : <Icon size={16} aria-hidden />}
          {geo === undefined ? <span className="visitor-info-loading" /> : (
            <span className="visitor-info-text" title={value}>{value}</span>
          )}
        </span>
      ))}
    </button>
  );
}
