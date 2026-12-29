'use strict'
// node tools/tea-relic-check.cjs。只在内存绘制、试改文案，绝不覆盖创作台图片或本机草稿。
const assert=require('node:assert/strict')
const path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {albums,bossDrops,spawnBossDrop}=require('../minigame/collection')
const view=require('../minigame/collection-view')
const {pens}=require('../minigame/relic-art')
const {render}=require('./studio/render-relics.cjs')
const {project}=require('./studio/project.cjs')

const names=['双鱼瓷片','绳结样本','迷你砝码','缆舱票','茶会请帖','试火小碟','朝南门牌','缺口茶杯']
const drops={
 13:['half-claim-ticket','半张箱签','claimTicket'],
 17:['teapot-number','带门牌的壶盖','teapotLid']
}
function checkCatalog(){
 const original=project(),copy={}
 for(const [i,name] of names.entries()){
   const level=i+10,items=albums[level]
   const expected=[['tea'+i,name,'tea'+i]]
   if(drops[level]){
     expected.push(drops[level])
     assert.equal(bossDrops[level],items[1])
     const s={level,album:[],boss:{state:'dead'},items:[]}
     assert.equal(spawnBossDrop(s,{x:0,y:0}),items[1])
     assert.equal(s.items[0].icon,drops[level][2])
     s.album[level]=2
     assert.equal(spawnBossDrop(s,{x:0,y:0}),null)
   }
   assert.deepEqual(items.map(a=>[a.key,a.name,a.icon]),expected)
   items.forEach((item,id)=>{
     assert.equal(item.bit,1<<id,item.name+' 收集位发生变化')
     const key='book.relic.'+item.key+'.story'
     const field=original.fields.find(f=>f.key===key)
     assert(field&&field.level===level&&field.entity===item.name&&field.badge===item.icon,key)
     copy[key]=item.name+'的试改文案。'
   })
 }
 const edited=project({copy}).use('./collection').albums
 const before=original.use('./collection').albums
 for(let level=10;level<=17;level++)for(const a of before[level]){
   const draft=edited[level][a.id]
   assert.equal(draft.story,a.name+'的试改文案。')
   assert.notEqual(a.story,draft.story)
 }
}
async function rgba(source){
 const image=await loadImage(source)
 assert.equal(image.width,420);assert.equal(image.height,420)
 const ctx=createCanvas(420,420).getContext('2d')
 ctx.drawImage(image,0,0)
 return Buffer.from(ctx.getImageData(0,0,420,420).data)
}
function checkPixels(seen,item,pixels,size,width){
 let area=0
 for(let i=0;i<size*size;i++){
   if(pixels[4*i+3]<96)continue
   const x=i%size+.5-size/2,y=Math.floor(i/size)+.5-size/2
   assert(Math.max(Math.abs(x),Math.abs(y))<width/2,item.name+' 图标越界')
   area++
 }
 assert(area>width*width*.10,item.name+' 图标不可见或过小')
 for(const [name,other] of seen)assert(!pixels.equals(other),item.name+' 与 '+name+' 图像重复')
 seen.set(item.name,pixels)
}
async function check(){
 checkCatalog()
 const small=new Map(),large=new Map()
 for(const a of albums.slice(10,18).flat()){
   // 地图拾取物使用 1.08 倍，边缘留白用于检出只在小图发生的越界。
   const c=createCanvas(60,60).getContext('2d')
   view(c,{},pens(c)).badge(30,30,a.icon,1.08)
   checkPixels(small,a,Buffer.from(c.getImageData(0,0,60,60).data),60,42)
   const expected=await rgba(render(a.icon))
   checkPixels(large,a,expected,420,420)
   const actual=await rgba(path.join(__dirname,'studio/art/relic'+a.icon.toLowerCase()+'.png'))
   assert(expected.equals(actual),a.name+' 创作台图片与游戏渲染不一致')
 }
 console.log('PASS 第三章 10 件藏品大小图、创作台图标和独立文案、两件首领掉落及收集位')
}
check().catch(e=>{console.error(e);process.exitCode=1})
