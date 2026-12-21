'use strict'
function createReef(c){
 const tau=Math.PI*2
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function box(x,y,w,h,r,k,s,l=1){
  c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
  c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
  c.fillStyle=k;c.fill();if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}
 }
 function line(x,y,a,b,k,w){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()}
 function dot(x,y,r,f,k,w=1){c.beginPath();c.arc(x,y,r,0,tau);if(f){c.fillStyle=f;c.fill()}if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}}
 function grad(x,y,w,h,colors){
   const z=c.createLinearGradient(x,y,x+w,y+h);colors.forEach((k,i)=>z.addColorStop(i/(colors.length-1),k));return z
 }
 const rand=v=>{const x=Math.sin(v*269.5+67.3)*43758.55;return x-Math.floor(x)}
 function coral(x,y,side,n){
   for(let i=0;i<6;i++){
     const dx=side*(rand(n+i)*21-4),dy=-12-rand(n+i*4)*32,col=i%2?'#ed7b3e':'#c45136'
     line(x,y,x+dx,y+dy,col,4.5);line(x+dx*.6,y+dy*.6,x+dx-6*side,y+dy*.8,col,3)
     dot(x+dx,y+dy,2.5,'#ffbf74')
   }
   for(let i=0;i<4;i++)dot(x+side*(3+i*4),y+Math.sin(n+i)*3,4+rand(n-i)*4,i%2?'#1d596a':'#0e435a','#287586')
 }
 function floor(top,h,t,section){
   c.save()
   const colors=[['#0b3e51','#206d74','#227b80','#144d65'],['#153951','#205973','#156678','#11485d'],['#153c59','#186b72','#227f78','#185569']][section]
   rect(0,top,390,h,grad(0,0,390,0,colors))
   for(let j=Math.floor(top/50)-1;j<=Math.ceil((top+h)/50);j++){
     const y=j*50
     for(let i=0;i<7;i++){
       const x=20+i*50,n=rand(j*8+i)
       rect(x,y,49,49,'rgba(98,223,193,'+(.03+n*.143)+')')
       rect(x+1,y+1,48,1,'rgba(180,255,242,.20)');rect(x+1,y+2,1,46,'rgba(177,246,236,.10)')
       rect(x,y+48,50,2,'rgba(4,31,48,.23)');rect(x+48,y,2,50,'rgba(7,39,49,.16)')
       if(n>.64){dot(x+41,y+7,1.6,'#205b65');dot(x+41,y+6,1,'#7ac1bb');rect(x+6,y+43,9,1,'#296369')}
       if(n<.27){const u=x+6+rand(j+i)*15;line(u,y,u+6,y+10,'rgba(3,35,56,.23)',1.3);line(u+6,y+10,u+3,y+16,'rgba(3,35,56,.19)',1.3)}
       if(n>.89&&i!==3){dot(x+24,y+24,16,'#0f4859','#5daba8',2);dot(x+24,y+24,12,'#063746','#255d70');for(let v=-8;v<=8;v+=4)line(x+16,y+24+v,x+32,y+24+v,'#347582',2.2)}
     }
     for(const x of [37,353]){rect(x-2,y+6,4,24,'rgba(253,209,111,.60)');rect(x-2,y+33,4,3,'rgba(253,209,111,.32)')}
     for(let side=0;side<2;side++){
       const x=side?370:0
       rect(x,y,20,50,'#082c41')
       box(x+1,y+1,18,48,3,'#214758','#57858a',1.5)
       rect(x+5,y,10,50,grad(x+5,0,10,0,['#213e58','#9ebeb1','#36707d','#133145']))
       box(x+1,y+14,18,11,3,'#20415a','#081e32',1);rect(x+2,y+15,16,2,'#9cb1a2')
       if((j+side*3)%5===0){rect(x+3,y+17,14,3,'#ffe282');coral(x+8,y+52,side?-1:1,j+side)}
       if((j+side)%4===0){box(x+(side?-4:0),y+27,24,18,4,'#324b51','#0b2937',1);rect(x+1,y+30,17,7,'#bf7338');rect(x+2,y+31,15,2,'#f1b056')}
     }
   }
   // 水下光束及折射，随镜头和潮汐缓慢移动。
   const light=grad(0,0,390,0,['rgba(11,49,68,.45)','rgba(95,242,208,.025)','rgba(15,67,89,.07)','rgba(4,26,48,.50)'])
   rect(0,top,390,h,light)
   for(let j=-1;j<6;j++){
     const x=j*123+Math.sin(t*.6+j)*19
     c.beginPath();c.moveTo(x,top);c.lineTo(x+44+j*2,top);c.lineTo(x-193,top+h*.95);c.lineTo(x-252,top+h*.95);c.closePath()
     c.fillStyle=grad(0,top,0,h,['rgba(162,255,224,.15)','rgba(102,245,247,0)']);c.fill()
   }
   for(let j=Math.floor(top/92);j<=(top+h)/92;j++){
     const y=j*92+Math.cos(j+t*.44)*9
     for(let i=0;i<3;i++){
       const x=114*i+rand(j*4+i)*57+16
       c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+14,y+14*Math.sin(t*.72+i+j),x+35,y-9);c.quadraticCurveTo(x+48,y-12,x+52,y+10)
       c.strokeStyle='rgba(151,255,235,.12)';c.lineWidth=1.7;c.stroke()
     }
   }
   c.restore()
 }
 function crate(x,y,w,h,kind){
   c.save();box(x+4,y+8,w+3,h+5,8,'rgba(0,26,41,.38)')
   box(x,y,w,h,6,'#102e40','#082339',2)
   if(kind==='pipe'){
     box(x+1,y+1,w-2,h-6,5,'#203d4d','#5e8895',1.4)
     for(const p of [.28,.64]){
       const yy=y+h*p
       box(x+2,yy-9,w-4,20,5,grad(0,yy-9,0,20,['#572f26','#fd9a43','#ba5728','#5e3927']),'#042338',1.3)
       for(let j=x+14;j<x+w-8;j+=42){box(j-5,yy-12,10,25,2,'#214055','#082f45');rect(j-4,yy-10,8,4,'#58879b');dot(j,yy+1,2,'#abc0bc')}
     }
     rect(x+5,y+h-5,w-10,2,'#32606f')
   }else{
     const n=Math.max(1,Math.round(w/75)),u=w/n
     for(let i=0;i<n;i++){
       const xx=x+i*u,m=(Math.round(x+y)+i)%3,col=m?'#377186':'#b85c37',edge=m?'#7bb1ac':'#f39757',dim=m?'#133e54':'#713b2c'
       box(xx+1,y+1,u-2,h-4,4,dim,'#061f34',1.3)
       box(xx+3,y+3,u-6,h-13,3,col,edge,1.7)
       for(let z=10;z<u-9;z+=8){rect(xx+z,y+7,4,h-22,dim);rect(xx+z+4,y+8,1,h-23,edge)}
       for(let a of [xx+6,xx+u-11]){
         rect(a,y+3,5,h-9,dim);rect(a+1,y+4,2,h-12,edge)
         for(let b of [y+6,y+h-13])dot(a+2,b,2,'#bccebe','#173445')
       }
       const px=xx+u/2,py=y+h/2-3
       if(i%2===0&&u>43){box(px-14,py-10,28,20,2,'#0b3442');rect(px-11,py-7,22,14,'#e5d9b8');line(px-10,py-6,px,py+1,dim,2);line(px,py+1,px+10,py-6,dim,2)}
     }
   }
   c.restore()
 }
 function net(x,y,w,h){
   rect(x,y-4,w,h+8,'rgba(100,42,15,.57)')
   for(let i=0;i<w-11;i+=10){line(x+i,y-2,x+i+12,y+14,'#fbad4d',1.6);line(x+i,y+14,x+i+12,y-2,'#ffdc72',1.5)}
   for(let d of [-2,h+2])line(x,y+d,x+w,y+d,'#fa923a',2)
   dot(x+w/2,y+5,13,'#713515','#ffce73',2)
   for(let j=0;j<2;j++){line(x+w/2-6,y+5+j*5,x+w/2,y+j*5-1,'#fff6be',2);line(x+w/2,y+j*5-1,x+w/2+6,y+5+j*5,'#fff6be',2)}
 }
 function gate(x,y,t){
   const pulse=Math.sin(t*3)*2
   box(x-59,y-46,118,92,15,'#172f3e','#a1c1b4',3)
   for(let i of [-1,1])for(let j of [-1,1])box(x+48*i-4,y+23*j-8,8,16,3,'#64ffc2')
   dot(x,y,45,'#0b454c','#4cb6a3',4);dot(x,y,35+pulse,'#126559','#73ffca',3)
   for(let i=-1;i<2;i++){line(x-14,y+12*i+4,x,y+12*i-4,'#9effb4',6);line(x,y+12*i-4,x+14,y+12*i+4,'#9effb4',6)}
 }
 return {floor,crate,net,gate}
}
module.exports=createReef