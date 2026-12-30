'use strict'
// 只在 ?desktop=1 或离线电脑版中挂载。游戏画布与两侧工具分离，保存时只取画布。
function createDesktop(port,surface,refit,illustrations,unlock){
 const body=document.body,gameName=requireLocal('./brand').name
 body.classList.add('desktop')
 surface.setAttribute('aria-label',gameName+'，WASD 移动，鼠标瞄准，左键开火')
 const style=document.createElement('style')
 style.textContent=`
 .desktop{--a:#6bf6d7;--p:#a3c7d5;--bg:#071f31;--gap:clamp(15px,2.25vw,38px);--panel:clamp(202px,18.5vw,268px);isolation:isolate;display:flex;align-items:center;justify-content:center;gap:var(--gap);background:#031423;font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif}
 .desktop::before{content:"";position:fixed;inset:-12px;z-index:-2;background-image:linear-gradient(180deg,#03203d78 0%,#001527df 55%,#021223e8 100%),var(--sea);background-size:cover;background-position:center 48%;filter:blur(5px)}
 .desktop::after{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(90deg,#02152485,transparent 48%,#02152485)}
 .desktop main{order:2;flex-shrink:0;border-radius:18px;box-shadow:0 0 0 1px #7be4ff6b,0 0 0 6px #021624ad,0 24px 84px #0007}
 .desktop aside,.desktop #rotate{display:none}
 .desktop canvas{cursor:crosshair}
 .desk{order:1;width:var(--panel);flex-shrink:0;max-height:calc(100dvh - 28px);overflow:auto;scrollbar-width:thin;scrollbar-color:#406678 transparent;touch-action:pan-y;color:#eefcff;font-size:14px}
 .desk *{touch-action:pan-y}
 .desk.tools{order:3}
 .desk h1{margin:0 auto 14px;width:95%;max-width:235px}
 .desk h1 img{display:block;width:100%;height:auto}
 .desk h2{margin:0 0 12px;font-size:16px;letter-spacing:.6px;color:#e2f6fb}
 .desk h2 span{color:var(--a);font-weight:600;font-size:12px;letter-spacing:1px;float:right;line-height:22px}
 .desk section{border-radius:18px;padding:18px;background:linear-gradient(130deg,#0d3042f5,#061d2ef7);border:1px solid #7dc4df42;margin-bottom:12px}
 .desk section:last-child{margin:0}
 .desk button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:0 12px;height:42px;border-radius:10px;background:#153d52;color:#d8f4fa;border:1px solid #4e788866;font:inherit;font-weight:600;cursor:pointer;transition:border-color .13s}
 .desk button+button{margin-top:7px}
 .desk button:disabled{opacity:.46;cursor:default;pointer-events:none}
 .desk button:hover{background:#215369;color:white;border-color:#79d6df97}
 .desk button:focus-visible{outline:2px solid #ffe388;outline-offset:2px}
 .desk button[aria-pressed=true],.desk .strong{color:#042932;background:var(--a);border-color:#b8fff0}
 .desk .strong:hover{background:#a8ffeb;color:#032836}
 .desk button[aria-pressed=true] i,.desk button[aria-pressed=true] em{color:#0a5960}
 .desk button[aria-pressed=true] kbd,.desk .strong kbd{background:#ffffff55;border-color:#0b746777;color:#0c474b}
 .desk .route{justify-content:flex-start;gap:16px}
 .desk .route i{font:700 13px Consolas,monospace;color:#89c7db}
 .desk .route em{margin-left:auto;font:600 12px system-ui;color:#ffcf81}
 .desk .split{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
 .desk .split button{margin:0;padding:0 6px;justify-content:center;font-size:13px;gap:6px}
 .desk .quick{padding:0 12px 0 3px;height:59px;justify-content:flex-start;background:linear-gradient(100deg,#643631,#202e40 90%);color:#ffda98;border-color:#ba75436b;gap:10px}
 .desk .quick small{display:block;font-size:11px;font-weight:500;margin-bottom:2px}
 .desk h2:nth-of-type(2){margin-top:17px}
 .desk .quick[data-boss="5"],.desk .quick[data-boss="10"]{background:linear-gradient(100deg,#332e59,#152c43);border-color:#6f82bc99;color:#d5c7ff}
 .desk .quick:hover,.desk .quick[aria-pressed=true]{border-color:var(--a);color:#fff;background:#19566b}
 .desk .quick canvas{width:65px;height:54px;cursor:pointer}
 .desk .foot{color:var(--p);font-size:12px;text-align:center;line-height:1.7;margin:12px 0 0}
 .desk .keys{display:flex;align-items:center;justify-content:space-between;gap:6px;color:#c3dce6;font-size:13px;min-height:33px}
 .desk kbd{display:inline-block;padding:3px 7px;min-width:24px;text-align:center;font:600 12px/1.25 system-ui,sans-serif;color:#d7edf5;background:#061b29;border:1px solid #426277;border-radius:5px;white-space:nowrap}
 .desk .status{border-top:1px solid #44718766;margin-top:12px;padding-top:10px;color:var(--p);font-size:12px;line-height:1.9;font-variant-numeric:tabular-nums}
 .desk #desk-info{white-space:pre-line}
 .desk #desk-status{color:#ffe09d;min-height:22px}
 .desk .mode{height:34px;color:var(--p);font-size:12px;border:0;background:#081e2e70}
 @media(max-height:780px),(max-width:1090px){.desk{font-size:13px}.desk section{padding:13px}.desk h1{max-width:185px;margin-bottom:9px}.desk h2{font-size:14px;margin-bottom:9px}.desk .keys{min-height:28px;font-size:12px}.desk button{height:35px}.desk .quick{height:48px}.desk .quick canvas{width:56px;height:46px}.desk button+button{margin-top:5px}.desk .split button{margin:0}.desk .split{margin-top:8px}.desk .status{margin-top:10px;padding-top:8px}.desk kbd{padding:2px 5px}}
 @media(max-width:840px){.desktop{--panel:185px;--gap:12px}.desk section{padding:10px}.desk .route{gap:10px}}
 @media(max-width:730px){.desktop{--panel:0px;--gap:0px}.desk{display:none}}
 `
 document.head.appendChild(style)
 const imageURL=(name,format)=>'data:image/'+format+';base64,'+illustrations['art/'+name]
 body.style.setProperty('--sea','url('+imageURL('harbor.jpg','jpeg')+')')
 const make=(className,content)=>{
   const el=document.createElement('div')
   el.className='desk '+className;el.innerHTML=content;body.appendChild(el);return el
 }
 const stages=requireLocal('./voyage').routes,crab=requireLocal('./crab')
 const btn=(cmd,text,key,cls='')=>'<button class="'+cls+'" data-action="'+cmd+'">'+text+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
 const routes=make('routes','<h1><img src="'+imageURL('title.png','png')+'" alt="'+gameName+'"></h1>'+
   '<section><button data-action="secondSave">'+(secondSave&&!thirdSave?'第二章连续试玩 · 自动存档':'第二章连续试玩  ›')+'</button><button data-action="thirdSave">'+(secondSave&&thirdSave?'第三章连续试玩 · 自动存档':'第三章连续试玩  ›')+'</button><h2 style="margin-top:14px">青屿港邮路<span>第一章</span></h2>'+
   stages.map((r,i)=>(i===10?'<h2>一盏失窃的茶<span>第三章</span></h2>':i===5?'<h2>海沟里的摄影师<span>第二章</span></h2>':'')+'<button class="route" data-stage="'+(i+1)+'"><i>'+r.chapter.id+'-'+r.number+'</i>'+r.name+'<em>'+(i===0?'教学':[2,4,7,9,13,17].includes(i)?'首领':'')+'</em></button>').join('')+
   '<div class="split">'+btn('prev','上关','[')+btn('next','下关',']')+'</div></section>'+
   '<section><h2>首领直达</h2>'+
   '<button class="quick" data-boss="3"><canvas width="150" height="124"></canvas><span aria-label="'+crab.fullName+'"><small>'+crab.title+'</small>'+crab.name+'</span></button>'+
   '<button class="quick" data-boss="5"><canvas width="150" height="124"></canvas>深渊灯母</button>'+
   '<button class="quick" data-boss="8"><canvas width="150" height="124"></canvas><span><small>收线工</small>卷师傅</span></button>'+
   '<button class="quick" data-boss="10"><canvas width="150" height="124"></canvas><span><small>吞声鮟鱇</small>万响</span></button>'+
   '<button class="quick" data-boss="14"><canvas width="150" height="124"></canvas><span><small>行李认领员</small>甲有余</span></button>'+
   '<button class="quick" data-boss="18"><canvas width="150" height="124"></canvas><span><small>茶壶房东</small>盖婶</span></button></section>'+
   '<p class="foot">电脑试玩 · 不影响正式存档</p>')
 if(secondSave)routes.querySelector(thirdSave?'[data-action="thirdSave"]':'[data-action="secondSave"]').disabled=true
 for(const c of routes.querySelectorAll('canvas')){
   const n=Number(c.parentElement.dataset.boss),big=n===5||n===10||n===18,ctx=c.getContext('2d')
   if(n>10){
     ctx.translate(75,66);ctx.scale(.76,.76)
     requireLocal('./tea-art')(ctx).boss({tea:n-1,state:'fight',phase:1,x:0,y:0,big,hp:100,max:100,time:0,flash:0},.75)
     continue
   }
   if(n>5){
     ctx.translate(75,66);ctx.scale(.78,.78)
     requireLocal('./deep-art')(ctx).boss({state:'fight',phase:1,x:0,y:0,big},.75)
     continue
   }
   ctx.translate(75,big?70:60)
   const z=big ? .59 : 1.07;ctx.scale(z,z)
   requireLocal('./boss-art')(ctx)({state:'fight',phase:1,x:0,y:0,r:big?68:39,big,hp:100,max:100,progress:1,flash:0,strike:0},.75)
 }
 const keys=[['移动','W A S D'],['瞄准 / 开火','鼠标移动 / 左键'],['冲刺','空格 / Shift / 右键'],['切枪 / 换弹','1 – 4 / R'],['查看地图','M'],['暂停 / 继续','Esc']]
 const right=make('tools','<section><h2>键鼠操作</h2>'+
   keys.map(([s,k])=>'<div class="keys">'+s+'<kbd>'+k+'</kbd></div>').join('')+
   '<div class="split">'+btn('retry','重试','T')+btn('pause','暂停','Esc')+'</div></section>'+
   '<section><h2>截图检查<span id="desk-state"></span></h2>'+
   btn('freeze','定格画面','F')+btn('step','前进一帧','.')+btn('copy','复制图片','C')+btn('save','保存截图','P','strong')+
   '<div class="status"><div id="desk-info"></div><div id="desk-status" aria-live="polite">截图只保留游戏画面</div></div></section>'+
   btn('phone','显示手机界面','V','mode'))
 const state=right.querySelector('#desk-state'),info=right.querySelector('#desk-info'),status=right.querySelector('#desk-status')
 const action=cmd=>right.querySelector('[data-action="'+cmd+'"]')
 let until=0,prev='',lastUpdate=0
 const note=text=>{status.textContent=text;until=performance.now()+2700}
 function refresh(force=false){
   if(!force&&performance.now()-lastUpdate<110)return
   lastUpdate=performance.now()
   const g=port.inspect(),range=g.chamber,id=[g.mode,g.film,g.frozen,g.level,g.preview,g.phone,range?.name,range?.stopped,g.loss].join('/')
   if(id!==prev){
     prev=id
     const lobby=['login','home','routes','garage','profile','times'].includes(g.mode)
     surface.style.cursor=lobby?'pointer':'crosshair'
     for(const cmd of ['retry','pause','step'])action(cmd).disabled=lobby
     for(const cmd of ['prev','next']){
       routes.querySelector('[data-action="'+cmd+'"]').disabled=!!range||(cmd==='prev'?g.level===0:g.level===stages.length-1)
     }
     for(const el of routes.querySelectorAll('[data-stage],[data-boss]')){
       el.disabled=!!range
       el.setAttribute('aria-pressed',String(!range&&Number(g.preview?el.dataset.boss:el.dataset.stage)===g.level+1))
     }
     action('freeze').setAttribute('aria-pressed',String(g.frozen))
     action('freeze').firstChild.data=g.frozen?'解除定格':'定格画面'
     action('phone').firstChild.data=g.phone?'返回键鼠界面':'显示手机界面'
     action('pause').firstChild.data=g.mode==='pause'||range?.stopped?'继续':'暂停'
     state.textContent=g.frozen?'已定格':g.film==='intro'?'开场剧情':({login:'登录',home:'主界面',routes:'选关',garage:'改装室',profile:'个人资料',times:'航程记录',ready:'待出发',play:'进行中',lost:'氧气耗尽',win:'已送达',transit:'转场',pause:'已暂停',rogue:'武器强化',weapon:'武器说明',fan:'风扇教学',intro:'教学选择'})[g.mode]||''
   }
   if(g.loss&&!g.frozen)state.textContent=g.loss
   if(range&&!g.frozen)state.textContent=range.stopped?'已定格':'深海靶场'
   info.textContent=range?range.name+'  ·  秒伤 '+Math.round(range.dps)+'\n无限供氧和备弹  ·  退出后返回原界面':
     ['login','home','routes','garage','profile','times'].includes(g.mode)?'本机试玩 · 左侧为独立审关入口':stages[g.level].chapter.id+'-'+stages[g.level].number+'  '+g.name+'  ·  '+g.elapsed.toFixed(1)+' 秒\n'+
     '坐标  '+Math.round(g.x)+' , '+Math.round(g.y)+'   ·   余氧 '+Math.ceil(g.air)+'%'
   if(performance.now()>until)status.textContent=g.frozen?'按 F 返回游戏':'截图只保留游戏画面'
 }
 function capture(copy){
   const g=port.inspect(),name=gameName+'_'+(g.chamber?'深海靶场_'+g.chamber.name:stages[g.level].chapter.id+'-'+stages[g.level].number+'_'+g.name+'_X'+Math.round(g.x)+'_Y'+Math.round(g.y))+'_'+Date.now()+'.png'
   const save=blob=>{
     const a=document.createElement('a')
     a.href=URL.createObjectURL(blob);a.download=name;body.appendChild(a);a.click();a.remove()
     setTimeout(()=>URL.revokeObjectURL(a.href),5000)
     note(copy?'无法复制，已改为下载':'已生成 PNG 截图')
   }
   const png=new Promise(resolve=>surface.toBlob(resolve,'image/png'))
   if(copy&&navigator.clipboard&&navigator.clipboard.write&&window.ClipboardItem){
     try{
       navigator.clipboard.write([new ClipboardItem({'image/png':png})]).then(()=>note('已复制，可直接粘贴'),()=>png.then(save))
       return
     }catch(e){}
   }
   png.then(save)
 }
 function command(cmd){
   if(cmd==='thirdSave'){if(!secondSave||!thirdSave)location.search='?desktop=1&chapter=3';return}
   if(cmd==='secondSave'){if(!secondSave||thirdSave)location.search='?desktop=1&chapter=2';return}
   const g=port.inspect()
   if(cmd==='save'||cmd==='copy')return capture(cmd==='copy')
   if(['login','home','routes','garage','profile','times'].includes(g.mode)&&['step','retry','pause'].includes(cmd))return
   if(cmd==='freeze')port.freeze(!g.frozen)
   else if(cmd==='step')port.step()
   else if(cmd==='retry'){
     // 战败后让重试键和弹窗按钮走同一条路径，避免跳过动画或中断复活。
     if(g.mode==='lost'&&g.boss&&!g.challenge){port.key('KeyT',true);port.key('KeyT',false)}
     else port.retry()
   }
   else if(cmd==='prev'||cmd==='next')port.jump(g.level+(cmd==='next'?1:-1))
   else if(cmd==='phone'){port.setPhone(!g.phone);refit()}
   else if(cmd==='pause'){
     if(g.frozen)port.freeze(false)
     else{port.key('Escape',true);port.key('Escape',false)}
   }
   refresh(true)
 }
 for(const el of [routes,right])el.addEventListener('click',event=>{
   const button=event.target.closest('button')
   if(!button)return
   unlock();button.blur()
   const {action,stage,boss}=button.dataset
   if(action)command(action)
   else port.jump(Number(stage||boss)-1,!!boss)
   refresh(true)
 })
 const commands={KeyT:'retry',KeyF:'freeze',KeyP:'save',KeyC:'copy',Period:'step',BracketLeft:'prev',BracketRight:'next',KeyV:'phone'}
 function handle(event,on){
   // 补选面板标注的 F 是自动分配，优先交给游戏。其余场景仍可按 F 定格。
   if(event.code==='KeyF'){
     const g=port.inspect()
     if(!g.frozen&&g.mode==='rogue'&&g.rogue?.free)return false
   }
   const cmd=commands[event.code]
   if(!cmd&&!port.inspect().frozen)return false
   event.preventDefault()
   if(on){
     unlock()
     if(cmd)command(cmd)
     else if(event.code==='Escape')command('freeze')
   }
   return true
 }
 function size(){
   const h=port.inspect().phone?844:720,panel=routes.offsetWidth,gap=parseFloat(getComputedStyle(body).columnGap)||0
   const width=Math.min(624,Math.floor((innerHeight-32)*390/h),innerWidth-2*(panel+gap)-24)
   return [width,Math.round(width*h/390)]
 }
 refresh(true)
 return {refresh,handle,size}
}
