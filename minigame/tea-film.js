'use strict'
const story=require('./tea-story')
const {sin,cos,PI}=Math,tau=2*PI
// 取景框等比平移。首次点到下一句时也会落在对应的物件上。
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
function shot(final,i,age){
 const p=smooth(age/story.span)
 // 放大倍数、水平和垂直取景位置。0 为左上，1 为右下。
 if(!final){
   if(i===1)return [1.40+.10*p,.42,.70+.28*p] // 断绳与车内的刨花
   return i===2?[1.1-.1*p,.45,.44]:[1+.06*p,.43,.25]
 }
 // 先给壶嘴里的租客特写，沿着壶嘴拉开，看见听他解释的盖婶。
 if(i===0)return [2.14+.2*p,0,.32]
 if(i===1)return [2.34-.88*p,.04*p,.32+.24*p]
 if(i===2)return [1.46-.15*p,.04,.56]
 if(i===3)return [1.08,.5,.86]
 return [1.53-.53*p,.48,0]
}
// 同一张货单在片头过磅、片尾签收。印章落下与短音共用时刻。
function docket(c,ui,final,age,x,y,w){
 if(age<.38)return
 const {box,label,gradient}=ui
 const enter=smooth((age-.38)/.39),k=Math.min(1,w/305)
 const ink='#15324a',seal=final?'#c43129':'#146997'
 c.save()
 c.translate(x+w*.5,y+62*(1-enter))
 c.rotate((1-enter)*.19-.048)
 c.scale(k,k);c.globalAlpha*=enter
 box(-129,-33,262,83,7,'#02142480')
 box(-130,-38,260,79,7,gradient(-38,79,'#fffdeb','#ffe5ac'),ink,2.5)
 box(-123,-31,246,65,4,null,'#c29050',1)
 for(const d of [-1,1])for(let j=0;j<6;j++)box(d*116-1.8,-24+9.7*j,3.6,4,1.8,'#b47f43')
 box(-103,-21,4,17,1,seal)
 label('青屿港邮局   /   白瓷货站',-93,-13,12,ink,true,'left')
 box(-103,1,143,1,0,'#ccab71')
 label('青花茶具    一壶四杯',-103,16,15,ink,true,'left')
 if(age>=story.stampAt-.13){
   const u=(age-story.stampAt)/.13
   const bounce=u<0?1+.42*u*u:1-.09*Math.sin(clamp(u)*PI)
   c.translate(79,2);c.rotate(-.21);c.scale(bounce,bounce)
   c.globalAlpha*=clamp(1+u)
   for(const r of [28,25]){
     c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=seal;c.lineWidth=r===28?2:1;c.stroke()
   }
   for(const d of [-1,1]){
     box(-14,d*10-.65,28,1.3,0,seal)
     for(const j of [-1,0,1])box(7*j-1.5,d*16-1.5,3,3,1.5,seal)
   }
   label(final?'已签收':'已过磅',0,0,14,seal,true)
 }
 c.restore()
}
function create(c,env){
 let sheet,requested=false
 return function teaFilm(final,H,top,bottom,i,age,{label,register,box,gradient}){
   if(!requested&&env.image){
     requested=true
     env.image('art/film/tea.jpg',im=>{sheet=im})
   }
   const rows=final?story.ending:story.intro,turn=rows[Math.min(rows.length-1,i)]
   const t=i*story.span+age,y=H-bottom-169,space=y-top-55
   const color=final?'#ffcf62':'#79f6e0',bg=final?'#4b2531':'#0c4056'
   box(0,0,390,H,0,gradient(0,H,bg,'#03182d'))
   const w=Math.min(390,space*.75),h=w*4/3,x=195-w/2,dy=top+55+(space-h)/2
   const [z,u,v]=shot(final,i,age)
   const sx=u*(1-1/z),sy=v*(1-1/z)
   if(sheet){
     c.drawImage(sheet,(final?769:1)+766*sx,1024*sy,766/z,1024/z,x,dy,w,h)
     box(x,dy,w,40,0,gradient(dy,40,bg,'rgba(0,20,35,0)'))
     box(x,dy+h-59,w,60,0,gradient(dy+h-59,60,'rgba(0,20,35,0)','#051e32'))
   }else{
     const type=final?7:0
     c.save();c.translate(195,top+space*.55)
     c.scale(4,4)
     require('./relic-art')(c,{box,ring:(x,y,r,k,b,d=1)=>{c.beginPath();c.arc(x,y,r,0,tau);if(k){c.fillStyle=k;c.fill()}if(b){c.lineWidth=d;c.strokeStyle=b;c.stroke()}},line:(x,y,u,v,k,d)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=k;c.lineWidth=d;c.stroke()}})(0,0,'tea'+type)
     c.restore()
   }
   // 只给釉面和灯光添加动态反光，原画保持比例，人物不做拉伸。
   if(sheet)for(const [px,py,k] of final?[[.48,.51,8],[.22,.76,5],[.51,.24,5],[.86,.7,7]]:[[.4,.24,7],[.71,.71,6],[.14,.52,5],[.58,.84,7]]){
     const a=.5+.5*sin(t*2.8+px*46),r=k*a
     const fx=(px-sx)*z,fy=(py-sy)*z
     if(fx<.04||fx>.96||fy<.04||fy>.96)continue
     c.save();c.translate(x+fx*w,dy+h*fy);c.rotate(a*.4)
     c.fillStyle='#fffadd';c.beginPath()
     for(let j=0;j<8;j++){const s=j%2?r*.22:r;c.lineTo(s*cos(j*PI/4),s*sin(j*PI/4))}
     c.closePath();c.fill();c.restore()
   }
   for(let j=0;j<16;j++){
     const u=(t*.076+j*.271)%1
     c.beginPath();c.arc(j%2?15+9*sin(j+t):375+9*sin(j+t),top+55+space*(1-u),1.5+j%4,0,tau)
     c.strokeStyle='rgba(221,255,255,.55)';c.lineWidth=1;c.stroke()
   }
   if(i===(final?3:2))docket(c,{box,label,gradient},final,age,x,dy+h-60,w)
   label(final?'壶嘴里弄  ·  茶会照常':'第三章  ·  一盏失窃的茶',21,top+31,17,color,true,'left')
   box(295,top+13,78,36,16,'#081f3899','#9cbec7',1)
   label('跳过  ›',334,top+31,14,'#fffbea',true)
   register(final?'skipFinale':'skipPhoto',292,top+8,88,48)
   if(final)register('nextPier',0,0,390,H)
   box(13,y,364,155,19,'#082940','#528ba6',1.5)
   const speaker=turn[0],k=speaker==='阿波'?'#70f5dc':speaker==='盖婶'?'#ffcd68':speaker==='小虾'?'#ffa598':'#ff9f5b'
   box(27,y+13,62,26,8,k)
   label(speaker,58,y+26,16,'#041c2d',true)
   label(speaker==='阿波'?'邮局调度员':speaker==='盖婶'?'茶壶房东':speaker==='小虾'?'壶嘴租客':'深海投递员',101,y+27,13,k,true,'left')
   let remaining=story.phrase(turn).count(age)
   for(const [n,line] of turn.slice(1).entries()){
     label(line.slice(0,Math.max(remaining,0)),29,y+66+28*n,16,'#fff9e6',false,'left')
     remaining-=line.length
   }
   rows.forEach((_,j)=>box(30+17*j,y+128,13,4,2,j<=i?k:'#284f67'))
   label(i===rows.length-1?(final?'完成投递  ›':'出发追查  ›'):'点击继续  ›',354,y+130,14,'#76f5dd',true,'right')
 }
}
// 两次跨区缆运。双轮走在承重缆上，吊舱只绕承重点摆动，制动和关锁音同步。
const ferryPens=new WeakMap()
function ferry(c,s,w,h,top,bottom,p){
 if(p<=0||p>=1)return
 if(!ferryPens.has(c))ferryPens.set(c,require('./diving-lift').pen(c))
 const {ink,ice,cream,mint,oval,dot,line,poly,box,grad,glow,rivet,star,bubble,pair,
   brass,chrome,tube,beacon,badge,lamps,lightCone,glass}=ferryPens.get(c)
 const warm=s.level===15,use=h-top-bottom,k=Math.min(w/390,use/615)
 const t=2.15*p,open=smooth(p/.14)*(1-smooth((p-.86)/.14))
 const rail=top+use*.46-122*k,mid=w*.5,span=w/k
 const travel=smooth(p/.78),distance=482*travel
 const brake=smooth((p-.63)/.15)*(1-smooth((p-.78)/.19))
 const stop=brake*sin((p-.69)*34)
 const x=12*travel-138*Math.pow(1-travel,4)+1.7*stop
 const light=warm?'#ffb343':mint
 const width=span/2,above=rail/k,below=(h-rail)/k
 const wrap=(a,b)=>a-b*Math.floor(a/b)
 const wash=(x,y,r)=>glow(x,y,r,warm?'rgba(255,138,32,.56)':'rgba(98,255,243,.47)')
 const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
 function city(){
   // 深层管线、耐压仓、索道塔的视差分别由同一段缆长推进。
   rect(-width,-above,span,h/k,warm?
     grad(0,-above,0,below,'#100f36','#803b54','#fa9650','#512c46','#071831'):
     grad(0,-above,0,below,'#061938','#06577c','#0cb2be','#124c70','#03172e'))
   wash(12,116,284)
   for(let n=0;n<5;n++){
     const u=width*.5+n*60+12*sin(t+n)
     poly([u,-above,u+9+7*n,-above,u-86,298,u-205,298],
       grad(0,-above,0,287,warm?'rgba(255,194,130,.25)':'rgba(129,255,255,.24)','rgba(58,211,255,0)'))
   }
   const far=warm?'#75334d':'#134971',ridge=warm?'#a64f4a':'#217f93'
   // 缆索上方留一群逆着水流游过的小鱼，尾鳍各自摆动。
   c.save();c.globalAlpha*=.52
   for(let i=0;i<8;i++){
     const a=width*.32+i*26-distance*.36-28*t,b=-164+19*sin(i*2.24)+4*cos(5*t+i)
     const fin=6+1.5*sin(13*t+i)
     poly([a+6,b,a+13,b-fin,a+13,b+fin],far)
     oval(a,b,9,4.5,far)
     dot(a-5,b-1,1.1,ice)
   }
   c.restore()
   for(let i=0;i<span/100+3;i++){
     const a=107*i-width-73-distance*.2,b=102+38*cos(i*1.8)
     // 圆拱外壳、舷窗和相邻仓之间的密封接环。
     rect(a,b+34,110,16,far)
     oval(a+53,b,47,36,far)
     rect(a+6,b,94,below-b,far)
     box(a+2,b-4,102,10,5,ridge,far,3)
     for(let m=0;m<3;m++){
       const px=a+24+m*29
       dot(px,b+25,10,ridge)
       dot(px,b+25,7,(i+m)%3?far:'#ffc571')
       dot(px-2,b+22,1.6,'#bfe1d0')
     }
     if(warm){
       rect(a+39,b-124,34,108,far);rect(a+33,b-124,46,10,ridge)
       rect(a+44,b-112,4,86,ridge)
       oval(a+56,b-124,20,4,'#ffa059',far,3)
       for(let j=0;j<6;j++){
         const q=wrap(j/6+t*.59,1)
         const x=a+56+14*sin(q*6+j),y=b-130-q*104
         dot(x,y,2+4*q,'rgba(255,201,171,.16)','rgba(255,217,180,.44)',1)
       }
     }else{
       box(a+36,b-45,34,13,4,ridge,far,3)
       rect(a+50,b-68,6,23,far)
       dot(a+53,b-68,4,'#7cf4f4',far,3)
     }
   }
   const beam=warm?'#3b213a':'#062945',edge=warm?'#804150':'#125578'
   for(let i=0;i<span/285+3;i++){
     const left=i*285-width-90-distance*.58
     line(left,-above,left,below,beam,28)
     line(left-7,-above,left-7,below,edge,3)
     line(left,-48,left+86,-134,beam,15)
     line(left,-45,left+86,-131,edge,2)
     box(left-26,-58,52,28,5,edge,beam,4)
     for(const d of [-1,1])dot(left+16*d,-44,4,beam)
     // 索塔下垂的备用缆与吊灯。
     c.beginPath();c.moveTo(left,-132);c.quadraticCurveTo(left+142,-12,left+285,-132)
     c.strokeStyle=beam;c.lineWidth=4;c.stroke()
     for(const j of [1,2,3]){
       const q=j/4,b=-132+240*q*(1-q),a=left+285*q
       line(a,b,a,b+20,beam,3)
       oval(a,b+16,9,warm?12:9,warm?'#ed6626':'#f8b655',beam,2)
       oval(a,b+15,4,8,cream);line(a-7,b+6,a+7,b+6,beam,5)
       if(warm)line(a,b+29,a,b+39,'#af3431',3)
       glow(a,b+16,25,'rgba(255,184,53,.45)')
     }
   }
   // 下方的两根高压管由钢箍固定，侧边给柔性供电缆留出弧垂。
   const pipe=289
   for(const y of [pipe,pipe+23]){
     rect(-width,y-10,span,20,beam)
     rect(-width,y-7,span,9,edge)
     rect(-width,y-6,span,2,ridge)
   }
   for(let n=0;n<span/114+2;n++){
     const a=n*114-width-wrap(distance*.74,114)-6
     c.beginPath();c.moveTo(a,pipe+23);c.quadraticCurveTo(a+57,pipe+81,a+114,pipe+23)
     c.strokeStyle=beam;c.lineWidth=5;c.stroke()
     box(a-9,pipe-15,18,54,4,edge,beam,3)
     for(const j of [0,23])dot(a,pipe+j,4,beam)
     box(a-5,pipe+9,10,4,2,light)
   }
   rect(-width,pipe,span,Math.max(0,below-pipe),grad(0,pipe,0,below,'rgba(0,13,38,0)','#031430c4','#031430'))
   // 海草随水流弯曲，保持在到站牌以下。
   for(let i=0;i<span/85+3;i++){
     const a=i*85-width-wrap(distance*.87,85)-35
     for(let j=-1;j<=1;j++){
       const x=a+j*7,y=below+2,h=Math.min(use/k*.12,62+28*cos(i*2.8+j))
       const sway=6*sin(3*t+i+j)
       c.beginPath();c.moveTo(x-7,y)
       c.bezierCurveTo(x+j*8-16,y-.54*h,x+j*23+16+sway,y-.62*h,x+j*24+sway,y-h)
       c.bezierCurveTo(x+j*23+31+sway,y-.65*h,x+j*8,y-.46*h,x+7,y)
       c.fillStyle='#02132b';c.fill()
     }
   }
   for(let i=0;i<36;i++){
     const a=wrap(i*167-distance*.67,span+30)-width-15,b=wrap(i*91-t*(23+i%7*6),h/k)-above
     c.save();c.globalAlpha*=.25+.13*(i%4);bubble(a,b,1+i%5);c.restore()
   }
 }
 function trolley(){
   // 绞合的主缆、主轮、压轮、铰接支架。轮组不跟着吊舱倾斜。
   for(const [v,d,color] of [[0,13,ink],[-1,8,'#668697'],[-3,2,'#bde7eb']])line(-width-2,v,width+2,v,color,d)
   for(let i=-width-12-wrap(distance,12);i<width;i+=12)line(i,-4,i+5,3,'#2b4c67',2)
   c.translate(x,0)
   box(-71,-22,142,20,8,chrome(-23,22),ink,3)
   box(-51,-17,102,11,4,ink);box(-43,-15,86,4,2,'#527288')
   pair(d=>{
     c.save();c.translate(61,-21);c.rotate(d*(distance+x)/17)
     dot(0,0,20,brass(-20,40),ink,3)
     dot(0,0,14,ink)
     for(let j=0;j<6;j++){line(0,-5,0,-12,'#7eb4ca',4);c.rotate(tau/6)}
     c.restore()
     dot(61,15,10,chrome(6,19),ink,3)
     poly([51,-23,70,-23,67,19,54,19],tube(51,19),ink,2)
     dot(61,-21,7,brass(-28,14),ink,2);rivet(61,15,4)
     line(56,12,19,23,ink,13);line(56,12,19,23,'#fa9c1c',7);line(52,10,18,20,cream,1.7)
   })
   box(-27,-30,54,54,12,brass(-30,53),ink,3)
   box(-21,-25,42,46,9,chrome(-25,46),ink,2)
   beacon(0,-12,7,p>=.78,t)
   for(const d of [-1,1])rivet(d*13,7,3)
   c.translate(0,22)
 }
 function car(){
   const cyan=warm?['#ffcd69','#ff8240','#db3824','#8d1c30','#43192c']:['#99fff8','#1ddecd','#0aa6aa','#03627e','#063b61']
   const swing=.082*sin((.5-travel)*PI*1.6)*sin(p*PI)-.067*stop
   c.rotate(swing)
   pair(()=>{
     // 底座沿承重销摆动，顶部转轴保持在双轮中点。
     line(7,1,76,48,ink,18);line(7,1,76,48,'#9ecbd2',12)
     line(11,-1,74,42,ice,2)
     line(26,14,53,33,ink,19);line(26,14,53,33,'#f6a419',14)
     line(24,8,52,27,cream,3)
   })
   dot(0,0,14,brass(-15,30),ink,3);dot(0,0,8,ink);rivet(0,0,5)
   c.translate(0,130)
   pair(()=>{
     lightCone(77,84,-.21,.85)
     for(let j=0;j<7;j++){
       const q=wrap(t*.97+j/7,1)
       bubble(123+q*34+6*sin(q*13),8-121*q,1.9+(j%4)*.8)
     }
     box(94,-43,42,99,17,chrome(-43,99),ink,4)
     box(112,-28,27,65,12,tube(112,27),ink,3)
     for(const v of [-17,20])box(118,v-7,23,12,4,brass(v-6,11),ink,2)
   })
   box(-121,-79,242,158,43,chrome(-79,158),ink,4)
   box(-115,-75,230,149,38,grad(0,-74,0,75,...cyan),ink,2.6)
   box(-108,-67,216,134,33,null,cyan[0],1.7)
   box(-88,-87,176,19,8,brass(-88,21),ink,3)
   for(const d of [-1,1]){
     rivet(d*74,-78,4);rivet(d*54,-78,3)
     line(35*d,-83,62*d,-83,ice,2)
   }
   pair(d=>{
     box(83,-48,22,97,9,chrome(-49,100),ink,2.9)
     box(87,-41,14,70,6,ink)
     for(let j=0;j<5;j++)box(89,-37+13*j,10,9,3,j<=travel*5?light:'#285274')
     rivet(94,39)
     if(warm){
       // 窑口缆舱挂有两枚红灯笼，吊绳的末端随刹车向前摆。
       c.save();c.translate(119,-44)
       c.rotate(d*(-swing+.14*sin(t*4)+.19*stop))
       line(0,-10,0,51,ink,4);line(0,28,0,53,'#e95423',2.7)
       oval(0,18,17,21,'#bb2131',ink,3);oval(0,17,12,20,'#ff5228');oval(0,17,5,19,'#ffad2f')
       for(const v of [-4,34])box(-10,v,20,7,3,brass(v,7),ink,1.9)
       oval(-4,9,5,3,cream);wash(0,18,32);c.restore()
     }
   })
   box(-109,55,218,31,14,chrome(55,30),ink,4)
   box(-98,60,196,18,8,ink)
   for(let i=-5;i<=5;i++)line(14*i-3,74,14*i+3,64,'#ffb433',5)
   lamps(81,77,t,p>=.78)
   glass(warm?2:0,p,t,stop)
   badge(79)
   if(p>.28&&p<.59){
     const q=(p-.28)/.31
     star(-73+142*q,-74+3*cos(q*PI),7*sin(q*PI),ice)
   }
 }
 c.save();c.lineJoin=c.lineCap='round'
 // 与海沟接驳共用圆形揭幕；掠过画面的吊索和驾驶舱都裁进同一扇窗。
 const r=(Math.hypot(mid,Math.max(rail+122*k,h-rail-122*k))+8)*open
 if(open<1){c.beginPath();c.arc(mid,rail+122*k,r,0,tau);c.clip()}
 c.save();c.translate(mid,rail);c.scale(k,k)
 city();trolley();car()
 c.restore()
 const opacity=smooth((p-.125)/.1)*(1-smooth((p-.77)/.13))
 if(opacity>0){
   c.save();c.globalAlpha*=opacity;c.translate(mid,top+use*.813+8*(1-opacity));c.scale(k,k)
   box(-119,-20,238,45,21,ink,ink,3)
   box(-118,-21,236,42,20,grad(0,-21,0,21,'#285574','#061c34'),light,1.8)
   for(const d of [-1,1])rivet(106*d,0,3)
   c.textAlign='center';c.textBaseline='middle';c.font='bold 15px sans-serif';c.fillStyle=ice
   c.fillText(warm?'窑口缆舱':'寄存缆舱',-60,0)
   c.fillStyle=light;c.fillText(warm?'沸泉窑场':'末班寄存处',47,0)
   for(const u of [-17,-10]){
     line(u,-4,u+4,0,light,2);line(u+4,0,u,4,light,2)
   }
   c.restore()
 }
 if(open<1){dot(mid,rail+122*k,r,null,ink,12);dot(mid,rail+122*k,r,null,light,5)}
 c.restore()
}
module.exports={create,ferry}
