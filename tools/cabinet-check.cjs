'use strict'
// node tools/cabinet-check.cjs。用真实藏品数据验证档案、格位、解锁与分享权限。
const assert=require('node:assert/strict')
const {routes}=require('../minigame/voyage')
const {albums,progress,loadAlbum}=require('../minigame/collection')
const createCabinet=require('../minigame/cabinet')
const createCollectionView=require('../minigame/collection-view')
const items=albums.flat()
assert.equal(items.length,32)
for(const k of ['key','name','icon'])assert.equal(new Set(items.map(a=>a[k])).size,items.length)
assert(items.every(a=>a.rarity===(['crab-mail','last-portrait','star-scale','reel-comb','echo-record','half-claim-ticket','teapot-number'].includes(a.key)?'稀有':'普通')&&/^[a-z0-9-]+$/.test(a.key)))
const s={clock:0,routes,level:0,unlocked:0,album:loadAlbum(()=>0),cacheMask:0,
 bossMet:routes.map(()=>false),bests:routes.map(()=>0),stamps:routes.map(()=>0),bossRecords:routes.map(()=>({kills:0,best:0})),
 progress:(i=s.level,live=true)=>progress(s,i,live)}
const labels=new Set(),storyLines=[],buttons=new Map(),shared=[],y=47
const storyText=new Set(items.flatMap(a=>a.rows))
const noop=()=>{},gradient=()=>({addColorStop:noop}),measure=(text,size)=>String(text).length*size
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(obj,key)=>obj[key]??noop})
let top
function reset(offset){
 top=offset;labels.clear();buttons.clear();storyLines.length=0
}
const ui={box:noop,ring:noop,line:noop,gradient,board:(y,k,title,sub)=>labels.add(sub),measure,
 label(text,x,t,size,color,bold,align='center'){
   labels.add(text)
   if(!storyText.has(text))return
   const w=measure(text,size),left=x-(align==='right'?w:align==='left'?0:w/2)
   assert(size>0&&left>=13&&left+w<=377&&t-size/2>=top&&t+size/2<=top+544,'正文越过面板 '+text)
   const prev=storyLines.at(-1)
   if(prev)assert(prev.bottom<=t-size/2,'正文行重叠或倒序 '+text)
   storyLines.push({text,bottom:t+size/2})
 },
 shareRelic:(level,id)=>shared.push([level,id]),
 register(id,x,t,w,h){
   assert(!buttons.has(id),id)
   assert(w>0&&h>0&&x>=13&&x+w<=377&&t>=top&&t+h<=top+544,id)
   for(const b of buttons.values())assert(b.x+b.w<=x||x+w<=b.x||b.t+b.h<=t||t+h<=b.t,id+' hit area overlaps '+b.id)
   buttons.set(id,{x,t,w,h,id})
 }}
ui.plateButton=(id,x,y,w,h)=>{if(id)ui.register(id,x,y,w,h)}
const book=ui.collection=createCollectionView(ctx,s,ui)
const panel=createCabinet(ctx,s,ui)
function count(prefix){return [...buttons.keys()].filter(id=>id.startsWith(prefix)).length}
function paint(){
 reset(y);panel.draw(y)
 assert(buttons.has('cabBack'))
 assert(![...labels].some(t=>/最快通关|通关邮戳|最快击破/.test(t)),'航程数据应放在航程记录')
}
function overview(n,page=0){
 assert.equal(count('cabLevel'),0)
 assert.equal(count('cabItem'),Math.min(12,items.length-12*page))
 assert.equal(count('cabShare'),0)
 assert(labels.has('已收集  '+n+' / '+items.length))
 assert.equal(storyLines.length,0)
}
function tap(id){
 assert(buttons.has(id),id)
 const close=panel.act(id)
 if(!close)paint()
 return close
}
function checkStory(a){
 assert(labels.has(a.name)&&labels.has(a.rarity),a.name)
 assert.deepEqual(storyLines.map(r=>r.text),a.rows,'应按顺序展示完整故事 '+a.name)
}
function hidden(a){
 assert(!labels.has(a.name)&&!storyLines.length&&!count('cabShare'),'未入手的藏品不应泄露 '+a.name)
}
panel.open();paint();overview(0)
tap('cabItem0')
assert(labels.has('尚未发现'));hidden(items[0])
assert.equal(tap('cabBack'),false);overview(0)
tap('cabItem10')
assert(labels.has('尚未解锁')&&!labels.has('深渊灯母'));hidden(albums[4][0])
assert.equal(panel.back(),false);paint();overview(0)

s.level=s.unlocked=2;s.cacheMask=2
panel.open();paint();overview(0)
const coral=albums[2][1],action='cabShare'+coral.key
tap('cabItem4')
assert(labels.has(coral.name)&&labels.has('已拾取 · 待入柜')&&!buttons.has(action))
panel.act(action);assert.equal(shared.length,0)
s.album[2]=2;paint()
assert(buttons.has(action))
tap('cabBack');overview(1)
tap('cabItem0')
panel.act(action);assert.equal(shared.length,0)
tap('cabBack');tap('cabItem4');s.album[2]=s.cacheMask=0
panel.act(action);assert.equal(shared.length,0)
tap('cabBack');tap('cabItem6')
const mail=albums[2][3],anonymous='击败本关首领后，游近拾取掉落物。'
assert(labels.has(anonymous)&&![...labels].some(t=>/蟹不让/.test(t)))
hidden(mail)
s.bossMet[2]=true;paint()
assert(labels.has(mail.dropHint));hidden(mail)
panel.act('cabSharecrab-mail');assert.equal(shared.length,0)

s.unlocked=4
for(const [i,list] of albums.entries()){
 s.album[i]=(1<<list.length)-1;s.stamps[i]=7;s.bests[i]=35+i
}
s.bossRecords[2]={kills:7,best:24.36}
s.bossRecords[4]={kills:3,best:38.21};s.bossMet[4]=true
panel.open();paint();overview(32)
let index=0
s.unlocked=routes.length-1
for(const [level,list] of albums.entries()){
 for(const a of list){
   const page=Math.floor(index/12)
   if(index&&index%12===0)tap('cabMore')
   tap('cabItem'+index++)
   assert(!count('cabLevel')&&!count('cabItem')&&count('cabShare')===1)
   assert([...labels].some(v=>v.includes(routes[level].name)));checkStory(a)
   tap('cabShare'+a.key)
   assert.deepEqual(shared.at(-1),[level,a.id])
   tap('cabBack');overview(32,page)
 }
}
assert.equal(shared.length,items.length)
tap('cabLess');tap('cabLess');tap('cabItem0')
for(let i=1;i<items.length;i++){tap('cabNext');checkStory(items[i])}
for(let i=items.length-2;i>=0;i--){tap('cabPrev');checkStory(items[i])}
assert.equal(tap('cabBack'),false);overview(32)
assert(tap('cabBack')&&panel.back())
// 残图不会预占普通藏品格或泄露给未发现的玩家。关闭地图保留原分页。
let bits=0
s.account={fragmentBits:()=>bits}
panel.open();paint();overview(32)
assert(!buttons.has('cabFragments'))
panel.act('cabFragments');assert(!panel.reading())
bits=2;paint();tap('cabMore');tap('cabFragments')
assert(panel.reading()&&labels.has('残图  1 / 4')&&labels.has('窑山')&&!count('cabItem')&&!count('cabShare'))
panel.act('cabNext');paint();assert(labels.has('神秘地图'))
bits=3;paint();assert(labels.has('残图  2 / 4'))
tap('cabBack');overview(32,1)
tap('cabFragments');bits=0;paint()
assert(!panel.reading()&&!buttons.has('cabFragments'))
tap('cabLess')
function read(i,j){
 const id=items.indexOf(albums[i][j])
 panel.open()
 const draw=()=>{reset(0);panel.draw(0,true)}
 draw()
 for(let k=0;k<3&&!buttons.has('relicSlot'+id);k++){
   panel.act(
     [...buttons.keys()].some(key=>key.startsWith('relicSlot')&&Number(key.slice(9))>id)?'cabLess':'cabMore',true)
   draw()
 }
 assert(buttons.has('relicSlot'+id))
 panel.act('relicSlot'+id,true);draw()
 assert(!count('cabShare'))
}
for(const [i,list] of albums.entries())for(const a of list){
 read(i,a.id);checkStory(a)
}
s.album[2]=7
read(2,3);hidden(mail);assert(labels.has(mail.dropHint))
s.bossMet[2]=false
read(2,3);hidden(mail);assert(labels.has(anonymous)&&![...labels].some(t=>/蟹不让/.test(t)))
for(const level of [7,9,13,17]){
 const trophy=albums[level].at(-1)
 s.album[level]&=~trophy.bit
 read(level,trophy.id);hidden(trophy);assert(labels.has(anonymous))
 s.bossMet[level]=true
 read(level,trophy.id);hidden(trophy);assert(labels.has(trophy.dropHint))
 assert(labels.has('拾取后立即入柜，无需送达。'))
}
s.level=2;s.album[2]=1;s.cacheMask=coral.bit
read(2,1);checkStory(coral);assert(labels.has('已拾取 · 待入柜'))
for(const item of items){
 assert(item.rows.length>=3&&item.rows.length<=6,item.name)
 for(const row of item.rows)assert(row.length<=20&&!/^[，。！？”」]|[“「]$/.test(row),item.name+' '+row)
}
assert.equal(albums[1][1].rows.at(-1),'今年，他备了两盒。')
assert.equal(albums[2][0].rows.at(-1),'底下有十七种笔迹写的“好”。')
labels.clear();Object.assign(s,{mode:'play',findName:coral.name,findLeft:1,findNumber:3})
book.toast(0)
assert(labels.has('3 / 4'))
console.log('PASS cabinet overview, stage and relic details, album layout, next/previous, 32 share targets, locked, pending, rare mail and stale share guards')
