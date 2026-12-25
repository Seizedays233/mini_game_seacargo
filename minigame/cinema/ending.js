'use strict'
const {octopus,drawDevice}=require('./octopus')
const {drawShadow}=require('../trench-actors')
module.exports=function ending(scene){
 const {c,A,W,H,ink,ivory,mint,gold,pi,jitter,ease,mix,push,pop,style,box,ellipse,disk,poly,line,fill,grad,shade,glow,star,label,pic,textfx,bubble,underwater,dissolve,blink,endfade,windowDust,office,parcel}=scene
 function seeThrough(t){
  underwater(t)
  if(t<1.6){
   const fade=ease(.06,1.48,t)
   push(260+60*fade,208-105*fade,1.69-.91*fade,.22*fade,.52*(1-fade))
   drawShadow(c,t,.03);pop()
  }
  const rise=ease(.18,1.73,t),near=ease(4.04,6.59,t)
  let z=.69+.35*rise+near*.26
  push(194+12*Math.sin(2*t)*(1-rise),297+150*(1-rise)-8*near,z,-.02*(1-rise),.16+.84*rise)
  c.translate(-195,-285);octopus(c,t,'shoot');pop()
  for(let j=0;j<8;j++){
    const u=(t/3.8+jitter(55+j))%1
    bubble(58+257*(j%2)+12*Math.cos(t*2+j*6.2),530-429*u,3+5*jitter(j+10),Math.sin(pi*u)*.88)
  }
  if(t>5.06){
  const a=ease(5.06,5.55,t),p=ease(5.47,6.19,t),d=135-p*46
  push(195,304,1,0,a*.8)
  for(let k=0;k<4;k++){
  push(0,0,1,pi/2*k)
  poly([d-20,-d,d,-d,d,-d+20],null,p>.93?mint:ivory,1.5);pop()}
  pop()
  star(171,289,16*Math.sin(ease(5.47,6.36,t)*pi))
  }
 }
 function photo(n,x,y,w,r=0,caption='',show=1){
  let side=w/300
  push(x,y,side,r,show)
  c.shadowColor='#0c041995';c.shadowOffsetY=8;c.shadowBlur=18
  box(-150,-162,300,332,3,'#fff3d8','#d7b899',.8)
  c.shadowBlur=c.shadowOffsetY=0;c.shadowColor='transparent'
  box(-138,-150,276,276,2,ink)
  c.save();c.beginPath();c.rect(-137,-149,274,274);c.clip()
  if(n===5)pic(A.shot5,-137,-149,274,274)
  else{
   if(n===0&&'filter' in c)c.filter='blur(3.8px)'
   const pad=n===0?24:0
   const film=A.shot7,w=film.width/2,h=film.height/2
   const dx=w*3/627,dy=h*3/627
   c.drawImage(film,(n%2)*w+dx,(n>>1)*h+dy,w-2*dx,h-2*dy,-137-pad,-149-pad,274+pad*2,274+pad*2)
  }
  c.restore()
  if(caption){label(caption,0,147,15.8,'#554337');line(-113,147,-88,147,'#b79b75',1.2);line(88,147,113,147,'#b79b75',1.2)}
  pop()
 }
 function portrait(t){
  underwater(t);fill(0,0,W,H,'#06112f66')
  const k=ease(6.76,7.58,t),turn=ease(9.2,10.54,t)
  photo(5,195,280+7*k-6*turn,468-k*147+turn*8,-.082*k+.048*turn,'最后一张')
 }
 function darkroom(t){
  const k=ease(10.8,14.55,t),x=195+6*k,y=261
  push(x,y,390/1024*(1.035+.13*k))
  c.translate(-512,-677)
  pic(A.shot4,0,0,1024,1536)
  glow(512,144,277,'#ff4722',.44+.065*Math.sin(3.6*t))
  for(let j=0;j<8;j++){
  const x=368+j*40,y=1300+45*Math.sin(j*36)
  ellipse(x+8*Math.sin(t+j),y,12*Math.sin(t+j)**2,1.5,'#ff9b736f')
  }
  if(Math.abs(t-12.62)<.069||Math.abs(t-15.1)<.068){
    for(let [xp,yp] of [[465,689],[590,686]]){
     ellipse(xp,yp,17,25,'#ff9562')
     c.beginPath();c.moveTo(xp-15,yp+1);c.quadraticCurveTo(xp,yp+9,xp+15,yp-1);style(null,'#260b22',5)
    }
  }
  for(let [xp,yp] of [[403,620],[596,598]])star(xp,yp,18*Math.max(0,Math.sin(t*3+xp)))
  pop();windowDust(t)
  const u=ease(11.1,11.86,t),v=ease(13.52,14.15,t)
  if(u>0&&v<1)photo(0,286-80*v,644-u*255+400*v,169,.14-.23*v,'第一张',u)
 }
 function bench(t,night=false){
  fill(0,0,W,H,night?'#360c24':'#b3633d')
  for(let i=0;i<9;i++){
  const y=79*i
  shade(y,79,...(night?['#551826','#360f25','#501326']:['#d3844c','#e9a464','#cb6f3b']))
  line(0,y+1,W,y+1,night?'#230718':'#733c2f',1.6)
  line(0,y+3,W,y+3,night?'#ff90a422':'#fed47b87',1.4)
  for(let j=0;j<11;j++){
  const x=jitter(i*72+j+9)*510-90,yy=y+6+68*jitter(j*44+i)
  c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+48,yy-4,x+60,yy+3,x+150,yy-1);style(null,night?'#fb7c5329':'#842a1626',jitter(i*8+j)*2+.2)
  }
  }
  glow(155+18*Math.sin(t),164,310,night?'#ff4323':'#ffe384',.37)
  for(let i=0;i<2;i++){
  push(i?373:8,i?553:140,1,.18-i*.5)
  fill(-36,-220,72,590,'#1b0f1dc9')
  for(let j=-9;j<=15;j++){for(let h of [-1,1])box(h*30-2.7,j*13,5.4,8,1,night?'#ac443c':'#ffbf80')
  if(j%4===0)box(-23,j*13,46,47,1,night?'#82232e':'#734a3e')}
  pop()
  }
 }
 function prints(t){
  bench(t,true)
  const u=ease(24.4,25.66,t)
  for(let i=0;i<3;i++){
  const start=[15.96,18.14,20.3][i]
  if(t<start)continue
  const f=ease(start,start+.49,t),delta=i===2?0:ease([18.1,20.28][i],[18.8,21.05][i],t)
  const r=(1-f)*.28+[-.095,.08,-.032][i]+delta*[-.11,.17,0][i]
  const x=mix(i===1?-211:583,195,f)+delta*(i===0?-84:83)
  let y=mix(394,287,f)+delta*(i===0?-91:-36)
  let w=307-delta*94
  let xx=mix(x,[100,289,197][i],u),yy=mix(y,[180,184,375][i],u)
  photo(i+1,xx,yy,mix(w,[173,173,209][i],u),r,['卷师傅的早晨','六条小鱼','万响的午睡'][i])
  }
  if(t>=21&&t<24.35){
   let p=.25+.55*(.5+.5*Math.sin(3.35*t))
   glow(174,201,31,'#ffeb72',p)
   star(171,200,7+6*p)
  }

 }
 function makeBook(t,x,y,s,tilt,credit){
  push(x,y,s,tilt)
  box(-130,-167,265,353,7,'#12172e')
  box(-124,-166,255,345,6,'#fad69f','#17243b',2)
  for(let i=0;i<3;i++)line(-105,170+i*3,121,170+i*3,'#9a6b4c',.7)
  box(-132,-180,262,350,6,grad(0,-180,0,170,'#17597a','#0a3750','#092535'),ink,3)
  box(-130,-177,15,345,4,'#136476')
  line(-111,-177,-111,167,'#f6b44a',1.4)
  box(-97,-162,210,314,3,null,'#d1b477',1.25)
  for(let j=0;j<18;j++){let px=70*Math.sin(j*4.1),py=65*Math.cos(3*j)+10;disk(px,py,1.8,'#64c7db97')}
  label('深海居民',7,-119,34,ivory)
  line(-78,-86,93,-86,'#e1bd76',1)
  push(6,8,.592);c.translate(-195,-285);octopus(c,0,'cover');pop()
  label('摄影　老焦',8,107,15,gold)
  label('青 屿 港　·　影 像 集',7,132,9,'#9bd8e0')
  for(let k of [-1,1])star(k*86+7,-144,7,gold)
  pop()
  if(!credit)return
  let f=ease(28.28,28.89,t)
  push(195,690-128*f,1,0,f)
  box(-164,-48,328,96,8,'#fff0cf',ink,1.8)
  label('联 合 摄 影',0,-19,13,'#b74830')
  for(let k of [-1,1])line(60*k,-19,143*k,-19,'#c08f55',1)
  label('一位居住在海拔负三千六百米的',0,4,14.5,ink,false)
  label('无名摄影师',0,26,18,'#103e52')
  pop()
 }
 function spread(t){
  bench(t)
  photo(2,33,123,188,-.42,'六条小鱼');photo(3,363,329,190,.33,'万响的午睡')
  const f=ease(27.64,28.31,t)
  makeBook(t,195,274-119*(1-f),1.03+.15*(1-f),-.066+.018*f,true)
  for(let j=0;j<5;j++)star(105+36*j,131-3*j,6*Math.sin((t-28.3)*2.6-j*.7))
  windowDust(t)
  shade(0,100,'#071321de','#06122500')
  label('几个月后  ·  青屿港',18,32,14.6,ivory,true,'left')
 }

 function cartons(t){
  const u=t-32.35
  const f=ease(.45,1,u),g=ease(1.05,1.52,u),h=ease(2.28,2.8,u),zoom=ease(3.86,4.59,u)
  push(195,268,1+1.12*zoom)
  c.translate(-195-74*zoom,-268-117*zoom)
  pic(A.shot8,0,0,390)
  glow(207,52,60,'#ffe381',.45+.1*Math.sin(u*2));star(157,208,8*Math.sin(2.44*u))
  for(let i=0;i<5;i++)star(295+i*9,164+(3*i)%8,3*Math.sin(u*2.6+i))
  windowDust(u)
  makeBook(t,-96+182*f,422,.423,.19-.32*f,false)
  push(194,609-146*g,.93,-.01)
  box(-73,-33,146,55,6,'#7e3b27',ink,2.4)
  for(let r=0;r<2;r++)for(let i=0;i<10;i++){
    let x=-62+13.6*i,y=-31+r*17
    box(x-5,y,10,15,2,'#ffca48',ink,1.2)
    ellipse(x,y,5,2,'#323446',ink,.6)
    fill(x-4,y+5,8,3,'#dd5b2f')
  }
  box(-73,4,146,21,3,'#ffc977',ink,2)
  label('胶卷 × 20',0,14,11,ink)
  pop()
  push(477-217*h,392-3*Math.sin(h*pi),1,.16*(1-h))
  ellipse(0,39,68,7,'#7c190e7f')
  drawDevice(c,0,0,144,true)
  star(33,-42,9*Math.sin((u-3)*4));pop()
  if(u>4.22){
     let p=ease(4.22,4.53,u)
     for(let j=-1;j<=1;j++){
       push(291,340,.95,.78*j,p)
       line(0,-7,0,-14-2*p,ink,4);line(0,-7,0,-14-2*p,gold,2)
       pop()
     }
  }
  pop()
 }
 function seal(t){
  const u=t-39.75,z=ease(.05,2.92,u)
  push(195,249,1.38+.32*z)
  c.translate(-197,-366);office(t)
  const flash=ease(43.91,44,t)
  let drop=ease(43.61,44,t)-ease(44.14,44.48,t)
  let j=t>=44?Math.exp(-(t-44)*19)*Math.cos((t-44)*48):0
  push(197,362+3*j,1.06,-.035)
  parcel(0,0,1,flash)
  if(drop>0){
  push(22,32-260*(1-drop),1,-.13*(1-drop))
  box(-16,-69,32,48,10,'#a84724',ink,2.7)
  ellipse(0,-72,26,21,'#e67a39',ink,3)
  ellipse(-6,-82,12,3,'#ffb158')
  box(-24,-42,48,14,5,'#ffbe47',ink,2)
  box(-43,-30,86,19,4,'#7d3b26',ink,3);box(-40,-11,80,7,2,'#dd4d29',ink,1.5)
  pop()
  }
  if(t>44.1)for(let k of [-1,1])star(20+k*49,24,8*Math.sin(pi*ease(44.14,44.83,t)))
  pop();pop()
 }
 function reward(t){
  const u=t-45.2
  underwater(t)
  push(195,332,1.04+.16*ease(.1,2.56,u),.04*Math.sin(t*1.84))
  c.translate(-195,-285);octopus(c,u,'gift');pop()
  const p=ease(.1,.6,u)
  push(195,565,1,0,p)
  line(-114,0,-58,0,'#5e9cb3',1);line(58,0,114,0,'#5e9cb3',1)
  label('−3600 m',0,0,17,ivory)
  for(let k of [-1,1])star(115*k,0,5,mint)
  pop()
 }
 function draw(t){
  if(t<6.65)seeThrough(t)
  else if(t<10.8)portrait(t)
  else if(t<16)darkroom(t)
  else if(t<27.7)prints(t)
  else if(t<32.35)spread(t)
  else if(t<39.75)cartons(t)
  else if(t<45.2)seal(t)
  else reward(t)
  let header=t<6.65?'万籁井底  ·  剩余 1 张':t<10.8?'万籁井底  ·  剩余 0 张':t<16?'几天后  ·  老焦的暗房':t<27.7?'老焦的暗房  ·  洗出来的照片':t<39.75?'青屿港邮局  ·  又一件包裹':'青屿港邮局  ·  投递地址'
  if(t<27.7||t>=32.35&&t<45.2)textfx(t,header,t<4.1?'第二章　海沟里的摄影师':'')
  dissolve(t,.45)
  blink(t,6.65,.43)
  dissolve(t-10.8,.39,'#2d081a')
  dissolve(t-16,.16,'#350e22')
  dissolve(t-27.7,.32,'#fce9c4')
  dissolve(t-32.35,.31,'#ffefd0')
  dissolve(t-39.75,.19)
  dissolve(t-45.2,.41)
  blink(t,48.12,.42);endfade(t,49)
 }
 return draw
}
