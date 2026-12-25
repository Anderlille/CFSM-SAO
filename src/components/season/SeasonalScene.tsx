import { SummerScene } from "./SummerScene";
import { useEffect, useState } from "react";
import { SpringScene } from "./SpringScene";
import { WinterScene } from "./WinterScene";
import { defaults, type SeasonPreview, festivalAt, seasonAt, type SeasonalOptions } from "@/utils/seasons";
import { AutumnScene } from "./AutumnScene";
import "./season.css";

type SceneProps = { options: SeasonalOptions; preview?: boolean; compact?: boolean; override?: SeasonPreview | null };

function Decorations({ options, preview = false, compact = false, override }: SceneProps) {
  const [date,setDate] = useState(() => new Date());
  const season = seasonAt(options.season, date);
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setDate(new Date()); };
    document.addEventListener("visibilitychange",refresh);
    const tomorrow = new Date(date);
    tomorrow.setHours(24,0,0,0);
    const timer = window.setTimeout(() => setDate(new Date()), Math.max(0,tomorrow.getTime()-Date.now()));
    return () => {clearTimeout(timer);document.removeEventListener("visibilitychange",refresh)};
  }, [date]);
  if (season === "summer") return <SummerScene options={options} preview={preview} compact={compact || preview}/>;
  if (season === "spring") return <SpringScene options={options} preview={preview} compact={compact || preview}/>;
  if (season === "winter") {
    const lights = override === "christmas" || (!override && options.holiday && festivalAt(date) === "圣诞节");
    return <WinterScene options={options} preview={preview} lights={lights} />;
  }
  return <AutumnScene options={options} preview={preview} compact={compact || preview}/>;
}

export default function SeasonalScene({ options, preview=false, override }: SceneProps) {
  const [small,setSmall] = useState(() => matchMedia("(max-width: 767px)").matches);
  useEffect(()=>{
    const media = matchMedia("(max-width: 767px)");
    const update = () => setSmall(media.matches);
    media.addEventListener("change",update);
    return () => media.removeEventListener("change",update);
  },[]);
  if (override) {
    const season = override === "christmas" ? "winter" : override;
    return <Decorations compact={small} options={{ ...defaults, enabled: true, season }} override={override} />;
  }
  if (!options.enabled || (!preview && small && !options.mobile)) return null;
  return <Decorations compact={small} options={options} preview={preview}/>;
}
