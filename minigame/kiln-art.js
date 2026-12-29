'use strict'
// 白瓷货站、末班寄存区、沸泉茶街。海床与地板由 seascape 缓存。
// 水道内只留低反差的金属板、砖纹与窑印。
const palettes=[
 ['#062b43','#184b66','#437ca2','#cff6ff','#20677c','#246b82','#588faa','#b7f6fd'],
 ['#072439','#153855','#316280','#90daee','#19506b','#1e5670','#447e99','#7ed5eb'],
 ['#102339','#373958','#725155','#ffd599','#205969','#245d6a','#51838c','#ffc271'],
 ['#131e37','#342c49','#88504d','#f6b162','#303b5e','#364161','#696889','#ffbd70'],
 ['#091c2f','#18364c','#315377','#7cdbc9','#185065','#1c556c','#407886','#7edbc9'],
 ['#24162e','#4e2843','#9e4f47','#ffb569','#43394e','#463d51','#7e6772','#ff975a'],
 ['#072738','#133d47','#347063','#fbd993','#145e61','#1d6466','#508a80','#ffcf85'],
 ['#111c38','#322842','#924a42','#ffce82','#283e52','#2a4358','#65667a','#ffbd6c']
]
const colors=['#99f1ee','#b6eaff','#ffdb96','#ffd18e','#ffb882','#97dacf','#ffb766','#bdeca5','#ffdc88']
const ink='#05192e',amber='#ffb636',cream='#fff0b5',aqua='#8affea'
const tau=Math.PI*2,{sin,cos}=Math
const brushes=new WeakMap()
function paint(c){
 if(brushes.has(c))return brushes.get(c)
 function fill(f,b,d=2){
   if(f){c.fillStyle=f;c.fill()}
   if(b){c.strokeStyle=b;c.lineWidth=d;c.stroke()}
 }
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function box(x,y,w,h,r,f,b,d){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
   c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
   c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();fill(f,b,d)
 }
 function line(x,y,u,v,k,d=1.5){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);fill(null,k,d)}
 function dot(x,y,r,f,b,d){c.beginPath();c.arc(x,y,r,0,tau);fill(f,b,d)}
 function oval(x,y,w,h,f,b,d){
   c.save();c.translate(x,y);c.scale(1,h/w);dot(0,0,w,f,b,d);c.restore()
 }
 function poly(f,b,d,...a){
   c.beginPath();c.moveTo(a[0],a[1])
   for(let n=2;n<a.length;n+=2)c.lineTo(a[n],a[n+1])
   c.closePath();fill(f,b,d)
 }
 function glow(x,y,r,k){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,k);g.addColorStop(1,'rgba(255,132,36,0)')
   dot(x,y,r,g)
 }
 function flower(x,y,r,k,m){
   c.save();c.translate(x,y)
   for(let n=0;n<5;n++){oval(0,-r*.67,r*.3,r*.45,k);c.rotate(tau/5)}
   dot(0,0,r*.27,m);c.restore()
 }
 // 白瓷胎上有双圈钴蓝线、五瓣梅与一笔釉光，壶嘴始终朝货箱外侧。
 function pot(x,y,z,spout=false){
   c.save();c.translate(x,y);c.scale(z,z)
   oval(0,23,23,7,'#0a223c')
   if(spout){
     dot(22,-2,11,null,ink,10);dot(22,-2,11,null,'#aed7cf',5)
     poly('#ddfff3',ink,3,-17,6,-27,0,-37,-17,-28,-16,-20,-9,-13,-10)
     line(-38,-17,-28,-16,'#4266b0',5)
   }
   box(-13,17,26,7,3,'#9bbfd2',ink)
   oval(0,1,22,21,'#78b1c6',ink,3);oval(-2,-2,19,18,'#cfebde')
   line(-14,-14,14,-14,'#365f99',4)
   line(-13,15,13,15,'#244777',3)
   for(const d of [-1,1]){
     line(5*d,7,15*d,0,'#245394',1.7)
     oval(12*d,6,5,2,'#426494')
   }
   flower(0,1,7,'#305ba9','#eedb99')
   oval(-12,-7,4,3,'#fff')
   box(-13,-24,26,7,3,'#8faebe',ink)
   box(-15,-27,30,7,3,'#e5f7e9','#244474',3)
   line(-10,-24,5,-24,'#669cc0',2)
   if(spout)dot(0,-30,4,amber,ink,2)
   c.restore()
 }
 function bale(x,y,z,open){
   c.save();c.translate(x,y);c.scale(z,z)
   box(-31,-24,62,54,5,'#071829')
   box(-30,-25,60,48,4,'#804c36',ink,3)
   box(-25,-20,50,38,3,open?'#463340':'#996343','#60392e')
   if(open)pot(0,-9,.79)
   else{
     for(const d of [-1,1])line(-22,d*15,22,-d*15,'#663c34',7)
     line(-22,14,22,-16,'#ca8b53',4)
   }
   box(-30,10,60,13,2,'#c9874a',ink,2)
   line(-26,12,26,12,'#f3be74',2)
   for(const d of [-1,1]){
     box(d*23-3,-23,6,46,2,'#28546a',ink,1.5)
     for(const h of [-18,17])dot(d*23,h,1.8,'#9fbfc0')
   }
   c.restore()
 }
 function locker(x,y,z,tag){
   c.save();c.translate(x,y);c.scale(z,z)
   box(-33,-26,66,52,4,'#593647',ink,3)
   box(-29,-22,58,42,4,'#b26a4c','#4d3243')
   box(-25,-17,50,32,2,'#633b3e')
   line(-26,-20,26,-20,'#e39b69',2.3)
   box(-8,-9,16,19,3,'#282640','#d08e5f')
   dot(0,-5,3,'#f3bd69');line(0,-4,0,3,'#f3bd69',3)
   if(tag){
     line(0,-5,14,-7,cream,1)
     c.translate(14,-7);c.rotate(-.43)
     box(-5,-3,12,21,2,'#ffb657',ink,1.4);dot(1,1,2,'#703e43')
     for(let i=0;i<2;i++)line(-2,8+i*4,4,8+i*4,'#733d47',1.6)
   }
   c.restore()
 }
 function lantern(x,y,z,t){
   c.save();c.translate(x,y);c.scale(z,z);c.rotate(.08*sin(t*1.7+x*.1))
   line(0,-12,0,28,ink,4);line(0,12,0,26,'#d54939',2)
   glow(0,0,38,'rgba(255,152,48,.57)')
   oval(0,0,13,16,'#a82e32',ink,3)
   oval(0,-1,10,14,'#f35731');oval(0,-1,6,14,'#ffa845')
   oval(-1,-6,3,5,'#ffe993')
   for(const h of [-17,13])box(-8,h,16,5,2,'#ce843a',ink,1.6)
   dot(0,21,2.7,'#f9ca4d')
   c.restore()
 }
 function roof(x,y,z,blue){
   c.save();c.translate(x,y);c.scale(z,z)
   box(-45,-24,90,45,3,'#702c2d',ink,4)
   for(const d of [-1,1]){
     box(21*d-12,1,24,16,1,'#d98449',ink)
     line(21*d-9,7,21*d+9,7,'#723934',2);line(21*d,2,21*d,16,'#723934',2)
   }
   poly(blue?'#285354':'#353653',ink,4,-54,-6,-36,-33,36,-33,54,-6,24,0,-24,0)
   for(let j=-5;j<=5;j++){
     const v=1-Math.abs(j)
     line(j*6,-29,j*9,v-4,ink,9)
     line(j*6,-29,j*9,v-4,blue?'#429083':'#646386',6)
     line(j*6-1,-28,j*9-1,v-9,blue?'#85b09d':'#9094a7',1.5)
     dot(j*9,v-4,4,blue?'#4a8387':'#535078',ink,1.6)
   }
   box(-42,-35,84,7,3,'#dd9463',ink)
   for(const d of [-1,1])dot(d*42,-34,5,'#b96439',ink)
   c.restore()
 }
 function kiln(x,y,z){
   c.save();c.translate(x,y);c.scale(z,z)
   box(-18,-38,36,42,4,'#6e3842',ink,4)
   box(-24,-40,48,11,4,'#bb6042',ink,3)
   dot(0,3,31,'#894342',ink,4)
   dot(0,6,22,'#402032','#d17c50',5)
   for(let n=-2;n<=2;n++)line(20*sin(n*.63),5-21*cos(n*.63),27*sin(n*.63),5-28*cos(n*.63),ink,3)
   oval(0,9,17,12,'#e34f25');oval(-3,8,11,9,'#ffb435');oval(-1,11,7,5,'#ffe78b')
   for(let j=-1;j<=1;j++)line(9*j,-6,9*j,23,'#3e2541',4)
   glow(0,2,50,'rgba(255,105,17,.45)')
   box(-33,19,66,11,3,'#5c3e48',ink,3)
   c.restore()
 }
 // 货区按实际设施布置。每块 602 × 609 场景和 seascape 的缓存同尺寸。
 // 管道、封闭货舱和海床是静态背景，避开实时图层。
 function cargoYard(i,px,py){
   c.save();c.translate(px,py)
   c.lineCap=c.lineJoin='round'
   const blue='#478ba1',pale='#acd7d7',rust='#ba6942',iron='#15324a',beam='#d49a4f'
   // 两条封闭的输送管穿过礁群。瓷器装在防震舱里，透过观察窗可见。
   function reef(x,y,z,color){
     c.save();c.translate(x,y);c.scale(z,Math.abs(z))
     for(let j=0;j<5;j++){
       const u=(j-2)*10,h=29+(x*7+j*23)%42
       c.beginPath();c.moveTo(0,5)
       c.bezierCurveTo(u*2-20,-20,u*.45,-h*.7,u*1.8,-h)
       c.bezierCurveTo(u*.45+8,-h*.6,u*2+8,-23,6,4)
       fill(j%2?'#0c5366':'#187179',iron,1.1)
     }
     for(const [u,v,r] of [[-22,4,20],[19,4,27],[0,-2,17],[38,14,10]]){
       poly('#11314b',ink,2.6,u-r,v,u-r*.6,v-r*.68,u+r*.42,v-r*.88,u+r,v,u+r*.62,v+r*.6,u-r*.73,v+r*.44)
       poly('#25526a',null,0,u-r,v,u-r*.6,v-r*.68,u+r*.42,v-r*.88,u+r*.65,v-r*.5,u-r*.3,v-r*.39)
     }
     if(z<0){
       for(const [u,v,r] of [[-15,-37,7],[-29,-24,6],[-7,-19,5]]){
         box(u-r,v,2*r,4-v,r,color,ink,2)
         line(u-r+3,v+3,u-r+3,-5,'#f4cbab',1.4)
         oval(u,v,r+1,r*.63,color,ink,2);oval(u,v,r-2,r*.35,iron)
       }
     }else{
       for(const [k,w] of [[ink,9],[color,5]]){
         line(-19,3,-22,-22,k,w);line(-22,-22,-14,-34,k,w)
         line(-20,-9,-8,-17,k,w);line(-8,-17,-8,-23,k,w)
         line(-22,-18,-34,-23,k,w);line(-34,-23,-35,-32,k,w)
         line(-21,-24,-23,-32,k,w)
       }
       for(const [u,v] of [[-14,-34],[-8,-23],[-35,-32],[-23,-32]])dot(u-1,v-1,1.4,'#f3dec3')
     }
     for(const [u,v,r] of [[13,-6,7],[24,-3,5],[19,3,4]]){
       dot(u,v,r,'#458895',ink,1.6);dot(u,v,r*.52,'#15374c')
       line(u-2,v-r+1,u+1,v-r+1,pale,1.2)
     }
     c.restore()
   }
   function tube(x,y,len,vertical){
     c.save();c.translate(x,y);if(vertical)c.rotate(Math.PI/2)
     rect(0,-34,len,73,'#051b3180')
     const glass=c.createLinearGradient(0,-33,0,33)
     for(const [u,col] of [[0,'#155675'],[.16,'#45aabb'],[.34,'#1b7290'],[.67,'#104367'],[1,'#062439']])glass.addColorStop(u,col)
     rect(0,-32,len,64,glass)
     for(const d of [-1,1]){
       rect(0,d*32-3,len,6,ink)
       rect(0,d*31-1,len,2,blue)
       rect(0,d*14-2,len,4,'#052a46')
       rect(0,d*14-2,len,1,pale)
     }
     for(let u=53;u<len-12;u+=101){
       box(u-8,-37,16,74,4,iron,ink,2)
       box(u-5,-34,10,67,3,blue,ink,1.4)
       line(u-2,-29,u-2,19,pale,1.4)
       for(const d of [-1,1])dot(u,d*28,2.5,pale,iron,1.5)
     }
     c.restore()
   }
   function pod(x,y,vertical){
     c.save();c.translate(x,y);if(vertical)c.rotate(Math.PI/2)
     box(-39,-24,80,52,23,'#092b46',ink,3)
     box(-39,-24,78,45,21,'#c4773b',ink,2.6)
     box(-37,-21,74,37,19,'#e6b35d',ink,1.7)
     box(-27,-23,54,43,11,'#e2eff0',ink,2.2)
     box(-22,-18,44,33,8,'#87c6d7','#27649a',2)
     for(const d of [-1,1]){
       box(27*d-3,-18,6,36,3,iron,ink,1.3)
       line(27*d,-11,27*d,-3,pale,2.4)
     }
     flower(0,-1,11,'#19518c','#e8bd65')
     line(-17,-14,11,-14,'#ecffff',2.2)
     c.restore()
   }
   function lock(x,y,r,loaded){
     c.save();c.translate(x,y);c.scale(r/76,r/76)
     dot(2,7,77,'#07182d98')
     dot(0,0,76,iron,ink,4);dot(0,-2,71,blue,ink,2)
     dot(0,-2,62,'#102d48',ink,3);dot(0,-2,57,'#c38144',ink,2)
     for(let j=0;j<16;j++){
       c.rotate(tau/16)
       if(j%4===0){
         box(-14,-78,28,24,6,iron,ink,2.5)
         line(-7,-69,7,-69,aqua,3)
         line(-6,-63,6,-63,'#418d9d',2)
       }else dot(0,-67,3,'#b3ced3',ink,1.6)
     }
     const glass=c.createRadialGradient(-12,-25,5,0,0,54)
     glass.addColorStop(0,'#438fa1');glass.addColorStop(.75,'#164c69');glass.addColorStop(1,'#09283f')
     dot(0,0,51,glass,ink,3)
     if(loaded){
       oval(0,21,35,13,'#143a51')
       pot(0,4,1.1)
     }else{
       for(let d=0;d<8;d++){
         poly('#285873',ink,2,0,0,-16,-19,-15,-42,7,-45,18,-34,15,-14)
         line(-11,-27,-11,-37,'#669bb4',2)
         c.rotate(tau/8)
       }
       dot(0,0,16,iron,ink,2.5);dot(0,0,10,'#88b7c4',ink,2)
       dot(0,0,5,'#195773')
     }
     c.beginPath();c.arc(0,0,44,3.37,4.66);fill(null,'#a6faffac',5)
     oval(10,-42,6,2.4,'#dcffff')
     c.beginPath();c.arc(0,0,47,.38,1.5);fill(null,'#509eb4',3)
     c.restore()
   }
   function freightStation(){
     // 管道在图块边界连续，装卸舱间露出海床和礁群。
     for(let j=0;j<47;j++){
       const a=19+j*113%552,b=10+j*43%586
       oval(a,b,3+j%6,2+j%3,'#0c3b51')
       dot(a+9,b+5,1.6,'#255769')
     }
     reef(235,127,1.35,'#de886e');reef(535,303,-1.08,'#b780a1')
     reef(302,383,-.9,'#e9906b');reef(84,565,1.15,'#ac809f')
     tube(0,494,109,false);tube(109,0,609,true);tube(109,228,266,false)
     tube(375,0,609,true);tube(375,494,227,false)
     pod(109,102,true);pod(213,228,false);pod(375,306,true);pod(478,494,false)
     lock(109,228,76,true);lock(375,494,71,false)
     // 管壁反光和断续亮带，压在防震舱上方，显出玻璃厚度。
     for(const [x,y,len,v] of [[109,0,148,1],[109,310,299,1],[375,0,419,1],[375,570,39,1],[192,228,145,0],[452,494,150,0],[0,494,74,0]]){
       c.save();c.translate(x,y);if(v)c.rotate(Math.PI/2)
       rect(0,-22,len,7,'#b9fcff39');rect(0,-23,len,2,'#b9fcff80')
       for(let a=11;a<len-27;a+=85)poly('#daffff42',null,0,a,-22,a+11,-22,a+27,19,a+22,19)
       c.restore()
     }
     reef(165,423,1.13,'#da7e72');reef(416,132,-1.2,'#e38f62')
     for(const [x,y,d] of [[51,387,1],[214,522,-1],[506,101,-1],[277,44,1]]){
       c.save();c.translate(x,y);c.scale(d,1)
       for(const [u,v,k] of [[0,0,1],[-25,-10,.7],[-30,10,.55]]){
         c.save();c.translate(u,v);c.scale(k,k)
         poly('#31798f',null,0,-8,0,-15,-5,-15,5);oval(0,0,10,4.7,'#367e93')
         line(-4,-2,4,-2,'#6db8c4',1);dot(6,-.4,1.1,iron);c.restore()
       }
       c.restore()
     }
   }
   function coil(x,y){
     for(let r=19;r>=7;r-=5){dot(x,y+2,r,null,ink,6);dot(x,y,r,null,'#b78759',3.6)}
     for(let j=0;j<3;j++)line(x+3*j-2,y-20,x+3*j,y-5,'#3f6070',2)
     line(x,y-18,x-17,y-23,'#cfa571',3)
   }
   function hoist(x,y,d){
     c.save();c.translate(x,y);c.scale(d,1)
     box(-29,-27,58,62,7,'#21475a',ink,4)
     dot(0,3,28,ink);dot(0,0,25,beam,ink,2.5);dot(0,0,18,iron,ink,3)
     for(let j=0;j<8;j++)dot(21*cos(j*tau/8),21*sin(j*tau/8),1.8,cream)
     // 卷扬机、吊臂桁架、滑轮和末端空钩。
     for(let j=0;j<4;j++){
       const u=11+23*j
       line(u,-8,u+12,9,rust,4);line(u+12,9,u+23,-8,rust,4)
     }
     for(const v of [-10,10]){
       box(1,v-3,110,6,2,beam,ink,1.6)
       line(5,v-2,106,v-2,'#ffdd87',1)
     }
     dot(109,0,11,rust,ink,2.6);dot(109,0,6,pale,ink,2)
     for(const d of [-1,1])line(109+4*d,8,109+d*2,44,iron,3)
     box(101,40,16,16,5,beam,ink,2)
     c.beginPath();c.moveTo(109,55);c.bezierCurveTo(124,69,98,76,100,61);fill(null,ink,7);fill(null,pale,3.8)
     box(-20,-14,36,28,5,beam,ink,2.3)
     box(-15,-11,26,20,3,'#613f34',ink,1.5)
     for(let v=-7;v<=6;v+=4)line(-14,v,10,v,'#a9bcc1',2)
     c.restore()
   }
   function shed(x,y,w,h){
     box(x+2,y+7,w,h,7,'#041429')
     box(x,y,w,h,6,'#15324c',ink,4)
     for(let j=5;j<w-7;j+=13){
       rect(x+j,y+3,10,h-10,'#2c6079')
       rect(x+j,y+3,2,h-10,'#6aa1b6')
     }
     for(const v of [y+4,y+h-8])box(x-2,v-3,w+4,8,3,blue,ink,2)
     // 部分开启的卷帘门与框下的防撞挡。
     box(x+11,y+h-51,w-22,40,2,ink)
     for(let j=0;j<3;j++){
       rect(x+16,y+h-48+j*7,w-32,6,'#436c82')
       rect(x+16,y+h-48+j*7,w-32,1.5,'#a0c3cc')
     }
     for(const u of [x+8,x+w-21]){
       box(u,y+h-50,13,41,2,'#15293c',ink,2)
       for(let m=0;m<3;m++)line(u+3,y+h-38+m*12,u+10,y+h-44+m*12,beam,4)
     }
     box(x+w/2-18,y+h-64,36,10,4,'#244e6a',ink,2)
     line(x+w/2-12,y+h-59,x+w/2+12,y+h-59,'#bff9eb',3.5)
   }
   function belt(x,y,w,h){
     box(x,y,w,h,4,'#08273c',ink,2.5)
     for(let j=8;j<h;j+=12){
       line(x+5,y+j,x+w-5,y+j,'#2c526f',8)
       line(x+6,y+j-2,x+w-6,y+j-2,'#7799a7',2.2)
     }
     for(const u of [x,x+w]){
       box(u-5,y,10,h,3,blue,ink,2.2)
       for(let v=15;v<h;v+=52)dot(u,y+v,2.4,pale,ink,1.3)
     }
   }
   function pallet(x,y,loaded){
     box(x-31,y-22,62,49,4,'#0c2438',ink)
     for(const u of [-22,0,22])rect(x+u-3,y-24,6,47,'#623e33')
     for(let v=-19;v<=21;v+=10){
       rect(x-30,y+v-4,60,7,'#b07146');rect(x-30,y+v-4,60,1.6,'#dfac73')
       for(let u=-22;u<=22;u+=22)dot(x+u,y+v,1.3,'#4e3530')
     }
     if(loaded)bale(x,y-7,.84,false)
   }
   function rack(x,y,full,storage){
     box(x,y+4,138,160,5,ink)
     box(x+4,y,130,151,3,'#0f263d',ink)
     for(let j=0;j<3;j++){
       const v=y+24+j*50
       rect(x+7,v-19,124,37,'#203d51')
       if(storage){
         for(let m=0;m<3;m++){
           if(!full&&m===j)continue
           const u=x+29+m*40
           locker(u,v,.564,j===m)
         }
       }else{
         if(j!==1||full)bale(x+37,v,.82,false)
         if(j===2||full)pallet(x+99,v,false)
       }
     }
     for(const u of [x+4,x+134])box(u-5,y-5,10,162,3,blue,ink,2)
     for(let j=0;j<=3;j++){
       const v=y-2+50*j
       box(x-2,v-4,142,10,2,rust,ink,2);line(x+1,v-2,x+136,v-2,beam,1.8)
       for(const d of [5,130])dot(x+d,v,2,pale,ink,1)
     }
   }
   function truck(x,y){
     c.save();c.translate(x,y)
     // 水下搬运车。两条货叉在前，驾驶室加装密封玻璃。
     for(const d of [-1,1]){
       box(d*12-3,-71,6,47,2,'#b1c6cb',ink,2)
       for(const v of [-21,23])box(d*22-7,v-11,14,22,4,'#142d40',ink,2)
     }
     box(-21,-29,42,73,13,beam,ink,3);box(-18,19,36,20,8,rust,ink,2)
     box(-19,-21,38,40,5,'#0e3649',ink,3)
     box(-17,-19,34,36,10,'#2e7896','#98c5c4',2)
     box(-12,-14,24,27,8,'#18405e',ink,1.6)
     line(-11,-13,2,-13,'#a0e6ef',2.5)
     for(const d of [-1,1])line(d*15,-26,d*9,-26,cream,3)
     box(-28,-37,56,10,2,iron,ink,2.5)
     for(let j=-3;j<=3;j++)line(j*7-1,-30,j*7+1,-34,beam,2.5)
     c.restore()
   }
   function suitcase(x,y,k){
     box(x-10,y-23,20,11,4,null,ink,4)
     box(x-26,y-17,52,37,6,k,ink,3)
     line(x-22,y-5,x+22,y-5,ink,2)
     for(const d of [-1,1]){
       const a=x+16*d
       box(a-3,y-16,6,35,2,'#513539',ink,1)
       box(a-4,y-6,8,8,1,beam,ink,1)
     }
     line(x,y-21,x+6,y-7,pale,1.5)
     box(x+3,y-10,8,13,2,'#ffe09e',ink,1.5)
   }
   function seam(x){
     rect(x-9,0,18,609,ink)
     for(let j=0;j<609;j+=21)rect(x-8,j+4,16,14,'#284056')
     for(const d of [-1,1]){rect(x+6*d-2,0,4,609,blue);rect(x+6*d-1,0,1.5,609,'#94babe')}
   }
   function lanes(){
     const floor=i===12?'#40394b':i===13?'#362e44':'#15314a'
     rect(0,0,602,609,floor)
     for(let j=0;j<7;j++){
       const x=86*j,y=87*j
       rect(x,0,2,609,'rgba(1,8,22,.5)');rect(0,y,602,2,'rgba(1,8,22,.45)')
       rect(x+2,0,1,609,'rgba(172,194,219,.17)');rect(0,y+2,602,1,'rgba(172,194,219,.15)')
     }
     for(const y of [181,408])for(let x=12;x<601;x+=43)rect(x,y,24,3,'#998051')
     seam(222);seam(489)
   }
   if(i===10){
     freightStation()
   }else if(i===11){
     lanes()
     // 叠箱水巷，货物靠货架放齐，横向留出叉车装卸所需的净空。
     rack(19,13,true,false);rack(314,12,false,false)
     belt(8,202,56,184);bale(36,255,.94,false);bale(36,317,.94,true)
     belt(376,201,55,184);pallet(404,228,true)
     truck(320,302);pallet(151,315,false)
     shed(18,431,154,157);rack(308,431,true,false)
     for(let j=0;j<5;j++)pallet(550,j*99+55,j===0||j===3)
   }else if(i===12){
     lanes()
     // 空箱货场只留零星托盘和待回收的货箱。吊臂和停车位替代重复的货物。
     for(const x of [12,107,286,388])for(const y of [18,222,435]){
       for(const d of [0,72])for(const o of [0,143]){
         line(x+d,y+o,x+d+(d?-15:15),y+o,'#c19760',2)
         line(x+d,y+o,x+d,y+o+(o?-21:21),'#c19760',2)
       }
     }
     truck(45,104);hoist(417,82,-1);pallet(424,144,false)
     for(let j=0;j<2;j++)pallet(47,264+55*j,false)
     pallet(325,488,true);pallet(424,533,false)
     shed(489,178,108,191)
     hoist(42,485,1);coil(365,255)
     belt(516,395,60,182)
   }else if(i===13){
     lanes()
     // 寄存柜分门排列，中央留出行李传送带和服务窗口。
     for(const x of [16,310]){rack(x,15,true,true);rack(x,430,false,true)}
     belt(304,206,66,187);suitcase(338,256,rust);suitcase(338,343,blue)
     shed(6,221,136,141);pallet(414,318,true)
     belt(514,12,66,577)
     for(const j of [0,1,3,4])suitcase(546,58+114*j,j%2?rust:'#52786f')
   }else{
     lanes()
     for(let x=49;x<602;x+=100){
       for(const d of [-1,1]){
         const a=x+d*14
         rect(a-12,0,24,609,ink);rect(a-10,0,20,609,'#406373')
         rect(a-7,0,4,609,'#7499a1')
         for(let v=0;v<609;v+=87)box(a-13,v+16,26,12,2,rust,ink,2)
       }
       for(const v of x%200===49?[137,495]:[84,422]){
         dot(x,v,40,iron,ink,4);dot(x,v,32,ink,blue,3)
         for(let m=-2;m<=2;m++)line(x+m*10,v-22,x+m*10,v+22,'#386379',4)
         for(let m=0;m<6;m++)dot(x+36*cos(m*tau/6),v+36*sin(m*tau/6),2,pale)
       }
     }
     // 暗渠的横向管路在阀室汇合。
     tube(0,302,602,false)
     for(const x of [149,449]){
       dot(x,302,46,iron,ink,4);dot(x,302,38,blue,ink,3)
       dot(x,302,30,'#143451',ink,2)
       for(let n=0;n<8;n++){
         const a=tau*n/8
         dot(x+34*cos(a),302+34*sin(a),2,pale)
         line(x+8*cos(a),302+8*sin(a),x+22*cos(a+.45),302+22*sin(a+.45),'#56869b',7)
       }
       dot(x,302,10,rust,ink,2);dot(x,302,4,beam)
     }
     reef(246,371,1.12,'#bf816a');reef(526,242,-.97,'#b780a1')
   }
   c.restore()
 }
 // 水道与货站分开铺装。大面积保持低对比，留出弹道和拾取标识。
 function deck(i,p,x,y){
   c.save();c.translate(x,y)
   const horiz=i===10,long=i===12
   if(!horiz){c.translate(0,520);c.rotate(-Math.PI/2)}
   const light='rgba(181,228,234,.13)',shadow='rgba(0,23,43,.23)'
   for(let j=0;j<8;j++){
     const v=j*65
     rect(0,v,520,65,j%2?p[4]:p[5])
     rect(0,v,520,2,shadow);rect(0,v+2,520,1,light)
     const start=(j%2)*65
     for(let l=0;l<4;l++){
       const u=start+130*l
       rect(u,v+2,1.5,62,shadow)
       for(const d of [-1,1]){
         dot(u+6*d,v+7,1.4,light)
         dot(u+6*d,v+58,1.4,light)
       }
       if(long&&(j+2*l)%5===1){
         for(const d of [-1,1]){
           const a=u+65+d*43
           line(a,v+15,a-d*16,v+15,light,1.5)
           line(a,v+15,a,v+24,light,1.5)
         }
       }
     }
     if(horiz)for(let a=0;a<2;a++){
       const b=v+21+a*23
       rect(0,b,520,1,shadow)
       rect(0,b+1,520,1,light)
       line(29+(j*113+a*51)%410,b-8,75+(j*113+a*51)%410,b-8,'rgba(161,234,222,.07)',1.6)
     }
     if(!horiz&&j%4===1){
       rect(0,v+28,520,9,shadow)
       rect(0,v+38,520,1,light)
       for(let a=0;a<520;a+=8)rect(a,v+29,3,8,p[5])
     }
   }
   c.restore()
 }
 const tools={fill,rect,box,dot,oval,poly,line,glow,flower,pot,bale,locker,lantern,roof,kiln,cargoYard,deck}
 brushes.set(c,tools)
 return tools
}
function zone(i){return i<=12?0:i<=14?1:2}
function rocks(c,i,p,L,T,R,B,repeat){
 const {rect,line,box,pot,kiln,roof,lantern,cargoYard}=paint(c)
 rect(L,T,R-L,B-T,p[0]);c.save()
 if(i<=14){
   // 有离屏画布时只绘制一次。回退到主画布时只铺视野内的整块货场。
   for(let x=Math.floor(L/602)*602;x<R;x+=602)for(let y=Math.floor(T/609)*609;y<B;y+=609){
     c.save();c.beginPath();c.rect(x,y,602,609);c.clip();cargoYard(i,x,y);c.restore()
   }
   rect(L,T,R-L,B-T,'rgba(3,21,43,.41)')
   c.restore();return
 }
 for(let u=Math.floor(L/86)-1;u<R/86+1;u++)for(let v=Math.floor(T/87)-1;v<B/87+1;v++){
   const x=u*86+43,y=v*87+44,a=repeat?(u+7)%7:u,b=repeat?(v+7)%7:v
   const n=Math.sin(a*92+b*52+i*712.1)*4294,norm=n-Math.floor(n)
   const r=norm*2-1
   if(i===15){
     box(x-39,y-39,78,78,7,'#4e2c3c',ink,2)
     if(norm>.62)kiln(x,y+6,.95)
     else if(norm<.27){
       for(const d of [-1,1]){
         const u=x+16*d
         box(u-12,y-44,24,88,3,'#763a40',ink,3)
         line(u-6,y-43,u-6,y+43,'#cf795a',4)
         for(const v of [y-26,y+26])box(u-16,v-5,32,10,2,'#9d6749',ink,2)
       }
     }
     else if(norm<.32)pot(x,y,.9)
     else{
       for(let z=-2;z<=2;z++){
         box(x-31,y+z*12-6,62,10,3,'#442435',ink,1.6)
         line(x-27,y+z*12-3,x+26,y+z*12-3,'#955145',2.4)
       }
     }
   }else{
     roof(x,y-2,.86,i===16)
     if(norm<.38)lantern(x+r*25,y+17,.73,0)
     else if(norm>.93)pot(x,y+17,.65,true)
   }
 }
 rect(L,T,R-L,B-T,'rgba(3,21,43,.49)')
 c.restore()
}
function floor(c,i,p,L,T,R,B,repeat){
 const {rect,dot,line,flower,box,deck}=paint(c),area=zone(i)
 rect(L,T,R-L,B-T,p[4]);c.save()
 if(area===0){
   for(let x=Math.floor(L/520)*520;x<R;x+=520)for(let y=Math.floor(T/520)*520;y<B;y+=520)deck(i,p,x,y)
   c.restore();return
 }
 const step=65
 for(let a=Math.floor(L/step)-1;a<R/step+1;a++)for(let b=Math.floor(T/step)-1;b<B/step+1;b++){
   const x=a*step,y=b*step,odd=(a+b)%2
   rect(x,y,step,step,odd?p[4]:p[5])
   rect(x,y,step,1.4,'rgba(171,231,244,.16)')
   rect(x,y+63,step,2,'rgba(7,25,44,.2)')
   rect(x+63,y,2,step,'rgba(7,25,44,.2)')
   if(area===1){
     for(let j=0;j<3;j++)rect(x+10,y+j*20+8,44,7,'rgba(8,21,40,.15)')
     for(const d of [-1,1]){rect(x+32+29*d,y,2,65,p[6]);dot(x+32+26*d,y+9,1.6,p[6])}
   }else{
     if(i===15){line(x+32,y,x+32,y+64,'#382f43',1.5);line(x+2,y+34,x+62,y+34,'#382f43',1.5)}
     if(odd){
       c.save();c.translate(x+32,y+32);c.rotate(Math.PI/4);c.globalAlpha=.28
       box(-17,-17,34,34,3,null,p[6],2);flower(0,0,8,p[6],p[5]);c.restore()
     }
   }
 }
 c.restore()
}
function railBase(c,area,k,j){
 const {box,dot,line}=paint(c)
 if(area===0){
   box(-18,1,36,6,2,'#16567d',ink,1.4)
   line(-15,3,14,3,k,2)
   if(j%4===1){
     box(-8,3,16,13,4,'#1b4664',ink,1.7)
     line(-4,9,4,9,'#62c3d8',3)
   }
 }else if(area===1){
   box(-21,-1,42,9,2,'#31253a',ink)
   for(let d=-2;d<=2;d++)line(d*7-1,6,d*7+1,1,(d+j)%2?k:'#664744',3)
 }else{
   line(-23,5,23,5,'#392637',8)
   line(-23,4,23,4,'#be6441',4)
   line(-18,4,-6,4,k,2)
   box(15,-1,8,11,2,'#a85130',ink,1.6);dot(19,2,2.3,k)
 }
}
// 每关两色、两种纹样。只复用一张 224 × 112 的小图，警示灯和灯笼仍逐帧更新。
function railSheet(c,i){
 c.clearRect(0,0,112,56)
 const area=zone(i)
 for(const [row,k] of [palettes[i-10][7],'#7affcd'].entries())for(let j=0;j<(area===2?1:2);j++){
   c.save();c.translate(j*56+28,row*24+4);railBase(c,area,k,j);c.restore()
 }
 // 茶街护栏两种节距的底座相同，空出的右列刚好容纳一盏灯及其柔光。
 if(area===2){
   c.save();c.translate(84,28);paint(c).lantern(0,0,.68,0);c.restore()
 }
}
function rail(c,i,k,u,y,side,n,t,sheet){
 const {dot,line,lantern}=paint(c),area=zone(i)
 c.save();c.translate(u,y);c.scale(1,side)
 const j=Math.round((n-24)/52)
 if(sheet){
   const offset=area===0?Number(j%4===1):area===1?j%2:0
   c.drawImage(sheet,offset*112,k==='#7affcd'?48:0,112,48,-28,-4,56,24)
 }else railBase(c,area,k,j)
 if(area===1&&j%5===2)dot(0,4,4,Math.sin(t*4+side)>0?'#ffe29f':'#df6426',ink)
 if(area===2&&j%4===(side<0?2:0)){
   line(0,6,0,26,ink,4)
   if(sheet){
     c.translate(0,31);c.rotate(.08*sin((t+side*j)*1.7))
     c.drawImage(sheet,112,0,112,112,-28,-28,56,56)
   }else lantern(0,31,.68,t+side*j)
 }
 c.restore()
}
function overlay(c,s,L,T,W,H,t){
 const {dot,oval,line,poly,rect}=paint(c),area=zone(s.level)
 // 货站的水下光束、寄存处冷色顶灯和窑街的暖光各自压低透明度，保持弹道清晰。
 const wash=c.createLinearGradient(0,T,0,T+H)
 wash.addColorStop(0,area===0?'rgba(137,255,248,.17)':area===1?'rgba(109,181,255,.12)':'rgba(255,151,83,.13)')
 wash.addColorStop(.6,'rgba(10,45,68,0)')
 wash.addColorStop(1,'rgba(5,16,40,.14)')
 rect(L,T,W,H,wash)
 if(area===0){
   const beam=c.createLinearGradient(0,T,0,T+H*.65)
   beam.addColorStop(0,'rgba(197,255,242,.12)')
   beam.addColorStop(1,'rgba(120,255,255,0)')
   for(let j=0;j<4;j++){
     const x=L+16+146*j+sin(t*.44+j)*18
     poly(beam,null,0,x,T,x+48,T,x-134,T+H*.65,x-221,T+H*.65)
   }
 }
 const count=area===2?18:10
 const wrap=(n,m)=>(n%m+m)%m
 c.save()
 for(let j=0;j<count;j++){
   const x=L-14+wrap(53*j-L*.85+15*sin(t+j),W+28),y=T-18+wrap(147*j-T*.85-t*(7+j%3*5),H+36)
   if(area!==2){
     dot(x,y,1.5+j%3,null,'rgba(208,255,255,.3)',1)
     line(x-1,y-1,x,y-2,'rgba(240,255,255,.48)',1.2)
   }else if(s.level===15)dot(x,y,1+j%2,'rgba(255,191,106,.58)')
   else{
     c.save();c.translate(x,y);c.rotate(sin(t+j)+j)
     oval(0,0,2.5,5,'rgba(191,224,106,.52)')
     line(0,-3,0,6,'rgba(60,86,52,.54)',1);c.restore()
   }
 }
 c.restore()
}

function cabin(c,id,start,t,inside,still=false){
 const {rect,box,dot,oval,poly,line,flower,pot,bale,locker}=paint(c)
 const tint=colors[id],cable=id===3||id===5
 const tile=id<3?'#245270':id<6?'#593744':'#5a2e3b'
 const cap=id<3?'#79c0d8':id<6?'#d18e5b':'#cf5038'
 const rail=id<3?'#598cba':id<6?'#93563d':'#8e413a'
 const lamp=inside?aqua:'#bafc9b'
 c.save()
 c.lineCap=c.lineJoin='round'
 box(-126,-103,252,222,30,ink,ink,4)
 box(-120,-100,240,212,24,tile,tint,2)
 box(-111,-90,222,190,17,'#172b3e',ink,3)
 box(-73,-87,146,175,14,'#295c68','#416f73',2)
 for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
   const x=i*32,y=j*35
   box(x+1,y+1,30,33,3,(i+j)%2?'#317179':'#316573','#124056',1.5)
   line(x+5,y+3,x+25,y+3,'#659798',1)
 }
 // 中心补氧台和左右舱架在进、出站时共用。门板由 cabin.js 的舱门时间轴驱动。
 dot(0,0,49,'#112d42',ink,3);dot(0,0,44,'#155960',lamp,2.2)
 dot(0,0,35,'#277579','#112e3d',3)
 for(let n=0;n<16;n++)dot(40*cos(n*tau/16),40*sin(n*tau/16),1.7,n%4?tint:lamp)
 rect(-6,-21,12,42,lamp);rect(-21,-6,42,12,lamp)
 for(const d of [-1,1]){
   c.save();c.scale(d,1)
   box(70,-88,39,179,10,'#203345',ink,3)
   for(let n=0;n<3;n++){
     const y=-72+72*n
     box(108,y-15,15,30,5,ink,rail)
     line(115,y-10,115,y+10,tint,3)
   }
   for(const j of [-1,1]){
     box(72,62*j-22,34,44,5,rail,ink,2)
     if(id<=2){
       if(id===0||j===d)pot(89,62*j,.65)
       else bale(89,62*j,.52,id===1)
     }else if(id<6){
       locker(89,62*j,.53,j===d||id===4)
     }else{
       if(j>0)pot(89,62*j,.56,true)
     }
     line(72,62*j+21,106,62*j+21,cap,4)
     dot(77,62*j+21,2.5,tint);dot(101,62*j+21,2.5,tint)
   }
   box(71,-34,35,66,6,'#10394b',ink)
   for(const k of [-1,1]){
     const x=88.5+7.5*k
     box(x-2,-26,4,8,2,amber,ink)
     box(x-6,-20,12,42,5,'#12c2cb',ink)
     line(x-3,-13,x-3,13,'#d2fffe',1.8)
     for(const j of [-1,1])rect(x-6,12*j,12,4,'#325069')
   }
   box(57,-98,10,48,5,'#155865',ink)
   line(62,-92,62,-57,lamp,4)
   dot(62,-53,3,'#e7fffb')
   c.restore()
 }
 // 两座中转站装有缆舱锁扣，街区休息站则以抬檐和青花瓷徽章收尾。
 for(const d of [-1,1]){
   c.save();c.scale(d,1)
   poly(rail,ink,3,1,82,84,82,119,71,106,101,87,110,1,110)
   for(let j=0;j<8;j++){
     const x=9+j*13,y=j<6?0:6*(j-5)
     line(x,87-y,x-2,105-y*.55,ink,12);line(x,87-y,x-2,105-y*.55,cap,9)
     line(x-2,89-y,x-4,102-y*.55,tint,1.5)
   }
   if(cable){
     box(80,78,30,28,6,'#1e3446',ink,3)
     box(85,82,20,19,4,'#3b6580',ink,2)
     for(const x of [91,99])line(x,85,x,97,lamp,3.5)
   }
   c.restore()
 }
 box(-36,76,72,32,10,'#092d48',ink,3)
 box(-32,79,64,25,8,'#f4e5b3','#23667f',2)
 flower(0,91,9,'#285a92','#ffb653')
 for(const j of [-1,1]){
   line(j*10,91,j*24,86,'#38648b',2)
   oval(j*18,94,6,2.5,'#326898')
 }
 c.restore()
 if(id>=6&&!still)cabinLights(c,t)
}
function cabinLights(c,t){
 const {lantern}=paint(c)
 c.save();c.lineCap=c.lineJoin='round'
 for(const d of [-1,1]){
   c.save();c.scale(d,1);lantern(89,-59,.84,t);c.restore()
 }
 c.restore()
}
module.exports={palettes,colors,rocks,floor,rail,railSheet,overlay,cabin,cabinLights}
