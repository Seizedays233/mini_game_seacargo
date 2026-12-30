'use strict'
// 港口面板共用首页图标、钢链和黄铜吊耳。坐标均为 390 宽的游戏逻辑像素。
module.exports=function harborUI(c,ui){
 const {box,line,ring,label,gradient,measure,register}=ui
 const skin=createSkin(c,ui)
 const ink='#03213a',mint='#71f5d7',gold='#ffcf68',white='#f4ffff'
 function poly(points,fill,stroke=ink,w=1.7){
   c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
   c.closePath();c.fillStyle=fill;c.fill()
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 // 首页和吊牌共用同一枚实物图标。图集解码前用矢量轮廓占位。
 function icon(i,x,y){
   if(skin.sprite([0,1,3,4,5,2][i],x,y,45))return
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
   }else if(i===5){
     for(const [r,col] of [[17,'#fff4ce'],[13,'#ee533a'],[9,'#fff4ce'],[5,'#df3439']])ring(0,0,r,col)
     line(0,0,16,-16,ink,4);line(0,0,16,-16,gold,2)
     poly([[10,-10],[10,-16],[17,-22],[17,-17],[22,-17],[16,-10]],mint)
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

 function board(y,kind,title,sub){
   const h=544
   skin.frame(12,y,366,h,23)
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
   skin.divider(32,y+56,326)
 }
 function plateButton(id,x,y,w,h,text,on=false,size=15){
   const primary=on&&w>=172&&h>=42
   const style=on?primary?'gold':'mint':!id?'off':w>=280&&h>=39?'royal':'blue'
   skin.key(x,y,w,h,style,Math.min(14,h*.3))
   label(text,x+w/2,y+h/2-.5,size,on?ink:id?white:'#89acc6',true)
   if(id)register(id,x,y,w,h)
 }
 return {icon,suspension,board,plateButton,skin}
}

// 邮局的实物图标和四条搪瓷面板共用一张图，按钮文字与点击区独立于贴图。
// 两端不随文案横向拉伸，弹窗的四个黄铜护角也始终等比绘制。
function createSkin(c,ui){
 const {box,line,ring}=ui
 const edge='#04132e'
 const image=()=>ui.sheet?.()
 function sprite(i,x,y,size){
   const img=image()
   if(!img||!(i>=0&&i<9))return false
   c.drawImage(img,i%5*160,Math.floor(i/5)*160,160,160,x-size/2,y-size/2,size,size)
   return true
 }
 function wash(y,h,colors){
   const fill=c.createLinearGradient(0,y,0,y+h)
   for(const [t,color] of colors)fill.addColorStop(t,color)
   return fill
 }
 function divider(x,y,w){
   line(x,y,x+w,y,'#031734',2)
   line(x,y+1,x+w,y+1,'#5489ac',1)
   for(const p of [x,x+w])ring(p,y,2.15,'#ffc960','#623e26',.85)
 }
 // 近方形的小键用矢量重画。保留触控尺寸，避免窄按钮的文字被铆钉挤住。
 const enamel={
   gold:['#ffeda2','#ffcc43','#ffa516','#ae4907','#fff7ba'],
   mint:['#abffeb','#46f8db','#10c7b1','#006e80','#d3ffff'],
   royal:['#63deff','#007def','#0038a1','#001b53','#92fbff'],
   blue:['#246399','#154779','#0b325d','#061d3d','#65bad9'],
   red:['#ff9b7d','#f4584f','#c52e3b','#751735','#ffdd94'],
   off:['#1a3c57','#13314d','#102b46','#0a213b','#365574']
 }
 function key(x,y,w,h,style='blue',r=12){
   if(style!=='off'&&ui.pressed?.(x+w/2,y+h/2)){
     paintKey(x+1,y+2,w-2,h-2,style,r)
     box(x+1,y+2,w-2,h-2,Math.min(h/2,style==='blue'?r:18),'#00132b22')
   }else paintKey(x,y,w,h,style,r)
 }
 function paintKey(x,y,w,h,style,r){
   const img=image()
   if(img&&h>=38&&w>=h*3.85&&(style==='gold'||style==='mint'||style==='royal')){
     const i=style==='gold'?0:style==='mint'?1:2
     const sy=323+i*184,cap=i===0?168:126,d=cap*h/177
     c.drawImage(img,3,sy,cap,177,x,y,d,h)
     c.drawImage(img,3+cap,sy,794-2*cap,177,x+d-.3,y,w-2*d+.6,h)
     c.drawImage(img,797-cap,sy,cap,177,x+w-d,y,d,h)
     return
   }
   const [a,b,f,base,shine]=enamel[style]||enamel.blue
   const depth=h<34?2:3
   r=Math.min(r,h/2,w/2)
   box(x,y+1,w,h,r,base,edge,1.8)
   box(x+1,y,w-2,h-depth,r-1,wash(y,h,[[0,a],[.21,b],[1,f]]),shine,1.2)
   if(style!=='off'){
     line(x+r,y+2,x+w-r,y+2,style==='blue'?'#98eaff52':'#ffffff8f',1.25)
     line(x+r,y+h-depth-2,x+w-r,y+h-depth-2,'#aeffff30',1)
   }
 }
 function frame(x,y,w,h,r=18){
   // 沿边一圈铸铜，玻璃里只留顶部的折射光，正文所在的深水保持安静。
   const img=image(),size=Math.min(34,r+7,w/4,h/4)
   box(x+1,y+5,w-2,h,r+3,'#000e2699')
   if(img){
     const u=[6,104,695,794],v=[876,957,971,1050]
     const dx=[x,x+size,x+w-size,x+w],dy=[y,y+size*.83,y+h-size*.83,y+h]
     for(let j=0;j<3;j++)for(let k=0;k<3;k++){
       const bleed=k===1?.35:0,join=j===1?.35:0
       c.drawImage(img,u[k],v[j],u[k+1]-u[k],v[j+1]-v[j],
          dx[k]-bleed,dy[j]-join,dx[k+1]-dx[k]+2*bleed,dy[j+1]-dy[j]+2*join)
     }
   }else box(x,y,w,h,r,'#0b3056','#ffc358',2.5)
   const d=Math.max(6,size*.205)
   box(x+d,y+d,w-2*d,h-2*d,size*.75,wash(y,h,[[0,'#176391'],[.17,'#0d4169'],[.55,'#08294d'],[1,'#061b39']]),'#051935',1.5)
   c.save();c.clip()
   const shaft=wash(y,Math.min(h*.5,145),[[0,'#66efff27'],[1,'#5ccef900']])
   c.fillStyle=shaft
   for(const [start,width] of [[.2,.12],[.34,.026],[.83,.18]]){
     const u=x+w*start
     c.beginPath();c.moveTo(u,y);c.lineTo(u+w*width,y);c.lineTo(u+w*width-98,y+150);c.lineTo(u-98,y+150);c.closePath();c.fill()
   }
   c.restore()
   box(x+d+1,y+d+1,w-2*d-2,h-2*d-2,size*.73,null,'#a2eeff50',.95)
 }
 return {sprite,key,frame,divider}
}
module.exports.skin=createSkin
