'use strict'
// node tools/human-check.cjs [种子数=12] [起始种子=1]    TRACE=1 输出逐局数据
// 熟悉路线的假想操作，仅用于对比版本，不能推算真实玩家通过率。60Hz 只推进物理。
// 约每 200ms 修正一次摇杆，观察到目标后再延迟 100ms 反应，拐弯停一拍。
// 方向量化，瞄准带误差，换枪耗一拍。只下达正常输入，不读取随机流、不回滚局面。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {path,seeded}=require('./balance.cjs')
const count=Number(process.argv[2]||12),base=Number(process.argv[3]||1)
assert(Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(base))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function stick(dx,dy,n){
  const step=2*Math.PI/n,a=Math.round(Math.atan2(dy,dx)/step)*step
  return [Math.cos(a),Math.sin(a)]
}
function run(level,seed,preview){
  const input=seeded((seed^0x6195)>>>0)
  const save={'harbor-v1-open':4,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-intros':14}
  const g=create({read:k=>save[k],write:(k,v)=>save[k]=v,random:seeded(Math.imul(seed,0x9e3779b1)),bossPreview:preview?5:0})
  // 按熟路记忆走完整条船坞和三座塔侧舱。首条捷径破网，其余直接取藏品。
  const p=g.p,route=path(g,level===4?1:false,true),b=g.boss
  const d=o=>dist(p,o),near=list=>list.sort((a,b)=>d(a)-d(b))[0]
  let i=0,side=1,last=-9,stageHits,routeLow=100,bossLow=100,command,next=0
  function aim(target,gun){
    if(!target)return {}
    const a=Math.atan2(target.y-p.y,target.x-p.x)+(input()-.5)*.13
    return {gun,dir:stick(Math.cos(a),Math.sin(a),48)}
  }
  function course(){
    if(b?.state==='dead')return {move:stick(g.goal.x-p.x,g.goal.y-p.y,16)}
    const pt=route[i]||g.goal
    const collect=g.relics.some(o=>!o.gone&&dist(o,pt)<10)
    if(i<route.length&&d(pt)<(collect?22:41)){i++;return {move:[0,0]}}
    // 熟悉路线时会看着眼前一小段水道回到中线，避免一直沿墙蹭箱。
    const prev=route[i-1]||g.home,len=Math.max(1,dist(prev,pt))
    const offset=Math.max(0,d(pt)-84)/len
    const move=stick(pt.x+(prev.x-pt.x)*offset-p.x,pt.y+(prev.y-pt.y)*offset-p.y,16)
    const e=near(g.enemies.concat(g.pumps.filter(m=>!m.rest)).filter(o=>
      d(o)<235&&g.visible(o)&&(o.x-p.x)*move[0]+(o.y-p.y)*move[1]>-16))
    const dash=!g.dock.aboard&&!p.boost&&g.air>10&&(g.nearNet()||d(pt)>135&&g.elapsed-last>3.65)
    return {move,dash,...aim(e,g.ammo[1]?1:g.ammo[2]?2:g.ammo[3]?3:0)}
  }
  function battle(){
    if(!g.canFight())return
    const dx=p.x-b.cx
    if(Math.abs(dx)>112)side=-Math.sign(dx)
    let x=b.cx+side*145,y=b.cy-105
    // 往返横游。低氧时追附近气泡，优先让开已经出现的雷区。
    const air=g.air<69&&near(g.items.filter(o=>o.kind==='bubble'&&!o.gone&&d(o)<180))
    if(air&&d(air)>90){x=air.x;y=air.y}
    for(const h of b.laneTargets.length?b.laneTargets:b.hazards){
      if(h.kind==='lane'?Math.abs(p.x-h.x)<h.w/2+p.r+12:d(h)<h.r+p.r+12){
        if(Math.abs(dx)>90)side=-Math.sign(dx)
        x=p.x+side*110;y=p.y
      }
    }
    const move=stick(x-p.x,y-p.y,8)
    const dash=!g.immunity()&&!p.boost&&g.air>10&&Math.abs(dx+move[0]*110)<160&&
      b.bolts.some(o=>d(o)<56&&(p.x-o.x)*o.vx+(p.y-o.y)*o.vy>0)
    const guard=near(g.enemies.filter(o=>o.reinforcement&&o.hp>0))
    const target=guard&&(d(guard)<125||g.air<60)?guard:b
    const gun=target===b&&g.ammo[2]?2:g.ammo[1]?1:g.ammo[2]?2:g.ammo[3]&&d(target)<235?3:0
    return {move,dash,...aim(target,gun)}
  }
  function act({move,dash,dir,gun}){
    g.move(...move)
    if(dash&&!p.boost&&g.air>10){g.dash();last=g.elapsed;return}
    if(!dir)return g.off()
    if(g.weapon!==gun){g.off();g.choose(gun);return}
    g.aim(...dir,40)
  }
  g.begin()
  for(let f=0;f<60*260&&g.mode==='play';f++){
    if(f===next){
      const plan=b?.active?battle():course()
      command=plan&&{plan,due:f+6,active:!!b?.active}
      next=f+10+Math.floor(input()*5)
    }
    // 点射时先松开，至少间隔 50ms 再推动射击杆。
    if(command?.due===f+3&&g.aimLock)g.off()
    if(command?.due===f&&command.active===!!b?.active&&g.canFight()&&!p.dash)act(command.plan)
    g.tick(1/60)
    if(b?.active){stageHits??=g.hits;bossLow=Math.min(bossLow,g.air)}
    else if(stageHits==null)routeLow=Math.min(routeLow,g.air)
  }
  assert.equal(g.revives,0)
  const reached=level===4?stageHits!=null:g.mode==='win',found=g.progress().found
  const time=level===4?g.approachTime:g.elapsed
  const all=reached&&found===3
  return {seed,mode:g.mode,point:i,found,routeHits:stageHits??g.hits,routeLow:Math.round(routeLow),
    bossHits:stageHits==null?null:g.hits-stageHits,bossLow:Math.round(bossLow),
    reached,all,timed:all&&time!=null&&time<=g.route.par+1e-8,route:reached?time:null,
    elapsed:+g.elapsed.toFixed(1),phase:b?.phase}
}
for(const [level,preview] of [[3,false],[4,false],[4,true]]){
  const runs=Array.from({length:count},(_,i)=>run(level,base+i,preview))
  if(process.env.TRACE)console.table(runs.map(r=>({...r,route:r.route?.toFixed(2)})))
  const n=fn=>runs.filter(fn).length
  function med(key){
    const x=runs.map(r=>r[key]).filter(v=>v!=null).sort((a,b)=>a-b)
    return x.length?+((x[(x.length-1)>>1]+x[x.length>>1])/2).toFixed(1):'—'
  }
  const line=[preview?'灯母单练':'1-'+(level+1),'种子',base,'至',base+count-1]
  if(!preview){
    line.push(level===4?'进塔':'送达',n(r=>r.reached),'全收集',n(r=>r.all),'限时全收集',n(r=>r.timed),
      '到达用时中位秒',med('route'),'途中受击中位数',med('routeHits'))
  }
  if(level===4)line.push('首领战受击中位数',med('bossHits'))
  line.push('零复活通关',n(r=>r.mode==='win'),'无伤',n(r=>r.mode==='win'&&!r.routeHits&&!r.bossHits))
  if(!preview)line.push('限时全收集并通关',n(r=>r.mode==='win'&&r.timed))
  console.log(...line)
}
