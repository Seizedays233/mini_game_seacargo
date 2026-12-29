'use strict'
// 用成品页面跑 3-3 开场，比较静止与转动枪口。固定随机图，测试数据留在浏览器内存。
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const src=fs.readFileSync(require('./preview-paths.cjs').demo,'utf8')
   .replaceAll('requestAnimationFrame(frame)','void 0')
   .replace('if(desktop&&env.wx)return','window.testView={s,draw,env,point,down,motion,up,aimOrigin:()=>({scale,playerX,playerY,cy})};if(desktop&&env.wx)return')
  await page.route('http://review.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:src}))
  for(const pc of [false,true]){
  await page.goto('http://review.test/?preview=13&seed=123462'+(pc?'&desktop=1':''))
  for(const rotate of [false,true]){
   const metrics=await page.evaluate(async ({pc,rotate})=>{
    const {s,draw,env,point,down,motion,up,aimOrigin}=testView
    env.rogueStart={seed:123462}
    s.reset(12);s.chosen=true;s.guide=false;s.optedOut=true;s.intros=127
    s.dock.arrival=1;s.dock.aboard=false;s.begin()
    s.tick(1/60)
    if(s.mode==='rogue')s.rogueInput(-2)
    s.begin()
    s.elapsed=2
    draw()
    const {scale,playerX,playerY,cy}=aimOrigin()
    if(!pc)down(9,311*scale,cy*scale)
    const p=CanvasRenderingContext2D.prototype,orig={}
    let water=0,calls=0,strokes=0
    const waterFn=s.sea.water
    s.sea.water=(...v)=>{water++;return waterFn(...v)}
    for(const k of ['fill','fillRect','stroke','fillText','drawImage']){
      orig[k]=p[k];p[k]=function(...args){calls++;if(k==='stroke')strokes++;return orig[k].apply(this,args)}
    }
    const raf=()=>new Promise(ok=>requestAnimationFrame(ok))
    const render=i=>{
      const a=rotate?i*Math.PI/24:0
      const t=performance.now()
      for(let j=0;j<4;j++){
        const dir=a-(rotate?(3-j)*Math.PI/96:0),x=Math.cos(dir),y=Math.sin(dir)
        if(pc)point('motion',1,(playerX+130*x)*scale,(playerY+130*y)*scale,0)
        else motion(9,(311+15*x)*scale,(cy+15*y)*scale)
      }
      s.tick(1/60)
      const u=performance.now()
      draw()
      return [u-t,performance.now()-u]
    }
    for(let i=0;i<8;i++){await raf();render(i)}
    calls=strokes=water=0;render(8)
    const cost={calls,strokes,water}
    Object.assign(p,orig);s.sea.water=waterFn
    const sim=[],paint=[],gap=[]
    let last=await raf()
    for(let i=1;i<=72;i++){
      const [a,b]=render(i),now=await raf()
      sim.push(a);paint.push(b);gap.push(now-last);last=now
    }
    const q=arr=>+arr.sort((a,b)=>a-b)[Math.floor(.95*(arr.length-1))].toFixed(2)
    if(!pc)up(9,311*scale,cy*scale,false)
    return {pc,rotate,mode:s.mode,seed:s.rogue?.seed,angle:s.p.angle,...cost,sim95:q(sim),paint95:q(paint),frame95:q(gap),over25:gap.filter(n=>n>25).length}
   },{pc,rotate})
   console.log(JSON.stringify(metrics))
   assert.equal(metrics.mode,'play')
   assert.equal(metrics.seed,123462)
    assert(Math.abs(Math.cos(metrics.angle)-(rotate?-1:1))<.01)
    assert.equal(metrics.water,0,'静止转枪不应反复测量栏杆位置')
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
