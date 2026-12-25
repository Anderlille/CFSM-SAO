export function mountSea(canvas: HTMLCanvasElement, compact: boolean, speed: number, interactive: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let w=0, h=0, time=0, previous=0, frame=0, slowFrames=0;
  const rings: {x:number;y:number;age:number}[]=[];
  const sparks: {x:number;y:number;age:number;size:number;drift:number}[]=[];
  const foam = [[],[],[]] as {x:number;dy:number;size:number;length:number;phase:number;rate:number;alpha:number}[][];
  let active: {id:number;x:number;y:number}|null=null;
  const moving = () => speed>0 && !reduced.matches && !document.hidden;
  const horizon = () => h-(compact?26:38);
  const draw = () => {
    const dark = document.documentElement.dataset.appearance==="dark";
    const colors = dark?["#1d425e","#195272","#14516b","#0e3047"]:["#5cc3d6","#70d4df","#a8e6e0","#8ddad7"];
    ctx.clearRect(0,0,w,h);
    for(let layer=0;layer<3;layer++){
      const base=horizon()+layer*(compact?9:13);
      const period=(compact?104:196)+layer*27;
      const shift=period*(.23+layer*.28)+Math.sin(time*.48+layer)*period*.13;
      const wave=(x:number)=>base-(layer===0?.55:compact?2.1:3.4)*Math.cos((x-shift)*2*Math.PI/period)+Math.sin(x*.022+time+layer)*.8;
      const gradient=ctx.createLinearGradient(0,base-4,0,h);
      gradient.addColorStop(0,colors[layer]);
      gradient.addColorStop(1,colors[layer+1]);
      ctx.fillStyle=gradient;
      ctx.beginPath();
      ctx.moveTo(0,h);
      for(let x=0;x<=w+2;x+=2) ctx.lineTo(x,wave(x));
      ctx.lineTo(w,h);
      ctx.fill();
      if(!layer) continue;
      // 每个光点保留自己的相位，随浪线平移。
      ctx.save();
      ctx.strokeStyle=ctx.fillStyle=dark?"#5ad8ff":"#fff";
      ctx.lineCap="round";
      if(dark) ctx.shadowColor="#5ad8ff";
      for(let i=0;i<foam[layer].length;i+=slowFrames>=8?2:1){
        const dot=foam[layer][i];
        const x=dot.x+shift-period*(.23+layer*.28);
        if(x < -16 || x>w+16) continue;
        const pulse=.5+.5*Math.sin(time*dot.rate+dot.phase);
        ctx.globalAlpha=dot.alpha*(.14+.86*pulse);
        if(dark) ctx.shadowBlur=4*pulse;
        const y=wave(x)+dot.dy;
        ctx.beginPath();
        if(dot.length){
          const end=x+dot.length;
          ctx.lineWidth=dot.size;
          ctx.moveTo(x,y);
          ctx.quadraticCurveTo((x+end)/2,wave((x+end)/2)+dot.dy-dot.size,end,wave(end)+dot.dy);
          ctx.stroke();
        } else {
          ctx.arc(x,y,dot.size,0,2*Math.PI);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle=dark?"#85eeff":"#0988da";
    ctx.shadowColor="#36caff";
    ctx.shadowBlur=5;
    for(const dot of sparks){
      const fade=1-dot.age/1.2;
      ctx.globalAlpha=fade;
      ctx.beginPath();
      ctx.arc(dot.x+dot.age*dot.drift,dot.y-dot.age*3,dot.size*(.5+.5*fade),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    for(const {x,y,age} of rings){
      const t=age/1.55;
      const r=3+50*(1-(1-t)**2);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,.32);
      ctx.globalAlpha=(1-t)**1.5;
      if(dark){
        const glow=ctx.createRadialGradient(0,0,0,0,0,r*1.32);
        glow.addColorStop(0,"#5ad8ffb0");
        glow.addColorStop(1,"#5ad8ff00");
        ctx.fillStyle=glow;
        ctx.fillRect(-2*r,-2*r,4*r,4*r);
        ctx.shadowColor="#5ad8ff";
        ctx.shadowBlur=7;
      }
      ctx.strokeStyle=dark?"#91f5ff":"#fff";
      ctx.lineWidth=1.7;
      ctx.beginPath();
      ctx.arc(0,0,r,0,2*Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  };
  function tick(now:number){
    if(now-previous>=30){
      const dt=(now-previous)/1000;
      slowFrames=Math.max(0,Math.min(16,slowFrames+(dt>.054?1:-1)));
      previous=now;
      time+=dt*speed/45;
      for(const dot of sparks) dot.age+=dt;
      while(sparks.length && sparks[0].age>=1.2) sparks.shift();
      for(const ring of rings) ring.age+=dt;
      while(rings.length && rings[0].age>=1.55) rings.shift();
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function reset(){
    cancelAnimationFrame(frame);
    canvas.closest(".summer-scene")?.toggleAttribute("data-hidden",document.hidden);
    active=null;
    if(document.hidden) return;
    if(!moving()) rings.length=sparks.length=0;
    previous=performance.now();
    draw();
    if(moving()) frame=requestAnimationFrame(tick);
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio,2);
    if(w!==canvas.clientWidth){
      for(const row of foam.slice(1)){
        row.length=0;
        for(let x=-40;x<canvas.clientWidth+40;x+=2+Math.random()**2*22){
          row.push({x,dy:Math.random()*3-1.5,size:.42+Math.random()*.85,
            length:Math.random()<.22?3+Math.random()*10:0,phase:Math.random()*Math.PI*2,
            rate:.8+Math.random()*1.8,alpha:.45+Math.random()*.55});
        }
      }
    }
    rings.length=sparks.length=0;
    w=canvas.clientWidth;
    h=canvas.clientHeight;
    canvas.width=w*ratio;
    canvas.height=h*ratio;
    ctx?.setTransform(ratio,0,0,ratio,0,0);
    reset();
  }
  function ripple(e:PointerEvent|TouchEvent){
    // 原生滚动可能取消触控指针，触屏只走 touch 事件，避免重复触发。
    const touch="changedTouches" in e;
    if(!moving() || (!touch && (e.pointerType==="touch" || !e.isPrimary))) return;
    const down=e.type==="pointerdown" || e.type==="touchstart";
    const up=e.type==="pointerup" || e.type==="touchend";
    const point=touch?Array.from(e.changedTouches).find(t=>down || t.identifier===active?.id):e;
    if(!point) return;
    const id="identifier" in point?point.identifier:point.pointerId;
    const last=active;
    if(down){
      if(last || (!touch && e.button!==0)) return;
    } else if(!last || last.id!==id) return;
    if(e.type.endsWith("cancel")){active=null;return}
    if(up) active=null;
    if(e.target instanceof Element && e.target.closest("article,button,input,a")) return;
    const rect=canvas.getBoundingClientRect();
    const x=point.clientX-rect.left, y=point.clientY-rect.top;
    if(x<0 || x>w || y<horizon() || y>h || h-y<(compact?23:37)*(1-(w-x)/(compact?146:265))){
      if(last && !up) active={id,x:NaN,y:NaN};
      return;
    }
    if(down || up){
      if(down) active={id,x,y};
      if(rings.length>=2) rings.shift();
      rings.push({x,y,age:0});
      return;
    }
    if(!last) return;
    const distance=Math.hypot(x-last.x,y-last.y);
    if(distance<2) return;
    active={id,x,y};
    const steps=Math.min(50,Math.ceil(distance/3));
    for(let i=1;i<=steps;i++){
      sparks.push({x:last.x+(x-last.x)*i/steps+Math.random()*4-2,
        y:last.y+(y-last.y)*i/steps+Math.random()*9-4.5,
        size:.6+Math.random()*1.55,age:0,drift:Math.random()*10-5});
    }
    if(sparks.length>240) sparks.splice(0,sparks.length-240);
  }
  const size=new ResizeObserver(resize);
  size.observe(canvas);
  const theme=new MutationObserver(draw);
  theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-appearance"]});
  reduced.addEventListener("change",reset);
  document.addEventListener("visibilitychange",reset);
  const events=["pointerdown","pointermove","pointerup","pointercancel","touchstart","touchmove","touchend","touchcancel"] as const;
  if(interactive) for(const event of events) window.addEventListener(event,ripple,{passive:true});
  resize();
  return ()=>{
    cancelAnimationFrame(frame);
    theme.disconnect();
    size.disconnect();
    reduced.removeEventListener("change",reset);
    document.removeEventListener("visibilitychange",reset);
    for(const event of events) window.removeEventListener(event,ripple);
  };
}
