'use strict'
// 伏击、撤离和头顶的掠影都随关卡时钟推进。水纹用固定种子，暂停或回放时不会跳帧。
const {drawEcho,drawLamp}=require('./trench-actors')
const {starScale}=require('./collection')
const {PI,sin,cos,hypot}=Math,T=2*PI
const clamp=n=>Math.min(1,Math.max(0,n)),mix=(a,b,q)=>a+(b-a)*q
const ease=(n,l,h)=>{const v=clamp((n-l)/(h-l));return v*v*(3-2*v)}
const pulse=(n,l,h)=>1-ease(Math.abs(n-l),0,h)
const frac=v=>v-Math.floor(v)
const seed=i=>frac(sin(13.11*i+1.33)*711.18)
const navy='#01091c',white='#fffde6',ice='#b4fbff',gold='#ffd465'
function dot(c,x,y,r,fill,edge,w=1){
 if(r<=0)return
 c.beginPath();c.arc(x,y,r,0,T)
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function curve(c,x,y,u,v,l,h,k,w){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,l,h)
 c.strokeStyle=k;c.lineWidth=w;c.stroke()
}
function glow(c,x,y,r,start,end='rgba(23,44,110,0)'){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,start);g.addColorStop(1,end)
 dot(c,x,y,r,g)
}
function sparkle(c,x,y,h,w,k){
 if(h<=0)return
 c.beginPath();c.moveTo(x,y-h)
 for(const d of [1,-1]){
   c.quadraticCurveTo(x+d*w*.09,y-d*h*.09,x+d*w,y)
   c.quadraticCurveTo(x+d*w*.09,y+d*h*.09,x,y+d*h)
 }
 c.fillStyle=k;c.fill()
}
function bubble(c,x,y,r){
 dot(c,x,y,r,'rgba(86,195,229,.13)','rgba(161,225,255,.82)',Math.min(1.2,r*.24))
 dot(c,x-.32*r,y-.41*r,.21*r,white)
}
function foam(c,x,y,age,span,n,r){
 if(age<0||age>=span)return
 const q=age/span,s=1-(1-q)**3
 c.save();c.globalAlpha*=1-ease(q,.48,1)
 for(let i=0;i<n;i++){
   const a=seed(i+29)*T,d=(.25+.75*seed(i))*r*s,w=1+seed(i*3)*4
   const u=x+d*cos(a),v=y+.77*d*sin(a)-42*q*q
   if(i%3)bubble(c,u,v,w)
   else curve(c,u,v,u+w*cos(a)*2,v+w*sin(a),u+w*cos(a)*4,v+w*sin(a)*3,ice,1.5)
 }
 c.restore()
}
// 局部压暗。最深处在伏击者周围，边缘融进水道，不改变 HUD 和画布外的像素。
function shade(c,x,y,power){
 if(power>0)glow(c,x,y,480,'rgba(0,3,22,'+(.92*power)+')','rgba(0,3,22,0)')
}
function shadow(c,p,t){
 const u=clamp(t/1.85),alpha=ease(u,0,.15)*(1-ease(u,.78,1))
 if(alpha<=0)return
 // 从左上游到右下。鳍尖比头部晚半拍摆回，水雾从两侧向后分开。
 const x=p.x-477+971*u,y=p.y-111+141*u+12*sin(u*PI)
 shade(c,x,y,.45*alpha)
 c.save();c.translate(x,y);c.rotate(.12+.07*sin(5*t));c.globalAlpha*=.68*alpha
 for(const d of [-1,1]){
   for(let i=0;i<9;i++){
     const q=frac(t*.81+seed(i+7*d)),v=d*(62+seed(i)*68+25*q),h=143-q*470
     c.save();c.globalAlpha*=.74*sin(PI*q)
     curve(c,h,v,h-31,v+d*10,h-61,v+d*5,'rgba(108,198,242,.5)',1.2+i%2)
     if(i%2)bubble(c,h-62,v+d*5,2.1)
     c.restore()
   }
 }
 const swish=26*sin(t*7)
 c.beginPath();c.moveTo(-48,-37)
 c.quadraticCurveTo(-108,-24,-152,swish-21)
 c.quadraticCurveTo(-202,swish-62,-227,swish-61)
 c.quadraticCurveTo(-205,swish-24,-185,swish)
 c.quadraticCurveTo(-205,swish+24,-228,swish+58)
 c.quadraticCurveTo(-198,swish+55,-152,swish+18)
 c.quadraticCurveTo(-115,17,-48,34)
 c.fillStyle=navy;c.fill()
 c.save();c.scale(1.93,1.42);c.rotate(PI/2)
 drawEcho(c,{t:t*1.35,phase:1,shadow:true,pass:true})
 c.restore()
 // 漂浮微粒仍然经过黑影上方。
 for(let i=0;i<38;i++){
   const x=208-frac(t*.94+seed(i))*420,y=seed(36+i)*190-95
   dot(c,x,y,.68+seed(i)*1.08,'rgba(145,225,245,.36)')
 }
 c.restore()
}
function lure(c,a,t,fade,near){
 if(fade<=0)return
 const q=frac(t/1.4),flash=(1-q)**4,beat=.5+.5*cos(T*q)
 const x=a.x+3*sin(t*2.25),y=a.y+3.5*sin(t*3.04)
 c.save();c.translate(x,y);c.globalAlpha*=fade
 shade(c,0,0,.23+.43*near)
 glow(c,0,0,98+48*flash,'rgba(255,158,36,'+(.30+.35*flash)+')','rgba(239,135,44,0)')
 const rays=c.createLinearGradient(0,0,0,119)
 rays.addColorStop(0,'rgba(255,219,95,.32)');rays.addColorStop(1,'rgba(255,185,61,0)')
 for(const d of [-1,1]){
   for(let i=0;i<2;i++){
     const h=d*(8+26*i+10*sin(1.7*t+i))
     c.beginPath();c.moveTo(0,2);c.lineTo(h,119);c.lineTo(h+13*d,119);c.closePath()
     c.fillStyle=rays;c.fill()
   }
 }
 for(let i=0;i<15;i++){
   const f=frac(t*.32+seed(i)),v=i*.91+t*.43
   const r=14+55*f,X=r*cos(v),Y=.76*r*sin(v)-23*f
   c.save();c.globalAlpha*=sin(PI*f)
   if(i%4===0)sparkle(c,X,Y,3+flash*2,2.6,white)
   else dot(c,X,Y,.6+1.45*seed(i+8),gold)
   c.restore()
 }
 for(let i=0;i<2;i++){
   const f=q*1.47-i*.15
   if(f>=0&&f<1)dot(c,0,0,10+(1-(1-f)**2)*51,null,'rgba(255,220,132,'+(.76*(1-f)**2)+')',1.75-i*.6)
 }
 sparkle(c,0,0,24+21*flash,29+33*flash,'rgba(255,220,103,.33)')
 c.rotate(.10*cos(3.72*t+.4))
 const scale=.92+.11*beat+.11*near
 c.scale(scale,scale)
 drawLamp(c,t,flash)
 sparkle(c,0,0,11*flash,28*flash,white)
 c.restore()
}
function wake(c,x,y,t,strength){
 if(strength<=0)return
 c.save();c.translate(x,y);c.globalAlpha*=strength
 for(const d of [-1,1])for(let j=0;j<12;j++){
   const f=frac(t*1.77+seed(j*7+d)),h=62+seed(j+4*d)*97
   const X=d*h*(1+.27*f),Y=-54+f*233
   c.save();c.globalAlpha*=sin(f*PI)
   curve(c,X,Y,d*(h+19),Y+36,d*(h+34),Y+47+32*seed(j),j%3?'#4b9bc8':ice,j%2?1.3:2)
   if(j%3===0)bubble(c,X,Y,1+4*seed(j+11))
   c.restore()
 }
 c.restore()
}
function attacker(c,x,y,k,t,open,roll,alpha,light=0){
 if(alpha<=0)return
 c.save();c.translate(x,y);c.rotate(roll);c.scale(k,k)
 c.globalAlpha*=alpha
 glow(c,0,-10,104,'rgba(27,75,145,.69)')
 drawEcho(c,{t,phase:1,shadow:true,ambush:true,inhale:open,charge:.33*open,lampFade:light})
 c.restore()
}
// 两侧箭头向外舒展。判定取决于冲刺动作，不画会误导玩家的固定伤害圆。
function warn(c,v,t,intensity){
 if(intensity<=0)return
 c.save();c.translate(v.x,v.y);c.globalAlpha*=intensity
 for(const d of [-1,1]){
   c.save();c.scale(d,1)
   for(let j=0;j<3;j++){
     const q=frac(t*2.8-j*.17),x=34+17*j+11*q,w=12-j*1.25
     c.save();c.globalAlpha*=.56+.44*sin(q*PI)
     c.beginPath();c.moveTo(x,-w);c.lineTo(x+8,0);c.lineTo(x,w)
     c.lineWidth=7;c.strokeStyle='#210d29';c.stroke()
     c.lineWidth=3.45;c.strokeStyle=j?'#ff824d':'#ffed8a';c.stroke()
     c.restore()
   }
   c.restore()
 }
 c.restore()
}
function strike(c,s,a){
 const u=a.age,v=a.target,wind=a.window-.52
 const rise=ease(u,.01,.86*wind),jump=ease(u,wind,a.window)
 const open=ease(u,.09,wind+.16),time=a.baitAge+u
 const x=mix(a.x,v.x,rise),y=v.y+mix(295,106,rise)-146*jump
 const k=.83+.54*rise+.99*jump
 shade(c,v.x,v.y+30,.52+.43*rise)
 wake(c,x,y,time,.51*rise+.49*jump)
 attacker(c,x,y,k,time,open,.06*sin(u*6)*(1-jump),ease(u,.03,.42*wind))
 lure(c,a,time,1-ease(u,0,.35*wind),1)
 if(a.dodgeAt==null)warn(c,v,u,ease(u,.02,.19))
 else{
   const elapsed=.28*clamp((u-a.dodgeAt)/(a.window-a.dodgeAt))
   foam(c,v.x,v.y,elapsed,.35,14,48)
   const dx=s.p.x-v.x
   for(let j=-2;j<=2;j++){
     const h=v.y+j*6
     curve(c,v.x,h,v.x+dx*.5,h+sin(j*1.92+21*elapsed)*4,s.p.x,h,'rgba(172,255,245,.53)',1.7)
   }
 }
}
function swallowed(c,a){
 const u=a.age,v=a.target,t=a.baitAge+a.window+u
 const close=ease(u,.015,.17),gulp=ease(u,.16,.43),lift=12*sin(PI*gulp)
 shade(c,v.x,v.y,1)
 attacker(c,v.x,v.y-40+lift,2.36+.28*sin(close*PI)-.4*gulp,t,1-close,.05*sin(u*35),1)
 const hit=pulse(u,.145,.135)
 if(hit>0){
   glow(c,v.x,v.y,96,'rgba(146,222,255,'+.62*hit+')')
   sparkle(c,v.x,v.y,8*hit,95*hit,white)
 }
 foam(c,v.x,v.y,u-.085,.58,33,141)
 const black=ease(u,.18,.66)
 c.fillStyle='rgba(0,4,17,'+black+')'
 c.fillRect(v.x-1280,v.y-1280,2560,2560)
 foam(c,v.x,v.y,u-.27,.48,13,106)
}
function leave(c,s,a){
 const u=a.age,v=a.target,t=a.baitAge+a.window+u,d=-a.side
 const retreat=ease(u,.07,a.final?1.05:.82),arc=sin(retreat*PI)
 const x=a.final?mix(v.x,s.boss.x,retreat)+d*57*arc:v.x+d*452*retreat
 const y=a.final?mix(v.y-40,s.boss.y,retreat):v.y-40-63*arc+170*retreat
 const k=2.36-(a.final?1.36:1.62)*retreat
 const alpha=a.final?1:1-ease(u,.31,.81)
 shade(c,v.x,v.y+30,.95*(1-ease(u,.01,.76)))
 wake(c,x,y,t,(1-retreat)*.62)
 attacker(c,x,y,k,t,1-ease(u,0,.105),d*(a.final?.23:.74)*arc,alpha,a.final?ease(u,.32,.94):0)
 foam(c,v.x,v.y,u,.52,33,130)
 const snap=pulse(u,.085,.09)
 if(snap>0)sparkle(c,v.x,v.y,7*snap,72*snap,white)
 if(a.final){
   const beam=ease(u,.78,1.05)
   if(beam>0){
     glow(c,x,y,163,'rgba(75,214,255,'+.36*beam+')')
     sparkle(c,x,y-65,19*beam,48*beam,white)
   }
 }else if(!((s.album[8]|s.cacheMask)&starScale.bit)&&u>.20){
   // 鳞片的反光从鳃边脱落，0.62 秒时由常规藏品绘制接手。
   const q=ease(u,.2,.62),flash=1-ease(u,.62,.86)
   const sx=mix(v.x+d*49,a.x,q)+d*19*sin(q*PI),sy=mix(v.y-12,a.y,q)-31*sin(q*PI)
   glow(c,sx,sy,41,'rgba(153,126,254,'+.86*flash+')')
   sparkle(c,sx,sy,(7+9*q)*flash,(5+7*q)*flash,gold)
   sparkle(c,sx,sy,6*flash,4*flash,white)
   foam(c,a.x,a.y,u-.62,.4,11,48)
 }
}
module.exports=function lureArt(c,s){
 const a=s.lure
 if(!a)return
 c.save();c.lineCap=c.lineJoin='round'
 switch(a.stage){
   case 'shadow':shadow(c,s.p,a.age);break
   case 'bait':{
     const d=hypot(a.x-s.p.x,a.y-s.p.y)
     if(d<550)lure(c,a,a.age,1-ease(d,369,550),1-ease(d,91,263))
     break
   }
   case 'strike':strike(c,s,a);break
   case 'leave':leave(c,s,a);break
   case 'caught':swallowed(c,a);break
 }
 c.restore()
}
