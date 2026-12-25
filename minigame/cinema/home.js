'use strict'
const {drawMother,drawKid}=require('./queen')
module.exports=function home(scene){
 const {c,A,script,H,mint,pi,tau,sat,jitter,ease,mix,push,pop,style,box,ellipse,disk,poly,line,fill,grad,shade,glow,star,label,pic,sel,textfx,bubble,underwater,dissolve,blink,endfade,windowDust}=scene
 // 第一章终场。所有运动用秒取样；灯光、角色关节、船与水迹各有独立时钟。
 const {sin,cos,abs,max}=Math
 function camera(cx,cy,z=1,y=H/2){push(195,y,z);c.translate(-cx,-cy)}
 function pulse(x,y,n,start,t,scale=1){
  const dt=t-start
  if(dt<0||dt>=.64*n)return 0
  const k=(dt%.64)/.49
  if(k>=1)return 0
  const p=sin(pi*k)**1.3
  push(x,y,scale)
  glow(0,0,62,'#1bdfff',p*.87);glow(0,0,30,'#acffff',p)
  star(0,0,29*p,'#e0ffff')
  for(const r of [31,47])disk(0,0,r*k,null,'rgba(159,251,255,'+(.9*p*(1-k))+')',2.8-2.1*k)
  disk(0,0,6*p,'#f3ffff')
  pop()
  return p
 }
 function beam(x,y,angle,t,w=520,alpha=.7,warm=true){
  push(x,y,1,angle,alpha)
  c.globalCompositeOperation='screen'
  for(let j=0;j<4;j++){
   const h=w*(.042+.038*j+.007*sin(t*3+j))
   const col=warm?['#ffb94381','#ffd7894d','#fff5a218','#ffe69200']:['#98ffff8f','#5bffe344','#44d5ff1c','#44caff00']
   poly([0,-4,w,-h,w,h,0,4],grad(0,0,w,0,...col))
  }
  pop()
 }
 // 从手臂外侧的接缝分出前臂，肩和脚用同一套锚点。掌心物件随关节旋转。
 function traceArm(){
  c.moveTo(12,282);c.lineTo(321,288);c.lineTo(346,447);c.lineTo(360,496)
  c.lineTo(420,552);c.lineTo(431,577)
  c.quadraticCurveTo(457,587,469,626)
  c.quadraticCurveTo(433,682,401,742)
  c.lineTo(304,741);c.lineTo(77,564);c.closePath()
 }
 function postman(t,x,y,h,lift,prop='pearl',lean=0){
  push(x,y,h/1260,lean)
  c.translate(-580,-1260)
  const ang=mix(-.83,0,lift)
  if(lift<.999){
   // 前臂顺时针，外框逆时针。用相反环绕方向挖空，小游戏不依赖偶奇裁剪。
   push();c.beginPath();traceArm()
   c.moveTo(-10,-10);c.lineTo(-10,1330);c.lineTo(1220,1330);c.lineTo(1220,-10);c.closePath()
   c.clip()
   pic(A.signal,0,0,1199);pop()
   // 关节在橙色袖口内，前臂收拢时仍有完整的手肘轮廓。
   disk(410,652,74,'#130b1c');disk(409,649,65,'#ee5406')
   push(409,646,1,ang);c.translate(-409,-646)
   push();c.beginPath();traceArm();c.clip();pic(A.signal,0,0,1199);pop()
  }else{
   pic(A.signal,0,0,1199);push()
  }
  if(prop==='pearl'){
    push(180,398,1,-ang)
    glow(0,0,94,'#59faff',.72)
    disk(0,0,43,grad(0,-38,0,43,'#e5ffff','#76fcff','#0d86ff','#07357c'),'#0a1a34',6)
    disk(0,-1,38,null,'#cdffff',4)
    disk(-14,-18,9,'#fff');disk(10,-7,4,'#e3ffff')
    const back=pulse(0,0,3,35.7,t,5.25)
    if(back>0)glow(299,-107,341,'#5ff6ff',.5*back)
    pop()
  }
  if(prop==='wick'){
   push(184,366,1,-ang,1-ease(6.27,6.53,t))
   glow(0,0,148,'#ffba38',.54+.13*sin(t*8))
   box(-45,-85,90,168,35,grad(-42,0,42,0,'#b34e0e','#ffe477','#fc8c16'),'#110c25',8)
   box(-31,-65,62,115,18,'#ffe46c','#b35510',5)
   box(-18,-54,25,92,11,'#ffffdd')
   for(let j=0;j<2;j++)box(-40,44+16*j,80,16,7,'#fc8817','#260f27',6)
   star(-21,-54,28+10*sin(t*6));pop()
  }
  pop()
  star(586,273,19*max(0,sin(2.35*t))**5)
  pop()
 }
 function tide(t,n=39){
  for(let j=0;j<n;j++){
    const k=(t*.16+jitter(34+j))%1
    const a=jitter(j+121)*415-10
    if(j%4===1)bubble(a+10*sin(k*7+j*28),579-600*k,1.3+3.3*jitter(j),.53*sin(k*pi))
    else disk(a+6*sin(t+j*3),575-605*k,.4+jitter(j+6),'#a7ecff6a')
  }
 }
 function lantern(x,y,w,t,v){
  if(v<=0)return
  push(x,y,w/264,.035*sin(t*2.4),v)
  beam(0,-45,-pi/2+.13*sin(t*2),t,420,.58,false)
  glow(0,-35,156+9*cos(t*6),'#50ffed',.66)
  glow(0,-57,62,'#adfcff',.56)
  pop()
 }
 function threshold(t){
  const leave=ease(2.46,4.95,t),approach=ease(4.1,6.45,t),lit=ease(6.36,6.88,t)
  const focus=ease(4.94,6.64,t)
  camera(201+46*focus,274-13*focus,1.13-.13*ease(0,3.89,t)+.48*focus,272)
  pic(A.threshold,0,0,390)
  shade(0,543,'#05356533','#061e5533','#03083156')
  for(let i=0;i<3;i++){let x=24*i+26+9*sin(.84*t+i);poly([x-20,0,x+6,0,x+224,430,x+182,430],grad(0,0,0,420,'#a1fdff32','#7afff300'))}
  const x=220-123*leave+6*sin(2.6*t),y=275-72*leave+6*cos(t*2)-19*sin(pi*leave)
  const size=304-119*leave
  ellipse(x,429-35*leave,size*.39,9,'#06165452')
  lantern(x,y,size,t,.82+.16*sin(5*t))
  push(x,y,1,-.06*sin(3*t)-.12*sin(pi*leave))
  drawMother(c,0,0,size,t,.29+.66*ease(.16,3.58,t),0)
  pop()
  if(leave>0){
    for(let j=0;j<18;j++){
     let q=(t-2.47-.055*j)/1.37
     if(q>=0&&q<1)bubble(212+53*jitter(j)-124*q+7*cos(q*4+j),300+43*jitter(j)-175*q,1.3+3*jitter(j+46),sin(q*pi)*.8)
    }
  }
  let l=ease(5.28,6.32,t),back=ease(6.48,7.1,t)
  // 手心的灯芯落在圆舱的正中心，沿着塔身向上亮起。
  postman(t,396-61*approach+18*back,638-196*approach+4*sin(3*t)+20*back,380-132*approach,.3+.7*l-.37*back,'wick',-.085+.085*approach)
  if(lit>0){
   push(258,260,1,0,lit)
   disk(0,0,21,'#ffd54b','#ff9120',3)
   disk(-2,-1,15,'#fff9b4')
   glow(0,0,60,'#ffb214',.92)
   glow(0,0,112,'#ffec8c',.64)
   star(0,0,37+28*sin(pi*lit),'#fffada')
   const w=ease(6.47,7.31,t)
   disk(0,0,25+102*w,null,'rgba(255,243,171,'+(.86*(1-w))+')',2)
   pop()
   for(let j=0;j<26;j++){
     const q=(t-6.54-j*.016)/.65
     if(q>=0&&q<1)glow(258+32*sin(j*.84)*sin(q*pi),260-280*q,15+17*sin(q*pi),'#ffde56',.75*sin(pi*q))
   }
  }
  tide(t)
  pop()
 }
 // 灯室、光带、横向漂移的波纹与泊位分层。
 function coastline(t,booth=false){
  pic(A.harbor,-37,0,464,696)
  const night=booth?.12:.34
  shade(0,665,'rgba(10,5,79,'+night+')','rgba(13,13,112,'+night+')','#06134e1c')
  const b=booth?ease(7.37,7.75,t):1
  const tx=322.45,ty=120.6
  for(let j=0;j<31;j++){
    star(6+370*jitter(j+221),6+106*jitter(j+50),(.65+jitter(j+12)*2)*sin(t*2.4+23*j),'#d4efff')
  }
  for(let j=0;j<120;j++){
    let y=252+238*jitter(j),x=6+412*jitter(j+85)+9*sin(t*1.1+j)
    if((x>135&&y<296)||(y>425&&x>350))continue
    let s=.64+.35*sin(t*2+j)
    ellipse(x,y+.8*sin(t*3+j),s*(1+8*jitter(j+11)),.19+.57*s,j%4?'#96e6ff69':'#ffe5ab9a')
  }
  for(const [x,y] of [[167,232],[217,221],[280,201],[324,221],[360,508]]){
    glow(x,y,y>300?54:15,'#ffab25',.44+.09*cos(t*5+x))
  }
  if(b>0){
   push(tx,ty,1,0,b)
   // 门框和灯塔栏杆保持深色。
   const q=booth?(t-7.38)*2.2:t*1.26+.3
   const spread=Math.cos(q)
   const sweep=.28+.78*abs(spread)
   beam(0,0,pi-.08-.137*sin(q),t,533*sweep,.76*sweep)
   beam(0,0,-.03+.166*sin(q),t,190,.55)
   box(-12,-5.5,24,10,1.5,'#ffc538')
   box(-10,-4,20,7,2,'#fffcce')
   for(let x of [-11,-6,5,11])line(x,-6,x,5,'#8f4915',.94)
   glow(0,0,42,'#ffb521',.98)
   glow(0,0,69+16*sin(q),'#ffd55c',.54*sweep)
   glow(0,0,16,'#fff8cf',.85)
   star(0,0,10+12*sin(q)**6,'#fff')
   if(booth){
    const p=ease(7.39,8.34,t)
    disk(0,0,p*91+.01,null,'rgba(255,234,165,'+(1-p)+')',1.6)
    glow(0,0,113,'#fffbe0',sin(pi*p)*.68)
   }
   pop()
  }
 }
 function watch(t){
  const q=ease(7.4,10.4,t)
  camera(310-32*q,134+31*q,2.32-.57*q,256)
  coastline(t,true)
  for(let j=0;j<4;j++){
    const u=t-7.4
    push(147+18*u+j*13,160+18*sin(j*37)+5*cos(t+j)-u*7,.4+.18*jitter(j),.14)
    const y=sin(6*t+7*j)*4
    c.beginPath();c.moveTo(-9,y);c.quadraticCurveTo(-3,y-2,0,3);c.quadraticCurveTo(4,y-2,9,y);style(null,'#2e2041',1.52);pop()
  }
  pop()
 }
 function relief(t){
  const q=ease(10.12,12.64,t),x=195+6*sin(2*t),y=276+41*q+6*sin(t*2)
  camera(195,281,1+.135*q,276);underwater(t)
  beam(45,-8,1.12+.33*sin((t-10.48)*1.83),t,743,.78)
  lantern(x,y,304,t,1-q)
  drawMother(c,x,y,304,t,.93+.07*q,ease(11.52,12.67,t))
  glow(x,y-26,198,'#6aefff',.22*(1-q))
  for(let k=0;k<8;k++){
    const p=(t-11.78-k*.077)/1.33
    if(p>0&&p<1)bubble(x+60+37*p+16*sin(k*12+p*6),y-176*p+6*cos(k),1+5*jitter(76+k),.79*sin(pi*p))
  }
  tide(t,32);pop()
 }
 function onAir(t){
  const v=t-13.2,again=t>=26.8
  const front=again?1:ease(12.93,13.85,t)*(1-ease(16.49,18.44,t))+ease(19.9,22.81,t)*.25
  const pane=again?0:ease(16.42,18.7,t)*(1-ease(19.7,22.89,t))
  let cx=195-19*front+110*pane, cy=264+90*front-130*pane
  let scale=1+.46*front+1.36*pane+(again?.17*ease(26.8,29.6,t):0)
  camera(cx,cy,scale,275)
  pic(A.airwaves,0,0,390)
  glow(208,56,65,'#ffcd5a',.35+.06*cos(t*4))
  push();c.beginPath();c.rect(270,52,88,137);c.clip()
  beam(336,96,pi+.24*sin(2.4*t),t,101,.84);glow(335,96,28,'#ffcf4b',.8)
  for(let j=0;j<7;j++)star(289+17*jitter(j+22),153+j*5,3.5*sin(3*t+7*j))
  pop()
  star(312,64,7*cos(2.33*t))
  const item=script[sel(t)],speaking=item.who==='阿波'
  let f=0
  for(const a of item.beats){
    const q=(t-item.t-a.at)
    if(q>=0&&q<.3)f=max(f,Math.exp(-11*q))
  }
  const X=219,Y=377
  glow(X,Y,28+15*f,speaking?'#ff4510':'#ffac3b',.57+.41*f)
  disk(X,Y,8,grad(X,Y-8,X,Y+8,'#ff4324','#cc2114'))
  disk(X,Y,4+3*f,'#ffe36e');disk(X-2,Y-2,2.2,'#fffbd5')
  // 表头随像素人声偏转，停顿时指针落回去。
  push(232.67,354.35)
  c.beginPath();c.arc(0,0,18.8,-1.89,-.96);c.lineTo(0,0);c.closePath();style(grad(0,-18,0,0,'#ffe3aa','#ffdb92'))
  const a=-.81+1.52*f+.11*sin(26*t)
  line(0,0,sin(a)*16,-16*cos(a),'#bb2920',1.46)
  c.beginPath();c.arc(0,0,4,pi,tau);style('#d96313','#602825',1.5)
  pop()
  for(let i=0;i<3;i++){
    const q=(v*1.36+i/3)%1
    push(102,235,1,0,(1-q)*(.58+.42*f))
    c.beginPath();c.arc(0,0,9+22*q,-1.18,-.29);style(null,speaking?mint:'#ffe284',1.95);pop()
  }
  if(f>.1)for(let k=0;k<3;k++){
    push(146,371,1,pi+(k-1)*.47,f)
    line(54,0,57+6*f,0,'#a3ffff',1.95)
    pop()
  }
  windowDust(t);pop()
 }
 // 船向右前方减速靠岸，汽笛推动蒸汽，近处的船首灯向左舷的阿驰打暗号。
 function ferry(t){
  const e=sat((t-23.1)/16.9),q=e*(1.78-.78*e)
  const x=-113+247*q,y=275+102*q+1.2*sin(3*t),w=158+157*q
  const speed=1.6-.85*e
  const sig=t-33.65
  for(let i=0;i<68;i++){
    const p=(i/68+t*.066)%1
    const u=(jitter(i*7+4)-.5)*w*(.74-.46*p)+13*sin(i*61+t)
    const k=(1-p)**1.5
    push(x+u,y+6+p*121+2*sin(i*16+t*4),1,0,k)
    ellipse(0,0,(1.3+7*jitter(6*i))*(1+.3*sin(i+4*t)),.8+1.3*k,i%3?'#ffd663a8':'#f88a2a91')
    pop()
  }
  push(x,y,w/300,.019*sin(t*2.07))
  for(let j=0;j<24;j++){
    const a=(j/24+t*.5)%1
    const px=-40-126*a*speed
    const py=-152-50*a-7*sin(6*a+t)
    disk(px,py,4+a*13,'rgba(237,209,215,'+(.26*(1-a))+')')
  }
  if(sig>-.06)for(let j=0;j<23;j++){
    const d=(sig+.06-j*.029)/1.72
    if(d<0||d>1)continue
    const px=11-61*d+19*cos(j)*d
    const py=-175-92*d+7*sin(j*32)*d
    disk(px,py,(6+9*d)*(.71+.47*jitter(j)),'rgba(255,245,214,'+.65*(1-d)**2+')')
  }
  ellipse(-12,0,134,8,'#06134ab8')
  for(let j=0;j<65;j++){
    const p=(j/65+t*.53)%1
    const u=-82-130*p
    ellipse(u,2+6*p+4*sin(p*10+6*t),3+13*jitter(j),.6+1.1*jitter(j+8),'#b9f6ff97')
  }
  pic(A.shot1,-150,-188,300)
  for(let j=0;j<3;j++){
    const ux=20-j*39,uy=-142+j*34
    glow(ux,uy,42,'#ffb939',.16+.035*sin(t*2+j*4))
  }
  const L=pulse(92,-88,2,33.65,t,1.25)
  if(L>0){
   glow(67,-64,85,'#78fcff',L*.48)
   for(let j=0;j<8;j++)ellipse(82+11*sin(j*2+t*3),9+j*5,4+9*L,1,'rgba(117,254,255,'+(.8*L*(1-j/8))+')')
  }
  for(let i=0;i<98;i++){
    const a=(i/98+t*(.44+.5*jitter(i)))%1
    const ux=93-225*a,uy=-1+sin(a*26+t*6)*1.2+3*jitter(i+4)
    ellipse(ux,uy,1.7+6*jitter(i),.8+jitter(i+9),i%3?'#f5fbffdf':'#79cbff')
  }
  for(let i=0;i<45;i++){
    const d=(t*1.82+i/45)%1
    disk(88+(jitter(i)*57-26)*d,3-37*d*(1-d)*(1+jitter(i+3))*speed,1.7*(1-d)+.3,'#c4f6ff')
  }
  pop()
 }
 function pier(t){
  const cut=t<29.6
  const pull=ease(30.7,33.65,t)
  const x=cut?260+12*ease(24.55,26.8,t):mix(263,195,pull)
  const y=cut?424:mix(429,H*.5,pull)
  const z=cut?1.66+.12*ease(24.55,26.8,t):mix(1.81,1,pull)
  camera(x,y,z,mix(271,H*.5,cut?0:pull))
  coastline(t)
  ferry(t)
  const lift=.1+.13*ease(24.65,26.2,t)+.77*ease(31.65,33.45,t)
  const head= -.025*sin(2*t)+.087*ease(32.6,34.3,t)-.063*ease(34.68,35.55,t)
  ellipse(277,610,72,9,'#47122588')
  postman(t,277,609,248,lift,'pearl',head)
  if(t>35.7){
   const d=t-35.7
   const p=d<1.92?max(0,sin(pi*(d%.64)/.49)):0
   if(p>0)for(let i=0;i<9;i++)ellipse(138+12*sin(i*3+t*2),415+7*i,3+9*p,1.22,'rgba(127,254,255,'+(.78*p*(1-i/9))+')')
  }
  pop()
  if(!cut&&t>36.81){
   const k=ease(36.81,37.48,t)
   push(0,0,1,0,k)
   shade(574,120,'#06153a00','#05122abf','#031127f3')
   label(script[10].lines[0],195,650+6*(1-k),15.6,'#fff4cd',true)
   pop()
  }
 }
 // 片末的第二次扫光改由母亲挡住，无需旁白解释。
 function nap(t){
  const v=t-39.5,step=ease(1.61,3.13,v),drift=ease(.23,5.28,v)
  const mx=97+78*step+3*cos(v*2),my=365-14*sin(pi*step)+5*sin(v*2.3)
  const kx=277-31*ease(.64,2.79,v)+2*sin(3*v),ky=458-21*step-12*sin(pi*ease(.77,2.57,v))+3*sin(3.5*v)
  const sleep=ease(2.41,3.17,v)
  const first=ease(.04,.74,v)*(1-ease(1.06,1.81,v))
  const next=ease(3.11,3.81,v)*(1-ease(4.25,5.38,v))
  const cast=.06+.93*(first+next)
  camera(186,352,1+.114*drift,339)
  underwater(t,.55)
  shade(0,H,'#0710493a','#08143759','#03092d30')
  const q=v<2.25?v-.86:v-3.93
  const a=.993+q*.159
  const tx=-72,ty=-62
  beam(tx,ty,a,t,1009,cast)
  const hx=tx+595/Math.tan(a)
  ellipse(hx,547,131,21,'rgba(255,231,161,'+cast*.22+')')
  // 投影根据光源和母亲的位置计算，尾巴在海床上随扫光移动。
  const delta=(mx-tx)/(my-ty)
  push(mx,my,1,0,.21+.62*cast)
  poly([-53,11,53,11,delta*217+80,217,delta*217-80,217],grad(0,0,0,217,'#061541e3','#031339da','#02062500'))
  ellipse(163*delta,163,68,9,'#03163aa6')
  pop()
  ellipse(mx+8,539,91,10,'#001b405e')
  const relax=ease(1.55,2.44,v)*(1-ease(2.82,3.48,v))
  drawMother(c,mx,my,249,t,1,1-.92*relax)
  const smallNod=.08*sin(4*v)*(1-sleep)+.19*step
  push(kx,ky,1,smallNod)
  drawKid(c,0,0,71,t,max(sleep,.86*first))
  glow(0,-9,68,'#ffca54',.61*first)
  if(first>.05){
   for(let j=-1;j<=1;j++){
    push(23,-28,1,.6*j-.79,first)
    line(8,0,14+5*first,0,'#ffefae',2.1);pop()
   }
  }
  pop()
  for(let i=0;i<9;i++){
   const q=(v-2.71-.17*i)/2.23
   if(q<0||q>=1)continue
   bubble(276+17*sin(i+5*q)+28*q,431-182*q,2+jitter(i)*5,sin(pi*q)*.67)
  }
  tide(t,26)
  pop()
 }
 function draw(t){
  if(t<7.4)threshold(t)
  else if(t<10.1)watch(t)
  else if(t<13.2)relief(t)
  else if(t<24.55||t>=26.8&&t<29.6)onAir(t)
  else if(t<39.5)pier(t)
  else nap(t)
  if(t<33.35){
    const title=t<7.4?'三号航标塔  ·  塔底':t<10.1?'青屿港  ·  入夜':t<13.2?'三号航标塔  ·  水面下':t<24.55||t>=26.8&&t<29.6?'旧港邮局  ·  值班台':'青屿港  ·  客运码头'
    push(0,0,1,0,1-ease(32.91,33.35,t));textfx(t,title);pop()
  }
  dissolve(t,.51)
  blink(t,7.4,.28,'#fff3b8')
  for(const [t0,r] of [[10.1,.29],[13.2,.2],[24.55,.25],[26.8,.13],[29.6,.14],[39.5,.55]]){
    if(t>=t0-r&&t<=t0+r){push(0,0,1,0,1-ease(0,r,abs(t-t0)));fill(0,0,390,H,'#03122b');pop()}
  }
  endfade(t,45)
 }
 return draw
}
