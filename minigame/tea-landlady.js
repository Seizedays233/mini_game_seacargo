'use strict'
// 盖婶的战斗、图鉴和创作台共用同一组活动部件。以瓷壶中心为原点，Y 轴向下。
const {sin,cos,PI}=Math,tau=2*PI
const {release,currentCup,smashFlight}=require('./tea-battle')
const {cooled}=require('./tea-fury')
const {lidAway}=require('./tea-stove')
const limit=x=>Math.min(1,Math.max(0,x))
const ease=x=>{x=limit(x);return x*x*(3-2*x)}
function landlady(c,pens){
 const {ink,white,cream,peach,grad,brass,spark,path,arc,oval,dot,line,flower,leaf,lid}=pens
 const red='#f43a29',amber='#ffbc18',clay='#ee8c32'
 const china=()=>grad(-18,21,'#fffef5','#fff3d0','#ffcc79')
 function pair(fn){
   for(const d of [-1,1]){c.save();c.scale(d,1);fn(d);c.restore()}
 }
 function curl(x,y,r,steam){
   c.save();c.translate(x,y);c.scale(r/10,r/10)
   const tone=steam?grad(-8,9,white,'#f9ffff','#98cdfb'):grad(-10,9,'#424368','#26274c','#130e29')
   dot(0,0,10,tone,ink,1.9)
   path([[-6.7,7],[4,13,13,1.5,5,-4.5],[0,-8,-6,-4,-4,1],[-3,3.4,.6,4.2,1,1.3]],null,steam?'#274575':ink,1.95)
   arc(0,0,7.4,3.45,4.59,steam?white:'#676789',1.7)
   c.restore()
 }
 // 壶嘴里租住的小虾先看向玩家，壶水开了就缩回去。
 function shrimp(t,dive){
   if(dive>=1)return
   c.save();c.translate(-51,-36);c.scale(1,1-dive)
   c.rotate(-.07+.09*sin(3*t));c.translate(0,-1.2-.65*sin(4*t))
   for(const d of [-1,1]){
     path([[d,-7],[d*3,-17,d*9,-16,d*8,-11]],null,ink,1.6)
     dot(d*8,-11,1.25,red,ink,.8)
   }
   oval(0,-3.6,6.1,5.1,'#ff7048',ink,1.5)
   for(const d of [-1,1]){
     dot(d*2.7,-6.6,2.7,'#fff4d2',ink,1.1)
     oval(d*2.5+.35,-6,1,1.67,ink,null)
     oval(d*4.6,.2,2.8,1.6,red,ink,1.2,.2*d)
   }
   dot(0,-2.3,.9,ink);c.restore()
 }
 function vapor(x,y,k,d,t){
   c.save();c.translate(x,y);c.scale(d*k,k);c.rotate(.07*sin(6*t))
   const edge=[[0,0],[7,-11,17,-3,16,-14],[16,-26,32,-25,34,-17],[45,-15,41,-1,32,-2],[25,8,19,-4,12,1],[7,4,1,4,0,0]]
   path(edge,grad(-21,4,'#fffef4','#f7ffff','#acdfff'),ink,2.1)
   path([[33,-3],[37,-10,29,-17,25,-11],[21,-6,28,-4,28,-8]],null,ink,1.9)
   path([[20,-15],[22,-21,29,-20]],null,white,2.4)
   c.restore()
 }
 function shell(t,heat,anger,pre,kick,b,die){
   const action=b.cast?.move,age=b.cast?.age||0
   const steam=action==='ice'&&!cooled(b)?ease(age/1.9):0
   const lift=heat*(5+anger*2+1.3*sin(16*t))+3*pre+steam*(6+4*sin(35*t))
   c.save()
   c.rotate(-.035+.03*sin(2.5*t)-.04*pre+.04*kick)
   const porcelain=grad(-43,8,white,'#fff5d8','#ffd688','#df8243')
   for(const [col,w] of [[ink,16],[porcelain,11],['#ffbd5b',3]]){
     path([[32,-25],[55,-54,75,-18,47,1],[43,4,43,9,39,11]],null,col,w)
   }
   path([[-28,-12],[-50,-15,-33,-33,-43,-37],[-47,-41,-58,-39,-60,-36],[-55,-24,-67,-6,-44,4],[-38,10,-35,6,-28,-12]],porcelain,ink,2.6)
   path([[-53,-31],[-50,-24,-57,-15,-48,-9]],null,white,2.4)
   oval(-51,-36,7.2,2.4,ink,white,1.4)
   oval(-51,-35,4.4,1.1,heat>.6?peach:'#943439',null)
   path([[-44,9],[-48,-23,-31,-42,-1,-42],[27,-43,51,-18,44,10],[20,29,-23,28,-44,9]],porcelain,ink,2.7)
   path([[-41,-5],[-37,-27,-19,-35,0,-35]],null,'#fffefa',3)
   oval(0,-38,21,5.4,'#6e1931',ink,2.4)
   arc(0,-37,19,.08,PI-.08,amber,2.2)
   for(const d of [-1,1]){
     path([[6*d,-25],[d*19,-19,d*23,-26,d*38,-10]],null,'#779632',1.35)
     leaf(14*d,-26,d*.47,.88);leaf(21*d,-20,-d*.53,.73)
     flower(29*d,-16,.67);leaf(37*d,-9,d*.77,.66)
   }
   flower(0,-25,1.03)
   oval(0,9,44.5,19,'#58213b',ink,2.6)
   path([[-44,9],[-35,-14,35,-14,44,9]],null,ink,6)
   path([[-44,9],[-35,-14,35,-14,44,9]],null,amber,2.85)
   if(heat>.01){
     for(const d of [-1,1])vapor(12*d,-38,heat*(.75+anger*.24+.05*sin(5*t+d)),d,t)
   }
   if(!lidAway(b))lid(0,-43-lift+die*3,.025*sin(4*t)+heat*.095*sin(t*16),.91)
   else{
     const pressure=limit((age-.23)*4)*(1-limit((age-b.cast.span+.55)*4))
     oval(0,-38,17,3.5,'#ba5326',ink,1.3)
     for(let i=0;i<4;i++){
       const u=(t*1.8+i*.25)%1
       dot(i*6-10+sin(i+t*7)*4,-39-19*u,pressure*(1.1+sin(PI*u)*1.6),'#d2ffff')
     }
   }
   if(action!=='waiter')shrimp(t,limit(heat*2+pre*.4+die*3))
   c.restore()
 }
 function feet(t,angry,pre,die){
   const color=angry?['#ff643e','#c3214a','#6b1547']:['#ddf344','#91b314','#596917']
   oval(0,28,29,17,grad(19,46,'#8d2737','#450f29'),ink,2.3)
   arc(0,13,26,.98,2.16,'#fb845c',2)
   pair(d=>{
     for(let j=2;j>=0;j--){
       c.save();c.translate(15+j*10,31-j*3)
       c.rotate(.13*sin(t*6+d+j)+die*.61-.19*pre)
       path([[-5,-3],[1,-10,16,-4,16,20],[10,14,0,10,-5,-3]],grad(0,18,...color),ink,2.3)
       path([[1,0],[6,1,10,7]],null,angry?'#ff936e':'#ecf958',1.7);c.restore()
     }
   })
 }
 function scarf(t,loose){
   c.save();c.translate(44*loose,-66*loose);c.rotate(1.53*loose);c.globalAlpha*=1-ease((loose-.58)/.42)
   path([[-32,3],[-31,-22,16,-29,32,-5],[31,3],[21,-5,-11,-13,-32,3]],grad(-19,3,'#ff6633','#fa2e1e','#981438'),ink,2.4)
   path([[-26,-7],[-20,-15,0,-20,17,-12]],null,'#ff9768',1.8)
   for(const [x,y] of [[-21,-8],[-9,-14],[4,-13],[16,-10],[24,-7]])oval(x,y,2.5,1.8,cream,null,1,x*.018)
   c.translate(28,-6);c.rotate(.085*sin(5*t))
   for(const a of [-.68,.62]){
     c.save();c.rotate(a)
     path([[-2,0],[-6,-6,-4,-13,2,-15],[7,-7,4,-1,-2,0]],red,ink,2.1)
     dot(1,-9,2,cream);c.restore()
   }
   dot(0,0,4.6,red,ink,1.8);dot(-1,-1,1.7,cream);c.restore()
 }
 function specs(){
   pair(()=>{
     const lens=[[.5,15],[10,15,19,11,25,10],[19,25,9,24,.5,15]]
     path(lens,'#ff4329',ink,1.5)
     path([[4.5,16.2],[11,16,18,13.6,21.7,12.4],[15.5,22,9,20.2,4.5,16.2]],cream,ink,1.1)
     line(13,16.6,15,15.1,white,1.5)
   })
   arc(0,17,3,3.88,5.55,ink,2.5);arc(0,17,3,3.88,5.55,red,1.25)
 }
 function face(t,pre,kick,heat,anger,die,loose){
   const angry=heat>.44
   const color=angry?grad(0,38,'#a8154c','#ee3341','#ff8256'):grad(6,36,'#879f10','#d5ed35','#bed625')
   c.save();c.translate(0,1.55*sin(3*t)+pre*1.5-kick)
   if(!angry){
     curl(-24,7,11);curl(23,6,11)
     scarf(t,loose)
     for(const [x,y,r] of [[-20,1,8],[21,1,8],[-10,-1,9],[10,-2,8],[0,-5,10]])curl(x,y,r)
   }else{
     oval(0,6,27,18,grad(-14,16,'#841441','#b41941','#ed353c'),ink,2.1)
     pair(()=>{
       curl(31,-1,9+anger*2,true);curl(28,9,10,true)
       curl(23,-5,11.5+sin(5*t)+anger*2,true)
       if(anger>.1){
         c.save();c.globalAlpha*=anger
         flower(33,-4,.82);c.restore()
       }
     })
   }
   path([[-28,17],[-26,8,-10,3,0,6],[10,3,26,8,28,17],[34,31,13,38,0,38],[-14,38,-34,31,-28,17]],color,ink,2.4)
   if(angry){
     pair(()=>{
       for(let i=0;i<4;i++){
         const a=.14+i*.23
         dot(23*sin(a),20+22*cos(a),3.45,grad(34,45,'#fffdee','#ffe4da','#a7576a'),ink,1.3)
       }
     })
     c.save();c.translate(0,42);c.rotate(.14*sin(t*5))
     line(0,1,0,9,ink,5);line(0,1,0,9,amber,2.4);line(0,8,3,8,amber,2.6)
     oval(0,0,5.3,3.9,amber,ink,1.6);dot(1.8,0,1.6,ink);dot(-1.8,0,1.6,ink);c.restore()
     const k=1+.12*sin(t*9)+.38*anger
     c.save();c.translate(0,-5);c.scale(k,k)
     for(let j=0;j<4;j++){c.rotate(PI/2);path([[1,4],[1,1,4,1]],null,'#ffd45b',1.6)}
     c.restore()
   }
   pair(d=>{
     if(angry){
       const r=9+anger*1.5+pre*1.2
       oval(16,22,r+2,r,grad(13,32,'#ff5248','#ff9274','#fd6a55'),'#8d113b',1.6)
       oval(18,17,2.6,1.4,'#ffbe97',null,0,.3)
     }else{
       oval(20,23,6,3.3,'#e99833',null,1,-.24)
       for(let j=-1;j<2;j++)line(20+j*2,24,21+j*2,22,'#e56c26',1)
     }
     c.save();c.translate(12,7+(d>0&&!angry?-1.65:0))
     const tone=angry?grad(-13,8,'#ff9741','#f53639','#c21b4b'):grad(-11,10,'#e1f33b','#7ca624')
     oval(0,0,10.95,10.25,tone,ink,2.2)
     const eyelid=[[-10,6],[-4,2,8,-6,13,-6]]
     if(die<.14){
       path([[-10,6],[0,-1,6,-4,10,-5],[12,6,-1,16,-10,6]],angry?'#ffdc29':'#fff6c3',ink,1.55)
       oval(-2,3.3,2.15,3.9,ink,null);dot(-2.6,2.1,.84,white)
       path(eyelid,null,ink,2.35)
       if(!angry)path([[-6,-3],[0,-10,6,-7]],null,ink,1.7)
     }else path([[-7,0],[1,7,8,-1]],null,ink,2.3)
     c.restore()
   })
   if(anger>.52){
     // 沸腾时咬紧牙，和上一轮鼓腮憋气的表情区分开。
     path([[-12,28],[-9,17,9,17,12,28],[11,35,-11,35,-12,28]],white,'#6b1333',1.85)
     path([[-10,27],[-1,24,10,27]],null,'#b05240',.95)
     for(const x of [-6,0,6])line(x,22+Math.abs(x)*.24,x,29.5,'#ad534a',.9)
   }else if(angry){
     path([[-9,25],[-6,24,-4,21,-3,17],[-1,15,0,19],[2,14,4,18],[5,24,8,25,9,25]],null,'#621637',1.8)
   }else{
     specs()
     dot(13,29,1.48,'#281433')
     if(die>.12)path([[-7,30],[-3,26,6,25,10,28]],null,ink,2)
     else{
       path([[-11,24],[-1,27,7,25,13,22],[7,34,-3,37,-11,24]],'#5c1532',ink,1.9)
       path([[-8,26],[1,28,7,25,9,25],[2,30,-4,30,-8,26]],white,null)
       oval(1.6,31,4.2,1.5,'#ff5242',null,1,-.18)
     }
   }
   c.restore()
 }
 function keyring(t,kick){
   c.save();c.translate(51,23);c.rotate(.09*sin(3*t)+.36*kick)
   // 钥匙齿朝外悬在螯下，随挥动滞后摆荡。
   for(const d of [-1,1]){
     c.save();c.rotate(d*.24);c.scale(-d,1)
     path([[-2,5],[2,5],[2,15],[7,15],[7,19],[4,19],[4,21],[7,21],[7,25],[2,25],[2,27],[-2,27]],brass(4,26),ink,1.8)
     line(-.5,10,-.5,22,cream,1.1)
     dot(0,6,5.1,amber,ink,1.8);dot(0,6,2.4,ink)
     c.restore()
   }
   for(const [k,w] of [[ink,5.8],[amber,2.6]])arc(0,-1,7.4,-2.8,3.4,k,w)
   arc(0,-1,7.5,-2.3,-1.2,cream,1.3);c.restore()
 }
 function porcelainClaw(t,wind,slam){
   c.save();c.translate(-47-4*wind,7+sin(3*t)-13*wind+12*slam)
   c.rotate(.17+wind*.42-slam*.33)
   // 花瓷大钳开合，瓷面向外，内侧留两枚橘色咬齿。
   path([[-9,18],[4,29,19,15,12,3],[8,10,3,9,1,3],[-7,3]],grad(2,22,'#ffdc30','#f3540a','#b21e27'),ink,2.3)
   c.rotate(-wind*.48+slam*.25)
   path([[-7,23],[-30,22,-30,-12,-13,-20],[4,-30,25,-19,20,2],[18,11,11,1,9,-3],[4,1],[0,-4],[-4,5],[-7,4],[-9,12],[-4,20]],grad(-19,21,'#ff5a25','#ba1c26','#78122a'),ink,2.4)
   path([[-8,23],[-32,19,-28,-17,-8,-22],[6,-27,23,-13,20,-1],[7,-22,-18,10,-8,23]],china(),ink,2.3)
   path([[-9,19],[-12,10,2,-14,16,-7]],null,clay,3)
   path([[-9,16],[-6,3,6,-11,17,-5]],null,amber,1.6)
   leaf(-2,-16,.28,.84);leaf(-17,1,-1.01,.74);flower(-11,-8,.86)
   arc(-3,-1,19,3.51,4.17,white,2.2)
   c.restore()
 }
 function claws(t,heat,anger,pre,kick,die,b){
   const cup=currentCup(b)
   const follow=cup?.caught?b.cast.age-cup.hitAt+smashFlight:-1
   const move=follow>=0?'toad':b.cast?.move
   const age=follow>=0?follow:b.cast?.age||0
   const hot=heat>.44,smash=move==='toad'||move==='kiln'||move==='tip'||move==='gaiwan'
   const at=smash?age-release[move]:0
   const tossing=move==='sugar'||move==='toad'
   const toss=tossing?ease(age/.13)*(1-ease((age-.13)/.34)):0
   const wind=tossing?toss:smash?ease(1+at/.61)*(1-ease((at+.13)/.13)):pre*.39
   const slam=smash?ease((at+.14)/.14)*(1-ease(at/.38)):kick*.24
   pair(d=>{
     if(!hot&&d<0){c.scale(-1,1);porcelainClaw(t,wind,slam);return}
     c.translate(48+(hot?5*wind-9*slam:-1),18+2*sin(t*3+d)-pre*4+die*5)
     c.rotate((hot?.2:.12)+kick*.16-die*.45)
     if(!hot){
       if(move==='latch'){
         c.translate(0,-15*ease(age/.12)*(1-ease((age-.12)/.33)))
         c.rotate(-.74*ease(age/.24)*(1-ease((age-.24)/.63)))
       }
       path([[-9,-1],[-4,-17,20,-15,17,1],[15,7,10,6,7,3],[10,-2,1,-4,-1,0],[-5,9,8,6,7,12],[-2,18,-15,9,-9,-1]],grad(-12,13,'#eaf849','#9bc721','#56811f'),ink,2.6)
       oval(4,-8,4,1.6,white,null,1,-.11)
     }else{
       const dark=anger>.5?'#811032':'#7f1349'
       c.rotate(.41*wind-.28*slam)
       path([[-4,14],[-10,26,-25,14,-21,-2],[-18,-27,15,-27,20,-7],[24,6,13,18,5,18],[11,13,10,4,5,0],[-1,7],[-7,1],[-11,9],[-5,15]],grad(-19,18,dark,'#eb1c35','#ff6c11',anger>.5?'#fff99c':'#ffbb22'),ink,2.4)
       path([[-19,-1],[-16,-21,15,-19,18,-2]],null,'#ffcc43',2.3)
       path([[-14,-12],[-11,-17,-5,-17]],null,'#fff9d5',2.5)
       if(anger>.1){
         c.save();c.globalAlpha*=anger
         path([[-17,4],[-13,-15,11,-14,15,-1]],null,'#fff4a8',1.8)
         for(let j=0;j<3;j++){
           const u=(.94*t+j/3)%1
           dot(13+6*sin(t*5+j),-16-u*19,(1-u)*2.9,cream,red,1)
         }
         c.restore()
       }
     }
   })
   if(!hot){
     c.save()
     if(move==='latch'){
       c.globalAlpha*=1-ease((age-.12)/.17)+ease((age-2.96)/.17)
       c.translate(0,-15*ease(age/.12)*(1-ease((age-.12)/.33)))
     }
     keyring(t,kick);c.restore()
   }
 }
 return function hermit(t,pre,kick,h,die,b){
   // 不单开计时器。第二段蒸汽卷起头巾，第三段双钳烧红；退场泄压，露出常态。
   const changing=b.state==='shift',u=changing?b.progress:1
   const pressure=(h===1?0:h===2?ease((u-.12)/.55):1)*(1-ease((die-.06)/.49))
   const fury=h===3?ease((u-.08)/.6)*(1-ease(die/.32)):0
   const loose=h===2&&changing?ease((u-.04)/.36):0
   if(fury>0){
     c.save();c.globalAlpha*=fury*(.8+.2*sin(t*9))
     pair(()=>{
       for(let i=0;i<3;i++){
         const a=.1+i*.29,x=cos(a),y=sin(a),r=66+2*sin(t*9+i)
         line(x*r,-y*r,x*(r+7),-y*(r+7),'#ff7530',3.8)
         line(x*r,-y*r,x*(r+4),-y*(r+4),cream,1.8)
       }
     });c.restore()
   }
   feet(t,pressure>.44,pre,die)
   shell(t,pressure,fury,pre,kick,b,die)
   face(t,pre,kick,pressure,fury,die,loose)
   claws(t,pressure,fury,pre,kick,die,b)
   if(changing&&h===3){
     // 以胸前的钥匙为圆心爆出一圈山茶花，散尽后才会扣下茶盏。
     const f=sin(PI*u)
     for(let j=0;j<9;j++){
       const a=tau*j/9+u,r=44+57*u
       c.save();c.globalAlpha*=f
       c.translate(r*cos(a),r*sin(a)+22*(1-u));c.rotate(a+u)
       flower(0,0,.75*f);spark(8,5,4*f);c.restore()
     }
   }else if(changing||die){
     // 两股蒸汽从脸颊向外展开，掩护眼镜、头巾和花瓷甲的切换。
     const q=die||u,r=sin(PI*limit((q-.1)/.58))
     if(r>.01){
       pair(()=>{
         c.globalAlpha*=r*.92
         for(let j=2;j>=0;j--){
           const x=8+22*j+80*ease((q-.38)/.42),y=13+sin(j*4)*8-45*(q-.4)
           curl(x,y,(22+j)*r,true)
         }
       })
     }
   }
 }
}
module.exports=landlady
