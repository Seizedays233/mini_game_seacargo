'use strict'

// 背景、外缘、内缘、路肩、底色、纹理、节点、导引灯
const palettes=[
 ['#081e33','#143551','#376987','#a9e4ff','#1a5068','#286780','#81bdd8','#97fdff'],
 ['#1f1725','#442632','#814035','#ffa455','#3c394a','#514251','#bf7966','#ffb654'],
 ['#081625','#322f30','#73604a','#efb84c','#244157','#2d5266','#8ba8b8','#ffe775'],
 ['#141536','#383660','#5c5695','#d8c0ff','#364977','#526498','#bca5ee','#f7c6ff'],
 ['#040f21','#122339','#264557','#b7a063','#133444','#1a4552','#548d92','#ffc963']
]
const turn=Math.PI*2
const random=x=>{const n=Math.sin(x*13.3+11.71)*4389.1;return n-Math.floor(n)}
const mod=(x,y)=>(x%y+y)%y
function disk(c,x,y,r,f,k,w=1){
 c.beginPath();c.arc(x,y,r,0,turn)
 if(f){c.fillStyle=f;c.fill()}
 if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}
}
function line(c,x,y,u,v,k,w){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=w;c.stroke()
}
function rect(c,x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
function shape(c,f,x,y,...a){
 c.beginPath();c.moveTo(x,y)
 for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 c.closePath();c.fillStyle=f;c.fill()
}
function light(c,x,y,r,k){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,k);g.addColorStop(1,'rgba(0,0,0,0)')
 disk(c,x,y,r,g)
}
function spool(c,x,y,r,k){
 disk(c,x,y,r,'#162434',k,2)
 disk(c,x,y,r*.69,'#263948','#07172b',3)
 for(let j=0;j<6;j++)disk(c,x+Math.cos(j*turn/6)*r*.63,y+Math.sin(j*turn/6)*r*.63,r*.12,'#7493a3')
 disk(c,x,y,r*.25,k,'#24303c',2)
}
// 材质可在离屏画布中循环平铺，也可直接在世界坐标下绘制。
function rocks(c,i,p,L,T,R,B,repeat){
 rect(c,L,T,R-L,B-T,p[0])
 for(let a=Math.floor(L/86)-1;a<=R/86+1;a++)for(let b=Math.floor(T/87)-1;b<=B/87+1;b++){
   const seed=(repeat?mod(a,7):a)*59+(repeat?mod(b,7):b)*11
   const n=random(seed),x=86*a+19+43*n,y=87*b+20+40*random(seed+1)
   c.save();c.translate(x,y);c.scale(.68+.44*n,.68+.44*n)
   if(i===7){
     // 远处的支架、双股斜缆和扣环。
     c.rotate(n>.5?.78:-.78)
     for(const dx of [-11,12]){
       line(c,dx,-79,dx,79,'#0e253a',10);line(c,dx-3,-79,dx-3,79,'#244053',1.8)
       for(let j=-4;j<=4;j++)line(c,dx-3,j*17,dx+3,j*17-7,'#182f41',2)
     }
     if(n>.42){
       rect(c,-24,-6,48,12,'#384758');rect(c,-24,-6,48,2,'#566374')
       spool(c,0,0,15,'#665344')
     }
   }else if(i===8){
     // 一座盐柱与略有错位的倒影，上下共用一条银色水线。
     for(const s of [-1,1]){
       c.save();c.translate(s>0?5:0,0);c.scale(1,s);c.globalAlpha=s>0?.42:.85
       shape(c,'#383969',-36,0,-29,27,-18,36,1,13,31,23,42,0)
       shape(c,'#505087',-11,0,-14,39,0,61,13,49,16,0)
       shape(c,'#282756',0,0,0,61,13,49,16,0)
       shape(c,'#8075ad',-14,39,0,61,13,49,1,37)
       shape(c,'#525781',12,0,18,28,33,43,33,15,28,0)
       c.restore()
     }
     line(c,-55,0,48,0,'#8279bc',1.5);line(c,-25,5,16,5,'#484978',2)
   }else{
     // 多面体玄武岩，边缘根据该海域的温度变色。
     shape(c,p[1],-57,-3,-39,-40,0,-47,38,-35,58,8,19,52,-29,39)
     shape(c,p[0],-45,15,5,3,38,-35,58,8,19,52,-29,39)
     shape(c,i===5?'#20506a':i===6?'#633031':'#20384b',-39,-40,0,-47,38,-35,5,-22)
     if(i===5){
       shape(c,'#417c97',-40,-39,-6,-57,12,-49,39,-35,-4,-29,-25,-16)
       shape(c,'#94cbde',-40,-39,-6,-57,12,-49,-6,-48,-26,-37)
       for(let j=0;j<6;j++)disk(c,-36+random(seed+j)*75,-22+random(j+seed+7)*48,j%2?1.5:2.1,'#7fb9cd')
       if(n>.71)for(let j=-2;j<=2;j++){
         const dx=-8+j*8,dy=1+j*j*4
         line(c,0,29,dx,dy,'#2c87a2',2.5);disk(c,dx,dy,2.2,'#72ced8')
       }
     }else if(i===6){
       if(n>.33){
         for(const k of [7,2]){
           const glow=k===2?'#e4693d':'#772f21'
           line(c,-43,12,-8,-4,glow,k);line(c,-8,-4,5,4,glow,k);line(c,5,4,30,-6,glow,k)
           line(c,-8,-4,-14,-18,glow,k)
         }
       }
       if(n<.4||n>.68){
         for(let j=-1;j<=1;j++){
           const dx=j*22,h=j?24+n*16:68
           shape(c,'#171721',dx-18,36,dx-7,30-h,dx+8,30-h,dx+16,36)
           line(c,dx-10,30-h,dx+8,30-h,'#b4472b',6)
           line(c,dx-6,29-h,dx+5,29-h,'#ff9b4b',2)
           line(c,dx-7,36-h,dx-11,22,'#4e3439',3)
         }
         light(c,0,-36,33,'rgba(255,91,35,.48)')
       }
     }else if(n>.28){
       // 失去电源的听音管。喇叭口朝向海沟中央。
       c.rotate(n*1.9-1.15)
       for(let j=-1;j<=1;j++){
         const dx=j*20,h=j===0?58:24+j*10
         rect(c,dx-6,7-h,12,h+26,'#172c3c');rect(c,dx-6,9-h,3,h+18,'#35505a')
         shape(c,'#756047',dx-5,16-h,dx-13,-h,dx+13,-h,dx+5,16-h)
         c.save();c.translate(dx,-h);c.scale(1,.5)
         disk(c,0,0,13,'#071522','#aa8b51',2.5);disk(c,1,-1,8,null,'#514535',2);c.restore()
       }
       rect(c,-32,15,64,6,'#293b46');rect(c,-32,15,64,1,'#70654e')
     }
   }
   c.restore()
 }
}

function floor(c,i,p,L,T,R,B,repeat){
 rect(c,L,T,R-L,B-T,p[4])
 for(let a=Math.floor(L/52)-1;a<=R/52+1;a++)for(let b=Math.floor(T/52)-1;b<=B/52+1;b++){
   const seed=(repeat?mod(a,10):a)*91+(repeat?mod(b,10):b)*7,n=random(seed)
   const x=52*a,y=52*b
   if(i===5){
     shape(c,p[5],x-2,y+25,x+21,y+4+n*14,x+41,y+28,x+12,y+45)
     line(c,x+8,y+16,x+19,y+6+n*11,'#35768e',1.2)
     for(let j=0;j<5;j++)disk(c,x+random(seed+j)*50,y+random(seed-j-4)*51,1+j*.22,j%2?'#568494':'#143e58')
   }else if(i===6){
     const t=n*16
     shape(c,p[5],x+1,y+12,x+19,y+1,x+48,y+t,x+51,y+42,x+32,y+50,x+2,y+44)
     line(c,x+4,y+11,x+19,y+3,n>.24?'#674c50':'#a76050',2)
     for(let j=0;j<4;j++)disk(c,x+5+random(seed+j)*42,y+5+random(seed-j-7)*41,j*.6+1,j%2?'#6a5153':'#2d3142')
   }else if(i===7){
     rect(c,x,y,50,51,p[5]);rect(c,x,y,51,2,'#446778');rect(c,x,y+49,51,3,'#193549')
     for(const z of [6,45])disk(c,x+5,y+z,1.7,'#739399')
     if(n>.63)for(let j=0;j<4;j++)rect(c,x+12+j*9,y+9,4,34,'#18374f')
     if(n<.11)spool(c,x+26,y+26,15,'#507282')
   }else if(i===8){
     shape(c,p[5],x+1,y+26,x+26,y+8,x+52,y+26,x+26,y+44)
     shape(c,'#415a88',x+1,y+26,x+52,y+26,x+26,y+44)
     line(c,x+5,y+25,x+26,y+10,'#6a7eab',1)
     line(c,x+12,y+30,x+n*43,y+30,'#8795c2',1.5)
   }else{
     if(n>.18){
       disk(c,x+26,y+26,22,null,p[5],2)
       for(let j=1;j<4;j++)disk(c,x+26,y+26,j*5,null,p[5],1)
       disk(c,x+26,y+26,1.4,n>.82?'#a7915c':'#36646d')
     }else{
       line(c,x+6,y+26,x+46,y+26,'#24515e',3);disk(c,x+26,y+26,10,p[4],'#3d5e61',1.5)
       for(let j=-1;j<=1;j++)line(c,x+21,y+26+j*3,x+31,y+26+j*3,p[5],1.6)
     }
   }
 }
}

function rail(c,i,k,x,y,side,n,t){
 if(i===5){
   line(c,x-14,y,x+6,y,'#82c6da',2)
   for(let j=0;j<3;j++)disk(c,x+10+j*5,y-side*2*Math.cos(j),j===1?3:1.5,k)
 }else if(i===6){
   for(let j=-1;j<=1;j++){
     const d=x+j*9,h=j?6:10
     shape(c,'#53252a',d-5,y+side*6,d,y-side*h,d+5,y+side*6)
     disk(c,d,y-side*h,1.8,k)
   }
 }else if(i===7){
   rect(c,x-18,y-4,36,8,'#151f28')
   for(let j=-1;j<=1;j++)line(c,x+j*10-2,y-3,x+j*10+2,y+3,k,3)
 }else if(i===8){
   shape(c,'#8c82ce',x-19,y,x,y-6,x+19,y,x,y+6)
   shape(c,k,x-19,y,x,y-6,x+19,y)
   disk(c,x,y,2,'#e8fcff')
 }else{
   disk(c,x,y,6,'#102232','#8c794b',2)
   disk(c,x,y,2.5+Math.sin(t*2+n*.05),k)
   for(const q of [-1,1])line(c,x+q*11,y,x+q*19,y,'#907650',1.6)
 }
}

// 岩口为局部原点，热流朝 -Y 喷出。所有动作由航程时钟采样，暂停、逐帧检查和复活时保持同一相位。
function vent(c,r,phase){
 const live=phase>=3,pre=phase>=2&&!live,charge=pre?phase-2:0
 const burst=phase-3,steam=Math.max(0,1-phase/1.02)
 const heat=live?1:pre?.22+.78*charge:.22*steam
 const t=phase*turn/3.85,h=1.4*r-15
 const ink='#170f23',amber='#ffae3d',cream='#fff5b2'
 const glow=(x,y,w,amount)=>{
   const g=c.createRadialGradient(x,y,0,x,y,w)
   g.addColorStop(0,'rgba(255,129,28,'+amount+')');g.addColorStop(1,'rgba(255,58,0,0)')
   disk(c,x,y,w,g)
 }
 const oval=(x,y,a,b,fill,stroke,w)=>{
   c.save();c.translate(x,y);c.scale(1,b/a);disk(c,0,0,a,fill,stroke,w);c.restore()
 }
 const glint=(x,y,w)=>{
   shape(c,cream,x,y-w*1.6,x+w*.3,y-w*.3,x+w,y,x+w*.3,y+w*.3,x,y+w*1.6,x-w*.3,y+w*.3,x-w,y,x-w*.3,y-w*.3)
 }
 c.save();c.translate(0,r-15);c.lineCap='round';c.lineJoin='round'
 // 玄武岩碎台和背光。裂隙外层暗红，靠近爆发时从根部逐次烧亮。
 oval(2,26,69,21,'rgba(13,6,23,.57)')
 glow(0,-3,66+22*heat,.24+.54*heat)
 const rock=(x,y,w,a)=>{
   c.save();c.translate(x,y);c.rotate(a);c.scale(w,w)
   shape(c,ink,-23,26,-17,12,-16,1,-8,-6,8,-5,16,3,19,15,25,26,5,31,-12,29)
   shape(c,'#453141',-19,24,-14,12,-13,2,-5,-3,6,-2,14,4,15,14,20,24,4,28)
   shape(c,'#72505a',-13,2,-5,-3,6,-2,14,4,4,9,-9,8)
   shape(c,'#302435',3,10,14,5,14,15,20,24,1,27,-5,19)
   shape(c,'#9c5a52',-13,3,-9,8,-13,20,-17,23)
   shape(c,heat>.62?amber:'#d96745',-11,2,-4,-2,7,-1,0,1,-4,4)
   c.restore()
 }
 rock(-38,13,.81,-.37);rock(40,10,.77,.5);rock(-20,7,1.02,-.2)
 // 像藏品《烟花开了》里的热泉花，受热合拢，水冷后从两边先后打开。
 for(let j=0;j<3;j++){
   const side=j===1?1:-1,open=live?0:pre?1-charge:Math.min(1,Math.max(0,(phase-.1*j)*1.6))
   const x=[-46,43,-32][j],y=[6,3,14][j]
   c.save();c.translate(x,y);c.rotate(side*(.4+.09*Math.sin(3*t+j)));c.scale(j===2?.7:.9,j===2?.7:.9)
   line(c,0,13,0,-1,ink,6);line(c,0,13,0,-1,'#a85e64',2)
   if(open>.16)light(c,0,0,18*open,'rgba(255,192,60,.75)')
   for(const d of [-1,1])for(let n=0;n<2;n++){
     const u=d*(2+open*(n?4:9)),v=-12+5*open*(1-n)
     line(c,0,0,u,v,ink,6);line(c,0,0,u,v,n?'#ff6d55':'#ffbd53',3.4)
   }
   disk(c,0,0,4.8,open>.35?cream:'#fd8863',ink,1.3);c.restore()
 }
 // 横扫前一秒，亮起的是水压波纹和气泡，边缘以两道琥珀色水线标出危险带。
 if(pre){
   const g=c.createLinearGradient(0,0,0,-h)
   g.addColorStop(0,'rgba(255,122,34,.32)')
   g.addColorStop(1,'rgba(255,159,35,.10)')
   rect(c,-33,-h,66,h,g)
   for(const d of [-1,1]){
     line(c,33*d,-h+5,33*d,-5,'rgba(255,175,85,.57)',1.5)
     line(c,d*33,-h+9,d*33,-h,amber,2.6);line(c,d*33,-h,d*24,-h,amber,2.6)
   }
   const k=charge*(2+charge)
   for(let i=0;i<3;i++){
     const p=mod((k+i)/3,1),y=-p*h,w=11+p*15
     c.save();c.globalAlpha*=Math.sin(p*Math.PI)*(.41+charge*.53)
     c.beginPath();c.moveTo(-w,y+6);c.quadraticCurveTo(0,y-8,w,y+6)
     c.lineWidth=2;c.strokeStyle='#ffc563';c.stroke();c.restore()
   }
 }
 // 深紫矿烟从热流头部向两边翻卷，冷却时离开喷口，失去橙色亮边后逐渐消散。
 if(live||steam){
   const age=live?burst:phase+.85
   for(let j=0;j<9;j++){
     const u=(age-j*.084)/1.06
     if(u<=0||u>=1)continue
     const d=j%2?1:-1,f=random(j+24)
     const x=d*(6+u*26+7*f),y=-h+19+(j%3)*12-u*24
     const w=(8+15*Math.sin(u*2.8))*(.86+.29*f)
     c.save();c.translate(x,y);c.rotate(d*u*1.8);c.scale(w,w)
     c.globalAlpha*=Math.min(1,u*8)*(1-u*u)*(live?1:steam)
     disk(c,0,0,1,'#282036',ink,.11)
     disk(c,d*.53,-.18,.59,'#3f3048')
     disk(c,-d*.2,-.62,.58,'#514059')
     disk(c,-d*.18,-.32,.63,'#3b2b43')
     c.beginPath();c.arc(0,0,.93,.16,2.98)
     c.lineWidth=.14;c.strokeStyle=live?'#d55733':'#775366';c.stroke()
     c.restore()
   }
 }
 // 泄压后炽亮的水柱立刻熄灭，只剩惯性卷起的冷色水汽。
 if(phase<.6){
   const q=phase/.6
   c.save();c.globalAlpha*=.55*(1-q)**2
   for(let j=0;j<17;j++){
     const u=(j+.5)/17,y=-h*(u+(1-u)*q),w=(5+random(j+3)*9)*(1+q)
     const x=Math.sin(u*16+q*3)*(8+14*q)
     disk(c,x,y,w,'#816675')
     disk(c,x-4,y-3,w*.73,'#a79097')
     disk(c,x+6,y-2,w*.59,'#695a70')
   }
   c.restore()
 }
 // 实体喷泉只在伤害窗口出现。沸腾的外轮廓逐节向外卷，内焰和岩屑的流速各异。
 if(live){
   const flash=Math.max(0,1-burst/.23),pulse=Math.sin(burst*32)
   glow(0,-h*.56,105,.5);glow(0,-h+13,52+flash*20,.62)
   // 保留与预警等宽的高温水层，内焰收窄时仍看得清 33 像素的两侧判定边界。
   const edge=c.createLinearGradient(-33,0,33,0)
   for(const u of [0,1]){
     edge.addColorStop(u,'rgba(255,158,54,.52)')
     edge.addColorStop(.13+.74*u,'rgba(244,69,19,.64)')
   }
   rect(c,-33,-h,66,h+11,edge)
   for(const d of [-1,1]){
     line(c,d*32,-h+2,d*32,4,'#ff924c',1.65)
     for(let i=0;i<3;i++){
       const u=mod(i/3+burst*(d>0?1.14:1.26),1)
       line(c,d*32,-u*h,d*32,Math.max(-h,-u*h-13),cream,1.6)
     }
   }
   // 热流撞上冷水后向两侧折返，最亮的边缘落在安全带之前。
   for(const d of [-1,1]){
     c.save();c.translate(0,-h);c.scale(d,1)
     const lift=5+4*Math.sin(21*burst+d)
     c.beginPath();c.moveTo(0,36);c.quadraticCurveTo(16,-lift,27,8)
     c.bezierCurveTo(42,25,19,12+lift,34,34+lift)
     c.quadraticCurveTo(21,34,18,21);c.lineTo(11,35);c.closePath()
     c.lineWidth=2;c.strokeStyle='#ae392a';c.stroke();c.fillStyle='#ff7321';c.fill()
     c.beginPath();c.moveTo(11,16);c.bezierCurveTo(27,0,32,9,28,17)
     c.lineWidth=3;c.strokeStyle='#ffdb5b';c.stroke()
     c.restore()
   }
   function column(size,len,fill,edge,offset){
     c.beginPath()
     for(const d of [-1,1]){
       const wave=u=>Math.sin(13*u-burst*24+d*1.7+offset)
       for(let j=0;j<=10;j++){
         const u=d<0?j/10:1-j/10
         const x=d*size*(.60+u*.31+.14*wave(u)+.06*Math.cos(32*u-burst*41))+u*3*Math.sin(burst*16+u*7)
         const y=-u*len
         if(!j){
           if(d<0)c.moveTo(x,1)
           else c.bezierCurveTo(-size*.45,-len+8+5*pulse,size*.18,-len-11,x,y)
         }else c.quadraticCurveTo(x+d*(j%2?5:-4),y-d*len*.057,x,y)
       }
     }
     c.closePath();c.fillStyle=fill;c.fill()
     if(edge){c.strokeStyle=edge;c.lineWidth=2.2;c.stroke()}
   }
   column(28,h-10,'#ff5820','#c94329',0)
   column(20+2*pulse,h-20+6*pulse,'#ffae19','#ffdd56',1.1)
   column(11+3*flash,h*(.71+.15*flash+.07*pulse),'#fff29c',null,3)
   for(const d of [-1,1]){
     c.save();c.translate(0,-h);c.scale(d,1)
     const q=4*Math.sin(burst*23+d)
     c.beginPath();c.moveTo(0,46);c.quadraticCurveTo(3,18+q,11,7+q)
     c.bezierCurveTo(27,-3,27,18+q,19,20+q);c.quadraticCurveTo(23,8+q,13,13+q)
     c.quadraticCurveTo(6,18,0,46);c.fillStyle=cream;c.fill()
     glint(21+q,30+q,3.5)
     c.restore()
   }
   for(let j=0;j<13;j++){
     const u=mod(burst*(1.9+random(j)*1.65)+random(j+81),1),y=-h*u
     const x=(j%2?1:-1)*((j%3?9:17)+8*u)+Math.sin(u*9+j)*4
     const n=2+random(j-41)*2
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+3,y+6,x*.74,Math.min(-1,y+19))
     c.strokeStyle=j%3?cream:'#ffcd47';c.lineWidth=n*.78;c.stroke()
     disk(c,x,y,n*.6,'#fffad2')
   }
   for(let j=0;j<10;j++){
     const u=mod(burst*(1.5+random(j)*.88)+random(51+j),1)
     const x=(j%2?1:-1)*(12+18*Math.sin(u*2.3)),y=-h*u
     c.save();c.translate(x,y);c.rotate(u*9+j);c.scale(.55+random(151+j)*.61,.8)
     shape(c,'#6a2931',-4,-1,-2,-5,3,-4,5,2,1,5,-4,3)
     shape(c,'#ff9b33',-4,-1,0,1,4,-2,5,2,1,5,-4,3)
     c.restore()
   }
   if(flash)oval(0,-h+14,29+13*(1-flash),9+5*(1-flash),null,'rgba(255,247,173,'+flash+')',3.3)
 }
 // 喷口前的汽泡先密后疏，扩散时保留水下冷色高光。
 const count=live?19:pre?15:7
 for(let j=0;j<count;j++){
   const n=random(21+j),u=mod(phase*(.7+n*.5)+charge*charge*.82+random(j*7+23),1)
   const len=live?h:pre?50+82*charge:32+16*n
   const x=(j%2?1:-1)*(6+(live?21:9)*n+u*10)+Math.sin(u*7+j)*3,y=-6-u*len
   const w=(1.2+3.2*n)*Math.sin(Math.PI*u)
   if(w<.65)continue
   disk(c,x,y,w,'rgba(56,32,68,.37)',live||pre?'#ffe477':'#f5a981',1)
   disk(c,x-w*.27,y-w*.38,w*.3,'#fff7de')
 }
 // 火口压住热流的根部，前唇和裂隙随水压一起亮起。
 shape(c,ink,-36,29,-23,8,-21,-2,-12,-7,11,-8,21,-3,24,11,34,25,21,34,-8,36)
 shape(c,'#66404a',-31,27,-21,9,-19,-1,17,-3,22,11,30,24,17,31,-9,32)
 shape(c,'#3a293b',-19,14,-10,8,6,7,3,16,10,28,-6,32,-20,29)
 shape(c,'#241f30',10,5,18,0,22,15,29,24,17,31,5,30,11,18)
 shape(c,'#9a5350',-30,26,-20,6,-15,8,-19,18)
 const lava=live?cream:pre?amber:'#fa5b32'
 for(const d of [-1,1]){
   c.save();c.scale(d,1);c.translate(d>0?1:-2,d>0?0:3)
   for(const w of [4.2,1.65]){
     c.beginPath();c.moveTo(7,4);c.lineTo(9,11);c.lineTo(6,15);c.lineTo(14,21);c.lineTo(13,26)
     c.moveTo(12,20);c.lineTo(18,17);c.lineWidth=w;c.strokeStyle=w>2?'#a33729':lava;c.stroke()
   }
   c.restore()
 }
 oval(0,0,20,8,'#f65d24',ink,3.2)
 oval(0,-1,16,5,heat>.6?'#ffac1d':'#611b2b','#ffc14d',1.9)
 oval(0,-1,11+heat*4,2.7+heat,live?cream:pre?amber:'#ff5929')
 if(live||pre){
   glow(0,-5,25+heat*11,.54)
   if(live)shape(c,'#fff6b0',-12,0,-8,-15,-4,-8,0,-28,6,-9,10,-14,12,0,2,2)
   glint(-15,-4,3+heat*Math.sin(t*10))
   glint(14,1,1.7+heat)
 }
 c.restore()
}
function cable(c,r,phase,released){
 const live=phase>=3&&!released,warning=phase>=2&&!live&&!released
 const k=live?'#ff5448':warning?'#ffe071':'#8da9b6'
 const sag=(released?1:Math.max(0,Math.min(1,3-phase)))*50
 const end=released?r-26:0
 for(const col of ['#091423',k]){
   c.beginPath();c.moveTo(0,r);c.quadraticCurveTo(sag,0,end,-r)
   c.strokeStyle=col;c.lineWidth=col===k?(live?5:2):8;c.stroke()
 }
 for(let j=1;j<4;j++){
   const u=j*.25,x=2*sag*u*(1-u)+u*u*end,y=r*(1-2*u)
   if(warning||live)light(c,x,y,22,'rgba(255,190,75,.69)')
   rect(c,x-5,y-4,10,8,warning||live?'#fffdda':'#4d6777')
 }
 for(const y of [-r,r])spool(c,y<0?end:0,y,11,k)
}
function current(c,r,t){
 for(let j=-3;j<=3;j++){
   const x=j*30
   for(let a=0;a<3;a++){
     const y=mod(t*70+a*r*.62+j*17,1.86*r)-.93*r
     line(c,x,y-14,x,y,'rgba(180,233,255,.42)',1.6)
     if(a===1){
       line(c,x-5,y-6,x,y,'#bde1ff',1.8);line(c,x+5,y-6,x,y,'#bde1ff',1.8)
     }
   }
 }
}
// 所有光、烟、盐粒与预警只出现在前景角色和弹道的背后。
function overlay(c,s,L,T,W,H,t){
 const i=s.level,p=s.p
 c.save()
 if(i===9){
   const g=c.createRadialGradient(p.x,p.y,112,p.x,p.y,374)
   g.addColorStop(0,'rgba(0,2,14,0)');g.addColorStop(1,'rgba(0,2,12,.61)')
   rect(c,L,T,W,H,g)
   light(c,p.x,p.y,145,'rgba(255,222,137,.12)')
 }
 for(let j=0;i<10&&j<(i===5?90:34);j++){
   const n=random(j+5),speed=8+16*n
   const x=L-22+mod(random(j*7+3)*(W+44)-L*.72+(i===8?t*speed:Math.cos(t*.9+j)*10),W+44)
   const y=T-35+mod(n*(H+70)-T*.72-t*speed*(i===8?.07:1),H+70)
   if(i===5)disk(c,x,y,.7+1.7*n,'rgba(219,249,255,.57)')
   if(i===6){
     if(j%4===0)disk(c,x,y,17+n*19,'rgba(21,10,25,.19)')
     else disk(c,x,y,n+1,'rgba(255,151,92,.58)')
   }
   if(i===8)line(c,x,y,x+4+n*12,y,'rgba(215,232,255,.40)',1.3)
   if(i===9)disk(c,x,y,.5+n*1.25,'rgba(230,204,121,.42)')
 }
 for(const z of s.sea.zones){
   if(z.x<L-190||z.x>L+W+190||z.y<T-190||z.y>T+H+190)continue
   c.save();c.translate(z.x,z.y);c.rotate(z.axis.angle);c.scale(1,z.side)
   if(z.kind==='vents')vent(c,z.axis.r,z.phase(s.elapsed))
   if(z.kind==='cables')cable(c,z.axis.r,z.phase(s.elapsed),!z.taut())
   if(z.kind==='currents')current(c,z.axis.r,s.elapsed)
   c.restore()
 }
 c.restore()
}

module.exports={palettes,rocks,floor,rail,overlay}
