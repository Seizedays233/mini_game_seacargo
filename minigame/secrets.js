'use strict'
// 普通航程旁支的环境事件。所有坐标在随机地图生成后从支路弧长求出，绝不改导航、敌人、普通藏品或完成度。
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
function point(b,u,off=0){
  const e=b.parts.find(e=>u<=e.offset+e.len)||b.parts[b.parts.length-1]
  const p=b.at(u)
  return {x:p.x-e.uy*off,y:p.y+e.ux*off,ux:e.ux,uy:e.uy}
}
// 海绵长在岸上，声波只需能到达它脚下的水边。拐角和支路尽头的水域比直道宽。
function sponge(sea,e,u,side){
  const {ux,uy}=e
  const x=e.a.x+ux*u,y=e.a.y+uy*u
  for(const sign of [side,-side]){
    for(let r=e.r+32;r<=e.r+84;r+=4){
      const px=x-uy*sign*r,py=y+ux*sign*r
      if(!sea.water(px,py,-27)){
        const h=sign*(e.r-6)
        return {x:px,y:py,ux,uy,lip:{x:x-uy*h,y:y+ux*h}}
      }
    }
  }
  return null
}
function branchSponge(sea,b,u,side){
  const e=b.parts.find(e=>u>=e.offset&&u<=e.offset+e.len)
  return e?sponge(sea,e,u-e.offset,side):null
}
// 同一片岩台散生几株，长水道之间留白。位置只取决于地形，不影响战斗随机数。
function colony(sea,b,u,side,at){
  const plants=[at]
  function add(p){
    if(!p||plants.some(a=>distance(p,a)<115))return
    if(sea.zones?.some(z=>distance(p.lip,z)<124))return
    plants.push(p)
  }
  add(branchSponge(sea,b,u-265,-side))
  add(branchSponge(sea,b,b.len-80,-side))
  add(branchSponge(sea,b,u-220,side))
  add(branchSponge(sea,b,u+32,-side))
  for(const e of [...sea.main,...b.parts]){
    const seed=e.a.x*.31+e.a.y*.47
    const count=Math.max(1,Math.round(e.len/332))
    for(let i=0;i<count;i++){
      const n=seed+71*i
      const d=e.len*(i+.5+.19*Math.sin(n))/count
      if(e.kind==='main'&&(e.a.d+d<245||e.a.d+d>sea.length-245))continue
      const bank=Math.cos(n*2)>0?1:-1
      add(sponge(sea,e,d,bank))
      if(Math.cos(n*3)>.52&&d+145<e.len-35)add(sponge(sea,e,d+145,-bank))
    }
  }
  return plants
}
// 弹丸止于水边，沿入射方向找到这段岩岸上被打中的一株。只改变它的视觉状态。
function strikeSponge(s,b){
  const ux=Math.cos(b.a),uy=Math.sin(b.a)
  let nearest=Infinity,target
  for(const a of s.sponges){
    const dx=a.x-b.x,dy=a.y-b.y
    if(dx*dx+dy*dy>116*116)continue
    const forward=dx*ux+dy*uy
    if(forward<=0||forward>=nearest||Math.abs(dx*uy-dy*ux)>24+b.r)continue
    nearest=forward;target=a
  }
  if(!target)return false
  if(target===s.secret?.at&&s.secret.phase!=='found')return true
  // 同一轮霰弹只亮一个管口。密集命中延长本次发光，间隔较远才换孔。
  if(target.hitAt==null||s.clock-target.hitAt>.24)target.lit=((target.lit??-1)+1)%3
  target.hitAt=s.clock
  return true
}
const bankPath=require('./shrimp-trail')
const room=require('./shrimp-room')
// 每组三拍对应三个管口。第二组跟着航道变化，不消耗战斗随机数。
const replies=['长短长','短长短','长长短']
function advance(q,dt){
  // 腿的步幅和位移共用实际岩台弧长，急弯外圈不能按水道中线的速度瞬移。
  const pts=q.points
  q.speed=Math.min(48,q.speed+dt*170)
  q.travel=Math.min(q.extent,q.travel+q.speed*dt)
  while(q.segment<pts.length-2&&q.travel>pts[q.segment+1].travel)q.segment++
  const a=pts[q.segment],b=pts[q.segment+1],k=(q.travel-a.travel)/(b.travel-a.travel)
  q.u=a.u+(b.u-a.u)*k
  const ux=a.ux+(b.ux-a.ux)*k,uy=a.uy+(b.uy-a.uy)*k
  if(Math.abs(ux)>.16)q.dir=Math.sign(ux)
  q.at={x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,ux,uy}
}
function setup(s){
  const bit=s.level===6?1:s.level===11?2:0
  if(!bit)return null
  const b=s.sea?.branches?.[0]
  if(!b||b.len<550)return null
  const enabled=!s.challenge&&!s.replay&&!(s.account.fragmentBits()&bit)
  const e=b.parts[b.parts.length-1],side=e.ux>0?-1:1
  const base={bit,b,age:0,phase:'idle',time:0}
  if(bit===1){
    // 收过碎片后同一批海绵仍留在岩壁上，只有演奏与掉落停用。
    const u=b.len-clamp(e.len*.54,Math.min(212,e.len*.66),270)
    const at=branchSponge(s.sea,b,u,side)
    if(!at)return null
    s.sponges=colony(s.sea,b,u,side,at)
    if(!enabled)return null
    return {...base,kind:'echo',u,at,landing:point(b,u+33,side*10),
      ordinary:s.sponges.slice(1),
      phrases:['短短长',replies[(s.rogue?.seed||0)%replies.length]],round:0,flare:0,
      echoAt:-1,wait:.62,lit:-1,pulse:0,notes:0,pressed:null,gap:0}
  }
  if(!enabled)return null
  const path=bankPath(s.sea,b)
  if(!path)return null
  const u=path.start,at=path.points[0]
  return {...base,...path,kind:'shrimp',u,at,dir:at.ux>0?1:-1,
    inside:false,landing:null,shelter:0,
    travel:0,segment:0,speed:0,noticed:false,peek:0,moving:false}
}
function setPhase(q,phase){q.phase=phase;q.time=0}
function preview(s,kind){
  const q=s.secret
  if(!s.previewRun||!q||q.kind!==kind)return false
  q.trial=true
  const origin=kind==='echo'?point(q.b,q.u-111):s.sea.at(q.b.a.d+q.start-85,q.side*42)
  const a=Math.atan2(q.at.y-origin.y,q.at.x-origin.x)
  Object.assign(s.p,{x:origin.x,y:origin.y,face:a,angle:a})
  const heading=kind==='echo'?origin:s.sea.section(q.b.a.d-1)
  s.lookX=heading.ux;s.lookY=heading.uy;s.protected=false
  Object.assign(s.dock,{open:1,opening:1,aboard:false,diver:1,autoRadio:0,photoIntro:-1})
  // 特写试玩独立于正常关卡，留足反复试解的时间和空间。
  s.enemies=[];s.barrels=[];s.pumps=[];s.darts=[];s.items=[];s.relics=[]
  s.guide=false;s.tipLeft=0;s.hints=0x7fffffff
  s.exploration?.visit()
  s.begin()
  return true
}
function lineOfSight(s,a){
  const dx=a.x-s.p.x,dy=a.y-s.p.y
  for(let t=.1;t<1;t+=.1)if(!s.sea.water(s.p.x+t*dx,s.p.y+t*dy,1))return false
  return true
}
function targeted(s,a){
  const x=a.x-s.p.x,y=a.y-s.p.y,d=Math.hypot(x,y)
  if(d>232)return false
  const cs=Math.cos(s.p.angle),sn=Math.sin(s.p.angle)
  return x*cs+y*sn>0&&Math.abs(x*sn-y*cs)<29+d*.055&&lineOfSight(s,a.lip)
}
// 识别扳机按下/释放，而不是子弹，避免连发、换弹或同一帧点击两次造成误判。
function press(s){
  const q=s.secret
  if(!q||q.kind!=='echo'||q.phase!=='idle'||q.pressed!==null||s.mode!=='play')return
  if(!targeted(s,q.at))return
  q.pressed=0;q.echoAt=-1;q.pulse=0;q.wait=0;q.flare=0
}
function pulse(q,i,long,sound){
  q.lit=i;q.pulse=long?.95:.25
  sound(long?'secretLong':'secretShort')
}
function retryPhrase(q){
  q.notes=0;q.gap=0;q.echoAt=-1;q.pulse=0;q.wait=.78
  q.at.recoil=.24
}
function release(s,sound,cancel=false){
  const q=s.secret
  if(!q||q.kind!=='echo'||q.pressed===null)return
  const held=q.pressed
  q.pressed=null;q.gap=0
  if(cancel||s.mode!=='play'||!targeted(s,q.at)){q.wait=.7;return}
  // 只辨别长短，既不要求和示范同时按，也不用照搬拍间停顿。
  const phrase=q.phrases[q.round],long=held>=.60-1e-9
  if(long!==(phrase[q.notes]==='长')){retryPhrase(q);return}
  pulse(q,q.notes,long,sound)
  if(++q.notes<phrase.length)return
  if(q.round===q.phrases.length-1){setPhase(q,'open');return}
  // 首轮三孔一同亮起，等长回声收尾再示范下一组。熟悉节奏的玩家可以直接接答。
  q.round++;q.notes=0;q.flare=q.pulse;q.wait=1.3
}
function echo(s,q,dt,sound){
  q.at.recoil=Math.max(0,(q.at.recoil||0)-dt)
  q.pulse=Math.max(0,q.pulse-dt)
  q.flare=Math.max(0,q.flare-dt)
  if(q.pressed!==null){
    q.pressed+=dt
    // 一个长按只记一拍，直到松手再按才有下一拍。
    if(q.pressed>=.83&&targeted(s,q.at))release(s,sound)
    return
  }
  if(q.notes){
    q.gap+=dt
    if(q.gap>2.45+1e-9)retryPhrase(q)
    return
  }
  if(distance(q.at,s.p)>232||!lineOfSight(s,q.at.lip)){
    q.echoAt=-1;q.wait=.55;return
  }
  q.wait-=dt
  if(q.wait<=0){
    const phrase=q.phrases[q.round]
    q.echoAt=(q.echoAt+1)%phrase.length
    pulse(q,q.echoAt,phrase[q.echoAt]==='长',sound)
    // 长音也可能出现在前两拍，管口熄灭后再接下一拍。
    q.wait=q.pulse+(q.echoAt===phrase.length-1?2.8:.32)
  }
}
function shrimp(s,q,dt,sound){
  q.moving=false
  const d=distance(q.at,s.p)
  // 初遇在主路岩岸，此后远离、越过它、转入别的水道都不会冻结搬运。
  if(!q.noticed){
    // 独立试玩直接出生在视野内，等第一次操作再开跑，避免切回标签页时已经错过。
    if(q.trial&&!s.mx&&!s.my&&!s.p.dash&&!s.shooting)return
    const loc=s.sea.locate(s.p)
    if(d>234||loc.edge.kind!=='main'||loc.d>=q.b.a.d)return
    q.noticed=true
  }
  // 受击后先迅速收脚扣碗，再观察、抬碗。靠近或离开不改变恢复时间。
  if(q.hitAt!=null){
    const age=q.age-q.hitAt
    if(age<1.50){
      q.shelter=clamp(Math.min(age/.16,(1.50-age)/.28),0,1)
      q.peek=clamp((age-.90)/.21,0,1)
      if(age>=1.22&&age-dt<1.22)sound('bowlLift')
      return
    }
    q.shelter=q.peek=0
  }
  q.moving=true
  advance(q,dt)
  if(q.travel>=q.extent){
    q.moving=false
    setPhase(q,'open')
  }
}
function tick(s,dt,sound){
  const q=s.secret
  if(!q)return
  if(q.bit===2&&q.enterable)room.doorway(s,q,sound)
  const before=q.time
  q.age+=dt;q.time+=dt
  if(q.phase==='idle'){
    if(q.kind==='echo')echo(s,q,dt,sound)
    else shrimp(s,q,dt,sound)
  }else if(q.phase==='open'){
    if(q.bit===1){
      if(before<1.3&&q.time>=1.3)sound('glassBreak')
    }else{
      // 碗在洞里落地的一刻结算这次跟踪。错过后只留下洞，不暂停、不重刷。
      if(before<1.36&&q.time>=1.36){
        if(distance(q.cave,s.p)>235||s.sea.locate(s.p).edge.branch!==q.b){
          setPhase(q,'missed');return
        }
        sound('bowlHide')
        q.enterable=true;setPhase(q,'unlocked')
      }
    }
    if(q.bit===1&&q.time>=2.5)setPhase(q,'drop')
  }else if(q.phase==='spill'){
    if(q.time>=.8)setPhase(q,'drop')
  }else if(q.phase==='drop'){
    if((q.inside||q.bit===1)&&q.time>.26&&distance(q.landing,s.p)<42*s.gear.magnet&&lineOfSight(s,q.landing)){
      if(s.account.takeFragment(q.bit)){
        setPhase(q,'found');sound('chartPiece')
      }else if(s.account.fragmentBits()&q.bit)setPhase(q,'found')
    }
  }else if(q.bit===1&&q.phase==='found'&&q.time>4.2&&distance(s.p,q.at)>650)s.secret=null
}
module.exports={setup,preview,press,release,tick,strikeSponge}
