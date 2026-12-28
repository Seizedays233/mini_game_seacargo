'use strict'
// 独立的战斗实例。只借用当前配装和操控布局，不读写航程、账号、图鉴或奖励。
const createDive=require('./core')
const arsenal=require('./arsenal')
const shop=require('./workshop')
const {plugins}=require('./studio-stats')
const lowAir=Math.max(.5,plugins.lastAt-1)

function createRange(env,snapshot,mode=0){
 const chamber={mode,originLevel:snapshot.level,low:false,reset,setLow,target}
 const s=createDive({
   chamber,desktop:env.desktop,random:env.random,sound:env.sound,
   read:()=>null,write:()=>true,
   bossPreview:3,rogueStart:{level:2,mode:'stage'}
 })
 if(env.readLayout)s.readLayout=env.readLayout
 if(env.saveLayout)s.saveLayout=env.saveLayout
 const tick=s.tick,choose=s.choose
 const preset=JSON.parse(JSON.stringify(snapshot))
 let serial,formation,until,nextBoss,carry
 const damage=[]

 function setLow(on){
   chamber.low=!!on&&s.gear.mods.includes('last')
   s.air=chamber.low?lowAir:100
 }
 function reset(kind=chamber.mode){
   const weapon=serial==null?preset.weapon:s.weapon
   if(serial!=null)s.reset(2,false,false,'ready','stage')
   const b=s.boss,{cx,cy,halfX,halfY}=b
   Object.assign(chamber,{mode:kind,cx,cy,dps:0,wave:1})
   // 只保留首领房的碰撞尺寸。四种模式共用墙面，反弹、回旋和冲刺都有同一边界。
   b.route={items:[],enemies:[]}
   chamber.room=kind===3?b:{cx,cy,halfX,halfY,dir:b.dir,active:true,gate:1,doorTime:2}
   nextBoss=kind===3?JSON.stringify(b):null
   if(kind!==3)s.boss=null
   s.sea.water=(x,y,r=0)=>Math.abs(x-cx)<=halfX-r&&Math.abs(y-cy)<=halfY-r
   s.goal={...s.goal,y:cy-3000}
   Object.assign(s,{
     mode:'play',guide:false,catchup:false,lesson:'',protected:false,exploration:null,crabMail:true,
     gatePlugin:false,pluginPickup:null,items:[],enemies:[],walls:[],pumps:[],barrels:[],relics:[],
     gear:shop.gear(preset),weapon,charge:arsenal.chargeTime
   })
   s.dock.open=1
   s.p.y=cy+76
   arsenal.assign(s,preset.slots.slice())
   const guns=preset.guns.map(g=>({stars:g.stars,perks:g.perks.slice(),evos:g.evos.slice()}))
   const level=guns.reduce((n,g)=>n+g.stars,0)
   Object.assign(s.rogue,{guns,weaponLevels:shop.groups[0].slots.map(i=>preset.levels[i]),
     level,base:level,cap:level,free:0})
   chamber.stats()
   s.owned.fill(true)
   s.ammo=s.capacity.slice()
   s.reserveAmmo.fill(Infinity)
   setLow(chamber.low)
   carry=guns[6].evos.includes(2)
   damage.length=0
   serial=0;formation=[];until=0
   if(kind===0){
     const dummy=add(1,cx,cy-78,true)
     dummy.hp=dummy.max=1e9
     dummy.dummy=true
   }else if(kind===1){
     for(let row=0;row<4;row++){
       const n=row%2?5:6
       for(let i=0;i<n;i++){
         const x=cx+(i-(n-1)/2)*49,y=cy-136+row*44
         formation.push({x,y,e:add(5,x,y,true),delay:0})
       }
     }
   }else if(kind===2)wave()
 }
 function add(type,x,y,training){
   const [,hp,r]=s.units[type],id=++serial
   const e={id,type,x,y,ox:x,oy:y,r,hp,max:hp,training,group:-1,reinforcement:!training,
     state:'rest',wait:.28,freeze:0,flash:0,phase:id*.71,angle:Math.atan2(s.p.y-y,s.p.x-x)}
   s.enemies.push(e)
   return e
 }
 function wave(){
   // 交替从上下、左右进场。在玩家另一侧刷新，避免在脚下生成一团敌人。
   const {cx,cy,wave}=chamber
   const vertical=wave%2===1
   const side=vertical?(s.p.y>=cy?-1:1):(s.p.x>=cx?-1:1)
   for(let i=-3;i<=3;i++){
     const x=vertical?cx+i*46:cx+side*144,y=vertical?cy+side*153:cy+i*48
     const type=[0,3,5,1,0,4,2][(i+wave+2)%7]
     add(type,x,y,false)
   }
   until=2.5
 }
 function target(){
   if(s.boss)return s.boss.hp>0?s.boss:null
   let best=null,dist=Infinity
   for(const e of s.enemies){
     const d=(s.p.x-e.x)**2+(s.p.y-e.y)**2
     if(e.hp>0&&d<dist){dist=d;best=e}
   }
   return best
 }
 function step(dt){
   tick(dt)
   // 伤害使用实际扣血。按模拟时间统计过去一秒，不受慢放速度影响。
   if(s.damageDealt!==(damage.length?damage[damage.length-1].total:0)){
     damage.push({at:s.clock,total:s.damageDealt})
   }
   while(damage.length>1&&damage[1].at<=s.clock-1)damage.shift()
   chamber.dps=s.damageDealt-(damage.length&&damage[0].at<=s.clock-1?damage[0].total:0)
   // 只有环刃拾取进阶需要可携带的短时补给，不把它们兑换成资源。
   if(carry)s.items=s.items.filter(a=>!a.gone&&(a.age+=dt)<2.3)
   else s.items.length=0
   if(chamber.mode===1){
     for(const slot of formation){
       if(slot.e.hp>0)continue
       if(!slot.delay)slot.delay=.48
       if((slot.delay-=dt)<=0){
         slot.e=add(5,slot.x,slot.y,true)
         slot.delay=0
       }
     }
   }else if(chamber.mode===2){
     until-=dt
     if(!s.enemies.length||until<=0&&s.enemies.length<=10){chamber.wave++;wave()}
   }else if(s.boss?.state==='dead'){
     chamber.wave++
     chamber.room=s.boss=JSON.parse(nextBoss)
     s.noticeTime=0;s.p.inv=0
   }
   if(chamber.low)s.air=lowAir
 }
 s.tick=step
 s.choose=k=>{s.off();s.right=null;choose(k)}
 s.pause=s.controlsOff
 s.rogueInput=()=>false
 reset(mode)
 return s
}
module.exports=createRange
