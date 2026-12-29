'use strict'
// 阿驰的打捞姿势。所有坐标都相对邮包中心，夹垫只接触包盖两侧。
// 头盔、肩、髋与肢体连续插值，袖子和裤腿均画到躯干内部。
const headRing=require('./achi-ring')
const fin=require('./achi-fin')
const packHalf=30,catchY=-16
function clamp(n){return Math.min(1,Math.max(0,n))}
function pin(grip){return {x:packHalf-1.8*grip,y:catchY+1.8*grip}}
function draw(c,heldGun,p,side,weapon,t){
 const {roll:q,bend:b,kick:k,swing:u,grip,release,drift,settle}=p
 const mix=(a,z,v=q)=>a+(z-a)*v
 const black='#140d20',suit='#ff7109',white='#fffbd9',gold='#ffbf0e',navy='#081844'
 const {sin,cos,PI}=Math
 c.save();c.lineCap=c.lineJoin='round'
 function paint(f,s,w){
   if(f){c.fillStyle=f;c.fill()}
   if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
 }
 function oval(x,y,rx,ry,f,s,w=2,a=0){
   c.save();c.translate(x,y);c.rotate(a)
   c.beginPath();c.save();c.scale(rx,ry);c.arc(0,0,1,0,PI*2);c.restore()
   paint(f,s,w);c.restore()
 }
 function panel(x,y,w,h,r,f,s,lw=2){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
   c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
   c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y)
   c.closePath();paint(f,s,lw)
 }
 function curve(a,b,x,y,u,v,color,w){
   c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(x,y,u,v);paint(null,color,w)
 }
 function bar(x,y,u,v,color,w){curve(x,y,(x+u)/2,(y+v)/2,u,v,color,w)}
 function grad(top,bottom,...stops){
   const g=c.createLinearGradient(0,top,0,bottom)
   stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
 }
 function stud(x,y,r){
   oval(x,y,r,r,'#df7702',black,r*.42)
   oval(x,y-r*.2,r*.88,r*.76,'#ffcc1e')
   oval(x-r*.22,y-r*.47,r*.52,r*.31,white)
 }
 const fall=q*(8+settle*4+12*b+2*u)
 const hips=[mix(-2,20+3*u),fall+q*5]
 const shoulder=[mix(-13,-12+u*2),fall+q*1.5]
 // 一笔弧线画完整根裤腿，鞋口与裤脚重叠。两脚在水中先向后飘，再随起吊向下收。
 function leg(near){
   const s=near?1:-1
   const x=hips[0]+q*(near?-1:3),y=hips[1]+mix(s*12,near?6:-6)
   const a=mix(.195*s,(near?.54:-.30)+b*.47+u*.24+drift*(near?.16:-.12)+s*k*.24)
   const l=mix(18+2*s*sin(4*t),near?26:28)
   const tipX=x+l*cos(a),tipY=y+l*sin(a)
   const w=mix(16,near?26:24)
   for(const [color,width] of [[black,w+4.6],[near?'#dd4103':'#bc360b',w-1.4],[near?suit:'#eb6103',w-5.8]]){
     curve(x,y,x+l*.48*cos(a-.24),y+l*.48*sin(a-.24),tipX,tipY,color,width)
   }
   const flex=.5*drift+s*.46*k+.12*u
   fin(c,tipX,tipY,a-PI/2+q*(.22+.17*flex),mix(.67,near?1:.92),flex,!near)
 }
 function arm(near){
   const s=near?1:-1
   const x=shoulder[0]+mix(0,near?10:-11),y=shoulder[1]+mix(21*s,near?6:12)
   const sweep=release*(1-q)
   const a=mix(s*(PI-.08-.84*sweep),(near?1.28:1.68)+.18*u+s*(.26*drift+.11*k)+b*.16)
   const length=mix(30,near?28:39)
   const joint=a+(near?.29:-.21)*q
   const dx=x+length*(.54*cos(a)+.46*cos(joint)),dy=y+length*(.54*sin(a)+.46*sin(joint))
   const cx=x+length*.6*cos(a),cy=y+length*.6*sin(a)
   const w=mix(17,near?25:23)
   for(const [color,width] of [[black,w+6],[near?'#e34704':'#b52e05',w],[near?'#ff7708':'#e45c07',w-4]]){
     curve(x,y,cx,cy,dx,dy,color,width)
   }
   if(near)curve(x+5,y+2,cx+6,cy,dx+5,dy-2,'#ffb632',2.8)
   c.save();c.translate(dx,dy);c.rotate(joint+.06*drift);c.scale(.7+.3*q,.7+.3*q)
   // 金色腕箍覆盖袖口，手套的拇指只勾一段弧线。
   panel(-8,-14.8,13.5,29.6,5,near?gold:'#da7300',black,3.1)
   bar(-4.5,-9,-4.5,3,near?'#ffed80':'#ffbc1f',3.2)
   oval(11,0,13.9,14.1,near?'#222358':'#13183d',black,3.4)
   oval(8,-1,10.7,11.1,near?'#343878':'#272c5b')
   oval(5,-6,4.9,2.6,near?'#7b86cb':'#525d9d',null,0,-.84)
   curve(3,10,9,13,12,7,black,2.2)
   c.restore()
 }
 leg(false);arm(false);leg(true)
 // 肚子与髋部一起弯曲，头盔和肩带遮住领口。
 c.save();c.translate(0,fall);c.rotate(q*(.035+.11*u))
 oval(0,2,34,27,'#d34504',black,3.8)
 oval(-1,0,33,24,suit)
 curve(13,-18,22,3,14,24,black,11)
 curve(13,-18,22,3,14,24,'#483345',5.8)
 curve(18,-7,20,6,18,11,'#68445b',2)
 c.restore()
 if(release<1){
   c.save();c.translate(-9*2.37,0);c.rotate(-PI/2)
   c.scale(2.37*side,2.37);c.rotate(1.76*release);c.scale(1,1-.7*release)
   c.globalAlpha*=1-release*release
   heldGun(weapon,t,0,0);c.restore()
 }
 // 盔顶与面罩绕同一局部坐标旋转。失去意识后始终是两只薄荷色叉眼。
 c.save()
 c.translate(mix(-33.2,-59+4*b),q*(16+8*settle+17*b+p.nod*3.4))
 c.rotate(q*(-.19-.21*settle-.58*b-.095*p.nod))
 const radius=31.5+14*q
 c.scale(radius/44,radius/44)
 oval(0,0,44,44,grad(-44,38,'#ff9634','#ff6506','#ff5b00','#ed3900'),black,3.7)
 curve(-29,-28,-5,-49,23,-34,'#ffbd6a',2.3)
 oval(-16,-31,9,4,'#fff1bd',null,0,-.56)
 oval(-3,-34,4,2.55,'#ffdc99',null,0,-.42)
 // 侧耳窗与口部的朝向相差九十度。转正时耳窗只露金边，呼吸窗才展开。
 const profile=.34+.18*b+.04*u
 const faceWidth=Math.sqrt(1-profile*profile)
 c.save();c.globalAlpha*=q;c.translate(44-14*profile,1)
 const ear=4+15*profile
 oval(0,0,ear,19.5,grad(-20,17,'#ffed5a',gold,'#ff9903'),black,3)
 c.save();c.scale(profile,1)
 oval(0,0,14.8,15.2,navy,'#8e4700',1.7)
 bar(-14,0,14,0,gold,3);bar(0,-15,0,15,gold,4.1)
 c.restore()
 oval(ear*.41,-13,1.5,3.4,white,null,0,-.3)
 c.restore()
 c.save();c.translate(mix(-22,-28*profile),4*q);c.scale(mix(.29,faceWidth),1)
 oval(0,0,33.6,30.1,grad(-30,28,'#ffdd47','#ffb008','#e87c00'),black,3.1)
 oval(0,-1,31.7,27.9,null,'#ffe994',1.5)
 oval(0,0,26.6,24.4,grad(-23,23,'#173f88','#071841','#093064'),black,2.65)
 oval(-9,-16,8,3.2,'#83aeff',null,0,-.38)
 oval(-17,-10,2,1.4,'#6e95e6')
 c.save();c.globalAlpha*=q
 for(const i of [-1,1]){
   for(const [color,width] of [['#155585',6.6],['#8fffe8',4.1]]){
     for(const d of [-1,1])bar(i*10.5-5,2+5*d,i*10.5+5,2-5*d,color,width)
   }
   stud(i*30,0,1.7);stud(i*21,-19.2,1.6);stud(i*21,19.2,1.6)
 }
 stud(0,-27,1.7)
 c.translate(-2*profile,26)
 oval(0,0,10.9,11.6,gold,black,2.45)
 oval(0,0,8,8.2,black,'#fff599',1.25)
 for(const a of [-2.9,2.9]){
   bar(a,-7.8,a,7.8,gold,1.8);bar(-7.8,a,7.8,a,gold,1.8)
 }
 c.restore();c.restore()
 headRing(c,3-3*q,-40*q,11.65+12*q,q,p.glint)
 c.restore()
 arm(true)
 // 肩带在包后连至袖根，一直贴着潜水服。包盖受夹时只有轻微挤压，不长出提手。
 c.save();c.globalAlpha*=clamp(q*2.4)
 const sy=shoulder[1]+3
 for(const [color,width] of [[black,11.4],['#ab0713',7.5],['#ff2b2e',3.8]]){
   curve(-19,3,-32,sy+3,-9,sy+4,color,width)
   curve(-9,sy+4,9,sy+6,8,9,color,width)
 }
 c.restore()
 c.save();c.translate(0,1.8*grip);c.rotate((q-1)*PI/2)
 c.scale((pin(grip).x/packHalf)*(.83+.17*q),.91+.09*q)
 panel(-30,-25,60,50,10,grad(-25,25,'#ff253a','#d0001b','#960019'),black,3.6)
 panel(-27,-22,54,43,8,'#eb0b21','#980012',1.65)
 // 金色翻盖横跨整个包面。黄色只跟随包体，肩带和衣袖不带肩章。
 curve(-23,-20,0,-26,23,-20,'#ff6471',1.65)
 panel(-16,-8,32,22,3.8,'#ffe8b7',black,2.2)
 for(const i of [-1,1]){
   bar(i*14,12,0,0,'#df8547',1.25)
   bar(i*14.7,-6,0,5,'#702318',1.65)
   stud(i*20,15,3.95)
 }
 oval(0,4,4.6,4.5,'#e7131b','#730813',1.5)
 oval(-.8,3.3,2.4,1.9,'#ff5456')
 c.beginPath();c.moveTo(-29,-10);c.quadraticCurveTo(-30,-20,-20,-20)
 c.lineTo(20,-20);c.quadraticCurveTo(30,-20,29,-10)
 c.quadraticCurveTo(29,-8,27,-8);c.lineTo(-27,-8);c.quadraticCurveTo(-29,-8,-29,-10)
 c.closePath();paint(grad(-20,-8,'#ffec5f','#ffca14','#f59b04'),black,2.55)
 bar(-17,-18,17,-18,'#fff6a4',1.45)
 for(const i of [-1,1])stud(i*20,-14,3.05)
 c.restore()
 c.restore()
}
module.exports={draw,pin}
