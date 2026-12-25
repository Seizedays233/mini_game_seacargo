'use strict'

module.exports=function intro(scene){
 const {c,A,ink,ivory,mint,gold,pi,sat,jitter,ease,push,pop,style,box,ellipse,disk,poly,line,path,fill,grad,glow,star,label,pic,textfx,bubble,underwater,dissolve,blink,endfade,office}=scene
 function bird(x,y,z,t){
  push(x,y,z)
  const a=Math.sin(t*5)*5-2
  c.beginPath();c.moveTo(-13,a);c.quadraticCurveTo(-5,a-4,0,2);c.quadraticCurveTo(5,a-4,13,a);style(null,'#521e3e',2.7);style(null,ivory,1.45)
  pop()
 }
 function boat(t){
  let x=34+19*t,y=432-4.6*t+2*Math.sin(t*3.3),w=254-10*t
  push(x,y,w/300,.022*Math.sin(t*2.1))
  for(let i=0;i<19;i++){
    let a=(t*.68+i/19)%1
    disk(-76-120*a,-155-41*a+7*Math.sin(7*a),3+12*a,'rgba(255,247,216,'+(.4*(1-a))+')')
  }
  for(let i=0;i<18;i++){
    let a=(i/18+t*.39)%1
    line(-142-38*a,5+5*a,-65+6*Math.sin(a*41),2+5*a,'#b7ebff9e',1.1)
  }
  pic(A.shot1,-150,-188,300)
  for(let j=0;j<7;j++){
  let a=j*8+Math.sin(3*t+2*j)*2
  ellipse(40*Math.cos(j*2.56),10+a,(18-j*1.7)*(1+.4*Math.cos(t*3+j)),1.5,'#ffb44b98')
  }
  for(let i=0;i<68;i++){
  let a=(i/68+t*(.75+.4*jitter(i)))%1,X=95-245*a,Y=1.7+Math.sin(a*16+t*4)*1.1
  ellipse(X,Y,2+7*jitter(i+20),.8+jitter(i+8),i%3?'#f5f8ffcf':'#5aafe7')
  }
  for(let i=0;i<21;i++){
  let d=(t*2.3+i/21)%1
  disk(88+d*(jitter(i)*25-9),3-30*d*(1-d)*(1+jitter(i+3)),1.7*(1-d)+.3,'#f1fbff')
  }
  glow(92,-93,22,'#86faff',.43+.36*Math.sin(4*t))
  pop()
 }
 function port(t){
  const focus=ease(5.35,6.64,t),zoom=1.012+.068*ease(0,5.35,t)+focus*1.53
  const shift=ease(9.65,11.54,t)
  const drift=ease(5.87,6.78,t)*(1-ease(9.42,10.32,t))
  const cx=195+(280-195)*focus-17*shift+drift*(3.4*Math.sin(1.73*t)+.45*Math.sin(t*6.32))
  const cy=268+(177-268)*focus+184*shift+drift*(2.35*Math.cos(2.32*t)+.72*Math.cos(5.36*t))
  push(195,268,zoom)
  c.translate(-cx,-cy)
  pic(A.shot0,0,0,390)
  glow(112,310,73,'#ffaf46',.3+.05*Math.sin(t))
  for(let j=0;j<115;j++){
  let x=jitter(j*3+8)*430-15+7*Math.sin(j*735+t*.8),y=349+jitter(j)*193+.64*Math.sin(t*2+j)
  let f=j%4===0?'#ff91b386':'#8fbdff60'
  if(Math.abs(x-111)<32)f='#ffdeadbc'
  line(x,y,x+(1+jitter(j+3)*12)*(1+.52*Math.sin(t*2+j)),y,f,.4+jitter(j)*.74)
  }
  for(let j=0;j<5;j++)bird(3+j*32+t*17,75+21*Math.sin(j*3.8)+5*Math.cos(j+t)+t*4,.42+.31*jitter(j),t+j*2)
  for(let j=0;j<13;j++)star(85+jitter(j)*60,324+jitter(j+3)*39,(1+3*jitter(j))*Math.sin(3*t+j*3))
  let lamp= .65+.31*Math.sin(2.95*t-.54)
  if(t>2.92){
    push(0,0,1,0,ease(3,3.85,t)*(.35+.65*lamp))
    glow(251,361,72,'#76fff7',.9);star(250,351,14+7*lamp,'#ccffff');push(251,355,1,.15*Math.sin(2*t));poly([-3,-1,-230,-31,-226,29,4,4],grad(0,0,-234,0,'#6cfff99c','#98faff00'));pop()
    for(let k=0;k<9;k++){let q=k/9;ellipse(252+13*Math.cos(q*16+t*2),346+q*25,(6+9*Math.sin(q*pi))*(1+.28*Math.sin(t*3+k)),1,'#9dffffbf')}
    pop()
  }
  if(t<6.5)boat(t)
  if(t>5.28){
    push(0,0,1,0,ease(5.28,5.96,t))
    for(let i=0;i<3;i++){
     const k=(t*.43+i*.065)%1,x=257+k*57
     if(x>264&&x<297){poly([x,167,x+3,167,x-1,178,x-4,178],'#b1daff29')}
    }
    pop()
  }
  pop()
  if(t>5.28){
    const w=ease(5.32,6.24,t)*(1-ease(10.5,11.43,t))
    push(195,272,1,0,w)
    let g=c.createRadialGradient(0,0,115,0,0,210);g.addColorStop(0,'#04112500');g.addColorStop(.79,'#03122745');g.addColorStop(1,'#031126fa')
    fill(-200,-300,400,620,g)
    for(let j=0;j<4;j++){
      push(0,0,1,pi/2*j);c.beginPath();c.arc(0,0,164,.1,pi/2-.1);style(null,'#fff9d980',.9)
      line(159,0,175,0,ivory,1.3)
      for(let k=1;k<6;k++){c.rotate(pi/12);line(157,0,161,0,'#fffce6a1',1)}pop()
    }
    pop()
  }
 }
 function beneath(t){
  underwater(t)
  const v=t-11.55,s=.52+.48*Math.sin(3.8*v)
  let x=198+7*Math.sin(v*1.75),y=373+10*Math.sin(v*1.44)
  push(x,y,1,.13*Math.sin(v*1.3))
  for(let j=0;j<8;j++){
    let q=-.61+.17*j+.055*Math.cos(v*1.62+j)
    push(0,0,1,q,.44+.28*Math.sin(j*3+v))
    poly([-3,6,-68,-550,52,-555,6,8],grad(0,0,0,-480,'#c2ffffce','#8fd4ff72','#46b6eb00'))
    pop()
  }
  glow(0,0,160+42*s,'#71eeff',.72);glow(0,0,80+16*s,'#95f5ff',.9)
  glow(0,0,42+6*s,'#d7fff6',1);star(0,0,26+12*s,'#ffffff')
  for(let i=0;i<3;i++){
  const u=(v*.52+i/3)%1
  if(u>0)ellipse(0,2,10+145*u,1+24*u,null,'rgba(177,255,254,'+(.76*(1-u))+')',1.25*(1-u)+.25)
  }
  pop()
  for(let i=0;i<23;i++){
  let p=(v*.21+jitter(i+65)+1)%1
  bubble(195+(jitter(i)*2-1)*(40+85*p)+4*Math.cos(i*3+v*2),390-p*380,jitter(i*11)*3.7+1,.65*(1-p))
  }
  for(let i=0;i<8;i++){
  let a=v-.5-i*.14
  push(411-113*a-65*jitter(i),214+jitter(i+7)*48+6*Math.sin(a*5+i)+18*a,1+.42*jitter(i+56),-.2)
  ellipse(0,0,9,4,'#0a3355');poly([5,0,13,-5,13,5],'#0a3355')
  disk(-5,-.6,.85,'#8bf4ff');pop()
  }
 }
 function rush(t){
  for(let j=0;j<54;j++){
  let d=sat((t-.21*jitter(j+29))/.74)
  if(d>0&&d<1)bubble(-26+448*jitter(j)+14*Math.cos(d*6+j),680-d*800,4+24*jitter(j*31),.68)
  }
 }
 // 同一个封蜡包裹。第一镜绑有目的地吊牌，接件时吊牌翻到背面。
 function express(x,y,z,t){
  push(x,y,z,-.015)
  ellipse(3,48,86,11,'#66130b69')
  box(-74,-66,148,128,10,grad(0,-66,0,62,'#ffda96','#efaa57','#bf6b2a'),ink,4.8)
  box(-70,-61,140,120,8,null,'#a5552d',1.2)
  box(-69,-62,138,5,2,'#ffedb8')
  poly([-72,54,-62,43,61,43,72,54,70,60,-70,60],'#a254215e')
  for(let i=0;i<2;i++){
    push(0,0,1,i*pi/2)
    let L=i?64:74
    box(-L,-6,L*2,12,4,'#ffdf95','#682e18',2.5)
    line(-L+3,-3,L-3,-3,'#fff6cf',2.8)
    for(let j=-L+7;j<L-5;j+=11)line(j-2,4,j+3,1,'#ce8641',1)
    pop()
  }
  for(let s of [1,-1]){
    c.save();c.scale(s,1)
    for(const [f,k] of [[ink,13],['#ffdb86',8],['#fff9d1',3]]){
       path([[1,-59],[6,-85,37,-96,42,-78],[46,-64,9,-64,1,-59]],null,f,k)
    }
    c.restore()
  }
  disk(0,-63,8,'#ffdf94',ink,3)
  path([[-20,-5],[-17,-21,-5,-19],[6,-23,12,-17],[23,-14,20,-3],[26,12,13,17],[8,25,-4,21],[-20,24,-20,12],[-25,6,-20,-5]],'#db0c24','#430f22',3)
  disk(0,1,14,'#ed2033','#a80b22',2);path([[-9,-7],[-5,-13,2,-11]],null,'#ffb89d',2.9)
  push(52,22,1,.071+.18*Math.exp(-4*t)*Math.sin(24*t))
  box(-28,-19,63,43,4,'#fff4ce','#914029',1.8)
  for(let j=0;j<6;j++)line(-21+9*j,-14,-17+9*j,-14,j%2?'#208190':'#db4044',1.8)
  label('三号航标塔',3,-3,10.7,ink)
  label('急件 · 新灯芯',3,13,9,'#bf3220')
  pop()
  star(-10,-13,7*Math.sin(4*t))
  pop()
 }
 function courier(t){
  const u=t-19.4,off=ease(2.84,3.36,u),entry=ease(-.11,.21,u)
  const nod=Math.sin(pi*ease(.28,.67,u)),ready=ease(2.4,2.85,u)
  const pose= .095*nod-.066*ease(.83,1.41,u)+.124*ready-.245*off
  const height=353-97*(1-entry)+4*Math.sin(5*u)-15*nod-16*ready+7*Math.sin(off*3.14)
  push(195-460*off+17*ready,413,.293,pose)
  c.translate(-620,-height/.293)
  pic(A.achi,0,0,1254)
  const bl=Math.max(0,1-Math.abs(u-.46)/.105,1-Math.abs(u-2.16)/.093)
  for (const [x,y,r] of [[503,580,-.48],[726,575,.46]]){
   push(x,y,1,r)
   if(bl>0){
    ellipse(0,0,60,91,'#031d49')
    glow(0,0,106,'#35fbcf',.14)
    ellipse(0,0,37,Math.max(6,72*(1-bl)),mint)
   }
   glow(0,0,86,'#75ffed',.08+.08*Math.sin(7*u))
   pop()
  }
  star(459,276,38*Math.sin(3*u));star(875,568,25*Math.sin(4*u-3));star(574,987,21*Math.sin(5*u))
  pop()
 }
 function dispatch(t){
  if(t<19.4){
    const u=t-15.3,f=ease(.01,.36,u),d=u-.36
    push(195,296,1.5+.11*ease(0,4,u))
    c.translate(-195,-352)
    office(t)
    const h=d<0?-220*(1-f):d<.34?-12*Math.sin(pi*d/.34):0
    express(198+(1-f)*86,365+h,.92,Math.max(0,d))
    if(u>.35&&u<.81){for(let j=0;j<8;j++){let k=j%2?1:-1,q=sat((u-.36)/.44);push(204+ k*(69+(8+j)*2*q),411-64*q*(1-q),1,0,1-q);ellipse(0,0,7*q,3*q,'#ffecac');pop()}}
    pop()
    return
  }
  // 桌面分层，接件时先探头，应声点头，稍向后蓄力再跑出画面。
  const v=t-19.4,zoom=1+.05*ease(.3,2.35,v)
  push(195,228,zoom);c.translate(-195,-228)
  push(-65,0,1.299);office(t);pop()
  push(0,0);c.beginPath();c.rect(-2,0,395,405);c.clip();courier(t);pop()
  const q=ease(.035,.2,v)*(1-ease(.52,.9,v))
  if(q>0){
    push(333,138,q,0,q)
    for(let j=-1;j<=1;j++){push(0,0,1,.51*j);line(4,0,20,0,ink,7);line(4,0,20,0,gold,4);pop()}pop()
  }
  if(v>2.88)for(let j=0;j<12;j++){
    const r=(v-2.88-j*.019)/.43
    if(r>0&&r<1){
    const x=188+r*52+j*6,y=322+42*Math.cos(j*15)-44*r
    line(x-65*r,y,x,y,'rgba(255,239,180,'+(.78*(1-r))+')',1.4+j%3)
    }
  }
  pop()
 }
 function titleCard(t){
  underwater(t)
  for(let i=0;i<14;i++)bubble(30+jitter(i+13)*340,698-(t*62+jitter(5*i)*720)%720,2+8*jitter(i),.59)
  const u=t-23.6,z=ease(-.09,.42,u),w=325-26*(1-z),h=w*A.title.height/A.title.width
  push(195,304+(1-z)*21+2.9*Math.sin(3.4*u),1,0,z)
  c.shadowColor='#010c25ac';c.shadowOffsetY=8;c.shadowBlur=16;pic(A.title,-w/2,-h/2,w);pop()
  push(195,409,1,0,ease(.22,.64,u))
  label('第一章　青屿港邮路',0,0,18,ivory)
  for(let k of [-1,1]){line(k*100,0,k*136,0,mint,1);star(100*k,0,6,gold)}
  pop()
 }
 function draw(t){
  if(t<11.52)port(t)
  else if(t<15.3)beneath(t)
  else if(t<23.0)dispatch(t)
  else titleCard(t)
  if(t<23.6)textfx(t,t<11.52?'青屿港  ·  日落前':t<15.3?'三号航标塔  ·  水面下':'旧港邮局  ·  一件急件',t<3.9?'第一章　青屿港邮路':'')
  if(t>=11.24&&t<12.55)rush(t-11.24)
  if(t>22.62&&t<23.88)rush(t-22.62)
  dissolve(t,.45)
  blink(t,11.52,.41,'#b6f5ff')
  dissolve(t-15.3,.18);blink(t,23,.33,'#76dcf5')
  endfade(t,26)
 }
 return draw
}
