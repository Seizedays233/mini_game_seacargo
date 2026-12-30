'use strict'
// 在双倍像素画布上对照静态缓存和原生矢量绘制，覆盖切房、开门和不可用的离屏画布。
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {pens}=require('../minigame/relic-art')
const battle=require('../minigame/boss-view')
const tea=require('../minigame/tea-art')
const cabin=require('../minigame/cabin')
const kiln=require('../minigame/kiln-art')
const n=880
function setup(layer){
 const c=createCanvas(n,n).getContext('2d')
 const gradient=(y,h,u,v)=>{const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,u);g.addColorStop(1,v);return g}
 const room=battle(c,{...pens(c),layer,gradient}),station=cabin(c,layer),who=tea(c,layer)
 return (b,t,kind)=>{
   c.setTransform(2,0,0,2,n/2,n/2)
   c.lineCap=c.lineJoin='round'
   c.fillStyle='#192d33';c.fillRect(-220,-220,440,440)
   if(kind==='floor')room.floor(b,t)
   if(kind==='skill')who.boss(b,t)
   if(kind==='cabin')station(0,0,0,false,t,false,20,1)
   if(kind==='rail'){
     const sheet=layer?.(224,112)
     if(sheet){const a=sheet.getContext('2d');a.setTransform(2,0,0,2,0,0);a.lineCap=a.lineJoin='round';kiln.railSheet(a,b)}
     for(let j=0;j<6;j++)for(const sign of [-1,1])kiln.rail(c,b,sign<0?'#7affcd':kiln.palettes[b-10][7],-150+j*55,60*sign,sign,j*52+24,t,sheet)
   }
   return Buffer.from(c.getImageData(0,0,n,n).data)
 }
}
const direct=setup(),fallback=setup(()=>null)
const allocations=[]
const cached=setup((w,h)=>{allocations.push(w*h*4);return createCanvas(w,h)})
function compare(kind,b,t){
 const base=direct(b,t,kind),image=cached(b,t,kind)
 assert(base.equals(fallback(b,t,kind)),kind+' 离屏不可用时画面不符')
 let diff=0
 for(let i=0;i<base.length;i++)diff+=Math.abs(base[i]-image[i])
 const mean=diff/base.length
 // 静态地板只允许合成舍入误差，浮灯及炭块贴图还有旋转、缩放造成的亚像素差。
 const tolerance={floor:.01,rail:.035,cabin:.1,skill:.3}
 assert(mean<tolerance[kind],kind+' 平均通道差值过大 '+mean)
 return image
}
for(const id of [13,17,13]){
 const b={cx:0,cy:0,dir:1,active:true,gate:1,doorTime:2.4,tea:id,state:'fight',spawn:6}
 assert(!compare('floor',b,.1).equals(compare('floor',b,.65)),'灯笼或闪烁灯条停止')
 compare('floor',{...b,gate:.6,doorTime:.42},.3)
 compare('floor',{...b,state:'dying'},.3)
}
assert.deepEqual(allocations,[864*864*4])
assert(!compare('cabin',0,.1).equals(compare('cabin',0,1.5)))
const legacy=setup(()=>createCanvas(300,150))
assert(legacy(0,.1,'cabin').equals(cached(0,.1,'cabin')),'旧版微信画布裁切了补给舱')
for(const move of ['blend','kiln'])for(const t of [.4,.9,1.06,1.26,1.6,1.94,2.54,2.71,3.91]){
 const b={tea:17,big:true,active:true,max:7820,hp:7820,x:60,y:96,cx:0,cy:0,time:t,phase:3,state:'fight',cast:{move,age:t,x:24,y:-117,marks:[],span:4.68}}
 compare('skill',b,t)
}
assert.deepEqual(allocations,[864*864*4,544*496*4,528*528*4,176*188*4])
for(let i=10;i<18;i++){
 const one=compare('rail',i,.4)
 if(i>=15)assert(!compare('rail',i,2.5).equals(one),'灯笼应继续摇动')
}
console.log('PASS 第三章首领房单张缓存、动态灯笼和灯条、茶炉、护栏及无离屏画布降级')
