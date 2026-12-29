'use strict'
// node tools/tea-perf-check.cjs 以真实浏览器测第三章转枪、靠岸前交火与两场首领战。
// 计时包括正常绘制，绘图次数于单独的采样帧统计。帧间隔包括渲染调度，不能当作手机实测。
// node tools/tea-perf-check.cjs --quick aim late rack gaiwan blend  比较 78 帧片段（首领从闭门后 1.6 秒起）
// node tools/tea-perf-check.cjs --repeat late  同一浏览器连续跑三次 3-7 交火，区分首次与后续运行。
// --auto 将真实帧间隔送入游戏的画质调整逻辑。单独指定 adaptive 可测试连续慢帧和双摇杆。
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {packageGame}=require('./package-game.cjs')
const args=process.argv.slice(2).filter(k=>!k.startsWith('--'))
const quick=process.argv.includes('--quick'),repeat=process.argv.includes('--repeat')?3:1
const density=Number(process.argv.find(v=>v.startsWith('--dpr='))?.slice(6)||2)
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:density,hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const src=packageGame(require('../minigame/studio-data.json'),{},true).html
    .replaceAll('requestAnimationFrame(frame)','void 0')
    .replace('if(desktop&&env.wx)return','window.sample={s,draw,env,battle,frame,canvas,down,motion,checkFrameTime,tea:requireLocal("./tea-battle")};if(desktop&&env.wx)return')
  await page.addInitScript(()=>{
    let salt=123462
    Math.random=()=>((salt=(Math.imul(salt,1664525)+1013904223)>>>0)/4294967296)
  })
  await page.route('http://127.0.0.1/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:src}))
  if(!args.length||args.includes('adaptive')){
   await page.goto('http://127.0.0.1/?preview=17')
   const test=await page.evaluate(()=>{
     const {s,draw,env,frame,canvas,down,motion}=sample
     env.rogueStart={mode:'stage',level:16,seed:123462}
     s.reset(16);s.chosen=true;s.guide=false;s.optedOut=true;s.intros=127
     s.dock.arrival=1;s.dock.aboard=false;s.begin();s.tick(1/60)
     if(s.mode==='rogue')s.rogueInput(-2)
     s.begin();draw()
     let now=1000
     const advance=(n,dt)=>{for(let i=0;i<n;i++)frame(now+=dt);return canvas.width}
     const initial=canvas.width,css=canvas.clientWidth,normal=advance(52,1000/30)
     advance(1,120);advance(48,1000/30)
     const isolated=canvas.width
     down(1,76,766);motion(1,76,777);down(2,314,766);motion(2,314,716)
     const {left,right}=s
     const slow=advance(75,45),keep=!!(left&&right&&s.left===left&&s.right===right&&s.shooting&&s.left.dy>0&&s.right.dy<0)
     const fixed=canvas.clientWidth===css
     s.reset(17)
     const restored=advance(1,16)
     return {initial,normal,isolated,slow,keep,fixed,restored}
   })
   console.log('adaptive',test)
   assert.equal(test.initial,test.normal);assert.equal(test.initial,test.isolated)
   assert.equal(test.initial,test.restored);assert(test.fixed&&test.keep)
   assert(test.initial>=702?test.slow<test.initial:test.slow===test.initial)
  }
  for(const [level,phase,moves] of [[13,0,['aim']],[17,0,['late']],[14,2,['rack','seal','belt','carousel']],[18,3,['gaiwan','toad','skip','ink','kiln','blend']]]){
   const chosen=moves.filter(k=>!args.length||args.includes(k))
   if(!chosen.length)continue
   await page.goto('http://127.0.0.1/?'+(phase?'boss='+level+'&phase='+phase+'&kit=tea':'preview='+level))
   for(let trial=1;trial<=repeat;trial++)for(const move of chosen){
    const stat=await page.evaluate(async ({move,level,phase,quick,auto})=>{
     const {s,draw,env,battle,tea}=sample
     if(auto){s.mode='win';sample.checkFrameTime(0)}
     env.rogueStart={mode:'stage',level:level-1,seed:123462}
     s.reset(level-1);s.chosen=true;s.guide=false;s.optedOut=true;s.intros=127
     s.dock.arrival=1;s.dock.aboard=false;s.begin()
     s.tick(1/60)
     if(s.mode==='rogue')s.rogueInput(-2)
     s.begin()
     const b=s.boss
     s.elapsed=2
     if(phase){
       b.deck=[tea.menu(b).findIndex(([id])=>id===move)]
       b.cooldown=0;b.spawn=99
       if(level===18)s.choose(1)
     }else if(move==='late'){
       const d=s.route.length*.7,a=s.sea.at(d),v=s.sea.section(d)
       s.p.x=a.x;s.p.y=a.y;s.protected=false;s.dock.open=1
       s.move(v.ux,v.uy)
     }
     const raf=()=>new Promise(done=>requestAnimationFrame(done))
     const render=i=>{
       const t=performance.now()
       if(phase)s.aim(b.x-s.p.x,b.y-s.p.y,40)
       else for(let j=0;j<4;j++){
         const a=(4*i+j)*Math.PI/96
         s.aim(Math.cos(a),Math.sin(a),move==='aim'?15:40)
       }
       s.tick(1/60)
       if(s.mode==='rogue')s.rogueInput(0)
       const u=performance.now()
       draw()
       return [u-t,performance.now()-u]
     }
     for(let i=0;i<10;i++){await raf();render(i)}
     if(phase&&b.cast?.move!==move)throw Error('未进入 '+move+' '+s.mode+' '+b.cast?.move)
     if(!phase&&s.rogue?.seed!==123462)throw Error('地图种子不符')
     const n=quick?78:phase?Math.floor((b.cast.span-b.cast.age)*60):150
     if(quick&&phase)for(let j=0;j<88;j++){
       s.aim(b.x-s.p.x,b.y-s.p.y,40);s.tick(1/60)
     }
     const sim=[],paint=[],gap=[]
     let prev=await raf(),shots=0,fx=0,calls=0,floor=0
     for(let i=0;i<n;i++){
       const [a,b]=render(i+10),ts=await raf()
       sim.push(a);paint.push(b);gap.push(ts-prev)
       if(auto)sample.checkFrameTime(ts-prev)
       prev=ts
       shots=Math.max(shots,s.shots.length);fx=Math.max(fx,s.effects.length)
       if(i===Math.floor(n/2)){
         const p=CanvasRenderingContext2D.prototype,orig={},base=battle.floor
         for(const k of ['fill','stroke','fillRect','fillText','drawImage']){
           orig[k]=p[k];p[k]=function(...v){calls++;return orig[k].apply(this,v)}
         }
         battle.floor=(...v)=>{const f=calls;base(...v);floor=calls-f}
         draw()
         battle.floor=base;Object.assign(p,orig)
         prev=await raf()
       }
     }
     function q(a,p=.95){return +a.sort((a,b)=>a-b)[Math.floor(p*(a.length-1))].toFixed(2)}
     return {move,n,mode:s.mode,width:sample.canvas.width,shots,fx,calls,floor,sim95:q(sim),draw50:q(paint,.5),draw95:q(paint),drawMax:q(paint,1),frame95:q(gap),max:q(gap,1),over25:gap.filter(t=>t>25).length,over50:gap.filter(t=>t>50).length}
    },{move,level,phase,quick,auto:process.argv.includes('--auto')})
    console.log(JSON.stringify({trial,density,...stat}))
    assert.equal(stat.mode,'play')
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
