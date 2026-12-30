'use strict'
// 教学的箭头和手势共用 HUD 坐标。描边在亮地板和暗水道上均保持对比。
module.exports=function createGuide(c,ui){
 const {box,ring,line,label,measure,art}=ui,ink='#041a33',sun='#ffda37',ice='#fffbe9'
 function enamel(y,h,light,dark){
   const ink=c.createLinearGradient(0,y,0,y+h)
   ink.addColorStop(0,light);ink.addColorStop(1,dark)
   return ink
 }
 function arrow(x,y,angle,size,pulse){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
   c.translate(0,-pulse*6);c.lineJoin='round'
   c.beginPath();c.moveTo(0,0);c.lineTo(-19,21);c.lineTo(-8,21);c.lineTo(-8,47)
   c.lineTo(8,47);c.lineTo(8,21);c.lineTo(19,21);c.closePath()
   c.strokeStyle=ink;c.lineWidth=8;c.stroke()
   c.strokeStyle='#fffad7';c.lineWidth=3.5;c.stroke()
   c.fillStyle=enamel(0,47,'#fff77a','#ff941e');c.fill()
   line(-11,17,-2,7,'#fffdeb',2)
   line(-4,24,-4,41,'#ffeb6c',2.6)
   c.restore()
 }
 function glove(x,y,q,press=false,side=1){
   // 指尖位于局部坐标原点。手背偏在按钮外侧，让实际的点按位置始终可见。
   c.save();c.translate(x,y);c.scale(side*.86,.86);c.rotate(-.43)
   if(press){ring(0,0,6+q*12,null,'rgba(255,245,167,'+(1-q)+')',3);ring(0,0,4,sun,ink,1.5)}
   c.beginPath();c.moveTo(-5,22);c.lineTo(-5,4)
   c.bezierCurveTo(-5,-2,5,-2,5,4);c.lineTo(5,15)
   c.quadraticCurveTo(10,11,14,17);c.quadraticCurveTo(19,14,23,20)
   c.quadraticCurveTo(32,18,32,27);c.lineTo(31,38);c.lineTo(25,49);c.lineTo(1,49)
   c.lineTo(-16,30);c.bezierCurveTo(-22,23,-15,17,-10,21);c.lineTo(-5,25);c.closePath()
   c.strokeStyle=ink;c.lineWidth=5;c.stroke()
   const fabric=enamel(0,49,'#fffefa','#80bccd')
   fabric.addColorStop(.62,'#fffdf1');c.fillStyle=fabric;c.fill()
   for(let i=0;i<3;i++)line(5+i*9,16+i*2,5+i*9,23+i*2,'#6b94a1',2)
   box(0,44,28,10,4,enamel(44,10,'#89ffed','#12a2ad'),ink,2.8)
   line(4,46.5,16,46.5,'#d9ffef',1.5)
   ring(22,49,2.9,sun,ink,1.4)
   c.restore()
 }
 return function teach(h,g){
   const {pads,row,cy,R,slotX,slotW,cam,top,clock,left,right,player}=g
   const t=clock,beat=.5+.5*Math.sin(t*5.4),q=(t%1.25)/1.25
   const supply=h.key==='cache'&&h.target
   // 矮屏破网后宝箱可能仍在氧气栏上方。等目标可见再指引瞄准。
   if(supply?.kind==='gun'&&!player.dash&&supply.y-cam<top+105){
     h={...h,control:'left',text:g.keyboard?'按 W 游近宝箱':'上推左摇杆，游近宝箱'}
   }
   const card=!g.keyboard&&(h.control==='reload'||h.control==='loading'||h.control==='gun1')
   const icon=supply?36:0,width=measure(h.text,15)
   const w=Math.min(card?242:358,Math.max(194,width+92+icon)),x=card&&h.control!=='gun1'?12:(390-w)/2
   const lift=!g.keyboard&&(h.control==='gun1'||pads&&(h.control==='dash'||card))?47:0
   c.save();c.translate(0,-lift)
   box(x-1,row-51,w+2,41,15,'#041a33',ink,2)
   box(x,row-52,w,39,14,enamel(row-52,39,'#174f6a','#072541'),'#ffc951',1.6)
   line(x+17,row-49,x+w-17,row-49,'#8bffff3d',1.2)
   box(x+7,row-45,49,25,9,enamel(row-45,25,'#fff08d','#ff9f20'),ink,1.4)
   line(x+14,row-43,x+48,row-43,'#fffaca',1.3)
   label(h.step+' / 11',x+31,row-32,12,ink,true)
   if(supply){
     if(supply.kind==='buff')art.buffIcon(x+79,row-32,supply.key,29)
     else{
       c.save();c.translate(x+79,row-32);c.scale(.66,.66)
       art.buffChest(0,0,t);c.restore()
     }
   }
   const max=w-76-icon
   label(h.text,x+62+(w-68+icon)/2,row-32,Math.min(15,15*max/Math.max(1,width)),ice,true)
   c.restore()
   if(h.target){
     const a=h.target,u=a.x,v=a.y-cam
     const r=h.key==='exit'?52:a.kind==='gun'?33:a.kind==='bubble'?21:26
     if(v>top+86&&v<row-75&&Math.hypot(u-player.x,a.y-player.y)>45){
       const leftSide=u>=186
       arrow(u+(leftSide?-1:1)*(r+7+beat*4),v,leftSide?Math.PI/2:-Math.PI/2,.64,beat)
     }
   }
   if(g.keyboard){
     if(h.control==='dash')box(8,row+66,234,39,12,null,sun,2+beat)
     if(h.control==='reload')box(245,row+66,137,39,12,null,sun,2+beat)
     return
   }
   const stick=(isRight)=>{
     const active=isRight?right:left
     const point=pads&&pads[isRight?'right':'left']
     const x=point?point.x:active?Math.min(385-R,Math.max(R+5,active.x)):isRight?311:79
     const y=point?point.y:active?Math.min(g.H-g.bottom-R-3,Math.max(row+58+R,active.y)):cy
     const target=h.target,canPoint=target&&Math.hypot(player.x-target.x,player.y-target.y)>23
     const angle=canPoint?Math.atan2(target.x-player.x,player.y-target.y):0
     ring(x,y,R+2,null,sun,3)
     if(active&&Math.hypot(active.dx,active.dy)>12&&h.key!=='aim'&&h.key!=='fire'&&!(supply&&isRight))return
     ring(x,y,R+6+beat*3,null,'rgba(255,226,79,.6)',2)
     const v=h.key==='aim'?17:R-7
     const d=v*Math.min(1,q*1.7),a=Math.sin(angle),b=-Math.cos(angle)
     arrow(x+a*(R-3),y+b*(R-3),angle,.86,beat)
     if(!active){
       c.save();c.globalAlpha=Math.min(1,(1-q)*5)
       const side=point?(x>195?-1:1):isRight?-1:1
       glove(x+a*d+3,y+b*d+3,q,false,side);c.restore()
     }
   }
   if(h.control==='left'||h.control==='both')stick(false)
   if(h.control==='right'||h.control==='both')stick(true)
   if(h.control==='dash'){
     const x=pads?pads.dash.x:195,y=pads?pads.dash.y:cy,side=x>318?-1:1
     ring(x,y,35+beat*3,null,sun,3.3)
     arrow(x,y-34,Math.PI,.83,beat)
     glove(x+side*(14+beat*3),y+(pads?-10:5)+beat*4,q,true,side)
   }
   if(card){
     const slot=h.control==='gun1',point=pads&&pads[slot?'gun1':'reload']
     const x=point?point.x:slot?slotX+2*slotW+32:340,y=point?point.y-31:row
     const w=slot?65:81,side=x>291?-1:1
     box(x-w/2-2,y-2,w+4,66,12,null,sun,2.6+beat)
     if(h.control!=='loading'){
       arrow(x,y-6,Math.PI,.92,beat)
       const fingerY=point?Math.min(y+41,g.H-g.bottom-49):y+41
       glove(x+side*25,fingerY+beat*3,q,true,side)
     }
   }
 }
}
