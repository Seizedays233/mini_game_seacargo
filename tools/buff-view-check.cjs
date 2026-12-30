'use strict'
// node tools/buff-view-check.cjs
// 把两只脚蹼的尾流起点还原到身体坐标，检查独立瞄准、横移、倒游及停下时是否脱节。
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const c=createCanvas(128,128).getContext('2d')
const art=require('../minigame/sprites')(c)
const s={p:{},buffs:{speed:8}}
const view=require('../minigame/buff-view')(c,s,art,{ring(){}})
function roots(aim,move,t){
 const moving=move!=null
 Object.assign(s.p,{angle:aim,face:move??aim})
 s.mx=moving?Math.cos(move):0;s.my=moving?Math.sin(move):0;s.clock=t
 const result=[],a=aim+Math.PI/2
 function wake(side){
   const m=c.getTransform(),x=m.e-64,y=m.f-64
   const u=x*Math.cos(a)+y*Math.sin(a),v=y*Math.cos(a)-x*Math.sin(a)
   assert(side*u>5&&side*u<10&&v>18&&v<28,'尾流离开蹼尖')
   result.push([side,u.toFixed(3),v.toFixed(3)])
   view.wake(side)
 }
 c.clearRect(0,0,128,128)
 art.diver(64,64,aim,t,moving,1,false,false,0,0,0,0,null,wake)
 assert.deepEqual(result.map(r=>r[0]),[-1,1])
 return result
}
let count=0
for(const moving of [false,true]){
 const kicks=new Set()
 for(let i=0;i<12;i++){
   const t=i*Math.PI/6/(moving?17:4)
   const expected=roots(0,moving?0:null,t)
   kicks.add(expected[0][2])
   for(let d=0;d<(moving?8:1);d++)for(let a=0;a<8;a++){
     assert.deepEqual(roots(a*Math.PI/4,moving?d*Math.PI/4:null,t),expected)
     count++
   }
 }
 assert(kicks.size>=4,'尾流没有跟随打水动作')
}
console.log('PASS',count,'组脚蹼尾流位置，覆盖横移、倒游、转枪与停下')
