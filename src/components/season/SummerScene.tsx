import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { SeasonalOptions } from "@/utils/seasons";
import { Hut, Island, Palm, Sail } from "./SummerArt";
import { mountSea } from "./summer";
import "./summer.css";

function Frond({ shape }: { shape: number[] }) {
  const [length, angle, bow, spread, count] = shape;
  return <g transform={`rotate(${angle})`}>
    <path d={`M0 -3 Q${length/2} ${2*bow-1} ${length} 0 Q${length/2} ${2*bow+2} 0 3Z`}/>
    {[-1,1].flatMap(side=>Array.from({length:count},(_,i)=>{
      // 固定扰动，监控数据刷新时保持每片叶子的位置。
      const seed = angle + side*17 + i*37;
      const t = (i + .56 + .21*Math.sin(seed*3))/count*.91;
      const x = length*t, y = 4*bow*t*(1-t);
      const tilt = Math.atan2(4*bow*(1-2*t),length)*180/Math.PI;
      const dx = length*(.18-.093*t)*(1+.13*Math.sin(seed));
      const dy = side*spread*(side>0?1:.67)*Math.sin((t+.09)*2.88)**.74*(1+.17*Math.cos(seed*2));
      return <path key={side*(i+1)} transform={`translate(${x} ${y}) rotate(${tilt})`}
        d={`M-4 0 Q${dx*.67} ${dy*.09} ${dx} ${dy} Q${dx*.44} ${dy*.48} 0 0Z`}/>;
    }))}
  </g>;
}

function Sky({compact}:{compact:boolean}) {
  return <>
    <svg className="summer-palm" viewBox="0 0 220 130">
      <g transform="translate(220 1) scale(-1 1)">
        <Frond shape={[198,10,-12,28,16]}/>
        <Frond shape={[119,79,-9,22,10]}/>
        <Frond shape={[compact?131:156,compact?30:39,-13,31,13]}/>
      </g>
    </svg>
    <svg className="summer-disc" viewBox="0 0 24 24">
      <g className="day"><circle cx="12" cy="12" r="12" fill="#ffd27a"/>
        <path fill="#c1e2ee" d="M7 21a3 3 0 0 1 3-3 5 5 0 0 1 9-2 4 4 0 0 1 7 2 3 3 0 1 1 0 6H10a3 3 0 0 1-3-3"/>
      </g>
      <g className="night" fill="#ffe4ab">
        <path d="M15 1A11.45 11.45 0 1 0 23 15.4C10 20 4 5 15 1"/>
        <path d="M-23 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM-62 10l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/>
        <circle cx="-43" cy="17" r="1"/><circle cx="30" cy="6" r="1.2"/>
      </g>
    </svg>
    <svg className="summer-gulls day" width="48" height="22" fill="#588998">
      <path d="M0 6Q9 5 12 10Q15 4 24 4Q16 6 12 14Q8 8 0 6M30 14Q36 13 38 16Q42 12 47 13Q41 14 38 19Q35 15 30 14"/>
    </svg>
  </>;
}

export function SummerScene({options,preview,compact}:{
  options:SeasonalOptions; preview:boolean; compact:boolean;
}) {
  const bubbles = useRef<HTMLDivElement>(null);
  const sea = useRef<HTMLCanvasElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const {speed,density,opacity,summerInteractive,bottom,top} = options;
  useLayoutEffect(()=>{
    if(preview) return;
    const html=document.documentElement;
    const gutter=innerWidth-html.getBoundingClientRect().width;
    if(gutter>0){
      html.style.setProperty("--winter-gutter",gutter+"px");
      html.classList.add("winter-viewport");
    }
    const scroll=()=>sky.current?.style.setProperty("--rise",-Math.min(scrollY,150)+"px");
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    return ()=>{
      window.removeEventListener("scroll",scroll);
      if(gutter>0){
        html.classList.remove("winter-viewport");
        html.style.removeProperty("--winter-gutter");
      }
    };
  },[preview,top]);
  useEffect(()=>{
    if(sea.current) return mountSea(sea.current,compact,speed,summerInteractive);
    const sync=()=>bubbles.current?.toggleAttribute("data-hidden",document.hidden);
    sync();
    document.addEventListener("visibilitychange",sync);
    return ()=>document.removeEventListener("visibilitychange",sync);
  },[compact,speed,summerInteractive,bottom]);
  const style={opacity:opacity/100,"--rate":45/Math.max(1,speed)} as CSSProperties;
  return <>
    <div ref={bubbles} className="season-scene summer-scene" data-season="summer" data-playing={!!speed} style={style} aria-hidden="true">
      {Array.from({length:Math.min(6,Math.ceil(density/13))},(_,i)=>
        <i key={i} style={{[i%2?"left":"right"]:compact?4:8+i*1.7,animationDelay:-i*5.3+"s"}}/>)}
      {bottom && <div className="summer-shore">
        <svg className="summer-island" viewBox="-6 -20 144 23"><Island/></svg>
        {!compact && <svg className="summer-islet" viewBox="-6 -20 144 23"><Island/></svg>}
        <canvas ref={sea}/>
        {!compact && <svg className="summer-sail" viewBox="-20 -36 40 46"><Sail/></svg>}
        <svg className="summer-beach" width={compact?146:265} height={compact?56:80}>
          <path fill="var(--sand)" d={compact?"M0 56Q46 39 94 40T146 32V56Z":"M0 80C100 72 103 58 165 59Q217 60 265 42V80Z"}/>
          <path fill="var(--shade)" d={compact?"M48 54Q90 44 145 45Z":"M72 79Q150 69 258 68Z"}/>
          <g transform={compact?"translate(55 16) scale(.6)":"translate(82 15)"}><Hut/></g>
          {!compact && <g transform="translate(244 54) scale(.64)"><Palm/></g>}
          <g transform={compact?"translate(128 39) scale(.52)":"translate(202 58) scale(.91)"}><Palm/></g>
          <path fill="var(--palm3)" d={compact?"M114 42Q118 36 124 39Q131 32 135 38Q142 32 146 33V42Z":"M174 61Q182 52 192 57Q196 44 207 55Q214 46 222 52Q246 38 265 48V60Z"}/>
        </svg>
      </div>}
    </div>
    {top && <div ref={sky} className="summer-sky" style={style} data-playing={!!speed} aria-hidden="true">
      <Sky compact={compact}/>
    </div>}
  </>;
}
