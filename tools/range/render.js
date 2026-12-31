'use strict'
// 坐标与战斗内核一一对应；背景、瞄准辅助和场地交互由外层负责。
const sprites=require('./sprites')
const createHitView=require('./hit-view')
const createRogueView=require('./rogue-view')
const createScatter=require('./scatter-art')
const upgraded=require('./rogue-fire')
const {chargeTime}=require('./arsenal')
const tau=2*Math.PI,ink='#042239',white='#fffbea',mint='#76ffe8',gold='#ffce63'
const tails=[11,16,30,10,6,20,16]
const baseRadius=[4,4,6]
const clamp=n=>Math.max(0,Math.min(1,n))

function brush(c){
 function line(x,y,a,b,k,w){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=k;c.stroke()
 }
 function ring(x,y,r,f,k,w=1){
   c.beginPath();c.arc(x,y,Math.max(0,r),0,tau)
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.lineWidth=w;c.strokeStyle=k;c.stroke()}
 }
 function box(x,y,w,h,r,f,k,n=1){
   c.beginPath();c.roundRect(x,y,w,h,r)
   if(f){c.fillStyle=f;c.fill()}
   if(k){c.strokeStyle=k;c.lineWidth=n;c.stroke()}
 }
 function arc(x,y,r,a,b,k,w){
   c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=k;c.stroke()
 }
 return {line,ring,box,arc}
}

// 靶心固定在碰撞圆中心，浮筒的亮点随水流闪动，受击只做短暂闪白。
function buoy(c,{line,ring,box,arc},e,t){
 const lit=e.flash>.028
 c.save();c.translate(e.x,e.y)
 line(-11,17,11,17,'#00192e77',8)
 box(-6,10,12,9,3,'#50789a',ink,2)
 box(-12,14,24,6,3,'#f78720',ink,2)
 line(-9,15.5,9,15.5,'#ffdc62',1.6)
 for(const i of [-1,1]){
   box(i*7-1.5,14,3,6,1,ink)
   box(i*15-2.5,-4,5,8,2,'#347795',ink,1.8)
   ring(i*15,0,1.25,mint)
 }
 ring(0,0,14.5,'#327995',ink,2.2)
 arc(0,0,13.5,3.5,5.67,'#a2e8f8',1.4)
 ring(0,0,12,lit?white:'#fb4c43',ink,1.4)
 ring(0,0,8.6,white)
 ring(0,0,5.6,lit?gold:'#ee3736')
 ring(0,0,2.4,white)
 arc(0,0,10.5,3.6,4.06,'#ffa787',1.4)
 ring(0,-14.5,2.6,'#116987',ink,1.5)
 ring(0,-14.5,1.2+.3*Math.cos(t*4),mint)
 c.restore()
}
module.exports=function createRenderer(c,s){
 const art=sprites(c),pen=brush(c),hits=createHitView(c,s,pen),marks=createRogueView(c,s,art,pen)
 const scatter=createScatter(c),{line,ring,box,arc}=pen
 const cache=new Map()
 function paint(surface,tools,icons,e,t){
   if(e.plain||e.type===-1)buoy(surface,tools,e,t)
   else icons.enemy(e,t)
 }
 // 大批量布靶时只缓存静态朝向的普通姿态。动作帧、伤害、血量和标记仍取本帧实值。
 function sheet(e,t){
   const type=e.plain?-1:e.type
   const frame=(Math.floor(t*8)+(e.id||0))%8
   const key=type*8+frame
   const half=type>=10?Math.ceil(e.r*1.5):32
   if(!cache.has(key)){
     const img=document.createElement('canvas')
     img.width=img.height=half*4
     const g=img.getContext('2d')
     g.scale(2,2);g.translate(half,half);g.lineJoin=g.lineCap='round'
     paint(g,brush(g),sprites(g),{...e,x:0,y:0,hp:1,max:1},frame/8)
     cache.set(key,img)
   }
   c.drawImage(cache.get(key),e.x-half,e.y-half,2*half,2*half)
 }
 function target(e,t=0,cached=false){
   const {x,y}=e
   if(e.hp<=0){
     ring(x,y,9,'#062842ad','#92e3f544',1.6)
     arc(x,y,9,-tau/4,tau*(clamp(1-e.respawn/1.5)-.25),mint,2)
     line(x-3,y,x+3,y,mint,1.5);line(x,y-3,x,y+3,mint,1.5)
     return
   }
   const fast=cached&&e.angle===Math.PI&&!e.flash&&!e.freeze&&!e.blockGlow&&e.gun==null&&!(e.type>=10&&e.hp<e.max)
   if(fast)sheet(e,t)
   else paint(c,pen,art,e.angle==null?{angle:Math.PI,state:e.type===6?'spit':'patrol',wait:.5,...e}:e,t)
   if((fast||e.plain)&&e.hp<e.max){
     line(x-12,y-24,x+12,y-24,ink,4)
     line(x-12,y-24,x-12+24*e.hp/e.max,y-24,'#ff875c',2)
   }
   if(e.parcel||e.stampsByGun)marks.marks(e)
 }
 function player(t=0){
   const p=s.p,a=p.angle,id=s.guns[s.weapon],u=Math.cos(a),v=Math.sin(a)
   const moving=!!(s.mx||s.my)
   if(moving||p.dash)for(let j=0;j<7;j++){
     const d=15+(j*8+t*48)%53,b=p.face+Math.sin(j*4+t)*.24
     ring(p.x-Math.cos(b)*d,p.y-Math.sin(b)*d,1+j%3,null,'#d5ffff96',1)
   }
   hits.guard(p)
   const burst=id===4&&scatter.latest(s.effects)
   const recoil=burst?scatter.kick(burst):0
   art.diver(p.x-u*recoil,p.y-v*recoil,a,t,moving,id,p.inv>0,p.dash>0,p.shield,p.deflect,s.charge/chargeTime,s.flash,burst)
   if(s.flash>0&&id!==5)ring(p.x+u*31,p.y+v*31,4+42*s.flash,'#fffcc2','#ffb745',2)
   if(s.reload){
     const x=Math.max(34,Math.min(686,p.x)),y=p.y>389?p.y-38:p.y+38
     arc(p.x,p.y,28,-tau/4,tau*(.75-s.reload/s.reloadDuration()),gold,3)
     box(x-31,y-10,62,20,6,'#061d31ed',gold)
     c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=gold
     c.fillText('换弹 '+s.reload.toFixed(1),x,y)
   }
 }
 function bullet(b,t){
   if(b.k===4||b.echo||b.delay>0)return
   if(b.tint&&upgraded.trail(c,b))return
   const {x,y,k,a}=b,color=s.colors[k],dx=Math.cos(a)*tails[k],dy=Math.sin(a)*tails[k]
   if(k===6){
     const edge=b.back?mint:color
     line(x,y,x-dx,y-dy,b.back?'#25b9be':'#c88c26',3)
     ring(x,y,8,ink,edge,2.6);ring(x,y,4,null,white,1.4)
     for(let i=0;i<3;i++){
       const v=t*16+i*tau/3
       line(x+Math.cos(v)*8,y+Math.sin(v)*8,x+Math.cos(v+.36)*11,y+Math.sin(v+.36)*11,edge,2.5)
     }
   }else if(k<3){
     // 普通弹的默认宽度同实战；修改碰撞半径后，弹芯和外层轨迹等比变化。
     const scale=b.r/baseRadius[k]
     line(x,y,x-dx,y-dy,color,4*scale)
     line(x,y,x-dx,y-dy,white,1.5*scale)
   }else{
     line(x,y,x-dx,y-dy,color,k===3?9:k===5?4+6*b.charge/chargeTime:4)
     line(x,y,x-dx,y-dy,white,1.5)
     if(k===5)ring(x,y,3+4.5*b.charge/chargeTime,white,color,2)
   }
 }
 function draw(t=0){
   c.save();c.lineCap=c.lineJoin='round';c.setLineDash([])
   for(const item of s.items)if(!item.gone&&item.kind==='bubble')art.bubble(item.x,item.y,t)
   const cached=s.enemies.length>96
   for(const e of s.enemies)target(e,t,cached)
   for(const shot of s.shots)bullet(shot,t)
   for(const f of s.effects){
     if(f.type==='scatterBurst')scatter.burst(f)
     if(f.type==='pellet')scatter.pellet(f)
   }
   for(const f of s.effects){
     if(f.type==='text'||f.type==='scatterBurst'||f.type==='pellet')continue
     const q=clamp(1-f.life/f.max)
     c.globalAlpha=1-q
     if(f.type==='strike')hits.spark(f,q)
     else if(f.type==='spark')ring(f.x+Math.cos(f.a)*q*f.v*.53,f.y+Math.sin(f.a)*q*f.v*.53,f.size*(1-q),f.color)
     else if(!upgraded.drawEffect(c,f,q))ring(f.x,f.y,Math.max(1,f.size*q),null,f.color,3)
   }
   c.globalAlpha=1
   player(t)
   hits.numbers(0,720,0)
   c.restore()
 }
 return {draw,target,player}
}
