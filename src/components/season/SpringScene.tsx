import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { SeasonalOptions } from "@/utils/seasons";
import { mountRain } from "./spring";
import "./spring.css";

// 每条柳梢的末叶和水滴使用同一个局部坐标系。
function Spray({ x, y, length, leaves, drop = false }: {
  x: number; y: number; length: number; leaves: number; drop?: boolean;
}) {
  return <g transform={`translate(${x} ${y})`}>
    <g className="willow-spray" style={{ animationDelay: -x * .12 + "s" }}>
      <path d={`M0 0 Q-3 ${length/3} 0 ${length*.6} T-2 ${length}`}
        stroke="var(--twig)" strokeWidth=".72" fill="none"/>
      {Array.from({length: leaves}, (_,i) => {
        const k = (i+.5)/(leaves+1);
        const angle = (i%2 ? -1 : 1) * (53 - 22*k);
        return <path key={i} className="willow-leaf"
          transform={`translate(${-1.3*Math.sin(k*5)} ${length*k}) rotate(${angle})`}
          d="M0 0Q4 4 -.8 13Q.7 9 -.5 6Q-1.7 3 0 0"/>;
      })}
      <g transform={`translate(-2 ${length})`}>
        <path fill="var(--leaf)" d="M0 0C1.4 4 -1.6 8 -2 12C-3.1 7 -.9 3 0 0"/>
        {drop && <g transform="translate(-2 11.5)">
          <g className="willow-drop">
            <path fill="var(--bead)" d="M0 0Q-3.7 5 0 5Q3.7 5 0 0"/>
            <circle cx="-.65" cy="3.2" r=".55" fill="#e3f4ed"/>
          </g>
        </g>}
      </g>
    </g>
  </g>;
}

// 横向偏移、垂向长度以及叶序各不相同。叶柄落在同一条三次贝塞尔曲线上。
const boughs = [
  { x: 47, y: 14, bend: [-22, 6, -13, 21, -25, 28], angles: [57, -25, 46, -19] },
  { x: 91, y: 6, bend: [-32, 20, 2, 44, -26, 62], angles: [52, -14, 36, -42, -17, 35, 15] },
  { x: 145, y: 11, bend: [-28, 10, 3, 27, -18, 43], angles: [62, 33, -25, -47, 24] },
  { x: 203, y: 7, bend: [-24, 24, 11, 55, -15, 92], angles: [56, 28, -18, 44, -40, -12, 34, 18, -26, 12] },
];

function DesktopWillow() {
  const svg = useRef<SVGSVGElement>(null);
  // 只在挂载时随机化，刷新监控数据不会改变叶片方向。
  const [leaves] = useState(() => boughs.map(({bend, angles}) =>
    angles.map((angle,i) => {
      const t = (i + .44 + Math.random() * .34) / angles.length;
      const u = 1-t;
      const point = (j: number) => 3*u*u*t*bend[j] + 3*u*t*t*bend[j+2] + t*t*t*bend[j+4];
      return {
        x: point(0), y: point(1), angle: angle + Math.random()*16-8,
        length: 17+Math.random()*10+(1-t)*5, width: 4.8+Math.random()*3.5,
      };
    })
  ));
  useLayoutEffect(() => {
    const el = svg.current;
    const main = el?.closest("[data-palette]")?.querySelector("main");
    if (!el || !main) return;
    const fit = () => {
      const bounds = el.getBoundingClientRect();
      // 柳枝整体下移后仍按原位置参与避让计算，保证枝叶长度与原先完全一致。
      const drop = parseFloat(getComputedStyle(el).getPropertyValue("--deco-drop")) || 0;
      const top = bounds.top - drop;
      const bottom = bounds.bottom - drop;
      const obstacles = Array.from(main.querySelectorAll("button, a, [role=button], article, .home-sort"))
        .map(node => node.getBoundingClientRect())
        .filter(r => r.width && r.height && r.right > bounds.left && r.bottom > top && r.top < bottom);
      el.querySelectorAll<SVGGElement>(".willow-length").forEach((g,i) => {
        const {x,y,bend} = boughs[i];
        const start = top+y;
        let scale = 1;
        for (const r of obstacles) {
          const reach = i === 3 ? 42 : 54;
          if (r.right >= bounds.left+x-reach && r.left <= bounds.left+x+23) {
            scale = Math.min(scale, Math.max(0,(r.top-start-5)/(bend[5]+33)));
          }
        }
        g.setAttribute("transform", "scale(1 "+scale+")");
      });
    };
    const resize = new ResizeObserver(fit);
    resize.observe(main);
    const changes = new MutationObserver(records => {
      if (records.some(r => [...r.addedNodes, ...r.removedNodes].some(node =>
        node instanceof Element && (node.matches("button, a, [role=button], article, .home-sort") ||
          node.querySelector("button, a, [role=button], article, .home-sort"))))) fit();
    });
    changes.observe(main,{childList:true,subtree:true});
    window.addEventListener("resize",fit);
    fit();
    return () => {
      resize.disconnect();
      changes.disconnect();
      window.removeEventListener("resize",fit);
    };
  },[]);
  return <svg className="spring-willow desktop-willow" viewBox="0 0 220 130" ref={svg}>
    <path fill="var(--twig)" d="M225 -7C179 28 128 3 85 6Q46 7 11 30Q41 6 85 3C138 0 178 23 205 -6Z"/>
    <path fill="none" stroke="var(--twig)" strokeWidth="1.4" d="M145 10Q131 9 119 -3M78 6L58 -2"/>
    {boughs.map(({x,y,bend},i) =>
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="willow-length">
          <g className="willow-spray" style={{animationDelay: -i*1.4+"s"}}>
            <path d={"M0 -2C"+bend.join(" ")} stroke="var(--twig)" strokeWidth="1.05" fill="none"/>
            {leaves[i].map((leaf,j) => <g key={j} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.width/7} ${leaf.length/28})`}>
              <path fill={(i+j)%3===1?"var(--bud)":"var(--leaf)"} d="M0 0C-6 8 -1 18 -3 28C3 20 5 9 0 0"/>
              <path fill="none" stroke="#cfe9db" strokeWidth=".68" opacity=".62" d="M0 1Q2 12 -2 24"/>
            </g>)}
            <g transform={`translate(${bend[4]} ${bend[5]})`}>
              <path fill="var(--leaf)" d="M0 0C1.8 7 -4.2 13 -5 20C-7.1 13 -2.6 5 0 0"/>
              {(i===1 || i===3) && <g transform="translate(-5 19.5)">
                <g className="willow-drop">
                  <path fill="var(--bead)" d="M0 0Q-5 7 0 7Q5 7 0 0"/>
                  <circle cx="-.8" cy="4.8" r=".85" fill="#e3f4ed"/>
                </g>
              </g>}
            </g>
          </g>
        </g>
      </g>)}
  </svg>;
}

function Willow({ compact }: {compact:boolean}) {
  if (!compact) return <DesktopWillow/>;
  const sprays = [[16,7,10,2],[36,7,22,3],[49,6,40,4]];
  return <svg className="spring-willow" viewBox="0 0 60 64">
    <path fill="var(--twig)" d="M62 -2Q50 7 30 5Q11 4 3 12Q15 5 30 8Q49 12 62 5Z"/>
    {sprays.map(([x,y,length,leaves],i) =>
      <Spray key={x} x={x} y={y} length={length} leaves={leaves} drop={i===0 || i===sprays.length-1}/>)}
  </svg>;
}

function Blossom() {
  return <g>
    <g fill="none" stroke="var(--apricot-twig)" strokeLinecap="round">
      <path d="M0 0Q9 -20 33 -22L50 -31M17 -16L12 -35M22 -18L30 -35M33 -22L45 -18" strokeWidth="2.1"/>
      <path d="M14 -27L8 -30M28 -31L35 -34M42 -27L44 -34M39 -20L40 -14" strokeWidth="1.25"/>
    </g>
    {[[12,-35,1],[30,-35,.87],[45,-18,.88],[50,-31,1.05]].map(([x,y,k]) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${k}) rotate(${x*5})`}>
        {[0,72,144,216,288].map(a =>
          <path key={a} fill="#F2C6CC" transform={`rotate(${a})`} d="M0 0C-4 -3 -2 -6 0 -5Q4 -5 0 0"/>)}
        <circle r="1.2" fill="#d59291"/>
      </g>)}
    {[[8,-30,-45],[35,-34,48],[44,-34,14],[40,-14,173]].map(([x,y,a]) =>
      <path key={x} fill="#dc9fa8" transform={`translate(${x} ${y}) rotate(${a})`} d="M0 1Q-4 -2 0 -5Q4 -2 0 1"/>)}
  </g>;
}

function Bridge() {
  return <g>
    <path fill="var(--bank)" d="M0 38C44 35 47 9 88 9S135 35 176 38V45H128C122 9 54 9 48 45H0Z"/>
    <g fill="none" stroke="var(--rail)" strokeLinecap="round">
      <path d="M1 38C44 35 47 9 88 9S135 35 175 38" strokeWidth="3"/>
      <path d="M3 29C44 25 47 0 88 0S135 25 173 29M16 35V25M41 26V15M65 15V2M88 10V-2M111 15V2M135 26V15M160 35V25" strokeWidth="1.6"/>
    </g>
  </g>;
}

function House() {
  return <g>
    <path fill="var(--wall)" d="M0 16L17 1H66V38H0Z"/>
    <path fill="var(--shade)" d="M34 16H66V38H34Z"/>
    <path fill="var(--ink)" d="M-8 17Q9 14 16 0H58Q63 11 76 15Q60 19 33 17L16 4Q6 16 -8 17M11 38V22H21V38Z"/>
    <path className="spring-window" d="M41 21H48V29H41ZM52 21H59V29H52Z"/>
  </g>;
}

function Shore({ compact }: {compact:boolean}) {
  const uid = useId();
  return <div className="spring-shore">
    <svg className="spring-mountains" viewBox="0 0 900 80" preserveAspectRatio="none">
      {["far","near"].map(layer=>
        <linearGradient key={layer} id={uid+layer} x2="0" y2="1">
          <stop stopColor={`var(--${layer})`}/>
          <stop offset="1" stopColor={`var(--${layer})`} stopOpacity=".12"/>
        </linearGradient>)}
      <path fill={`url(#${uid}far)`} d={compact
        ? "M0 20Q80 0 171 19T360 24Q460 6 510 13T700 23Q815 1 900 14V62H0Z"
        : "M0 11Q44 2 97 17T237 19Q302 0 340 8T405 19Q475 40 552 16T681 18Q735 30 808 9Q851 -1 900 13V60H0Z"}/>
      <path fill={`url(#${uid}near)`} d={compact
        ? "M0 32Q90 22 210 35T449 34Q551 17 642 30T900 23V63H0Z"
        : "M0 23Q62 36 125 20T233 28Q286 46 383 30T550 31Q609 42 702 23T819 23Q855 30 900 16V62H0Z"}/>
    </svg>
    <div className="spring-water">
      {(compact ? [35,64] : [28,52,76]).map((x,i)=>
        <i key={x} style={{left:x+"%",top:[43,66,30][i]+"%",animationDelay:-1.6*i-.8+"s"}}/>)}
    </div>
    {compact ? <>
      <svg className="spring-west" viewBox="0 0 130 56">
        <g transform="translate(14 24) scale(.54)"><Bridge/></g>
        <path fill="var(--bank)" d="M0 33Q18 36 41 49L0 51ZM82 49L104 41L130 44Z"/>
        <g transform="translate(1 39) scale(.38)"><Blossom/></g>
      </svg>
      <svg className="spring-east" viewBox="0 0 106 56">
        <g transform="translate(34 19) scale(.65)"><House/></g>
        <g transform="translate(76 42) scale(.5)"><Blossom/></g>
        <path fill="var(--bank)" d="M0 47Q27 41 56 43Q81 44 106 36V52Z"/>
      </svg>
    </> : <>
      <svg className="spring-west" viewBox="0 0 336 80">
        <g transform="translate(96 22) scale(.98)"><Bridge/></g>
        <g transform="translate(27 55)"><Blossom/></g>
        <path fill="var(--bank)" d="M0 42Q75 49 145 66L0 72ZM220 67Q274 42 336 58Z"/>
        <path fill="var(--shade)" d="M0 58Q47 55 90 66L0 73Z"/>
      </svg>
      <svg className="spring-east" viewBox="0 0 280 80">
        <g transform="translate(92 19)"><House/></g>
        <g transform="translate(182 58) scale(1.16)"><Blossom/></g>
        <path fill="var(--bank)" d="M0 59Q79 50 152 56Q248 59 280 34V69Z"/>
        <path fill="var(--shade)" d="M151 65Q221 55 280 54V73Z"/>
      </svg>
    </>}
  </div>;
}

export function SpringScene({ options, preview, compact }: {
  options: SeasonalOptions; preview: boolean; compact: boolean;
}) {
  const rain = useRef<HTMLCanvasElement>(null);
  const spray = useRef<HTMLDivElement>(null);
  // 共用冬季的空滚动槽补偿，内容区宽度不变。
  useLayoutEffect(() => {
    if (preview) return;
    const html = document.documentElement;
    const gutter = window.innerWidth - html.getBoundingClientRect().width;
    if (gutter <= 0) return;
    html.style.setProperty("--winter-gutter", gutter+"px");
    html.classList.add("winter-viewport");
    return () => {
      html.classList.remove("winter-viewport");
      html.style.removeProperty("--winter-gutter");
    };
  }, [preview]);
  const { density, speed, cards, interactive, opacity } = options;
  useEffect(() => {
    if (rain.current && spray.current) {
      return mountRain(rain.current, spray.current, {density, speed, cards, interactive}, compact);
    }
  }, [density, speed, cards, interactive, compact]);
  const style = { opacity: opacity/100, "--spring-rate": 45/Math.max(speed,1) } as CSSProperties;
  return <>
    <div className="season-scene spring-scene" data-season="spring" data-playing={!!speed} style={style} aria-hidden="true">
      <div className="spring-sky"/>
      {options.bottom && <Shore compact={compact}/>}
      <canvas ref={rain}/>
    </div>
    <div className="spring-spray" ref={spray} aria-hidden="true" />
    <div className="spring-overlay" style={style} data-playing={!!speed} aria-hidden="true">
      {options.top && <Willow compact={compact}/>}
    </div>
  </>;
}
