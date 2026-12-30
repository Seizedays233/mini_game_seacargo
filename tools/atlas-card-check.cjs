'use strict'
// 在内存画布上检查海图解锁、排版和导出。微信、浏览器分享及相册全部使用桩。
const assert=require('node:assert/strict')
const createCard=require('../minigame/atlas-card')
const idle=()=>{},gradient=()=>({addColorStop:idle})
function surface(){
 const texts=[],pictures=[],rotation=[]
 const ctx=new Proxy({
   fillText:text=>texts.push(text),drawImage:(...vals)=>pictures.push(vals),rotate:r=>rotation.push(r),
   createLinearGradient:gradient,createRadialGradient:gradient
 },{get:(o,k)=>o[k]??idle})
 return {texts,pictures,rotation,getContext:()=>ctx}
}
const next=()=>new Promise(resolve=>setImmediate(resolve))
const controls=[],screen=surface()
const ui={label:s=>screen.texts.push(s),register:(id,x,y,w,h)=>controls.push({id,x,y,w,h}),box:idle,ring:idle,line:idle,gradient}
const state={clock:0,openid:'PRIVATE_TEST_ACCOUNT'}
const route={arrived:false,cleared:false,allRelics:false,complete:false,delivered:1,total:5,found:0,relics:8}
const source={width:1536,height:1024}
let ready=false
const atlas={progress:()=>({...route}),image:key=>{
 assert(['harbor','trench','kiln'].includes(key))
 return ready?source:null
}}
function draw(card,h=844,top=44,bottom=34){
 controls.length=screen.texts.length=screen.rotation.length=screen.pictures.length=0
 card.draw(h,top,bottom)
 for(const [i,a] of controls.entries()){
   assert(a.id.startsWith('atlasCard'))
   assert(a.x>=0&&a.x+a.w<=390&&a.y>=0&&a.y+a.h<=h)
   for(const b of controls.slice(i+1))
     assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,a.id+' overlaps '+b.id)
 }
 return controls.map(b=>b.id)
}
async function check(){
 const saved=[],sent=[],layers=[]
 const wx={
   saveImageToPhotosAlbum:args=>{saved.push(args.filePath);args.success()},
   showShareImageMenu:args=>{sent.push(args.path);args.success()},
   createCanvas:()=>{
     const out=surface()
     out.toTempFilePathSync=()=> 'wxfile://map.png'
     layers.push(out);return out
   }
 }
 const zoom=[]
 const card=createCard(screen.getContext(),state,ui,{wx,atlasZoom:on=>zoom.push(on)},atlas)
 for(const invalid of [-1,'0',null,3,0])assert.equal(card.open(invalid),false)
 assert(!card.active())
 route.arrived=true
 assert(card.open(0))
 assert(!draw(card).includes('atlasCardSave'))
 card.act('atlasCardSave');assert.equal(layers.length,0)
 ready=true
 for(const size of [[844,48,34],[900,0,0],[590,24,18],[480,0,0]]){
   assert(draw(card,...size).includes('atlasCardSave'))
   assert(screen.texts.includes('已抵达'))
 }
 assert.equal(layers.length+sent.length+saved.length,0)
 card.act('atlasCardOriginal');draw(card)
 assert(screen.texts.includes('本章全部送达后解锁高清海图'))
 card.act('atlasCardSave');card.act('atlasCardSend');await next()
 assert.equal(sent.length,0)
 assert.equal(saved.pop(),'wxfile://map.png')
 const post=layers.pop()
 assert.deepEqual([post.width,post.height],[1632,1328])
 assert(post.texts.includes('已抵达')&&post.texts.includes('送达  1/5'))
 assert(!post.texts.join('').includes(state.openid))
 assert.deepEqual(post.pictures,[[source,12,12,384,256]])
 card.act('atlasCardPreview');assert.deepEqual(draw(card),['atlasCardBack'])
 assert(screen.rotation.includes(Math.PI/2))
 assert.deepEqual(draw(card,184,0,0),['atlasCardBack'])
 assert(!screen.rotation.includes(Math.PI/2))
 card.back();assert(card.active())
 assert.deepEqual(zoom,[true,false])
 card.act('atlasCardBack');assert(!card.active())
 Object.assign(route,{cleared:true,allRelics:true,complete:true,delivered:5,found:8})
 for(let i=0;i<3;i++){
   assert(card.open(i));draw(card)
   assert(screen.texts.includes('已贴上'))
   card.act('atlasCardOriginal');draw(card)
   assert(!screen.texts.includes('已抵达'))
   card.act('atlasCardSend');await next()
   assert.equal(sent.pop(),'wxfile://map.png')
   const raw=layers.pop()
   assert.deepEqual([raw.width,raw.height],[1536,1024])
   assert.deepEqual(raw.texts,[])
   assert.deepEqual(raw.pictures,[[source,0,0,1536,1024]])
 }
 // 切换账户或退出时不能把此前看到的图在后台分享出去。
 route.cleared=false;card.act('atlasCardSave');assert.equal(layers.length,0)
 let pending
 wx.createCanvas=()=>({...surface(),toTempFilePath:args=>{pending=args}})
 card.act('atlasCardPost');card.act('atlasCardSend');card.close()
 pending.success({tempFilePath:'wxfile://stale.png'});await next()
 assert.equal(sent.length,0)
 const documents=[]
 globalThis.document={createElement:tag=>({click(){assert.equal(tag,'a');documents.push(this)}})}
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{share:async args=>sent.push(args)}})
 globalThis.location=new URL('http://127.0.0.1:8766/?secret=PRIVATE#review')
 const browser=createCard(screen.getContext(),state,ui,{layer:()=>({...surface(),
   toDataURL:()=> 'data:image/png;base64,YQ==',toBlob:f=>f(new Blob(['map'],{type:'image/png'}))
 })},atlas)
 route.cleared=true;browser.open(2)
 assert(draw(browser).includes('atlasCardSend'))
 browser.act('atlasCardSave');await next()
 assert(documents.pop().download.endsWith('窑山_旅行明信片.png'))
 browser.act('atlasCardOriginal');browser.act('atlasCardSend');await next()
 const message=sent.pop()
 assert(message.files[0].name.endsWith('窑山_高清海图.png'))
 assert(!message.url&&!JSON.stringify(message).includes('PRIVATE'))
 console.log('atlas-card: unlocks, compact and tall screens, postcard, original, rotated viewing and mock sharing passed')
}
check().catch(error=>{console.error(error);process.exitCode=1})
