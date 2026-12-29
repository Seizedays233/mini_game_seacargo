'use strict'
// node tools/transit-review.cjs。直接嵌入游戏的绘制模块，回看页不接触用户存档。
const fs=require('node:fs'),path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const {dir}=require('./preview-paths.cjs')
const {diveSeconds}=require('../minigame/docking')
const makePort=require('../minigame/port')
const source=name=>fs.readFileSync(path.resolve(__dirname,'../minigame',name),'utf8')
const sound=name=>'data:audio/wav;base64,'+fs.readFileSync(path.resolve(__dirname,'../minigame/audio',name+'.wav')).toString('base64')
const width=390,height=844
const scenes=diveSeconds.map((seconds,i)=>{
  const level=5+i,profile={'harbor-v1-open':9,'harbor-v1-last':level,'harbor-v1-guide':'off','harbor-v1-taught':11,'harbor-v1-intros':127}
  let state
  const canvas=createCanvas(width,height),read=k=>profile[k],write=(k,v)=>{profile[k]=v;return true}
  const port=makePort(canvas,{read,write,deviceRead:read,deviceWrite:write,previewRun:true,desktop:false,random:()=>.45,
    layer:createCanvas,rogueStart:{mode:'stage',level,seed:123462},
    studioStart:s=>{state=s;s.mode='transit';s.transit=0}})
  port.resize(width,height,1)
  port.frame(0)
  // 只保留虹膜边缘的地图底图。操作键由回看页替代。
  const c=canvas.getContext('2d')
  c.drawImage(canvas,0,733,width,42,0,775,width,42)
  return {level,home:{name:state.home.name},route:{depth:state.route.depth},frames:Math.round(seconds*60),base:canvas.toDataURL('image/jpeg',.91)}
})
const modules=['transit-water','achi-ring','diving-glass','diving-lift'].map(key=>
  "factory['./"+key+"']=function(module,require){\n"+source(key+'.js')+'\n}').join('\n')
const out=path.join(dir,'第二章过场回看.html')
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:;">
<title>第二章过场回看 · 深海投递员</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;color:#f6f4dd;font:15px/1.5 "Microsoft YaHei",sans-serif;background:radial-gradient(ellipse at 20% 8%,#175470 0%,#091d32 50%,#040e22)}
main{display:grid;grid-template-columns:minmax(240px,min(44vh,430px)) minmax(340px,420px);gap:clamp(20px,5vw,68px);align-items:center;padding:2.4vh 18px}
#screen{width:100%;display:block;border-radius:20px;box-shadow:0 0 0 2px #5d9bae,0 20px 59px #03111c88;cursor:pointer}
p,h1{margin:0}h1{font-size:clamp(23px,3.6vh,34px);letter-spacing:.035em;margin:4px 0 18px}
p{color:#74f1df;font-weight:bold;letter-spacing:.08em}button{border:1px solid #3c677e;border-radius:11px;background:#0a253a;color:#d0e6f1;padding:10px 6px;cursor:pointer;font:inherit;font-weight:bold;white-space:nowrap;touch-action:manipulation}
button:hover{border-color:#7bd9ef;background:#13405a}button[aria-pressed=true]{background:#153e4c;border-color:#6de7d2;color:#88ffe4}
#list{display:grid;gap:7px}#list button{padding:4px 16px 4px 6px;display:flex;align-items:center;gap:13px;text-align:left;font-size:17px}
#list canvas{width:clamp(46px,6.5vh,72px);border-radius:8px}#list span{flex:auto}small{font-size:13px;font-variant-numeric:tabular-nums;font-weight:400;color:#a9c4d6}
#list small:first-of-type{color:#89d9d6}.controls{display:flex;gap:6px;align-items:center;margin-top:10px}.controls button{flex:1}
#play{background:#ffcc5b;color:#241f1e;border-color:#ffed9f}input{display:block;flex:1;min-width:60px;accent-color:#67f0d1;cursor:pointer}
#counter{color:#ffe39b;width:105px;text-align:right}footer{text-align:center;margin-top:14px;color:#99b5ca;font-size:12px}
@media(max-width:700px){main{display:flex;flex-direction:column;width:100%;padding:12px;gap:12px}#screen{width:min(100%,26vh)}aside{width:min(100%,440px)}
#list{grid-template-columns:repeat(5,1fr);gap:4px}#list button{flex-direction:column;gap:3px;font-size:12px;padding:3px 0}
#list small{display:none}h1{margin:0 0 8px;font-size:18px}p,footer{display:none}.controls button{font-size:13px;padding:8px 4px}}
</style>
<main><canvas id="screen" width="780" height="1688" aria-label="下潜过场，点击暂停或继续"></canvas>
<aside><p>深海投递员 &nbsp; / &nbsp; 第二章</p><h1>海沟里的摄影师 · 过场回看</h1><div id="list"></div>
<div class="controls"><input id="track" type="range" min="0" step="1" value="0" aria-label="当前镜头进度"><small id="counter"></small></div>
<div class="controls"><button id="prev">上一帧</button><button id="play">暂停</button><button id="next">下一帧</button><button id="repeat" aria-pressed="false">五段连播</button></div>
<div class="controls"><button data-speed=".25">¼ 倍</button><button data-speed=".5" aria-pressed="true">½ 倍</button><button data-speed="1">原速</button><button id="mute" aria-pressed="false">开启音效</button></div>
<footer>空格暂停或继续 &nbsp; · &nbsp; 左右键逐帧查看 &nbsp; · &nbsp; 数字 1–5 切换镜头</footer>
</aside></main><script>
'use strict'
const factory={},cache={'./docking':{diveSeconds:${JSON.stringify(diveSeconds)}}}
${modules}
function load(name){if(!cache[name]){const m={};factory[name](m,load);cache[name]=m.exports}return cache[name]}
const list=${JSON.stringify(scenes)},sounds=[new Audio('${sound('subEngine')}'),new Audio('${sound('hatchOpen')}')]
const get=id=>document.getElementById(id),panel=get('list'),screenCanvas=get('screen'),c=screenCanvas.getContext('2d')
const createLift=load('./diving-lift'),lift=createLift(c),track=get('track')
let index=0,frame=0,speed=.5,running=!matchMedia('(prefers-reduced-motion: reduce)').matches,loop=false,audible=false,start=null
c.scale(2,2)
for(const [i,s] of list.entries()){
 const img=s.img=new Image();img.src=s.base
 const b=s.button=document.createElement('button')
 b.innerHTML='<canvas width="136" height="136"></canvas><small>2-'+(i+1)+'</small><span>'+s.home.name+'</span><small>'+s.route.depth+' 米</small>'
 const icon=b.firstChild.getContext('2d')
 icon.scale(.42,.42);icon.translate(-33,-236)
 createLift(icon)(s,390,844,0,0,[.5,.57,.52,.5,.37][i])
 b.onclick=()=>{frame=0;start=null;choose(i);pause(false);play(0);draw()}
 panel.append(b)
}
function press(b,value){b.setAttribute('aria-pressed',String(value))}
function play(i){if(audible&&running){const a=sounds[i];a.currentTime=0;a.play().catch(()=>{})}}
function choose(i){index=i;list.forEach((s,j)=>press(s.button,i===j));track.max=list[i].frames-1}
function draw(){
 const s=list[index],k=Math.min(s.frames-1,Math.floor(frame))
 c.fillStyle='#04172a';c.fillRect(0,0,390,844)
 if(s.img.naturalWidth)c.drawImage(s.img,0,0,390,844)
 lift(s,390,844,0,0,k/s.frames)
 track.value=k;get('counter').textContent=(k/60).toFixed(2)+' / '+(s.frames/60).toFixed(2)+' 秒'
}
function tick(t){
 if(!running)return
 const before=frame
 frame+=start==null?0:Math.min(100,t-start)*.06*speed;start=t
 const total=list[index].frames
 if(before<total*.77&&frame>=total*.77)play(1)
 if(frame>=total){frame-=total;choose(loop?index:(index+1)%list.length);play(0)}
 draw();requestAnimationFrame(tick)
}
function pause(stop){
 const was=running;running=!stop;start=null
 get('play').textContent=running?'暂停':'继续'
 if(!was&&running)requestAnimationFrame(tick)
}
function seek(f){pause(true);frame=Math.max(0,Math.min(list[index].frames-1,Math.floor(f)));draw()}
track.oninput=()=>seek(+track.value)
get('prev').onclick=()=>seek(frame-1);get('next').onclick=()=>seek(frame+1)
screenCanvas.onclick=get('play').onclick=()=>pause(running)
get('repeat').onclick=function(){loop=!loop;press(this,loop);this.textContent=loop?'单段循环':'五段连播'}
get('mute').onclick=function(){audible=!audible;press(this,audible);this.textContent=audible?'关闭音效':'开启音效';if(!audible)sounds.forEach(a=>a.pause());else if(running){frame=0;play(0)}}
const rates=document.querySelectorAll('[data-speed]')
rates.forEach(b=>b.onclick=()=>{speed=+b.dataset.speed;rates.forEach(a=>press(a,a===b))})
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Space')pause(running)
 else if(e.code==='ArrowLeft'||e.code==='ArrowRight')seek(frame+(e.code==='ArrowLeft'?-1:1))
 else if(/^[1-5]$/.test(e.key))list[+e.key-1].button.click()
 else return
 e.preventDefault()
})
choose(0);frame=running?0:list[0].frames*.5
if(!running)get('play').textContent='继续'
list[0].img.onload=draw;draw();if(running)requestAnimationFrame(tick)
</script></html>`
fs.writeFileSync(out,html)
console.log(out)
