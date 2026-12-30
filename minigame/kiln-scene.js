'use strict'
// 窑山。远处是青花镇外的山拱、货运索道、沸泉和茶楼，近岸的建筑始终正立。
// 图集的前 16 格是礁丛和小物，后 16 格按货站、寄存、窑场和茶街分组。
const files=['art/kiln-town.png','art/kiln-water.jpg','art/kiln-cliffs.png','art/kiln-stations.png','art/kiln-arenas.jpg']
const sites=[
 {reef:[0,1,3,6,1,4],marks:[16,17,15,27],stone:'#003d732d',lip:'#73ddff',rim:[0,0,0,1],pool:0,shade:'#007d9440'},
 {reef:[1,0,2,5,0,6],marks:[18,19,17,18,7],stone:'#08346242',lip:'#65bcca',rim:[0,1,0,1],pool:0,shade:'#1147706e'},
 {reef:[2,1,7,5,6,0],marks:[20,19,21,18],stone:'#16195039',lip:'#d7b7a0',rim:[1,1,0],pool:1,shade:'#2856874e'},
 {reef:[7,2,8,1,5,3],marks:[22,21,23,15],stone:'#140c515a',lip:'#e9ad8e',rim:[1,0,1],pool:1,shade:'#160c475e'},
 {reef:[3,9,1,8,9,3],marks:[24,25,7,24,21],stone:'#012f5575',lip:'#59efec',rim:[2,1,2,2],pool:2,shade:'#002e6491'},
 {reef:[10,11,2,9,10],marks:[26,27,24,26,15],stone:'#3012396d',lip:'#ffbb79',rim:[2,0,2],pool:2,shade:'#6319403a'},
 {reef:[0,14,12,4,13,1],marks:[28,29,15,28,29],stone:'#23114b49',lip:'#f1b2bd',rim:[3,0,3],pool:3,shade:'#1965904a'},
 {reef:[14,0,13,12,4,14],marks:[30,31,29,28,30],stone:'#2b0d4566',lip:'#ffc191',rim:[3,3,0,3],pool:3,shade:'#340f4550'}
]
const tau=2*Math.PI
// 前四格各为一张海景，最下面的长条沿岩石纹理环接。
function slate(c,sheet,L,T,W,H){
 const size=380,z=sheet.width
 for(let u=Math.floor(L/(2*size));u*2*size<L+W;u++)for(let v=Math.floor(T/size);v*size<T+H;v++)
   c.drawImage(sheet,0,z,z,z/2,u*2*size,v*size,2*size+.65,size+.65)
}
function water(c,sheet,i,L,T,W,H,t){
 const {pool,shade}=sites[i-10],z=sheet.width/2
 const w=Math.max(W*1.28,H*.78),h=Math.max(H*1.1,W)
 const x=L-(w-W)*(.5+.42*Math.sin((L+143)*.00135))
 const y=T-(h-H)*(.62+.34*Math.sin(T*.0016))
 c.drawImage(sheet,pool%2*z+2,(pool>>1)*z+2,z-4,z-4,x,y,w,h)
 const g=c.createLinearGradient(0,T,0,T+H)
 g.addColorStop(0,shade);g.addColorStop(.45,shade);g.addColorStop(1,'#030f3a8a')
 c.fillStyle=g;c.fillRect(L,T,W,H)
 if(pool===1){
   // 与画中第二跨索道同速平移，吊篮在两个支架之间往返。
   const q=.5+.475*Math.sin(t*.28),u=x+w*(.324+q*.38)
   const v=y+h*(.571-.109*q+q*(1-q)*(.206-.105*q))
   c.save();c.translate(u,v);c.rotate(.06*Math.sin(t*2));c.globalAlpha=.74
   c.fillStyle='#092d61';c.fillRect(-.85,-3,1.7,10);c.fillRect(-6,5,12,8)
   c.fillStyle='#fdcb7e';c.fillRect(-4,6,3,3);c.fillRect(1,6,3,3)
   c.restore()
 }
}
function ledge(c,sheet,i,x,y,ux,uy,vertical,flip,len,n,noise){
 const rims=sites[i-10].rim,j=rims[Math.floor(noise(n+4)*rims.length)]
 const w=vertical?len*(.29+noise(n+21)*.065):len,h=vertical?len:len*(.17+noise(n+2)*.021)
 c.save();c.translate(x,y)
 // 水平岩架上的灯笼和流水不能倒挂。斜路上的独立房屋在另一层绘制。
 c.rotate(vertical?Math.atan(-ux/uy):Math.atan(uy/ux))
 if(flip)c.scale(-1,1)
 if(vertical){
   c.beginPath();c.moveTo(w/2,-h/2)
   for(let k=0;k<=10;k++)c.lineTo(w*(noise(n+k*13)*.18-.49),h*(k/10-.5))
   c.lineTo(w/2,h/2);c.closePath();c.clip()
   c.drawImage(sheet,160*j,448,160,496,-w/2,-h/2,w,h)
 }else c.drawImage(sheet,0,112*j,640,112,-w/2,-h/2,w,h)
 c.restore()
}
// 灯芯与涌泉在固定建筑上逐帧更新，镜像后取相反的局部横坐标。
const beacons={
 7:[0,-.06],9:[.11,.12],11:[-.03,.05],12:[.09,-.05],
 16:[.12,-.02],18:[-.08,-.02],21:[.07,.04],22:[0,.01],23:[.27,-.08],
 24:[.28,.24],25:[0,.23],26:[-.14,.09],27:[.1,-.24],28:[.02,-.04],
 29:[-.28,-.07],30:[0,.06],31:[0,-.16]
}
const glow={7:'#ffb23755',8:'#925bfc53',9:'#009bda66',11:'#ff662255',12:'#ff86423b',14:'#e33f9230',
 22:'#ffcc5538',25:'#59eefb47',26:'#ff762555',29:'#ed592438',30:'#ef512239',31:'#ffc97231'}
function lights(c,items,t,L,T,W,H){
 c.save()
 for(const {id,x,y,size,flip} of items){
   const [dx,dy]=beacons[id],d=flip?-size:size,u=x+dx*d,v=y+dy*size
   if(u<L-size*.4||u>L+W+size*.4||v<T-size*.3||v>T+H+size*.7)continue
   if(id===9||id===24||id===25||id===27){
     // 暗渠泉眼喷出气泡。水花只落在岩岸，不给通道画假横流。
     c.strokeStyle='#b8fafa';c.lineWidth=1
     for(let j=0;j<4;j++){
       const q=(t*.55+j*.25+Math.abs(x))%1
       c.globalAlpha=Math.sin(q*Math.PI)*.65
       c.beginPath();c.arc(u+Math.sin(5*q+j)*4,v-q*size*.4,1+1.3*q,0,tau);c.stroke()
     }
   }else{
     const r=size*(id===26?.21:.15),color=id===11||id===26?'#ff6d1e':'#ffd156'
     const g=c.createRadialGradient(0,0,0,0,0,r)
     g.addColorStop(0,color);g.addColorStop(1,color+'00')
     c.save();c.translate(u,v);c.fillStyle=g;c.globalAlpha=.53+.2*Math.sin(t*3+u)
     c.fillRect(-r,-r,r*2,r*2)
     if(id===26)c.fillRect(d*.28-r,-r,r*2,r*2)
     c.restore()
   }
 }
 c.restore()
}
function arena(c,sheet,index,x,y,w,h){
 const z=sheet.width/2
 c.drawImage(sheet,index*z+2,1,z-4,sheet.height-2,x,y,w,h)
}
module.exports={files,sites,water,ledge,slate,lights,beacons,glow,arena}
