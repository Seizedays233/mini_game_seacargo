'use strict'
const assert=require('node:assert/strict'),create=require('../minigame/core')
const {base}=require('../minigame/channels')
function path(g,alt=false,rooms=false){
 if(!g.sea)return [g.goal]
 const {main,cuts,branches}=g.sea,r=[]
 let n=0
 while(n<main.length){
   const a=main[n].a
   const branch=rooms&&branches.find(b=>a===b.a)
   if(branch){
     r.push(...branch.via)
     if(branch.loop){r.push(branch.b);n=main.findIndex(j=>j.b===branch.b)+1;continue}
     r.push(...branch.via.slice(0,-1).reverse(),a)
   }
   const e=(alt&&cuts.find((e,i)=>e.a===a&&(alt===true||i+1===alt)))||main[n]
   if(rooms&&e.kind==='main'){
     for(const k of g.relics)if(k.d>a.d&&k.d<=e.b.d){
       const on=g.sea.at(k.d)
       r.push(on,k,on)
     }
   }
   if(e.kind==='cut')r.push(...e.via)
   r.push(e.b);n=main.findIndex(j=>j.b===e.b)+1
 }
 return r
}
// 每五次开火有一次瞄偏，手动点射、切枪，按实际碰撞走完主路、支路和捷径。
function drive(g,target){
 const p=g.p
 if(g.mode==='weapon')g.understood()
 g.move(target.x-p.x,target.y-p.y)
 const b=g.nearNet()
 if(b&&!p.boost&&(b.x-p.x)*g.mx+(b.y-p.y)*g.my>0)g.dash()
 if(!p.dash){
   if(g.pickupTime>2.9&&g.lastGun!==g.weapon){g.off();g.choose(g.lastGun)}
   const dist=e=>Math.hypot(p.x-e.x,p.y-e.y)
   const e=g.enemies.concat(g.pumps.filter(m=>!m.rest)).filter(a=>
     (a.x-p.x)*g.mx+(a.y-p.y)*g.my>-68&&dist(a)<235&&g.visible(a)).sort((a,b)=>dist(a)-dist(b))[0]
   if(e){
     if(g.aimLock)g.off()
     if(g.fired%5===2)g.aim(.7,.3,40)
     else g.aim(e.x-p.x,e.y-p.y,40)
   }else g.off()
 }
 g.tick(1/60)
}
function go(level,alt,rooms){
 const st={'harbor-v1-open':4,'harbor-v1-guide':'off'}
 const g=create({read:k=>st[k],write:(k,v)=>st[k]=v});g.reset(level)
 const log=[],seen=new Set()
 let lo=100,travel=0
 for(const a of [...g.items,...g.enemies])assert(base(g,a.x,a.y,a.r||8),'invalid spawn '+JSON.stringify([a.kind||a.type,a.x,a.y]))
 for(const pt of path(g,alt,rooms)){
   let j=0
   while(Math.hypot(pt.x-g.p.x,pt.y-g.p.y)>2&&!['lost','win'].includes(g.mode)){
     if(j++>1500)throw Error('stuck in '+level+' near '+JSON.stringify([g.p,pt,g.nav().d,g.mode]))
     const {x,y}=g.p
     drive(g,pt)
     travel+=Math.hypot(g.p.x-x,g.p.y-y)
     if(g.mode==='weapon'){assert(!seen.has(g.lastGun));seen.add(g.lastGun)}
     // 折返支路不增加主路里程。按实际游程检查拾枪 43 米后的弹量。
     if(g.pickupTime===3.3)log.push({k:g.lastGun,d:travel})
     for(const u of log)if(u.ammo==null&&travel-u.d>=430)u.ammo=g.ammo[u.k]
     if(g.mode!=='win')lo=Math.min(g.air,lo)
   }
   if(['lost','win'].includes(g.mode))break
 }
 console.log(level+1,alt?'shortcut':rooms?'room':'main',g.mode,g.elapsed.toFixed(1),'low',lo.toFixed(1),'hits',g.hits,'kills',g.kills,'nets',g.nets,'bubbles',g.bubbles,'tanks',g.tanks,'ammo',log.map(u=>[u.k,u.ammo]))
 assert.equal(g.mode,'win')
 assert.equal(g.air,100)
 assert(log.length>0&&log.every(u=>u.ammo>0))
 if(level&&!alt)assert.equal(g.nets,0)
 if(alt)assert.equal(g.nets,alt===true?g.sea.cuts.length:1)
 if(rooms||!level){
   assert.equal(g.progress().found,g.relics.length)
   const read=create({read:k=>st[k],write(){}});read.reset(level)
   assert(read.relics.every(k=>k.gone))
 }
 return g.elapsed
}
if(require.main===module){
 for(let i=0;i<5;i++){
   const t=go(i,false,false)
   if(i){
     go(i,false,true);assert(go(i,true,false)<t)
     if(i>=3)for(let k=1;k<=i-1;k++)assert(go(i,k,false)<t)
   }
 }
}
module.exports={drive,path}