'use strict'
// 只替换关卡和输入。开火、命中、装填、进阶特效和暴击均交给原游戏处理。
const createDive=require('./core')
const arsenal=require('./arsenal')
const {counts,perks}=require('./rogue-catalog')
const {enemies,weapons}=require('./studio-stats')
const dt=1/60,width=720,height=432
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const slots=arsenal.weapons.map((_,i)=>i)

// 密集铺靶时，一枚穿甲弹可能连续请求上千次电弧。只在用到电弧时按空间对半分组。
function partition(group){
 let left=width,right=0,top=height,bottom=0
 for(const e of group){
   left=Math.min(left,e.x);right=Math.max(right,e.x)
   top=Math.min(top,e.y);bottom=Math.max(bottom,e.y)
 }
 const same=left===right&&top===bottom
 if(group.length<=16||same)return {group,same}
 const axis=right-left>=bottom-top?'x':'y'
 group.sort((a,b)=>a[axis]-b[axis])
 const mid=group.length>>1
 return {axis,pivot:group[mid][axis],a:partition(group.slice(0,mid)),b:partition(group.slice(mid))}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// 原算法每跳对剩余目标再做一次稳定排序，等距时沿用前一跳的顺序，最后才比较布靶顺序。
function earlier(a,b,path){
 for(let i=path.length-2;i>=0;i--){
   const d=distance(a,path[i])-distance(b,path[i])
   if(d)return d<0
 }
 return a.order<b.order
}
function nearest(tree,path,reach){
 const source=path[path.length-1]
 let best=null,limit=reach
 function visit(node){
   if(node.group){
     for(const e of node.group){
       if(e.hp<=0||path.includes(e))continue
       const d=distance(e,source)
       if(d<limit||d===limit&&(!best||earlier(e,best,path))){best=e;limit=d}
       if(node.same)break
     }
   }else{
     const delta=source[node.axis]-node.pivot
     visit(delta<0?node.a:node.b)
     if(Math.abs(delta)<=limit)visit(delta<0?node.b:node.a)
   }
 }
 visit(tree)
 return best
}

module.exports=function createEngine(sound){
 const s=createDive({read:()=>null,write:()=>{},rogueStart:{level:0,mode:'stage'},
   sound:key=>{if(key!=='start')sound?.(key)}})
 Object.assign(s,{mode:'ready',boss:null,lure:null,exploration:null,lesson:'',catchup:false,
   items:[],enemies:[],barrels:[],walls:[],pumps:[],shots:[],effects:[],
   home:{x:165,y:2000,ux:0,uy:-1},goal:{x:165,y:-2000,ux:0,uy:1},
   sea:{water:(x,y,r)=>x>=r&&x<=width-r&&y>=r&&y<=height-r,locate:()=>({d:0,remain:2000})}})
 Object.assign(s.dock,{open:1,photoIntro:-1,aboard:false,call:null})
 Object.assign(s.p,{x:165,y:216,face:0,angle:0})
 s.gear={...s.gear,drain:0}
 s.begin()
 // 独立靶场每把枪固定一个枪位，可以连续跨章换枪。每次试射都不触发选卡。
 arsenal.assign(s,slots.slice())
 s.owned=slots.map(()=>true)
 s.reserveAmmo=slots.map(()=>Infinity)
 const run=s.rogue
 run.cap=0
 let mortal=false,serial=0,hits=0,targets=0,frame=0,lastSecond=0
 const history=new Float64Array(60)
 let tree=null
 s.arcTargets=(source,jumps,reach)=>{
   const list=s.enemies
   // 预选路径只适用于靶场无墙矩形。若场地有遮挡，原算法需要逐个验证视线。
   if(list.length<96||s.walls.length)return list.filter(e=>e!==source&&e.hp>0)
   if(!tree){
     for(let i=0;i<list.length;i++){
       const e=list[i]
       e.order=i;e.indexX=e.x;e.indexY=e.y
     }
     tree=partition(list.slice())
   }
   const path=[source]
   for(let i=0;i<jumps;i++){
     const e=nearest(tree,path,reach)
     if(!e)break
     path.push(e)
   }
   return path.slice(1)
 }

 // 用靶子自身的扣血记录命中，包含同帧穿透、余震和多跳电弧，不依赖飘字数量。
 class Target{
   constructor(type,x,y){
     this.id=++serial
     this.plain=type===-1
     this.type=this.plain?0:type
     this.r=this.plain?14:enemies[type].r
     this.x=clamp(x,this.r,width-this.r)
     this.y=clamp(y,this.r,height-this.r)
     this.group=-1
     this.training=true
     this.totalDamage=0
     this.spawn()
   }
   get hp(){return this.life}
   get max(){return mortal?enemies[this.type].hp:this.life}
   set hp(value){
     const amount=this.life-value
     this.life=value
     if(amount<=0)return
     if(!this.totalDamage)targets++
     this.totalDamage+=amount
     hits++
     if(!value)this.respawn=1.5
   }
   spawn(){
     // 无敌靶保持满条，仍需留出真实的生命差供引擎判定有效命中、派生子弹。
     this.life=mortal?enemies[this.type].hp:1e12
     this.respawn=0
     this.angle=Math.PI
     this.state=this.type===6?'spit':'patrol'
     this.wait=this.type===6?.5:1
     this.phase=this.freeze=this.flash=this.blockGlow=this.comboLeft=this.chain=0
     this.parcel=this.stampsByGun=this.deliveryId=null
     this.powerFraction=this.rifleFraction=this.pierceFraction=this.sonicFraction=0
     this.scatterFraction=this.chargedFraction=this.discFraction=0
   }
 }
 function add(type,x,y){
   if(!Number.isInteger(type)||type< -1||type>=enemies.length||!Number.isFinite(x)||!Number.isFinite(y))throw Error('靶型或坐标无效')
   const target=new Target(type,x,y)
   tree=null
   s.enemies.push(target)
   return target
 }
 function remove(target){
   const i=s.enemies.indexOf(target)
   if(i>=0){tree=null;s.enemies.splice(i,1)}
 }
 function clear(){tree=null;s.enemies.length=0}

 function equip(id,builds,params={},links){
   if(!slots.includes(id))throw Error('未知武器')
   const previous=s.weapon
   run.weaponLevels=links?.levels.slice()||[]
   run.linkSlots=links?.slots.slice()||[]
   s.off()
   for(const k of slots){
     const g=builds[k],before=run.guns[k]
     const changed=before.stars!==g.stars||before.perks.join()!==g.perks.join()||before.evos.join()!==g.evos.join()
     run.guns[k]={stars:g.stars,perks:g.perks.slice(),evos:g.evos.slice()}
     // 对应 rogue.stats()。实战配装只有四个槽位，靶场将其扩展到七个。
     const n=counts(g),extra=k?Math.max(1,Math.round(arsenal.capacity[k]/4)):4
     s.capacity[k]=arsenal.capacity[k]+n[2]*extra
     s.cadence[k]=arsenal.cadence[k]/(1+n[1]*perks[1][2]/100)
     // 各枪按自己的换弹时间计算，试验场的临时覆盖与关内强化叠加。
     const base=weapons[k].reload,seconds=params['lab.'+k+'.reload']??base
     run.reloadSpeed[k]=(1+n[3]*perks[3][2]/100)*(base/seconds)
     if(changed){
       s.ammo[k]=s.capacity[k]
       s.shotCounts[k]=s.cd[k]=0
       if(run.nextShot)run.nextShot[k]=undefined
       if(k===previous)s.reload=s.reloadSpan=0
       if(k===1)run.rifleAt=run.rifleStreak=undefined
       if(k===5)s.charge=arsenal.chargeTime
     }
   }
   if(previous!==id){
     s.weapon=id
     s.reload=s.reloadSpan=0
     if(!s.ammo[id])s.reloadGun()
   }
 }
 function reset(){
   s.controlsOff()
   Object.assign(s,{air:100,damageDealt:0,fired:0,kills:0,criticals:0,flash:0,reload:0,reloadSpan:0,
     ammo:s.capacity.slice(),cd:slots.map(()=>0),shotCounts:slots.map(()=>0),charge:arsenal.chargeTime,
     effects:[],items:[],hitNumbers:[],shots:[],hitSound:0,critSound:0})
   Object.assign(s.p,{dash:0,boost:0,shield:0,deflect:0})
   Object.assign(run,{lastFired:null,dashReady:false,rifleAt:null,rifleStreak:0,nextShot:[],recovery:0,combat:0})
   history.fill(0)
   hits=targets=frame=lastSecond=0
   for(const e of s.enemies){e.totalDamage=0;e.spawn()}
 }
 function setMortal(active){
   if(mortal===!!active)return
   mortal=!!active
   reset()
 }
 function step(){
   // 游戏内核只递减前四个槽位的冷却，补齐其余三个，按相同的固定帧长计时。
   for(let k=4;k<slots.length;k++)s.cd[k]=Math.max(0,s.cd[k]-dt-1e-10)
   const field=s.enemies
   for(let i=0;i<field.length;i++){
     const e=field[i]
     // 靶位、布置顺序变化时才需要重建；击倒和重生由查询时实时检查生命值。
     if(tree&&(e.order!==i||e.indexX!==e.x||e.indexY!==e.y))tree=null
     if(e.respawn>0&&(e.respawn-=dt)<1e-8)e.spawn()
     if(e.freeze)e.freeze=Math.max(0,e.freeze-dt)
     if(e.blockGlow)e.blockGlow=Math.max(0,e.blockGlow-dt)
   }
   // 仅在场上有战利品时留一点氧气余量，使环刃可捎回并真正拾取气泡。
   if(s.items.length)s.air=99
   s.tick(dt)
   s.air=100
   // 密集靶阵的多段连爆会让同一个位置留存成千上万颗火花。只合并视觉反馈，
   // 不裁剪靶子、子弹、命中次数或伤害。枪口特效与弹道尾迹始终保留。
   if(s.effects.length>600){
     const seen=new Set()
     let sparks=0,others=0
     s.effects=s.effects.reverse().filter(f=>{
       if(f.type==='scatterBurst'||f.type==='pellet')return true
       const spark=f.type==='strike'||f.type==='spark'
       if(spark?sparks>=320:others>=160)return false
       const key=f.type+':'+Math.round(f.x/8)+','+Math.round(f.y/8)
       if(seen.has(key))return false
       seen.add(key)
       if(spark)sparks++;else others++
       return true
     }).reverse()
   }
   // 正式关卡会移除击败的敌人，靶场保留对象和坐标至下一次重生。
   s.enemies=field
   if(s.items.length)s.items=s.items.filter(a=>!a.gone&&a.age<15)
   lastSecond=history[frame]
   history[frame]=s.damageDealt
   frame=(frame+1)%history.length
 }
 function metrics(){
   return {damage:s.damageDealt,hits,dps:s.damageDealt-lastSecond,targets,shots:s.fired}
 }
 function aim(dx,dy,fire){
   if(!dx&&!dy){if(!fire)s.off();return}
   s.aim(dx,dy,fire?42:12)
   if(!s.mx&&!s.my&&!s.p.dash)s.p.face=s.p.angle
 }
 function dash(){s.dash();s.air=100}
 reset()
 return {s,equip,add,remove,clear,reset,step,metrics,move:s.move,aim,stop:s.off,reload:s.reloadGun,dash,setMortal}
}
