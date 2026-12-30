'use strict'
const {cutView}=require('./channels')
const abyss=require('./abyss-art')
const kiln=require('./kiln-art')
// 已走过的地形保持可见。怪物索敌仍用当前视野，避免隔墙开火。
function terrainView(s,cut,loc){
 const live=cutView(s,cut,loc),known=s.exploration?.knownCut?.(cut)
 if(!known)return live
 const merged=[]
 for(const [lo,hi] of live.concat(known).sort((a,b)=>a[0]-b[0])){
   const prev=merged[merged.length-1]
   if(prev&&lo<=prev[1]+1e-6)prev[1]=Math.max(prev[1],hi)
   else merged.push([lo,hi])
 }
 return merged
}
function visibleCut(s,e,windows=terrainView(s,e.cut,s.sea.locate(s.p))){
 const out=[]
 for(const [from,to] of windows){
   const lo=Math.max(0,from-e.offset),hi=Math.min(e.len,to-e.offset)
   if(hi>lo)out.push([lo,hi])
 }
 return out
}
function visibleGate(s,w){
 const e=w.axis
 if(!e||e.kind!=='cut')return true
 const u=(w.x-e.a.x)*e.ux+(w.y-e.a.y)*e.uy
 return visibleCut(s,e).some(([lo,hi])=>u>=lo&&u<=hi)
}
module.exports=function createSeascape(c,makeCanvas,coast){
 const tau=2*Math.PI
 const palettes=[
   ['#061f33','#113653','#23607b','#fbbb68','#12526b','#19677d','#68c2c2','#ffdc84'],
   ['#062237','#143d51','#234c5d','#e2b96f','#236074','#287083','#78b3b0','#ffc667'],
   ['#082238','#183c54','#27605a','#84d7a7','#116465','#1a7977','#8cd4b6','#ff926e'],
   ['#0e1d32','#432f37','#905032','#ffbd78','#315466','#306275','#b99474','#ff9557'],
   ['#101b39','#282852','#3d4b77','#9eaffc','#203f69','#265579','#71b4dc','#55ede2']
 ]
 palettes.push(...abyss.palettes,...kiln.palettes)
 const random=n=>{const k=Math.sin(n*377.22+7.17)*5713.68;return k-Math.floor(k)}
 function brush(c){
   function disk(x,y,r,f,k,w=1){c.beginPath();c.arc(x,y,r,0,tau);if(f){c.fillStyle=f;c.fill()}if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}}
   function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
   function line(x,y,u,v,k,w){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
   function coral(x,y,n,z,bright){
     c.save();c.translate(x,y);c.rotate(n);c.scale(z,z)
     for(let j=-2;j<=2;j++){
       const x=j*6,y=-12-random(n+j)*19
       line(0,0,x,y,bright?'#cc6356':'#285467',4)
       line(x*.57,y*.57,x+7,y+6,bright?'#f6816a':'#285467',3)
       disk(x,y,2,bright?'#ffd49d':'#7fbcaa')
     }
     for(let j=-1;j<=1;j++)disk(j*7,2,5+random(n+j)*3,'#134357','#286572')
     c.restore()
   }
   return {disk,line,rect,coral}
 }
 const {disk,line,rect,coral}=brush(c)
 // 缓存两块可平铺的静态材质。每次只保留当前关卡的画布，路线、视野及水雾仍逐帧绘制。
 function textures(){
   let level=-1,rock,floor,fronds,rail,disabled=!makeCanvas
   function paint(old,w,h,fn){
     const layer=old||makeCanvas(w*2,h*2)
     if(!layer||layer===c.canvas)throw Error('需要独立画布')
     if(layer.width!==w*2)layer.width=w*2
     if(layer.height!==h*2)layer.height=h*2
     const a=layer.getContext('2d')
     a.setTransform(2,0,0,2,0,0);a.lineCap='round';a.lineJoin='round'
     fn(a)
     return layer
   }
   function prepare(i){
     if(disabled||i===level)return
     const p=palettes[i]
     try{
       rock=paint(rock,602,609,a=>rocks(a,i,p,0,0,602,609,true))
       const span=i===3?510:520
       floor=paint(floor,span,span,a=>tiles(a,i,p,0,0,span,span,true))
       if(i===2&&!fronds)fronds=paint(null,80,40,a=>{
         const {coral}=brush(a)
         coral(20,10,Math.PI,.68,true);coral(60,30,0,.68,true)
       })
       if(i>=10)rail=paint(rail,112,56,a=>kiln.railSheet(a,i))
       level=i
     }catch(e){fallback()}
   }
   function release(){level=-1;rock=floor=fronds=rail=null}
   function fallback(){disabled=true;release()}
   function cover(buffer,L,T,R,B){
     if(!buffer)return false
     // 每张材质的外沿重叠半个逻辑像素，避免镜头停在半像素时出现细缝。
     const w=buffer.width/2,h=buffer.height/2
     try{
       for(let x=Math.floor(L/w)*w;x<R;x+=w)for(let y=Math.floor(T/h)*h;y<B;y+=h)
         c.drawImage(buffer,x-.25,y-.25,w+.5,h+.5)
       return true
     }catch(e){fallback();return false}
   }
   return {prepare,release,get rail(){return rail},background:(...b)=>cover(rock,...b),floor:(...b)=>cover(floor,...b),
     coral(x,y,side){
       if(!fronds)return false
       c.drawImage(fronds,side<0?0:80,0,80,80,x-20,y-(side<0?10:30),40,40)
       return true
     }}
 }
 const material=textures()
 // 栏杆和水道的相交关系在同一张地图里固定。按原始航段缓存，不用雾裁切后的临时边作键。
 const rails=new WeakMap()
 function hasRail(sea,e,n,side,y){
   const edge=e.source||e
   let marks=rails.get(edge)
   if(!marks)rails.set(edge,marks=new Map())
   const key=n*side
   if(!marks.has(key))marks.set(key,!sea.water(edge.a.x+n*edge.ux-y*edge.uy,edge.a.y+n*edge.uy+y*edge.ux,28))
   return marks.get(key)
 }
 function rocks(ctx,i,p,L,T,R,B,repeat=false){
   if(i>=10)return kiln.rocks(ctx,i,p,L,T,R,B,repeat)
   if(i>=5)return abyss.rocks(ctx,i,p,L,T,R,B,repeat)
   const {rect,disk,coral}=brush(ctx)
   rect(L,T,R-L,B-T,p[0])
   for(let a=Math.floor(L/86)-1;a<=R/86+1;a++)for(let b=Math.floor(T/87)-1;b<=B/87+1;b++){
     const u=repeat?(a+7)%7:a,v=repeat?(b+7)%7:b
     const n=random(u*314+v),x=a*86+n*40,y=b*87+random(v*101+u)*50
     disk(x,y,19+n*32,'rgba(21,62,79,.56)','#164158',1.2)
     for(let j=0;j<4;j++)disk(x+Math.sin(n*j*12)*20,y+Math.cos(n*j*14)*17,6+random(v+u+j)*16,j%2?'#0a2d40':'#0c3348')
     if(n>.68||i===2)coral(x,y,n*2-1,n*.55+.58,i===2||n>.87)
   }
 }
 function tiles(ctx,i,p,L,T,R,B,repeat=false){
   if(i>=10)return kiln.floor(ctx,i,p,L,T,R,B,repeat)
   if(i>=5)return abyss.floor(ctx,i,p,L,T,R,B,repeat)
   const {rect,disk,line}=brush(ctx)
   rect(L,T,R-L,B-T,p[4])
   const step=i===3?34:52,count=i===3?15:10
   for(let row=Math.floor(T/step)-1;row<B/step+1;row++)for(let col=Math.floor(L/step)-1;col<R/step+1;col++){
     const u=repeat?(col+count)%count:col,v=repeat?(row+count)%count:row
     const x=col*step,y=row*step,n=random(v*209+u)
     if(i===2){
       if(n>.4)disk(x+24,y+23,6+n*20,'rgba(67,173,148,.14)')
       for(let j=0;j<4;j++)disk(x+random(n+j)*51,y+random(u+j)*51,n*2+.7,j%2?'#3b9388':'#195956')
       if(n>.85){
         for(let j=-2;j<=2;j++)line(x+21,y+25,x+21+Math.sin(j*1.26)*7,y+25+Math.cos(j*1.26)*7,'#88b88e',3)
       }
     }else if(i===3){
       rect(x,y,step-1,step-1,n>.43?p[4]:p[5]);rect(x,y+1,step,2,'#4c7781');rect(x,y+32,step,2,'#173a50')
       if(n>.6){rect(x+1,y,2,step,'#122d43');disk(x+7,y+6,1.7,'#8a9a91');disk(x+7,y+26,1.7,'#93a198')}
       if(n<.32)for(let j=0;j<4;j++)rect(x+2+j*5,y+6,3,20,'#1c4558')
     }else{
       rect(x,y,step-1,step-1,n>.52?p[4]:p[5])
       rect(x,y,51,1,'#588b9a');rect(x,y+50,51,2,'rgba(4,29,48,.32)');rect(x+49,y,3,52,'rgba(4,29,48,.28)')
       disk(x+6,y+6,1.6,p[6]);disk(x+45,y+45,1.6,'#0c3749')
       if(i===4){
         line(x+1,y+24,x+14,y+24,'#3478a2',2);line(x+14,y+24,x+23,y+14,'#3478a2',2)
         disk(x+24,y+14,2.4,n>.62?p[7]:'#6a86a9')
       }else if(n>.86){
         disk(x+25,y+26,14,'#12394d','#51909b',2)
         for(let j=-2;j<=2;j++)line(x+17,y+26+j*4,x+33,y+26+j*4,'#306074',2.7)
       }
     }
   }
 }
 // 其他章节和图片未就绪时保留原绘制路径。
 function built(s,L,T,R,B,t,edges,halls,vis){
   const i=s.level,p=palettes[i]
   // 每个胶囊都按顺时针描出，交叠处仍为同一块可通行地面。
   function region(extra,color){
     c.beginPath()
     for(const {a,b,angle,ux,uy,r:radius,fadeA,fadeB} of edges){
       const r=radius+extra
       c.moveTo(a.x+uy*r,a.y-ux*r);c.lineTo(b.x+uy*r,b.y-ux*r)
       if(fadeB)c.lineTo(b.x-uy*r,b.y+ux*r)
       else c.arc(b.x,b.y,r,angle-tau/4,angle+tau/4)
       c.lineTo(a.x-uy*r,a.y+ux*r)
       if(!fadeA)c.arc(a.x,a.y,r,angle+tau/4,angle+tau*.75)
       c.closePath()
     }
     for(const a of halls){const r=a.r+extra;c.moveTo(a.x+r,a.y);c.arc(a.x,a.y,r,0,tau);c.closePath()}
     if(color){c.fillStyle=color;c.fill()}
   }
   // 等图片解码的几帧直接画回退场景，避免临时分配两张约 10 MiB 的双倍纹理。
   if(!coast?.loading)material.prepare(i)
   else material.release()
   if(!material.background(L,T,R,B))rocks(c,i,p,L,T,R,B)
   // 鱼群仍随时间游动。相同的描边合并成两次提交。
   for(let tail=0;i<5&&tail<2;tail++){
     c.beginPath()
     for(let a=Math.floor(L/86)-1;a<R/86+1;a++)for(let b=Math.floor(T/87)-1;b<B/87+1;b++){
       const n=random(a*314+b)
       if(n>=.32)continue
       const x=a*86+n*40+6*Math.cos(t*1.1+n),y=b*87+random(b*101+a)*50
       for(let j=0;j<4;j++){
         const u=x+j*8,v=y+Math.sin(j*1.8+t*.7)*12
         c.moveTo(u-3,v);c.lineTo(tail?u-6:u+3,tail?v-2:v-1)
       }
     }
     c.strokeStyle='#52979f';c.lineWidth=tail?1.5:3;c.stroke()
   }
   region(26,'#031624');region(22,p[2]);region(19,p[1]);region(12,p[2]);region(8,'#133340')
   region(4,p[3]);region(1,'#051b2e');region(0,p[4])
   c.save();c.clip()
   if(!material.floor(L,T,R,B))tiles(c,i,p,L,T,R,B)
   c.restore()
   for(const e of edges){
     c.save();c.translate(e.a.x,e.a.y);c.rotate(e.angle)
     const k=e.kind==='cut'?'#7affcd':p[7]
     // 地砖、铆钉和珊瑚锚在原来的位置，不随视野边界移动。
     const trim=e.trim||0
     for(let n=24+52*Math.ceil((trim-24)/52);n<trim+e.len;n+=52){
       const u=n-trim
       if(!vis(e.a.x+u*e.ux,e.a.y+u*e.uy,e.r+60))continue
       for(const side of [-1,1]){
         const y=(e.r-12)*side
         if(i>=10){
           // 岔路和宽货场内部没有栏杆；只沿水域外沿挂灯。
           const x0=e.a.x+u*e.ux-y*e.uy,y0=e.a.y+u*e.uy+y*e.ux
           // 以护栏本身的位置剔除屏外及首领房底下的灯具，保留会伸出边缘的灯光。
           const pad=i>=15?60:30
           if(!vis(x0,y0,pad))continue
           const b=s.boss
           if(b?.active&&Math.abs(x0-b.cx)+pad<175&&Math.abs(y0-b.cy)+pad<188)continue
           if(hasRail(s.sea,e,n,side,y))kiln.rail(c,i,k,u,y,side,n,t,material.rail)
           continue
         }
         if(i>=5){abyss.rail(c,i,k,u,y,side,n,t);continue}
         if(i===2){
           disk(u,y,4,'#39877c','#93cfaa',1.5);disk(u+7,y+side*3,2,'#a5deb0')
           if(random(n)>.7&&!material.coral(u,y,side))coral(u,y,side<0?Math.PI:0,.68,true)
         }else{
           rect(u-15,y-3,32,6,'#163c4e');rect(u-14,y-1.5,25,3,k)
           if(i===3){
             c.beginPath()
             for(let j=0;j<4;j++){c.moveTo(u-8+j*6,y+side*6);c.lineTo(u-2+j*6,y+side*11)}
             c.strokeStyle=k;c.lineWidth=2.5;c.stroke()
           }
         }
       }
     }
     c.restore()
   }
   for(const h of halls){
     const room=h.kind==='room',r=h.r
     disk(h.x,h.y,r-12,room?'#204d5d':'rgba(18,56,70,.19)',room?'#f3c277':p[6],2)
     disk(h.x,h.y,r-20,null,room?'#689794':p[4],3)
     for(let major=0;major<2;major++){
       const radius=major?3:1.8
       c.beginPath()
       for(let j=0;j<28;j++){
         if((j%7===0)!==!!major)continue
         const a=j*tau/28,x=h.x+Math.cos(a)*(r-16),y=h.y+Math.sin(a)*(r-16)
         c.moveTo(x+radius,y);c.arc(x,y,radius,0,tau)
       }
       c.fillStyle=p[major?7:6];c.fill()
     }
     if(room){
       for(const j of [-1,1]){
         c.save();c.translate(h.x+j*64,h.y)
         rect(-13,-32,26,64,'#092638');rect(-11,-29,22,58,'#40646a')
         for(let z=-1;z<=1;z++){
           const v=z*19
           rect(-9,v-8,18,17,'#183a45')
           if((i===1&&j<0)||(i===3&&j>0)){
             rect(-7,v-7,14,14,'#bb7841');rect(-6,v-6,12,10,'#9f613a')
             rect(-4,v-4,8,4,'#f5e6bc');rect(-2,v+2,5,2,'#482b21')
           }else if(i===2||j===1){
             disk(0,v,7,'#143849','#6ba4a5',1.5)
             disk(0,v,5,i===2?'#2fada4':'#567c91');disk(-2,v-2,2,'#a1fce0')
           }else{
             rect(-6,v-5,12,10,'#173d5d');for(let r=0;r<3;r++)rect(-5+r*4,v+3-r*2,2,2+r*2,r===2?'#ffb143':'#7ffbd5')
           }
         }
         c.restore()
       }
       c.save();c.translate(h.x,h.y);c.rotate(h.angle+Math.PI/2)
       for(const j of [-1,1]){
         rect(j*49-6,73,12,32,'#062334');rect(j*49-3,76,6,26,'#ffd47a')
         line(j*41,-60,j*20,-72,p[6],5)
       }
       c.restore()
     }
   }
 }
 return function field(s,L,T,W,H,t){
   const i=s.level,p=palettes[i],R=L+W,B=T+H
   const vis=(x,y,r)=>x>=L-r&&x<=R+r&&y>=T-r&&y<=B+r
   const natural=coast?.ready(i),margin=natural?222:54
   const edges=[],fog=[],windows=new Map(),loc=s.sea.locate(s.p)
   for(const cut of s.sea.cuts){
     const ranges=terrainView(s,cut,loc)
     windows.set(cut,ranges)
     // 用雾边前后两点之间的方向，让水雾在弯道平滑转向。
     for(const [lo,hi] of ranges)for(const u of [lo,hi]){
       const opacity=Math.min(1,(Math.min(u,cut.len-u)-78)/76)
       if(opacity<=0)continue
       const a=cut.at(u),b=cut.at(u+60),d=cut.at(u-60)
       const r=Math.max(...cut.parts.filter(e=>u>=e.offset-e.r&&u<=e.offset+e.len+e.r).map(e=>e.r))
       fog.push([a,Math.atan2(b.y-d.y,b.x-d.x)+(u===lo?Math.PI:0),r,opacity])
     }
   }
   for(const e of s.sea.edges){
     const r=e.r+margin
     if(Math.max(e.a.x,e.b.x)<L-r||Math.min(e.a.x,e.b.x)>R+r||Math.max(e.a.y,e.b.y)<T-r||Math.min(e.a.y,e.b.y)>B+r)continue
     if(e.kind!=='cut'){edges.push(e);continue}
     const at=u=>({x:e.a.x+u*e.ux,y:e.a.y+u*e.uy})
     const ranges=windows.get(e.cut)
     for(const [lo,hi] of visibleCut(s,e,ranges)){
       const fadeA=ranges.some(([start])=>start>0&&Math.abs(start-e.offset-lo)<1e-6)
       const fadeB=ranges.some(([,end])=>end<e.cut.len&&Math.abs(end-e.offset-hi)<1e-6)
       edges.push({...e,source:e,a:at(lo),b:at(hi),len:hi-lo,trim:lo,fadeA,fadeB})
     }
   }
   const halls=s.sea.halls.filter(h=>vis(h.x,h.y,h.r+(natural?margin:40)))
   if(natural){
     material.release()
     coast.draw(s,L,T,W,H,t,edges,halls,windows)
   }
   else built(s,L,T,R,B,t,edges,halls,vis)
   // 在可见端点把水道及其描边一起隐入深水，不画表示尽头的圆弧挡墙。
   for(const [a,angle,r,opacity] of fog){
     if(!vis(a.x,a.y,r+110))continue
     c.save();c.translate(a.x,a.y);c.rotate(angle);c.scale(1,1.45)
     // 雾从未知一侧开始渐隐，不让整团深色水雾盖到已经游过的路上。
     c.beginPath();c.rect(-22,-r-45,r+180,r*2+90);c.clip()
     c.globalAlpha=opacity
     const inner=Math.hypot(42,(r+27)/1.45),outer=inner+46
     const haze=c.createRadialGradient(42,0,inner,42,0,outer)
     haze.addColorStop(0,p[0]);haze.addColorStop(.52,'rgba(9,49,70,.66)')
     haze.addColorStop(1,'rgba(21,88,102,0)')
     const veil=c.createLinearGradient(-22,0,3,0)
     veil.addColorStop(0,'rgba(4,29,44,0)');veil.addColorStop(1,p[0])
     rect(-22,-r-18,25,2*r+36,veil)
     c.beginPath();c.rect(2,-r-45,r+180,r*2+90);c.clip()
     disk(42,0,outer,haze)
     const tint=c.createRadialGradient(2,0,0,2,0,r*.95)
     tint.addColorStop(0,'rgba(56,155,164,.28)');tint.addColorStop(1,'rgba(38,104,127,0)')
     disk(2,0,r*.95,tint)
     c.restore()
   }
   if(natural){
     if(i>=10)kiln.overlay(c,s,L,T,W,H,t)
     else if(i>=5)require('./trench-scene').drift(c,i,L,T,W,H,t)
     if(i>=5)abyss.hazards(c,s,L,T,W,H)
     return
   }
   if(i>=10)kiln.overlay(c,s,L,T,W,H,t)
   if(i>=5)return abyss.overlay(c,s,L,T,W,H,t)
   const g=c.createLinearGradient(0,T,0,B)
   g.addColorStop(0,'rgba(170,255,238,.155)');g.addColorStop(1,'rgba(75,202,231,.0)')
   for(let j=0;j<6;j++){
     const x=L+j*116+Math.cos(t*.54+j)*22
     c.beginPath();c.moveTo(x,T);c.lineTo(x+43,T);c.lineTo(x-256,B);c.lineTo(x-320,B);c.closePath();c.fillStyle=g;c.fill()
   }
 }
}
module.exports.visibleCut=visibleCut
module.exports.visibleGate=visibleGate
