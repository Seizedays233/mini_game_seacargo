'use strict'
// 窑山的青花瓷泊位。入口沿局部 -y，门口净宽 108、门心离池心 92，与 channels 的通行边界一致。
const ink='#08193a',blue='#17479b',white='#fff8d9',mint='#79ffdf',tau=2*Math.PI
const lights=[[24,158],null,null,[118,193],[86,126],null,null,[106,145],[24,178]]
const through=[false,true,true,false,true,false,true,true,false]
// 横向水道仍让檐顶朝上。坐标取自图集中 352 像素的单格，沿左侧货架外缘取材，
// 将靠闸门的货架移至池沿上下方，给通道让出空位，缆轮和天平也能保持直立。
const masks=[
 [52,90,69,108,78,113,93,108,96,120,82,132,94,136,103,157,110,204,112,221,102,226,54,244,13,231,10,115],
 [30,119,46,115,59,110,69,122,88,124,86,155,96,161,95,185,104,194,101,219,70,238,19,235,18,162],
 [36,117,50,109,57,113,58,128,94,121,106,184,71,194,96,201,104,216,98,237,58,244,17,228,10,167,18,130],
 [38,105,49,90,59,105,91,118,77,141,76,157,122,145,135,161,135,204,102,205,102,173,79,184,84,212,99,224,92,234,56,246,10,235,11,123],
 [34,99,56,93,84,97,93,106,97,152,98,208,106,220,93,236,60,247,16,238,16,171],
 [67,134,94,133,92,154,111,179,118,218,111,230,62,242,13,231,12,187,43,175],
 [23,127,43,111,58,106,68,114,69,133,89,141,109,184,126,196,123,222,98,242,45,246,5,231,5,164],
 [12,111,29,111,50,89,61,99,83,112,114,108,121,165,99,167,101,201,117,208,117,236,57,250,13,236],
 [13,145,42,134,54,134,62,111,79,119,88,136,114,132,106,167,87,177,100,180,101,202,118,202,118,225,75,238,21,235,13,190]
]
module.exports=function createKilnDock(c,{dot,line,panel,light,brass}){
 function pool(t,inside,turn){
   // 补氧泡与提示牌保持正向；游入时气泡化开，留下两圈水纹。
   c.save();c.rotate(-turn)
   const beat=Math.sin(3*t)
   light(0,0,61+beat*3,inside?'#23ffc28c':'#2efcdc67')
   if(!inside){
     const r=27+beat,g=c.createRadialGradient(-5,-7,0,0,0,r)
     g.addColorStop(0,'#01294e');g.addColorStop(.76,'#054868');g.addColorStop(1,'#29b9ae')
     dot(0,0,r,g,'#acfff7',1.5)
     c.beginPath();c.arc(0,0,r-4,3.55,4.39);c.lineWidth=3;c.strokeStyle='#f5ffff';c.stroke()
     dot(-6,-22,1.5,white)
     for(const w of [13,9]){
       const k=w===13?ink:mint
       line(-11,0,11,0,k,w);line(0,-11,0,11,k,w)
     }
   }else{
     for(let j=0;j<2;j++){
       const q=(t*.69+j*.5)%1
       dot(0,0,22+q*19,null,'rgba(150,255,236,'+(.68-.68*q)+')',1.5)
     }
   }
   c.restore()
 }
 // 门闩是一对青花瓷板。闭合后两边的花瓣合成一朵梅花，反向舱门不显示开门指示。
 function gate(t,turn,q,back,start){
   const active=q>0&&q<1
   const signal=active?'#ffda6b':q?mint:back&&!start?'#ffd58b':'#ff6b48'
   c.save()
   if(back)c.rotate(Math.PI)
   c.translate(0,-92)
   const throat=c.createLinearGradient(0,-35,0,67)
   throat.addColorStop(0,'rgba(10,70,133,0)')
   throat.addColorStop(.38,'#063d69');throat.addColorStop(.86,'#034268')
   throat.addColorStop(1,'rgba(0,63,92,0)')
   c.fillStyle=throat;c.fillRect(-55,-35,110,102)
   const glaze=c.createLinearGradient(0,-11,0,12)
   glaze.addColorStop(0,'#91bbfd');glaze.addColorStop(.16,'#fffede')
   glaze.addColorStop(.55,'#f4faff');glaze.addColorStop(.9,'#95d7ff');glaze.addColorStop(1,blue)
   const trim=brass(-13,26),posts=brass(-20,57)
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     if(q<1){
       c.save()
       const shift=q*56
       c.beginPath();c.rect(shift-.5,-17,56.5-shift,34);c.clip()
       c.translate(shift,0)
       panel(-1,-13,61,26,3,trim,ink,2)
       panel(2,-9,54,18,2,glaze,blue,1.3)
       // 双钩如意纹。
       c.beginPath();c.moveTo(10,0);c.lineTo(20,0)
       c.bezierCurveTo(29,-11,42,8,49,-3);c.quadraticCurveTo(44,10,35,3)
       c.strokeStyle=blue;c.lineWidth=2;c.stroke()
       dot(26,4,1.6,blue);dot(40,-4,1.4,blue)
       dot(0,0,15,trim,ink,2);dot(0,0,11.5,'#fdf4e3',blue,1.6)
       for(let j=0;j<3;j++)dot(6*Math.sin(j*tau/5),-6*Math.cos(j*tau/5),3.6,back?blue:'#e74929')
       dot(0,0,3.2,'#ffd562','#8c4224',1)
       if(active)line(0,-14,0,14,ink,2)
       c.restore()
     }
     // 釉白立柱、金箍和发光的水位窗。门板全退后不留横梁。
     panel(54,-19,18,58,8,ink,ink,2)
     panel(56,-17,14,54,6,posts)
     panel(54,-11,18,35,5,glaze,blue,1.3)
     panel(57,-7,12,27,5,ink)
     panel(60,-5,6,22,3,signal)
     line(61,-2,61,6,white,1.3)
     for(const y of [-15,30])dot(63,y,2.75,white,'#a95618',1.3)
     light(63,5,17,signal+'74')
     if(active){
       c.translate(53,-6);c.rotate(-d*turn)
       for(let n=0;n<4;n++){
         const a=(t*1.32+n*.25)%1
         dot(5*Math.sin(a*6+n),-29*a,(1+n%3)*Math.sin(q*Math.PI),'#95fffa65','#cbfff6',.8)
       }
     }
     c.restore()
   }
   c.restore()
 }
 function ornaments(t,turn){
   // 侧壁的补气泡脱离舱体后向海面升起。
   for(const d of [-1,1]){
     c.save();c.translate(48*d,13);c.rotate(-turn)
     for(let j=0;j<3;j++){
       const a=(t*.54+j/3+d*.14+1)%1
       c.globalAlpha=.82*Math.sin(a*Math.PI)
       dot(Math.sin(a*7+j)*3,-42*a,1.5+j*.68,'#74ebf443','#d6ffff',.89)
     }
     c.restore()
   }
 }
 // 灯火、釉光和窑泡跟各自的器件共享坐标。
 function fixture(atlas,id,t,d,move){
   const z=atlas.width/3,k=move ? .575 : 296/352
   c.save()
   if(move)c.translate(d*9,d*103)
   c.scale(-d*k,k)
   if(move){
     c.translate(-61,-173)
     const p=masks[id]
     c.save()
     c.beginPath();c.moveTo(p[0],p[1])
     for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
     c.closePath();c.clip()
     c.drawImage(atlas,id%3*z,Math.floor(id/3)*z,z,z,0,0,352,352)
     c.restore()
   }else c.translate(-176,-176)
   const pulse=Math.sin(t*2.6+d*.5)
   if(id===5||id===6){
     const hot=id===5
     if(hot)light(87,201,32+pulse*4,'#ff902196')
     else {
       const a=(t*.9+d*.11+1)%1
       c.save();c.translate(73,207);c.scale(1,.31)
       dot(0,0,12+18*a,null,'rgba(231,255,250,'+(1-a)+')',2.4)
       c.restore()
     }
     for(let n=0;n<3;n++){
       const v=(t*.86+n/3+d*.23+1)%1
       c.globalAlpha=.84*Math.sin(Math.PI*v)
       dot((hot?79:53)+Math.sin(v*7+n)*6,(hot?138:113)-37*v,2.2+3.4*v,'#7be8fc6a','#cffcff',1.5)
     }
   }else if(id===1||id===2){
     const r=5*Math.max(0,Math.sin(t*2+d*1.8))**7
     if(r>.3){
       const u=id===1?49:82,v=id===1?153:169
       line(u-r,v,u+r,v,white,1.7);line(u,v-r,u,v+r,white,1.7)
     }
   }else{
     const [u,v]=lights[id]
     light(u,v,22+pulse*4,'#ffbd337d')
   }
   c.restore()
 }
 return function kilnDock(atlas,id,t,angle,inside,open,start){
   const turn=angle+Math.PI/2,z=atlas.width/3,paired=through[id]
   c.save();c.lineCap=c.lineJoin='round'
   // 整幅插画只裁通行的缺口。五个直通站进出两次看到的是同一座站，缆舱只留一侧门。
   c.save()
   const ux=Math.cos(angle),horizontal=Math.abs(ux)>.5,edge=horizontal?40:57
   c.beginPath();c.moveTo(-149,-149);c.lineTo(-54,-149);c.lineTo(-54,-edge)
   c.lineTo(54,-edge);c.lineTo(54,-149);c.lineTo(149,-149);c.lineTo(149,149)
   if(paired){c.lineTo(54,149);c.lineTo(54,57);c.lineTo(-54,57);c.lineTo(-54,149)}
   c.lineTo(-149,149);c.closePath();c.clip()
   c.rotate(-turn)
   // 装箱站的货架最窄，两侧同开时选用它的净空池沿，再嵌回本站专属的陈设。
   const frame=horizontal&&paired?1:id
   c.drawImage(atlas,frame%3*z,Math.floor(frame/3)*z,z,z,-148,-148,296,296)
   c.restore()
   c.save();c.rotate(-turn)
   for(const d of [-1,1])fixture(atlas,id,t,d,horizontal&&(paired||d*ux>0))
   c.restore()
   ornaments(t,turn)
   gate(t,turn,open,false,start)
   if(paired)gate(t,turn,0,true,start)
   pool(t,inside,turn)
   c.restore()
 }
}
