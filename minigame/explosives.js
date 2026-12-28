'use strict'
// 爆炸桶不阻挡游动，只有攻击才能点燃。引信和爆炸共用游戏时钟。
const radius=96,fuse=.32,cost=30
function createExplosives(s,{damage,hurt,effect,sound,blocked,visible}){
  function ignite(b,owner){
    if(b.gone||b.fuse)return
    b.owner=owner;b.fuse=fuse
    sound('fuse')
  }
  function strike(projectile,owner){
    if(s.boss?.active)return false
    for(const b of s.barrels){
      if(b.gone||b.fuse)continue
      const dx=b.x-projectile.x,dy=b.y-projectile.y,r=b.r+projectile.r
      if(dx*dx+dy*dy>r*r||!visible(b))continue
      ignite(b,owner)
      return true
    }
    return false
  }
  // 实体隔板与航道拐角能挡住冲击；只对范围内的目标检查遮挡。
  function reaches(src,target,range){
    const dx=target.x-src.x,dy=target.y-src.y,d2=dx*dx+dy*dy
    if(d2>range*range||!visible(target))return false
    const n=Math.ceil(Math.sqrt(d2)/5)
    for(let i=1;i<n;i++)if(blocked({x:src.x+dx*i/n,y:src.y+dy*i/n,r:1}))return false
    return true
  }
  function wave(src,range,owner){
    if(s.boss?.active)return
    for(const b of s.barrels)if(!b.gone&&!b.fuse&&reaches(src,b,range))ignite(b,owner)
  }
  function explode(b){
    b.gone=true;b.fuse=0
    effect('detonation',b.x,b.y,'#ff853f',.62,radius)
    // 敌我引爆的冲击相同。走常规击败和受伤流程，保留武器、气泡掉落和冲刺无敌。
    for(const e of s.enemies)if(e.hp>0&&reaches(b,e,radius))damage(e,e.hp,null,b.owner,b)
    if(reaches(b,s.p,radius))hurt(cost,b)
    wave(b,radius,b.owner)
  }
  function step(dt){
    if(s.boss?.active)return
    // 先统一走时再触发连锁，后续桶点燃的帧数与布点顺序无关。
    let due=false
    for(const b of s.barrels)if(!b.gone&&b.fuse>0){
      b.fuse-=dt
      if(b.fuse<=1e-7)due=true
    }
    if(!due)return
    // 先响爆破，再处理击败和受伤。同帧多桶共用一次冲击声，延后引爆的连锁仍逐次播放。
    sound('detonate')
    for(const b of s.barrels)if(!b.gone&&b.owner&&b.fuse<=1e-7)explode(b)
  }
  return {strike,wave,step}
}
module.exports={createExplosives,radius,fuse,cost}
