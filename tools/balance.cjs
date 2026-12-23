'use strict'
const assert=require('node:assert/strict'),create=require('../minigame/core')
const {base}=require('../minigame/channels')
// 仅用于回放测试。正常游戏由引擎在每次起手时独立抽取技能。
function seeded(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const battleFrames=300*60 // 失误频繁、耗尽特殊弹药后给铆钉枪留出装填时间。
// 需要在水道中设置起点的独立试验，先正常经过停靠与出舱。
function startDive(g){
 g.begin()
 for(let i=0;i<180&&g.dock.aboard;i++)g.tick(1/60)
 assert(!g.dock.aboard,'潜艇未完成出舱')
}
function path(g,alt=false,rooms=false){
 if(!g.sea)return [g.goal]
 const {main,cuts,branches}=g.sea,r=[]
 let n=0
 while(n<main.length){
   const a=main[n].a
   const branch=rooms&&branches.find(b=>a===b.a)
   if(branch){
     r.push(...branch.via)
     if(branch.loop){r.push(branch.b);n=main.findIndex(j=>j.b===branch.b)+1;continue}
     r.push(...branch.via.slice(0,-1).reverse(),a)
   }
   const e=(alt&&cuts.find((e,i)=>e.a===a&&(alt===true||i+1===alt)))||main[n]
   if(rooms&&e.kind==='main'){
     for(const k of g.relics)if(k.d>a.d&&k.d<=e.b.d){
       const on=g.sea.at(k.d)
       r.push(on,k,on)
     }
   }
   if(e.kind==='cut')r.push(...e.via)
   r.push(e.b);n=main.findIndex(j=>j.b===e.b)+1
 }
 return r
}
// 每五次开火有一次瞄偏，手动点射、切枪，按实际碰撞走完主路、支路和捷径。
function drive(g,target,dodge=true){
 const p=g.p
 if(g.mode==='weapon')g.understood()
 const boss=g.boss
 if(g.lure?.stage==='strike'||g.lure?.stage==='leave'){
   if(g.lure.stage==='strike'&&g.lure.age>.48&&g.lure.dodgeAt==null)g.dash()
   return g.tick(1/60)
 }
 if(boss?.state==='ambush'){
   g.move(g.lure.x-p.x,g.lure.y-p.y)
   return g.tick(1/60)
 }
 const dist=o=>Math.hypot(o.x-p.x,o.y-p.y)
 const nearest=list=>list.sort((a,b)=>dist(a)-dist(b))[0]
 const useful=o=>o.kind==='gun'&&o.dropped&&!o.gone&&!o.hidden&&
   (o.gun!==0||!g.weapon)&&g.capacity[o.gun]-g.ammo[o.gun]>=[6,20,2,2][o.gun]
 if(boss&&boss.active){
   if(!g.canFight()||p.dash)return g.tick(1/60)
   const short=g.ammo[1]<40&&g.ammo[2]<3
   // 每 1/6 秒调整一次走位，在场地下半部或上半部横游，看到袭来的钳击和落雷就让开。
   if(Math.round(boss.time*60)%10===0||!g.mx&&!g.my){
     const {cx,cy,dir,halfX,halfY}=boss,dx=p.x-cx
     let side=dx>halfX-50?-1:dx<50-halfX?1:Math.sign(g.mx)||1
     let x=cx+side*(halfX-30),y=cy-dir*92
     const air=g.air<91&&nearest(g.items.filter(o=>o.reinforcement&&o.kind==='bubble'&&!o.gone))
     const gun=nearest(g.items.filter(useful))
     const drop=air&&(g.air<50||!short)?air:gun||air
     if(drop&&dist(drop)>85){x=drop.x;y=drop.y}
     for(const h of boss.clawTargets.length?boss.clawTargets:boss.laneTargets.length?boss.laneTargets:boss.hazards){
       if(h.kind==='lane'&&Math.abs(p.x-h.x)<h.w/2+p.r+12){
         side=Math.abs(h.x-cx)+h.w/2+2*p.r>=halfX?Math.sign(cx-h.x):Math.sign(p.x-h.x)||side
         x=p.x+side*100;y=p.y
       }
       if(h.kind==='blast'&&dist(h)<h.r+p.r+12){
         if(Math.abs(dx)<halfX-80)side=Math.sign(p.x-h.x)||side
         x=p.x+side*100;y=p.y
       }
     }
     g.move(x-p.x,y-p.y)
     // 只在实弹逼近且前方有冲刺空间时按冲刺，保留转向间隙和冷却。
     if(!g.immunity()&&!p.boost&&g.air>10&&Math.abs(dx+g.mx*110)<halfX-15&&Math.abs(p.y-cy+g.my*110)<halfY-15&&
       boss.bolts.some(a=>Math.hypot(a.x+a.vx*.18-p.x,a.y+a.vy*.18-p.y)<a.r+p.r+7))g.dash()
   }
   if(!p.dash){
     const guards=g.enemies.filter(e=>e.reinforcement&&e.hp>0)
     const mob=nearest(guards)
     const armed=short&&guards.find(e=>e.gun!=null)
     // 先解决贴身威胁，弹药短缺时主动找持枪守卫补给。
     const e=mob&&dist(mob)<75?mob:armed||(mob&&(dist(mob)<135||g.air<75)?mob:boss)
     // 穿甲弹集中打首领，步枪打近身小兵。特殊弹耗尽后由铆钉枪自动装填。
     const k=e===boss&&g.ammo[2]?2:g.ammo[1]?1:g.ammo[3]?3:g.ammo[2]?2:0
     if(k!==g.weapon){g.off();g.choose(k)}
     if(g.aimLock)g.off()
     const x=e.x-p.x,y=e.y-p.y
     if(g.fired%5===2)g.aim(.8*x-.6*y,.6*x+.8*y,40)
     else g.aim(x,y,40)
   }
   return g.tick(1/60)
 }
 const b=g.nearNet()
 // 航道只捡顺路的掉落，不折回岔路或绕过拦网。
 const dx=target.x-p.x,dy=target.y-p.y,len=Math.hypot(dx,dy)
 if(g.level&&!b&&!p.dash&&len>66){
   const gun=nearest(g.items.filter(o=>{
     if(!useful(o)||!g.visible(o))return false
     const d=dist(o),ahead=((o.x-p.x)*dx+(o.y-p.y)*dy)/len
     return d>46&&d<130&&ahead>d*.78&&ahead<len
   }))
   // 横流和躲弹会把潜水员带到补给边缘，缺氧时主动向前方的瓶子靠近。
   const tank=g.level>=5&&g.air<85&&nearest(g.items.filter(o=>{
     if(o.kind!=='tank'||o.hidden||o.gone||!g.visible(o))return false
     const d=dist(o),ahead=((o.x-p.x)*dx+(o.y-p.y)*dy)/len
     return d>32&&d<135&&ahead>d*.65&&ahead<len
   }))
   if(tank||gun)target=tank||gun
 }
 g.move(target.x-p.x,target.y-p.y)
 if(b&&!p.boost&&(b.x-p.x)*g.mx+(b.y-p.y)*g.my>0)g.dash()
 // 只根据已经飞出的子弹侧移，让出弹道后沿原路前进。可关闭闪避，对照直游受击。
 if(dodge&&!b&&!g.immunity()&&len>10){
   for(const a of g.darts){
     const x=p.x-a.x,y=p.y-a.y,v=a.v||(a.burst?200:178)
     const vx=Math.cos(a.a)*v-96*g.mx,vy=Math.sin(a.a)*v-96*g.my
     const t=(x*vx+y*vy)/(vx*vx+vy*vy)
     if(t<=0||t>.42||Math.hypot(x-vx*t,y-vy*t)>p.r+a.r+4)continue
     const sign=x*vy-y*vx>0?1:-1
     g.move(.5*g.mx+sign*vy/v,.5*g.my-sign*vx/v)
     break
   }
 }
 if(!p.dash){
   if(g.pickupTime>2.9&&g.lastGun>0&&g.lastGun!==g.weapon&&g.ammo[g.lastGun]){g.off();g.choose(g.lastGun)}
   const e=nearest(g.enemies.concat(g.pumps.filter(m=>!m.rest)).filter(a=>
     (a.type!==6||a.state==='inhale'||a.state==='spit')&&
     (a.x-p.x)*g.mx+(a.y-p.y)*g.my>-68&&dist(a)<235&&g.visible(a)))
   if(e){
     if(!g.weapon){
       const k=g.ammo[1]?1:g.ammo[2]?2:g.ammo[3]?3:0
       if(k){g.off();g.choose(k)}
     }
     if(g.aimLock)g.off()
     if(g.fired%5===2)g.aim(.7,.3,40)
     else g.aim(e.x-p.x,e.y-p.y,40)
   }else g.off()
 }
 g.tick(1/60)
}
function go(level,alt,rooms){
 const st={'harbor-v1-open':4,'harbor-v1-guide':'off'}
 const g=create({read:k=>st[k],write:(k,v)=>st[k]=v,random:seeded(42)});g.reset(level)
 const log=[],seen=new Set(),phases=new Set()
 const boxes=new Set(g.items.filter(o=>o.kind==='gun'&&!o.dropped))
 let lo=100,travel=0,battle=0,bossHits=0,bossDrops=0,bossGuns=0
 for(const a of [...g.items,...g.enemies])assert(base(g,a.x,a.y,a.r||8),'invalid spawn '+JSON.stringify([a.kind||a.type,a.x,a.y]))
 for(const pt of path(g,alt,rooms)){
   let j=0
   while((g.boss?.active||Math.hypot(pt.x-g.p.x,pt.y-g.p.y)>2)&&!['lost','win'].includes(g.mode)){
     const fighting=g.boss?.active,{x,y}=g.p,{hits,bubbles,salvaged}=g
     if(fighting){
       battle++
       if(g.boss.state==='fight')phases.add(g.boss.phase)
     }else j++
     if(battle>battleFrames||j>1500)throw Error('stuck in '+level+' near '+JSON.stringify([g.p,pt,g.nav().d,g.mode,g.boss?.state]))
     drive(g,rooms&&g.boss?.state==='dead'&&g.boss.mailDrop||pt)
     if(fighting){bossHits+=g.hits-hits;bossDrops+=g.bubbles-bubbles;bossGuns+=g.salvaged-salvaged}
     travel+=Math.hypot(g.p.x-x,g.p.y-y)
     if(g.mode==='weapon'){assert(!seen.has(g.lastGun));seen.add(g.lastGun)}
     // 仅固定枪箱触发 43 米弹量检查，守卫掉落另计。
     for(const box of boxes)if(box.gone){boxes.delete(box);log.push({k:box.gun,d:travel})}
     for(const u of log)if(u.ammo==null&&travel-u.d>=430)u.ammo=g.ammo[u.k]
     if(g.mode!=='win')lo=Math.min(g.air,lo)
   }
   if(['lost','win'].includes(g.mode))break
 }
 const stats=battle?['boss',g.boss.state,'incl. scenes',(battle/60).toFixed(1)+'s','hits',bossHits,'bubbles',bossDrops,'salvaged',bossGuns]:[]
 console.log(level+1,alt?'shortcut':rooms?'room':'main',g.mode,g.elapsed.toFixed(1),'low',lo.toFixed(1),'hits',g.hits,'kills',g.kills,'nets',g.nets,'bubbles',g.bubbles,'tanks',g.tanks,'salvaged',g.salvaged,'box ammo',log.map(u=>[u.k,u.ammo]),...stats)
 assert.equal(g.mode,'win')
 if(level===2||level===4){
   assert.deepEqual([...phases],level===4?[1,2,3]:[1,2],'skipped boss phase')
   assert.equal(g.boss.state,'dead')
 }
 if(!alt&&!rooms&&level>=3){
   const seconds=g.route.parAtBoss?g.approachTime:g.elapsed
   assert(seconds>0&&seconds<=g.route.par, '主路超过限时目标 '+seconds)
 }
 assert.equal(g.air,100)
 assert(log.length>0&&log.every(u=>u.ammo>0))
 if(level&&!alt)assert.equal(g.nets,0)
 if(alt)assert.equal(g.nets,alt===true?g.sea.cuts.length:1)
 if(rooms||!level){
   assert.equal(g.progress().found,g.progress().total)
   const read=create({read:k=>st[k],write(){}});read.reset(level)
   assert(read.relics.every(k=>k.gone))
   assert.equal(read.progress().found,g.progress().total)
 }
 return g.elapsed
}
if(require.main===module){
 for(let i=0;i<5;i++){
   const t=go(i,false,false)
   if(i){
     go(i,false,true);assert(go(i,true,false)<t)
     if(i>=3)for(let k=1;k<=i-1;k++)assert(go(i,k,false)<t)
   }
 }
}
module.exports={drive,path,battleFrames,startDive,seeded}
