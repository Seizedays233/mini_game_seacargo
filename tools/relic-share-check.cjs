'use strict'
const assert=require('node:assert/strict')
const createShare=require('../minigame/relic-share')
const {albums,starScale}=require('../minigame/collection')
const {routes}=require('../minigame/voyage')
const {name}=require('../minigame/brand')
const state={routes,album:albums.map(()=>0),cacheMask:7,openid:'PRIVATE_ACCOUNT'}
const labels=[],buttons=[],sent=[],copies=[],downloads=[]
const noop=()=>{},gradient=()=>({addColorStop:noop})
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,fillText:str=>labels.push(str)},
  {get:(o,k)=>o[k]??noop})
 const ui={box:noop,line:noop,label:text=>labels.push(text),register:id=>buttons.push(id),collection:{badge:noop}}
const layer=()=>({getContext:()=>ctx,toDataURL:()=>'data:image/png;base64,AA=='})
const copyText=async text=>{copies.push(text);return true}
function render(view){
 labels.length=buttons.length=0
 view.draw(10)
 return buttons
}
function checkLastPhoto(){
 const photo=albums.flat().find(item=>item.key==='last-portrait')
 const src=require('../minigame/cinema/files').shot5,original={width:720,height:720}
 let decode,requests=0,layers=0,draws=0
 const movie=require('../minigame/cinema/show')({level:9},{
   image(path,done){if(path===src){requests++;decode=done}}
 },ctx,{clear:noop})
 const testLayer=()=>{
   layers++
   const card=Object.create(ctx)
   card.drawImage=(img,x,y,w,h)=>{
     assert.equal(img,original)
     assert.equal(w,h,'相纸不能压扁方形抓拍')
     draws++
   }
   return {getContext:()=>card}
 }
 const v=createShare(ctx,state,{...ui,shot5:movie.shot5},{layer:testLayer})
 assert.equal(requests,0)
 assert(v.show(photo.key))
 render(v);render(v)
 assert.equal(layers,0,'异步解码之前不能把占位图做成明信片')
 assert.equal(requests,1)
 decode(original);render(v);render(v)
 assert.equal(draws,1)
 assert.equal(layers,1)
 movie.end(0)
 assert.equal(requests,1,'尾声复用同一张底片')
 assert.equal(movie.shot5(),original)
}
async function check(){
 checkLastPhoto()
 const wx={shareAppMessage:args=>sent.push(args),createCanvas:()=>({
   ...layer(),toTempFilePathSync(){assert.deepEqual([this.width,this.height],[800,640]);return 'wxfile://card.png'}
 })}
 const view=createShare(ctx,state,ui,{wx,layer,copyText})
 const first=albums[0][0]
 assert.equal(view.active(),false)
 for(const id of [-1,0,1,'0',NaN])assert.equal(view.open(0,id),false)
 assert.equal(view.show(first.key+'&user=foo'),false)
 state.album[8]=1
 assert.equal(view.open(8,starScale.id),false,'照片已入柜，待送达的鳞片不能分享')
 state.album[8]=0
 assert.deepEqual(render(view),[])
 for(const [level,items] of albums.entries())for(const item of items){
   labels.length=0
   state.album[level]=item.bit
   assert.equal(view.open(level,item.id),true)
   for(const str of [name,item.name,item.rarity])assert(labels.includes(str))
   const rows=labels.slice(labels.indexOf(item.name)+1)
   assert.equal(rows.join(''),item.story)
   assert.deepEqual(rows,item.rows)
   assert(rows.length<=6&&rows.every(row=>row.length<=20))
   assert.deepEqual(render(view),['relicSend','relicBack'])
   assert.equal(sent.length,0)
   await view.act('relicSend')
   const payload=sent.pop()
   assert.equal(payload.imageUrl,'wxfile://card.png')
   assert.equal(payload.query,'relic='+item.key)
   assert(payload.title.includes(routes[level].name)&&payload.title.includes(item.name))
   assert(!JSON.stringify(payload).includes(state.openid))
   payload.fail({errMsg:'shareAppMessage:fail cancel'})
   render(view);assert(labels.includes('已取消分享'))
   state.album[level]=0
   await view.act('relicSend')
   assert.equal(sent.length,0)
   assert(view.show(item.key))
   assert.deepEqual(render(view),['relicBack'])
   await view.act('relicSend')
   assert.equal(sent.length,0)
   assert.equal(state.album[level],0)
   view.act('relicBack');assert.equal(view.active(),false)
 }
 state.album[0]=first.bit
 const noLayer=createShare(ctx,state,ui,{wx:{shareAppMessage:wx.shareAppMessage}})
 noLayer.open(0,0);render(noLayer)
 assert(labels.join('').includes(first.story))
 await noLayer.act('relicSend');assert.equal(sent.pop().imageUrl,undefined)

 globalThis.location=new URL('https://game.example/play/?token=SECRET&test=1#debug')
 const expected='https://game.example/play/?relic='+first.key
 const web=createShare(ctx,state,ui,{copyText,layer})
 let cancel
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{
   share:args=>new Promise((resolve,reject)=>{sent.push(args);cancel=()=>reject({name:'AbortError'})})
 }})
 web.open(0,0)
 assert.deepEqual(render(web),['relicSend','relicCopy','relicBack'])
 assert.equal(sent.length+copies.length,0)
 const pending=web.act('relicSend')
 await web.act('relicSend')
 assert.equal(sent.length,1)
 assert.equal(sent.pop().url,expected)
 assert.deepEqual(render(web),['relicBack'])
 cancel();await pending;render(web);assert(labels.includes('已取消分享'))
 await web.act('relicCopy')
 assert.equal(copies.pop(),expected)

 globalThis.document={createElement:tag=>({click(){assert.equal(tag,'a');downloads.push(this)}})}
 globalThis.location=new URL('http://127.0.0.1:8766/?account=SECRET')
 web.open(0,0)
 assert.deepEqual(render(web),['relicCopy','relicSave','relicBack'])
 await web.act('relicCopy')
 assert.equal(copies.pop(),'http://127.0.0.1:8766/?relic='+first.key)
 globalThis.location=new URL('file:///private/player/index.html')
 web.open(0,0);render(web)
 assert.equal(downloads.length,0)
 await web.act('relicSave')
 assert(downloads.pop().download.endsWith(first.name+'.png'))
 await web.act('relicCopy')
 const invite=copies.pop()
 assert(invite.includes(first.name)&&!invite.includes('private'))
 assert.equal(sent.length,0)
 console.log('relic-share: '+albums.flat().length+' postcards, ownership, incoming, WX, Web Share, localhost & offline checks passed')
}
check().catch(error=>{console.error(error);process.exitCode=1})
