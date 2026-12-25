import type { SeasonalOptions } from "@/utils/seasons";

type Settings=Pick<SeasonalOptions,"density"|"speed"|"cards"|"bottom"|"autumnInteractive">;
type Landing={target:Element;at:number;offset:number;dir:number};
const pick=<T,>(items:T[])=>items[Math.floor(Math.random()*items.length)];
// 落叶在卡片上沿以上 36px 的活动带，窄条画布随文档滚动并贴到目标卡片上方。
const leafBand=36;

export function mountAutumn(back:HTMLCanvasElement,ledge:HTMLElement,small:boolean,options:Settings){
  const sky=back.getContext("2d");
  const host=back.parentElement?.parentElement;
  if(!sky || !host) return;
  const overlay=host.querySelector<HTMLElement>(".autumn-overlay");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const limit=small?8:18;
  const colors=["#c96136","#df943b","#e4ab52","#c74c30"];
  const shape=new Path2D("M0 6L-6 8L-5 5L-10 2L-7 1L-10 -3L-4 -1L-5 -6L-2 -4L0 -11L2 -4L5 -6L4 -1L10 -3L7 1L10 2L5 5L6 8Z");
  const veins=new Path2D("M0 5V-7M0 3L-5 1M0 3L5 1");
  const stem=new Path2D("M0 6Q0 8 1 9");
  const random=Math.random;
  const drift=Array.from({length:Math.ceil(options.density*(limit-3)/100)},(_,i)=>({
    x:random(),y:random(),phase:random()*6.28,speed:13+random()*17,
    size:small?(.5+.2*((i+random())%3)/3):.35+random()*.36,color:pick(colors),edge:i%2===0,
  }));
  const lifted:{x:number;y:number;at:number;dx:number;rise:number;color:string}[]=[];
  let w=0,h=0,frame=0,last=0,time=0,next=20+15*random(),slow=0;
  let landing:Landing|null=null;
  let strip:HTMLCanvasElement|null=null, rim:CanvasRenderingContext2D|null=null;
  const moving=()=>options.speed>0 && !document.hidden && !motion.matches;
  function paint(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,angle:number,color:string,alpha:number,tilt=1){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(size*tilt,size);
    ctx.globalAlpha=alpha;
    ctx.fillStyle=color;
    ctx.fill(shape);
    ctx.strokeStyle="#713a21";
    ctx.lineWidth=1.25;
    ctx.stroke(stem);
    ctx.clip(shape);
    ctx.strokeStyle="#ffe5a6";
    ctx.lineWidth=.75;
    ctx.stroke(veins);
    ctx.restore();
  }
  function clearLeaf(){
    if(!strip) return;
    rim?.clearRect(0,0,w,leafBand);
    strip.style.display="none";
  }
  // top 为目标卡片上沿在文档层内的纵坐标；窄条画布盖住卡片上沿以上 leafBand 像素。
  function leafCanvas(top:number){
    if(!strip){
      strip=document.createElement("canvas");
      strip.setAttribute("aria-hidden","true");
      ledge.appendChild(strip);
    }
    if(!strip.isConnected) ledge.appendChild(strip);
    if(!rim) rim=strip.getContext("2d");
    const ratio=Math.min(devicePixelRatio,2);
    const bw=Math.max(1,Math.round(w*ratio)), bh=Math.max(1,Math.round(leafBand*ratio));
    if(strip.width!==bw || strip.height!==bh){
      strip.width=bw;
      strip.height=bh;
    }
    strip.style.display="";
    strip.style.left="0px";
    strip.style.top=(top-leafBand)+"px";
    strip.style.width=w+"px";
    strip.style.height=leafBand+"px";
    rim!.setTransform(bw/w,0,0,bh/leafBand,0,0);
    rim!.clearRect(0,0,w,leafBand);
    return rim!;
  }

  // 只有一个停留位置，靠近、停留和离开都以实时上边框为基准；落叶画在随文档滚动的画布上，不再依赖逐帧追滚动。
  function edge(){
    if(!landing && time<next){ clearLeaf(); return; }
    const bounds=ledge.getBoundingClientRect();
    const frameTop=overlay?.getBoundingClientRect().top ?? bounds.top;
    if(!landing && time>=next){
      const visible=Array.from(host!.querySelectorAll("article.server-card,article.compact-node-card,article.mini-node-card,.sample-card"))
        .filter(el=>{
          const box=el.getBoundingClientRect();
          return box.top>frameTop+20 && box.top<frameTop+h && box.width>60 && box.right>bounds.left && box.left<bounds.right;
        });
      if(visible.length){
        const offset=.26+.48*random();
        landing={target:pick(visible),offset,at:time,dir:offset>.5?-1:1};
      }
      next=time+20+random()*15;
    }
    if(!landing){ clearLeaf(); return; }
    const {target,offset,at,dir}=landing;
    const rect=target.getBoundingClientRect(),viewTop=rect.top-frameTop;
    const age=time-at;
    if(!target.isConnected || viewTop<16 || viewTop>h || age>=8){
      landing=null;
      clearLeaf();
      return;
    }
    const approach=Math.max(0,1-age/2.2);
    const gust=Math.max(0,(age-6.2)/1.8);
    const gap=Math.min(25,viewTop-14);
    const x=rect.left-bounds.left+rect.width*offset+
      dir*(-approach*54+Math.sin(approach*7)*10+gust*gust*160);
    const rest=Math.max(0,1-approach*6-gust*9);
    const tremor=(center:number)=>Math.exp(-((age-center)**2)/.012)*Math.sin((age-center)*35);
    const flutter=rest*(.045*tremor(3.7)+.095*tremor(5.94));
    const tilt=.86+.14*Math.cos(gust*8)-.41*rest;
    const size=small?.70:.86;
    const y=leafBand-9.9*size*tilt-gap*(approach**1.4+Math.sin(gust*2.4))-Math.abs(flutter)*5;
    const angle=dir*(1.22+.31*rest+flutter+Math.sin(approach*6)*.78+gust*4.3);
    const ctx=leafCanvas(rect.top-bounds.top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,w,leafBand);
    ctx.clip();
    paint(ctx,x,y,size,angle,"#e88632",Math.min(1,age*2,2*(1-gust)),tilt);
    ctx.restore();
  }
  function render(){
    if(!w || !h) return;
    // 画布上下文恢复时变换矩阵会回到单位矩阵，按当前像素缓冲区重新对齐。
    sky!.setTransform(sky!.canvas.width/w,0,0,sky!.canvas.height/h,0,0);
    sky!.clearRect(0,0,w,h);
    if(options.cards && options.density) edge();
    while(lifted.length && time-lifted[0].at>1.55) lifted.shift();
    const count=Math.min(slow>=8?Math.ceil(drift.length/2):drift.length,limit-lifted.length-(landing?1:0));
    for(let i=0;i<count;i++){
      const leaf=drift[i];
      const phase=leaf.phase+time*.8;
      const y=(leaf.y*(h+30)+time*leaf.speed)%(h+30)-15;
      const x=leaf.edge?(i%4?1:w-1)+(i%4?1:-1)*(small?10:17)*(1+.24*Math.sin(phase)):w*leaf.x+Math.sin(phase)*18;
      paint(sky!,x,y,leaf.size,phase*.78,leaf.color,.64,.56+.44*Math.cos(phase*(1+leaf.size)));
    }
    for(const item of lifted){
      const t=(time-item.at)/1.55;
      paint(sky!,item.x+item.dx*t,item.y-item.rise*4*t*(1-t),.57,t*5,item.color,Math.sin(Math.PI*t));
    }
  }
  function tick(now:number){
    const delta=now-last;
    if(delta>=30){
      slow=Math.max(0,Math.min(16,slow+(delta>54?1:-1)));
      time+=Math.min(delta,100)*options.speed/45000;
      last=now;
      render();
    }
    frame=requestAnimationFrame(tick);
  }
  function restart(){
    cancelAnimationFrame(frame);
    overlay?.toggleAttribute("data-paused",document.hidden);
    if(document.hidden) return;
    w=back.clientWidth;
    h=back.clientHeight;
    const ratio=Math.min(devicePixelRatio,2);
    sky!.canvas.width=w*ratio;
    sky!.canvas.height=h*ratio;
    if(!moving()){landing=null;lifted.length=0;clearLeaf();}
    last=performance.now();
    if(moving()) frame=requestAnimationFrame(tick);
  }
  function lift(e:PointerEvent|TouchEvent){
    if(!moving() || lifted.length>=3 || time-(lifted.at(-1)?.at??-1)<.13) return;
    const point="touches" in e?e.touches[0]:e;
    if(!point || (e.target instanceof Element && e.target.closest("article,button,a,input"))) return;
    const rect=back.getBoundingClientRect(),x=point.clientX-rect.left,y=point.clientY-rect.top;
    if(x<0 || x>w || y<h-(small?56:80) || y>h) return;
    lifted.push({x,y:Math.max(y,h-(small?14:20)),dx:random()*54-27,rise:18+random()*22,at:time,color:pick(colors)});
  }
  const resize=new ResizeObserver(restart);
  resize.observe(back);
  document.addEventListener("visibilitychange",restart);
  motion.addEventListener("change",restart);
  if(options.bottom && options.autumnInteractive){
    window.addEventListener("pointermove",lift,{passive:true});
    window.addEventListener("touchmove",lift,{passive:true});
  }
  restart();
  return ()=>{
    cancelAnimationFrame(frame);
    resize.disconnect();
    document.removeEventListener("visibilitychange",restart);
    motion.removeEventListener("change",restart);
    window.removeEventListener("pointermove",lift);
    window.removeEventListener("touchmove",lift);
    strip?.remove();
  };
}
