'use strict'
// 洞内用独立局部坐标。洞外水道、战斗对象和探索记录在同一趟航程中原样恢复。
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const shore=[[79,83,309],[94,57,330],[125,37,343],[202,30,339],[244,25,348],
  [267,41,341],[337,46,347],[377,65,323],[389,114,287],[401,142,247],[423,152,233],[585,148,233]]
function water(x,y,r=0){
  if(y<79+r||y>585-r)return false
  const i=shore.findIndex(v=>v[0]>=y)
  const a=shore[Math.max(0,i-1)],b=shore[i],f=(y-a[0])/(b[0]-a[0]||1)
  return x>=a[1]+(b[1]-a[1])*f+r&&x<=a[2]+(b[2]-a[2])*f-r
}
function crates(q){
  // 后排和两侧码放，留出通往洞底的游道。地图每局只藏在一箱，不消耗战斗随机数。
  const slots=[[96,126,1],[153,116,3],[207,123,0],[267,117,2],[301,165,0],
    [72,179,2],[112,209,3],[308,251,1],[81,301,0],[275,318,3]]
  const hidden=Math.abs(Math.round(q.cave.x*13+q.cave.y*31))%7
  return slots.map(([x,y,kind],i)=>({x,y,kind,gone:false,chart:i===hidden,tilt:Math.sin(i*17+2)*.12}))
}
function move(s,dx,dy){
  const p=s.p,q=s.secret
  // 箱角圆滑，斜向擦过能滑开。冲刺和贴身换弹都不能压碎瓷器。
  let x=p.x+dx,y=p.y+dy
  for(const a of q.crates){
    if(a.gone)continue
    const vx=x-a.x,vy=y-a.y,d=Math.hypot(vx,vy),limit=20+p.r
    if(d<limit&&d>0){x=a.x+vx*limit/d;y=a.y+vy*limit/d}
  }
  const clear=(x,y)=>water(x,y,p.r)&&!q.crates.some(a=>!a.gone&&Math.hypot(x-a.x,y-a.y)<p.r+19.99)
  if(clear(x,y)){p.x=x;p.y=y;return false}
  if(clear(p.x+dx,p.y))p.x+=dx
  if(clear(p.x,p.y+dy))p.y+=dy
  return true
}
const fields=['enemies','walls','pumps','barrels','items','darts','shots','effects','hitNumbers']
function switchRoom(s,enter){
  const q=s.secret,p=s.p,m=q.mouth
  if(enter){
    q.outside={sea:s.sea,exploration:s.exploration,lookX:s.lookX,lookY:s.lookY}
    const nav=s.sea.locate(m)
    s.exploration?.flush()
    s.exploration=null
    s.sea={water,locate:()=>nav,branches:[],edges:[],halls:[]}
    for(const key of fields){q.outside[key]=s[key];s[key]=[]}
    q.crates??=crates(q)
    // 追着虾绕路会消耗氧气，返程共用同一瓶补给。独立试玩已是满氧。
    q.supplies??=q.trial?[]:[{kind:'tank',x:195,y:437}]
    s.items=q.supplies
    q.exitArmed=false
    Object.assign(p,{x:195,y:501,face:-Math.PI/2,angle:-Math.PI/2})
  }else{
    Object.assign(s,q.outside)
    q.outside=null
    const a=Math.atan2(-m.ny,-m.nx)
    Object.assign(p,{x:m.x-m.nx*33,y:m.y-m.ny*33,face:a,angle:a})
    p.inv=Math.max(.7,p.inv)
    q.disarmed=true
  }
  q.inside=enter
  s.flash=p.dash=0
}
// 用移动杆的方向判断意图，准星、冲刺和水流都不能代替向洞里游。
function inward(s,m){
  const speed=Math.hypot(s.mx,s.my)
  return !s.p.dash&&speed>=.18&&s.mx*m.nx+s.my*m.ny>=speed*.85
}
function depth(p,m){return (p.x-m.x)*m.nx+(p.y-m.y)*m.ny}
// 岩岸到门槛是一小段可自由进退的通道，沿用游速，不向洞中心吸附。
function approach(s,dx,dy){
  const p=s.p,q=s.secret,m=q.mouth
  const z=depth(p,m),edge=m.shore-p.r
  const side=(p.y-m.y)*m.nx-(p.x-m.x)*m.ny
  const forward=dx*m.nx+dy*m.ny
  if(z+forward<=edge||z>m.threshold+.001||Math.abs(side)>18.001)return false
  const advance=!q.disarmed&&inward(s,m)
  if(z<=edge+.001&&!advance)return false
  const next=Math.min(m.threshold,z+(advance?forward:Math.min(0,forward)))
  const lateral=clamp(side+dy*m.nx-dx*m.ny,-18,18)
  p.x=m.x+next*m.nx-lateral*m.ny
  p.y=m.y+next*m.ny+lateral*m.nx
  return true
}
function doorway(s,q,sound){
  if(q.door)return
  const p=s.p,m=q.mouth
  const vx=p.dash?Math.cos(p.dir):s.mx,vy=p.dash?Math.sin(p.dir):s.my
  if(q.inside){
    // 随机洞口可能朝下，进门时尚未松开的摇杆不能把人直接推出去。
    if(vy<.1||p.y<490)q.exitArmed=true
    if(!q.exitArmed||p.y<559||vy<.1)return
  }else{
    const dot=vx*m.nx+vy*m.ny
    if(q.disarmed&&(dot<.1||dist(p,m)>66))q.disarmed=false
    if(q.disarmed||!inward(s,m)||depth(p,m)<m.threshold-.001||dist(p,q.cave)>32)return
  }
  q.door={enter:!q.inside,t:0}
  p.dash=0
  sound('bowlLift')
}
function cross(s,dt){
  const q=s.secret,a=q.door
  a.t+=dt
  if(a.t>=.30&&q.inside!==a.enter)switchRoom(s,a.enter)
  if(a.t>=.60)q.door=null
}
function hit(s,a,sound){
  if(a.gone)return
  const q=s.secret
  a.gone=true;a.smashed=q.age
  if(!q.clink||q.age-q.clink>.065){sound('glassBreak');q.clink=q.age}
  if(!a.chart)return
  // 卷轴从打碎的箱子弹到相邻空处，不能卡在未破的瓷箱下面。
  const side=a.x<195?1:-1
  const x=clamp(a.x+side*26,84,307),y=a.y+38
  q.from=a
  q.landing=[{x,y},{x:a.x,y:a.y+41},{x:a.x,y:a.y}].find(p=>q.crates.every(b=>b.gone||dist(p,b)>36))
  q.phase='spill';q.time=0
}
module.exports={move,approach,doorway,cross,switchRoom,hit}
