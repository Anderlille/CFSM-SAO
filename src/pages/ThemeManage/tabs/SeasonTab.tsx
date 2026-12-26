import { safeLazy } from "@/utils/safeLazy";
import { Suspense } from "react";
import { Activity, CloudRain, Leaf, Snowflake, Waves } from "lucide-react";
import { InstancePanel } from "@/components/instance/InstancePanel";
import { seasons, seasonAt, type SeasonalOptions } from "@/utils/seasons";

const SeasonalScene = safeLazy(() => import("@/components/season/SeasonalScene"));
const choices = {
  spring: ["新柳春雨", CloudRain, "#8FBFAE"],
  summer: ["海岛晴夏", Waves, "#0ea5e9"],
  autumn: ["枫林晚照", Leaf, "#ed8936"],
  winter: ["冬日初雪", Snowflake, "#70b3ed"],
} as const;
const presets = [["轻量",25,30,55],["标准",50,45,75],["丰富",90,60,95]] as const;

export function SeasonTab({ options, onChange }: { options: SeasonalOptions; onChange: (value: SeasonalOptions) => void }) {
  const change = (patch: Partial<SeasonalOptions>) => onChange({ ...options, ...patch });
  const current = seasonAt(options.season, new Date());
  const button = "surface-inset flex items-center justify-center gap-2 py-3 text-sm font-semibold aria-pressed:ring-2 aria-pressed:ring-(--accent-500)";
  return <>
    <InstancePanel title="季节特效" kicker="首页" description="只装饰首页。手机端可单独关闭，系统开启减少动态效果时仅显示静态装饰。">
      <div className="grid gap-4">
        <label className="surface-inset flex justify-between items-center px-4 py-3 setting-subhead-title">
          启用季节特效
          <input type="checkbox" checked={options.enabled} onChange={e=>change({enabled:e.target.checked})} className="size-4 accent-(--accent-500)"/>
        </label>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {seasons.map(id=>{
            const [name,Icon,color] = choices[id];
            return <button key={id} type="button" className={button} aria-pressed={options.season===id}
              onClick={()=>change({season:id})}><Icon size={19} color={color}/>{name}</button>;
          })}
        </div>
        <label className="flex gap-2 items-center text-sm">
          <input type="checkbox" className="size-4 accent-(--accent-500)" checked={options.season==="auto"}
            onChange={e=>change({season:e.target.checked?"auto":current})}/>
          自动跟随季节（北半球）
        </label>
        <p className="setting-hint">预览 · {choices[current][0]}{!options.enabled && "（首页尚未启用）"}</p>
        <div className="season-preview">
          <Suspense fallback={null}><SeasonalScene options={{...options,enabled:true}} preview/></Suspense>
          <div className="season-sample">
            <div className="flex gap-2 items-center mb-3 font-bold"><span className="mao-nav-brand-icon"><Activity/></span>CFSM-SMAX</div>
            <div className="sample-card text-sm">
              <strong>示例节点</strong><span className="float-right text-emerald-500">在线</span>
              <div className="flex justify-between mt-3 text-xs"><span>CPU 24%</span><span>延迟 38 ms</span><span>丢包 0%</span></div>
              <div className="mt-2 h-1 rounded bg-(--border)"><div className="w-1/4 h-full rounded bg-(--accent-500)"/></div>
            </div>
          </div>
        </div>
      </div>
    </InstancePanel>
    <InstancePanel title="动画与装饰" kicker="细节" description={current === "autumn" ? "枫叶偶尔停在卡片上沿，稍后随风飘走。轻划底景可扬起落叶。" : current === "summer" ? "白昼海鸥掠过，夜晚浪尖泛蓝。轻划底部海面可激起涟漪。" : current === "spring" ? "细雨与柳叶随风飘落，卡片顶部偶尔溅起水花。每隔 30～50 秒，燕子从留白处掠过。" : "冬季积雪约 45 秒成形。12 月 20 至 26 日，开启顶部和节日装饰后，松枝上会亮起彩灯。"}>
      <div className="grid gap-4">
        <div className="grid grid-cols-3 gap-3">
          {presets.map(([label,density,speed,opacity])=><button key={label} type="button" className={button}
            aria-pressed={options.density===density && options.speed===speed && options.opacity===opacity}
            onClick={()=>change({density,speed,opacity})}>{label}</button>)}
        </div>
        {([["density","粒子数量"],["speed","飘动速度"],["opacity","背景不透明度"]] as const).map(([key,title])=>
          <label key={key} className="flex items-center gap-3 text-sm">
            <span className="w-22">{title}</span>
            <input className="min-w-0 flex-1 accent-(--accent-500)" type="range" aria-label={title} min={0} max={100} value={options[key]} onChange={e=>change({[key]:Number(e.target.value)})}/>
            <span className="tabular-nums text-right w-11">{options[key]}%</span>
          </label>)}
        <div className="grid sm:grid-cols-2 gap-3">
          {([["top","顶部装饰"],["cards","卡片顶部点缀"],["bottom","底部装饰"],["holiday","节日限定装饰"],current === "autumn" ? ["autumnInteractive","轻划扬起落叶"] as const : current === "summer" ? ["summerInteractive","划水涟漪"] as const : current === "winter" ? ["winterInteractive","轻推雪花与拂去积雪"] as const : ["interactive","点击空白处泛起涟漪"] as const,["mobile","移动端特效"]] as const).filter(([key])=>current === "autumn" ? key !== "holiday" : current !== "summer" || (key !== "cards" && key !== "holiday")).map(([key,title])=>
            <label key={key} className="surface-inset flex justify-between items-center px-4 py-3 text-sm">{title}
              <input type="checkbox" className="size-4 accent-(--accent-500)" checked={options[key]} onChange={e=>change({[key]:e.target.checked})}/>
            </label>)}
        </div>
      </div>
    </InstancePanel>
  </>;
}
