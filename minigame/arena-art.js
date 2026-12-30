'use strict'
// 场景坐标以首领房中心为原点。活动范围始终为 360 × 400，中央只铺低反差的水下倒影和地纹。
const {PI,sin,cos}=Math,tau=2*PI,sides=[-1,1],ink='#071829'
module.exports=function arenaArt(c,{line,box,ring,gradient}){
 function shape(points,fill,edge,w=1){
   c.beginPath();c.moveTo(...points[0])
   for(let i=1;i<points.length;i++){
     const p=points[i]
     if(p.length===2)c.lineTo(...p)
     else if(p.length===4)c.quadraticCurveTo(...p)
     else c.bezierCurveTo(...p)
   }
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function glow(x,y,r,color){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function rim(x,y,r,a,b,color,w){
   c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 // 蟹不让的海关检查道。两侧是装甲板、交通信号和嵌进墙里的液压撑杆。
 function checkpoint(t){
   const steel=gradient(-206,412,'#39798a','#193f51')
   box(-193,-210,386,420,15,ink,'#427883',2)
   box(-181,-201,362,402,8,gradient(-200,400,'#194858','#0d3245'),'#71afae',2)
   for(let j=-2;j<2;j++){
     const y=j*99
     box(-108,y+2,216,96,7,'#123e50','#285365',1.4)
     for(const d of sides)for(const v of [10,90])ring(d*99,y+v,2.2,'#264f5e')
   }
   // 锚形通行印记
   c.save();c.globalAlpha*=.25
   const paint='#60a6a5'
   ring(0,0,71,'#0b273a',paint,3)
   ring(0,-37,10,null,paint,7);line(0,-27,0,44,paint,8);line(-21,-17,21,-17,paint,7)
   shape([[-43,13],[-26,55,26,55,43,13]],null,paint,8)
   for(const d of sides){
     c.save();c.scale(d,1);shape([[25,17],[51,4],[50,31]],paint);c.restore()
     for(let i=0;i<2;i++)shape([[-31,d*(130+i*19)],[0,d*(117+i*19)],[31,d*(130+i*19)]],null,paint,6)
   }
   c.restore()
   for(const d of sides){
     c.save();c.scale(d,1)
     box(116,-199,41,398,6,'#102c3c','#255364',2)
     for(let i=-5;i<=5;i++)line(126,i*35+7,146,i*35-6,'#284754',9)
     box(165,-202,23,404,6,steel,ink,2)
     line(178,-199,178,199,'#81aeb3',3)
     for(const j of [-1,0,1]){
       const y=j*140
       shape([[188,y-61],[160,y-61],[150,y-51],[150,y+51],[160,y+61],[188,y+61]],steel,ink,3)
       line(153,y-49,153,y+48,'#528394',2)
       for(const v of sides){
         ring(167,y+v*50,4,'#244756',ink,1.5)
         line(166,y+v*50-1,168,y+v*50+1,'#9bbdc5',1.2)
       }
       box(159,y-40,22,80,5,'#0a2330','#1e4856',2)
       if(j===0){
         for(let k=-1;k<=1;k++){
           const lit=k===1
           ring(170,k*24,8,lit?'#4dbbb4':'#335269','#020f20',2)
           rim(170,k*24,5,3.5,4.85,lit?'#a3fada':'#62808b',1.6)
         }
         glow(170,24,19,'rgba(92,255,221,'+(.2+.08*sin(t*3))+')')
       }else for(let i=-2;i<=2;i++)line(164,y+i*14+4,176,y+i*14-4,'#c29249',6)
     }
     c.restore()
   }
 }
 // 灯母脚下是航标塔的分瓣透镜。只有柔和的反射光旋转，避开激光预警的红橙色。
 function lighthouse(t){
   box(-193,-210,386,420,45,'#0d1d39','#53749f',3)
   box(-181,-199,362,398,32,gradient(-195,390,'#1d325f','#121d40'),'#4c77a1',2)
   const lens=c.createRadialGradient(0,0,27,0,0,159)
   lens.addColorStop(0,'#234770');lens.addColorStop(.57,'#16325b');lens.addColorStop(1,'#2b4475')
   ring(0,0,168,'#0f2240','#607cac',2)
   ring(0,0,158,lens,'#3e5d96',3)
   for(let i=0;i<16;i++){
     c.save();c.rotate(i*tau/16)
     shape([[-2,46],[-2,156],[-29,153]],'#638ada15')
     line(0,52,0,158,'#102945',2)
     line(2,73,2,155,'#365783')
     ring(0,163,2.1,'#6a91b6')
     c.restore()
   }
   for(const r of [42,51,106,113,149])ring(0,0,r,null,'#597cac5e',2)
   c.save();c.rotate(t*.19)
   for(const d of sides){
     c.rotate(PI)
     shape([[-10,0],[-43,148],[3,161,52,146],[12,0]],gradient(5,151,'#85c4ef02','#84cbed26'))
     rim(0,0,155,1.27,1.83,'#83cee65e',3)
   }
   c.restore()
   ring(0,0,33,'#244470','#45608a',2)
   shape([[-23,0],[-6,-5],[0,-27],[6,-5],[23,0],[6,5],[0,27],[-6,5]],'#5777a2')
   for(const d of sides)for(const v of sides){
     c.save();c.scale(d,v)
     shape([[186,52],[128,122],[82,192],[158,200],[187,180]],'#17294a','#395179',3)
     for(const x of [0,16,32])line(172,80+x,110+x,175,'#38557a',3)
     ring(152,154,27,'#0a1b34','#9a855d',3)
     ring(152,154,20,'#213a6c','#577bb6',2)
     ring(152,154,13,gradient(141,26,'#a8ebe6','#5874c2'),'#0e2555',2)
     rim(152,154,9,3.4,4.8,'#cefffa',2.3)
     glow(152,154,47,'rgba(100,218,255,.27)')
     c.restore()
   }
 }
 // 万响的巢穴。深处只有浮游生物和鱼骨，轮廓留给能挡住吸力的实体礁石。
 function abyss(t){
   box(-193,-210,386,420,36,'#090e23','#342e4c',3)
   box(-181,-201,362,402,22,gradient(-200,400,'#1a2349','#0d112c'),'#433962',2)
   for(const d of sides){
     c.save();c.scale(d,d)
     shape([[33,-200],[63,-140,37,-97,86,-41],[162,38,73,73,109,145],[139,193],[180,180],[180,-184],[150,-200]],'#161836')
     shape([[96,-198],[93,-146,71,-118,123,-72],[171,-17,103,66,148,115],[163,168],[182,173],[182,-176],[151,-198]],'#232046')
     for(let i=0;i<8;i++){
       const y=i*46-184,x=159+10*cos(8*i)
       shape([[191,y],[x+8,y+3],[x-4,y+28],[x+11,y+54],[191,y+45]],gradient(y,51,'#38385f','#131d3c'),ink,2)
       shape([[190,y+1],[x+9,y+4],[x-2,y+24],[x+13,y+16]],'#445580')
     }
     for(const v of [-102,105]){
       c.save();c.translate(171,v)
       for(let j=0;j<3;j++){
         const x=j*11-24,y=-28+j*17
         shape([[0,17],[-1,5,x+1,8,x,y]],null,'#121532',9)
         shape([[0,17],[-1,5,x+1,8,x,y]],null,'#635791',5)
         ring(x,y,4,'#75c5d3','#2f2c64',1.5)
       }
       glow(-19,-17,34,'#8e6bff49')
       c.restore()
     }
     c.restore()
   }
   c.save();c.translate(-45,62);c.rotate(-.62)
   const bone='#273052'
   line(-54,0,63,0,bone,4)
   for(let j=0;j<7;j++){
     const x=30-j*12,h=23-j*2
     for(const d of sides)shape([[x,0],[x+3,d*h*.65,x-11,d*h]],null,bone,3)
   }
   shape([[42,-21],[65,-19,82,-6,85,0],[79,11,51,23,39,16],[47,5,42,-21]],bone)
   ring(56,-7,6,'#121936')
   shape([[-46,0],[-71,-13],[-66,0],[-71,13]],bone)
   c.restore()
   for(let i=0;i<37;i++)ring(139*sin(i*7.5+t*.08),169-(t*3+i*133)%338,.6+(i%5)*.29,'#8077c85e')
 }
 // 末班寄存处。地面是环形分拣带，客人放箱子的柜门沿两侧排开。
 function claim(){
   box(-193,-210,386,420,16,'#131a32','#745864',3)
   box(-180,-200,360,400,12,gradient(-200,400,'#37334e','#1d233d'),'#ac8258',2)
   box(-145,-178,290,356,73,'#10192c','#77646a',3)
   box(-120,-153,240,306,49,null,'#312f4c',41)
   box(-98,-131,196,262,27,gradient(-132,260,'#343954','#25263d'),'#725763',2)
   for(const d of sides){
     c.save();c.scale(d,d)
     for(let i=-4;i<=4;i++){
       const y=22*i
       box(103,y-8,34,17,4,'#42405d','#1f283e',1.5)
       line(108,y-6,132,y-6,'#524d67',1)
     }
     for(let i=-3;i<=3;i++)box(i*22-8,136,17,34,4,'#42405d','#1f283e',1.5)
     for(const v of sides){
       c.save();c.translate(v*72,105);c.scale(v,1)
       for(let j=0;j<4;j++){
         c.rotate(PI/10)
         line(33,0,64,0,'#1c223c',3)
       }
       c.restore()
     }
     // 柜门压在滚带外沿，识别灯留在槽内，避免看起来像场中的拾取物。
     for(let i=0;i<6;i++){
       const y=-179+i*60
       box(149,y,38,57,5,'#452b3a',ink,2)
       box(152,y+2,32,51,4,gradient(y+2,51,'#b07656','#703848'),'#301e34',1.5)
       line(155,y+4,181,y+4,'#cf9c66',1.3)
       box(159,y+10,18,8,1,'#d3ab79','#55353b',1)
       line(163,y+14,173,y+14,'#795249',1.5)
       box(156,y+24,7,13,3,'#362839',ink)
       ring(159.5,y+28,1.8,'#d8ab67')
       for(const h of [42,46])line(162,y+h,176,y+h,'#462338',2)
     }
     c.restore()
   }
   // 箱签的水印
   c.save();c.rotate(-.45)
   const dye='#464563'
   shape([[-33,-30],[-12,-53],[12,-53],[33,-30],[33,56],[-33,56],[-33,-30]],'#2c2f49',dye,4)
   ring(0,-33,7,null,dye,3)
   for(const y of [-5,9])line(-17,y,17,y,dye,4)
   for(let i=-3;i<=3;i++)line(i*6,28,i*6,42,dye,i%2?4:1)
   c.restore()
 }
 function blossom(x,y,k){
   c.save();c.translate(x,y);c.scale(k,k)
   for(let j=0;j<5;j++){
     c.rotate(tau/5)
     shape([[0,0],[-14,-8,-10,-23,0,-17],[10,-23,14,-8,0,0]],'#3b7384','#225569',1.5)
     line(0,-4,0,-10,'#6a97a0',1.4)
   }
   ring(0,0,5,'#3d6075','#78a4a9',2)
   c.restore()
 }
 // 一壶春茶楼。梅枝只画在釉面下，暖色窗棂衬着角几和青花茶盏。
 function salon(){
   box(-193,-210,386,420,23,'#3e2435','#ad764c',2)
   box(-182,-201,364,402,18,gradient(-192,398,'#18394b','#112839'),'#cf9554',2)
   box(-151,-179,302,358,30,'#122f43','#416577',2)
   box(-142,-170,284,340,24,gradient(-173,347,'#1a4355','#103148'),'#345a70',1.5)
   c.save();c.globalAlpha*=.32
   for(const d of sides){
     c.save();c.scale(d,d)
     // 内框回纹
     for(let i=-3;i<=3;i++){
       const y=i*37
       shape([[141,y-16],[131,y-16],[131,y+9],[120,y+9],[120,y-5],[126,y-5]],null,'#72a8ac',2)
     }
     shape([[-132,142],[-91,76,-49,112,82,22],[-6,95,-101,111,-111,152]],'#122e4f')
     shape([[-73,101],[-46,85,-77,70,-23,38]],null,'#122e4f',4)
     shape([[11,63],[57,57,83,71,113,52]],null,'#122e4f',3)
     for(const [x,y,a] of [[-54,71,-.45],[-51,60,1.5],[25,55,.6],[38,45,-.65],[78,61,1.75],[-79,108,2.3]]){
       c.save();c.translate(x,y);c.rotate(a)
       shape([[0,0],[-15,-19,3,-23,0,-32],[15,-20,7,-5,0,0]],'#174567')
       shape([[0,-1],[4,-10,2,-20]],null,'#3f7482',1.5)
       c.restore()
     }
     blossom(-86,103,1.07);blossom(-29,44,.78);blossom(67,30,1.31);blossom(98,57,.63)
     c.restore()
   }
   c.restore()
   for(const d of sides){
     c.save();c.scale(d,1)
     box(158,-191,30,382,7,'#222b3c','#79443b',4)
     for(let j=-3;j<=3;j++){
       const y=j*34
       shape([[161,y],[173,y-17],[185,y],[173,y+17],[161,y]],null,'#97534a',4)
       ring(173,y,3,'#a47c46')
     }
     for(const x of [157,188])line(x,-185,x,185,'#be8556',2)
     for(const v of sides){
       c.save();c.translate(162,v*153);c.globalAlpha*=.70
       // 固定在木几上的茶盏压暗处理，和场上临时出现的亮色攻击目标区分。
       glow(0,0,52,'#ec983d42')
       box(-25,-18,50,40,8,'#542e36',ink,2)
       box(-25,-21,50,37,8,gradient(-21,37,'#9a5850','#693640'),'#ba8253',1.7)
       shape([[-20,4],[-20,14,20,14,20,4],[20,-4,-20,-4,-20,4]],'#6c9cb0','#1b2948',2)
       shape([[-16,3],[-14,8,14,8,16,3]],null,'#234876',2)
       shape([[-15,-8],[-13,10,13,10,15,-8]],gradient(-8,14,'#c5dde1','#5594b6'),'#12294a',2)
       shape([[-10,-5],[-7,2,-3,-1,0,-4],[3,-1,7,2,10,-5]],null,'#204b80',2)
       shape([[-15,-8],[-15,-15,15,-15,15,-8],[15,-2,-15,-2,-15,-8]],'#ab663a','#bdd6da',2)
       line(-7,-9,-2,-10,'#e3af70',1.5)
       c.restore()
     }
     c.restore()
   }
 }
 // 卷师傅的收线井。绳子只沿井壁走，画面中间的索道属于实际技能。
 function shaft(t){
   const mouth=(w,h,cut)=>[[-w,-h+cut],[-w+cut,-h],[w-cut,-h],[w,-h+cut],[w,h-cut],[w-cut,h],[-w+cut,h],[-w,h-cut]]
   shape(mouth(193,210,25),ink,'#485b58',2)
   shape(mouth(180,199,29),'#203e40','#809384',2)
   for(let i=0;i<4;i++){
     const w=151-i*28,h=182-i*37
     shape(mouth(w,h,54-i*9),['#173435','#102c33','#0c252e','#081e2a'][i],i?'#21404a':'#3f5c54',i?2:5)
     if(i<3)for(const d of sides)for(const v of sides){
       line(d*(w-37),v*(h-16),d*(w-57),v*(h-48),'#0a2130',8)
       line(d*(w-36),v*(h-16),d*(w-56),v*(h-48),'#274847',2)
     }
   }
   for(let i=0;i<21;i++){
     const y=160-(i*89+t*8)%320
     ring(121*cos(i*2.53),y,1+i%3*.61,'#58baa94a')
   }
   for(const d of sides){
     c.save();c.scale(d,1)
     box(158,-166,30,332,6,'#122630','#596456',2)
     line(174,-171,174,171,'#845a35',11)
     for(let i=-8;i<=8;i++)line(170,i*12+3,178,i*12-3,'#c29050',3)
     for(const v of sides){
       const y=v*144
       line(161,y,108,v*192,'#152633',14)
       line(161,y,108,v*192,'#895936',8)
       ring(156,y,30,'#0a1b27','#736244',2)
       ring(156,y,25,gradient(y-25,50,'#bfa16b','#654031'),ink,2)
       ring(156,y,20,'#222e36','#543b2e',2)
       c.save();c.translate(156,y);c.rotate(t*.4)
       for(let j=0;j<6;j++){
         c.rotate(tau/6);line(0,0,0,19,'#826644',5)
       }
       ring(0,0,10,'#c19051',ink,2);ring(0,0,5,'#684532')
       line(-2,0,2,0,'#e1ae61',2)
       c.restore()
     }
     c.restore()
   }
 }
 const scenes={2:checkpoint,4:lighthouse,7:shaft,9:abyss,13:claim,17:salon}
 // 弧形石基藏在门柱之下。保留两端 208 宽的通道，开门时能直接看见外侧水巷。
 function kilnRoom(id,sheet){
   c.save()
   shape([[-193,-178],[-193,-210,-160,-210],[-110,-210],[-104,-200],[104,-200],[110,-210],
     [160,-210],[193,-210,193,-178],[193,178],[193,210,160,210],[110,210],[104,200],
     [-104,200],[-110,210],[-160,210],[-193,210,-193,178],[-193,-178]],null,'#071b36',5)
   c.clip()
   const salon=id===17
   require('./kiln-scene').arena(c,sheet,salon?1:0,-193,-210,386,420)
   // 轨道两端压进岩壁，茶楼则以红木穿枋接住屏风，两道门均与侧墙连成整体。
   for(const d of sides)for(const v of sides){
     c.save();c.scale(d,v);c.translate(126,197)
     if(salon){
       const wood='#38162b'
       box(0,-7,42,14,3,gradient(-7,14,'#d8723a','#702135'),wood,2)
       line(2,-4,37,-4,'#ffca6d',1.2)
       for(let i=0;i<4;i++){
         const x=7+i*8
         shape([[x-3,0],[x,-3],[x+3,0],[x,3]],'#412037','#ee9b40',1)
       }
       box(35,-10,10,20,3,'#b14430',wood,2)
       ring(40,0,3.2,'#eba541',wood,1.3)
     }else{
       box(-2,-9,41,18,5,'#754536',ink,2)
       box(1,-6,38,12,3,'#122741','#e0a958',1.5)
       for(let i=0;i<4;i++)line(7+i*7,-3,7+i*7,3,'#435778',4)
       ring(36,0,10,'#392032',ink,2)
       ring(36,0,7,'#915238','#edbc5d',2)
       line(34,2,38,-2,'#faec96',2)
     }
     c.restore()
   }
   c.restore()
 }
 const lights={
   13:[[-152,-133],[-158,-6],[-151,121],[153,-133],[157,-13],[154,121]],
   17:[[-162,-134],[-163,0],[-162,133],[162,-134],[163,0],[162,133]]
 }
 function tide(id,t){
   // 水泡只在两边上浮，中心保留给首领的攻击和预警。
   for(const [x,y] of lights[id]){
     const f=.22+.085*sin(t*2.6+x+y)
     glow(x,y,id===13?22:27,'rgba(255,168,55,'+f+')')
   }
   for(const d of sides){
     for(let j=0;j<5;j++){
       const a=(t*.1+j*.61+d*.17+1)%1
       const x=d*(139+4*sin(j*2+t*1.4)),y=165-a*330
       ring(x,y,1.1+j*.32,null,'rgba(172,245,255,'+(.48*sin(PI*a))+')',.8)
     }
     if(id===17){
       // 梅瓶的落瓣顺水打旋，离开檐下便隐去。
       for(let j=0;j<3;j++){
         const q=(1+t*.19+d*.3+j*.37)%1
         c.save()
         c.translate(d*(157-34*q+5*sin(q*tau)),j*132-100+44*q)
         c.rotate(d*q*8)
         c.globalAlpha*=.6*sin(q*PI)
         shape([[-3,0],[1,-4,3,0],[0,3,-3,0]],'#f492c2')
         c.restore()
       }
     }
   }
 }
 // 动态部分仍逐帧叠加，静态底图可在两扇门锁定后复用。
 function animate(b,t,sheet){
   c.save();c.lineCap=c.lineJoin='round'
   if(sheet)tide(b.tea,t)
   else if(b.tea===13){
     for(let i=0;i<6;i++){
       const y=-164+i*60,col=(i+Math.floor(t*3))%6?'#685766':'#d1af70'
       for(const d of sides)line(143*d,y*d,143*d,(y+12)*d,col,3)
     }
   }else if(b.tea===17){
     c.globalAlpha*=.70
     for(const d of sides)for(const v of sides){
       const u=3*sin(2*t+v*d)
       c.save();c.scale(d,1);c.translate(162,v*153)
       shape([[-3,-16],[-10+u,-22,6+u,-23,u,-30]],null,'#bbd8d6a0',1.6)
       c.restore()
     }
   }
   c.restore()
 }
 function floor(b,t=0,still=false,sheet){
   c.save();c.lineCap=c.lineJoin='round'
   const scene=scenes[b.tea||b.deep||(b.big?4:2)]||checkpoint
   if(sheet&&b.tea)kilnRoom(b.tea,sheet)
   else scene(t)
   c.restore()
   if(!still&&b.tea)animate(b,t,sheet)
 }
 floor.animate=animate
 return floor
}
