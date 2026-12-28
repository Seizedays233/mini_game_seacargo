'use strict'
// 只在 project() 创建的独立内核里运行。没有设备、文件、联网、登录或正式存档入口。
const list=(count,limit,x)=>Array.isArray(x)&&x.length===count&&
 Array.from(x).every(n=>Number.isInteger(n)&&n>=0&&n<=limit)
const expand=layers=>layers.flatMap((n,i)=>Array(n).fill(i))
const round=n=>Math.round(n*100)/100
// 原有两处靶点都在裸环刃的射程内。新增三处靶点分别试验 1、2、3 层远投。
const distances=id=>id===6?[60,180,220,270,310]:[60,180]
function sample(use,{id,perks,ranks,values,condition='normal',distance=60}={}){
 const catalog=use('./rogue-catalog')
 const {far,farPerk,perksFor}=catalog
 if(!Number.isInteger(id)||id<0||id>6||
   !(list(perksFor(id).length,3,perks)||id===6&&list(8,3,perks))||
   !(list(6,3,ranks)||id===6&&list(7,3,ranks))||(perks[farPerk]||0)+(ranks[far]||0)>3||
   !Array.isArray(values)||values.length!==perks.length||!Array.from(values).every((n,i)=>
     Number.isFinite(n)&&n>=0&&n<=300&&(i!==2||Number.isInteger(n)&&n<=100))||
   !['normal','dash','swap','both'].includes(condition)||!distances(id).includes(distance))
   throw Error('请检查靶场参数、强化层数和目标距离')
 const create=use('./core'),arsenal=use('./arsenal')
 const base=use('./studio-stats').weapons
 const magazine=base[id].ammo+perks[2]*values[2]
 const rate=(1+perks[1]*values[1]/100)/base[id].interval
 const reload=base[id].reload/(1+perks[3]*values[3]/100)
 const slot=id?1:0
 function run(n){
   const s=create({read:()=>null,write:()=>{},random:()=>.5,rogueStart:{level:0,mode:'stage'}})
   const target={id:0,x:195,y:-distance,r:14,type:0,group:-1,training:true,hp:1e12,max:1e12,
     phase:0,angle:0,wait:0,state:'patrol',freeze:0,flash:0}
   // 不使用关卡几何、外部补给或敌人。靶子始终在正前方，不会移动或被击败。
   Object.assign(s,{mode:'ready',lesson:'',catchup:false,boss:null,lure:null,exploration:null,
     sea:{water:()=>true,locate:()=>({d:0,remain:2000})},enemies:[target],items:[],
     barrels:[],walls:[],pumps:[],shots:[],weapon:slot,charge:id===5?base[5].chargeTime:0,
     home:{x:195,y:2000,ux:0,uy:-1},goal:{x:195,y:-2000,ux:0,uy:1}})
   Object.assign(s.dock,{aboard:false,call:null,open:1,photoIntro:-1})
   Object.assign(s.p,{x:195,y:0,angle:-Math.PI/2,face:-Math.PI/2})
   s.gear={...s.gear,combo:0,drain:0}
   const slots=id>3?[4,5,6]:[1,2,3]
   arsenal.assign(s,id?[0,id,...slots.filter(i=>i!==id)]:[0,...slots])
   s.capacity[slot]=magazine;s.cadence[slot]=1/rate;s.ammo[slot]=magazine
   s.owned[slot]=true;s.reserveAmmo[slot]=id?magazine:0
   s.rogue.reloadSpeed[slot]=base[id].reload/reload
   s.rogue.guns[id]={stars:perks.reduce((a,b)=>a+b,0),perks:expand(perks),evos:expand(ranks)}
   if(condition==='swap'||condition==='both')s.rogue.lastFired=id?0:1
   if(condition==='dash'||condition==='both')s.rogue.dashReady=true
   s.begin()
   s.aim(0,-1,42)
   const outbound=id===6?s.shots[0].len:null
   // 按住扳机，最后一枪后等全部余震和环刃结算。冷却与换弹同时进行。
   let frame=0
   const step=()=>{
     if(++frame>80000||s.mode!=='play')throw Error('靶场未能在预计时间内完成试射')
     s.tick(1/60)
   }
   while(s.fired<n)step()
   const cycle=frame+Math.ceil(Math.max(s.cd[slot],reload)*60-1e-8)
   s.off()
   while(s.shots.length)step()
   return {damage:s.damageDealt,seconds:cycle/60,outbound}
 }
 // launch 读取的是这次 project 的包内配置。同步作用域结束后立即复原，便于同一请求比较两套方案。
 const defaults=catalog.perks.map(p=>p[2])
 try{
   values.forEach((v,i)=>{catalog.perks[i][2]=v})
   const {damage:first,outbound}=run(1),{damage:total,seconds}=run(magazine)
   const notes=['每秒 60 帧，固定单靶半径 14，无墙、无暴击和局外改装。','从首发算到下匣首发，含装填和射击冷却。']
   if(id===1&&ranks[2])notes.push('面板射速不含热机，整匣用时已计入连射加速。')
   if(id===2&&ranks.slice(0,3).some(Boolean))notes.push('单靶不计算分裂、弹射或电弧对其他目标的收益。')
   if(id===5)notes.push('首发预蓄满，之后按住连射，未计入开战前蓄力时间。')
   if(id===4)notes.push('只计算命中靶心周围的实际弹丸。')
   if(id===6)notes.push('计入环刃往返，场内无补给。目标边缘接触环刃即可命中。')
   if(ranks[4])notes.push('只试射当前武器，交接班没有第二把枪引爆。')
   if(!total)notes.push('靶子未受伤，请检查射程或调整距离。')
   return {first,total,seconds:round(seconds),dps:round(total/seconds),magazine,rate:round(rate),reload:round(reload),outbound,notes}
 }finally{catalog.perks.forEach((p,i)=>{p[2]=defaults[i]})}
}
module.exports={sample,distances}
