'use strict'
const {currentCup,holdTime,release}=require('./tea-battle')
const {sin,cos,PI}=Math,tau=2*PI
const clamp=v=>Math.max(0,Math.min(1,v))
const ease=v=>{v=clamp(v);return v*v*(3-2*v)}

// 茶盏从上方进入，短暂停在茶托上方校准，最后三分之一拍加速砸下。
// 贴墙时同时收短落差和起始尺寸，圈足、口沿都始终向下运动。
function fall(b){
 const {x,y,age}=b.cast,k=clamp(age/release.gaiwan)
 const height=Math.min(151,y-b.cy+225)
 const down=.22*ease(k/.42)+.08*k+.7*clamp((k-.51)/.49)**2.75
 const z=height*(1-down),start=Math.min(.83,(243+y-b.cy-height)/41)
 return {x,y:y-z,z,scale:start+(1-start)*down,alpha:ease(k*7)}
}
module.exports=function createGaiwan(c,p){
 const {ink,cream,white,path,line,dot,oval,arc,grad,glow,spark,bubble,target}=p
 const cobalt='#24558a',navy='#122f55',gold='#ffc162',foam='#d7ffff'
 function gaiwan(e){
   if(e.k>=1)return
   const r=13+23*e.k**3
   target(e.x,e.y,e.r,e.k)
   oval(e.x,e.y+3,r,r*.72,'#03152875',null)
 }
 // 覆碗从上方压下来，远端内壁被近端的口沿逐渐遮住。青花只沿腹部绕一尾小鱼。
 function porcelain(tilt,through=false){
   const lip=14-5*tilt
   if(tilt>.01){
     oval(0,lip,42,14+11*tilt,navy,ink,2.7)
     oval(0,lip,38,12+9*tilt,grad(lip,lip+19,ink,'#3a6595'),cream,1.6)
   }
   const shell=[[-42,lip],[-33,5,-36,-15,-16,-26],[-9,-31,8,-31,16,-26],[36,-16,33,4,42,lip],
     [34,lip+22,-34,lip+22,-42,lip]]
   // 扣住人时只让盏腹透光，口沿和圈足仍是实瓷。没有开火时，釉面完整无缺。
   const glaze=through?grad(-29,31,'#bdeeffed','#adf1ff24','#c4f3ff0e','#d8ffff23','#9ac6dbe8'):
     grad(-29,31,'#aacdd6','#f4fff4','#deefe8','#9cbacc')
   path(shell,glaze,ink,3.2)
   c.save();c.clip()
   if(through){
     // 保留外侧厚瓷和青白反光，让薄釉内的人物清晰，侧面仍有圆润的青花质感。
     for(const d of [-1,1]){
       c.save();c.scale(d,1)
       path([[9,-27],[29,-16,27,1,34,12],[37,17,26,20,19,23],[43,25],[47,-31]],
         grad(-25,23,'#f5fffddd','#b2e6f6c2','#79bbce61'),null)
       c.restore()
     }
   }
   // 碗的底色不变，朝右的转折面吃一块青灰色阴影。
   path([[8,-29],[22,-14,29,10,3,28],[28,34],[47,28],[38,-32]],'#4f8cb161',null)
   path([[22,-21],[30,-7,32,10,28,25],[41,22],[40,-18]],'#2f66963b',null)
   path([[-30,-7],[-26,-15,-21,-18,-16,-19],[-19,-14,-26,-7,-30,-7]],white,null)
   oval(-30,-2,1.55,2.85,white,null,1,.46)
   // 釉下的鲤鱼。摆尾、侧鳍、留白的鱼腹，在小尺寸也能看清。
   c.save();c.translate(-1,-3-1.9*tilt);c.rotate(-.13)
   if(through)c.globalAlpha*=.12
   path([[-20,4],[-14,-8,-6,-10,9,0],[17,-6,19,-6,21,-10],[22,-5,19,-1,15,1],
     [19,1,21,5,22,8],[15,8,14,3,9,3],[-4,9,-15,9,-20,4]],cobalt,null)
   path([[-14,4],[-9,5,0,5,8,2],[-2,6,-8,8,-14,4]],'#dbf7ed',null)
   path([[-5,3],[-2,9,2,10,5,10],[2,9,1,5,1,4]],cobalt,null)
   path([[-10,-5],[-5,-9,2,-7,4,-4],[-3,-3,-6,-7,-10,-5]],cobalt,null)
   dot(-14,1.6,1.95,white);dot(-14.5,1.6,.92,navy)
   dot(-23,.7,1.6,null,cobalt,1);dot(-25,-4,1.05,cobalt)
   c.restore()
   path([[-38,4],[-26,13,-24,3,-11,11],[-24,8,-27,18,-38,9]],cobalt,null)
   path([[13,10],[27,8,22,14,37,2],[31,15,23,9,13,10]],cobalt,null)
   // 唇沿的深青色釉与碗足同色，细金线只留在接触面。
   const rim=y=>[[-44,y],[-30,y+21,30,y+21,44,y]]
   path(rim(lip-4),null,cobalt,6.2)
   path(rim(lip-10),null,cobalt,1.65)
   path(rim(lip-1),null,gold,2.8)
   c.restore()
   path(shell,null,ink,2.7)
   path([[-17,-31],[-16,-24],[-12,-17,11,-17,16,-24],[17,-31]],grad(-31,-20,white,'#96bbce'),ink,2.1)
   path([[-14,-26],[-10,-21,10,-21,14,-26]],null,cobalt,1.9)
   oval(0,-31,17,6.7,'#d6e9df',ink,2.5)
   oval(0,-31,12,4,grad(-35,-27,'#183d68','#5390b5','#91c9d4'),cobalt,1.3)
   arc(0,-31,2,0,tau,'#c54d3e',1.1)
   oval(-11,-34,3,1,white,null,1,-.22)
 }
 function descending(b){
   const {x,y,scale,alpha}=fall(b)
   const k=clamp(b.cast.age/release.gaiwan),rush=clamp((k-.59)/.41)**2
   const tilt=1-ease((k-.41)/.49)
   c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha*=alpha
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     const h=21+99*rush
     if(rush>.02){
       path([[18,-8],[23,-h],[27,-.47*h],[36,-h*.8],[32,-.21*h,44,10],[29,13]],
         grad(-h,17,'#a6fff600','#97e4eb72','#cdffff'),null)
       path([[31,3],[33,-.42*h,30,-h*.9],[38,-.34*h,36,10]],foam,null)
     }
     for(let i=0;i<4;i++){
       const f=(k*1.36+i*.24+.1*d)%1
       bubble(34+8*sin(i+d*6+5*f),9-f*(34+h*.74),1.4+1.6*sin(f*PI))
     }
     c.restore()
   }
   c.rotate((-.15+.045*sin(12*k))*tilt)
   porcelain(tilt)
   c.restore()
 }
 // 从两侧瓷胎向盏足和金边延伸。各条支纹按累计受损量依次长出，停火就停在原处。
 const fissures=[
   [0, .48, [[33,-5],[26,-2],[23,-7],[18,-5],[16,-12],[10,-13]]],
   [0, .52, [[-37,4],[-28,1],[-29,7],[-22,5],[-16,11]]],
   [.24, .75, [[-28,1],[-23,-4],[-25,-11],[-18,-9],[-15,-16],[-9,-20]]],
   [.32, .84, [[26,-2],[28,7],[21,9],[25,15],[19,16],[15,26]]],
   [.48, .94, [[-22,5],[-23,15],[-17,18],[-20,26]]],
   [.66, 1, [[10,-13],[6,-19],[10,-22],[4,-26],[7,-33]]],
   [.7, 1, [[19,16],[12,18],[10,23],[2,21],[-4,29]]]
 ]
 function cracked(damage){
   for(const [start,end,points] of fissures){
     const v=clamp((damage-start)/(end-start))
     if(!v)continue
     const n=v*(points.length-1),a=Math.floor(n),f=n-a
     const visible=points.slice(0,a+1)
     if(f)visible.push(points[a].map((x,j)=>x+f*(points[a+1][j]-x)))
     path(visible,null,ink,3.1);path(visible,null,foam,1.05)
     if(v<1)dot(...visible[visible.length-1],1.35,white)
   }
 }
 // 普通弹的火星只沿内壁散开。穿甲弹在出射方向留下贯穿孔和短促的青白亮光。
 function shot(u,age){
   if(u.broken==null&&u.holes)for(const a of u.holes){
     const r=1/Math.hypot(cos(a)/33,sin(a)/24)
     c.save();c.translate(r*cos(a),r*sin(a));c.rotate(a)
     oval(0,0,3.4,4.1,navy,foam,1.5)
     line(-1.6,-3,-4,-6,foam,1.2);line(-2,3,-5,5,foam,1.1)
     c.restore()
   }
   if(u.shotAt==null||age<u.shotAt||age-u.shotAt>=.18)return
   const q=(age-u.shotAt)/.18,flash=1-q,out=1-flash*flash
   const angle=u.angle??0,x=cos(angle),y=sin(angle)
   const r=1/Math.hypot(x/35,y/26)
   c.save();c.translate(r*x,r*y);c.rotate(angle)
   c.globalAlpha*=1-q*q
   if(u.pierced){
     glow(0,0,23,'#60ddff',.8*flash)
     path([[-8,0],[1,-3],[10+18*out,0],[1,3]],white,'#8eeeff',1.2)
     for(const side of [-1,1])line(2,side*4,6+out*10,side*(8+out*5),foam,2*flash)
     c.restore();return
   }
   glow(0,0,23,'#ff9a29',.88*flash)
   const edge=[[-6,-14],[-1,-8,2,-5,2,0],[2,5,-1,8,-6,14]]
   path(edge,null,'#de5e22',5.5*flash)
   path(edge,null,'#ffda48',3.4*flash)
   for(const d of [-1,1]){
     const len=10+out*(13+3*d)
     line(-3-out*4,d*len*.5,-9-out*4,d*len,'#ffb126',3*flash)
     line(-3-out*4,d*len*.5,-9-out*4,d*len,white,1.25*flash)
     spark(-4-out*9,d*(6+12*out),3.6*flash,cream)
   }
   c.rotate(.26+.48*q)
   spark(0,0,15*flash+2,'#ed6b21')
   spark(0,0,12*flash+2,'#ffdb40')
   spark(0,0,8*flash+1,white)
   c.restore()
 }
 // 压在瓷口的水从两侧冲开，白浪先走，落在外面的水珠逐个脱离。
 function splash(age){
   const k=clamp(age/.39)
   if(k>=1)return
   const f=1-(1-k)**3
   c.save();c.translate(0,14)
   glow(0,0,88,'#6adbea',.64*(1-k),.65)
   c.globalAlpha*=1-ease((k-.26)/.74)
   oval(0,0,38+56*f,16+26*f,null,'#60e4ff',4*(1-k))
   oval(0,0,38+57*f,16+27*f,null,white,1.55)
   for(const d of [-1,1]){
     c.save();c.scale(d,1);c.translate(25+18*f,5)
     c.scale(.46+.56*f,.22+.88*sin(PI*Math.sqrt(k)))
     const wave=[[-11,-1],[10,-7,3,-34,23,-43],[14,-30,25,-24,15,-14],[35,-35,36,-13,54,-24],
       [48,-10,33,-18,22,-3],[38,-10,43,3,54,-1],[31,13,8,12,-11,-1]]
     path(wave,grad(-41,12,white,'#80e7ea','#2987ba'),'#15476d',2)
     path([[0,0],[14,-12,4,-27,19,-38],[10,-21,21,-13,0,0]],foam,null)
     path([[6,4],[22,-11,25,-21,41,-19],[25,-18,32,-4,6,4]],foam,null)
     c.restore()
     for(let j=0;j<6;j++){
       const a=j*2.39+d,x=d*(31+(29+21*cos(a)+3*j)*f),y=9-(35+30*sin(a))*f+20*k*k
       if(j%2)bubble(x,y,2+1.5*cos(2*j))
       else oval(x,y,2.2,5,white,'#59def7',1.2,d*(.6+k))
     }
   }
   c.restore()
 }
 // 大片碎瓷保留原来所在部位的釉画和曲率，圈足向上飞，金边向两侧崩开。
 const pieces=[
   [[-24,-19],[-24,-42],[21,-42],[20,-16],[10,-19],[2,-14],[-9,-18]],
   [[-48,-26],[-24,-19],[-18,-13],[-26,-3],[-23,6],[-47,13]],
   [[22,-18],[31,-26],[47,8],[23,6],[26,-7],[16,-10]],
   [[20,7],[47,6],[49,31],[12,38],[7,17]],
   [[-20,14],[-8,17],[7,15],[11,35],[-23,38]],
   [[-49,9],[-22,4],[-12,12],[-20,39],[-48,26]]]
 function shatter(q){
   if(q>=1)return
   const out=1-(1-q)**2
   glow(0,0,94,'#64efff',.96*(1-q))
   oval(0,4,36+out*28,23+out*19,null,'#bffffd',2.9*(1-q))
   c.globalAlpha*=1-ease((q-.4)/.6)
   for(let j=0;j<6;j++){
     const [dx,dy]=[[0,-29],[-29,-11],[28,-10],[30,18],[-5,26],[-31,16]][j]
     const x=dx*(1+out*1.72),y=dy*(1+out*1.1)-89*q*(1-q)+21*q*q
     c.save();c.translate(x,y);c.rotate((j%2?1:-1)*out*(1.24+j*.19))
     c.scale(1-q*.56,1-q*.56);c.translate(-dx,-dy)
     path(pieces[j],null,null);c.closePath();c.clip()
     porcelain(0)
     c.restore()
   }
   for(let i=0;i<8;i++){
     const a=i*2.4+.16,r=27+out*(42+i%5*9)
     const x=r*cos(a),y=r*.79*sin(a)-35*sin(PI*q)
     bubble(x*.72,y-18*q,1.5+i%3)
     c.save();c.translate(x,y);c.rotate(a+q*6)
     path([[-4,-4],[5,-1],[-3,6]],i%3?white:gold,ink,1.45)
     line(-3,-1,1,.2,cobalt,1.6);c.restore()
   }
 }
 function cover(b){
   const a=b.cast,u=currentCup(b)
   if(a?.move!=='gaiwan')return
   c.save();c.lineCap=c.lineJoin='round'
   c.beginPath();c.rect(b.cx-194,b.cy-243,388,456);c.clip()
   if(!u){
     if(a.age<release.gaiwan)descending(b)
     c.restore();return
   }
   const age=a.age-u.at,settle=ease(age/.105)
   c.translate(a.x+(u.x-a.x)*settle,a.y+(u.y-a.y)*settle)
   splash(age)
   if(u.broken!=null)shatter(clamp((a.age-u.broken)/.41))
   else{
     const q=clamp(age/holdTime),damage=clamp(u.damage??0)
     const impact=sin(PI*clamp(age/.09))-.34*sin(PI*clamp((age-.09)/.115))
     oval(0,25,44,10,'#071329aa',null)
     c.translate(q*q*1.6*sin(age*46),impact*2.8)
     c.scale(1+impact*.075,1-impact*.096)
     porcelain(0,u.caught)
     if(damage)cracked(damage)
     if(age<.16){
       c.save();c.globalAlpha*=1-age/.16
       path([[-43,14],[-32,36,32,36,43,14]],null,white,5)
       c.restore()
     }
   }
   if(u.caught)shot(u,a.age)
   c.restore()
 }
 return {gaiwan,cover}
}
module.exports.fall=fall
