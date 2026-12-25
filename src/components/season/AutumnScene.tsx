import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { SeasonalOptions } from "@/utils/seasons";
import { Hut } from "./SummerArt";
import { mountAutumn } from "./autumn";
import "./autumn.css";

function Branch({small}:{small:boolean}) {
  // 叶柄坐标、旋角、尺寸、姿态、色号。手机的六处着生点单独布置。
  const leaves=small ? [
    [22,12,-115,.57,1,1],[48,10,-107,.52,2,3],[94,15,151,.56,1,2],
    [42,17,-153,.68,0,0],[91,32,-166,.69,2,1],[68,14,155,.66,0,3],
  ] : [
    [38,28,-103,.76,1,1],[78,10,-125,.76,2,3],[134,8,-128,.68,1,2],
    [185,34,-155,.88,0,1],[110,17,-172,.88,1,0],[67,38,-141,.94,0,3],
    [168,56,128,.65,2,2],[123,48,-133,.85,2,1],[205,53,171,.94,1,1],
    [152,67,-156,1.16,0,0],[184,79,166,.97,2,3],[149,18,154,.82,0,3],
    [86,35,171,.64,1,2],
  ];
  return <svg className="maple-branch" viewBox={small?"0 0 110 70":"0 0 220 130"}>
    <path fill="var(--bark)" d={small?"M113 -5Q86 10 66 11Q39 17 21 11Q40 20 68 14Q97 10 114 2Z":"M228 -10Q199 12 153 13Q127 15 94 29Q64 38 35 27Q61 42 96 33Q124 21 155 18Q201 15 228 1Z"}/>
    <path fill="none" stroke="var(--bark)" strokeWidth={small?1.2:1.65} strokeLinecap="round"
      d={small?"M42 15L42 17M68 13Q55 13 48 10M92 6Q91 12 94 15M95 5Q87 19 91 32M68 12L68 14":
      "M166 15Q151 40 152 67M155 39L123 48M153 51L168 56M197 10Q201 36 184 79M195 47L205 53M198 23L185 34M146 16Q108 10 78 10M110 12L110 17M145 16L134 8M149 15L149 18M86 32L86 35M70 35L67 38"}/>
    {leaves.map(([x,y,a,s,pose,tone],i)=>
      <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${s*(pose===1?.52:1)} ${s}) skewX(${pose===1?16:0})`}>
        <path fill={`var(--leaf${tone})`} d={pose===2?
          "M0 0L-14 1L-10 -3L-19 -8L-14 -10L-18 -17L-6 -11L-6 -22L-3 -19L3 -34Q12 -25 9 -13L16 -16Q16 -2 0 0":
          "M0 0L-11 3L-9 -1L-19 -5L-14 -7L-19 -14L-10 -10L-11 -16L-5 -10L-7 -22L-4 -19L0 -33L4 -19L8 -23L6 -10L12 -16L12 -11L20 -14L16 -7L20 -5L10 -1L12 3Z"}/>
        <path fill="#6c2024" opacity=".22" d={pose===2?"M0 0Q19 -13 3 -34Q10 -19 0 0":"M0 0L0 -33L4 -19L8 -23L6 -10L12 -16L12 -11L20 -14L16 -7L20 -5L10 -1L12 3Z"}/>
        <path stroke="#ffdda6" strokeWidth=".85" opacity=".63" fill="none" d={pose===2?"M0 -2Q6 -17 3 -27M1 -4L-10 -10":"M0 -2V-25M0 -4L-11 -9M0 -4L11 -9"}/>
      </g>)}
  </svg>;
}

function Trees({layout}:{layout:number[][]}) {
  return layout.map(([x,y,w,h,tilt,color],i)=>
    <g key={i} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${w} ${h})`}>
      <path fill={`var(--tree${color})`} d={i%2?
        "M-4 -10Q-22 -8 -21 -19L-25 -21Q-25 -31 -15 -31Q-19 -39 -7 -40Q-5 -50 6 -45L12 -46L13 -40Q25 -39 19 -29Q31 -21 17 -16Q16 -9 -4 -10":
        "M-1 -14Q-14 -8 -19 -17L-16 -21Q-26 -27 -14 -33L-17 -36Q-10 -45 -6 -43L1 -52Q11 -51 10 -41L16 -42Q23 -32 16 -29Q25 -17 14 -17L9 -13Z"}/>
      <path fill="#6f2630" opacity=".2" d="M-16 -19Q-6 -19 -8 -26Q3 -23 6 -35Q21 -33 16 -26Q24 -16 10 -15Q0 -10 -16 -19"/>
      <path fill="var(--trunk)" d="M-2 1L-1 -17L-12 -30L-1 -20L1 -39L2 -26L12 -33L2 -23L1 -15L12 -21L1 -12L2 1Z"/>
    </g>);
}

function Valley({small}:{small:boolean}) {
  return <div className="autumn-shore">
    <svg className="autumn-ridges" width="100%" height="100%" viewBox="0 0 1024 80" preserveAspectRatio="none">
      <path fill="var(--ridge)" d={small?"M0 42Q145 -7 309 31T605 32T1024 25V80H0Z":"M0 36C130 45 131 -12 295 26S512 38 621 16S789 51 1024 18V80H0Z"}/>
      <path fill="var(--hill)" d="M0 27Q90 14 185 39C279 64 334 17 450 38S650 20 773 33S915 26 1024 32V80H0Z"/>
    </svg>
    <svg width="100%" height="100%" viewBox="0 0 1024 80" preserveAspectRatio="none">
      <path fill="var(--meadow)" d="M0 43Q200 49 340 54Q600 40 1024 45V80H0Z"/>
      <path fill="var(--earth)" d="M0 57Q250 57 442 66Q675 51 1024 58V80H0Z"/>
    </svg>
    <svg width={small?120:315} height="100%">
      <Trees layout={small?[[2,42,.56,.57,-8,0],[29,42,.5,.81,7,2],[53,43,.69,.48,-5,1],[76,40,.28,.5,-8,0],[102,41,.32,.29,9,3]]:
        [[0,60,.93,.77,-4,1],[42,59,.86,1.06,6,0],[70,60,.78,.64,4,2],[104,58,1.2,1.04,-9,1],[140,59,.51,.68,-4,3],[169,59,.6,.45,6,0],[220,56,.48,.52,4,2],[242,56,.6,.37,-3,0],[282,55,.26,.31,5,1]]}/>
    </svg>
    <svg className="autumn-home" width={small?196:471} height="100%">
      <Trees layout={small?[[64,41,.32,.38,-8,1],[82,42,.5,.61,-4,0],[164,41,.54,.47,7,1],[184,43,.56,.75,-4,3]]:
        [[125,55,.29,.28,0,1],[174,55,.44,.53,-5,0],[191,55,.55,.34,5,3],[244,59,.95,.76,-9,1],[272,58,.6,1.01,6,2],[380,60,.66,.66,4,0],[412,59,1.02,1.08,7,3],[454,59,1.05,.78,-4,1]]}/>
      <path fill="var(--trail)" d={small?"M112 43C78 47 44 43 57 48S100 51 67 56H16C91 51 29 51 44 46S83 46 112 42Z":"M315 62C272 70 110 58 122 66S201 73 157 80H22C184 73 65 71 85 65S262 66 315 60Z"}/>
      <g transform={small?"translate(99 15) scale(.63)":"translate(296 16) scale(1.04)"}><Hut/></g>
    </svg>
  </div>;
}

export function AutumnScene({options,preview,compact}:{options:SeasonalOptions;preview:boolean;compact:boolean}) {
  const back=useRef<HTMLCanvasElement>(null);
  const leaves=useRef<HTMLDivElement>(null);
  const {speed,cards,top,bottom,density,opacity,autumnInteractive}=options;
  useLayoutEffect(()=>{
    if(preview) return;
    const html=document.documentElement;
    const gutter=innerWidth-html.getBoundingClientRect().width;
    if(gutter>0){
      html.style.setProperty("--winter-gutter",gutter+"px");
      html.classList.add("winter-viewport");
    }
    const parallax=leaves.current?.parentElement;
    const scroll=()=>parallax?.style.setProperty("--rise",-Math.min(scrollY,150)+"px");
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    return ()=>{
      window.removeEventListener("scroll",scroll);
      parallax?.style.removeProperty("--rise");
      if(gutter>0){
        html.classList.remove("winter-viewport");
        html.style.removeProperty("--winter-gutter");
      }
    };
  },[preview]);
  useEffect(()=>{
    if(back.current && leaves.current) return mountAutumn(back.current,leaves.current,compact,{speed,density,cards,bottom,autumnInteractive});
  },[compact,speed,density,cards,bottom,autumnInteractive]);
  const style={opacity:opacity/100,"--branch-time":315/Math.max(speed,1)+"s"} as CSSProperties;
  return <>
    <div className="season-scene autumn-scene" data-season="autumn" aria-hidden="true" style={style}>
      {bottom && <Valley small={compact}/>}
      <canvas ref={back}/>
    </div>
    <div className="autumn-leaves" ref={leaves} aria-hidden="true" />
    <div className="autumn-overlay" data-playing={!!speed} aria-hidden="true" style={style}>
      {top && <><div className="autumn-disc"/><Branch small={compact}/></>}
    </div>
  </>;
}
