'use strict'
// 叠箱水巷的主路在三岔口折回，虾沿另一岸继续进支路。
// 将带宽度的水路投影到共同的前进方向，按外缘行走。凸角绕圆弧、凹角取两岸交点，
// 不直接在两条中线的法向之间插值，否则会在急弯横穿水面或向后走。
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
module.exports=function bankPath(sea,b){
  const start=-280
  const entry=sea.section(b.a.d-1),out=sea.section(b.a.d+1)
  const side=entry.ux*out.uy>entry.uy*out.ux?-1:1
  const edges=[entry,...b.parts]
  const turns=edges.map(e=>Math.atan2(entry.ux*e.uy-entry.uy*e.ux,entry.ux*e.ux+entry.uy*e.uy))
  const angle=entry.angle+(Math.max(...turns)+Math.min(...turns))*.5
  const dx=Math.cos(angle),dy=Math.sin(angle),nx=-dy*side,ny=dx*side
  const xOf=p=>(p.x-b.a.x)*dx+(p.y-b.a.y)*dy
  const yOf=p=>(p.x-b.a.x)*nx+(p.y-b.a.y)*ny
  const axis=(x,y)=>({x:b.a.x+x*dx+y*nx,y:b.a.y+x*dy+y*ny})
  const offset=(e,u,h)=>({x:e.a.x+e.ux*u-e.uy*h*side,y:e.a.y+e.uy*u+e.ux*h*side})
  const ledges=[],caps=[]
  for(const e of edges){
    const r=e.r+33,a=offset(e,0,r),z=offset(e,e.len,r)
    const x=xOf(a),y=yOf(a),end=xOf(z)
    ledges.push({e,x,end,y,slope:(yOf(z)-y)/(end-x)})
    caps.push({x:xOf(e.a),y:yOf(e.a),r},{x:xOf(e.b),y:yOf(e.b),r})
  }
  for(const h of sea.halls){
    if(edges.some(e=>e.b.x===h.x&&e.b.y===h.y))caps.push({x:xOf(h),y:yOf(h),r:h.r+33})
  }
  const base=offset(entry,entry.len+start,entry.r+33)
  let best=null,len=0
  const line=[]
  for(let x=xOf(base);x<xOf(b.room);x+=4){
    let height=-Infinity,from
    for(const edge of ledges){
      if(x<edge.x||x>edge.end)continue
      const y=edge.y+edge.slope*(x-edge.x)
      if(y>height){height=y;from=edge.e}
    }
    for(const a of caps){
      const d=x-a.x
      if(Math.abs(d)>a.r)continue
      const y=a.y+Math.sqrt(a.r*a.r-d*d)
      if(y>height){height=y;from=null}
    }
    const p=axis(x,height)
    if(line.length)len+=dist(p,line[line.length-1])
    line.push(p)
    if(!from||from===entry||from===b.parts[0])continue
    // 洞口和虾最后落脚处要在同一段直岸上；预留完整的门框以及水里的进出空间。
    const at=(p.x-from.a.x)*from.ux+(p.y-from.a.y)*from.uy+24
    const margin=Math.min(at-24,from.len-at)
    if(margin<35)continue
    const score=Math.abs(len-1145)+Math.max(0,105-margin)*2+(from===b.parts[1]?65:0)
        +Math.max(0,1015-len,len-1245)*5
    if(best&&score>=best.score)continue
    const cave=offset(from,at,from.r+56)
    if(sea.water(cave.x,cave.y,-46))continue
    best={score,e:from,at,cave,count:line.length}
  }
  if(!best)return null // 自定义草稿若删去直岸，不生成不可进入的洞。
  const {e,at,cave,count}=best
  line.length=count
  const shore=24
  const mouth=offset(e,at,e.r-shore)
  mouth.nx=-e.uy*side;mouth.ny=e.ux*side
  mouth.shore=shore
  // 角色游到洞口前沿时，头盔正好抵达虾消失的地方。
  mouth.threshold=(cave.x-mouth.x)*mouth.nx+(cave.y-mouth.y)*mouth.ny-26
  cave.ux=e.ux;cave.uy=e.uy
  // 均匀取样后平滑岩台上的小折角。u 在岔口前为负里程，之后沿支路计。
  const samples=[line[0]]
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],n=Math.ceil(dist(a,b)/6)
    for(let k=1;k<=n;k++)samples.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n})
  }
  const points=[]
  for(let i=0;i<samples.length;i++){
    const a=samples[i],span=Math.min(i,6,samples.length-1-i)
    let x=0,y=0
    for(let k=i-span;k<=i+span;k++){x+=samples[k].x;y+=samples[k].y}
    const p={x:x/(span*2+1),y:y/(span*2+1)}
    if(points.length&&dist(p,points[points.length-1])<8&&i!==samples.length-1)continue
    if(sea.water(p.x,p.y,-26))Object.assign(p,a)
    points.push(p)
  }
  const route=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[Math.max(0,i-1)],z=points[Math.min(i+1,points.length-1)]
    p.travel=i?a.travel+dist(a,p):0
    p.ux=(z.x-a.x)/dist(a,z);p.uy=(z.y-a.y)/dist(a,z)
    const loc=sea.locate(p)
    route.push(Math.max(i?route[i-1]:start,loc.edge===entry?loc.d-b.a.d:loc.along))
  }
  // 内弯上同一块岩石可能投影到两条边。平摊两次投影的里程差，保持跟随点平顺。
  for(let i=0;i<points.length;i++){
    const n=Math.min(i,7,points.length-1-i)
    let u=0
    for(let j=i-n;j<=i+n;j++)u+=route[j]
    points[i].u=u/(n*2+1)
  }
  const end=e.offset+at-24,last=points[points.length-1]
  points[0].u=start;last.u=end
  const homeDir=Math.sign((points.slice().reverse().find(p=>Math.abs(p.ux)>.16)||points[0]).ux)||-1
  return {start,end,side,points,cave,mouth,homeDir,extent:last.travel}
}
