'use strict'
// 先 node tools/build.cjs，再 node tools/rescue-preview.cjs [输出目录]。
// 只用本地画布编码，复用失败流程测试的临时账号和正式战斗入口。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,GifEncoder}=require('@napi-rs/canvas')
const {dir}=require('./preview-paths.cjs')
const {launch}=require('./defeat-check.cjs')
const out=path.resolve(process.argv[2]||dir)
// 使用 GIF 能精确表达的 20ms 帧距，按实机帧入口采样。
const width=320,height=692,fps=50
const deny=()=>assert.fail('打捞预览不能读写普通存档')

async function scene(cause,gif){
 const surface=createCanvas(390,844),small=createCanvas(width,height)
 const ctx=small.getContext('2d'),events=[]
 const state={search:'?boss=8&defeat='+cause,hostname:'127.0.0.1',protocol:'http:'}
 const {s,draw,buttons,port}=launch(state,()=>({matches:true}),{},deny,deny,surface,events)
 port.resize(390,844,1);await port.start({});port.setPhone(true);draw()
 assert.equal(s.mode,'ready')
 s.aim(0,1,42);s.off()
 // 从触发前约 0.4 秒开始，最后一帧停留至能看清结果。GIF 以 10ms 为单位。
 const lead=[]
 let loss=-1,stop=360
 for(let frame=0;frame<stop;frame++){
   port.frame(1000+frame*1000/fps)
   if(loss<0&&s.mode==='lost'){
     loss=frame
     stop=loss+Math.ceil((s.resultDelay+.55)*fps)
     assert.equal(!!s.fatalHit,cause==='hit')
     for(const buf of lead)gif.addFrame(buf,width,height,{delay:20})
     lead.length=0
   }
   ctx.drawImage(surface,0,0,width,height)
   if(loss<0){
     lead.push(Buffer.from(small.data()))
     if(lead.length>20)lead.shift()
   }else{
     const delay=frame+1>=stop?690:20
     gif.addFrame(small.data(),width,height,{delay})
   }
 }
 assert(loss>0&&buttons().some(b=>b.id==='retryBoss'),'没有到达失败结算')
 assert(events.includes('anchorSet')&&events.includes('chainDrop'))
}
async function main(){
 const gif=new GifEncoder(width,height,{repeat:0,quality:10})
 for(const cause of ['hit','air'])await scene(cause,gif)
 const file=path.join(out,'背包打捞演示.gif')
 fs.mkdirSync(out,{recursive:true})
 console.log(file,gif.frameCount,'frames')
 fs.writeFileSync(file,gif.finish())
}
main().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
