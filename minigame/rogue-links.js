'use strict'
// 联动只读主弹的本次倍率。新弹体继承发射时的射程加成，不继承进阶或联动，仍走关卡墙体、暴击和首领判定。
const {weapons:wp}=require('./studio-stats')
const {links,isLink,ready}=require('./rogue-catalog')
const tau=2*Math.PI,amber='#ffb343',mint='#61ffde',blue='#67dfff',violet='#d39aff'
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const strength=k=>wp[k].damage+(k===6?wp[k].back:0)
function create(s,{canReach,validHit,targets,nearest,effect,sound,canFight}){
 // 只在发射前关联炮台和待发铆钉，救援快照不需要保存绘制状态。
 const mounts=new WeakMap()
 function round(b,k,from,a,power,style,tint,more){
   const rangeScale=b.rangeScale||1
   const shot={k,x:from.x,y:from.y,a,v:wp[k].v,rangeScale,len:wp[k].range*rangeScale,r:4,distance:0,hit:[],
     scale:power/strength(k),extra:true,linkFrom:b.linkFrom??b.k,mods:[],style,tint,...more}
   s.shots.push(shot)
   return shot
 }
 function launch(b,index,gun,run){
   if(!gun.evos.some(isLink))return
   const id=b.k,ctx={slots:run.linkSlots||s.guns,levels:run.weaponLevels,stars:run.guns.map(g=>g.stars)}
   for(const {branch,partner:p,period} of links(id)){
     if(!gun.evos.includes(branch)||index%period||!ready(id,p,ctx))continue
     const base=strength(id)*b.scale
     if(id===1&&p===4){
       b.bloom=true;b.tint=amber
     }else if(id===4&&p===1){
       // 一次扣弹命中的所有目标共用名额，额外追射、左右开弓不再标记。
       b.volley={left:3,x:b.x,y:b.y}
     }else if(id===2&&p===1||id===1&&p===2){
       const x=Math.sin(b.a)*10,y=Math.cos(b.a)*10
       effect('railGate',b.x,b.y,blue,.24,18,{a:b.a})
       sound(id===1?'spear':'rifle')
       for(const side of [-1,1]){
         const origin={x:b.x-side*x,y:b.y+side*y}
         if(!canReach(b,origin))continue
         for(let j=0;j<(id===1?1:3);j++)
           round(b,2,origin,b.a,base*(id===1?1.5:.18),'rail',side===1?blue:mint,
             {delay:id===1?0:.06+.09*j,r:5,len:b.len,side})
       }
     }else if(id===0&&p===3||id===3&&p===0){
       b.resonance=base*(id===0?.6:.35);b.tint=violet
     }else if(id===0&&p===6){
       round(b,6,s.p,b.a,base*.8,'sentry',amber,{back:false,r:7,turret:3,nail:base*.55})
     }else if(id===5&&p===6){
       if(b.charge<wp[5].chargeTime*.5)continue
       const power=base+b.scale*wp[5].bonus*b.charge/wp[5].chargeTime
       round(b,6,s.p,b.a,power*.25,'coil',blue,{back:false,r:7,volts:power*.22})
     }else if(id===6&&p===0){
       b.turret=5;b.nail=base*.22;b.tint=amber
     }else if(id===6&&p===5){
       b.volts=base*.26;b.tint=blue
     }
   }
 }
 // 每个扇区只校准一次发射方向。所有碎弹共享命中表，贴脸也不会吃到十二倍伤害。
 function bloom(b,e,force){
   b.bloom=false
   const hit=[e===s.boss?'boss':e.id],sectors=[],step=tau/12,reach=Math.min(170,wp[4].range)*(b.rangeScale||1)
   for(const t of targets()){
     if(t===e)continue
     const dx=t.x-e.x,dy=t.y-e.y,d=dx*dx+dy*dy
     if(d>reach*reach)continue
     const a=Math.atan2(dy,dx),j=Math.round((a-b.a)/step+12)%12
     if(sectors[j]?.d<=d||!canReach(e,t))continue
     sectors[j]={a,d}
   }
   effect('shellFlower',e.x,e.y,amber,.36,47,{a:b.a})
   sound('scatter')
   for(let i=0;i<12;i++)
     round(b,1,e,sectors[i]?.a??b.a+i*step,force,'petal',amber,{hit,r:4,len:reach,v:Math.min(480,wp[4].v)})
 }
 function direct(b,e,force){
   if(b.bloom)bloom(b,e,force)
   if(b.resonance)anchor(b,e)
   if(b.volley?.left&&e.hp>0){
     const origin=b.volley
     if(origin.left--===3)sound('rifle')
     effect('lockOn',e.x,e.y,mint,.48,e.r+9,{target:e})
     for(let j=0;j<3;j++)
       round(b,1,origin,angle(origin,e),wp[4].damage*wp[4].pellets*b.scale*.3,'chase',mint,
         {delay:.09*(j+1),track:e===s.boss?'boss':e.id,len:Math.min(500,wp[4].range+70)*(b.rangeScale||1)})
   }
 }
 // 声呐留在落点，敌人离开即躲过后面的震击。每一拍均按当前敌人和墙体结算。
 function anchor(b,at){
   if(!b.resonance||b.extra)return
   const radius=wp[3].blast,power=b.resonance
   b.resonance=0
   effect('sonarPin',at.x,at.y,violet,.78,12)
   sound('wave')
   for(let i=0;i<3;i++)
     round(b,3,at,b.a,power,'pulse',violet,{echo:true,delay:.065+i*.23,power,radius})
 }
 function pulse(b){
   effect('pinWave',b.x,b.y,violet,.31,b.radius)
   for(const e of targets()){
     if(!canFight())break
     if(Math.hypot(e.x-b.x,e.y-b.y)>b.radius+e.r||!canReach(b,e))continue
     validHit(b,e,b.power,'body')
   }
 }
 function turn(b){
   if(b.turret){
     const len=230*(b.rangeScale||1),t=nearest(b,len)
     const facing=t?angle(b,t):b.a+Math.PI
     const mount={a:facing,start:s.clock}
     effect('gunNest',b.x,b.y,amber,.16+.09*b.turret,14,{a:facing,mount})
     sound('nail')
     for(let j=0;j<b.turret;j++){
       const nail=round(b,0,b,facing,b.nail,'nail',amber,{delay:.035+.09*j,seek:true,len})
       mounts.set(nail,mount)
     }
     b.turret=0
   }
 }
 function track(b){
   // 炮台逐发索敌。步枪只追被霰弹标记的原目标，飞行中也会被前排或障碍拦下。
   // 弹体可能进入救援快照，只记录目标编号，避免把首领引用的整张地图写进存档。
   const t=b.seek?nearest(b,b.len):b.track==='boss'?s.boss:s.enemies.find(e=>e.id===b.track)
   b.seek=false
   if(t&&t.hp>0&&(t!==s.boss||t.active))b.a=angle(b,t)
   const mount=mounts.get(b)
   if(mount){
     mount.a=b.a;mount.shotAt=s.clock-mount.start
     mounts.delete(b)
   }
 }
 function discharge(b){
   if(!b.volts||b.discharged)return
   const reach=124,group=[]
   for(const e of targets()){
     const d=Math.hypot(e.x-b.x,e.y-b.y)
     if(d>reach||!canReach(b,e))continue
     let j=0
     while(j<group.length&&group[j].d<=d)j++
     if(j<3){group.splice(j,0,{e,d});if(group.length>3)group.pop()}
   }
   if(!group.length)return
   b.discharged=true
   effect('coilSpark',b.x,b.y,blue,.31,34)
   for(const {e,d} of group){
     if(!canFight())break
     const a=angle(b,e)
     effect('rogueArc',b.x,b.y,mint,.24,d,{a})
     validHit({x:e.x,y:e.y,k:5,a},e,b.volts,'body')
   }
 }
 return {launch,direct,anchor,pulse,turn,track,discharge}
}
// 枪口的正向齐射保留原色，命中后向外散开的弹丸则用琥珀色弹芯、分叉尾焰。
const ink='#07213e',cream='#fffbdc'
function brush(c){
 function stroke(color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function line(x,y,u,v,color,w){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(color,w)
 }
 function arc(r,color,w,a=0,b=tau){
   c.beginPath();c.arc(0,0,r,a,b);stroke(color,w)
 }
 function flare(r,fill){
   c.beginPath()
   for(let j=0;j<8;j++){
     const a=j*tau/8,l=j%2?r*.28:r
     c.lineTo(l*Math.cos(a),l*Math.sin(a))
   }
   c.closePath();c.fillStyle=fill;c.fill()
 }
 return {line,arc,flare}
}
function trail(c,b){
 const type=b.style
 if(!type&&!b.bloom&&!b.turret&&!b.volts&&!b.resonance)return false
 const {line,arc,flare}=brush(c)
 c.save();c.translate(b.x,b.y);c.rotate(b.a);c.lineCap='round'
 if(type==='petal'||b.bloom){
   const len=Math.min(b.distance,31)
   line(-len,0,0,0,'rgba(255,105,47,.36)',8)
   line(-len,0,0,0,'#ff923c',3)
   line(-len*.55,0,1,0,cream,1.7)
   if(b.bloom){
     arc(8,ink,4);arc(8,amber,2)
     for(const j of [-1,1])line(-len,j*6,-5,j*3,amber,1.4)
   }
   c.rotate(Math.PI/4)
   flare(b.bloom?10:7,ink);flare(b.bloom?8:5.6,amber);flare(3.8,cream)
 }else if(type==='rail'){
   const len=Math.min(b.distance,74)
   line(-len,0,0,0,'rgba(66,196,255,.32)',11)
   line(-len,0,0,0,b.tint,5);line(-len,0,1,0,cream,2)
   for(let i=8;i<len;i+=18)line(-i,0,-i-5,b.side*5,b.tint,2)
   line(-7,b.side*5,4,0,cream,2.5)
 }else if(type==='chase'||type==='nail'){
   const len=Math.min(b.distance,25)
   line(-len,0,0,0,ink,6)
   line(-len,0,0,0,b.tint,4);line(-len*.6,0,0,0,cream,1.8)
   if(type==='nail')line(-7,-3,-7,3,amber,2)
   else for(const j of [-1,1])line(-5,j*4,2,0,cream,1.8)
 }else if(b.k===6){
   c.rotate(b.distance*.028)
   for(let i=0;i<3;i++){
     c.rotate(tau/3)
     if(b.turret){arc(13,ink,4,.12,1.28);arc(13,amber,2.6,.12,1.28)}
     if(b.volts){
       line(11,0,18,5,blue,2);line(18,5,12,7,cream,1.7);line(12,7,11,15,blue,2)
     }
   }
 }else if(b.resonance){
   for(let i=0;i<2;i++){arc(8+i*4,violet,2,-1.1,1.1)}
 }
 c.restore()
 return type==='rail'||type==='petal'||type==='nail'||type==='chase'||!!b.bloom
}
// 环刃折返点的临时铆钉炮台。沿用每发铆钉的真实索敌角度。
function drawSentry(c,f,q){
 const age=q*f.max,dt=age-(f.mount?.shotAt??-1),kick=Math.max(0,1-Math.max(0,dt)/.078)
 const angle=f.mount?.a??f.a??0,ink='#031b33',cream='#fff4ba',gold='#ffbf21'
 const open=Math.min(1,age/.04,(1-q)*5),scale=.74+.26*open
 function line(x,y,a,b,k,w){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()
 }
 function dot(x,y,r,k,b,w=1.4){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=k;c.fill()
   if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
 }
 function plate(p,fill,stroke,w=1){
   c.beginPath();c.moveTo(p[0],p[1])
   for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
   c.closePath();c.fillStyle=fill;c.fill()
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 c.save();c.lineJoin=c.lineCap='round'
 c.globalAlpha=Math.min(1,(1-q)*5);c.scale(scale,scale)
 // 张开的浮筒脚架和脚下投影。
 c.save();c.translate(0,10);c.scale(1,.29);dot(0,0,14,'rgba(1,13,31,.48)');c.restore()
 for(const side of [-1,1]){
   c.save();c.scale(side,1);c.translate(open*2,0)
   line(3,5,8,8,ink,6.6)
   line(6.3,6.3,9.8,9.4,ink,8.2);line(6.3,6.3,9.8,9.4,'#3878ac',5.3)
   line(7.1,5.4,10.4,8.3,'#88dcff',2.1);line(9,6.5,10.5,8,'#e1ffff',1)
   c.restore()
 }
 c.translate(-Math.cos(angle)*kick,-Math.sin(angle)*kick)
 // 炮口后坐跟随实际开火时刻，炮管与圆形机身独立转动。
 c.save();c.rotate(angle);c.translate(-2.25*kick,0)
 if(kick>.12){
   c.save();c.translate(20,0);c.scale(kick,kick)
   plate([-1,-2,4,-6,3,-2.5,12,0,3,2.5,4,6,-1,2],'#ffbe33','#ef7219',1.25)
   plate([0,-2.2,8,0,0,2.2],'#ffffef')
   c.restore()
 }
 line(4,0,17,0,ink,9.6);line(4,0,17,0,'#6092bc',6.6)
 line(5,-1.4,17,-1.4,'#d9f9ff',2.65)
 line(11.6,-3.35,11.6,3.35,ink,5.3);line(11.6,-3.35,11.6,3.35,gold,2.65)
 line(18.5,-3.5,18.5,3.5,ink,6.25);line(18.5,-3.5,18.5,3.5,'#8ec5e8',3.5)
 line(18.3,-3.46,18.3,-2.2,'#f2ffff',2.05);line(20.35,-1.9,20.35,1.9,ink,1.6)
 c.restore()
 // 灯、橙色防水罩、双眼和邮局小信封。
 const lampX=Math.cos(angle)>0?-4.8:4.8
 dot(lampX,-10.65,3,kick>.3?cream:'#ff7331',ink,1.45)
 dot(lampX-.66,-11.33,.97,'#ffffd0')
 dot(0,0,10.55,'#ef681d',ink,1.78);dot(-.48,-1.45,8.62,gold)
 c.beginPath();c.arc(-.32,-.83,7.46,3.83,4.69);c.strokeStyle=cream;c.lineWidth=1.65;c.stroke()
 line(-3,-.48,3,-.48,ink,10.9);line(-3,-.68,3,-.68,'#4688a5',8.7);line(-3,0,3,0,ink,7.8)
 for(const x of [-2.8,2.8]){
   const look=x+.85*Math.cos(angle),up=.65*Math.sin(angle)
   line(look,up-1.4,look,up+.86,'#66fff0',2.35)
 }
 plate([-4.7,5,4.7,5,4.7,10.3,-4.7,10.3],'#fff6d0',ink,1.23)
 line(-4,5.7,0,8.3,'#d44127',1);line(0,8.3,4,5.7,'#d44127',1)
 dot(0,8.05,1.16,'#fa4225')
 c.restore()
}
function draw(c,f,q){
 const k=f.type
 if(k!=='shellFlower'&&k!=='railGate'&&k!=='lockOn'&&k!=='sonarPin'&&k!=='pinWave'&&k!=='gunNest'&&k!=='coilSpark')return false
 const {line,arc,flare}=brush(c)
 const t=1-(1-q)**3,r=f.size*t+1,o=f.target||f
 if(f.target&&o.hp<=0)return true
 c.save();c.translate(o.x,o.y);c.lineCap=c.lineJoin='round'
 if(k==='shellFlower'){
   c.rotate(f.a)
   arc(r,amber,3*(1-q)+1);arc(.82*r,cream,1.6)
   for(let j=0;j<12;j++){
     c.rotate(tau/12)
     const tip=r*(j%2?1.12:1.38)
     line(r*.71,0,tip,0,'#ff8041',4);line(r*.81,0,tip,0,cream,1.8)
     arc(r*.61,cream,3,.10,.29)
   }
   if(q<.42){flare(25*(1-q/.42),amber);flare(18*(1-q/.42),cream)}
 }else if(k==='lockOn'){
   c.rotate(.45*(1-t))
   for(let i=0;i<4;i++){
     c.rotate(tau/4)
     const d=f.size+9*(1-t)
     arc(d,ink,4,-.48,.48);arc(d,mint,2,-.48,.48)
     line(d-4,0,d+5,0,cream,2)
   }
 }else if(k==='railGate'){
   c.rotate(f.a)
   for(const sign of [-1,1])for(let j=0;j<3;j++){
     const x=j*8+r*.8
     line(x-5,sign*17,x,sign*10,blue,3);line(x,sign*10,x-5,sign*4,cream,2)
   }
 }else if(k==='pinWave'||k==='coilSpark'){
   arc(r,f.color,3);arc(r*.88,cream,1.5)
   for(let i=0;i<12;i++){
     c.rotate(tau/12)
     line(r*.62,0,r*(.7+.13*Math.sin(i*4+q*9)),0,f.color,2.5)
   }
 }else if(k==='gunNest'){
   drawSentry(c,f,q)
 }else{
   // 声呐钉保留到最后一次触发。
   c.globalAlpha=Math.min(1,(1-q)*4)
   c.rotate(Math.PI/6)
   arc(6,ink,11);arc(9,f.color,3)
   line(-4,0,4,0,cream,2);line(0,-4,0,4,cream,2)
   c.rotate(q*3)
   for(let j=0;j<3;j++){c.rotate(tau/3);arc(13,f.color,2,.32,1.1)}
 }
 c.restore()
 return true
}
module.exports={create,trail,draw}
