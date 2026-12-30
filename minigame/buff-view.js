'use strict'
const {buffs,buffKeys}=require('./arsenal')
const timed=buffKeys.filter(key=>buffs[key].duration>0)

// 特效和状态条都直接读取战斗计时。护盾被击碎、同种补给续时、暂停都不需要额外同步。
module.exports=function createBuffView(c,s,art,{box,line,ring,label}){
 const colors=art.buffColors,ink='#041c32'
 function stroke(color,width){
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function fill(color){
   c.fillStyle=color;c.fill()
 }
 function chevron(x,y,w,h,color){
   c.beginPath();c.moveTo(x-w,y+h);c.lineTo(x,y);c.lineTo(x+w,y+h)
   stroke(ink,4);stroke(color,2.15)
 }
 // 在单只脚蹼的局部坐标中绘制。横移只带偏末端，倒游时也不让尾流翻到身前。
 function wake(side){
   const t=s.clock,moving=s.mx||s.my
   c.scale(side,1)
   const drift=moving?-Math.sin(s.p.face-s.p.angle)*22*side:0
   const len=(moving?69:35)+8*Math.cos(t*8+side)
   c.beginPath();c.moveTo(-11,0)
   c.quadraticCurveTo(-11,len*.34,drift,len)
   c.quadraticCurveTo(4+drift*.25,len*.4,8,len*.32)
   c.lineTo(14+drift*.22,len*.5);c.lineTo(11,0)
   fill('rgba(255,177,22,.72)');stroke('#734513',3)
   c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(0,len*.29,drift*.4,len*.65)
   stroke(colors.speed,9);stroke('#fff7b0',4)
   const q=(t*1.9+side*.23+1)%1
   c.globalAlpha*=1-q
   ring(drift*(.65+.65*q)+side*q*6,len*(.79+q*.48),4,'#fff7b0',colors.speed,2.5)
 }
 function muzzle(t){
   // 紧贴枪管的红色爆芒，在射击瞬间放大，不改变弹芯或子弹判定。
   const pulse=1+.1*Math.sin(8*t)+Math.min(.33,s.flash*3)
   c.save();c.translate(0,-30);c.scale(pulse,pulse)
   const glow=c.createRadialGradient(0,0,3,0,0,21)
   glow.addColorStop(0,'rgba(255,68,68,.89)');glow.addColorStop(1,'rgba(255,33,72,0)')
   ring(0,0,21,glow)
   c.beginPath()
   for(let j=0;j<16;j++){
     const a=Math.PI*j/8,r=j%2?7.5:j%4?12:15
     const x=Math.cos(a)*r,y=Math.sin(a)*r
     if(j)c.lineTo(x,y);else c.moveTo(x,y)
   }
   c.closePath();fill('#d93049');stroke('#701735',1.4)
   c.beginPath();c.moveTo(0,-10);c.lineTo(3,-3);c.lineTo(11,0)
   c.lineTo(3,3);c.lineTo(0,10);c.lineTo(-3,3);c.lineTo(-11,0);c.lineTo(-3,-3)
   c.closePath();fill('#ffb1a3');stroke(colors.damage,1.55)
   c.restore()
 }
 function brackets(x,y,w,h){
   c.beginPath()
   for(const d of [-1,1]){
     c.moveTo(x+d*(w-5),y-h);c.lineTo(x+d*w,y-h);c.lineTo(x+d*w,y+h);c.lineTo(x+d*(w-5),y+h)
   }
   stroke('#2d1a54',4.2);stroke(colors.range,2.4)
 }
 function diver(t){
   const b=s.buffs
   if(!b)return
   if(b.shield){
     const r=30+Math.sin(t*4)
     ring(0,0,r,'rgba(86,181,255,.12)',colors.shield,1.6)
     c.beginPath();c.arc(0,0,r-3,3.62,4.55);stroke('#d5fbff',1.5)
   }
   if(!b.damage&&!b.rate&&!b.range)return
   c.save();c.rotate(s.p.angle+Math.PI/2)
   if(b.damage)muzzle(t)
   if(b.rate){
     for(let j=0;j<3;j++){
       const q=(t*2+j/3)%1
       for(const d of [-1,1])chevron(d*(20-q*2),-7-q*15,3,3.5,q<.35?'#ecfffa':colors.rate)
     }
   }
   if(b.range)brackets(0,-45-1.7*Math.sin(t*5),9,4)
   c.restore()
 }
 function hud(y){
   let x=10
   for(const key of timed){
     const left=s.buffs[key]
     if(!(left>0))continue
     const color=colors[key],spec=buffs[key],q=Math.min(1,left/spec.duration)
     const urgent=left<=2,blink=urgent&&Math.cos(left*10)>.3
     const title=key==='shield'?'护盾':key==='damage'?'增伤':spec.label
     box(x,y-15,70,30,9,'rgba(3,23,43,.96)',blink?'#fff4cc':color,1.2)
     art.buffIcon(x+12.5,y-1.3,key,21)
     label(title,x+36,y-2,12,color,true)
     label(Math.ceil(left)+'s',x+58,y-2,10.5,urgent?'#ffdc84':'#fff',true)
     line(x+8,y+10,x+62,y+10,'#29435c',2.8)
     line(x+8,y+10,x+8+54*q,y+10,color,2.8)
     x+=75
   }
 }
 return {diver,hud,brackets,wake}
}
