import type { SeasonalOptions } from "@/utils/seasons";

type RainSettings = Pick<SeasonalOptions, "density" | "speed" | "cards" | "interactive">;
type Splash = {
  target: Element; offset: number; start: number;
  beads: { travel: number; rise: number; radius: number }[];
};
const fallTime = .18;
const sprayTime = .4;
const between = (a: number, b: number) => a + Math.random() * (b-a);
// 雨丝与水花在卡片上沿以上约 32px 内活动，窄条画布随文档滚动并贴到目标卡片上方。
const sprayPad = 32;
const sprayHeight = 36;

export function rainCount(compact: boolean, density: number, slow: boolean) {
  const max = compact ? 12 : 30;
  return Math.round(max * Math.min(1, density / 60) / (slow ? 2 : 1));
}

export function mountRain(canvas: HTMLCanvasElement, sprayLayer: HTMLElement, settings: RainSettings, compact: boolean) {
  const sky = canvas.getContext("2d");
  const host = canvas.parentElement, root = host?.parentElement;
  const overlay = root?.querySelector<HTMLElement>(".spring-overlay") ?? null;
  if (!sky || !host || !root) return;
  const preview = root.classList.contains("season-preview");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {speed, density, cards, interactive} = settings;
  const drops = Array.from({length: compact ? 12 : 30}, (_, i) => ({
    u: Math.random(), v: Math.random(), length: between(7,17), velocity: between(96,172),
    margin: i % 3 === 0 ? 0 : i % 3 === 1 ? -1 : 1,
  }));
  const leaf = new Path2D("M0 -8C4 -1 1 5 -2 8Q0 4 -1 1T0 -8");
  const swallow = new Path2D("M-14 -5L-3 -1.6Q1 -3 4 -1.8Q7 -2.8 8 -.7L11 0L8 .6Q5 2.7 -3 1.6L-14 5L-5 0Z");
  const wing = new Path2D("M4 0Q2 -9 -12 -10Q-4 -7 -2 0Z");
  let width = 0, height = 0, frame = 0, active = true, last = 0, paint = 0;
  let seconds = 0, nextFlight = between(30,50), nextSplash = between(1.4,3);
  let nextLeaf = between(1,3), leafSide = 1, leafStart = -20, leafCount = 1;
  let slowFrames = 0, slow = false;
  let splash: Splash | undefined;
  let ripple: {x: number; y: number; start: number} | undefined;
  let strip: HTMLCanvasElement | null = null, rim: CanvasRenderingContext2D | null = null;

  function clearSpray() {
    if (!strip) return;
    rim?.clearRect(0, 0, width, sprayHeight);
    strip.style.display = "none";
  }
  // top 为目标卡片上沿在文档层内的纵坐标；窄条画布盖住卡片上沿以上 sprayPad 像素并向下留出边线。
  function sprayCanvas(top: number) {
    if (!strip) {
      strip = document.createElement("canvas");
      strip.setAttribute("aria-hidden", "true");
      sprayLayer.appendChild(strip);
    }
    if (!strip.isConnected) sprayLayer.appendChild(strip);
    if (!rim) rim = strip.getContext("2d");
    const dpr = Math.min(2, devicePixelRatio || 1);
    const bufferWidth = Math.max(1, Math.round(width * dpr));
    const bufferHeight = Math.max(1, Math.round(sprayHeight * dpr));
    if (strip.width !== bufferWidth || strip.height !== bufferHeight) {
      strip.width = bufferWidth;
      strip.height = bufferHeight;
    }
    strip.style.display = "";
    strip.style.left = "0px";
    strip.style.top = (top - sprayPad) + "px";
    strip.style.width = width + "px";
    strip.style.height = sprayHeight + "px";
    rim!.setTransform(bufferWidth / width, 0, 0, bufferHeight / sprayHeight, 0, 0);
    rim!.clearRect(0, 0, width, sprayHeight);
    return rim!;
  }

  function drawWeather(ctx: CanvasRenderingContext2D, age: number, still: boolean) {
    const dark = document.documentElement.dataset.appearance === "dark";
    ctx.strokeStyle = dark ? "#a8d4c8" : "#628f8b";
    ctx.lineCap = "round";
    for (let i=0; i<rainCount(compact,density,slow); i++) {
      const drop = drops[i];
      const y = (drop.v*height + age*drop.velocity) % (height+20)-20;
      const inset = 3 + drop.u*(compact ? 10 : 28);
      const x = drop.margin ? (drop.margin < 0 ? inset : width-inset) : width*drop.u;
      ctx.globalAlpha = .36 + drop.u*.27;
      ctx.lineWidth = .65 + drop.u*.4;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x-drop.length*.19,y+drop.length);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (still || !density) return;
    if (age >= nextLeaf) {
      leafStart = age;
      leafSide *= -1;
      leafCount = Math.random() < .35 ? 2 : 1;
      nextLeaf = age + between(9,16);
    }
    for (let i=0; i<leafCount; i++) {
      const t = (age-leafStart-i*.72)/7;
      if (t < 0 || t > 1) continue;
      const inset = (compact ? 9 : 18) + Math.sin(t*14+i)*(compact ? 5 : 12);
      ctx.save();
      ctx.translate(leafSide > 0 ? inset : width-inset,t*(height+20)-10);
      ctx.rotate(t*8 + Math.cos(t*15));
      ctx.scale(.55+.45*Math.abs(Math.cos(t*13)),1);
      ctx.fillStyle = dark ? "#8fbfae" : "#649885";
      ctx.fill(leaf);
      ctx.restore();
    }
    // 飞行始终在背景层；页面内容会遮住任何重叠部分。
    const elapsed = seconds-nextFlight;
    if (elapsed >= 0) {
      const duration = compact ? 2.7 : 4.1;
      if (elapsed > duration) {
        nextFlight += between(30,50);
        if (nextFlight <= seconds) nextFlight = seconds + between(30,50);
      } else {
        const t = elapsed/duration;
        ctx.save();
        const arc = 4*t*(1-t);
        const beat = Math.min(1, Math.max(0, (t - .39) / .22));
        const lift = Math.sin(beat*Math.PI*2)**2;
        ctx.translate(-16+t*(width+32), 15-6*arc);
        ctx.rotate(Math.atan2(24*(2*t-1),width+32));
        const scale = compact ? .7 : .86;
        ctx.scale(scale,scale);
        ctx.fillStyle = dark ? "#92ada6" : "#466662";
        ctx.fill(swallow);
        for (const side of [1,-1]) {
          ctx.save();
          ctx.scale(1,side*(1-.93*lift));
          ctx.fill(wing);
          ctx.restore();
        }
        ctx.restore();
      }
    }
  }

  function drawSpray() {
    if (cards && seconds >= nextSplash) {
      const targets = Array.from(root!.querySelectorAll("article.server-card,article.compact-node-card,article.mini-node-card,.sample-card"))
        .filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 60 && rect.top > (preview ? 0 : 75) && rect.top < innerHeight;
        });
      if (targets.length) {
        const target = targets[Math.floor(Math.random()*targets.length)];
        const side = Math.random() < .5 ? -1 : 1;
        const beads = [
          { travel: side*between(8,13), rise: between(4,7), radius: between(.85,1.15) },
          { travel: -side*between(4,8), rise: between(8,11), radius: between(1,1.45) },
        ];
        if (Math.random() < .6) beads.push({travel:side*between(1,4),rise:between(5,8),radius:.74});
        splash = {target,offset:between(.12,.88),start:seconds,beads};
      }
      nextSplash = seconds + between(3.5,7);
    }
    if (!splash) { clearSpray(); return; }
    const elapsed = seconds-splash.start;
    if (elapsed >= fallTime+sprayTime || !splash.target.isConnected) {
      splash = undefined;
      clearSpray();
      return;
    }
    const box = splash.target.getBoundingClientRect(), bounds = sprayLayer.getBoundingClientRect();
    if (!box.width) { clearSpray(); return; }
    // 水花画在贴住目标卡片上沿的窄条画布上；滚动时由浏览器随文档一起带走。
    const ctx = sprayCanvas(box.top - bounds.top);
    const x = box.left - bounds.left + box.width*splash.offset;
    const y = sprayPad;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = document.documentElement.dataset.appearance === "dark" ? "#9bcfc8" : "#538e92";
    ctx.lineCap = "round";
    const impact = elapsed-fallTime;
    // 雨丝沿同一条轨迹收至卡片外边框，首帧撞击后仍保留一小段尾迹。
    if (impact < .045) {
      const distance = Math.max(0, -impact/fallTime*22);
      const tail = Math.min(12, 25-distance) * Math.min(1,1-impact/.045);
      ctx.beginPath();
      ctx.moveTo(x+(distance+tail)*.19,y-distance-tail);
      ctx.lineTo(x+distance*.19,y-distance);
      ctx.stroke();
    }
    if (impact >= 0) {
      const t = impact/sprayTime;
      ctx.globalAlpha = 1-t*t;
      for (const bead of splash.beads) {
        const radius = bead.radius*(1-.55*t);
        ctx.beginPath();
        ctx.arc(x+bead.travel*t,y-radius-4*bead.rise*t*(1-t),radius,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw(now: number) {
    frame = 0;
    if (!active || document.hidden) return;
    const still = reduced.matches || !speed;
    const delta = Math.max(0,now-last);
    last = now;
    if (!still) seconds += delta/1000;
    slowFrames = delta > 35 ? slowFrames+1 : Math.max(0,slowFrames-1);
    if (slowFrames>9) slow=true;
    if (still || !paint || now-paint >= 32) {
      paint = now;
      sky!.clearRect(0,0,width,height);
      drawWeather(sky!,seconds*speed/45,still);
      if (still) clearSpray(); else drawSpray();
      if (!still && ripple) {
        const t = seconds-ripple.start;
        if (t>=1) ripple=undefined;
        else {
          sky!.globalAlpha=1-t;
          sky!.beginPath();
          sky!.ellipse(ripple.x,ripple.y,36*t,10*t,0,0,Math.PI*2);
          sky!.stroke();
          sky!.globalAlpha=1;
        }
      }
    }
    if (!still) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    const paused = document.hidden || !active;
    host!.toggleAttribute("data-paused",paused);
    overlay?.toggleAttribute("data-paused",paused);
    if (paused || reduced.matches || !speed) clearSpray();
    last=performance.now();
    paint=0;
    if (!paused) frame=requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(()=>{
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if (!width || !height) return;
    const dpr=Math.min(2,devicePixelRatio || 1);
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    sky.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    clearSpray();
    sync();
  });
  const visible = new IntersectionObserver(([entry]) => {active=entry.isIntersecting;sync()});
  const appearance = new MutationObserver(sync);
  appearance.observe(document.documentElement,{attributes:true,attributeFilter:["data-appearance"]});
  visible.observe(canvas);
  resize.observe(canvas);
  const events = new AbortController();
  const passive = {passive:true,signal:events.signal};
  const scroll = () => overlay?.style.setProperty("--willow-y",-Math.min(140,Math.max(0,window.scrollY))+"px");
  if (!preview) {
    scroll();
    window.addEventListener("scroll",scroll,passive);
  }
  if (interactive) window.addEventListener("pointerdown",event=>{
    if (event.target instanceof Element && event.target.closest("button,a,article,input,header,select,textarea")) return;
    const box=canvas.getBoundingClientRect();
    ripple={x:event.clientX-box.left,y:event.clientY-box.top,start:seconds};
  },passive);
  document.addEventListener("visibilitychange",sync,passive);
  reduced.addEventListener("change",sync,passive);
  return ()=>{
    cancelAnimationFrame(frame);
    events.abort();
    visible.disconnect();
    resize.disconnect();
    appearance.disconnect();
    strip?.remove();
  };
}
