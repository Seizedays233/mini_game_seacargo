'use strict'
// 万籁海沟。沿途的岩架、打捞设施与前景机关使用世界坐标，远景在水道下缓慢移动。
// 地貌按航程排列；深度图集中前五格是各段水色，随后是层岩和两个井底战场。
const files=['art/trench-life.png','art/trench-depths.jpg','art/trench-cliffs.png','art/trench-stations.png']
const sites=[
 {reef:[0,1,2,0,1],marks:[3,0,2,1],stone:'#08225e6e',lip:'#acceff',rim:0},
 {reef:[4,5,6,7,5],marks:[4,7,6,5],stone:'#190f32a1',lip:'#83658c',rim:1},
 {reef:[10,11,10,18,16],marks:[8,9,11,10],stone:'#020e31a3',lip:'#5374b0',rim:2},
 {reef:[12,13,16,17,12],marks:[14,13,15,12],stone:'#1a227982',lip:'#38eff6',rim:3},
 {reef:[18,19,16,23,18],marks:[20,21,15,22,19],stone:'#190c47a3',lip:'#8260c9',rim:3}
]
const glow=['#46baff68',null,'#46cbff65','#ffd15183','#f351324f',null,'#ff643361',null,'#ffa53869',null,
 '#3f8af547','#ffb9368c','#b377ff89','#3aedcd67','#28dffc59','#933bff68','#974df65c','#37e6ff76',
 null,'#9734ff94','#ffaa4492',null,null,'#a749ff54']
const tau=Math.PI*2,mod=(x,n)=>x-Math.floor(x/n)*n
function piece(c,sheet,id,x,y,w,h){
 const z=sheet.width/2
 c.drawImage(sheet,(id%2)*z+1,Math.floor(id/2)*z+1,z-2,z-2,x,y,w,h)
}
// 第六格的四边已做无缝过渡，沿岩层纹理平铺，避免井壁形成镜面对称的折线。
function slate(c,sheet,L,T,W,H){
 const size=410,z=sheet.width/2
 for(let u=Math.floor(L/size);u*size<L+W;u++)for(let v=Math.floor(T/size);v*size<T+H;v++){
   c.drawImage(sheet,z,z*2,z,z,u*size,v*size,size+.6,size+.6)
 }
}
// 两套 544 × 816 岩壁分别含四道横岩和竖崖。盐湖是阶梯状浅滩，井底是尖峭晶洞。
function ledge(c,sheet,i,x,y,ux,uy,vertical,flip,len,n,noise){
 const j=sites[i-5].rim
 const alt=vertical?(i===7&&noise(n+7)>.55?0:i===8&&noise(n+7)>.28?1:i===9?2:-1):
   i===9?3:i<=7&&noise(n+4)>.45?j:-1
 const index=alt<0?j:alt,start=alt<0?0:544
 const w=vertical?len*(.29+noise(n+41)*.08):len
 const h=vertical?len:len*(.16+noise(n+11)*.04)
 c.save()
 c.translate(x,y)
 c.rotate(vertical?Math.atan(-ux/uy):Math.atan(uy/ux))
 if(flip)c.scale(-1,1)
 if(vertical){
   // 岩层背面嵌入母岩，阴影面略向外错开。只动背缘，不裁掉悬灯和盐池的细节。
   c.beginPath();c.moveTo(w*.5,-h*.51)
   for(let k=0;k<13;k++)c.lineTo(w*(noise(n+k*13)*.23-.5),h*(k/12-.5))
   c.lineTo(w*.5,h*.51);c.closePath();c.clip()
   c.drawImage(sheet,start+136*index,384,136,432,-w/2,-h/2,w,h)
 }else c.drawImage(sheet,start,index*96,544,96,-w/2,-h/2,w,h)
 c.restore()
}
function water(c,sheet,i,L,T,W,H,t){
 const w=Math.max(W*1.42,H*.84),h=Math.max(H*1.12,W)
 const x=(w-W)*(.5+.37*Math.sin((L-125)*.0013))
 const y=(h-H)*(.5+.45*Math.sin(T*.0016))
 piece(c,sheet,i-5,L-x,T-y,w,h)
 const veil=c.createLinearGradient(0,T,0,T+H)
 veil.addColorStop(0,['#1288b729','#0b124d48','#02132b1c','#0f22733b','#12094163'][i-5])
 veil.addColorStop(.56,['#18519049','#2e133139','#13245227','#100e6842','#10073246'][i-5])
 veil.addColorStop(1,['#0315478e','#12092b8f','#080c2875','#13092d82','#1806334a'][i-5])
 c.fillStyle=veil;c.fillRect(L,T,W,H)
 if(i===8){
   // 不标作横流。这里是远处盐湖缓慢起伏的界面，真正推人的水流在机关层。
   c.beginPath()
   for(let j=0;j<16;j++){
     const x0=L+mod(j*143-L*.17+Math.sin(t*.75+j)*13,W+112)-85
     const y0=T-y+h*(.49+mod(j*11,17)*.027)+2*Math.sin(t+j)
     c.moveTo(x0,y0);c.quadraticCurveTo(x0+32,y0-2,x0+45+j%4*11,y0)
   }
   c.strokeStyle='rgba(141,255,255,.22)';c.lineWidth=1;c.stroke()
 }
}
// 颗粒分批描绘，不调用战斗随机数。海雪下沉，火山矿屑上升，井底仅留少量冷光。
function drift(c,i,L,T,W,H,t){
 const count=[66,26,12,21,38][i-5],speed=[13,-16,-6,3,-3][i-5]
 const color=['#def9ff','#ffb878','#a2e5ff','#adfffd','#c39fff'][i-5]
 c.save();c.fillStyle=color
 for(let n=0;n<2;n++){
   const r=n?1.36:.78
   c.beginPath()
   for(let j=0;j<count;j++){
     const k=j+103*n,v=speed*(.5+(k%7)/7)
     const x=L-15+mod(k*273.7-L*(.54+n*.26)+11*Math.sin(k+t*.61)+(i===8?t*8:0),W+30)
     const y=T-15+mod(k*718.1+k*k*2.75-T*(.57+n*.23)+v*t,H+30)
     c.moveTo(x+r,y);c.arc(x,y,r,0,tau)
   }
   c.globalAlpha=(n?.34:.57)*(i===5?1:.76);c.fill()
 }
 c.restore()
}
// 海图上的听雪铃、热泉口、井架灯和洞口。挂点随贴图共同镜像，远景不参与判定。
const beacons={
 3:[.265,.06,'#ffcf62'],4:[.125,-.21],6:[.22,-.25],
 8:[.14,-.15,'#ffb73a'],11:[.14,-.11,'#ffb73a'],
 14:[.08,.035,'#6cffff'],19:[0,.08,'#ad61ff'],20:[.05,.1,'#ffc455']
}
function lights(c,items,t,L,T,W,H){
 c.save()
 for(const p of items){
   const {size,id}=p,[u,v,tint]=beacons[id]
   const x=p.x+(p.flip?-u:u)*size,y=p.y+v*size
   if(x<L-34||x>L+W+34||y<T-32||y>T+H+size)continue
   if(tint){
     const r=size*(.18+.035*Math.sin(2.6*t+x))
     const g=c.createRadialGradient(x,y,0,x,y,r)
     g.addColorStop(0,tint);g.addColorStop(1,tint+'00')
     c.globalAlpha=.55;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
   }else{
     // 黑烟顺浮力离开喷口。只在岩壁上画暗烟，水道内的危险喷流另有橙色预警。
     for(let j=6;j>=0;j--){
       const q=mod(t*.53+j/7+x,1)
       c.globalAlpha=(1-q)*.68;c.fillStyle=j%2?'#151736':'#26294d'
       c.beginPath();c.arc(x+q*(9+5*Math.sin(t*2+j)),y-size*.58*q,size*(.036+q*.098),0,tau);c.fill()
     }
   }
 }
 c.restore()
}
function arena(c,sheet,b,t){
 const shaft=b.deep===7
 const w=b.halfX+16,h=b.halfY+13
 c.save()
 // 保留正中出入口和实际战斗边界。两侧岩壁延伸到镜头外，收掉贴图的直角。
 c.beginPath()
 c.moveTo(w,h-15);c.lineTo(w-13,h);c.lineTo(118,h-3);c.lineTo(102,h-16)
 c.lineTo(-102,h-16);c.lineTo(-118,h-3);c.lineTo(-w+13,h);c.lineTo(-w,h-15)
 c.lineTo(-w,-h+15);c.lineTo(-w+13,-h);c.lineTo(-118,-h+3);c.lineTo(-102,-h+16)
 c.lineTo(102,-h+16);c.lineTo(118,-h+3);c.lineTo(w-13,-h);c.lineTo(w,-h+15)
 c.closePath()
 c.clip()
 piece(c,sheet,shaft?6:7,-w,-h,w*2,h*2)
 for(const d of [-1,1])for(const end of [-1,1]){
   const x=d*w*(shaft?.575:.8),y=end*h*(shaft?.68:.8)
   const light=c.createRadialGradient(x,y,0,x,y,shaft?23:46)
   light.addColorStop(0,shaft?'#ffbd46':'#886bff')
   light.addColorStop(1,shaft?'rgba(255,145,23,0)':'rgba(63,152,255,0)')
   c.globalAlpha=.38+.2*Math.sin(t*2.2+d+end*2)
   c.fillStyle=light;c.fillRect(x-48,y-48,96,96)
 }
 c.globalAlpha=1
 drift(c,b.deep,-w,-h,w*2,h*2,t)
 c.restore()
}
module.exports={files,sites,glow,water,slate,ledge,drift,beacons,lights,arena}
