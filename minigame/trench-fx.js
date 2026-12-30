'use strict'
// 第二章实战演出。坐标、灯心及锁定点由 deep-battle 驱动。只读当前帧，不另设计时器。
const {drawReel,drawEcho,drawLamp}=require('./trench-actors')
const {reelRules}=require('./deep-battle')
const PI=Math.PI,T=PI*2,{sin,cos,atan2,hypot,abs,pow}=Math
const cl=x=>Math.max(0,Math.min(1,x)),q=(x,a,b)=>cl((x-a)/(b-a)),e=(x,a=0,b=1)=>{x=q(x,a,b);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u
const env=(t,a,b,d,f)=>e(t,a,b)*(1-e(t,d,f)),pop=(t,a,d)=>t<a?0:(1-q(t,a,a+d))**2
const hash=n=>{const a=sin(n*71.17+.3)*3665.342;return a-Math.floor(a)},pt=(x,y)=>({x,y}),lerp=(a,b,u)=>pt(mix(a.x,b.x,u),mix(a.y,b.y,u))
const aqua='#62fff2',snow='#fffbe0',gold='#ffcd52',hot='#ff5937',ink='#05172a',ice='#8deaff',purple='#bf8aff',pink='#ff7ccf'

function transparent(k,a){
 const rgb=parseInt(k.slice(1),16)
 return 'rgba('+(rgb>>16)+','+((rgb>>8)&255)+','+(rgb&255)+','+a+')'
}
module.exports=function trenchFX(c,rocks){
 let t=0
 const withC=(fn)=>{c.save();fn();c.restore()}
 const fade=(n,fn)=>{if(n<=0)return;c.save();c.globalAlpha*=cl(n);fn();c.restore()}
 const at=(x,y,a,k,fn)=>{c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(k,k);fn();c.restore()}
 function paint(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
 function dot(x,y,r,f,s,w=1){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,T);paint(f,s,w)}
 function ov(x,y,rx,ry,f,s,w=1){if(rx<=0||ry<=0)return;c.save();c.translate(x,y);c.scale(rx,ry);c.beginPath();c.arc(0,0,1,0,T);c.restore();paint(f,s,w)}
 function arc(x,y,r,a,b,k,w){if(r<=0)return;c.beginPath();c.arc(x,y,r,a,b);paint(null,k,w)}
 function line(x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,w)}
 function p(a,f,s,w=1){c.beginPath();c.moveTo(...a[0]);for(let i=1;i<a.length;i++){let b=a[i];if(b.length===6)c.bezierCurveTo(...b);else if(b.length===4)c.quadraticCurveTo(...b);else c.lineTo(...b)}if(f)c.closePath();paint(f,s,w)}

 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 const fill=(g,...cs)=>{cs.forEach((k,i)=>g.addColorStop(i/(cs.length-1),k));return g},grad=(y,h,...cs)=>fill(c.createLinearGradient(0,y,0,y+h),...cs)
 function glow(x,y,r,k,n=.65){if(n<=0||r<=0)return;fade(n,()=>{let g=fill(c.createRadialGradient(x,y,0,x,y,r),k,transparent(k,.33),transparent(k,0));rect(x-r,y-r,r*2,r*2,g)})}
 function star(x,y,r,k=snow,d=1){if(r<=0)return;p([[x,y-r*d],[x+.15*r,y-.15*r,x+r,y],[x+.15*r,y+.15*r,x,y+r*d],[x-.15*r,y+.15*r,x-r,y],[x-.15*r,y-.15*r,x,y-r*d]],k)}

 function bubble(x,y,r){dot(x,y,r,'rgba(176,244,255,0.07)','rgba(133,220,251,0.65)',.68);arc(x,y,.65*r,3.74,4.98,'#fffdf6',.8)}
 function splash(x,y,u,k,n=20,r=72,rock=false){
   if(u<0||u>=1)return
   fade(1-e(u,.37,1),()=>{for(let i=0;i<n;i++){
     const a=T*hash(i+40),d=(.23+.77*hash(i+2))*r,b=d*(1-(1-u)**3),X=x+b*cos(a),Y=y+b*sin(a)+(rock?60:-32)*u*u,h=1+hash(i+9)*3.8
     if(rock&&i%3===0)at(X,Y,a+u*6,h,()=>p([[-1,-.4],[-.1,-1.1],[1,-.1],[.4,1.3],[-.6,.4]],'#457085','#96b9ce',.25))
     else if(i%3===1)bubble(X,Y,h*.88)
     else line(X,Y,X+cos(a)*(1-u)*h*3,Y+sin(a)*(1-u)*h*3,i%3?k:snow,h*.6)
   }})
 }
 function flare(x,y,r,k,f){glow(x,y,r,k,.82*f);star(x,y,r*.56*f,snow,.52);star(x,y,r*.21*f,'#ffffff',2)}
 function stars(b,r,st){if(st<=0)return;fade(st,()=>{for(let i=0;i<3;i++){let a=t*5+i*T/3;let x=b.x+cos(a)*r,y=b.y-r*.94+sin(a)*9;glow(x,y,14,gold);star(x,y,6+sin(a)*1.5,snow)}})}

 function cable(A,B,tension,shift=0){
   const L=hypot(B.x-A.x,B.y-A.y);if(L<3)return
   at(A.x,A.y,atan2(B.y-A.y,B.x-A.x),1,()=>{
     const sag=(1-tension)*Math.min(17,L*.11)
     let y=u=>sin(PI*u/L)*sag
     for(const [k,w] of [[ink,7.4],['#974123',5.3],[gold,3.2]])p([[0,0],[L/2,2*sag,L,0]],null,k,w)
     for(let j=(shift%9+9)%9;j<L-4;j+=9){
       line(j,y(j)+1.6,j+3,y(j+3)-1.7,'#ae4a1c',2.5)
       line(j+2,y(j+2)+1.5,j+4.9,y(j+4.9)-1.4,'#fff3a2',1.2)
     }
     if(tension>.7)fade((tension-.7)*2.4,()=>line(1,0,L,0,'#fff3c4',1.2))
   })
 }
 function anchor(v,a,f){
   at(v.x,v.y,a,1,()=>{
     p([[-13,-3],[1,-3],[-3,-12],[13,0],[-3,12],[1,3],[-13,3]],grad(-12,24,snow,'#91aebb','#273450'),ink,2.5)
     dot(-7,0,6.6,'#c25c20',ink,2);dot(-7,0,3.3,gold)
     flare(2,1,48,gold,f)
   })
 }
 function wake(A,B,u,k,width){
   if(u<=0||u>=1)return
   const L=hypot(A.y-B.y,A.x-B.x),tail=transparent(k,.52)
   at(A.x,A.y,atan2(B.y-A.y,B.x-A.x),1,()=>{
     fade(1-e(u,.63,1),()=>{for(let i=0;i<22;i++){
       const v=hash(i+440),d=L*(1-(1-u)**2),r=(hash(i+290)*2-1)*width,base=d*(.2+.74*v)
       const a=base-u*32
       p([[a,r*1.45],[base+.3*(d-base),r*1.18,d,r*.8],[base,r*1.4+3]],i%3?tail:'rgba(251,255,247,0.82)')
       if(i%3===0)bubble(a,r*1.45,3)
     }})
   })
 }
 function slap(x,y,u){
   if(u<0||u>1.4)return
   let w=1-(1-cl(u/.21))**2
   for(let i=0;i<14;i++)at(x,y,T*i/14+hash(i)*.23,1,()=>{
     let r=w*(64+hash(i+77)*62)
     fade(1-e(u,.49,1.35),()=>{
       p([[0,0],[r*.47,4],[r*.66,-5],[r*.75,-1],[r,4],[r*.74,3],[r*.66,2],[r*.49,10]],'#010d20')
       p([[.1*r,0],[r*.47,4],[r*.66,-4],[r*.75,-1],[r,4]],null,i%2?'#ffac48':'#5cd5df',1.1)
     })
     fade(1-e(u,.03,.42),()=>p([[4,0],[r*.62,-7],[1.22*r,-2],[r*.58,8]],i%2?'#ffcb70':'#fffbe0'))
   })
   flare(x,y,165,gold,pop(u,0,.56))
   splash(x,y,u/.76,gold,40,156,true)
 }

 function reef(x,y,n){
   at(x,y,0,n,()=>{
     ov(2,13,29,15,'rgba(3,8,35,0.51)')
     p([[-25,9],[-22,-13],[-10,-29],[11,-24],[24,-6],[21,12],[3,21],[-13,17]],grad(-29,50,'#85d3ea','#425987','#232544'),ink,3)
     p([[-21,-12],[-8,-26],[10,-22],[4,-11],[-9,-8]],'#90b8dd')
     p([[10,-22],[23,-6],[20,10],[7,12],[4,-11]],'#324178')
     p([[-21,-12],[-9,-8],[3,17]],null,'#aedbfb',1.3)
     p([[4,-11],[-9,-8],[3,17]],null,'#5d9fbf',1.6)
     p([[10,-21],[4,-11],[8,2]],null,'#8fc6d7',1.4)
     for(let i=0;i<3;i++)at(15+i*4,11-i*3,.32*i,.53+hash(i)*.5,()=>{p([[0,6],[-4,-6],[-2,-16],[3,-11],[4,2]],'#40b6ce','#154a71',1.7);line(-2,-14,-1,-5,'#9afded',1.3)})
   })
 }

 function spiral(b,h){
   if(h<=0)return
   at(b.x,b.y+13,0,1,()=>{
     fade(h,()=>{
       glow(0,0,49,'#59efff',.65)
       for(let i=0;i<5;i++){
         let points=[]
         for(let j=0;j<17;j++){
           let r=5+pow(j/16,1.32)*71,a=t*6.8+i*T/5-j*.15625
           points.push([r*cos(a),r*.65*sin(a)-.16*r])
         }
         p(points,null,'rgba(85,223,255,0.27)',5.4)
         p(points,null,i%2?'rgba(206,255,255,0.73)':'rgba(59,169,255,0.74)',1.35)
       }
       dot(0,0,5,snow)
     })
   })
 }
 function exhale(b,u){
   if(u<0||u>1.2)return
   let k=q(u,0,1.2)
   for(let d of [-1,1]){
     let x=b.x+d*49,y=b.y+12
     glow(x,y,36,gold,1-k)
     for(let j=0;j<2;j++)ov(x,y,19+4*j,21+4*j,null,transparent('#ffefb7',(1-k)**2),1.55)
     fade(1-e(k,.16,.87),()=>{for(let i=0;i<20;i+=2){
       let w=(i-10)*2.5,a=e(k,0,.55+hash(i)*.54),L=a*(75+hash(20+i)*71)
       let end=pt(x+d*L,y+w*a+25*a*a)
       p([[x+d*9,y],[x+d*L*.5,y+w*a*.65,end.x,end.y]],null,i%4?'rgba(143,223,254,0.63)':'rgba(220,255,248,0.60)',1.2+hash(i)*2)
       bubble(end.x,end.y,1+hash(7*i)*4)
     }})
   }
 }


 function shadow(b,k){
   ov(b.x+2,b.y+41*k,58*k,15*k,'rgba(1,9,30,.37)')
 }
 function flashing(b){return cl((b.flash||0)/.074)}
 function exposed(b){
   if(!(b.exposed>0))return 0
   const a=b.cast
   if(!a||a.move==='snare'||a.move==='haul')return 0
   const hit=a.move==='rush'?reelRules.crash*(a.rebound?2:1):a.move==='swing'?3.48:a.land
   const age=a.age-hit
   return e(age,-.025,.145)*e(b.exposed,0,.19)
 }
 function reel(b,view={}){
   const {pos=b,turn=1,tilt=0,k=1,charge=0,snap=0,open=exposed(b)}=view
   if(charge>0)glow(pos.x,pos.y,112,b.phase===2?hot:aqua,.43*charge)
   if(b.deep)shadow(pos,k)
   at(pos.x,pos.y,tilt,k,()=>drawReel(c,{t,phase:b.phase||1,charge,snap,turn,open,hurt:flashing(b)}))
   stars(pos,59,open)
 }
 // 预警及尾迹都在起点坐标系中绘制。斜向弹射时两侧与中线等距。
 function rush(b,a){
   const leg=a.rebound||a,u=a.age-(a.rebound?reelRules.crash:0)
   const A=leg.from,B=leg.to,dx=B.x-A.x,dy=B.y-A.y,len=hypot(dx,dy)
   if(a.rebound){
     // 撞壁的残留水花和翻转的绞盘，示意仍在蓄力。下一条箭带的起点就是第一次撞点。
     const dir=Math.sign(dy),wall=b.cy-dir*188
     splash(A.x,wall,u/.64,gold,30,107,true)
     flare(A.x,wall,122,hot,pop(u,0,.48))
     fade(env(u,0,.08,.59,.93),()=>at(A.x,wall,dir>0?0:PI,1,()=>{
       for(let i=0;i<2;i++){
         const v=6+9*i+9*((u*4)%1)
         p([[-18,v],[0,v+8],[18,v]],null,ink,6)
         p([[-18,v],[0,v+8],[18,v]],null,gold,3.3)
       }
     }))
   }
   const arm=e(u,0,.33)*(1-e(u,1.34,1.65)),tension=e(u,.18,1.29)
   const crash=pop(u,1.73,.66),pulse=pop(u,.33,.37)
   if(arm>0)for(const latch of leg.anchors){
     const side=latch.x<b.cx?-1:1
     const drum=pt(b.x+side*45,b.y-3),h=lerp(drum,latch,arm)
     cable(drum,h,tension,t*65)
     anchor(h,atan2(h.y-drum.y,h.x-drum.x),pulse)
     splash(latch.x,latch.y,(u-.33)/.37,gold,14,56)
   }
   fade(env(u,.19,.46,1.55,1.73),()=>at(A.x,A.y,atan2(dy,dx)-PI/2,1,()=>{
     const half=43,step=Math.max(31,len/5)
     rect(-half,0,half*2,len,grad(0,len,'rgba(255,193,66,.14)','rgba(255,97,59,.31)','rgba(255,74,49,.21)'))
     dot(0,len,half,'rgba(255,92,49,.14)')
     arc(0,len,half,0,PI,'#ff8244',1.7)
     for(const d of [-1,1]){
       line(d*half,0,d*half,len,'#ff8244',1.7)
       for(let y=16;y<len-8;y+=29)line(d*half,y,d*(half-5),y+10,'#ffcc65',1.7)
     }
     for(let j=0;j<5;j++){
       const y=j*step+(t*133)%step
       if(y<len)p([[-16,y-6],[0,y+3],[16,y-6]],null,'#ffde91',3.3)
     }
   }))
   wake(A,B,q(u,1.32,1.95)**1.85,'#ffb32e',49)
   const wallY=b.cy+Math.sign(dy)*188
   splash(B.x,wallY,(u-reelRules.crash)/.79,gold,34,126,true)
   flare(B.x,wallY,126,hot,crash)
   reel(b,{turn:dx<0?-1:1,tilt:-.14*crash*cos(t*25),snap:pop(u,1.32,.49),charge:env(u,0,1.29,1.32,1.63)})
 }
 function landing(v,locked,progress,drop){
   const r=75,k=locked?'#ff6b45':'#ffbd69'
   dot(v.x,v.y,r,'rgba(255,85,44,.19)',ink,4)
   dot(v.x,v.y,r,null,k,2.4)
   dot(v.x,v.y,22+23*progress+29*drop,'rgba(3,8,31,.62)')
   for(let i=0;i<8;i++)at(v.x,v.y,i*PI/4+.7*progress,1,()=>{
     const h=r+8+(1-progress)*22+3*sin(t*14)
     p([[-6,h],[0,h-7],[6,h]],null,k,3)
   })
   if(drop<.02)for(let i=-1;i<=1;i++){
     let y=v.y-29+i*18+5*sin(t*12)
     p([[v.x-11,y],[v.x,y+6],[v.x+11,y]],null,snow,3.2)
   }
 }
 // 余震只击中两条红边之间的碎岩。落地后内圈安全，不能把主砸的填色延续到余震。
 function fault(v,a){
   const {inner,outer,shockDelay}=reelRules,u=a.age,mid=(inner+outer)/2,w=outer-inner
   const hit=u-a.land-shockDelay,after=u-a.land
   if(u<a.lock||hit>.6)return
   const charge=q(after,0,shockDelay),blast=pop(hit,0,.54)
   fade(e(u,a.lock,a.lock+.23)*(1-e(hit,.05,.5)),()=>{
     const x=v.x,y=v.y
     dot(x,y,mid,null,transparent('#ff572e',after<0?.11:.21+.14*charge+.29*blast),w)
     for(const r of [inner,outer]){
       dot(x,y,r,null,'rgba(66,19,33,.8)',4)
       dot(x,y,r,null,after<0?'#ffab56':'#ff613e',2.1)
     }
     for(let j=0;j<24;j++){
       const angle=(j+hash(j+19)*.42)*T/24,twist=hash(j)*16-8
       at(x,y,angle,1,()=>{
         const f=8+charge*(8+12*hash(j+31)),spike=blast*(10+17*hash(j+8))
         const z=mid+3-6*hash(j+18)
         const pts=[[z-f,-8],[z-5,twist],[z+4,-twist],[z+f,9]]
         const color=blast?snow:charge>.7?'#fff7ac':'#fc843b'
         p(pts,null,ink,4.6);p(pts,null,color,1.7)
         if(after>=0&&j%3!==1){
           const branch=[[z-5,twist],[z-1,twist+9],[z+.6*f,13+twist]]
           p(branch,null,ink,3.5);p(branch,null,color,1.4)
         }
         if(hit<0&&j%3===0){
           const dx=7+sin(t*8)*3
           for(const d of [-1,1]){
             const z=mid+d*(w*.5-dx)
             p([[z-d*4,-4],[z,0],[z-d*4,4]],null,'#ffdf93',2)
           }
         }
         if(spike>0){
           p([[mid-17,-9],[mid-3-spike,1],[mid+10,-5],[mid+spike,6],[mid+6,9]],'#fa8e36',ink,2)
           line(mid-5,-5,mid+spike,6,snow,2.3)
         }
       })
       if(hit>=0&&j%2===0)splash(x+mid*cos(angle),y+mid*sin(angle),hit/.52,gold,6,47,true)
     }
     if(after>=0&&hit<0){
       const r=inner+charge*w*.5
       for(const edge of [r,2*mid-r])dot(x,y,edge,null,'rgba(255,225,147,.73)',1.6)
     }
   })
 }
 function slam(b,a){
   const u=a.age,v=a.target,A=a.from,airY=b.cy-310,land=a.land,up=e(u,.56,1.14)
   const drop=q(u,land-.45,land)**1.82,impact=pop(u,land,.56)
   const k=1+.69*up*(1-drop)+.31*drop*(1-e(u,land-.12,land+.07))
   const pos=u<1.14?pt(b.x,mix(b.y,airY,up)):u<land?pt(v.x,mix(airY,v.y,drop)):b
   if(u<1.14){
     for(const d of [-1,1]){
       const arm=pt(pos.x+d*45*k,pos.y-4),latch=lerp(arm,pt(b.cx+d*82,b.cy-191),e(u,0,.24))
       cable(arm,latch,1,-t*125)
       anchor(latch,-PI/2,pop(u,.24,.3))
     }
     wake(A,pt(A.x,airY),q(u,.56,1.06),'#fff6b4',48)
   }
   if(b.phase===2)fault(v,a)
   if(u<land){
     fade(e(u,.55,.84),()=>landing(v,u>=a.lock,e(u,.56,a.lock),drop))
     wake(pt(v.x,b.cy-222),v,q(u,land-.35,land+.12)**1.3,gold,71)
   }else{
     slap(v.x,v.y,u-land)
     if(impact>0)dot(v.x,v.y,75+(1-impact)*30,null,transparent('#ffe291',impact),2.8)
   }
   if(u<1.14||u>land-.45){
     reel(b,{pos,k,charge:env(u,0,.55,.56,.78),snap:pop(u,.56,.68)+impact,tilt:.22*sin(PI*up)-.12*sin(PI*drop)})
   }
 }
 function swing(b,a){
   const u=a.age,P=a.pivot,r=a.radius,lo=Math.min(a.start,a.end),hi=Math.max(a.start,a.end)
   const first=e(u,.85,1.75),second=e(u,2.7,3.48),fling=cl(sin(PI*first)+sin(PI*second))
   const dir=(a.start<a.end?1:-1)*(u<1.75?1:-1)
   const angle=atan2(b.y-P.y,b.x-P.x),side=P.x<b.cx?-1:1
   const arm=pt(b.x+44*side,b.y-3),tip=lerp(arm,P,e(u,0,.3)*(1-e(u,3.48,3.77)))
   fade(env(u,.14,.48,3.48,3.69),()=>{
     const half=43
     arc(P.x,P.y,r,lo,hi,'rgba(255,82,41,.21)',2*half)
     for(const d of [-1,1])arc(P.x,P.y,r+d*half,lo,hi,'rgba(255,147,99,.78)',1.9)
     for(let i=0;i<6;i++){
       const f=(i+(t*3.8)%1)/6
       at(P.x,P.y,mix(lo,hi,dir===1?f:1-f),1,()=>{
         p([[r-11,-6*dir],[r,2*dir],[r+11,-6*dir]],null,'#ffbe6e',2.7)
       })
     }
   })
   if(fling>.01)for(let i=0;i<13;i++){
     const rad=r+85*(hash(i)-.5),w=(.14+hash(i+19)*.46)*fling
     arc(P.x,P.y,rad,dir>0?angle-w:angle,dir>0?angle:angle+w,i%2?'rgba(255,89,55,.64)':'rgba(255,205,82,.65)',1+hash(17*i)*4)
   }
   if(u<3.77){
     cable(arm,tip,cl(.78+.4*fling),t*120)
     anchor(tip,side<0?PI:0,pop(u,.3,.36)+pop(u,3.46,.23))
   }
   splash(P.x,P.y,(u-.3)/.41,gold,16,67)
   for(const [sec,ang] of [[1.75,a.end],[3.48,a.start]])
     splash(P.x+r*cos(ang),P.y+r*sin(ang),(u-sec)/.51,gold,21,87,true)
   const charge=env(u,0,.82,.85,1.29)+env(u,2.15,2.66,2.7,3.20)
   reel(b,{charge,snap:fling,turn:dir,tilt:.125*(first-second)+.28*dir*fling})
 }

 // 收圈时只有绳套内侧判伤。锁扣合拢前始终显示完整警戒圈，收紧只在判定之后。
 function snare(b,a){
   const u=a.age,after=u-a.tight,turn=a.other?1:b.x>b.cx?-1:1
   const tension=e(u,.1,a.tight)*(1-e(after,0,.26)),pull=pop(u,a.tight,.65)
   const eyes=a.other?[a.center,a.other]:[a.center]
   for(const v of eyes)loopRope(b,a,v,a.other?(v===a.center?-1:1):turn,true)
   reel(b,{turn,tilt:(a.other?.04:.16)*turn*(pull-tension),charge:tension,snap:pull,open:0})
   for(const v of eyes)loopRope(b,a,v,a.other?(v===a.center?-1:1):turn,false)
   if(a.other&&after<0){
     // 双套的腰部最窄，箭头顺着上下两条短路移出圈外。
     const x=(a.center.x+a.other.x)/2,y=a.center.y
     fade(e(u,.41,a.lock),()=>{
       for(const d of [-1,1])for(let j=0;j<2;j++){
         const v=y+d*(69+10*j+(u*21)%9)
         const arrow=[[x-8,v-d*5],[x,v],[x+8,v-d*5]]
         p(arrow,null,ink,5);p(arrow,null,aqua,2.7)
       }
     })
   }
 }
 function loopRope(b,a,v,side,cord){
   const u=a.age,r=a.radius,h=q(u,a.lock,a.tight),after=u-a.tight
   const fling=e(u,0,.28),close=e(after,0,.26),returning=e(after,.22,.59)
   const drum=pt(b.x+side*45,b.y-4),angle=atan2(drum.y-v.y,drum.x-v.x)
   const loop=lerp(v,drum,returning),rr=r*(1-close*.92),edge=pt(loop.x+rr*cos(angle),loop.y+rr*sin(angle))
   const tension=e(u,.1,a.tight),pull=pop(u,a.tight,.65)
   if(cord){
     if(after>=.59)return
     const buckle=lerp(drum,edge,fling)
     cable(drum,buckle,tension,u<.28?-132*u:130*u)
     if(fling<1)anchor(buckle,angle+PI,pop(u,.04,.24))
     return
   }
   if(after<0){
     const tint=u<a.lock?'#ffbf52':hot
     dot(v.x,v.y,r,transparent(tint,.12+.12*h),tint,2.5)
     if(!a.other)for(let i=0;i<6;i++)at(v.x,v.y,PI*i/3,1,()=>{
       const d=r*(.52+.23*((u*1.9)%1))
       p([[d-7,-5],[d,0],[d-7,5]],null,snow,2.6)
     })
     arc(v.x,v.y,r-9,-PI/2,-PI/2+T*h,'#ff6747',4.5)
     arc(v.x,v.y,r-9,-PI/2,-PI/2+T*h,'#ffdb83',1.65)
   }
   if(after<.59&&u>.2){
     const spread=e(u,.2,.64),start=angle-T*spread/2,stop=angle+T*spread/2
     fade(1-returning,()=>{
       for(const [k,w] of [[ink,8],['#ac4522',5.4],[gold,3.6]])arc(loop.x,loop.y,rr,start,stop,k,w)
       const n=Math.ceil(rr*.64)
       for(let i=0;i<n;i++){
         const z=start+T*((i+(u*8)%1)/n)
         if(z>stop)break
         const x=loop.x+rr*cos(z),y=loop.y+rr*sin(z)
         line(x-2*cos(z+.65),y-2*sin(z+.65),x+2*cos(z+.65),y+2*sin(z+.65),'#a84926',1.7)
       }
       // 两个黄铜锁扣沿绳各走半圈，合拢时一道火星。
       for(const z of [start,stop]){
         const x=loop.x+rr*cos(z),y=loop.y+rr*sin(z)
         dot(x,y,7,gold,ink,2.2);dot(x,y,3,u<a.lock?ice:hot,ink,1.35)
         flare(x,y,52,gold,pop(u,a.lock,.32))
       }
     })
   }
   splash(v.x,v.y,after/.71,gold,23,99)
   if(pull>0){flare(v.x,v.y,96,gold,pull);dot(v.x,v.y,r*(1-pull),null,transparent(gold,pull),2.5)}
 }
 // 带缺口的绞盘网。边缘浮球和上下两根网绳标记实际碰撞边界，曳流没有伤害。
 function haul(b,a){
   const u=a.age,dir=a.toY>a.fromY?1:-1,delay=reelRules.netDelay
   const end=a.end+(a.second?delay:0)
   const charge=env(u,0,a.launch,end,end+.18)
   const jerk=pop(u,a.launch,.42)+pop(u,a.end,.34)+(a.second?pop(u,delay+a.launch,.42)+pop(u,end,.34):0)
   reel(b,{charge,snap:jerk,tilt:dir*(sin(u*11)*.05*charge+.16*jerk),open:0})
   if(u<a.end+.62)net(b,a,a,u,dir,charge)
   if(a.second&&u>=delay)net(b,a,a.second,u-delay,dir,charge)
 }
 function net(b,a,pass,u,dir,charge){
   const arm=e(u,0,.5),after=u-a.end,release=e(after,0,.29)
   const w=a.gapR,x=pass.gapX,y=pass.netY,active=u>=a.launch&&after<0
   const gap=w+(1-arm+release)*(248-w),pulse=pop(u,.5,.37)
   fade(env(u,0,.34,a.end,a.end+.16),()=>{
     // 两个绿口分段指路。第一张网越过玩家后，身后只留下下一张网的通行区。
     if(a.second){
       const dest=pass===a?a.toY:a.netY
       c.beginPath();c.rect(b.cx-180,Math.min(y,dest),360,abs(dest-y));c.clip()
     }
     rect(x-w,b.cy-195,w*2,390,'rgba(65,255,208,.105)')
     for(const d of [-1,1]){
       const edge=x+d*w
       line(edge,b.cy-195,edge,b.cy+195,'rgba(104,255,217,.68)',1.7)
       for(let i=-2;i<=2;i++){
         const v=b.cy+i*73
         const h=5+5*sin(u*7)
         p([[edge-d*h,v-6],[edge-d*(h+6),v],[edge-d*h,v+6]],null,'#84ffe1',2.2)
       }
       if(!active){
         const side=b.cx+d*175
         for(let j=0;j<=2;j++){
           const ty=a.fromY+dir*(28+j*23+(u*47)%23)
           const tx=(edge+side)*.5
           p([[tx-8,ty-dir*6],[tx,ty],[tx+8,ty-dir*6]],null,'#ffc567',2.8)
         }
       }
     }
   })
   for(const d of [-1,1]){
     const wall=b.cx+d*177,edge=x+d*gap,L=(wall-edge)*d
     if(L>0&&release<1)at(edge,y,d<0?PI:0,1,()=>{
       rect(0,-11,L,22,active?'rgba(246,78,42,.45)':'rgba(255,177,68,.32)')
       for(let j=0;j<L;j+=19){
         const end=Math.min(j+19,L),h=(end-j)/19*18
         line(j,-9,end,-9+h,'#fd965a',1.6);line(j,9,end,9-h,'#fd965a',1.6)
         if(active){
           const k=dir*d*(23+14*sin(u*10+j))
           p([[j,0],[j+4,-k*.6,j-1,-k],[j-2,-k*.7,j-4,0]],'rgba(134,224,240,.34)')
           if(j%38===0)bubble(j,-k,2)
         }
       }
       for(const h of [-9,9]){
         line(0,h,L,h,ink,6)
         line(0,h,L,h,active?hot:gold,3.5)
         line(0,h-1,L,h-1,snow,1)
       }
       // 包胶浮球在网内，不侵入薄荷绿的通行口。
       line(4,-9,4,9,ink,8);line(4,-9,4,9,aqua,4)
       for(const h of [-9,9]){
         dot(6,h,6.2,'#21888e',ink,2);dot(5,h-1,3.7,aqua);dot(4,h-2,1.7,snow)
       }
       flare(4,0,42,aqua,pulse)
       if(pass!==a&&L>28){
         // 两道黄铜卡扣标明追网。
         for(const k of [14,21]){line(k,-9,k,9,ink,5);line(k,-9,k,9,gold,2.7)}
       }
     })
     if(release<1){
       at(wall,y,dir*d*(u*5+charge*6),1,()=>{
         dot(0,0,13,'#b44621',ink,2.4);dot(0,0,10,gold);dot(0,0,7,'#863724')
         for(let j=0;j<3;j++){c.rotate(T/3);line(0,0,6,0,gold,3)}
         dot(0,0,3,aqua,ink,1)
       })
     }
     splash(wall,a.toY,after/.62,gold,14,75,true)
   }
 }

 // 两根岩柱的水流阴影从当前口部向外发散，判定层以岩心距射线 30 为遮挡宽度。
 function floor(b,drawReef){
   t=b.clock||0
   c.save();c.lineCap=c.lineJoin='round'
   if(!b.big){
     for(const side of [-1,1])for(let j=-3;j<=3;j++){
       const y=j*47
       line(side*175,y-19,side*155,y+17,'#906b49',4)
       dot(side*169,y-13,3,'#ffdb89',ink,1.6)
     }
   }else if(b.phase===1||b.cast?.move==='breath'){
     const a=b.cast,on=a?.move==='breath'&&a.age<2.45?e(a.age,0,.38):0
     c.beginPath();c.rect(-180,-198,360,396);c.clip()
     for(const r of rocks(b)){
       const x=r.x-b.cx,y=r.y-b.cy
       if(on){
         const dx=r.x-b.x,dy=r.y-b.y,l=hypot(dx,dy),angle=atan2(dy,dx)
         const h=Math.asin(Math.min(.99,30/Math.max(l,1))),w=l*Math.tan(h)
         fade(on,()=>at(x,y,angle+PI/2,1,()=>{
           const W=w+290*Math.tan(h)
           p([[-w,0],[-W,-290],[W,-290],[w,0]],grad(-290,290,'rgba(53,219,201,.06)','rgba(55,240,194,.23)','rgba(88,246,215,.35)'))
           for(const d of [-1,1])line(d*w,0,d*W,-290,'rgba(124,255,203,.46)',1.5)
         }))
       }
       const hush=a?.move==='hush'?env(a.age,0,.27,a.hit,a.hit+.43):0
       fade(1-.82*hush,()=>drawReef?drawReef(x,y):reef(x,y,1))
     }
   }
   c.restore()
 }
 function suction(b,h){
   if(h<=0)return
   const x=b.x,y=b.y+16,blocks=rocks(b)
   fade(h,()=>{
     for(const d of [-1,1]){
       const w=b.cx-x,top=b.cy-169
       p([[b.cx+d*42,top],[b.cx+d*32,top+87,x+d*50,y-55,x,y],
         [x+d*68,y-42,b.cx+d*50,top+92,b.cx+d*42,top]],
         grad(top,y-top,'rgba(71,252,255,0)','rgba(75,246,255,.14)','rgba(50,116,255,.31)','rgba(196,255,255,.41)'))
       for(let j=0;j<5;j++){
         const i=(t*1.14+j/5)%1,v=1-i,Y=y-v*235-19
         const u=x+v*w+d*(23+110*v),m=x+v*w+d*(10+51*v+24*sin(v*3.3))
         fade(sin(PI*i),()=>{
           p([[u,Y-54],[u-d*8,Y+2,m,Y+26,x+w*v,Y+37],[m,Y+29,u,Y+5,u,Y-54]],'rgba(99,233,255,.16)')
           p([[u+d*2,Y-2],[m,Y+30,x+v*w+d*4,Y+38]],null,'rgba(129,237,255,.52)',1.5)
           p([[x+v*w+d*15,Y+28],[x+v*w,Y+37],[x+v*w+d*14,Y+33]],'#d7ffff')
         })
       }
     }
     for(let i=0;i<45;i++){
       const D=.16+hash(9*i)*1.12,side=i%2?1:-1,v=1-((t*(.64+hash(i)*.7)+hash(55*i))%1)
       const r=v*249+23,ang=side*(D+.22*v+.12*sin(t*3+i)),w=1.05+hash(i)*3
       const dx=sin(ang),dy=-cos(ang),px=x+dx*r,py=y+dy*r
       if(abs(px-b.cx)>178||blocks.some(o=>(o.x-x)*dx+(o.y-y)*dy<r+17&&abs((o.x-x)*dy-(o.y-y)*dx)<31))continue
       const a=ang-side*.14,rx=x+sin(a)*(r-26),ry=y-cos(a)*(r-26)
       fade(.85*sin(v*PI),()=>{
         p([[px,py],[(px+rx)*.5+side*3,(py+ry)*.5,rx,ry]],null,i%2?ice:aqua,w*.57)
         if(i%3)bubble(rx,ry,w);else dot(rx,ry,w*.57,snow)
       })
     }
   })
 }
 function fish(b,pos,k,tilt,alpha,state={}){
   // 扑到上闸时灯杆向场内弯曲。不移动围猎时由战斗判定指定的真、假灯。
   const room=(pos.y-b.cy+196)/k
   if(room<99&&!state.lamp&&!state.stealth){
     const side=(b.cast?.target||pos).x>b.cx?-1:1
     const fold=cl((99-room)/39)
     state.fold=fold
     state.lamp={x:side*57*Math.sin(fold*PI/2),y:-65+25*fold}
   }
   fade(alpha,()=>at(pos.x,pos.y,tilt,k,()=>drawEcho(c,{t,phase:b.phase||1,hurt:flashing(b),...state})))
 }
 function gills(b,k=1){
   if(!b.exposed)return
   fade(e(b.exposed,0,.2),()=>{
     for(const d of [-1,1]){
       const x=b.x+d*51*k,y=b.y+12*k
       glow(x,y,23*k,gold,.25)
       for(let i=0;i<3;i++){
         const a=t*2.2+i*T/3
         arc(x,y,21*k,a,a+1.25,gold,2.3)
         star(x+cos(a)*21*k,y+sin(a)*21*k,3.3,snow)
       }
     }
   })
 }
 // 被两根岩柱分开的回流沿原掩体向井壁喷出。外沿和端点与实战的圆头线段相同。
 function backwash(w,u){
   const after=u-w.at
   if(u<w.show||after>.79)return
   const width=w.half,h=q(u,w.show,w.at),burst=pop(after,0,.55)
   for(const {from,to} of w.lanes){
     const L=hypot(to.x-from.x,to.y-from.y)
     at(from.x,from.y,atan2(to.y-from.y,to.x-from.x),1,()=>{
       if(after<0){
         line(0,0,L,0,transparent(hot,.18+h*.16),width*2)
         c.beginPath();c.moveTo(0,-width);c.lineTo(L,-width);c.arc(L,0,width,-PI/2,PI/2)
         c.lineTo(0,width);c.arc(0,0,width,PI/2,1.5*PI)
         paint(null,ink,4.7);paint(null,'#ff8753',2.55)
         for(const sign of [-1,1])line(0,sign*width,L*h,sign*width,'#ffe988',2.6)
         for(let j=0;j<5;j++){
           const x=(j+(u*3.4)%1)*L/5
           p([[x-6,-10],[x+2,0],[x-6,10]],null,'#ff8e40',6)
           p([[x-6,-10],[x+2,0],[x-6,10]],null,snow,2.85)
         }
         glow(0,0,43,'#ff9749',.6+h*.32)
         for(let j=0;j<10;j++){
           const z=(t*1.6+j/10)%1
           bubble(z*43,sin(j*17)*(8+z*24),1+2.9*z)
         }
       }else fade(1-e(after,.09,.52),()=>{
         line(0,0,L,0,'rgba(66,174,255,.46)',width*2)
         for(let j=0;j<15;j++){
           const side=j%2?-1:1,y=side*width*(.25+.68*hash(j)),x=L*((hash(j*51)+after*2.7)%1)
           p([[Math.max(x-L*.32,0),y*.54],[x*.88,y*.48,x,y],[x*.76,y*.63,Math.max(x-L*.32,0),y*.54]],j%3?ice:snow)
           bubble(x,y,1.5+hash(12+j)*4)
         }
         for(const side of [-1,1])for(const m of [.68,.87,1]){
           const y=width*side*m
           p([[0,0],[L*.3,y,L*.64,y*.7,L+9,y]],null,m<.8?aqua:snow,m===1?3.1:1.6)
         }
         flare(0,0,95,ice,burst)
       })
     })
     splash(to.x,to.y,after/.76,ice,26,115,true)
   }
 }
 function breath(b,a){
   const u=a.age,h=env(u,.1,.86,2.45,2.61),w=a.backwash,pump=w?env(u,w.show,w.at,w.at,w.at+.26):0
   const spit=pop(u,2.45,.39)+(w?pop(u,w.at,.42):0)
   glow(b.x,b.y,159,'#5148ec',.29+h*.42)
   suction(b,h)
   fish(b,b,1+.035*pump,.026*sin(t*2.8),1,{charge:env(u,.03,.85,2.31,2.45)+pump,inhale:h,spit,pulse:spit})
   spiral(b,h)
   exhale(b,u-2.45)
   if(w)backwash(w,u)
   gills(b)
 }
 // 双波重叠时，旧缺口只在第一道波前外侧可用，新的缺口只画在第一道波后。
 function soundGap(b,w,u,previous){
   const show=w.show||0
   if(u<show||u>=w.end)return
   const rx=previous&&u<previous.end?previous.radius-10:490
   const lo=w.reverse?0:Math.max(0,w.radius-10),hi=w.reverse?w.radius+10:rx
   if(hi<=lo)return
   fade(env(u,show,show+.2,w.end-.14,w.end),()=>at(b.x,b.y,w.angle,1,()=>{
     c.beginPath();c.arc(0,0,hi,-w.arc,w.arc)
     if(lo>0)c.arc(0,0,lo,w.arc,-w.arc,true);else c.lineTo(0,0)
     c.closePath();paint('rgba(72,255,211,.15)')
     const dx=cos(w.arc),dy=sin(w.arc)
     for(const side of [-1,1]){
       line(dx*lo,dy*lo*side,dx*hi,dy*hi*side,'rgba(123,255,219,.85)',1.8)
       for(let i=0;i<10;i++){
         const r=(i+(w.reverse?1-u*1.4%1:u*1.4%1))*49
         if(r<Math.max(50,lo+8)||r>hi-8)continue
         p([[dx*r-6,dy*r*side],[dx*r,side*(dy*r-6)],[dx*r+6,dy*r*side]],null,aqua,2.2)
       }
     }
   }))
 }
 function sonar(b,a){
   const u=a.age,reply=a.reply,second=reply&&u>=reply.show
   const w=second?reply:a,show=w.show||0
   const charge=env(u,show,w.launch,w.launch,w.launch+.23),blast=pop(u,w.launch,.61)
   const {x,y}=b
   soundGap(b,a,u)
   if(second)soundGap(b,reply,u,a)
   // 两鳃同时鼓起，再向外弹开，齿列下方留一帧水花。
   for(const d of [-1,1]){
     const g=x+d*51,h=y+10,glare=w.reverse?gold:pink
     glow(g,h,57,glare,charge*.55)
     if(charge>0)for(let j=0;j<3;j++){
       const r=23+26*((j/3+1-charge)%1),angle=d>0?0:PI
       arc(g,h,r,angle-.89,angle+.89,transparent(ice,.8*charge),2)
     }
     splash(g,h,(u-w.launch)/.56,w.reverse?gold:purple,13,72)
   }
   const reelIn=w.reverse?env(u,w.launch,w.launch+.3,w.end-.3,w.end):0
   fish(b,b,1+.045*charge-.07*blast,sin(u*7)*charge*.033,1,{inhale:charge+.75*reelIn,charge,spit:blast,pulse:blast})
   if(u<w.launch&&charge>0){
     const lo=w.angle+w.arc,hi=w.angle+T-w.arc
     glow(x,y+16,28,pink,charge)
     star(x,y+16,charge*10,snow)
     // 先让环向内压缩至 26，再沿原来的缺口朝外扩张。
     fade(charge,()=>{
       const r=w.reverse?mix(35,78,charge):mix(82,26,charge)
       arc(x,y,r,lo,hi,'#ff925a',2)
       for(const angle of [lo,hi]){
         const dx=cos(angle),dy=sin(angle)
         line(x+r*dx,y+r*dy,x+94*dx,y+94*dy,aqua,1.6)
         star(x+r*dx,y+r*dy,4,snow)
       }
     })
   }
   // 反收前井壁同时亮起，箭羽逆向奔向万响。真正的波前仍由同一个 radius 驱动。
   if(w.reverse&&u<w.end)fade(charge+.92*reelIn,()=>{
     for(let j=0;j<24;j++){
       const angle=T*j/24,dx=cos(angle),dy=sin(angle)
       if(cos(angle-w.angle)>cos(w.arc+.05))continue
       const reach=Math.min((181-(x-b.cx)*Math.sign(dx))/abs(dx),(197-(y-b.cy)*Math.sign(dy))/abs(dy))
       const front=Math.min(reach,w.radius-17)
       if(front<92)continue
       at(x,y,angle,1,()=>{
         const r=front-23*((u*3)%1)
         if(reach<=w.radius)line(reach,-6,reach,6,hot,4)
         p([[r,-5],[r-6,0],[r,5]],null,'#ffe498',2.5)
       })
     }
   })
   soundWave(b,a,u)
   if(second)soundWave(b,reply,u)
   gills(b)
 }
 function soundWave(b,w,u){
   if(u>=w.launch&&u<w.end){
     const {x,y}=b,lo=w.angle+w.arc,hi=w.angle+T-w.arc,r=w.radius
     const dir=w.reverse?-1:1
     // 平头弧段防止圆端描边误盖安全口。主波前厚度为 20。
     withC(()=>{
       c.lineCap='butt'
       arc(x,y,r,lo,hi,w.reverse?'rgba(255,118,41,.66)':'rgba(255,81,113,.49)',20)
       arc(x,y,r+10,lo,hi,'#ffac78',2.1)
       arc(x,y,r-10,lo,hi,'#ff6293',1.9)
       if(r>34)arc(x,y,r-26*dir,lo,hi,'rgba(161,156,255,.35)',2.2)
     })
     const n=Math.ceil(r*(hi-lo)/6),points=[]
     for(let i=0;i<=n;i++){
       const angle=mix(lo,hi,i/n),dx=cos(angle),dy=sin(angle)
       const v=(angle-lo)*r,h=sin(v*.105-t*5)*(4+3*sin(angle*9+t*4))
       const tx=x+dx*(r+h),ty=y+dy*(r+h)
       points.push([tx,ty])
       if(i%7===0&&abs(tx-b.cx)<203&&abs(ty-b.cy)<221){
         bubble(tx-20*dx*dir,ty-20*dy*dir,2+1.2*cos(i+t*5))
       }
     }
     p(points,null,w.reverse?'#ff8842':'rgba(244,109,199,.72)',6.2)
     p(points,null,'#fff3d1',2.4)
     for(const angle of [lo,hi])at(x+r*cos(angle),y+r*sin(angle),angle,1,()=>{
       glow(0,0,23,aqua)
       line(-9,0,9,0,ink,6);line(-9,0,9,0,aqua,3)
       star(0,0,7,snow)
     })
   }
 }
 // 连咬的每盏诱灯对应一个独立锁定点。上颚和下颚从同一圈影子里翻出，咬合立即消散。
 function snap(b,a){
   const u=a.age
   const pair=a.fork&&a.spots.length===4?a.spots.slice(-2):null
   let wind=0,bite=0
   for(const v of a.spots){
     wind=Math.max(wind,env(u,v.show,v.at-.08,v.at,v.at+.12))
     bite=Math.max(bite,pop(u,v.at,.48))
     if(u>=v.at)continue
     const pulse=e(u,v.show,v.show+.34)
     for(let j=1;j<15;j++){
       const f=j/15,y=mix(b.y-54,v.y,f)-sin(PI*f)*19
       const x=mix(b.x,v.x,f)
       if(hypot(x-v.x,y-v.y)>a.biteR)dot(x,y,j%3?1.45:2.6,abs(pulse-f)<.12?snow:purple)
     }
   }
   fish(b,b,1,.065*sin(6*u)*wind,1,{inhale:wind,charge:wind,spit:bite,pulse:bite})
   for(const v of a.spots){
     const after=u-v.at,r=a.biteR,lock=q(u,v.show,v.at),close=e(after,-.21,.025)
     if(after>=.5)continue
     if(after<0)jaws(v,r,lock,false)
     const width=1-e(after,.05,.3),twin=pair&&pair.includes(v)
     if(width>0)fade(e(u,v.show,v.show+.13)*width,()=>at(v.x,v.y,twin?(v===pair[0]?-.16:.16):0,width,()=>{
       if(twin)c.scale(.8,1)
       const opening=1-close
       ov(0,0,r*.83,r*.81*opening,'rgba(2,11,39,.67)')
       for(const side of [-1,1]){
         const h=side*(r*.69*opening+3)
         at(0,h,side===1?PI:0,1,()=>{
           p([[-45,11],[-34,-15,34,-15,45,11],[21,1,-21,1,-45,11]],
             grad(-9,20,'#85c8ff','#635ac7','#24214d'),ink,2.5)
           for(let i=-2;i<=2;i++){
             const x=i*15,y=4+i*i*1.06,l=(i%2===0?9:15)+4*lock
             p([[x-5,y],[x+5,y-1],[x+4,y+l*.7,x-i*1.8,y+l],[x-1,y+l*.58,x-5,y]],snow,ink,1.4)
           }
         })
       }
       if(after<0)at(0,-8+4*sin(t*8),.1*sin(t*7),.82*(1-close),()=>drawLamp(c,t,lock))
     }))
     if(after<0){
       biteBorder(v,r,lock,twin?pair:null)
     }
     chomp(v,after)
     flare(v.x,v.y,68,gold,pop(after,0,.35))
   }
   // 两盏同时合拢时，中间也是危险区。只在有退路的一侧画向外游的箭头。
   if(pair&&u<pair[0].at){
     const mid=lerp(pair[0],pair[1],.5)
     for(const d of [-1,1])for(let i=0;i<2;i++){
       const y=mid.y+d*(a.biteR+7+i*11+8*((u*2.4)%1))
       if(abs(y-b.cy)>182)continue
       const arrow=[[mid.x-9,y],[mid.x,y+d*6],[mid.x+9,y]]
       p(arrow,null,ink,6);p(arrow,null,aqua,2.9)
     }
   }
   gills(b)
 }
 function quietBubble(v,r,u,end,blast,inside){
   const after=u-end
   const arrive=.82+.18*e(u,0,.32),shimmer=sin(t*5+v.x)
   if(after<.32)fade(1-e(after,.02,.32),()=>{
     const fillColor=grad(v.y-r,2*r,'rgba(118,255,252,.43)','rgba(27,226,212,.14)','rgba(40,166,255,.48)')
     dot(v.x,v.y,r,fillColor,'#124559',5)
     dot(v.x,v.y,r,null,aqua,2.75)
     if(inside){
       dot(v.x,v.y,r-3,null,'#bcffcd',2)
       for(let j=0;j<3;j++){
         const a=t*2+j*T/3
         star(v.x+(r-4)*cos(a),v.y+(r-4)*sin(a),4,snow)
       }
     }
     const rim=r*arrive-5+shimmer*2
     arc(v.x,v.y,rim,3.43,4.43,snow,3.6)
     arc(v.x,v.y,rim,4.57,4.73,ice,2.8)
     arc(v.x,v.y,rim,.39,1.87,'#83e6ff',2.6)
     for(let j=0;j<5;j++){
       const speed=(u*.67+j/5)%1,x=v.x+sin(j*19+t)*r*.61,y=v.y+r*(.61-speed*1.22)
       bubble(x,y,1.65+hash(j)*2.1)
     }
     at(v.x,v.y-r+10,0,arrive+.2*blast,()=>{
       p([[0,-13],[12,-9],[11,3,9,9,0,14],[-9,9,-11,3,-12,-9]],'#0c5664',ink,2.4)
       p([[0,-10],[9,-7],[8,4,6,7,0,11],[-6,7,-8,4,-9,-7]],inside?'#53dd8b':'#12bbaa',aqua,1.7)
       if(inside)p([[-4,-1],[-1,3],[5,-4]],null,ink,2.6)
       else star(0,0,5,snow)
     })
     if(blast>0)dot(v.x,v.y,r-3,null,transparent(snow,blast),6)
   })
   splash(v.x,v.y,(after-.1)/.71,aqua,23,r*1.48)
 }
 // 气泡还没移动就让水里出现一列气泡和箭羽，第一声过后箭羽跟随气泡前进。
 function bubbleTrail(v,to,r,u,drift){
   const dir=Math.sign(to.y-v.y),d=abs(to.y-v.y)
   if(d<8)return
   fade(env(u,drift.begin-.93,drift.begin-.46,drift.end-.24,drift.end),()=>{
     for(let i=0;i<8;i++){
       const f=(t*1.05+i/8)%1
       const x=v.x+sin(i*12+t*3)*12,y=v.y+dir*(r+(d-r*.5)*f)
       if(abs(y-v.y)>r)bubble(x,y,1.65+hash(i)*2.4)
     }
     for(let i=0;i<2;i++){
       const y=v.y+dir*(r+7+i*10+6*((t*2.3)%1))
       const arrow=[[v.x-8,y],[v.x,y+dir*5],[v.x+8,y]]
       p(arrow,null,ink,5.6);p(arrow,null,aqua,2.6)
     }
   })
 }
 // 静音泡。只在安全圆外铺全屏声爆，两个空洞和实战判定使用同一组坐标。
 function hush(b,a){
   const u=a.age,drift=a.drift,beats=drift?[a.hit,...drift.pulses]:[a.hit],end=beats[beats.length-1]
   const previous=beats.filter(at=>at<=u),count=previous.length,after=count?u-previous[count-1]:-1
   const wind=e(u,count?previous[count-1]:0,beats[count]||end+.17)*(1-e(u,end,end+.27)),blast=pop(after,0,.51)
   fade(env(u,0,.27,end,end+.43),()=>withC(()=>{
     c.beginPath();c.rect(b.cx-181,b.cy-198,362,396)
     for(const v of a.safe){
       c.moveTo(v.x+a.safeR,v.y);c.arc(v.x,v.y,a.safeR,0,-T,true)
     }
     c.clip()
     rect(b.cx-182,b.cy-199,364,398,transparent('#ad2455',.11+.18*wind))
     if(blast>0)rect(b.cx-182,b.cy-199,364,398,transparent('#ffb484',.38*blast))
     for(let j=0;j<5;j++){
       const f=(t*1.25+j*.2)%1,r=24+410*f
       dot(b.x,b.y,r,null,transparent(pink,(1-f)*.26),1+wind*4)
     }
     // 沿井壁攀升的波形随蓄音振幅增加，爆发后散成碎线。
     for(const d of [-1,1])for(let j=-16;j<=16;j++){
       const w=abs(sin(t*7+j*.61)*cos(j*.44-u*4))
       const x=b.cx+d*(175-24*blast),y=b.cy+j*11
       const size=4+(.23+wind+blast*3)*(w*37+5)
       line(x,y,x-d*size,y,'rgba(255,98,140,.65)',5)
       line(x-d*size,y,x-d*(size+4),y,'#ffd594',2.7)
     }
   }))
   const inflate=.97+.07*wind-.08*blast
   fish(b,b,inflate,.04*wind*sin(u*18),1,{inhale:wind,charge:wind,spit:blast,pulse:blast})
   a.safe.forEach((v,i)=>{
     if(drift)bubbleTrail(v,drift.dest[i],a.safeR,u,drift)
     quietBubble(v,a.safeR,u,end,blast,a.cover&&a.inside===i)
     if(drift&&u<end){
       // 护盾下方是尚未落下的声爆数，每次打在泡壁上熄灭一颗。
       for(let j=0;j<beats.length;j++){
         const x=v.x+(j-1)*11,y=v.y+a.safeR-9
         dot(x,y,4,j<count?ink:'#ff7944',ink,1.3)
         if(j>=count)dot(x-.5,y-.7,j===count?2.6:1.4,snow)
       }
     }
   })
   splash(b.x,b.y,after/.64,pink,36,173)
   gills(b)
 }
 function soundMark(origin,L,age){
   glow(origin.x,origin.y,54,purple,.55)
   for(let j=-3;j<=3;j++){
     const h=(14-abs(j)*2.94)*(.6+.38*sin(t*12+j*4))
     line(origin.x+j*4,origin.y-h,origin.x+j*4,origin.y+h,pink,2.3)
   }
   for(const d of [1,-1])for(let i=0;i<2;i++){
     const a=d<0?PI:0,r=20+i*7+5*sin(t*6)
     arc(origin.x,origin.y,r,a-.61,a+.61,purple,1.7)
   }
   fade(1-q(age,0,.74),()=>{
     const tip=lerp(origin,L,e(age,0,.64))
     for(let j=0;j<10;j++){
       const m=lerp(tip,origin,j*.055)
       dot(m.x+sin(j*6.8+t*15)*3,m.y,3.5-j*.29,j<4?snow:purple)
     }
   })
 }
 // 合围时把三个圆的重合边缘裁掉。外沿标记全部危险区域，避开内侧的重复警示。
 function outline(v,r,targets){
   const from=-PI/2,to=from+T
   let curves=[[from,to]]
   if(!targets)return curves
   for(const m of targets){
     if(v===m)continue
     const x=m.x-v.x,y=m.y-v.y,d=hypot(x,y)
     if(d>=r*2)continue
     const h=Math.acos(d/(2*r)),a=atan2(y,x)
     for(let j=-1;j<=1;j++){
       const lo=a+j*T-h,hi=a+j*T+h
       if(lo>=to||hi<=from)continue
       const parts=[]
       for(const [l,u] of curves){
         if(l<lo)parts.push([l,Math.min(u,lo)])
         if(hi<u)parts.push([Math.max(l,hi),u])
       }
       curves=parts
     }
   }
   return curves
 }
 function biteBorder(v,r,f,targets){
   for(const [lo,hi] of outline(v,r,targets)){
     // 一整圈固定从 0 起笔，避免部分画布对负起点的圆弧归一化为零长度。
     const start=hi-lo>=T?0:lo,end=hi-lo>=T?T:hi
     arc(v.x,v.y,r,start,end,'rgba(64,29,41,.7)',4.1)
     arc(v.x,v.y,r,start,end,'#ff784c',2.25)
     if(lo<T*f-PI/2)arc(v.x,v.y,r,lo,Math.min(hi,T*f-PI/2),'#ffdb77',2.5)
   }
 }
 // 外环是实际咬合边界，齿列和亮弧只表示还剩多久。最后一帧保留整条边界。
 function jaws(v,r,f,front,targets,lamp){
   if(!front){
     dot(v.x,v.y,r,'rgba(255,78,34,.17)')
     return
   }
   biteBorder(v,r,f,targets)
   for(let d of [-1,1])for(let j=-2;j<=2;j++){
     const x=v.x+j*r*.275,y=v.y+d*r*(.90-.28*f-.084*abs(j))
     if(targets&&targets.some(m=>m!==v&&hypot(m.x-x,m.y-y)<r+5))continue
     if(lamp&&hypot(lamp.x-x,lamp.y-y+d*5)<22)continue
     p([[x-5.4,y],[x,y-d*11],[x+5.4,y]],'#ffcf91','#fe6b42',1.35)
   }
 }
 function chomp(v,u){
   const hit=pop(u,0,.42)
   if(hit<=0)return
   splash(v.x,v.y,u/.42,ice,23,86)
   fade(hit,()=>{for(const d of [-1,1]){
     const x=v.x,y=v.y+d*7
     line(x-30,y,x+30,y,ice,2.5);flare(x,y,42,snow,hit)
   }})
 }
 // 真身不离开第一次咬合的落点。第二声来自脚下投影，只有外圈牙印内会受伤。
 function echoBite(b,v,u){
   const after=u-v.at
   if(after>.56)return
   const d=q(u,v.show,v.at),r=v.r
   fade(env(u,v.show,v.show+.15,v.at,v.at+.22),()=>{
     if(after<0){
       for(let i=1;i<16;i++){
         const f=i/16,tip=lerp(b,v,f)
         if(hypot(tip.x-v.x,tip.y-v.y)>r+7)dot(tip.x,tip.y+7*sin(PI*f),1.3+1.1*sin(i+t*9),purple)
       }
       jaws(v,r,d,false)
     }
     dot(v.x,v.y,r-4,'rgba(30,10,76,.64)')
     for(let i=0;i<3;i++){
       const phase=(u*1.66+i/3)%1
       dot(v.x,v.y,r*(.5+.48*phase),null,transparent(purple,1-phase),2.6)
     }
     const k=.4+.24*e(d,0,.92)
     at(v.x,v.y+4,0,k,()=>drawEcho(c,{t,phase:3,shadow:true,ambush:true,inhale:e(d,.06,.81),spit:e(d,.9,1)}))
   })
   if(after<0)jaws(v,r,d,true)
   chomp(v,after)
   splash(v.x,v.y,after/.55,purple,27,r*1.63)
 }
 function hunt(b,a){
   const u=a.age,L=pt(b.x,b.y-52),dark=env(u,0,.55,3.71,5.03)
   const hit=pop(u,4.75,.44),v=a.target,progress=e(u,3.3,4.75)
   fade(.75*dark,()=>rect(b.cx-180,b.cy-197,360,394,'#01061a'))
   if(u<.55)fish(b,b,1,0,1-dark)
   if(u<3.52)fish(b,b,1,0,dark*(1-e(u,3.3,3.52)),{stealth:true})
   if(a.mark)fade(1-e(u,4.52,4.75),()=>soundMark(a.mark,L,u-a.markAt))
   if(!v||u<3.3)return
   if(u<4.75)jaws(v,60,progress,false)
   const rise=e(u,3.86,4.33),bite=e(u,4.3,4.75)
   glow(b.x,b.y,109,purple,.64*env(u,3.79,4.3,4.93,5.59))
   if(u>4.3&&u<5.05)wake(a.launch,v,q(u,4.3,5.05),purple,57)
   fish(b,b,.91+rise*.09,.11*(1-bite),rise,{inhale:env(u,3.95,4.46,4.66,4.80),spit:hit,pulse:hit})
   if(u<4.75)jaws(v,60,progress,true)
   chomp(v,u-4.75)
   if(a.echo)echoBite(b,a.echo,u)
   gills(b)
 }
 // 灯芯的三格提示不遮挡星形。几何中心严格跟随 a.lamp，破灯后立刻撤去预警。
 function indicator(b,a,scale){
   const {x,y}=a.lamp,r=17*scale+4
   const side=y-r-14<b.cy-191?(x<b.cx?1:-1):0
   for(let i=0;i<3;i++){
     const u=x+(i-1)*11+side*(r+17),v=y-(side?0:r+8),on=i>=a.hits
     if(on)glow(u,v,9,gold,.52)
     line(u-2.6,v,u+2.6,v,ink,8)
     line(u-2.6,v,u+2.6,v,on?'#ffc53c':'#486478',4.7)
     if(on)line(u-2.3,v-1,u+.2,v-1,snow,1.45)
   }
 }
 function trio(b,a){
   const u=a.age,broken=a.broken!=null,after=u-(broken?a.broken:4.37)
   const bitten=!broken&&after>=0,show=!broken&&a.targets&&u>=1.95&&!bitten
   const close=e(u,1.95,4.37)*(1-e(after,0,broken?.84:.17))
   const daze=broken?env(after,0,.12,1.32,1.6):0,spit=pop(after,0,.4)
   const scale=a.scale/.229,ghost=e(u,.38,1.16)*(1-e(after,0,broken?.24:.5))
   const f=e(u,1.95,4.37),lamp=a.lamp
   if(show)for(const v of a.targets)jaws(v,53,f,false)
   for(let j=0;j<3;j++){
     if(j===a.real)continue
     const pos=a.fish[j],beam=pt(pos.x,pos.y-65*scale),pulse=pop(u,2.11+j*.19,.48)
     if(ghost>0){
       if(!broken&&!bitten)fade(ghost*.45,()=>{
         for(let i=1;i<9;i++){
           const p=lerp(beam,lamp,i/9)
           dot(p.x,p.y+sin(i*PI/9)*13,1.35,purple)
         }
       })
       glow(pos.x,pos.y,82,purple,ghost*.48)
       fish(b,pos,scale,.05*sin(t*3+j),ghost*.8,{decoy:true,inhale:close,charge:close,pulse,hurt:0,lamp:{x:0,y:-65}})
       if(!broken&&pulse>0){
         glow(beam.x,beam.y,31,purple,.65*pulse)
         dot(beam.x,beam.y,8+12*(1-pulse),null,transparent('#dab1ff',pulse),1.6)
       }
     }
     if(after>=0)splash(pos.x,pos.y,after/.63,purple,24,96)
   }
   const pulse=pop(u,2.49,.48)
   glow(b.x,b.y,119,'#fc4579',.27)
   const local=broken?null:{x:(lamp.x-b.x)/scale,y:(lamp.y-b.y)/scale}
   fish(b,b,scale,broken?.15*sin(t*3)*daze:0,1,{charge:close,out:broken,pulse,inhale:close,spit,lamp:local})
   if(show)for(const v of a.targets)jaws(v,53,f,true,a.targets,lamp)
   if(!broken&&!bitten){
     flare(lamp.x,lamp.y,47,gold,pulse)
     if(u>=1.2)indicator(b,a,scale)
   }else if(broken){
     if(lamp){
       splash(lamp.x,lamp.y,after/.76,gold,37,105)
       flare(lamp.x,lamp.y,87,gold,spit)
     }
     stars(b,69*scale,daze)
     gills(b,scale)
   }else for(const v of a.targets)chomp(v,after)
 }
 function boss(b,clock){
   t=Number.isFinite(b.clock)?b.clock:(clock||0)
   c.save();c.lineCap=c.lineJoin='round'
   const a=b.state==='fight'?b.cast:null
   if(a){
     c.beginPath();c.rect(b.cx-189,b.cy-207,378,414);c.clip()
     switch(a.move){
       case 'rush':rush(b,a);break
       case 'slam':slam(b,a);break
       case 'swing':swing(b,a);break
       case 'snare':snare(b,a);break
       case 'haul':haul(b,a);break
       case 'breath':breath(b,a);break
       case 'sonar':sonar(b,a);break
       case 'snap':snap(b,a);break
       case 'hush':hush(b,a);break
       case 'hunt':hunt(b,a);break
       case 'trio':trio(b,a);break
     }
   }else{
     if(b.state==='dying'){
       const f=b.progress
       splash(b.x,b.y,f,b.big?ice:gold,38,119)
       for(let i=0;i<14;i++){
         const a=i*T/14,r=29+48*f
         bubble(b.x+cos(a)*r,b.y+sin(a)*r-f*68,1+3*(i%3))
       }
       c.globalAlpha*=cl(1-f*1.32)
       c.translate(b.x,b.y);c.rotate(f*.74);c.scale(1-.56*f,1-.56*f);c.translate(-b.x,-b.y)
     }else if(b.state==='shift'){
       const f=b.progress,k=b.phase===3?gold:b.big?purple:hot
       fade(1-f,()=>dot(b.x,b.y,b.r+59*f,null,k,3))
       splash(b.x,b.y,f,k,27,126)
     }
     if(b.big)fish(b,b,1,.021*sin(t*2.8),1)
     else reel(b)
   }
   c.restore()
 }
 return {floor,boss}
}
