'use strict'
// 与海鸥邮票、罗盘共用粗轮廓和平涂色。地图只留大形，图鉴再展开细纹。
module.exports=function paintTea(c,id,p,fine=true){
 const {ring,line,box,shape,curve,oval,spark,arc}=p
 const {ink,cream,white,blue,rose:red,red:wine,burnt:orange,gold,sun:lemon,aqua:mint,teal}=p.palette
 const deep='#133b87',ice='#b8ebff',sky='#45cafa'
 const {sin,cos,PI}=Math
 function mirror(fn){
   for(const d of [-1,1]){c.save();c.scale(d,1);fn(d);c.restore()}
 }
 function blossom(x,y,r,k){
   c.save();c.translate(x,y)
   for(let n=0;n<5;n++){ring(0,-r*.59,r*.43,k);c.rotate(PI*.4)}
   ring(0,0,r*.31,gold);c.restore()
 }
 // 瓷片上的双鱼与试火小碟上的小鱼出自同一位画师。
 function fish(x,y,z,a,fired=false){
   c.save();c.translate(x,y);c.rotate(a);c.scale(z,z)
   const edge=fired?'#b83522':deep,k=fired?orange:'#175bc6',light=fired?lemon:sky
   shape([[-8,-6],[-4,-14,5,-12,6,-6]],light,edge,1.8)
   shape([[4,0],[16,-13,23,-9,18,-2],[16,0],[22,5,21,10,16,9],[10,8,6,4,4,0]],k,edge,2.15)
   if(fired){
     shape([[14,-7],[21,-12,22,-7,18,-2],[16,-1],[16,-4],[13,-4]],ink)
     shape([[15,5],[17,4],[18,2],[24,10,15,10,13,7]],ink)
   }
   shape([[-19,0],[-17,-11,1,-14,10,0],[1,13,-18,11,-19,0]],k,edge,2)
   shape([[-1,1],[6,2,0,9,-4,9],[-8,9,-7,5,-1,1]],light,edge,1.5)
   ring(-11,-2,4.6,white);ring(-12,-2,2.7,ink)
   if(fine){
     ring(-12.8,-3,.9,white)
     line(-14,4,-11,4,fired?'#ffaea0':mint,1.8)
     curve([[-4,-4],[-.7,-2,-4,0]],light,1.6)
     curve([[1,-3],[4,-1,1,1]],light,1.5)
   }
   c.restore()
 }
 function shard(){
   c.rotate(-.13)
   const edge=[[-45,-19],[-10,-46,44,-28],[41,-5],[34,0],[35,12],[17,19],[8,33],
     [-4,30],[-13,41],[-31,29],[-31,16],[-43,9],[-45,-19]]
   c.save();c.translate(.9,3);shape(edge,'#5691c4',ink,5);c.restore()
   shape(edge,white,ink,4.4)
   shape([[9,26],[15,16],[33,9],[33,11],[16,17],[9,29]],ice)
   shape([[-42,-13],[-36,5],[-26,12],[-26,25],[-13,36],[-29,27],[-29,15],[-41,8]],ice)
   curve([[-40,-17],[-7,-40,39,-26]],blue,5)
   if(fine)curve([[-38,-10],[-8,-31,38,-20]],blue,2)
   c.save();c.translate(-11,-4);c.scale(-1,1);fish(0,0,.81,.19);c.restore()
   fish(6,10,.73,-.18)
   ring(11,-11,2.5,sky);ring(17,-16,1.7,blue);ring(-17,13,2,sky)
   spark(31,-24,6)
 }
 function luckyKnot(){
   function cord(path,w){
     curve(path,ink,w+5);curve(path,wine,w+1)
     c.save();c.translate(0,-1);curve(path,red,w-1.2);c.restore()
   }
   c.rotate(.09)
   cord([[0,-27],[-19,-50,19,-50,0,-27]],5.5)
   mirror(()=>{
     cord([[9,2],[12,13,16,14,17,23]],8)
     shape([[10,24],[23,21],[24,29,32,31,39,32],[38,41,25,49,11,46],[8,39,9,30,10,24]],red,ink,5)
     curve([[15,26],[15,34,18,41,20,44]],wine,2.5)
     curve([[20,25],[23,34,29,38,33,39]],wine,2.6)
     if(fine)curve([[17,28],[18,36,21,39,23,43]],'#ff9655',2.2)
     c.save();c.translate(16,20);c.rotate(-.31)
     box(-8,-5,16,12,4,gold,ink,3.3);line(-4,-2,-4,1,lemon,2.7);c.restore()
     cord([[11,-13],[24,-39,47,-27,41,-9],[37,3,24,1,15,-6]],9)
     if(fine)curve([[21,-22],[27,-27,34,-25]],'#ffab65',2.7)
   })
   p.gem(0,-28,7.4);p.gem(0,14,7.7)
   // 盖回两段上股，方结的四个交叉处依次压线、挑线。
   c.save();c.translate(0,-8);c.rotate(PI/4)
   const strand=(a,b,u,v)=>cord([[a,b],[u,v]],8)
   for(const d of [-1,1])strand(-14,d*6,14,d*6)
   for(const d of [-1,1])strand(d*6,-14,d*6,14)
   for(const d of [-1,1]){
     c.save();c.scale(d,d)
     c.beginPath();c.rect(.1,-13,13,13);c.clip();strand(-14,-6,14,-6)
     c.restore()
   }
   c.restore();spark(-36,-23,5.4)
 }
 function weight(){
   c.rotate(-.16)
   const skirt=[[-27,-8],[-27,-20,27,-20,27,-8],[38,31],[42,47,-42,47,-38,31],[-27,-8]]
   shape(skirt,gold,ink,5.8)
   shape([[14,-9],[25,-8],[35,30],[31,35,10,37],[25,33,24,17,14,-9]],orange)
   curve([[-31,24],[-24,34,24,34,31,24]],'#a84b22',3.3)
   if(fine)curve([[-31,29],[-17,35,12,36,26,31]],lemon,2)
   curve([[-22,0],[-27,19]],lemon,6)
   line(-23,4,-24,9,white,3.6)
   oval(0,-9,27,8,lemon,ink,3)
   ring(0,-30,13.1,null,ink,16.5);ring(0,-30,13.1,null,orange,8.6)
   arc(0,-30,13.5,2.72,6.38,gold,7.6)
   arc(0,-30,14.3,3.45,4.74,cream,3)
   box(-10,-17,20,9,4,gold,ink,3.5);line(-6,-14,1,-14,lemon,2.3)
   c.save();c.translate(-3,20);c.rotate(.1)
   for(const d of [1,-1]){
     c.save();c.scale(d===1?1:-.7,d===1?1:.75)
     shape([[1,1],[-3,-10,8,-17,23,-20],[22,-6,18,0,1,1]],d===1?'#78dd42':'#ace546',ink,3)
     curve([[1,6],[2,-5,11,-6,17,-14]],ink,2.4)
     if(fine)line(8,-6,14,-6,'#eaffa7',1.6)
     c.restore()
   }
   c.restore();spark(14,-37,6)
 }
 function pass(){
   c.rotate(-.24)
   // 双侧剪票口，缆舱沿用 3-4 过场的双滑轮和黄灯。
   const edge=[[-42,-19],[-42,-27,-36,-27],[35,-27],[42,-27,42,-20],[42,-7],
     [32,-7,32,7,42,7],[42,21],[42,28,35,28],[-36,28],[-42,28,-42,21],
     [-42,7],[-32,7,-32,-7,-42,-7],[-42,-19]]
   shape(edge,gold,ink,5)
   c.save();c.clip()
   box(-41,-24,62,46,3,cream)
   box(20,-25,21,47,2,red)
   for(let y=-22;y<26;y+=9)line(20,y,20,y+3,ink,2.7)
   if(fine){
     line(-34,-21,12,-21,'#df9630',1.8)
     line(-34,19,12,19,'#df9630',1.8)
     for(let y=-17;y<=18;y+=8)line(26,y,30,y,cream,2.5)
   }
   c.restore()
   c.translate(-9,1)
   line(-24,-15,22,-15,ink,3)
   mirror(()=>{
     line(9,-15,5,-5,ink,3.8)
     ring(9,-15,3.5,gold,ink,2.2)
     if(fine)ring(9,-15,1.2,white)
   })
   box(-17,-6,34,23,9,blue,ink,3.2)
   box(-15,-4.6,30,17,7,mint)
   box(-15,-2,30,12,4,ink)
   for(const d of [-1,1]){
     box(7*d-5.3,0,10.6,7.3,2,sky)
     if(fine)line(7*d-2,4,7*d+.5,1.8,white,1.9)
     ring(9*d,13,1.9,lemon)
   }
 }
 function invitation(){
   c.rotate(.16)
   // 烫金折边和邮局的封蜡。茶壶印记区别于蟹不让信封上的螃蟹。
   c.save();c.rotate(-.33)
   box(-37,-31,68,51,5,gold,ink,4.5);box(-34,-28,62,42,4,cream)
   line(-27,-23,18,-23,orange,2.2);c.restore()
   box(-42,-28,84,61,6,wine,ink,5.5)
   box(-39,-24,78,51,4,red)
   shape([[-38,23],[0,-6],[38,23],[38,26],[-38,26]],'#d9242a')
   for(const d of [-1,1])line(37*d,23,8*d,1,wine,3)
   shape([[-39,-21],[39,-21],[39,-17],[5,12,0,13,-5,10],[-39,-17]],wine)
   shape([[-39,-23],[39,-23],[39,-20],[3,7,0,8,-4,7],[-39,-20]],'#ff7547')
   curve([[-39,-20],[-6,4],[0,9,6,4],[39,-20]],gold,3.7)
   line(-34,-24,18,-24,'#ffab5c',2.8)
   if(fine){
     for(const d of [-1,1]){
       blossom(28*d,13,4.3,gold)
       line(35*d,22,35*d,15,gold,1.8);line(35*d,22,23*d,22,gold,1.8)
     }
   }
   ring(0,6,16,'#aa1a28','#681c28',3);ring(0,4,16,gold,'#702123',2.4)
   ring(0,4,12.5,wine,orange,1.6);arc(0,4,14.3,3.55,4.63,cream,3)
   c.translate(0,4)
   ring(6,0,3.6,null,lemon,2.2)
   shape([[-4,2],[-8,2,-7,-3,-10,-4],[-5,-4,-6,-1,-3,-1]],lemon)
   oval(0,1,6.1,5.3,lemon);line(-3,-4,3,-4,lemon,1.9);ring(0,-6,1.6,lemon)
   spark(-11,-11,5)
 }
 function saucer(){
   c.rotate(-.23)
   oval(0,9,44,35,'#2c71b9',ink,5.5)
   oval(0,5,45,36,ice,ink,4.6)
   oval(0,-1,46,37,white,ink,5)
   c.save();c.translate(0,-1);c.scale(1,.8)
   ring(0,0,40,blue)
   ring(0,0,32,ice);ring(1,2,29,white)
   if(fine){
     // 连续的青花浪纹，小图上合并成一条钴蓝口沿。
     for(let i=0;i<8;i++){
       curve([[-10,-36],[-6,-40,-4,-33,0,-36],[4,-40,7,-33,10,-36]],white,2)
       ring(13.5,-33.4,1.5,sky)
       c.rotate(PI/4)
     }
   }else{
     for(let i=0;i<8;i++){oval(0,-36,5,2.1,white);c.rotate(PI/4)}
   }
   c.restore()
   fish(-4,-1,1.1,.1,true)
   ring(-20,-13,2.5,sky);ring(-13,-17,1.5,teal)
   spark(33,-24,6)
 }
 function plaque(){
   c.rotate(.14)
   const rope=[[-29,-13],[-5,-39],[-1,-43,4,-39],[29,-13]]
   curve(rope,ink,10);curve(rope,gold,4.6)
   if(fine)mirror(()=>{for(let j=0;j<4;j++)line(6+5*j,-39+5*j,6+5*j,-36+5*j,'#da6116',1.7)})
   p.gem(0,-40,6.9)
   mirror(()=>ring(29,-15,6,gold,ink,3.2))
   const board=[[-42,-8],[-35,-9,-34,-16],[34,-16],[35,-9,42,-8],[42,30],[35,31,34,38],
     [-34,38],[-35,31,-42,30],[-42,-8]]
   c.save();c.translate(0,3);shape(board,'#ae4220',ink,5);c.restore()
   shape(board,gold,ink,4.4)
   c.save();c.translate(0,1.3);c.scale(.86,.79);shape(board,wine,'#ae4220',2.6)
   box(-38,-13,76,41,6,red)
   c.restore()
   line(-28,-12,26,-12,lemon,2.5)
   ring(0,13,12,orange);ring(-1,12,10.5,lemon)
   for(let i=-3;i<=3;i++){
     const a=i*.43
     line(15*sin(a),13-15*cos(a),19*sin(a),13-19*cos(a),cream,2.8)
   }
   // 门牌沿用手记封面的海浪，太阳只从浪头上露出半边。
   shape([[-34,16],[-20,5,-8,20,0,17],[9,15,15,6,24,14],[29,17,32,16,34,15],
     [34,25],[30,26,29,30],[-29,30],[-30,26,-34,25]],teal)
   curve([[-33,16],[-20,5,-8,20,0,17],[9,15,15,6,24,14],[29,17,32,16,33,15]],mint,3.8)
   if(fine){
     p.wave(-16,24,34,ice,2.3)
     for(const d of [-1,1])p.bolt(28*d,-2,3.3)
   }
   spark(-24,-12,5.4)
 }
 function cup(){
   c.rotate(.12)
   box(-23,26,46,14,6,ice,ink,4.6)
   line(-17,35,16,35,blue,3.3)
   shape([[-39,-17],[-41,17,-28,33,0,33],[29,33,40,18,39,-17]],white,ink,5.4)
   shape([[36,-13],[36,16,26,30,1,30],[11,27,24,21,25,-8]],ice)
   curve([[-35,-6],[-22,5,25,6,35,-7]],blue,3.1)
   oval(0,-16,39,13,ice,ink,5)
   oval(-1,-15,35,10,white);oval(-1,-13,32,7.8,'#c35318')
   oval(-2,-12,30,6.7,'#ff9519')
   curve([[-25,-12],[-20,-17,-8,-16]],lemon,3)
   const straw=[[13,-10],[20,-35],[25,-42,38,-40]]
   curve(straw,ink,10.8);curve(straw,mint,5.5)
   if(fine){
     line(27,-39,34,-40,white,1.6)
     for(const y of [-34,-31])line(18,y,22,y+1,teal,1.5)
   }
   shape([[8,-5],[16,3],[24,-8]],'#ff9519',ink,2.3)
   curve([[-28,10],[-13,21,7,22,27,5]],blue,2.6)
   blossom(-10,14,9.2,blue);blossom(8,17,6.3,deep)
   oval(22,16,5,2.1,blue)
   if(fine){
     oval(-22,10,2.3,4.4,deep)
     oval(1,9,3.6,1.8,blue)
     curve([[-31,1],[-30,10,-24,16]],ice,2.6)
   }
   spark(-22,-25,6)
 }
 c.save()
 ;[shard,luckyKnot,weight,pass,invitation,saucer,plaque,cup][id]()
 c.restore()
}
