'use strict'
// 三片海域的岸线。远海跟着镜头缓慢移动，近处的礁石和设施固定在原水道坐标上。
// 画面采样只读关卡数据，不消耗生成地图、掉落或敌人使用的随机数。
const trench=require('./trench-scene')
const kiln=require('./kiln-scene')
const files=['art/coast.png','art/basalt.jpg','art/shoal.jpg','art/shelf.jpg','art/ledges.png','art/harbor-stations.png']
const sites=[
 // 各地的礁丛、沿岸地标、近岩罩色和水色。图集每行四格，前三行为礁丛。
 {reef:[0,1,2,1,0,6],marks:[12,13,15],stone:'#00476570',water:'#00ceaf24',lip:'#54d4de'},
 {reef:[1,9,6,0,9,2],marks:[14,15,16],stone:'#11376164',water:'#00a5a01c',lip:'#41b9d0'},
 {reef:[7,4,5,6,2,5],marks:[19,17,18],stone:'#111a5550',water:'#0091a914',lip:'#76c8ff'},
 {reef:[8,1,4,9,8,3],marks:[20,21,16],stone:'#06193080',water:'#04253c84',lip:'#53aec5'},
 {reef:[3,10,6,11,3,10],marks:[11,23,10],stone:'#11074766',water:'#200e5d4a',lip:'#899fff'},
 ...trench.sites,...kiln.sites
]
const tau=Math.PI*2
function noise(seed){
 const v=Math.sin(seed*41.53+18.3)*5214.345
 return v-Math.floor(v)
}
const pick=(list,n)=>list[Math.floor(noise(n)*list.length)]

// 同一条岸线有不规则的岩层、薄亮边和背阴面。只让最里一层起伏约两像素。
// 捷径雾端的直切口不加半圆，避免越过已经探索的部分。
function shore(part){
 const points=[]
 function point(x,y,dx,dy){
   const u=x+dx*part.r,v=y+dy*part.r
   const n=noise(u*.3+v*.7),s=noise(v*.07-u*.11)
   const r=n*4-2
   points.push([u+dx*r,v+dy*r,dx,dy,2+5*s,9+12*n+11*s])
 }
 function arc(p,angle,span){
   const count=Math.ceil(part.r*span/17)
   for(let j=0;j<count;j++){
     const a=angle+j*span/count
     point(p.x,p.y,Math.cos(a),Math.sin(a))
   }
 }
 if(!part.a)arc(part,0,tau)
 else{
   const {a,b,ux,uy,len,angle,fadeA,fadeB}=part
   // 采样锚在原水道起点，探索推进时不要让已经露出的岩面蠕动。
   const start=part.trim||0,end=start+len
   const first=(Math.floor(start/18)+1)*18,last=(Math.ceil(end/18)-1)*18
   point(a.x,a.y,uy,-ux)
   for(let j=first;j<end;j+=18)point(a.x+ux*(j-start),a.y+uy*(j-start),uy,-ux)
   if(!fadeB)arc(b,angle-tau/4,tau/2)
   else point(b.x,b.y,uy,-ux)
   point(b.x,b.y,-uy,ux)
   for(let j=last;j>start;j-=18)point(a.x+ux*(j-start),a.y+uy*(j-start),-uy,ux)
   if(!fadeA)arc(a,angle+tau/4,tau/2)
   else point(a.x,a.y,-uy,ux)
 }
 return points
}

module.exports=function createCoast(main,image,layer){
 let c=main
 const profiles=new WeakMap(),gardens=new WeakMap()
 let art=[],region=null
 function ready(i){
   const next=!sites[i]||i<5?null:i<10?trench:kiln
   if((!sites[i]&&art.length)||next!==region){
     // 各章图集按需解码。旧回调只会写入已弃用的数组，不能盖住新章的海景。
     region=next;art=[];surface=cache=null
   }
   if(!sites[i]||!image||!c.drawImage)return false
   const images=art,sea=i<3?2:3
   const bank=region?region.files:files
   for(let k=0;k<bank.length;k++)if(images[k]===undefined&&(region||k<2||k===sea||k>=4)){
     images[k]=null
     image(bank[k],img=>{images[k]=img?.width&&img.height?img:false})
   }
   return region?!!(art[0]&&art[1]&&art[2]):!!(art[0]&&art[1]&&art[sea]&&art[4])
 }
 function fill(x,y,w,h,color){
   c.fillStyle=color;c.fillRect(x,y,w,h)
 }
 function haze(x,y,r,color){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)')
   fill(x-r,y-r,2*r,2*r,g)
 }
 function tile(texture,L,T,W,H,size,speed){
   // 只绘制视窗中的源矩形，避免在狭小的手机视口上反复铺整幅远景。
   const u=L*speed+193,v=T*speed+106
   const k=texture.width/size
   for(let x=Math.floor(u/size)*size;x<u+W;x+=size){
     for(let y=Math.floor(v/size)*size;y<v+H;y+=size){
       const a=Math.max(u,x),b=Math.max(v,y),w=Math.min(u+W,x+size)-a,h=Math.min(v+H,y+size)-b
       if(w>0&&h>0)c.drawImage(texture,(a-x)*k,(b-y)*k,w*k,h*k,L+a-u,T+b-v,w+.65,h+.65)
     }
   }
 }
 function sprite(id,x,y,size,flip=false){
   const cols=region===kiln?8:region===trench?6:4,cell=art[0].width/cols
   if(flip){c.save();c.translate(x,y);c.scale(-1,1);x=y=0}
   c.drawImage(art[0],id%cols*cell,Math.floor(id/cols)*cell,cell,cell,x-size*.5,y-size*.5,size,size)
   if(flip)c.restore()
 }
 function school(L,T,W,H,t){
   // 远处鱼群沿水层游动，个体远小于能交互的小兵。
   const x0=L*.47-t*10,y0=T*.47
   c.beginPath()
   for(let a=Math.floor((x0-295)/370);a<=(x0+W)/370;a++){
     for(let b=Math.floor((y0-242)/284);b<=(y0+H+25)/284;b++){
       const n=a*121+b*43,x=L+a*370-x0+noise(n)*206,y=T+b*284-y0+noise(n+13)*211
       for(let j=0;j<12;j++){
         const u=x+noise(n+j*17)*85,v=y+noise(n+j*7)*21+Math.sin(t*1.7+j)*2-(u-x)*.21
         const s=1+noise(n+j)
         c.moveTo(u-2*s,v+.25*s);c.quadraticCurveTo(u,v-1.5*s,u+1.6*s,v-.28*s)
         c.lineTo(u-s,v+.5*s);c.lineTo(u-2.4*s,v+1.1*s)
       }
     }
   }
   c.fillStyle='rgba(158,255,250,.38)';c.fill()
 }
 function water(i,L,T,W,H,t){
   if(region){
     region.water(c,art[1],i,L,T,W,H,t)
     if(i===5)school(L,T,W,H,t)
     if(region===kiln&&(i<12||i===14||i>=16)){
       c.save();c.globalAlpha*=.56;school(L,T,W,H,t);c.restore()
     }
     return
   }
   tile(art[i<3?2:3],L,T,W,H,732,.42)
   fill(L,T,W,H,sites[i].water)
   const shade=c.createLinearGradient(0,T,0,T+H*.84)
   shade.addColorStop(0,i===0?'#00f4ce43':'#058ac332')
   shade.addColorStop(.56,'#04245620');shade.addColorStop(1,'#04133d82')
   fill(L,T,W,H,shade)
   school(L,T,W,H,t)
   const veil=c.createLinearGradient(0,T,0,T+H*.78)
   veil.addColorStop(0,i<3?'rgba(159,255,239,.16)':'rgba(121,192,255,.12)')
   veil.addColorStop(1,'rgba(135,233,255,0)')
   c.fillStyle=veil;c.beginPath()
   const drift=Math.sin(t*.4)*17-L*.12
   for(let j=Math.floor((-drift-140)/197);j*197+drift<W+H*.6;j++){
     const x=L+j*197+drift+noise(j)*73,d=H*(.46+noise(j+7)*.14)
     c.moveTo(x,T);c.lineTo(x+9,T);c.lineTo(x-d+6,T+H);c.lineTo(x-d-13,T+H)
     c.moveTo(x+19,T);c.lineTo(x+54,T);c.lineTo(x-d+58,T+H);c.lineTo(x-d+15,T+H)
   }
   c.fill()
 }
 // 装饰沿真正露在水道外的岸线生长。岔口、重叠大厅和捷径交界处不放挡路的景物。
 function garden(part,sea,i){
   const site=sites[i],out=[]
   const seed=part.a?part.a.x*.63+part.a.y+part.angle:part.x-part.y
   function plant(u,x,y,dx,dy,n,mark){
     if(part.kind==='inlet'&&u<130)return
     // 热泉和绞索的端部要留给预警灯和机关本体。
     if(region&&sea.zones?.some(z=>z.axis===part&&Math.abs((z.x-x)*part.ux+(z.y-y)*part.uy)<83))return
     // 茶街铺面沿水巷排开。两头的泊位给门和招牌让出一栋房子的距离。
     if(region===kiln&&mark&&part.kind==='main'&&(part.a.d+u<180||part.a.d+u>sea.length-180))mark=false
     const size=mark?(i>=16?103:84)+noise(n+32)*33:42+noise(n+82)*32
     const d=size*(mark ? .39 : .24+noise(n+85)*.48)
     x+=dx*(part.r+d);y+=dy*(part.r+d)
     if(sea.water(x,y,4-d))return
     const siteIndex=Math.floor((part.a?.d||0)/435+u/512)+(dx+dy>0?1:0)
     const id=mark?site.marks[siteIndex%site.marks.length]:pick(site.reef,n+3)
     if(region===kiln&&mark&&out.some(p=>p.id>=16&&Math.hypot(p.x-x,p.y-y)<size*1.2))return
     out.push({u,x,y,size,id,flip:noise(n+13)>.5})
     if(!mark&&noise(n*2)<.35){
       const offset=20+noise(n+7)*16
       const a=x+dy*offset+dx*9,b=y-dx*offset+dy*9
       if(!sea.water(a,b,-12))out.push({u,x:a,y:b,size:26+noise(n)*19,id:pick(site.reef,n+9)})
     }
   }
   if(part.a){
     for(const side of [-1,1]){
       let j=0
       for(let u=44+noise(seed+side)*55;u<part.len-24;j++){
         const n=seed+side*(j*41+7),mark=part.kind==='main'&&j%(i>=16?3:4)===Math.floor(noise(seed+side*7)*2)
         plant(u,part.a.x+part.ux*u,part.a.y+part.uy*u,-side*part.uy,side*part.ux,n,mark)
         u+=(mark?142:118)+noise(n+4)*96
       }
     }
   }else{
     const count=Math.floor(part.r*tau/138)
     for(let j=0;j<count;j++){
       const a=(j+noise(seed)*.77)*tau/count
       plant(0,part.x,part.y,Math.cos(a),Math.sin(a),seed+j*19,j%4===0)
     }
   }
   return out
 }
 function fringe(item){
   const {x,y,size,id,flip}=item
   const glow=region?region.glow[id]:id===13||id===16||id===22?'#ffc54875':id===23||id===10?'#32eeff6e':null
   if(glow)haze(x,y-5,size*.75,glow)
   c.fillStyle='rgba(1,11,44,.47)';c.beginPath()
   c.save();c.translate(x+2,y+size*.29);c.scale(1,.40);c.arc(0,0,size*.41,0,tau);c.fill();c.restore()
   sprite(id,x,y,size,flip)
 }
 function geology(i,L,T,W,H){
   if(region)region.slate(c,art[1],L,T,W,H)
   else tile(art[1],L,T,W,H,325,1)
   fill(L,T,W,H,sites[i].stone)
   // 离水道较远的零散礁丛保持低亮度，落在水道内的部分随后由水层盖住。
   c.save();c.globalAlpha*=.68
   for(let a=Math.floor((L-166)/184);a<=(L+W+50)/184;a++){
     for(let b=Math.floor((T-178)/194);b<=(T+H+50)/194;b++){
       const n=a*713+b*127
       if(noise(n)<.54)continue
       const x=a*184+noise(n+2)*116,y=b*194+noise(n+3)*128
       sprite(pick(sites[i].reef,n+5),x,y,41+noise(n+6)*47,noise(n+7)<.5)
     }
   }
   c.restore()
 }
 // 水平岩架与竖直崖面共享图集。倾斜水道选取最接近的方向，沉船不会倒悬。
 function ledge(i,x,y,ux,uy,side,len,n){
   const vertical=Math.abs(uy)>Math.abs(ux)
   const left=-uy*side<0
   const flip=vertical?!left:noise(n+3)>.5
   const sheet=region?art[2]:art[4]
   if(region)return region.ledge(c,sheet,i,x,y,ux,uy,vertical,flip,len,n,noise)
   const row=vertical?[noise(n)<.53?0:1,1,2,3,noise(n)<.52?2:3][i]:[0,0,1,2,3][i]
   const w=vertical?len*.34:len,h=vertical?len:len*.19
   c.save();c.translate(x,y)
   c.rotate(vertical?Math.atan(-ux/uy):Math.atan(uy/ux))
   if(flip)c.scale(-1,1)
   if(vertical){
     // 把连续崖壁的背缘收进母岩，避开矩形贴片的直角。
     c.beginPath();c.moveTo(w*.5,-h*.51)
     c.lineTo(-w*.08,-h*.48);c.lineTo(-w*.4,-h*.32)
     c.lineTo(-w*.2,-h*.36);c.lineTo(-w*.49,-h*.12)
     c.lineTo(-w*.3,-h*.15);c.lineTo(-w*.47,h*.05)
     c.lineTo(-w*.24,h*.02);c.lineTo(-w*.44,h*.22)
     c.lineTo(-w*.18,h*.18);c.lineTo(-w*.43,h*.42)
     c.lineTo(-w*.18,h*.38);c.lineTo(-w*.32,h*.5)
     c.lineTo(w*.5,h*.42);c.closePath();c.clip()
     c.drawImage(sheet,136*row,384,136,432,-w/2,-h/2,w,h)
   }else c.drawImage(sheet,0,96*row,544,96,-w/2,-h/2,w,h)
   c.restore()
 }
 function terraces(i,edges,L,T,W,H,sea){
   for(const e of edges){
     if(e.kind==='cut')continue
     const {a,ux,uy,len,r}=e
     const vertical=Math.abs(uy)>Math.abs(ux)
     for(const d of [-1,1]){
       const k=a.x*.47+a.y+d*31
       // 横向航道在竖屏上会露出较宽的岩体，背面再叠一层错开的远礁。
       if(!vertical&&len>170){
         c.save();c.globalAlpha*=.64
         for(let u=68+noise(k+12)*116;u<len;u+=318+noise(k+u)*232){
           const n=k+u,h=r+85+noise(n+40)*91
           const x=a.x+ux*u-uy*d*h,y=a.y+uy*u+ux*d*h
           if(x<L-175||x>L+W+175||y<T-175||y>T+H+175)continue
           const angle=e.angle+(noise(n)-.5)*.58
           const span=185+noise(n+1)*178
           // 深处的岩台不要穿过拐角、切进邻近的支流。盐池沿重力方向保持水平。
           if(region&&(sea.water(x,y,-93)||sea.water(x+ux*span*.44,y+uy*span*.44,-60)||
             sea.water(x-ux*span*.44,y-uy*span*.44,-60)))continue
           const tilt=i===8||region===kiln?0:angle
           ledge(i,x,y,Math.cos(tilt),Math.sin(tilt),d,span,n+2)
         }
         c.restore()
       }
       let j=0
       for(let u=12+noise(k)*58;u<len-86;j++){
         const n=k+j*49
         const w=Math.min(len-u+21,(vertical?158:214)+noise(n+5)*103+(region?(vertical?27:90):0))
         const m=u+w*.5,h=r+w*(vertical ? .126 : .065)+noise(n+11)*15
         const x=a.x+ux*m-uy*d*h,y=a.y+uy*m+ux*d*h
         if(x>L-w&&x<L+W+w&&y>T-w&&y<T+H+w)ledge(i,x,y,ux,uy,d,w,n)
         u+=w+noise(n+19)*77-20
       }
     }
   }
 }
 // 水层单独滚动，礁岸只在镜头走出留边、切关或捷径的可见段变化时重画。
 // 共用一个离屏画布，尺寸不跟随首领战的逐帧缩放改变。
 let surface=null,cache=null,canCache=!!layer
 // 站后可看见上一段水道。只加入绘画轮廓，绝不写入模型、视野或碰撞查询。
 const backwaters=new WeakMap()
 function approaches(s){
   let list=backwaters.get(s.sea)
   if(list)return list
   list=[]
   for(const a of [s.home,s.goal]){
     if(!a)continue
     const id=a.station??(s.level+(a===s.home?0:1))
     if(![1,2,4,11,12,14,16,17].includes(id))continue
     const angle=a.angle+Math.PI,ux=Math.cos(angle),uy=Math.sin(angle),r=84
     // 不连接附近的支路。狭窄处只保留闸后的一小段水湾。
     let len=0
     for(let d=232;d<=414;d+=26){
       if(s.sea.water(a.x+ux*d,a.y+uy*d,-r-12))break
       len=d
     }
     if(len)list.push({a,b:{x:a.x+len*ux,y:a.y+len*uy},kind:'inlet',ux,uy,len,angle,r})
   }
   backwaters.set(s.sea,list)
   return list
 }
 function fieldWater(s,L,T,W,H,t){
   water(s.level,L,T,W,H,t)
   for(const {a,b,ux,uy,len} of approaches(s)){
     if(a.x<L-len-120||a.x>L+W+len+120||a.y<T-len-120||a.y>T+H+len+120)continue
     const k=a===s.home?'rgba(2,13,42,.88)':'rgba(3,28,60,.58)'
     haze(b.x-ux*40,b.y-uy*40,len*.77,k)
   }
 }
 function draw(s,L,T,W,H,t,edges,halls,windows){
   if(canCache){
     try{
       const key=Array.from(windows.values()).join(';')
       if(!cache||cache.sea!==s.sea||cache.key!==key||L<cache.x||T<cache.y||L+W>cache.x+cache.w||T+H>cache.y+cache.h){
         const scale=1.75,w=Math.ceil((Math.max(W,390)+160)/32)*32,h=Math.ceil((H+160)/32)*32
         const x=Math.floor(L-(w-W)*.5),y=Math.floor(T-(h-H)*.5)
         if(!surface||surface.width<w*scale||surface.height<h*scale){
           surface=layer(w*scale,h*scale)
           if(!surface||surface===main.canvas)throw Error('无法创建独立的礁岸画布')
           if(surface.width!==w*scale)surface.width=w*scale
           if(surface.height!==h*scale)surface.height=h*scale
         }
         const pen=surface.getContext('2d')
         pen.setTransform(scale,0,0,scale,-x*scale,-y*scale)
         pen.clearRect(x,y,w,h)
         c=pen
         let lights
         try{lights=shoreline(s,x,y,w,h,t,edges,halls,true)}
         finally{c=main}
         cache={sea:s.sea,key,x,y,w,h,scale,lights}
       }
       const {x,y,scale}=cache
       fieldWater(s,L,T,W,H,t)
       c.drawImage(surface,(L-x)*scale,(T-y)*scale,W*scale,H*scale,L,T,W,H)
       if(region)region.lights(c,cache.lights,t,L,T,W,H)
       return
     }catch(_){
       canCache=false;surface=cache=null
     }
   }
   const lights=shoreline(s,L,T,W,H,t,edges,halls,false)
   if(region)region.lights(c,lights,t,L,T,W,H)
 }
 function shoreline(s,L,T,W,H,t,edges,halls,cutout){
   const i=s.level,site=sites[i],rims=[],plants=[]
   edges=edges.concat(approaches(s).filter(({a,len})=>a.x>L-len-180&&a.x<L+W+len+180&&a.y>T-len-180&&a.y<T+H+len+180))
   for(const part of edges.concat(halls)){
     // 只有雾端所在的那一小段会随探索改变，其余轮廓、植被均可复用。
     const source=part.source||part
     let rim=profiles.get(source)
     if(source!==part&&(part.trim>0||part.len<source.len||part.fadeA||part.fadeB))rim=shore(part)
     else if(!rim){rim=shore(source);profiles.set(source,rim)}
     rims.push(rim)
     let items=gardens.get(source)
     if(!items){items=garden(source,s.sea,i);gardens.set(source,items)}
     for(const item of items){
       const {u,x,y,size}=item
       if(part.source&&(u<part.trim||u>part.trim+part.len))continue
       if(x>L-size&&x<L+W+size&&y>T-size&&y<T+H+size)plants.push(item)
     }
   }
   function band(layer,d,color){
     c.beginPath()
     for(const rim of rims){
       for(let j=0;j<rim.length;j++){
         const p=rim[j],w=(layer?p[layer]:0)+d,x=p[0]+p[2]*w,y=p[1]+p[3]*w
         if(j)c.lineTo(x,y);else c.moveTo(x,y)
       }
       c.closePath()
     }
     if(color){c.fillStyle=color;c.fill()}
   }
   c.save()
   geology(i,L,T,W,H)
   band(5,1,'#05143d77')
   band(5,-2,'#4a8fea38')
   if(region){
     band(4,7,'#030d3188')
     band(4,4,site.lip+'31')
   }
   band(4,1,site.lip+'98')
   band(4,-.8,'#071e47')
   terraces(i,edges,L,T,W,H,s.sea)
   band(0,0)
   c.save();c.clip()
   if(cutout)c.clearRect(L,T,W,H)
   else fieldWater(s,L,T,W,H,t)
   c.restore()
   plants.sort((a,b)=>a.y-b.y)
   for(const item of plants)fringe(item)
   c.restore()
   if(region)return plants.filter(p=>p.size>=62&&region.beacons[p.id])
 }

 // 首次教学是独立直道。近岸只占两侧的窄边，栈桥投影沉在水层下。
 function pier(L,T,W,H,t){
   c.save()
   water(0,L,T,W,H,t)
   for(const side of [-1,1]){
     c.save();c.translate(195+side*175,0);c.scale(-side,1)
     const shade=c.createLinearGradient(-12,0,102,0)
     shade.addColorStop(0,'rgba(0,18,58,.72)');shade.addColorStop(1,'rgba(0,52,76,0)')
     fill(-30,T,135,H,shade)
     c.beginPath();c.moveTo(-35,T-64)
     for(let j=Math.floor(T/21)-1;j<=Math.ceil((T+H)/21)+1;j++)c.lineTo(noise(j*27+side)*9-5,j*21)
     c.lineTo(-35,T+H+64);c.closePath()
     c.strokeStyle=sites[0].lip;c.lineWidth=3;c.stroke()
     c.fillStyle='#102d60';c.fill()
     for(let j=Math.floor((T-391)/315);j<=(T+H+64)/315;j++){
       const y=j*315+side*42
       c.drawImage(art[4],side*j%3===0?136:0,384,136,432,-59,y,79,335)
       fringe({id:pick(sites[0].reef,j+side),size:52+noise(j+side)*23,x:-4,y:y+12})
     }
     c.restore()
   }
   c.restore()
 }
 // 蟹不让的海关与灯母的塔基只更换场地。门、灯号、封场时序和技能留给战斗层。
 function arena(b,t){
   if(region===trench)return trench.arena(c,art[1],b,t)
   const i=b.big?4:2,x=b.halfX,y=b.halfY
   c.save()
   c.beginPath()
   for(let side=0;side<4;side++){
     for(let j=0;j<18;j++){
       const d=9+noise(side*37+j)*13,q=j/9-1
       const u=[q*x,x+d,-q*x,-x-d][side],v=[-y-d,q*y,y+d,-q*y][side]
       if(!side&&!j)c.moveTo(u,v);else c.lineTo(u,v)
     }
   }
   c.closePath()
   c.lineJoin='round';c.strokeStyle='#08153a';c.lineWidth=9;c.stroke()
   c.save();c.clip()
   tile(art[1],-210,-230,420,460,290,1)
   c.restore()
   fill(-x-2,-y-2,x*2+4,y*2+4,sites[i].lip)
   c.save();c.beginPath();c.rect(-x,-y,x*2,y*2);c.clip()
   water(i,-x,-y,x*2,y*2,t)
   fill(-x,-y,x*2,y*2,b.big?'#00143979':'#012c4e80')
   if(b.big){
     c.save();c.rotate(t*.33)
     for(let j=0;j<2;j++){
       c.rotate(Math.PI)
       const g=c.createLinearGradient(0,0,215,0)
       g.addColorStop(0,'rgba(136,235,255,.04)');g.addColorStop(1,'rgba(111,202,255,.15)')
       c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(290,-61);c.lineTo(290,61);c.fill()
     }
     c.restore()
   }
   c.restore()
   for(const d of [-1,1]){
     c.save();c.scale(d,1)
     c.drawImage(art[4],b.big?408:272,384,136,432,-x-61,-y,73,y*2)
     c.restore()
     for(const end of [-1,1]){
       fringe({x:d*(x-18),y:end*(y-3),id:b.big?(d===end?11:23):(d===end?7:5),size:63,flip:d===1})
     }
     for(let j=0;j<2;j++){
       const id=b.big?(j===0?22:10):(j===0?12:6)
       fringe({x:d*(x+13),y:-128+j*216+noise(j+4*d)*35,id,size:57,flip:d<0})
     }
   }
   c.restore()
 }
 function trenchRock(x,y){
   // 隐蔽礁本体直径约 60，与万响吸力阴影所用半径 30 对齐。
   haze(x,y,43,'#5bbfff70')
   c.drawImage(art[2],952,x<0?414:534,136,120,x-34,y-30,68,60)
 }
 return {ready,draw,pier,arena,trenchRock,
   get loading(){return art.includes(null)},
   get stations(){return region?null:art[5]},
   get trenchStations(){return region===trench?art[3]:null},
   get kilnStations(){return region===kiln?art[3]:null},
   get kilnArena(){return region===kiln?art[4]:null}}
}
module.exports.files=[...files,...trench.files,...kiln.files]
