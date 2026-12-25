'use strict'
// 微信原生小游戏只取平台和窗口信息，不读取设备型号或账号数据。
function platform(wx){
  let name
  try{name=wx.getDeviceInfo?.().platform}catch(_){}
  if(!name)try{name=wx.getSystemInfoSync?.().platform}catch(_){}
  return String(name||'').toLowerCase()
}

const aliases={Shift:'ShiftLeft',Spacebar:'Space',' ':'Space',Esc:'Escape'}
function keyCode(event){
  for(const value of [event.code,event.key]){
    if(typeof value!=='string')continue
    if(/^(Key[WASDRMBF]|Digit[1-4]|Arrow(Up|Down|Left|Right)|Space|Enter|Shift(Left|Right)|Escape)$/.test(value))return value
    if(/^[wasdrmbf]$/i.test(value))return 'Key'+value.toUpperCase()
    if(/^[1-4]$/.test(value))return 'Digit'+value
    if(/^Numpad[1-4]$/.test(value))return 'Digit'+value.slice(-1)
    if(Object.prototype.hasOwnProperty.call(aliases,value))return aliases[value]
  }
}

function createInput(wx,unlock){
  const pc=['windows','mac','ohos_pc'].includes(platform(wx))
  const held=new Set()
  let port,hidden=false,mouseHeld=false,touchId=null,width=0,height=0,inset=0
  // 注册失败时回退到兼容触摸，不能让部分成功的回调再触发一次。
  function listen(events){
    if(!Object.keys(events).every(name=>typeof wx[name]==='function'))return false
    let active=false
    try{
      for(const [name,fn] of Object.entries(events)){
        wx[name](e=>{if(port&&active&&!hidden)fn(e)})
      }
      active=true
    }catch(_){}
    return active
  }
  function keyboard(e,down){
    const code=keyCode(e)
    if(!code||down&&(held.has(code)||e.repeat||e.metaKey||e.ctrlKey||e.altKey))return
    if(down){held.add(code);unlock()}
    else if(!held.delete(code))return
    port.key(code,down)
  }
  function pointer(op,x,y,button=0){
    const id='mouse'
    if(op==='down'&&button!==0&&button!==2)return
    x-=inset
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=width||y<0||y>=height){
      if(mouseHeld&&button!==2){
        mouseHeld=false
        port.point('up',id,0,0,0)
        port.up(id,0,0,true)
      }
      port.point('leave',id,0,0,0)
      return
    }
    if(op==='down'){
      unlock()
      if(button===0)mouseHeld=true
    }else if(op==='up'){
      if(button!==0||!mouseHeld)return
      mouseHeld=false
    }
    // 战场优先处理射击/冲刺，未消费的左键交给菜单、布局编辑器和 HUD。
    if(port.point(op,id,x,y,button)||button===2)return
    if(op==='motion'&&!mouseHeld)return
    port[op](id,x,y)
  }
  function touch(op,cancel=false){
    return e=>{
      for(const q of e.changedTouches||e.touches||[]){
        const x=q.clientX??q.pageX,y=q.clientY??q.pageY
        const id=q.identifier??0
        if(desktop){
          // 旧版 PC 微信仅有左键转发的触摸序列时，仍可用鼠标按住和拖动开火。
          if(op==='down'&&touchId===null)touchId=id
          if(id!==touchId)continue
          pointer(op,cancel?-1:x,y)
          if(op==='up')touchId=null
        }else{
          if(op==='down')unlock()
          port[op](id,x-inset,y,cancel)
        }
      }
    }
  }
  const desktop=pc&&listen({onKeyDown:e=>keyboard(e,true),onKeyUp:e=>keyboard(e,false)})
  const mouse=desktop&&listen({
    onMouseDown:e=>pointer('down',e.x,e.y,e.button),
    onMouseMove:e=>pointer('motion',e.x,e.y),
    onMouseUp:e=>pointer('up',e.x,e.y,e.button)
  })
  // 电脑端的左键还可能被微信模拟为 touch。只启用一套指针事件。
  if(!mouse){
    listen({onTouchStart:touch('down'),onTouchMove:touch('motion'),onTouchEnd:touch('up')})
    listen({onTouchCancel:touch('up',true)})
  }
  function reset(){
    if(mouseHeld)port.up('mouse',0,0,true)
    mouseHeld=false;touchId=null;held.clear()
    port.clear()
  }
  function resize(size={}){
    let v
    try{v=wx.getWindowInfo?.()}catch(_){}
    if(!v)v=wx.getSystemInfoSync()
    const w=size.windowWidth||v.windowWidth,h=size.windowHeight||v.windowHeight
    if(!(w>0&&h>0))return
    const safe=v.safeArea||{}
    let top=safe.top||0
    try{
      const a=wx.getMenuButtonBoundingClientRect?.()
      if(a&&a.bottom>0&&a.bottom<h/4)top=Math.max(a.bottom,top)
    }catch(_){}
    const bottom=Math.max(0,v.windowHeight-(safe.bottom||v.windowHeight))
    reset()
    // 宽窗口中限制游戏区域宽度，保持原视野高度。指针和绘制使用同一左边距。
    width=pc?Math.min(w,Math.max(1,h-top-bottom)*390/640):w
    inset=(w-width)/2;height=h
    port.resize(width,h,v.pixelRatio||1,top,bottom,w)
  }
  return {
    desktop,
    connect(target){
      port=target;resize()
      wx.onWindowResize?.(resize)
      if(pc&&wx.onWindowStateChange)try{
        wx.onWindowStateChange(({state})=>{if(state==='minimize'){reset();port.pause()}})
      }catch(_){}
    },
    hide(){hidden=true;reset();port.pause()},
    show(){hidden=false}
  }
}
module.exports={createInput,platform,keyCode}
