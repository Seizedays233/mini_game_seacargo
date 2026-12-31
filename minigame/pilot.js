'use strict'
const {weapons}=require('./studio-stats')
const details=require('./studio-copy').weaponPickups(weapons)
const {chapterOf,isLast}=require('./chapters')
const createSeascape=require('./seascape')
const createCabin=require('./cabin')
const createSubmarine=require('./submarine')
module.exports=function createPilot(c,s,art,map,ui,makeCanvas){
 const {box,ring,label,line,register}=ui,field=createSeascape(c,makeCanvas,ui.coast),cabin=createCabin(c,makeCanvas,ui.coast),submarine=createSubmarine(c)
 const gold='#ffce59',mint='#60f9cf',pale='#c0e6ed',white='#f4fffc',navy='#06253b'
 // 单关试玩和训练都不覆写补给站。船舱与离港过场必须指向同一状态。
 function stationStatus(){
   if(s.replay)return '重练教学'
   if(s.challenge)return '标准挑战'
   if(s.rogue?.saveFailed)return '存档失败'
   if(s.rogue?.isTrial)return '临时试玩'
   if(s.rogue&&isLast(s.level)&&s.mode==='win')return '本章完成'
   return '已存档'
 }
 function sign(x,y,v,id,state){
   const col=createCabin.colors[id],nameWidth=v.length*13
   const w=nameWidth+50+(state?state.length*12+10:0),l=x-w/2
   box(l,y-13,w,26,8,'#041e2d',col,1.3)
   box(l+4,y-9,25,18,5,col)
   const code=id>=12?'0'+(id-12):id<6?'0'+id:['桩','01','02','03','04','00'][id-6]
   label(code,l+16.5,y+1,12,navy,true)
   label(v,l+35+nameWidth/2,y+1,13,white,true)
   if(state){
     line(l+40+nameWidth,y-6,l+40+nameWidth,y+6,'#456f79')
     label(state,l+47+nameWidth+state.length*6,y+1,12,mint,true)
   }
 }
 function arrows(x,y,angle,color,z=1){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z)
   for(const [k,w] of [['rgba(4,40,51,.68)',7],[color,3.5]])for(const d of [-6,3]){
     line(d-3,-8,d+4,0,k,w);line(d-3,8,d+4,0,k,w)
   }
   c.restore()
 }
 // 沿海图从窄峡向右离港，在船坞左侧入画，前舷窗停在角色中心。
 function mooring(room,start,t,open){
   const d=s.dock
   if(!start&&d.depart>=1)return
   const u=start?1-d.arrival:d.depart
   const x=room.x+(start?-1:1)*422*u*u,y=room.y+Math.sin(u*Math.PI)*(start?21:-19)
   const speed=Math.min(1,u*2.2)
   c.save();c.translate(x,y)
   c.rotate((start?.09:-.09)*Math.sin(u*Math.PI*1.5));c.scale(.82,.82)
   submarine(t,open,speed)
   c.restore()
 }
 function terrain(left,top,H,t,row,width=390){
   const a=s.sea
   const show=(x,y)=>x>left-162&&x<left+width+162&&y>top-160&&y<top+H+162
   if(a)field(s,left,top,width,H,t)
   else if(s.level===0&&ui.coast?.ready(0))ui.coast.pier(left,top,width,H,t,s)
   else map.floor(top,H,t,Math.min(2,Math.floor(3*Math.max(0,s.startY-s.p.y)/s.route.length)))
   for(const room of [s.home,s.goal]){
     if(!show(room.x,room.y))continue
     const start=room===s.home,inRoom=start?s.protected:s.mode==='win'
     // 每章首末站均独立，从全局关卡号加上前面各章的终点站数。
     const id=(room.station==null?s.level+(start?0:1):room.station)+chapterOf(s.level)
     const open=start?s.dock.open:1-s.dock.close
     cabin(room.x,room.y,room.angle,start,t,inRoom,id,open)
     const x=room.x,y=room.y
     if(id===3){
       mooring(room,start,t,open)
       if(!start&&!inRoom&&y-top>214&&y-top<row-12){
         sign(x,y-122,room.name,id,'登艇')
       }
       continue
     }
     const out=start?room.angle:room.angle+Math.PI
     if(open>.98&&!(inRoom&&!start))arrows(x+room.ux*102,y+room.uy*102,out,mint,1.14)
     const sideOffset=id>=12&&ui.coast?.kilnStations?47:61
     const fy=y+(room.uy===1?-54:room.uy===-1?54:room.ux>0?-sideOffset:sideOffset)
     if(fy-top<row-17&&x>left+75&&x<left+315){
       sign(x,fy,room.name||'安全屋',id,start||inRoom?stationStatus():'游入')
     }
   }
 }
 function barrier(b){
   if(!b.axis){map.net(b.x,b.y,b.w,b.h);return}
   c.save();c.translate(b.x,b.y);c.rotate(b.axis.angle+Math.PI/2)
   map.net(-b.half,-7,2*b.half,14)
   c.restore()
 }
 const chartInk='#ace6f7'
 // 小地图跟随玩家。暂停大图只按已发现水道取景，未到达前不画终点。
 function chart(x,y,w,h,local=false){
   if(!s.exploration)return
   const {segments}=s.exploration,p=s.p
   let cx=p.x,cy=p.y,k=.136
   if(!local){
     let l=p.x,r=p.x,t=p.y,b=p.y
     for(const e of segments)for(const q of [e.a,e.b]){
       l=Math.min(l,q.x);r=Math.max(r,q.x);t=Math.min(t,q.y);b=Math.max(b,q.y)
     }
     cx=(l+r)/2;cy=(t+b)/2
     k=Math.min(.3,(w-34)/Math.max(1,r-l),(h-34)/Math.max(1,b-t))
   }
   const xx=q=>x+w/2+(q.x-cx)*k,yy=q=>y+h/2+(q.y-cy)*k
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
   const grid=local?25:32
   for(let u=x+(w/2)%grid;u<x+w;u+=grid)line(u,y,u,y+h,'rgba(126,206,220,.10)',1)
   for(let v=y+(h/2)%grid;v<y+h;v+=grid)line(x,v,x+w,v,'rgba(126,206,220,.10)',1)
   let goal=false
   for(const e of segments){
     const a=xx(e.a),b=yy(e.a),u=xx(e.b),v=yy(e.b)
     if(Math.max(a,u)<x-6||Math.min(a,u)>x+w+6||Math.max(b,v)<y-6||Math.min(b,v)>y+h+6)continue
     if(e.b===s.sea.end)goal=true
     line(a,b,u,v,chartInk,local?4:5)
   }
   ring(xx(s.sea.start),yy(s.sea.start),local?3:4,navy,pale,1.8)
   if(goal)box(xx(s.sea.end)-4,yy(s.sea.end)-4,8,8,2,mint,'#effff6')
   c.translate(xx(p),yy(p));c.rotate(p.face)
   const r=local?4:5
   ring(0,0,r+3+Math.sin(4*s.clock),null,gold,1.2)
   ring(0,0,r,gold,navy,1.6)
   c.beginPath();c.moveTo(r+8,0);c.lineTo(r+1,-3.6);c.lineTo(r+1,3.6);c.closePath()
   c.strokeStyle=navy;c.lineWidth=2;c.stroke();c.fillStyle=gold;c.fill()
   c.restore()
 }
 function mini(top){
   if(!s.exploration||s.mode!=='play'||s.noticeTime>0||s.elapsed<1.8)return
   // 别让右上角地图盖住上抛的瓶子，落地后淡回。
   const q=s.secret
   const cover=q?.kind==='echo'&&q.phase==='open'?Math.max(0,Math.min(1,q.time*5,(1.58-q.time)*4)):0
   if(cover>=1)return
   c.save()
   if(s.enemies.some(e=>e.x-s.p.x>45&&e.x-s.p.x<225&&e.y-s.p.y<-105&&e.y-s.p.y>-355))c.globalAlpha=.48
   if(cover>0)c.globalAlpha*=1-cover
   box(253,top+82,124,73,13,'rgba(3,27,44,.86)','#428598',1)
   chart(258,top+87,114,63,true)
   const y=top+98
   box(352,y-10,20,20,6,'#092c43')
   for(const i of [-1,1]){
     line(362+i*5,y-i*5,362+i,y-i*5,pale,1.5)
     line(362+i*5,y-i*5,362+i*5,y-i,pale,1.5)
   }
   if(cover<.5)register('surveyNow',253,top+82,124,73)
   c.restore()
 }
 // 配装可翻看未携带的副枪，数值取基础弹匣，不借用暂停中的战斗状态。
 function modal(y,k,standard=false){
   const col=s.colors[k],info=details.guns[k]
   const skin=ui.skin||require('./harbor-ui').skin(c,ui)
   skin.frame(27,y+21,336,364,26)
   label(details.title,195,y+56,14,col,true)
   ring(195,y+106,35,'#051c39',col,1.5)
   ring(195,y+106,30,col+'25',col+'55',1)
   c.save();c.translate(195,y+106);c.scale(2.8,2.8);art.gun(0,0,k);c.restore()
   label(s.weapons[k],195,y+157,25,white,true)
   function row(text,dy,size=14.5,color=white,bold=false){
     c.font=(bold?'bold ':'')+size+'px sans-serif'
     const width=c.measureText(text).width
     label(text,195,y+dy,size*Math.min(1,306/width),color,bold)
   }
   row(info.trait+'   ·   '+weapons[k].ammo+' 发   ·   '+(standard?details.fixed:details.reload),192,15,col,true)
   row(s.keyboard?info.desktop:info.line1,229);row(info.line2,254)
   skin.key(53,y+278,284,54,'gold')
   label(details.confirm,195,y+306,17,navy,true)
   register('closeGunInfo',53,y+278,284,54)
   row(standard?details.classic:s.keyboard?details.desktop:details.touch,355,12,pale)
 }
 return {terrain,barrier,mini,chart,chartInk,modal,stationStatus}
}
