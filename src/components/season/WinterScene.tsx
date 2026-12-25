import { useEffect, useLayoutEffect, useRef } from "react";
import type { SeasonalOptions } from "@/utils/seasons";
import { mountWinter } from "./winter";
import "./winter.css";

const branchSnow = [
  "M3 -3Q5 -7 11 -6Q16 -10 19 -8L24 -6Q30 -7 33 -4L24 -4Q21 -2 17 -4L10 -3Z",
  "M8 -4Q11 -6 15 -6Q18 -9 24 -7Q28 -9 31 -6L39 -3L29 -4L26 -3L21 -5L14 -3Z",
  "M1 -2Q6 -7 12 -5L16 -7Q21 -9 25 -6L28 -4L20 -4L17 -2L10 -4Z",
];

function Pine({ lights }: { lights: boolean }) {
  return (
    <svg viewBox="0 0 150 72" className="winter-pine" aria-hidden="true">
      <g strokeLinecap="round" fill="none">
        <path d="M155 4 Q103 23 19 22" stroke="var(--twig)" strokeWidth="5"/>
        <path d="M150 5 Q135 34 125 54 M127 12 Q104 30 90 35 M98 16 L62 8 M76 19 L44 31"
          stroke="var(--twig)" strokeWidth="3.5"/>
        {[[55,10,9,.94],[95,14,-8,1],[7,23,-6,1],[38,32,-19,1],
          [71,21,-8,.8],[87,37,-30,1.1],[116,29,-34,.95],[125,56,-59,1.05],[141,43,-69,1]].map(([x,y,a,k],i) =>
          <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>
            <path d="M-3 0 Q14 6 43 0 Q21 -10 -3 0" fill="var(--needles)"/>
            <path d="M-4 1L41 0 M-2 5L13 0 M4 8L19 0 M10 9L25 0 M17 9L31 0 M25 7L37 0 M2 -4L15 0 M8 -7L24 0 M18 -8L33 0"
              stroke="var(--needles)" strokeWidth="2"/>
            <path d="M-4 3L11 0 M2 6L18 0 M9 7L24 0 M16 8L28 0 M23 7L34 0 M30 6L40 0 M1 -2L18 0 M11 -5L26 0"
              stroke="var(--spruce)" strokeWidth="1.4"/>
            <path d={branchSnow[i % branchSnow.length]} fill="var(--frost)"/>
          </g>)}
      </g>
      {lights && <path d="M22 25Q35 37 49 32Q63 32 72 20Q81 37 96 35Q110 35 119 22Q119 39 131 50"
        fill="none" stroke="var(--needles)" strokeWidth="1.15" strokeLinecap="round"/>}
      {lights && [[22,25],[49,32],[72,20],[96,35],[119,22],[131,50]].map(([cx,cy],i) =>
        <g key={i} className="winter-light" transform={`translate(${cx} ${cy})`}
          style={{animationDelay: -i*.45+"s", color: ["#ff685e","#ffca52","#54dcb7"][i%3]}}>
          <circle r="5.5" fill="currentColor" opacity=".23"/>
          <circle r="3.1" fill="currentColor"/>
          <circle r="1.35" fill="#fff9de"/>
        </g>
      )}
    </svg>
  );
}

function Landscape() {
  return (
    <div className="winter-horizon">
      <svg viewBox="0 0 900 80" preserveAspectRatio="none">
        <path fill="var(--far)" d="M0 42C70 36 92 3 134 5S224 51 322 56C430 62 478 26 514 28S581 50 646 47C713 44 749 6 786 8S847 34 900 39V80H0Z"/>
        <path fill="var(--peak)" d="M64 26C96 14 109 4 134 5S175 18 195 27Q160 18 144 15T118 15T64 26M712 30Q762 7 786 8T852 29Q811 19 797 17T773 17Z"/>
        <path fill="var(--mid)" d="M0 28C83 27 154 69 292 62S479 42 577 57S783 30 900 29V80H0Z"/>
        <path fill="var(--near)" d="M0 52C109 54 232 77 442 77S804 53 900 51V80H0Z"/>
      </svg>
      {["left","right"].map(side =>
        <svg key={side} className={"winter-wood winter-"+side} viewBox="0 0 200 80">
          <g fill="var(--near)">
            {[[4,54,28],[20,55,46],[35,57,30],[51,58,39],[68,60,22]].map(([x,y,h]) =>
              <g key={x} transform={`translate(${x} ${y}) scale(${h/40})`}>
                <path d="M0 -40Q-3 -29 -7 -24L-4 -25Q-7 -17 -10 -14L-6 -15Q-9 -8 -14 -3Q0 0 14 -3Q9 -8 6 -15L10 -14Q7 -17 4 -25L7 -24Q3 -29 0 -40M-1.5 -5H1.5V3H-1.5Z"/>
                <path fill="var(--frost)" opacity=".72" d="M0 -40L-5 -27L0 -30L4 -27Z M-4 -23L-8 -16L-1 -20Z"/>
              </g>)}
            <path d="M0 49Q53 55 112 59T200 72V80H0Z"/>
          </g>
          {side==="right" && <g transform="translate(84 28) scale(1.5)">
            <path fill="var(--cabin)" d="M0 12L10 4H27L34 12V22H0ZM21 1H24V7H21Z"/>
            <path fill="var(--frost)" d="M-3 12L8 3H28L36 12H18L9 6L1 13Z"/>
            <path className="winter-window" d="M4 13H8V19H4ZM9 13H13V19H9ZM22 13H29V18H22Z"/>
          </g>}
        </svg>
      )}
    </div>
  );
}

export function WinterScene({ options, preview, lights }: {
  options: SeasonalOptions; preview: boolean; lights: boolean;
}) {
  // 释放空滚动槽的裁剪区域，同时保留原来的内容宽度和真实滚动条。
  useLayoutEffect(() => {
    if (preview) return;
    const html = document.documentElement;
    const gutter = window.innerWidth - html.getBoundingClientRect().width;
    if (gutter <= 0) return;
    html.style.setProperty("--winter-gutter", gutter + "px");
    html.classList.add("winter-viewport");
    return () => {
      html.classList.remove("winter-viewport");
      html.style.removeProperty("--winter-gutter");
    };
  }, [preview]);

  const snow = useRef<HTMLCanvasElement>(null);
  const edge = useRef<HTMLCanvasElement>(null);
  const ridgeline = useRef<HTMLDivElement>(null);
  const { speed, density, cards, winterInteractive } = options;
  useEffect(() => {
    if (snow.current && edge.current && ridgeline.current) {
      return mountWinter(snow.current, edge.current, ridgeline.current, { speed, density, cards, winterInteractive }, preview);
    }
  }, [speed, density, cards, winterInteractive, preview]);

  return <>
    <div className="season-scene winter-scene" data-season="winter" aria-hidden="true"
      style={{ opacity: Math.min(1, options.opacity / 75) }}>
      <div className="winter-sky"/>
      {options.bottom && <Landscape/>}
      <canvas ref={snow}/>
    </div>
    <div className="winter-banks" ref={ridgeline} aria-hidden="true" />
    <div className="winter-overlay" aria-hidden="true">
      <canvas ref={edge} />
    </div>
    {options.top && <div className="winter-canopy" aria-hidden="true"><Pine lights={lights}/></div>}
  </>;
}
