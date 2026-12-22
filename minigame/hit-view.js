'use strict'
// 所有动画由游戏帧驱动，暂停时冻结。不移动准星、碰撞体或镜头。
module.exports=function createHitView(c,s,{line,ring,box,gradient}){
 const mint='#74ffdf',cream='#fff8dc',gold='#ffd062',navy='#041d31',tau=2*Math.PI
 function facet(points,fill,edge,w=1){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.closePath();c.fillStyle=fill;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function seal(x,y,example){
   const intact=example??s.cleanRun(),breaking=example===undefined&&s.breakTime>0,q=1-s.breakTime/.6
   c.save();c.translate(x,y)
   box(-17,-18,34,36,10,'rgba(3,26,43,.84)',intact?'#458f8d':'#39546b')
   if(intact){
     // 金边搪瓷盾，下半部留出信封尖角。
     facet([-12,-9,0,-13,12,-9,11,3,7,9,0,14,-7,9,-11,3],gradient(-12,26,'#37d7b1','#0b5874'),gold,1.6)
     facet([-9,-7,0,-10,9,-7,8,2,5,7,0,10,-5,7,-8,2],'#074563','#87fae3',.9)
     box(-6.4,-4,12.8,9,1.4,cream)
     for(const sign of [-1,1])line(sign*6,-3.3,0,1,'#bb6528',1.2)
     line(-10,-8,-3,-10.5,'#fffbe3',1.5)
   }else{
     facet([-12,-8,-1,-12,-4,-1,0,0,-4,10,-10,4],'#35536a','#829cac',1.2)
     facet([3,-11,12,-8,11,3,6,9,-1,13,4,-1,0,-2],'#28425b','#7893a6',1.2)
     const seam=breaking?'#ffbc78':'#a6bdca'
     line(1,-11,-2,-1,seam,1.5);line(-2,-1,2,0,seam,1.5);line(2,0,-3,11,seam,1.5)
   }
   if(breaking){
     c.globalAlpha=Math.min(1,(1-q)*1.8)
     ring(0,0,10+21*q,q<.12?'#ffedc7':null,'#ffd584',2.6*(1-q))
     for(let i=0;i<9;i++){
       const a=tau*i/9-.35,d=9+(i%2?21:29)*(1-(1-q)**3)
       c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d+31*q*q)
       c.rotate(a+q*4)
       facet([-2,-3,3,0,-1,4,-3,1],i%2?gold:mint,cream,.8)
       c.restore()
     }
   }
   c.restore()
 }
 function spark(f,q){
   c.save();c.translate(f.x,f.y);c.rotate(f.a)
   const r=f.size,t=Math.sqrt(q)
   for(let j=0;j<(f.crit?7:4);j++){
     const angle=j*2.4+.57,u=Math.cos(angle),v=Math.sin(angle)
     const d=r*(.7+t*(j%2?.94:.57))
     line(u*d*t,v*d*t,u*d,v*d,f.color,2.5*(1-q)+.4)
     line(u*d*.76,v*d*.76,u*d,v*d,cream,1)
   }
   c.scale(r*(1-q),r*(1-q))
   facet([-1.3,0,-.23,-.22,0,-.95,.22,-.2,1.2,0,.22,.18,0,.95,-.24,.22],cream,f.color,.13)
   c.restore()
 }
 function number(text,x,y,size,color,edge){
   c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.lineWidth=3;c.strokeStyle=edge;c.strokeText(text,x,y)
   c.fillStyle=color;c.fillText(text,x,y)
 }
 function numbers(left,width,ceiling){
   c.save()
   for(const n of s.hitNumbers){
     const q=1-n.life/n.max,w=n.value>=100?28:23
     const x=Math.max(left+w,Math.min(left+width-w,n.x))
     const y=Math.max(ceiling+14,n.y-25*Math.sqrt(q)-(n.older?9:0))
     if(n.older&&y<=ceiling+14)continue
     const mag=1+.24*Math.sin(Math.min(1,q*4)*Math.PI)
     c.globalAlpha=Math.min(1,n.life*6)
     number(n.value+(n.crit?'!':''),x,y,(n.crit?19:14)*mag,n.crit?'#ffdd59':'#f4ffff',n.crit?'#853319':navy)
   }
   c.restore()
 }
 function leak(f,q){
   const x=f.x,y=f.y
   for(let j=0;j<5;j++){
     const side=j%2?1:-1,v=6+(j%3)*6
     ring(x+side*(15+v*q),y-7-(36+3*j)*q,1.7+j%3,null,'#fbe5d2',1.25)
   }
   number('−'+f.amount+'%',x,y-31-29*q,15,'#ffc2a7','#672533')
 }
 function guard(p){
   if(!p.inv||p.shield)return
   c.save();c.translate(p.x,p.y)
   const a=Math.min(1,p.inv/1.2)*tau,k=s.knock/.27
   c.globalAlpha*=Math.min(1,p.inv*7)
   ring(0,0,23,'rgba(118,218,255,.15)','#144668',1.3)
   c.beginPath();c.arc(0,0,24,-tau/4,a-tau/4)
   c.strokeStyle=k>.36?'#ffce99':'#a0f1ff';c.lineWidth=2.35;c.stroke()
   ring(24*Math.sin(a),-24*Math.cos(a),2.25,cream)
   if(k>0){
     c.globalAlpha*=k
     for(let j=0;j<7;j++){
       const b=j*tau/7,r=24+13*(1-k),u=Math.cos(b),v=Math.sin(b)
       line(u*r,v*r,u*(r+7*k),v*(r+7*k),j%2?cream:'#ff8972',2)
     }
   }
   c.restore()
 }
 return {seal,spark,numbers,leak,guard}
}
