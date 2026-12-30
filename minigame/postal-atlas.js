'use strict'
const {labels,startOf}=require('./chapters')
const createSub=require('./submarine')
const createCard=require('./atlas-card')
const {places}=require('./atlas')
const mint='#79f6d6',ivory='#fff9df',gold='#ffcf6e',ice='#c8f1fa',ink='#041f36'
// 海域边界对应创作台的 surface。远海只画雾下的名字，不注册章节或关卡。
const rim=[[0,11],[15,14],[29,19],[42,24],[48,30],[45,43],[38,53],[34,70],[31,82],[24,88],[19,77],[22,62],[15,53],[7,49],[0,48]]
const farSeas=[['北冕冰海',52,12],['风铃海',79,31],['雾礁海',12,72],['赤脊海',76,77]]
// 与创作台剖面采用同一组地标中心。竖屏下引线向两侧让开邮路和画中实景。
const labelOffsets=[[43,-12],[51,21],[-39,-18]]
const distant=[[78,11.7,'风筝群岛',43,-12],[48.5,67.8,'鲸落原',38,-21],[83.8,85.7,'双裂海渊',-47,-13]]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
module.exports=function chart(c,s,ui,env,changeChapter,focusRow){
 const {atlas,box,ring,label,line,register,gradient}=ui
 const skin=ui.skin||require('./harbor-ui').skin(c,ui)
 const card=createCard(c,s,ui,env,atlas),sub=createSub(c)
 let view='',source='',selected=0,chapter=0,returnTo='',stats=[],hint='',until=0,direct=false
 function refresh(logs){
   if(view)stats=places.map((_,i)=>atlas.progress(s,i,logs))
 }
 function open(i,page,logs,region=null){
   view='world';source=page;selected=chapter=i;hint=''
   refresh(logs)
   // 选关入口先落在当前地区。主动打开海图则从总图逐层浏览。
   direct=Number.isInteger(region)&&!!stats[region]
   if(direct)pick(region)
   else atlas.image('surface')
 }
 function close(){
   card.close()
   if(view)atlas.release()
   view='';hint=''
 }
 function back(){
   if(card.active())return card.back()
   hint=''
   if(view==='detail'&&!direct)view=returnTo
   else if(view==='section')view='world'
   else if(view==='world'&&direct)view='detail'
   else close()
 }
 function pick(i){
   if(!stats[i])return
   chapter=i;changeChapter(i)
   if(source==='times'){close();return}
   returnTo=view;view='detail';hint=''
   if(stats[i].arrived)atlas.image(places[i].key)
 }
 function alert(text){hint=text;until=s.clock+2.2}
 function act(id){
   if(!view)return false
   if(card.active()){card.act(id);return true}
   if(id==='atlasBack'||id==='harborBack'||id==='chapterCancel')back()
   else if(id==='chapterSwitch'&&direct){view='world';hint=''}
   else if(id==='atlasSheet'){
     if(!card.sheet(view==='section'?1:0))alert('第一章全部送达后解锁高清海图')
   }
   else if(id==='atlasSea'){view='section';hint='';atlas.image('qingyu')}
   else if(id==='atlasFog')alert('这片海还没有开通邮路')
   else if(id.startsWith('chapter-'))pick(Number(id.slice(8)))
   else if(view==='detail'){
     const p=stats[chapter]
     if(id==='atlasPostcard'){
       if(p.arrived)card.open(chapter)
       else alert('抵达'+places[chapter].name+'后收藏')
     }else if(id.startsWith('atlasPoint-')){
       const stage=p.stages[Number(id.slice(11))]
       if(stage)focusRow(stage.level)
     }else if(id==='atlasMissing'){
       const missing=p.stages.find(v=>v.delivered&&v.found<v.relics)
       if(missing)focusRow(missing.level,true)
     }else return false
   }
   return true
 }
 function arrow(x,y,size,col,flip=1){
   line(x-size*flip,y-size,x,y,col,2.3);line(x-size*flip,y+size,x,y,col,2.3)
 }
 function crop(img,x,y,w,h,ix=.5,iy=.5){
   const z=Math.max(w/img.width,h/img.height),sw=w/z,sh=h/z
   c.drawImage(img,(img.width-sw)*ix,(img.height-sh)*iy,sw,sh,x,y,w,h)
 }
 function clip(x,y,w,h,r){c.save();box(x,y,w,h,r);c.clip()}
 function brass(x,y,w,h){
   box(x,y,w,h,18,null,'#052339',5)
   box(x,y,w,h,18,null,'#d09d55',2.4)
   box(x+1,y+1,w-2,h-2,17,null,'#ffecaa',1)
 }
 function shadow(text,x,y,size,color,align='center'){
   label(text,x,y+1.5,size,'#001b32',true,align)
   label(text,x,y,size,color,true,align)
 }
 function path(coords){
   c.beginPath()
   coords.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 }
 function route(points,lit,width=2){
   if(points.length<2)return
   c.save()
   c.setLineDash?.([5,5]);c.lineDashOffset=-s.clock*4
   path(points)
   c.strokeStyle='#031f39b8';c.lineWidth=width+1.5;c.stroke()
   c.strokeStyle=lit?'#ffe893':'#c1e1ed96';c.lineWidth=width;c.stroke()
   c.restore()
 }
 function beacon(x,y,r){
   const t=(s.clock*.7)%1
   c.save();c.globalAlpha=.85*(1-t)
   ring(x,y,r+12*t,null,'#fff78a',2-t)
   c.restore()
 }
 function boat(x,y,scale){
   c.save();c.translate(x,y+2*Math.sin(s.clock*2.1));c.scale(scale,scale)
   for(let i=0;i<5;i++){
     const a=(s.clock*.9+i/5)%1
     c.globalAlpha=1-a;ring(-148-86*a,-4-42*a*a+9*Math.sin(a*10),5+6*a,'#5afaff62','#efffff',3)
   }
   c.globalAlpha=1;sub(s.clock,0,.76);c.restore()
 }
 function header(y,title,detail){
   const picker=detail&&direct
   const prev=view==='world'||picker?'返回':view==='section'||returnTo==='world'?'总图':'青屿海'
   skin.key(13,y-18,78,36,'blue',15)
   arrow(25,y,5,mint,-1);label(prev,58,y,14,ice,true)
   register(view==='world'?'chapterCancel':picker?'harborBack':'atlasBack',9,y-23,86,46)
   if(picker){
     const gap=9,mid=195+(title.length*20+gap)/2
     shadow(title,195-(79+gap)/2,y,20,ivory)
     skin.key(mid-39,y-15,79,30,'blue',12)
     label('选择章节',mid-6,y,13,mint,true)
     line(mid+23,y-2,mid+27,y+2,mint,1.7);line(mid+27,y+2,mid+31,y-2,mint,1.7)
     register('chapterSwitch',99,y-23,192,46)
   }else shadow(title,195,y,22,ivory)
   {
     const col=(detail?stats[chapter].arrived:stats[0].cleared)?gold:'#94bacc'
     skin.key(299,y-18,78,36,'blue',15)
     box(310,y-7,19,14,2,'#082136',col,1.6)
     line(311,y-5,319.5,y+1,col,1.5);line(319.5,y+1,328,y-5,col,1.5)
     label(detail?'收藏':'原图',350,y,14,col,true)
     register(detail?'atlasPostcard':'atlasSheet',295,y-23,86,46)
   }
 }
 function surface(x,y,w,h){
   const image=atlas.image('surface')
   if(image)c.drawImage(image,x,y,w,h)
   const xy=([a,b])=>[x+w*a/100,y+h*b/100],edge=rim.map(xy)
   // 顺时针绕外框，再沿青屿海边界返回。只把薄雾铺在未开航的海域。
   c.save()
   path([...edge,[x,y+h],[x+w,y+h],[x+w,y],[x,y]]);c.closePath();c.clip()
   box(x,y,w,h,0,gradient(y,h,'#b2deeb48','#05234f99'))
   for(let i=0;i<17;i++){
     const cx=x+w*((i*.618+s.clock*.0015)%1),cy=y+h*((i*.421+.27)%1)
     const g=c.createRadialGradient(cx,cy,1,cx,cy,56)
     g.addColorStop(0,'rgba(207,247,255,.19)');g.addColorStop(1,'rgba(175,224,252,0)')
     box(cx-57,cy-57,114,114,0,g)
   }
   c.restore()
   c.save();path(edge);c.setLineDash?.([3,5]);c.lineWidth=1.25;c.strokeStyle='#ffe8a8c9';c.stroke();c.restore()
   for(const [title,a,b] of farSeas){
     const [u,v]=xy([a,b])
     shadow(title,u,v,13,'#d1e9f3')
   }
   const [u,v]=xy([23,44])
   shadow('青屿海',u,v,15,ivory)
   line(u-21,v+11,u+21,v+11,gold,1.25)
   boat(u,v-19,.082)
   register('atlasSea',x,y+h*.11,w*.48,h*.77,(px,py)=>{
     let inside=false
     for(let i=0,j=edge.length-1;i<edge.length;j=i++){
       const [u,v]=edge[i],[a,b]=edge[j]
       if((v>py)!==(b>py)&&px<u+(a-u)*(py-v)/(b-v))inside=!inside
     }
     return inside
   })
   register('atlasFog',x,y,w,h)
 }
 function section(x,y,w,h){
   const img=atlas.image('qingyu')
   if(img)c.drawImage(img,x,y,w,h)
   const at=([a,b])=>[x+w*a/100,y+h*b/100]
   const marks=places.map(p=>at(p.mark))
   // 原图已画出六处地标。邮路和引线只延伸至空心圈外沿，圈内不再叠图。
   const radius=w*.016
   for(let i=1;i<marks.length;i++){
     const [u,v]=marks[i-1],[a,b]=marks[i],k=(radius+1)/Math.hypot(a-u,b-v)
     const dx=(a-u)*k,dy=(b-v)*k
     route([[u+dx,v+dy],[a-dx,b-dy]],stats[i].arrived,1.25)
   }
   function locate([u,v],name,[dx,dy],i){
     const future=i==null,active=selected===i,lit=!future&&stats[i].arrived
     const edge=active?gold:lit?mint:'#a6cddd',size=future?11:13,d=name.length*size+13
     const lx=clamp(u+dx,x+d/2+7,x+w-d/2-7),ly=clamp(v+dy,y+15,y+h-15)
     const left=lx-d/2,half=future?9:10.5
     const k=radius/Math.hypot(lx-u,ly-v),ax=u+(lx-u)*k,ay=v+(ly-v)*k
     const end=Math.min((d/2-1)/Math.abs(lx-u),(half-1)/Math.abs(ly-v))
     const bx=lx+(u-lx)*end,by=ly+(v-ly)*end
     line(ax,ay,bx,by,'#021834ab',2.5);line(ax,ay,bx,by,edge,1)
     ring(u,v,radius,null,'#021a36c9',2.8)
     ring(u,v,radius,null,edge,active?1.9:1.25)
     box(left,ly-half,d,half*2,5,future?'#08253bb8':'#05253eed')
     line(left+4,ly+half-1,left+d-4,ly+half-1,edge,1)
     label(name,lx,ly-.5,size,active?gold:lit?ivory:'#d1e7ee',true)
     // 手指可以点原画中的地点、引线或地名。小图形也保留 44 像素高的命中区。
     const a=Math.max(x,Math.min(u-20,left-5)),b=Math.min(x+w,Math.max(u+20,left+d+5))
     const cy=clamp((v+ly)/2,y+22,y+h-22)
     register(future?'atlasFog':'chapter-'+i,a,cy-22,b-a,44)
   }
   marks.forEach((point,i)=>locate(point,places[i].name,labelOffsets[i],i))
   for(const pos of distant)locate(at(pos),pos[2],pos.slice(3))
 }
 function chapterRow(i,y,h){
   const p=stats[i],active=i===selected,place=places[i],lit=p.arrived,accent=active?gold:lit?mint:'#96b4c4'
   const x=14,w=362,center=y+h/2,sea=view==='section'
   box(x,y+3,w,h,15,'#011222')
   clip(x,y,w,h,15)
   box(x,y,w,h,0,'#0a3049')
   const image=lit?atlas.image(place.key):null
   if(image){
     crop(image,92,y,284,h,.5,[.19,.56,.4][i])
     const fade=c.createLinearGradient(92,y,376,y)
     fade.addColorStop(0,'#0a3049');fade.addColorStop(.24,'#0a3049ed');fade.addColorStop(.72,'#07244215');fade.addColorStop(1,'#06233b85')
     box(92,y,284,h,0,fade)
   }
   box(x,y,w,h,0,gradient(y,h,'#69e7ff18','#03182e30'))
   c.restore()
   box(x,y,w,h,15,null,active?'#ffcf76':lit?'#4189a3':'#224a60',active?1.8:1.2)
   // 插画徽章仅用于列表，不参与地图上的地标定位。
   const icons=atlas.image('landmarks')
   if(icons){
     const size=Math.min(61,h-6),cell=icons.width/3
     c.save();if(!lit)c.globalAlpha=.48
     c.drawImage(icons,cell*i,0,cell,cell,51-size/2,center-size/2,size,size)
     c.restore()
   }
   const large=h>=83,mid=large?center-12:center
   label(labels[i],90,mid-13,12,accent,true,'left')
   label(place.name,89,mid+10,18,lit?ivory:'#b4cbd9',true,'left')
   if(active){box(135,mid-22,36,18,6,gold);label('当前',153,mid-12.5,11,ink,true)}
   if(large)shadow(sea?place.depth:s.routes[startOf(i)].chapter.name,90,mid+33,12.5,ice,'left')
   const result=!lit?'未抵达':sea?'藏品 '+p.found+'/'+p.relics:p.complete?'圆满':p.cleared?'已送达':p.delivered+' / '+p.total
   box(sea?248:269,center-15,sea?96:75,30,15,'#031e36db')
   label(result,sea?296:306.5,center,13,accent,true)
   arrow(361,center,5,lit?ivory:'#8cb0c1')
   register('chapter-'+i,x,y,w,h)
 }
 function overview(y,room){
   const sea=view==='section'
   header(y+27,sea?'青屿海':'邮路海图')
   const x=13,w=364,h=clamp(room-(sea?310:366),201,w*2/3),v=y+60
   clip(x,v,w,h,18)
   box(x,v,w,h,0,'#0d507b')
   if(sea)section(x,v,w,h)
   else surface(x,v,w,h)
   c.restore();brass(x,v,w,h)
   const bar=v+h+11
   if(!sea){
     skin.key(14,bar,362,46,'mint')
     label('进入青屿海',195,bar+22,17,ink,true)
     arrow(329,bar+22,5,ink)
     register('atlasSea',14,bar,362,46)
   }
   const t=bar+(sea?0:53)
   label(source==='times'?'选择章节 · 航程记录':'选择章节',16,t+18,17,ivory,true,'left')
   const count=stats.reduce((n,p)=>n+p.delivered,0)
   label('抵达 '+stats.filter(p=>p.arrived).length+'/'+places.length+'   ·   送达 '+count+'/'+s.routes.length,374,t+18,13,ice,true,'right')
   const step=(y+room-t-44)/places.length
   places.forEach((_,i)=>chapterRow(i,t+38+i*step,step-9))
 }
 function detail(y,room,row,drawList){
   const place=places[chapter],p=stats[chapter]
   header(y+27,place.name,true)
   // 优先完整露出一行，窄屏只裁掉地图上下少量水面，航标和美术使用同一缩放。
   const rows=clamp(Math.floor((room-460)/52),room>=584?3:2,Math.min(7,p.total))
   const h=clamp(room-280-rows*52,148,241),x=14,w=362,v=y+57
   clip(x,v,w,h,18)
   box(x,v,w,h,0,'#0a4464')
   const image=atlas.image(p.arrived?place.key:'qingyu')
   if(image)crop(image,x,v,w,h)
   if(!p.arrived){
     box(x,v,w,h,0,'#061e35a8')
     shadow('通关'+labels[chapter-1]+'后开通',195,v+h/2,16,ivory)
   }else{
     const pts=place.points.map(([a,b])=>[x+w*a/100,v+clamp(h/2+w*(b-50)/150,17,h-17)])
     p.stages.forEach((r,i)=>{if(i)route([pts[i-1],pts[i]],!r.locked)})
     p.stages.forEach((r,i)=>{
       const [u,t]=pts[i],selected=r.level===row,col=selected?gold:r.locked?'#9db9c9':r.delivered?mint:ivory
       if(selected)beacon(u,t,13)
       ring(u,t,selected?13:11.5,ink,ink,3.5)
       ring(u,t,selected?12:10,selected?gold:r.locked?'#1a384b':'#06344f',col,1.6)
       label(i+1,u,t+.3,13,selected?ink:col,true)
       register('atlasPoint-'+i,u-18,t-18,36,36)
     })
     const left=chapter===0?x+w/2-62:x+w-135
     box(left,v+h-31,124,23,11,'#021c34da')
     label(place.depth,left+62,v+h-19,12,ivory,true)
   }
   c.restore();brass(x,v,w,h)
   const slack=Math.max(0,room-h-280-rows*52)
   const k=v+h+11+slack*.21
   box(14,k+2,362,56,13,'#04132d')
   box(14,k,362,56,13,gradient(k,56,'#0e4069','#082343'),'#3a7499',1)
   ;[['送达',p.delivered,p.total],['藏品',p.found,p.relics],['敌人',p.enemies,p.enemyTotal],['首领',p.bosses,p.bossTotal],['挑战',p.standard,p.total]].forEach(([title,n,m],i)=>{
     const u=51+72*i
     if(i)line(u-36,k+12,u-36,k+44,'#346688')
     label(title,u,k+16,12,ice,true)
     label(n+'/'+m,u,k+38,16,n===m&&m?mint:ivory,true)
   })
   const missing=p.stages.find(t=>t.delivered&&t.found<t.relics)
   const hint=missing?'漏收  '+(chapter+1)+'-'+(missing.level-startOf(chapter)+1)+' '+s.routes[missing.level].name+'   ›':''
   drawList(Math.round(k+65+slack*.32),Math.round(y+room-68-slack*.24),hint,rows)
 }
 function draw(H,top,bottom,level,drawList){
   if(card.active()){card.draw(H,top,bottom);return}
   const room=Math.min(870,H-top-bottom),y=top+(H-top-bottom-room)/2
   box(0,0,390,H,0,gradient(0,H,'#0d456f','#041332'))
   line(0,y+53,390,y+53,'#051a36',2)
   line(0,y+54,390,y+54,'#68cdf253',1)
   if(view==='detail')detail(y,room,level,drawList)
   else overview(y,room)
   if(hint&&until>s.clock){
     box(74,y+60,242,39,18,'#032239f5','#ffdb8e')
     label(hint,195,y+80,14,gold,true)
   }
 }
 return {open,refresh,close,draw,back,act,active:()=>!!view,detail:()=>view==='detail'&&!card.active()}
}
