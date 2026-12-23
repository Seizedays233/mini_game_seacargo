'use strict'
// 港口面板共用首页图标、钢链和黄铜吊耳。坐标均为 390 宽的游戏逻辑像素。
module.exports=function harborUI(c,{box,line,ring,label,gradient,measure,register}){
 const ink='#03213a',mint='#71f5d7',gold='#ffcf68',white='#f4ffff'
 function poly(points,fill,stroke=ink,w=1.7){
   c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
   c.closePath();c.fillStyle=fill;c.fill()
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 // 舱底工具条的四枚图标。颜色沿用潜水服黄铜与邮包红。
 function icon(i,x,y){
   c.save();c.translate(x,y)
   if(i===0){
     c.rotate(.7)
     box(-4,-12,8,30,4,'#8fc4df',ink,2)
     ring(0,13,1.8,ink)
     poly([[-9,-16],[-4,-20],[-4,-11],[4,-11],[4,-20],[9,-16],[9,-8],[3,-3],[-3,-3],[-9,-8]],'#e6fcff')
     c.rotate(-1.4)
     box(-3,-14,6,31,2,'#f3bc57',ink,1.8)
     box(-5,1,10,19,4,'#ff8028',ink,2)
     line(-1,5,-1,14,'#ffe675',2)
   }else if(i===1){
     box(-17,-13,34,28,5,'#c85b25',ink,2)
     box(-17,-14,34,13,5,gradient(-14,12,'#ffcc75','#f78c23'),ink,2)
     for(const sign of [-1,1])box(10*sign-2.5,-13,5,27,1.5,'#ffda70','#814024',1.3)
     box(-6,-3,12,11,2,gold,ink,1.5);ring(0,1,1.8,ink);line(0,1,0,5,ink,1.7)
     line(-5,-10,5,-10,'#fff8aa',1.7)
   }else if(i===2){
     c.rotate(-.14)
     box(-14,-16,29,34,4,'#096384',ink,2)
     box(-12,9,26,7,2,'#ffefba',ink,1.5)
     box(-14,-17,29,29,4,'#1bbdad',ink,2)
     line(-9,-14,-9,10,'#95ffdf',1.8)
     poly([[-4,0],[-4,-6],[2,-10],[9,-7],[10,-2],[5,3],[0,4],[-3,6]],'#fff0a2')
     ring(5,-5,1.6,ink)
   }else if(i===4){
     // 选关用折叠海图和黄铜航标。
     poly([[-18,-12],[-6,-16],[6,-12],[18,-16],[18,12],[6,16],[-6,12],[-18,16]],'#ffdc8b')
     poly([[-6,-16],[6,-12],[6,16],[-6,12]],'#df9a45',ink,1.2)
     poly([[-17,4],[-6,-1],[6,6],[17,1],[17,11],[6,15],[-6,11],[-17,15]],'#54cfd4',null)
     for(const [x,y] of [[-13,9],[-9,6],[-5,5],[-1,6],[3,6]])ring(x,y,1.35,ink)
     poly([[0,-7],[1,-12],[6,-15],[11,-13],[13,-8],[11,-4],[6,3],[1,-4]],'#ff6043')
     ring(6,-8,3.1,'#fff8ca',ink,1.1)
   }else{
     box(-5,-20,10,10,2,'#ffca5e',ink,2)
     line(10,-10,14,-14,'#96dcf7',5)
     ring(0,1,16,gold,ink,2);ring(0,1,12,'#104965','#8f5624',1.5)
     line(0,1,6,-6,mint,2.6);ring(0,1,2.5,white)
     for(let j=0;j<4;j++){ring(0,-8,1.2,white);c.rotate(Math.PI/2)}
   }
   c.restore()
 }
 // 链条从吊耳向上排布，面板下落时链环和扣件一起移动。宽环与侧向的窄环交替咬合。
 function suspension(x,y){
   if(y < -10)return
   const metal=c.createLinearGradient(x-9,0,x+9,0)
   for(const [k,v] of [[0,'#254152'],[.18,'#b0d5da'],[.45,'#638d9b'],[.69,'#97bfcb'],[1,'#244760']])metal.addColorStop(k,v)
   const rim='#021625',glint='#d8ffff'
   for(let v=y-28;v>-13;v-=23){
     box(x-5.5,v-8.5,11,17,5.5,null,rim,6.5)
     box(x-5.5,v-8.5,11,17,5.5,null,metal,3.8)
     line(x-6,v-2,x-6,v+2,glint,1)
     line(x+5,v-4,x+5,v-1,'#afdfeb',1.2)
   }
   for(let v=y-16.5;v>-10;v-=23){
     box(x-2.8,v-7,5.6,14,2.8,'#6693a2',rim,2.2)
     line(x-1,v-5,x-1,v+4,glint,1.2)
   }
   // 黄铜吊耳扣住末节，横向销轴和两端铆钉落在卡片上沿。
   box(x-20,y-5,40,12,5,'#29475a',rim,2.5)
   line(x-16,y-3,x+16,y-3,'#8fb8c3',1.4)
   for(const side of [-1,1]){
     ring(x+side*14,y+1,2.75,'#6c98a6',rim,1.5)
     ring(x+side*14-.6,y+.3,1,glint)
   }
   box(x-7,y-15,14,19,7,null,rim,7.4)
   box(x-7,y-15,14,19,7,null,'#d98734',4.4)
   c.beginPath();c.arc(x,y-8,7,Math.PI,1.92*Math.PI)
   c.strokeStyle='#ffe497';c.lineWidth=2.6;c.stroke()
   line(x-7,y-8,x-7,y-4,'#ffdc73',2.4)
   box(x-9,y-2,18,7,3,'#d28027',rim,1.6)
   line(x-6,y-.3,x+6,y-.3,'#ffe398',1.7)
 }

 function rivet(x,y){
   ring(x,y,3.3,'#122838','#5594a0',.65)
   ring(x,y-.3,2.1,'#d88a3f')
   ring(x-.35,y-.9,1.45,'#ffda86')
   line(x-1,y+.7,x+1,y-1,'#83532a',.85)
 }
 function board(y,kind,title,sub){
   const h=544
   // 暗色背板、搪瓷面和两道不同亮度的金属折边。
   box(11,y+5,368,h+2,25,'rgba(0,9,21,.55)')
   const rim=gradient(y,h,'#a1ebeb','#315b73')
   rim.addColorStop(.16,'#427e94');rim.addColorStop(.74,'#224456');rim.addColorStop(.98,'#6aa5af')
   box(12,y,366,h,23,rim,'#041725',2)
   box(15,y+3,360,h-6,20,'#082235','#29586a',1)
   const enamel=gradient(y,h,'#185370','#061e31')
   enamel.addColorStop(.13,'#0d394f');enamel.addColorStop(.62,'#08293e')
   box(18,y+6,354,h-12,18,enamel,'#477b8a',.9)
   for(const x of [27,363])for(const t of [y+19,y+h-19])rivet(x,t)
   suspension(80,y+1);suspension(310,y+1)
   const center=y+33
   const tx=sub?78:195-measure(title,21)/2+17
   c.save();c.translate(tx-24,center);c.scale(.84,.84);icon(kind,0,0);c.restore()
   label(title,tx,center,21,'#fff5d8',true,'left')
   if(typeof sub==='function')sub()
   else if(sub){
     const room=346-tx-measure(title,21)-10
     label(sub,346,center,Math.min(14,14*room/measure(sub,14)),gold,true,'right')
   }else{
     for(const d of [-1,1])for(let i=0;i<2;i++){
       line(195+d*75,center-2+i*5,195+d*(107-i*10),center-2+i*5,'#73b0bc',1.4)
     }
   }
   line(32,y+56,358,y+56,'#061c2e',1.5)
   line(32,y+57,358,y+57,'#38687c',1)
 }
 function plateButton(id,x,y,w,h,text,on=false,size=15){
   const bg=on?gradient(y,h,'#a2ffdf','#4be4ca'):id?gradient(y,h,'#1b4d62','#10364d'):'#0b2c40'
   box(x,y+2,w,h,12,'#031a2c')
   box(x,y,w,h,12,bg,on?'#c2ffeb':id?'#528699':'#234757',1.1)
   label(text,x+w/2,y+h/2+1,size,on?ink:id?white:'#789dad',true)
   if(id)register(id,x,y,w,h)
 }
 return {icon,suspension,board,plateButton}
}
