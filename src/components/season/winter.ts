import type { SeasonalOptions } from "@/utils/seasons";

type Settings = Pick<SeasonalOptions, "speed" | "density" | "cards" | "winterInteractive">;
type Drift = { at: number; x: number; y: number; dx: number; dy: number };
type BrushMark = { at: number; depth: number };
type Bank = { left: number; top: number; width: number; radius: number; layer: HTMLCanvasElement | null; cleared: Map<number, BrushMark> };

const layers = [
  { size: 6, alpha: .3, speed: 18 },
  { size: 10, alpha: .5, speed: 30 },
  { size: 14, alpha: .7, speed: 45 },
];
const tau = Math.PI * 2;
const cards = ".server-card, .compact-node-card, .mini-node-card, .sample-card";
// 雪脊向上超出卡片上沿的最大距离，单卡画布的预留高度。
const ridgePad = 8;

export function snowCount(mobile: boolean, density: number, slow: boolean) {
  const cap = mobile ? 14 : 30;
  return Math.round(Math.min(cap, cap * density / 65) / (slow ? 2 : 1));
}

export function snowHeight(time: number, start: number) {
  // 冬季雪脊增长速度单独加快：从 90 秒长满 6px 调整为约 45 秒长满 6px。
  return Math.min(6, Math.max(0, time - start) / 7.5);
}

const brushRadius = 15;
const smooth = (t: number) => t * t * (3 - 2 * t);

export function brushDepth(distance: number) {
  return 1 - smooth(Math.min(1, distance / brushRadius));
}

export function remainingDepth(mark: BrushMark, now: number) {
  // 停手后先静置三秒，再用十二秒平滑恢复原有雪堆轮廓。
  const progress = Math.max(0, Math.min(1, (now - mark.at - 3) / 12));
  return mark.depth * (1 - smooth(progress));
}

function drawFlake(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = .8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.moveTo(0, 0);
    ctx.lineTo(0, radius);
    for (const side of [-1, 1]) {
      ctx.moveTo(0, radius * .42);
      ctx.lineTo(side * radius * .29, radius * .67);
      ctx.moveTo(0, radius * .71);
      ctx.lineTo(side * radius * .15, radius * .88);
    }
    ctx.rotate(tau / 6);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * .19, 0, tau);
  ctx.stroke();
}

export function mountWinter(canvas: HTMLCanvasElement, edge: HTMLCanvasElement, ridgeLayer: HTMLElement, options: Settings, preview: boolean) {
  const sky = canvas.getContext("2d");
  const rim = edge.getContext("2d");
  const root = canvas.parentElement?.parentElement;
  if (!sky || !rim || !root) return;
  const canopy = root.querySelector<HTMLElement>(".winter-canopy");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 767px)");
  const flakes = Array.from({ length: 30 }, (_, i) => ({
    layer: layers[i === 2 || i === 9 || i === 20 ? 2 : i % 2],
    origin: Math.random(), offset: Math.random(), phase: Math.random() * tau,
    sway: 8 + Math.random() * 16, delay: Math.random() * 2,
    dx: 0, dy: 0, pushed: -1,
  }));
  const front = Array.from({length: 5}, (_, i) => ({
    x: .12 + .19 * i + .05 * Math.random(),
    y: (i * .4 + Math.random() * .1) % 1,
    phase: Math.random() * tau, radius: 1.25 + Math.random() * .7,
  }));
  const visible = new Map<Element, Bank>();
  const banks = new WeakMap<Element, Bank>();
  const debris: Drift[] = [];
  let width = 0, height = 0, originX = 0, originY = 0, edgeX = 0, edgeY = 0;
  let handle = 0, time = 0, last = 0, lastDraw = -1, lastEdge = -1;
  let active = true, slow = false, slowFrames = 0, dirty = true;
  let pointer: { x: number; y: number } | null = null;
  const dark = () => document.documentElement.dataset.appearance === "dark";

  function measure() {
    // 雪脊画布随页面内容滚动，位置用文档坐标记录；上下滚动时卡片与画布一起移动，不需要逐帧重新定位。
    const box = ridgeLayer.getBoundingClientRect();
    originX = box.left;
    originY = box.top;
    const rimBox = edge.getBoundingClientRect();
    edgeX = rimBox.left;
    edgeY = rimBox.top;
    for (const [el, bank] of visible) {
      const rect = el.getBoundingClientRect();
      bank.radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      bank.left = rect.left - originX;
      bank.top = rect.top - originY;
      bank.width = rect.width;
    }
  }

  function drawSky(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, width, height);
    const color = ctx.strokeStyle = dark() ? "#E8F1FA" : "#9DB8D6";
    const count = snowCount(mobile.matches || preview, options.density, slow);
    const still = reduced.matches || !options.speed;
    for (let i = 0; i < count; i++) {
      const f = flakes[i];
      if (!still && time < f.delay) continue;
      const age = still ? 0 : (time - f.delay) * options.speed / 45;
      const phase = f.phase + age * .62;
      const y = (f.offset * (height + 20) + age * f.layer.speed) % (height + 20) - 10;
      // 让一部分雪落在两侧留白处，其余的从页面内容后方经过。
      const margin = 7 + f.sway * (1 + Math.sin(phase));
      const x = i % 4 === 0 ? margin : i % 4 === 1 || i === 2 ? width - margin :
        f.origin * width + f.sway * Math.sin(phase);
      if (pointer) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 60) {
          const force = 24 * (1 - dist / 60) / Math.max(.01, dist);
          f.dx = dx * force;
          f.dy = dy * force;
          f.pushed = time;
        }
      }
      const fade = Math.max(0, 1 - (time - f.pushed) / .8) ** 2;
      ctx.save();
      ctx.translate(x + f.dx * fade, y + f.dy * fade);
      ctx.globalAlpha = f.layer.alpha * (still ? 1 : Math.min(1, (time - f.delay) * 2));
      if (i % 11 === 2) {
        ctx.rotate(f.phase + age * .38);
        drawFlake(ctx, f.layer.size / 2);
      } else {
        if (f.layer.size === 14) ctx.globalAlpha *= .62;
        const radius = f.layer.size * .44;
        const glow = ctx.createRadialGradient(0,0,0,0,0,radius);
        glow.addColorStop(0,color);
        glow.addColorStop(.48,color);
        glow.addColorStop(1,color+"00");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, tau);
        ctx.fill();
      }
      ctx.restore();
    }
    pointer = null;
  }

  // 每条雪脊单独画在随文档滚动的窄画布上，浏览器原生滚动即可让它与卡片上沿保持贴合。
  function drawBank(bank: Bank) {
    const span = bank.width;
    if (span <= 0) {
      if (bank.layer) bank.layer.style.display = "none";
      return;
    }
    const radius = bank.radius;
    const tall = Math.ceil(ridgePad + radius + 2);
    let layer = bank.layer;
    if (!layer) {
      layer = document.createElement("canvas");
      layer.setAttribute("aria-hidden", "true");
      bank.layer = layer;
    }
    if (!layer.isConnected) ridgeLayer.appendChild(layer);
    layer.style.display = "";
    layer.style.left = bank.left + "px";
    layer.style.top = bank.top - ridgePad + "px";
    layer.style.width = span + "px";
    layer.style.height = tall + "px";
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bufferWidth = Math.max(1, Math.round(span * dpr));
    const bufferHeight = Math.max(1, Math.round(tall * dpr));
    if (layer.width !== bufferWidth || layer.height !== bufferHeight) {
      layer.width = bufferWidth;
      layer.height = bufferHeight;
    }
    const ctx = layer.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(bufferWidth / span, 0, 0, bufferHeight / tall, 0, 0);
    ctx.clearRect(0, 0, span, tall);
    const night = dark();
    // 以边框外缘为基准，只压住 1px 边框的上半部分，沿圆角弧线逐渐收薄。
    const inset = Math.ceil(radius * .24 / 2) * 2;
    const end = span - inset;
    const base = (x: number) => {
      const offset = Math.max(0, radius - Math.min(x, span - x));
      return ridgePad + .6 + radius - Math.sqrt(Math.max(0, radius * radius - offset * offset));
    };
    const gradient = ctx.createLinearGradient(0, ridgePad - 5, 0, ridgePad + 1);
    gradient.addColorStop(0, night ? "#cadaeb" : "#ffffff");
    gradient.addColorStop(.55, night ? "#adc4d8" : "#EDF6FF");
    if (!night) gradient.addColorStop(.84, "#DAEAF8");
    gradient.addColorStop(1, night ? "#819db8" : "#C5D8EA");
    ctx.fillStyle = gradient;
    const crest = night ? null : new Path2D();
    ctx.beginPath();
    ctx.moveTo(inset, base(inset));
    crest?.moveTo(inset, base(inset));
    for (let x = inset; x < end; x += 2) {
      const thickness = reduced.matches ? 4 : snowHeight(time, 0);
      const phase = bank.left * .13;
      const mound = Math.cos(x / 10 + phase + .65 * Math.sin(x / 17));
      const contour = .68 + .19 * mound + .13 * Math.sin(x / 24 + phase);
      const t = Math.min(1, (x - inset) / 16, (end - x) / 16);
      const mark = bank.cleared.get(x);
      const depth = mark && !reduced.matches ? remainingDepth(mark, time) : 0;
      if (mark && time - mark.at >= 15) bank.cleared.delete(x);
      const full = thickness * contour;
      const film = 1 + .12 * Math.sin(x / 6 + phase);
      const remaining = full - Math.max(0, full - film) * depth;
      const y = base(x) - remaining * smooth(t);
      ctx.lineTo(x, y);
      crest?.lineTo(x, y);
    }
    ctx.lineTo(end, base(end));
    crest?.lineTo(end, base(end));
    for (let x = end - 1; x > span - radius; x--) ctx.lineTo(x, base(x));
    ctx.lineTo(radius, base(radius));
    for (let x = radius - 1; x >= inset; x--) ctx.lineTo(x, base(x));
    ctx.closePath();
    ctx.fill();
    if (crest && (reduced.matches || time > 0)) {
      ctx.save();
      ctx.strokeStyle = "#B7D0E8";
      ctx.lineWidth = 1;
      ctx.lineJoin = "round";
      ctx.globalAlpha = reduced.matches ? 1 : Math.min(1, snowHeight(time, 0));
      ctx.stroke(crest);
      ctx.restore();
    }
  }

  // 固定层只保留屏幕空间的飘雪、被拂落的雪屑等瞬时元素。
  function drawFront(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, width, height);
    const night = dark();
    ctx.fillStyle = night ? "#c6def2" : "#bbd3ed";
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i], t = time - d.at;
      if (t >= .8) { debris.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - smooth(t / .8);
      ctx.beginPath();
      ctx.arc(d.x + d.dx * t, d.y - Math.max(0, d.dy*t - 60*t*t), .65 + Math.abs(d.dx) / 85, 0, tau);
      ctx.fill();
    }
    if (mobile.matches && options.density > 0 && !reduced.matches && options.speed) {
      const age = time * options.speed / 45;
      ctx.fillStyle = night ? "#e8f1fa" : "#648fbb";
      for (const f of front) {
        const x = f.x * width + 13 * Math.sin(age * .55 + f.phase);
        const y = (f.y * height + age * 18) % (height + 8) - 4;
        ctx.globalAlpha = .16 + .035 * Math.sin(f.phase + age);
        ctx.beginPath();
        ctx.arc(x, y, f.radius, 0, tau);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function push(x: number, y: number) {
    if (!active || reduced.matches || document.hidden) return;
    if (!handle) refresh();
    const box = ridgeLayer.getBoundingClientRect();
    const local = { x: x - box.left, y: y - box.top };
    const skyRect = canvas.getBoundingClientRect();
    pointer = { x: x - skyRect.left, y: y - skyRect.top };
    for (const bank of visible.values()) {
      const offset = local.x - bank.left;
      const dy = local.y - (bank.top - 2);
      if (Math.abs(dy) >= brushRadius || offset < -brushRadius || offset > bank.width + brushRadius) continue;
      let displaced = 0;
      const start = Math.max(0, Math.ceil((offset - brushRadius) / 2) * 2);
      for (let i = start; i <= Math.min(bank.width, offset + brushRadius); i += 2) {
        const depth = brushDepth(Math.hypot(i - offset, dy));
        if (!depth) continue;
        const previous = bank.cleared.get(i);
        const before = previous ? remainingDepth(previous, time) : 0;
        if (depth >= before) {
          bank.cleared.set(i, {at: time, depth});
          displaced += depth - before;
        }
      }
      if (displaced > .1 && snowHeight(time, 0) > 2) {
        const amount = Math.min(8, 2 * Math.ceil(displaced));
        for (let i = 0; i < amount && debris.length < 64; i++) {
          const side = i % 2 ? 1 : -1;
          debris.push({
            x: x - edgeX + side * Math.random() * 6, y: box.top + bank.top - 2 - edgeY,
            at: time, dx: side * (15 + Math.random() * 48), dy: 35 + Math.random() * 33,
          });
        }
      }
      dirty = true;
    }
  }

  function tick(now: number) {
    handle = 0;
    if (!active || document.hidden) return;
    const delta = Math.max(0, now - last);
    last = now;
    if (!reduced.matches) {
      time += delta / 1000;
      slowFrames = delta > 35 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 10) slow = true;
    }
    if (dirty || time - lastDraw >= .032) {
      drawSky(sky!);
      lastDraw = time;
    }
    const updateEdge = dirty || time - lastEdge >= .15;
    if (options.cards && updateEdge) {
      measure();
      lastEdge = time;
    }
    // 手机端雪脊与前景飘雪保持原来的约 30 次/秒重绘节奏；桌面端仍在变化或每 150ms 时重绘。
    if (options.cards && (dirty || updateEdge || (mobile.matches && lastDraw === time))) {
      for (const bank of visible.values()) drawBank(bank);
    }
    if (dirty || debris.length || (mobile.matches && lastDraw === time)) drawFront(rim!);
    dirty = false;
    if (!reduced.matches && (options.density * options.speed || options.cards)) handle = requestAnimationFrame(tick);
  }
  function refresh() {
    dirty = true;
    if (!handle && active && !document.hidden) {
      last = performance.now();
      handle = requestAnimationFrame(tick);
    }
  }
  function synchronize() {
    cancelAnimationFrame(handle);
    handle = 0;
    pointer = null;
    debris.length = 0;
    root?.querySelectorAll<HTMLElement>(".winter-overlay,.winter-canopy,.winter-scene").forEach(el => {
      el.toggleAttribute("data-paused", document.hidden || !active);
    });
    refresh();
  }
  const onPointer = (e: PointerEvent) => push(e.clientX, e.clientY);
  const onTouch = (e: TouchEvent) => {
    const touch = e.touches[0];
    if (touch) push(touch.clientX, touch.clientY);
  };
  // 离开视口或已从页面移除的卡片不再保留雪脊画布，回到视口时按原位置重画。
  function release(el: Element) {
    const bank = banks.get(el);
    if (bank?.layer) {
      bank.layer.remove();
      bank.layer = null;
    }
    visible.delete(el);
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (target === canvas) {
        active = isIntersecting;
        synchronize();
      } else if (isIntersecting && target.isConnected) {
        const bank = banks.get(target) ?? { left: 0, top: 0, width: 0, radius: 0, layer: null, cleared: new Map() };
        banks.set(target, bank);
        visible.set(target, bank);
      } else release(target);
    }
    refresh();
  });
  observer.observe(canvas);
  const tracked = new Set<Element>();
  function track(el: Element, add: boolean) {
    if (add && !tracked.has(el)) {
      tracked.add(el);
      observer.observe(el);
    } else if (!add && tracked.delete(el)) {
      observer.unobserve(el);
      release(el);
      refresh();
    }
  }
  function scan(node: Node, add: boolean) {
    if (!(node instanceof Element)) return;
    if (node.matches(cards)) track(node,add);
    node.querySelectorAll(cards).forEach(el => track(el,add));
  }
  const changes = new MutationObserver(records => {
    for (const change of records) {
      change.removedNodes.forEach(node => scan(node,false));
      change.addedNodes.forEach(node => scan(node,true));
    }
  });
  if (options.cards) {
    scan(root,true);
    changes.observe(root, {childList:true, subtree:true});
  }
  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    for (const layer of [canvas,edge]) {
      const box = layer.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      layer.width = Math.round(box.width*dpr);
      layer.height = Math.round(box.height*dpr);
      layer.getContext("2d")?.setTransform(layer.width/box.width,0,0,layer.height/box.height,0,0);
    }
    measure();
    refresh();
  });
  resize.observe(canvas);
  const appearance = new MutationObserver(refresh);
  appearance.observe(document.documentElement, {attributes:true, attributeFilter:["data-appearance"]});
  const controller = new AbortController();
  const passive = { passive:true, signal:controller.signal };
  if (options.winterInteractive) {
    window.addEventListener("pointermove", onPointer, passive);
    window.addEventListener("pointerdown", onPointer, passive);
    window.addEventListener("touchmove", onTouch, passive);
  }
  function onScroll() {
    // 松枝沿用原版滚动上移方案；雪脊画布位于文档流内，由浏览器随页面原生滚动，无需在滚动事件里重算位置。
    if (!preview) canopy?.style.setProperty("--pine-y", -Math.min(80, Math.max(0,window.scrollY))+"px");
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { ...passive, capture:true });
  document.addEventListener("visibilitychange", synchronize, passive);
  reduced.addEventListener("change", synchronize, passive);
  return () => {
    controller.abort();
    cancelAnimationFrame(handle);
    changes.disconnect();
    observer.disconnect();
    resize.disconnect();
    appearance.disconnect();
    for (const el of tracked) release(el);
  };
}
