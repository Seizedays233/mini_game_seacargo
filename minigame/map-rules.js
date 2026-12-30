'use strict'
// 同一个点或区域只消费自己的随机序列，增删规则不改变水道走向。
const {guardGun}=require('./arsenal')
const {enemies}=require('./studio-stats')
const whole=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
const size=v=>v===undefined||whole(v,5,8)
const probability=v=>v===undefined||whole(v,0,100)
function validate(map,check){
 if(map.balance!==undefined){
   const v=map.balance
   check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,b])=>['oxygen','flank'].includes(k)&&typeof b==='boolean'),'自动布防开关无效')
 }
 for(const p of Object.values(map.objects||{}))if(p){
   check(probability(p.chance),'出现概率应为 0–100%')
   check(p.spread===undefined||whole(p.spread,0,500),'浮动范围应为 0–500')
   check(p.fixedGun===undefined||typeof p.fixedGun==='boolean','武器槽锁定设置无效')
   check(size(p.schoolSize),'每群应有 5–8 条雪鳞鱼')
 }
 if(map.zones===undefined)return
 const zones=map.zones
 check(zones&&typeof zones==='object'&&!Array.isArray(zones)&&Object.keys(zones).length<=32,'每关最多 32 个布防区')
 let total=0
 for(const [id,z] of Object.entries(zones)){
   check(/^zone-[a-zA-Z0-9_-]{1,60}$/.test(id)&&z&&typeof z==='object'&&
     Object.keys(z).every(k=>['x','y','w','h','chance','entries'].includes(k)),'布防区编号或属性无效')
   check([z.x,z.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=20000)&&[z.w,z.h].every(n=>whole(n,80,5000)),'布防区宽高应为 80–5000')
   check(probability(z.chance)&&Array.isArray(z.entries)&&z.entries.length>=1&&z.entries.length<=12,'每个区域应有 1–12 条生成规则，概率 0–100%')
   for(const p of z.entries){
     check(p&&['enemy','tank','gun','barrel'].includes(p.kind)&&Object.keys(p).every(k=>['kind','type','min','max','armed','gun','schoolSize'].includes(k)),'布防区仅支持敌人、氧气瓶、增益宝箱和炸药桶')
     const enemy=p.kind==='enemy',fish=enemy&&p.type===5
     check(enemy?whole(p.type,0,enemies.length-1):p.type===undefined,'区域敌人类型无效')
     check(whole(p.max,1,fish?4:20)&&whole(p.min,0,p.max),'生成数量下限不能超过上限，鱼群最多 4 群，其他物件最多 20 个')
     check(p.schoolSize===undefined||fish&&size(p.schoolSize),'鱼群数量无效')
     check(p.armed===undefined||enemy&&p.type!==6&&p.type<10&&probability(p.armed),'持枪比例无效')
     check(p.gun===undefined||p.kind==='gun'&&whole(p.gun,1,3),'补给枪位无效')
     total+=p.max*(fish?p.schoolSize||8:1)
   }
 }
 check(total<=160,'全关区域生成数量上限合计不能超过 160')
}
function stream(s,id){
 let n=s.rogue.seed^Math.imul(s.level+1,2654435761)
 for(let j=0;j<id.length;j++)n=Math.imul(n^id.charCodeAt(j),16777619)
 return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
function zonePoint(s,z,r,rand){
 const {sea}=s,boss=[2,4,7,9,13,17].includes(s.level)
 const anchor=sea?.designAt||sea?.at
 const avoid=s.level===5?anchor(4180):s.level===8?anchor(1170):null
 // 先在模板水域中取点，随原来的水道一同旋转和投影。狭小区域宁可少出也不堆叠。
 for(let n=0;n<96;n++){
   const x=195+z.x+z.w*(rand()-.5),y=s.startY+z.y+z.h*(rand()-.5),p={x,y}
   if(sea?!sea.water(x,y,r+5):Math.abs(x-195)>72||y>s.startY||y<s.endY)continue
   if(dist(p,s.home)<240||dist(p,s.goal)<(boss?760:180)||avoid&&dist(p,avoid)<300)continue
   if(s.walls.some(w=>w.axis?dist(w,p)<85:Math.hypot(Math.max(0,w.x-x,x-w.x-w.w),Math.max(0,w.y-y,y-w.y-w.h))<r+4))continue
   if(s.enemies.some(e=>dist(p,e)<r+e.r+18)||s.items.some(t=>dist(p,t)<r+35)||s.barrels.some(t=>dist(p,t)<r+36)||
     s.pumps.some(t=>dist(p,t)<r+56)||sea?.zones?.some(t=>dist(p,t)<r+48))continue
   return p
 }
}
function canRandomize(s){
 const guards=new Set(),groups=new Set()
 for(const o of s.items){
   if(o.guardId!=null)guards.add(o.guardId)
   if(o.hidden&&o.group>=0)groups.add(o.group)
 }
 return ({locked,fixedKind,kind,o})=>!locked&&!fixedKind&&!o.hidden&&['enemy','gun','tank','barrel'].includes(kind)&&
   !(kind==='enemy'&&(guards.has(o.id)||groups.has(o.group)||o.type===7))
}
function roll(s,map,all,ch){
 if(!map)return
 const eligible=canRandomize(s)
 for(const entry of all){
   const {id,o,kind,group,locked}=entry,v=map.objects?.[id]
   if(!v||locked||entry.fixedKind||!['enemy','gun','tank','barrel'].includes(kind))continue
   if(v.fixedGun)o.fixedGun=true
   if(!eligible(entry))continue
   const rand=stream(s,id)
   if(v.chance!=null&&rand()*100>=v.chance){
     const i=group.indexOf(o)
     if(i>=0)group.splice(i,1)
     continue
   }
   if(v.spread!=null){
     o.spread=v.spread
     if(v.spread>0&&(kind==='enemy'||kind==='barrel')){
       const d=(rand()*2-1)*v.spread
       if(s.sea){
         const {edge,u}=s.sea.locate(o),off=(o.y-edge.a.y)*edge.ux-(o.x-edge.a.x)*edge.uy
         const pos=ch.pos(edge,Math.max(18,Math.min(edge.len-18,u+d)),off)
         o.x=pos.x;o.y=pos.y
       }else o.y=Math.min(s.startY-200,Math.max(s.endY+200,o.y+d))
       if(kind==='enemy'){o.ox=o.x;o.oy=o.y}
     }
   }
   if(kind==='tank')o.placedTank=true
 }
 let next=3000
 for(const [id,z] of Object.entries(map.zones||{})){
   if(stream(s,id)()*100>=(z.chance??100))continue
   z.entries.forEach((row,j)=>{
     const rand=stream(s,id+'/'+j),count=row.min+Math.floor(rand()*(row.max-row.min+1))
     for(let i=0;i<count;i++){
       const {kind,type}=row,unit=enemies[type]
       const p=zonePoint(s,z,unit?.r??(kind==='barrel'?14:10),rand)
       if(!p){
         ;(s.mapNotices??=[]).push(id+' 第 '+(j+1)+' 条规则只放下 '+i+' / '+count+'，请扩大水域或减少数量')
         break
       }
       const edge=s.sea?.locate(p).edge
       const item={...p,areaId:id,inCut:edge?.kind==='cut',spread:0}
       if(kind==='enemy'){
         const gun=rand()*100<(row.armed||0)?guardGun(s,1+Math.floor(rand()*3)):null
         Object.assign(item,{type,id:next++,ox:p.x,oy:p.y,r:unit.r,hp:unit.hp,max:unit.hp,elite:type===1||type>=10,angle:edge?edge.angle+Math.PI:Math.PI/2,
           gun,group:-1,state:'patrol',phase:0,wait:0,freeze:0,flash:0})
         if(type===5)item.schoolSize=row.schoolSize??5+Math.floor(rand()*4)
         s.enemies.push(item)
       }else if(kind==='barrel')s.barrels.push({...item,r:14})
       else s.items.push({...item,kind,hidden:false,group:-1,gun:kind==='gun'?row.gun||1:0,fixedGun:!!row.gun,placedTank:true})
     }
   })
 }
}
module.exports={validate,roll,canRandomize}
