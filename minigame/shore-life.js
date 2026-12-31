'use strict'
// 岩岸互动只读关卡，不消耗生成、掉落或战斗使用的随机数。每关按当地栖息环境搭配。
const {garden}=require('./shore-garden')
const draw={...require('./kiln-fauna'),...require('./harbor-locals'),
  ...require('./trench-locals'),...require('./porcelain-locals')}
const tau=Math.PI*2
const reactionTime=1.2
const habitats=[
  ['pearl','anemone','crab','puffer'],    // 旧港邮局
  ['crab','pearl','anemone','prawn'],    // 分拣桥的岩滩
  ['anemone','puffer','pearl','anemone','bunny'],
  ['puffer','crab','pearl','prawn'],
  ['pearl','bunny','puffer','anemone'],
  ['fan','squid','lantern','fan'],       // 雪落无声
  ['squid','fan','prawn'],               // 给回声海绵单独留出空间
  ['lantern','squid','prawn','lantern'],
  ['fan','lantern','bunny','fan'],
  ['lantern','squid','fan','lantern'],
  ['stack','porter','crab','cleaner'],   // 白瓷货站
  ['crab','cleaner','hermit','porter','bunny','prawn','crab','prawn'],
  ['hermit','stack','cleaner','crab'],
  ['chime','stack','porter','hermit'],
  ['prawn','chime','hermit','crab'],
  ['stack','pot','cleaner','stack'],
  ['pot','chime','porter','hermit'],
  ['chime','pot','stack','porter','pot']
]
const walkers=new Set(['crab','porter','prawn'])
const anchored=new Set(['pearl','anemone','fan','stack','pot','chime'])
const sounds={chime:'teaCup',stack:'teaStack',pot:'bowlLift'}
function noise(n){
  const a=Math.sin(n*13.53+3.4)*14261.26
  return a-Math.floor(a)
}

// 关卡生成后选位置。固定避开整条搬运路线，不能等虾走到近前才把动物藏起来。
function settle(s,e,plants){
  const {a,ux,uy,len,r}=e,seed=a.x*.42+a.y*.84+e.angle
  const q=s.secret,spots=[],locals=habitats[s.level],alley=s.level===11
  function place(u,side,kind,n,raised=false){
    const size=(walkers.has(kind)?.89:.82)+.15*noise(n+12)
    const roam=walkers.has(kind)?10+noise(n+41)*7:0
    for(const shift of [0,32,-36,61,-66,96,-93]){
      const along=u+shift
      if(along<87||along>len-87)continue
      if(e.kind==='main'&&(a.d+along<210||a.d+along>s.sea.length-205))continue
      const h=side*(r+(raised?112:31)+noise(n+shift+2)*8)
      const x=a.x+along*ux-h*uy,y=a.y+along*uy+h*ux
      const close=(p,d)=>(p.x-x)**2+(p.y-y)**2<d*d
      // 横移范围连同钳、尾扇一起留在岸上，避开住客虾搬运经过的整条岩台。
      if(s.sea.water(x,y,-27)||spots.some(p=>close(p,78+p.roam+roam)))continue
      if(roam&&(s.sea.water(x+ux*roam,y+uy*roam,-27)||s.sea.water(x-ux*roam,y-uy*roam,-27)))continue
      if(s.sponges?.some(p=>close(p,95+roam)))continue
      if(s.sea.zones?.some(z=>z.axis===e&&Math.abs((x-z.x)*ux+(y-z.y)*uy)<94+roam))continue
      if(s.pumps?.some(p=>close(p,90+roam)))continue
      // 从水道中线到这一侧的岩岸，留出能正面打到的小空隙，尤其是随机关的成对水管。
      if(s.walls.some(w=>{
        if(w.axis||w.gone||w.k==='net')return false
        const dx=w.x+w.w/2-x,dy=w.y+w.h/2-y
        const span=(Math.abs(ux)*w.w+Math.abs(uy)*w.h)/2
        const depth=(Math.abs(uy)*w.w+Math.abs(ux)*w.h)/2
        const inward=(dx*uy-dy*ux)*side
        return Math.abs(dx*ux+dy*uy)<span+18+roam&&inward>-depth&&inward<Math.abs(h)+depth
      }))continue
      if(s.boss&&Math.abs(x-s.boss.cx)<s.boss.halfX+62&&Math.abs(y-s.boss.cy)<s.boss.halfY+62)continue
      if(q?.kind==='shrimp'&&(close(q.cave,86+roam)||q.points.some(p=>close(p,54+roam))))continue
      // 两侧岩台在急弯内角相交时都往后让，避免相邻两段各放一只叠在一起。
      if(s.sea.edges.some(edge=>{
        if(edge===e)return false
        const dx=x-edge.a.x,dy=y-edge.a.y
        const p=Math.min(edge.len,Math.max(0,dx*edge.ux+dy*edge.uy))
        return (dx-p*edge.ux)**2+(dy-p*edge.uy)**2<(edge.r+74+roam)**2
      }))continue
      if(plants?.some(p=>close(p,p.id>=16||p.id===7?p.size*.45+18+roam:p.size*.2+roam*.5)))continue
      const slope=Math.abs(ux)>.7?Math.atan(uy/ux):Math.atan(-ux/uy)
      const shelf=anchored.has(kind)&&Math.abs(uy)>.28
      spots.push({x,y,ux,uy,kind,size,roam,raised,shelf,angle:shelf?0:.35*slope,flip:noise(n)>.5?-1:1,phase:noise(n+4)*tau})
      return true
    }
    return false
  }
  const fork=alley&&s.sea.branches?.[0]?.a===e.b
  if(fork){
    // 主路上就有运货的小虾和招潮蟹。盖碗虾只是同一群里搬得最远的一只。
    const side=q?.kind==='shrimp'?q.side:1
    place(len-372,-side,'crab',seed+37)
    place(len-436,side,'porter',seed+79)
    place(len-220,-side,'hermit',seed+87)
    place(len-502,-side,'cleaner',seed+91)
    place(len-559,side,'bunny',seed+97)
  }
  // 近岸第一处压在出发后约一屏内。其余间隔疏密随地貌变化，叠箱水巷仍是一片热闹的住区。
  const first=noise(seed)>.5?1:-1
  const entry=!alley&&e===s.sea.main[0]
  if(entry){
    const at=Math.min(285,len-90),kind=locals[0]
    const bank=place(at,first,kind,seed+31)?first:-first
    if(!spots.length)place(at,bank,kind,seed+31)
    // 同侧的两条点灯鱼会互相应答，给出发处留一对。
    if(kind==='lantern'&&spots.length)place(at+142,bank,kind,seed+68)
  }
  const spacing=alley?155:s.sponges?475:315+noise(seed+27)*100
  const total=Math.max(1,Math.round(len/spacing))
  const offset=e.branch?e.branch.parts.indexOf(e)*3:Math.floor(noise(seed+3)*locals.length)
  for(let i=0;i<total;i++){
    const n=seed+i*29,u=len*(i+.37+noise(n+17)*.24)/total,side=i%2?first:-first
    if(entry&&spots.length&&u<438)continue
    let index=offset+i
    if(!alley&&spots.length){
      while(index<offset+i+locals.length&&locals[index%locals.length]===spots[spots.length-1].kind)index++
    }
    const kind=locals[index%locals.length]
    if(!place(u,side,kind,n))place(u,-side,kind,n)
  }
  if(!spots.length&&e.branch){
    const kind=locals[offset%locals.length]
    if(!place(len*.5,first,kind,seed+18))place(len*.5,-first,kind,seed+18)
  }
  // 在转角的上层岩架也留几位住客，主路和支路交接时不会只剩搬碗虾。
  if(alley&&(fork||e===s.sea.branches[0]?.parts[0])){
    const side=q?.kind==='shrimp'?q.side:1
    place(fork?len-157:len*.45,side,fork?'prawn':'porter',seed+26,true)
  }
  return spots
}

// 新手直道没有海图边线。避开管道、隔离网和教学箱，让小动物贴着两边的礁石。
function pier(s){
  const list=[]
  for(const [i,d] of [320,616,854,1190,1390,1690,1885].entries()){
    const y=s.startY-d,side=i%2?-1:1
    if(y<s.goal.y+194||s.walls.some(w=>y>w.y-44&&y<w.y+w.h+44))continue
    list.push({x:195+side*171,y,ux:0,uy:-1,kind:habitats[0][i%4],
      size:.84,roam:0,angle:0,flip:-side,phase:noise(i)*tau})
  }
  return list
}

function setup(s){
  if(!habitats[s.level]||s.chamber)return null
  if(!s.sea?.edges)return s.level===0?pier(s):null
  const list=[]
  for(const e of s.sea.edges){
    if(e.kind==='main'||e.kind==='spur')list.push(...settle(s,e,garden(e,s.sea,s.level)))
  }
  return list
}

// 受惊时留在落脚点，动作结束后从原来的步态继续。绘制和弹道检测用同一时刻的坐标。
function strideAt(a,t){
  const rest=a.hitAt==null?0:a.rest+Math.min(reactionTime,t-a.hitAt)
  const beat=(t-rest)*(.73+.05*a.phase)+a.phase
  return Math.min(1,Math.max(-1,Math.sin(beat)*1.26))
}

// 只在实弹抵达岩岸时取最近的一只。上层岩架比水边更远，不能把前排的子弹再传给后排。
function strike(s,b,sound){
  const ux=Math.cos(b.a),uy=Math.sin(b.a),q=s.secret,t=s.elapsed
  let nearest=Infinity,target
  function test(a,dx,dy,r,reach){
    const d=dx*ux+dy*uy
    // 教学直道的崖面贴着屏幕边缘，子弹最后一步可能已经穿过动物中心。
    if(d<=(s.sea?0:-r-b.r)||d>reach||d>=nearest||Math.abs(dx*uy-dy*ux)>r+b.r)return
    nearest=d;target=a
  }
  if(q?.kind==='shrimp'&&q.phase==='idle')test(q,q.at.x-b.x,q.at.y-6-b.y,24,135)
  for(const a of s.fauna){
    const dx=a.x-b.x,dy=a.y-b.y,reach=a.raised?214:125
    if(dx*dx+dy*dy>(reach+24)**2)continue
    const walk=a.roam*strideAt(a,t)
    test(a,dx+walk*a.ux,dy+walk*a.uy,19*a.size,reach)
  }
  if(!target)return
  if(target===q){
    // 霰弹只扣一次碗。重新举起后至少能走一秒，连射也不会让它永远卡在原地。
    if(q.hitAt!=null&&q.age-q.hitAt<2.5)return
    q.hitAt=q.age;q.noticed=true;q.moving=false;q.speed=0
    sound('bowlHide')
    return
  }
  react(s,target,sound)
}

function react(s,target,sound){
  const t=s.elapsed
  if(target.hitAt!=null&&t-target.hitAt<reactionTime+.25)return
  if(sounds[target.kind])sound(sounds[target.kind])
  target.rest=target.hitAt==null?0:target.rest+reactionTime
  target.hitAt=t
  if(target.kind==='lantern'){
    // 只给同一段岩岸的邻居送一次光信号，不传播命中、音效或新的连锁。
    for(const a of s.fauna){
      if(a===target||a.kind!=='lantern')continue
      const dx=target.x-a.x,dy=target.y-a.y
      if(Math.abs(dx*a.uy-dy*a.ux)<18&&dx*dx+dy*dy<240**2)a.replyAt=t+.58
    }
  }
}

// 贴岸冲刺掠过时，水流能惊动小动物、拨响流铃。安静游过不会打断搬碗虾。
function wake(s,sound){
  if(!s.fauna||s.secret?.inside||s.boss?.active)return
  for(const a of s.fauna){
    if(a.raised||a.kind==='stack'||a.kind==='pot')continue
    const dx=a.x-s.p.x,dy=a.y-s.p.y
    if(Math.abs(dx)>112||Math.abs(dy)>112)continue
    const walk=a.roam*strideAt(a,s.elapsed)
    if((dx+a.ux*walk)**2+(dy+a.uy*walk)**2<88**2)react(s,a,sound)
  }
}

function drawFauna(c,s,L,T,W,H,fringe){
  if(!s.fauna)return
  const t=s.elapsed
  for(const a of s.fauna){
    const {x,y,size,angle,flip,phase,kind,roam}=a
    if(x<L-61||x>L+W+61||y<T-61||y>T+H+61)continue
    const age=a.hitAt==null?Infinity:t-a.hitAt
    const stride=strideAt(a,t),walk=roam*stride
    const motion=roam&&age>=reactionTime?Math.min(1,5*(1-Math.abs(stride))):0
    if(a.raised)fringe({x,y:y-8,id:1,size:58,flip:flip<0})
    c.save()
    c.lineCap=c.lineJoin='round'
    c.translate(x+walk*a.ux,y+walk*a.uy);c.rotate(angle);c.scale(size*flip,size)
    c.beginPath();c.ellipse(0,10,17,4.25,0,0,tau)
    c.fillStyle='#03163698';c.fill()
    const reply=a.replyAt!=null&&t>=a.replyAt&&age>=reactionTime?t-a.replyAt:Infinity
    draw[kind](c,t+phase,walk*tau/13,motion,kind,age,reply)
    c.restore()
  }
}
module.exports={setup,strike,wake,draw:drawFauna}
