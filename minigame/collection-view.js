'use strict'
// 场景、入手提示和图鉴共用同一套藏品小图。未发现的物件只显示剪影占位。
module.exports=function createCollectionView(c,s,ui){
 const {box,ring,line,label,register}=ui
 const dark='#092335',gold='#ffd16a',cream='#fff2cc',ochre='#ba6d27',mint='#67f1d2',white='#f3ffff',pale='#b5d9e1'
 const tau=Math.PI*2
 function poly(points,fill,stroke=dark,w=1.6){
   c.beginPath()
   points.forEach(([x,y],i)=>{if(i)c.lineTo(x,y);else c.moveTo(x,y)})
   c.closePath();c.fillStyle=fill;c.fill()
   if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
 }
 function badge(x,y,type,z=1){
   c.save();c.translate(x,y);c.scale(z,z)
   switch(type){
     case 'stamp':
       c.rotate(-.18)
       box(-11,-14,22,28,1,cream,dark,2)
       for(let i=-1;i<=1;i+=2){
         for(let j=-2;j<=2;j++)ring(i*11,j*5,1.25,dark)
         for(let j=-1;j<=1;j++)ring(j*6,i*14,1.25,dark)
       }
       box(-8,-10,16,19,1,'#16788b')
       ring(4,-6,2.6,gold)
       for(const j of [-1,1]){line(0,2,j*4,-2,white,1.9);line(j*4,-2,j*6,-2,white,1.9)}
       line(-6,6,5,6,'#6ee9db',1.5);break
     case 'letter':
       c.rotate(-.14);box(-14,-10,28,20,3,cream,dark,2)
       for(const j of [-1,1]){
         line(13*j,8,j*4,0,'#d29c68',1.3)
         line(13*j,-8,0,2,'#995028',1.8)
       }
       ring(0,2,3.5,'#ee5744','#95341f');ring(-1,1,1,'#ffbf7e');break
     case 'seal':
       box(-13,5,26,7,2,'#d84544',dark,2)
       box(-11,2,22,6,2,gold,ochre)
       poly([[-4,-9],[4,-9],[3,-2],[9,2],[-9,2],[-3,-2]],'#e69335')
       ring(0,-9,6,gold,ochre,2);ring(-2,-11,2,cream);break
     case 'book':
       c.rotate(.18);box(-10,-12,21,26,3,cream,dark,2)
       box(-11,-14,22,24,3,'#429ea8',dark,1.8)
       line(-6,-12,-6,9,'#14485f',2);line(5,9,5,14,'#fc695d',3)
       for(let j=-1;j<=1;j++)line(-2,j*4,6-(j===1?3:0),j*4,j===-1?gold:cream,1.8)
       break
     case 'coral':
       for(const [x,y,a,b] of [[0,11,0,-12],[-1,5,-10,-1],[-10,-1,-10,-8],[1,3,10,-4],[10,-4,10,-10],[0,-6,5,-11],[-10,0,-14,-1]]){
         line(x,y,a,b,'#fa7562',4);ring(a,b,1.6,'#ffb994')
       }
       box(-9,9,18,5,2,'#81cbbc',dark);break
     case 'pearl':
       poly([[-14,0],[-11,-7],[-4,-12],[4,-12],[11,-7],[14,0],[6,10],[-6,10]],'#a477bd')
       for(let j=-2;j<=2;j++)line(j*5,-5,0,10,'#efc4f7',1.6)
       ring(0,2,8,'#6bdae8','#dcffff',1.6);ring(-2,-1,3,white)
       poly([[-14,5],[0,9],[14,5],[7,13],[-7,13]],'#df9bd6');break
     case 'compass':
       ring(0,-14,3,null,gold,2);ring(0,1,13,gold,dark,2)
       ring(0,1,10,'#0f5664',ochre,1.4)
       c.rotate(.46);poly([[-3,1],[0,-9],[3,1]],'#ff7152',null);poly([[-3,1],[0,11],[3,1]],cream,null)
       ring(0,1,2,gold,dark);break
     case 'key':
       c.rotate(.65);line(0,-4,0,15,ochre,6);line(0,-4,0,15,gold,3)
       for(const y of [7,13])line(0,y,6,y,gold,4)
       ring(0,-8,6.3,null,ochre,5);ring(0,-8,6.3,null,gold,3.3);break
     case 'bell':
       ring(0,-11,3,null,gold,2.6);ring(0,10,4,ochre,dark)
       poly([[-12,9],[-8,3],[-7,-5],[-4,-9],[4,-9],[7,-5],[8,3],[12,9]],'#ef9d37')
       line(-11,8,11,8,gold,4);line(-4,1,-3,-5,cream,2.3);break
     case 'star':
       ring(0,0,13,'#1c778c',gold,1.5)
       poly(Array.from({length:10},(_,j)=>[Math.sin(tau*j/10)*(j%2?6:15),-Math.cos(tau*j/10)*(j%2?6:15)]),gold,ochre,1.4)
       ring(0,0,4,cream);break
     case 'lens':
       ring(0,0,13,'#65d8e5',gold,3)
       for(let j=-2;j<=2;j++)line(-9+Math.abs(j),j*4,9-Math.abs(j),j*4,'#287f9c',1.5)
       line(-6,1,0,-8,white,2.2);ring(5,5,2.3,white);break
     case 'gear':
       for(let j=0;j<8;j++){c.rotate(tau/8);box(-2.5,8,5,7,1,gold,ochre,1)}
       ring(0,0,10.8,ochre,gold,2);ring(0,0,4.8,dark,cream,1.6);break
   }
   c.restore()
 }
 function pickup(a,t){
   const x=a.x,y=a.y+Math.sin(t*3+a.id)*2.8
   const r=22+Math.cos(t*4)*1.5
   ring(x,a.y,r+6,'rgba(255,196,65,.16)')
   ring(x,a.y,r,'rgba(9,37,53,.87)',gold,1.9)
   for(const f of [1,-1]){
     const u=x+f*r*.79,v=a.y-f*r*.63,d=4+Math.sin(t*5+f)*2
     line(u-d,v,u+d,v,cream,1.6);line(u,v-d*1.4,u,v+d*1.4,cream,1.6)
   }
   badge(x,y,a.icon,1.08)
 }
 function toast(top){
   if(!s.findLeft||s.mode!=='play'||s.noticeTime>0)return
   const a=s.relics.find(q=>q.name===s.findName)
   if(!a)return
   const y=top+104
   c.save();c.globalAlpha=Math.min(1,s.findLeft*4)
   box(14,y-20,193,40,14,'rgba(6,32,49,.95)',gold,1.3)
   badge(38,y,a.icon,.87)
   label(a.name,61,y+1,14,cream,true,'left')
   label(s.findNumber+' / '+s.relics.length,179,y+1,14,gold,true)
   c.restore()
 }
 function album(i,y){
   const q=s.progress(i),saved=s.album[i],open=i<=s.unlocked
   const page=(x,n)=>{
     if(n<0||n>=s.routes.length)return
     box(x-21,y+99,42,40,12,'#14475c','#3d7785')
     const j=n<i?-1:1
     for(const k of [-1,1])line(x-j*3,y+119+7*k,x+j*4,y+119,mint,2.3)
     register('album'+n,x-23,y+96,46,46)
   }
   page(67,i-1);page(323,i+1)
   label('0'+(i+1)+'  '+s.routes[i].name+'   '+q.found+' / '+q.total,195,y+119,15,white,true)
   q.list.forEach((a,j)=>{
     const cy=y+170+j*55,found=!!(q.mask&a.bit),pending=found&&!(saved&a.bit)
     box(41,cy-24,308,50,11,found?'#124558':'#0d384c')
     ring(68,cy,19,dark,found?gold:'#3d6575')
     if(found)badge(68,cy,a.icon)
     else label('?',68,cy+1,18,'#6992a1',true)
     label(found?a.name:open?'尚未发现':'未解锁',98,cy-8,14,found?gold:pale,true,'left')
     if(pending)label('待存档',318,cy-8,11,mint,true)
     label(found?a.story:open?(a.d==null?'找找偏离航道的小屋。':'留意沿途闪烁的金光。'):'通过上一关后可以探索。',98,cy+11,11.8,pale,false,'left')
   })
   label('抵达终点后存档，收集占完成度的 30%',195,y+320,12,pale)
 }
 function result(y){
   const q=s.progress(),all=q.score===100
   const time=s.elapsed.toFixed(1)+' 秒'
   label((s.record?'新纪录  ':'用时  ')+time+'     击退 '+s.kills+'     受击 '+s.hits+'     到达余氧 '+Math.ceil(s.arrivalAir)+'%',195,y+127,12.5,pale)
   box(44,y+145,302,114,16,'#0d4051','#27647a')
   label('本关完成度',60,y+167,14,white,true,'left')
   if(q.added)label('本次新收 '+q.added+' 件',192,y+167,12,gold,true)
   label(q.score+'%',326,y+167,24,all?gold:mint,true,'right')
   box(60,y+185,270,6,3,dark)
   box(60,y+185,270*q.score/100,6,3,all?gold:mint)
   const names=['送达',s.route.par+'秒内','无伤','收集 '+q.found+'/'+q.total]
   const values=[50,10,10,30*q.found/q.total]
   names.forEach((name,j)=>{
     const x=57+[0,58,132,191][j],ok=j===3?q.found===q.total:s.stamps[s.level]&(1<<j)
     ring(x+4,y+211,4,ok?gold:dark,ok?gold:'#90b3bc',1)
     label(name,x+13,y+211,12.5,ok?cream:pale,true,'left')
     label((j===3||ok?values[j]:0)+'%',x+13,y+233,14,ok?gold:pale,true,'left')
   })
 }
 return {badge,pickup,toast,album,result}
}