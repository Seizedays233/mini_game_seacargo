'use strict'
// 用 Chromium 的真实播放节点和波形检查独立回港预览。可传入本地试玩地址。
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright')
const voice=require('../minigame/voice')
const {routes}=require('../minigame/voyage')
const createDive=require('../minigame/core')
const {soundBank}=require('./score.cjs')
const bank=soundBank()
const f=routes[4].finale
function checkTimeline(){
 const keys=Object.keys(bank).filter(k=>k.startsWith('talk')||k==='horn')
 for(const k of keys){
   assert(fs.readFileSync('minigame/audio/'+k+'.wav').equals(bank[k]),'待重新生成 '+k)
   const data=bank[k],n=(data.length-44)/2
   let sum=0,peak=0
   for(let j=0;j<n;j++){
     const v=data.readInt16LE(44+2*j)/32768
     sum+=v*v;peak=Math.max(peak,Math.abs(v))
   }
   assert(peak<.5&&Math.sqrt(sum/n)>.02,k+' 音量异常')
 }
 for(const text of [...f.pier]){
   const timeline=voice.pier(text),sounds=[]
   for(let frame=1;frame<=140;frame++)timeline.play(frame/60,1/60,k=>sounds.push(k))
   assert(sounds.length>=3&&sounds.every(k=>bank[k]&&k.startsWith(text[0]==='阿波'?'talkBo':'talkChi')))
   assert(sounds.at(-1).endsWith(text[1].endsWith('？')?'4':'5'))
 }
 const calls=[],save={'harbor-v1-open':4,'harbor-v1-last':4,'harbor-v1-guide':'off'}
 const s=createDive({read:k=>save[k],write:(k,v)=>save[k]=v,sound:k=>calls.push(k)})
 const step=n=>{while(n-->0)s.tick(1/60)}
 step(15);assert(calls.some(k=>k.startsWith('talkBo')))
 s.pause();calls.length=0;step(75);assert.deepEqual(calls,[])
 s.resume();s.advanceRadio();calls.length=0;step(96)
 assert(calls.length>0&&calls.every(k=>k.startsWith('talkChi')))
 calls.length=0;step(100);assert.deepEqual(calls,[])
 s.sound=false
 for(let j=1;j<900;j++)s.pierSound((j-1)/60,j/60)
 assert.deepEqual(calls,[])
 console.log('PASS 短音波形、问句上扬、句尾收音、切换说话人、暂停、音效开关')
}
async function preview(url){
 const b=await chromium.launch({headless:true,channel:'chrome',args:['--autoplay-policy=document-user-activation-required']})
 try{
   const p=await b.newPage({viewport:{width:1280,height:800}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
     window.sounds=[];window.labels=[]
     const original=AudioBufferSourceNode.prototype.start
     AudioBufferSourceNode.prototype.start=function(...args){
       const key=Object.keys(buffers).find(k=>buffers[k]===this.buffer)
       const ctx=this.context,a=ctx.createAnalyser(),wave=new Float32Array(2048)
       this.connect(a)
       const rec={key,time:ctx.currentTime,peak:0}
       sounds.push(rec)
       const sample=setInterval(()=>{
         a.getFloatTimeDomainData(wave)
         for(const x of wave)rec.peak=Math.max(rec.peak,Math.abs(x))
       },16)
       this.addEventListener('ended',()=>{clearInterval(sample);a.disconnect()})
       return original.apply(this,args)
     }
     const text=CanvasRenderingContext2D.prototype.fillText
     CanvasRenderingContext2D.prototype.fillText=function(v,...a){
       if(this.globalAlpha>.4&&!labels.includes(v))labels.push(v)
       return text.call(this,v,...a)
     }
   })
   if(!url){
     const body=fs.readFileSync(require('./preview-paths.cjs').desktop,'utf8')
     await p.route('http://pier.test/**',r=>r.fulfill({contentType:'text/html;charset=utf-8',body}))
   }
   await p.goto(url||'http://pier.test/?preview=5&ending=1')
   await p.waitForFunction(()=>typeof audio!=='undefined'&&audio)
   const state=await p.evaluate(()=>audio.state)
   if(state!=='running'){
     await p.waitForFunction(()=>labels.includes('点击播放回港片段'),null,{timeout:3000})
     await p.locator('main canvas').click()
   }
   await p.waitForFunction(()=>sounds.some(e=>e.key==='horn'&&e.peak>.20),null,{timeout:12500})
   const result=await p.evaluate(()=>({sounds,labels,state:audio.state}))
   assert.equal(result.state,'running')
   assert.deepEqual(result.sounds.map(e=>e.key.replace(/\d+$/,'')).filter((k,i,all)=>all[i-1]!==k),['talkChi','talkBo','talkChi','horn'])
   assert(result.sounds.filter(e=>e.key==='horn').length===1)
   assert(result.sounds.filter(e=>e.key.startsWith('talk')&&e.peak>.01).length>=6)
   assert(f.pier.every(([,text])=>result.labels.includes(text)))
   assert.deepEqual(errors,[])
   console.log('PASS 预览初始状态',state,'拟声',result.sounds.length-1,'次，船笛峰值',result.sounds.at(-1).peak)
 }finally{await b.close()}
}
checkTimeline()
preview(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
