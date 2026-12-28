'use strict'
const {rocks,clam,wireY,pullTime}=require('./deep-battle')
const createTrenchFX=require('./trench-fx')
// 图鉴、世界和首领战共用一套矢量造型，统一按世界尺寸绘制。
module.exports=function deepArt(c){
 const tau=2*Math.PI,ink='#031c32',white='#fffeed',gold='#ffc34d',aqua='#81fdf4',red='#ff6739'
 const clamp=v=>Math.max(0,Math.min(1,v))
 function paint(fill,edge,w=1.6){
   if(fill){c.fillStyle=fill;c.fill()}
   if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 }
 function dot(x,y,r,fill,edge,w){
   c.beginPath();c.arc(x,y,r,0,tau);paint(fill,edge,w)
 }
 function oval(x,y,u,v,fill,edge,w){
   c.save();c.translate(x,y);c.scale(1,v/u);dot(0,0,u,fill,edge,w);c.restore()
 }
 function line(x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,k,w)}
 function path(points,fill,k=ink,w=1.5){
   c.beginPath();c.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.closePath();paint(fill,k,w)
 }
 function arc(x,y,r,from,to,k,w){
   c.beginPath();c.arc(x,y,r,from,to);paint(null,k,w)
 }
 function curve(x,y,u,v,l,h,k,w){
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,l,h);paint(null,k,w)
 }
 function shade(y,h,...colors){
   const g=c.createLinearGradient(0,y,0,y+h)
   colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g
 }
 function glow(x,y,r,k){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,k);g.addColorStop(1,'rgba(34,80,123,0)');dot(x,y,r,g)
 }
 function warning(e){
   if(e.type===7&&e.wire){
     const [l,r]=e.wire,on=e.state==='pull',q=on?clamp(1-e.wait/pullTime):0
     const m=(r+l)*.5,y=e.oy,sag=e.sag||0
     for(const k of [ink,on?gold:'#7995a0'])curve(l,y,m,y+sag*2,r,y,k,k===ink?4:1.8)
     for(const x of [l,r]){dot(x,y,5,ink,'#6c97a6');dot(x,y,2,gold)}
     if(on)for(let i=1;i<=3;i++){
       const u=i/4
       dot(l+u*(r-l),wireY(e,u),4.5,q>i*.24?white:'#3d445e',red,1.7)
     }
   }
   if(e.state==='echo'||e.state==='flank'){
     c.save();c.translate(e.x,e.y);c.rotate(e.angle)
     const last=e.state==='echo'?339:151
     for(let i=20;i<last;i+=13)line(i,0,i+6,0,e.state==='echo'?'#ffa378':'#d5fbff',1.5)
     c.restore()
   }
 }
 // 尾鳍、蚌瓣和海绵管均用曲线勾轮廓，兼容没有 Path2D 的小游戏画布。
 function shape(x,y,segments,fill,edge,w=1.65){
   c.beginPath();c.moveTo(x,y)
   for(const p of segments){
     if(p.length===2)c.lineTo(p[0],p[1])
     else if(p.length===4)c.quadraticCurveTo(...p)
     else c.bezierCurveTo(...p)
   }
   if(fill)c.closePath()
   paint(fill,edge,w)
 }
 function glint(x,y,r,k=white){
   path([x,y-r,x+r*.21,y-r*.2,x+r*.74,y,x+r*.21,y+r*.19,x,y+r,x-r*.21,y+r*.19,x-r*.74,y,x-r*.21,y-r*.2],k,null)
 }
 function iris(x,y,r,color,squint=0){
   c.save();c.translate(x,y);c.scale(r,r)
   // 眼底暖色透光，前方留出瞄准方向；用眼睑区分各自的神态。
   dot(0,0,1,color,ink,.31)
   arc(0,0,.72,.56,2.14,'#fff7ad',.18)
   dot(.12,.025,.64,ink)
   dot(-.1,-.28,.235,'#ffffff')
   dot(.41,.3,.095,'#c6faff')
   if(squint){
     c.rotate(squint)
     shape(-.96,-.42,[[0,-1.86,.96,-.42],[.28,-.24,-.96,-.42]],ink,ink,.14)
   }
   c.restore()
 }
 const sides=[-1,1]
 // 雪鳞鱼。鱼尾和胸鳍错拍摆动，准备合围时从鳞片到腹面一齐翻白。
 function snowFish(e,t,hit){
   const flare=e.state==='flank',rush=e.state==='rush'
   const beat=t*(rush?22:10)+(e.id||0),sweep=Math.sin(beat)
   const bright=hit||flare,blue='#3179b5'
   if(flare)glow(0,0,25,'#eeffff')
   c.save();c.translate(-9,0);c.rotate(-.23*sweep)
   shape(1,0,[[-4,-1,-5,-8,-10,-9],[-8,-3,-11,-2,-8,0],[-11,3,-8,5,-10,9],[-5,8,-3,1,1,0]],
     bright?white:shade(-9,18,'#f2ffff','#59f3f7','#387bd1','#80f6ff'),ink,1.7)
   for(const i of sides){
     curve(-8,i*6,-7.6,i*2.7,-2,0,blue,.8)
     line(-7.2,i*1.7,-5.5,i*.9,'#e7ffff',.8)
   }
   c.restore()
   shape(-9,-4,[[-8,-7,-11,-11,-11,-12],[-7,-12,-6,-11],[-7,-14],[-2,-14,5,-11,6,-6]],
     bright?white:shade(-14,10,'#d5feff','#62b0fd','#3b518c'),ink,1.65)
   curve(-5,-12,-2,-11,-1,-7,'#346497',.9)
   line(-8.8,-10.6,-6.2,-8.1,aqua,1)
   shape(-2,6,[[-4,9,-8,9],[-5,12,1,10,3,6]],aqua,ink,1.3)
   shape(-13,0,[[-8,-6,-4,-10,4,-9],[11,-8,14,-3,15,1],[15,4,13,4,12,5],[7,10,-3,11,-13,0]],
     bright?white:shade(-9,18,'#cefcff','#5daaf3','#75effd','#eaffff'),ink,1.85)
   shape(-10,1,[[-6,1,0,7,13,2],[11,8,0,12,-10,1]],'#e9ffff')
   curve(-10,-1,-7,-6,-1,-7,'#f1ffff',1.35)
   curve(11,2,12.5,3.2,14,1.35,ink,1.15)
   curve(2,-4,-2,1,3,4,blue,.8)
   for(const [x,y,s] of [[-6,-2,1.65],[-2,-3.4,1.84],[-8.5,0,1.06]]){
     path([x-s,y,x,y-s*1.25,x+s,y,x,y+s*1.25],white,blue,.55)
   }
   // 肩部小鳍收拢后仍能看见尾根的雪花纹。
   c.save();c.translate(-.2,1);c.rotate(.16*Math.sin(beat+.7)+(rush?.43:0))
   shape(0,0,[[-4,-1,-8,2,-10,4],[-8,4],[-10,6],[-4,7,-.5,6,0,0]],bright?white:'#69e2ef',ink,1.15)
   curve(-7,4,-5,2.4,-2,2,blue,.78);c.restore()
   iris(6,-1.95,4.65,'#ffc84a',.38)
   dot(6,3.7,.85,'#ff966e');dot(3.9,3.5,.61,'#ffb38e')
   if(flare)glint(-2,-3.4,3.7)
 }
 function shell(e,t,hit){
   // 两扇贝壳沿同一铰合部开合。唇边亮点与蓄力、吐弹、脆弱窗口同步。
   const wind=e.state==='inhale',spit=e.state==='spit',open=wind||spit
   const charge=wind?clamp(1-e.wait/clam.wind):0
   const burst=spit?clamp(1-(clam.exposed-e.wait)/.2):0
   const block=!open&&e.blockGlow>0?clamp(e.blockGlow/.16):0
   const gap=wind ? .55+.45*(1-(1-charge)**2)
     :spit ? .57+.43*clamp(e.wait/.19)+.12*burst : 0
   const angle=gap*.48,blocked=block>.28
   if(open){
     glow(8,0,28+8*charge+10*burst,spit?'#ff9852':'#ff5438')
     oval(1,0,14,13*gap,shade(-13,26,'#ed6248','#481834','#28102d','#c54454'),ink,2)
     for(const i of sides)curve(-7,0,2,14*i*gap,13,4*i*gap,'#ff8068',1.3)
     const r=5.7+charge+.55*Math.sin(t*8)
     dot(6,0,r+1.3,'#f3572a',ink,1.35)
     const pearl=c.createRadialGradient(4,-2,.3,6,0,r)
     pearl.addColorStop(0,'#fffdd4');pearl.addColorStop(.59,'#ffcb38');pearl.addColorStop(1,'#fe6214')
     dot(6,0,r,hit?white:pearl,white,1.2)
     arc(6,0,r-.9,.4,2.05,'#fff08a',.95)
     dot(4,-2,1.7,'#fff');dot(8,-2.9,.82,'#fffddd')
   }
   for(const side of sides){
     c.save();c.translate(-11,0);c.scale(1,side);c.rotate(angle);c.scale(1,1-.29*gap)
     const shellFill=hit&&open?white:shade(0,17,'#ffb047','#ee7665','#b74066','#552851')
     const ridge=blocked?'#345b91':'#8c3054',trim=blocked?'#daffff':side<0?'#ffb87a':'#ff966f'
     shape(-3,.2,[[-4,7,1,10,5,11],[7,16,12,16,14,15],[17,18.7,22,17.7,24,14.6],
       [29,14.3,30,10.8,29.4,8.6],[33,5.4,30,1.4,27,.2]],shellFill,ink,2)
     if(block){
       c.save();c.globalAlpha*=Math.min(1,block*1.8)
       paint(shade(0,17,'#f1ffff','#72daed','#506e9d'),ink,2);c.restore()
     }
     // 贝壳扇脊沿生长方向变宽，棱线末端落入花瓣缺口。
     for(const [x,y] of [[5,10.9],[14,14.8],[24,14.5],[29.25,8.5]]){
       curve(1.4,1,x*.62,y*.18,x,y,ridge,1.2)
       curve(2,1,x*.62+1,y*.12,x+1,y-1.65,trim,1)
     }
     curve(18,15.2,20.8,16.3,22,13.7,trim,1.4)
     curve(25,12.1,28,11.5,27.2,9.5,trim,1.1)
     for(const j of [16,19,22])dot(j,3.4+(j-16)*.22,.72,trim)
     curve(1,.35,13,1.3,28,.65,ink,3.1)
     curve(1,1.28,15,2.33,28,1.57,blocked?white:'#ffe29d',1.85)
     dot(28.9,5,.86,white)
     c.restore()
   }
   dot(-12,0,6.5,'#73385d',ink,1.85)
   dot(-12,0,4.35,blocked?aqua:shade(-4,8,'#fffcd5','#ffd95e','#cb5b27'),ink,1.2)
   arc(-12,0,2.7,3.16,4.81,white,1.22)
   curve(-12.4,1.9,-9.8,2.2,-10,-.2,'#993c35',1.1)
   dot(-12,-.2,1.1,white)
   const x=-2-4*gap,y=-7.4-3.7*gap
   iris(x,y,4.6,'#ffdb80',-.22)
   curve(x-4,y-4.4,x-3,y-6.5,x-.4,y-6.3,ink,1.35)
   if(block){
     c.save();c.globalAlpha*=Math.sqrt(block)
     if(Number.isFinite(e.impactAngle))c.rotate((e.impactAngle+Math.PI-e.angle)*(Math.cos(e.angle)<0?-1:1))
     arc(0,0,19+5*(1-block),-.93,.93,'#93f5fa',2.4)
     arc(0,0,18+5*(1-block),-.44,.44,white,1.4)
     c.restore()
   }else if(wind){
     for(let j=-2;j<=2;j++){
       const x=17+5*charge-j*j*.7,y=j*(3+charge)
       dot(x,y,1+charge,charge>.78?white:gold,'#ad342c',1)
     }
   }else if(burst){
     arc(6,0,11+13*(1-burst),-1,1,'#fff0a4',burst*3)
   }
 }
 // 剪线蠕虫的背甲逐节包住下一节。成对钩足依次收放，拉索时抱紧绳子，露出尾结。
 function shears(e,t,hit){
   const tense=e.state==='pull',q=tense?clamp(1-e.wait/pullTime):0
   const beat=t*10+(e.id||0),open=tense?.19+.36*q:.08+.12*Math.sin(beat)
   const shell=hit?white:shade(-8,16,'#b3fff6','#32c6b5','#0a6585','#21345e')
   for(let j=4;j>=1;j--){
     const x=11-6.6*j,y=(tense?.45:1.7)*Math.sin(beat-j)
     c.save();c.translate(x,y)
     for(const side of sides){
       c.save();c.scale(1,side)
       const step=tense?1.3:1.9*Math.sin(beat-j+side)
       shape(1,3,[[step-1,8],[step-4,11],[step,10],[step+2,7],[3,4]],'#f89036',ink,1.16)
       dot(step+.5,7.9,1,'#ffde70')
       c.restore()
     }
     if(j===4){
       dot(0,0,6.3,tense?gold:'#42619b',ink,1.5)
       dot(0,0,4.3,tense?white:'#f34532','#81244a',1)
       for(const d of sides)curve(d*3,-3,d*1.4,0,d*3,3,tense?red:'#ffab58',1)
       curve(-2,-3,0,-1,2,-3,white,.92)
       if(tense){glow(0,0,10+4*q,'#ff811e');glint(0,0,3.2+2*q)}
     }else{
       shape(-4,-4.7,[[1,-8,4,-5],[7,-2,6,3],[4,7,-3,5.4],[-7,3,-7,-1,-4,-4.7]],shell,ink,1.38)
       curve(-3,-3.8,-5,0,-3,3.8,'#6afada',1.2)
       curve(-.8,-4,1,-4.8,2.2,-4.3,white,1)
       dot(-.5,.4,1.15,'#ffbf49','#163852',.6)
     }
     c.restore()
   }
   for(const d of sides){
     c.save();c.translate(16,d*5);c.scale(1,d);c.rotate(open)
     shape(-2,-1,[[2,1,5,0,6,-3],[8,0,6,4,3,4.2],[0,4.8,-2,2,-2,-1]],gold,ink,1.4)
     curve(1,2.6,4,4,5.5,1.3,'#ff7534',1.1)
     dot(3.9,.7,.8,white)
     c.restore()
   }
   shape(3,0,[[1,-7,6,-10,12,-9],[19,-8,18,-5,18,0],[18,6,18,9,10,9],[5,9,1,6,3,0]],shell,ink,1.8)
   curve(5,-5,5.8,-7.4,9.3,-7.45,white,1.15)
   for(const d of sides){
     c.save();c.translate(11.6,d*3.55);c.scale(1,d)
     iris(0,0,3.55,tense?'#ff7741':'#ffdb76',-.52)
     c.restore()
   }
   path([3.5,0,6.5,-1.9,8,0,6.5,1.9],aqua,ink,.75)
 }
 // 镜甲鱼两片流苏尾错拍摆动。镜甲正面用固定切面和滑过的高光标明格挡方向。
 function mirrorFish(e,t,hit){
   const lit=e.blockGlow>0,rush=e.state==='rush'
   const beat=t*(rush?15:6)+(e.id||0),wag=Math.sin(beat)
   const fin=shade(-14,28,'#ffc5fc','#9777fa','#6947ce','#efaaf5')
   c.save();c.translate(-8,0);c.rotate(-.12*wag)
   for(const d of sides){
     c.save();c.scale(1,d);c.rotate(.13*Math.sin(beat+d))
     shape(1,0,[[-6,0,-10,3,-15,12],[-11,11,-9,9],[-10,12,-8,13],[-2,9,3,5,1,0]],hit?white:fin,ink,1.7)
     curve(-12,9,-6,3,-2,3,'#ffd7fa',1.3);curve(-7,10,-5,7,-2,6,'#452789',1.2)
     c.restore()
   }
   c.restore()
   shape(-10,-7,[[-10,-11,-15,-15],[-11,-15,-7,-14],[-7,-16],[-1,-16,5,-14,8,-10]],fin,ink,1.6)
   line(-8.7,-13.2,-6.5,-10,'#ebc8ff',1.24)
   shape(-15,.4,[[-12,-14,0,-15,10,-10],[16,-8,17,7,9,10],[-2,15,-12,12,-15,.4]],
     hit?white:shade(-13,26,'#dda1ff','#8445db','#5241a5','#d6a8ff'),ink,1.8)
   curve(-12,-4,-10,-9,-5,-10,'#e7c2ff',1.3)
   for(let i=0;i<3;i++)dot(-11+1.85*i,-.2-1.5*Math.sin(i),.72,'#86fbfd')
   c.save();c.translate(-4,4);c.rotate(.19*wag)
   shape(0,-2,[[-8,0,-11,7,-12,10],[-7,9,-6,8],[-7,10,-7,11],[1,8,1,4,0,-2]],fin,ink,1.5)
   curve(-8,7,-6,4,-2,2,white,.95)
   c.restore()
   // 铬色镶边与冰蓝反光面分开闪白，甲后方保留深色鱼身。
   shape(1,-12,[[5,-13,11,-18],[18,-14,20,-6,19,3],[18,11,13,15,9,17],[5,13,1,13],
     [5,9,8,4,7,0],[7,-6,4,-10,1,-12]],
     lit?white:shade(-17,34,'#eafaff','#91b6ed','#f2ffff','#587acc','#d2eeff','#8b9cdd'),ink,2)
   shape(6,-11,[[11,-14.5],[15,-10,17,-6,17,1],[17,7,14,11,9.6,14],[6,12],[10,5,9.5,0],[9,-7,6,-11]],
     lit?aqua:shade(-14,29,'#efffff','#3fc7fa','#3069bc','#8cffff','#d3cfff'),'#2b447c',1.15)
   path([10,-10,14,-7,16,-1,10,4,12,-2],lit?white:'#9affff',null)
   curve(11,7,14.8,3,15.6,2,'#faffff',1.5)
   for(const d of sides)dot(10,d*13.7,1.18,gold,ink,.6)
   glint(12,-7+1.7*Math.sin(t*3),lit?5:3.3)
   if(lit)arc(-2,0,23,-.59,.59,white,1.9)
   iris(-.5,-2,5.25,'#ff9844',.44)
   curve(-5,-9,0,-9.2,4,-4.5,ink,1.8)
   curve(-1,5,2,6.5,4,4.1,ink,1.35)
 }
 // 听音站一号分机。缩起小脚听音，鼓腮时广播喇叭张开，耳机提示灯转为暖色。
 function sponge(e,t,hit){
   const loud=e.state==='echo', q=loud?clamp(1-e.wait/.85):0
   const p=Math.sin(t*5+(e.id||0)), beat=Math.sin(t*17+(e.id||0))
   const cyan=loud?'#ffba3c':'#26e7de', sky=loud?'#ffef97':'#81fffb', low=loud?'#f56b27':'#04a7c3'
   const cloud=hit?white:'#df91f7',sh=hit?'#ffe3f9':'#9850cf'
   c.save()
   c.translate(0,-1.5); c.scale(.375,.375)
   // 短鳍分开摆动
   for(const i of [-1,1]){
     c.save(); c.translate(-4+i*14,33+i*1.8); c.rotate(.52+i*p*.18-.4*q)
     shape(-7,-6,[[-10,3,-8,14,-2,14],[6,15,10,4,6,-6]],sh,ink,3.5)
     shape(-4,-5,[[-6,4,-4,10,0,10],[5,8,6,2,4,-5]],cloud)
     c.restore()
   }
   oval(25,-21,10,14,low,ink,3.6)
   oval(26,-24,8,9,cyan)
   // 松软的海绵，外轮廓留三瓣
   c.save();c.scale(1+q*.057,1+.016*p+q*.04)
   const blob=()=>shape(-37,-13,[[-41,-23,-34,-28,-28,-27],[-17,-45,12,-46,20,-31],[29,-28,32,-22,31,-13],[38,-7,38,2,34,7],[35,23,22,34,9,36],[-1,40,-11,38,-17,33],[-34,37,-44,22,-39,11],[-45,4,-44,-6,-37,-13]],sh,ink,3.9)
   blob();c.save();c.clip()
   shape(-48,-50,[[45,-50],[45,5],[28,17,9,32,-13,27],[-25,33,-38,22,-47,9]],hit?white:shade(-35,64,'#e0a5ff','#d780ee','#bd68e4'))
   if(!hit){
     curve(-16,-27,-11,-33,-3,-33,'#ffdafb',5.1)
     dot(-22.6,19.4,2.15,'#7a429d');dot(-27,23.2,1.4,'#7a429d')
   }
   c.restore()
   c.restore()
   // 佩戴星星耳机
   const band=[[-31,-47,8,-61,24,-32]]
   shape(-33,-10,band,null,ink,11);shape(-33,-10,band,null,cyan,4.4)
   curve(-28,-28,-24,-36,-15,-40,sky,1.6)
   c.save();c.translate(-34,1+p);c.rotate(-.13)
   oval(2,0,15.5,18.2,ink)
   oval(0,0,13.4,15.1,cyan)
   oval(-2,1,11.5,13.9,low)
   arc(-.7,-.8,9.9,3.72,4.55,sky,3)
   const star=[]
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5,r=i%2?3.7:7.1
     star.push(-2+r*Math.sin(a),1-r*Math.cos(a))
   }
   path(star,loud?white:'#ffdd54',null)
   c.restore()
   for(const i of [-1,1]){
     c.save()
     c.translate(i<0?-4:17.4,i<0?-5:-9.5);c.rotate(-.14)
     const s=i===1?.87:1;c.scale(s,s)
     if(loud){
       curve(-5.6,-12.7+2.5*i,0,-12,5.6,-12.7-2.5*i,ink,3.3)
       curve(-6,1,0,-5.8,6,1,ink,4.2)
       curve(-5,5,-1,7.8,4,5,ink,1.8)
     }else{
       curve(-6,-15,0,-20.5,6,-17.4,ink,3.6)
       oval(0,0,10.3,12,ink)
       oval(-.35,.4,7.45,9.6,'#77fdf2')
       oval(2.1,-2.5,7.9,9.8,ink)
       oval(5,-5,2.65,3.1,white);dot(5.8,.6,1.25,white)
     }
     c.restore()
   }
   for(const i of [-1,1]){
     c.save();c.translate(i<0?-11:25,i<0?5.6:0);c.rotate(-.18)
     oval(0,0,5.6+q*1.5,3.3+q,hit?white:loud?'#ff7b6f':'#ffae85')
     c.restore()
   }
   // 喇叭口沿着发声方向张开
   c.save();c.translate(10,12.7);c.rotate(-.16)
   c.scale(1+q*.06,.93+q*.32+.025*(loud?beat:p))
   if(loud)glow(29,0,26,'#ffc041')
   shape(2,-6,[[13,-4,17,-8,26,-15],[27,15],[17,8,13,7,2,6],[-3,5,-3,-4,2,-6]],low,ink,3.8)
   shape(1,-4,[[10,-3,19,-6,25,-11],[24,5],[16,1,4,4,0,1]],cyan)
   curve(4,-1.7,7,-1,10,-1.5,white,2.15)
   oval(27,0,10.2,17.7,ink)
   oval(27,0,7,13.8,loud?'#fff089':'#a0ffea')
   oval(27,0,4.65,10.9,loud?'#f46b32':'#552780')
   oval(25.8,0,3.4,9.2,loud?'#ffb52c':'#2b1952')
   if(loud){
     oval(26,0,1.9,6.6,white)
     for(const d of [-1,1])line(40,7*d,43,10*d,'#fff098',2.7)
     line(41,0,46,0,white,3)
   }
   c.restore();c.restore()
 }
 function enemy(e,t){
   c.save();c.lineJoin=c.lineCap='round';warning(e)
   c.translate(e.x,e.y)
   oval(2,6,e.r||15,10,'rgba(0,11,29,.4)')
   c.rotate(e.angle||0)
   const hit=e.flash>.028
   if(Math.cos(e.angle)<0)c.scale(1,-1)
   if(e.type===5)snowFish(e,t,hit)
   else if(e.type===6)shell(e,t,hit)
   else if(e.type===7)shears(e,t,hit)
   else if(e.type===8)mirrorFish(e,t,hit)
   else sponge(e,t,hit)
   if(e.freeze>0)dot(0,0,19,'rgba(118,247,255,.47)','#c7fff7')
   c.restore()
 }
 const {boss,floor}=createTrenchFX(c,rocks)
 return {enemy,boss,floor}
}
