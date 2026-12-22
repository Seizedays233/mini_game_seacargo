'use strict'
// 战场、图鉴和结算共用首领遗落的信件与夜灯。只在屏幕坐标绘制，落点与拾取判定始终使用世界坐标。
module.exports=function createCrabMail(c,{box,ring,line,label,gradient,register}){
 const clamp=x=>Math.min(1,Math.max(0,x))
 function spark(x,y,r){
   c.beginPath()
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4,k=i%2?r*.27:r
     c.lineTo(x+k*Math.cos(a),y+k*1.28*Math.sin(a))
   }
   c.closePath();c.fillStyle='#ffffca';c.fill()
 }
 function halo(x,y,r,t){
   c.save();c.translate(x,y)
   const light=c.createRadialGradient(0,0,r*.06,0,0,r)
   light.addColorStop(0,'rgba(255,239,135,.87)')
   light.addColorStop(.48,'rgba(255,176,35,.32)')
   light.addColorStop(1,'rgba(255,156,18,0)')
   ring(0,0,r,light)
   c.rotate(t*.45)
   for(let i=0;i<12;i++){
     c.rotate(Math.PI/6)
     c.beginPath();c.moveTo(-2,2);c.lineTo(-r*.12,-r);c.lineTo(r*.12,-r);c.closePath()
     c.fillStyle=light;c.fill()
   }
   c.restore()
   for(let i=0;i<6;i++){
     const a=t*.32+i*1.047,v=r*(.58+.08*Math.sin(3*a))
     spark(x+v*Math.cos(a),y+v*Math.sin(a)*.78,2.9+2.4*Math.sin(4*t+5*i))
   }
 }
 function envelope(x,y,k,angle){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
   box(-24,-15,48,34,5,'#9e4a18','#552309',3)
   box(-24,-16,48,32,4,gradient(-16,32,'#fffef6','#ffc668'),'#fff0a1',1.8)
   for(const sign of [-1,1]){
     line(22*sign,14,sign*4,0,'#db8e39',1.8)
     for(let j=0;j<4;j++)line(sign*21,-10+6*j,sign*21,-8+6*j,j%2?'#46a6b4':'#e35537',1.9)
   }
   c.beginPath();c.moveTo(-22,-14);c.lineTo(22,-14);c.lineTo(0,3);c.closePath()
   c.fillStyle='#fffdea';c.fill()
   line(-22,-13,0,3,'#d87c32',2);line(22,-13,0,3,'#d87c32',2)
   ring(0,4,7.2,'#922514','#872414',1);ring(0,3,6.7,gradient(-4,12,'#ff7749','#c11d17'),'#ffa65b',1)
   ring(0,3,4.4,null,'#ff9c59',.8);spark(0,2.8,2.7)
   c.restore()
 }
 function lamp(x,y,k,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
   const rim='#4d2e33',brass='#ffcf69'
   // 没有点亮的航标塔模型。窄塔身、灯室和粘在底座的两枚贝壳在小图上也可辨认。
   const shell=(x,y,angle,fill)=>{
     c.save();c.translate(x,y);c.rotate(angle)
     c.beginPath();c.moveTo(0,3.5);c.lineTo(-4,-.5)
     c.quadraticCurveTo(-4,-4,0,-4);c.quadraticCurveTo(4,-4,4,-.5);c.closePath()
     c.fillStyle=fill;c.fill();c.strokeStyle=rim;c.lineWidth=1.1;c.stroke()
     for(const d of [-1,1])line(0,2,d*1.6,-2,rim,.65)
     c.restore()
   }
   ring(0,-22,2.6,brass,rim,1.5)
   box(-10,-15,20,11,3,'#142f4d',rim,3)
   for(const i of [-1,0,1])box(i*6-2.1,-13,4.2,8,1,gradient(-13,8,'#85bbcb','#35517b'))
   c.beginPath();c.moveTo(-12,-14);c.lineTo(0,-22);c.lineTo(12,-14);c.closePath()
   c.fillStyle='#f08045';c.fill();c.lineWidth=2;c.strokeStyle=rim;c.stroke()
   c.beginPath();c.moveTo(-8,-4);c.lineTo(-13,16);c.lineTo(13,16);c.lineTo(8,-4);c.closePath()
   c.fillStyle=gradient(-4,20,'#e4f3ea','#7ab0c5');c.fill();c.strokeStyle=rim;c.lineWidth=2.5;c.stroke()
   line(-9,10,8,3,'#d4583d',4)
   box(-13,-5,26,5,2,brass,rim,1.8)
   box(-16,14,32,6,3,gradient(14,6,'#ffeba1','#d78433'),rim,1.8)
   shell(-7,14,.38,'#ffc6b0');shell(1,15,-.36,'#fff4bf')
   c.restore()
 }
 function drop(b,x,y,landX,landY,t,top,bottom){
   if(landY<top+55||landY>bottom+46||landX<-65||landX>455)return
   const falling=b.state==='dying',p=falling?clamp((b.progress-.14)/.49):1
   if(!p)return
   const drift=Math.sin(Math.PI*p),pause=p===1
   const u=x+(landX-x)*p+drift*9*Math.sign(landX-x)
   const v=y+(landY-y)*p*p-12*drift-(pause?Math.sin(t*3.3)*2.7:0)
   c.save()
   c.globalAlpha*=clamp(p*4)
   if(pause){
     c.save();c.translate(landX,landY+17);c.scale(1,.32)
     ring(0,0,25+2*Math.sin(4*t),'#12232e85','#ffd366',2)
     c.restore()
   }
   halo(u,v,48+5*Math.cos(4*t),t)
   const icon=b.big?lamp:envelope
   icon(u,v,.9*Math.min(1,p*3)+.17*drift,drift*.48-.12+.065*Math.sin(3*t))
   if(pause&&landY>top+118&&landY+55<bottom){
     const tx=Math.max(64,Math.min(326,landX))
     box(tx-52,landY+26,104,24,9,'#361f12ee','#ffc965',1.2)
     label(b.big?'熄灭的夜灯':'未送达的信',tx,landY+39,14,'#fff29d',true)
   }
   c.restore()
 }
 function reward(y,room,t,night=false){
   const big=room>=118
   const k=Math.min(1,Math.max(.67,(room-9)/68))
   const v=y-(big?61:Math.min(44,room/2+1))
   const p=clamp((t-.27)/.34),bounce=1+Math.sin(Math.PI*p)*.16
   if(!p)return
   c.save();c.translate(195,v);c.scale(k*bounce,k*bounce);c.globalAlpha=p
   const pulse=Math.sin((t-.55)*4)
   halo(big?0:-60,big?-20:0,big?78:48,t)
   const a=big?0:-60,h=big?-23:0
   const cy=big?18:0
   box(-88,cy-22,176,51,16,'#ae4e13','#522307',3)
   box(-88,cy-25,176,50,16,gradient(cy-25,50,'#fff8b4','#ffa51c'),'#fff4b0',2)
   const tx=big?0:21
   const icon=night?lamp:envelope
   icon(a,h-3*pulse,big?1.36:1.02,-.12+.08*Math.sin(t*5))
   const ex=a+(big?31:21),ey=h-(big?21:17)-3*pulse
   ring(ex,ey,9,'#f8442d','#fff1b8',1.7)
   label('!',ex,ey+1,14,'white',true)
   label(night?'熄灭的夜灯':'未送达的信',tx,cy-5,big?18:17,'#53240b',true)
   label(night?'查看申请单':'点击拆阅',tx,cy+14,13,'#82320a',true)
   for(const side of [-1,1]){
     const x=tx+side*((night?42:38)+1.6*pulse)
     line(x+side*3,cy+11,x,cy+14,'#a34a18',1.6)
     line(x+side*3,cy+17,x,cy+14,'#a34a18',1.6)
   }
   c.restore()
   if(t>=.6)register(night?'readLamp':'readLetter',195-91*k,v-(big?51:29)*k,182*k,(big?101:60)*k)
 }
 return {drop,reward,lamp}
}
