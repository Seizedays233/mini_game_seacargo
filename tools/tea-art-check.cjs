'use strict'
// 直接绘制实际首领和全套攻击，防止只在某个转段、技能或创作台预览中出现绘图异常。
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {createCanvas}=require('@napi-rs/canvas')
const {step,reset,menu}=require('../minigame/tea-battle')
const c=createCanvas(400,440).getContext('2d')
const painter=require('../minigame/tea-art')(c)
const noop=()=>{},powers=new Set(),poses=[]
const s={p:{x:12,y:-150,r:13},air:100}
const input={sound:noop,strike:()=>true,random:()=>.27}
let count=0
c.translate(200,220)
function paint(b,t){
 c.clearRect(-200,-220,400,440)
 painter.boss(b,t)
 if(b.cast?.move==='gaiwan')painter.cover(b)
 const m=c.getTransform()
 assert.deepEqual([m.a,m.b,m.c,m.d,m.e,m.f,c.globalAlpha],[1,0,0,1,200,220,1])
 count++
}
for(let phase=1;phase<=3;phase++){
 const b={tea:17,big:true,active:true,max:7820,hp:7820,x:60,y:96,cx:0,cy:0,time:0,phase,state:'fight'}
 reset(b);paint(b,0)
 const pixels=Buffer.from(c.getImageData(182,242,156,148).data)
 assert(pixels.some(v=>v!==0)&&poses.every(p=>!p.equals(pixels)))
 poses.push(pixels)
 for(const i of menu(b).keys()){
   b.deck=[i];b.cooldown=0;b.lastMove='';b.cast=null
   s.p.x=-86
   step(b,s,0,input)
   powers.add(b.cast.move)
   for(let j=0;j/30<b.cast.span;j++){
     if(['toad','ink'].includes(b.cast.move))s.p.x=Math.min(145,-86+j*2.65)
     if(j)step(b,s,1/30,input)
     paint(b,b.cast.age)
   }
 }
 b.cast=null
 for(const state of ['shift','dying']){
   if(state==='shift'&&phase===1)continue
   b.state=state
   for(let j=0;j<=40;j++)paint(b,b.progress=j/40)
 }
}
assert.deepEqual(powers,new Set(['toad','kiln','blend','ink','skip','gaiwan']))
const studio=fs.readFileSync(require.resolve('./studio/art/boss17.png'))
assert(require('./studio/render-enemies.cjs').teaBoss(17).equals(studio),'创作台盖婶头像需要更新')
console.log('PASS 盖婶三种表情、全部招式、转段、退场和创作台，绘制 '+count+' 帧')
