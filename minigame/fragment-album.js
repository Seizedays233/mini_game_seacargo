'use strict'
// 纸片、拾取时的缩图和藏品柜拼图共用 300×240 的海图坐标。相邻纸边反向共用同一段撕痕。
const topL=[[5,5],[24,3],[34,6],[37,3],[77,3],[89,7],[91,4],[126,6],[149,4]]
const topR=[[149,4],[204,2],[210,6],[242,3],[275,5],[277,8],[294,4],[297,13]]
const left=[[3,118],[6,96],[2,74],[6,65],[3,62],[5,40],[2,22],[5,5]]
const right=[[297,13],[294,34],[298,68],[294,70],[297,88],[294,114]]
const neck=[[149,4],[144,20],[151,34],[147,49],[155,45],[150,72],[156,88],[145,98],[152,119]]
const west=[[3,118],[19,124],[29,117],[51,121],[57,115],[60,119],[76,113],[92,125],[115,119],[122,124],[152,119]]
const east=[[152,119],[171,114],[180,122],[199,116],[212,120],[224,115],[227,124],[259,117],[281,120],[294,114]]
const south=[[152,119],[158,149],[152,161],[157,179],[149,194],[152,204],[143,217],[151,237]]
const rev=a=>a.slice().reverse()
const pieces={
 1:[...topL,...neck,...rev(west),...left],
 2:[...topR,...right,...rev(east),...rev(neck)],
 4:[...west,...south,[115,234],[79,238],[56,233],[9,237],[3,228],[6,185],[1,167],[5,143]],
 8:[...east,[298,148],[295,170],[298,196],[294,199],[297,233],[272,237],[248,234],[212,237],[182,233],...rev(south)]
}
const ink='#694126',rim='#fed983',sea='#187f89',red='#bf4229'
const bearings=[[21,74],[46,80],[61,95],[87,101],[122,94],[131,76],[146,68],[166,68],[188,83],[204,91],[232,94],[256,79],[273,88],[265,131]]

function chart(c,bits,mini=false,showSlots=false){
  c.lineJoin=c.lineCap='round'
  function paint(fill,stroke,w=1){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function path(points,fill,stroke=ink,w=1.6){
    c.beginPath()
    for(const [i,p] of points.entries())i?c.lineTo(...p):c.moveTo(...p)
    if(fill)c.closePath()
    paint(fill,stroke,w)
  }
  function dot(x,y,r,fill,stroke,w){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(fill,stroke,w)
  }
  function compass(x,y){
    dot(x,y,14,'#ffebac',ink,1.3)
    for(let i=0;i<8;i++){
      c.save();c.translate(x,y);c.rotate(i*Math.PI/4)
      const r=i%2?10:19
      path([[-3,-4],[0,-r],[3,-4],[0,0]],i===0?red:sea,ink,1)
      path([[0,0],[0,-r+2],[2,-4]],'#fff1b9',null)
      c.restore()
    }
    dot(x,y,3.3,rim,ink,1.4)
  }
  function boat(x,y){
    c.save();c.translate(x,y);c.rotate(.1)
    path([[-12,4],[-7,10],[6,10],[13,4]],'#ad5730',ink,1.4)
    path([[-9,6],[8,6]],null,rim,1.4)
    path([[1,4],[1,-14]],null,ink,1.7)
    path([[2,-13],[10,-10],[2,-9]],red,ink,1)
    path([[-1,-10],[-4,-5],[-11,1],[-1,1]],'#fffcdf',ink,1.3)
    path([[3,-6],[3,1],[10,1]],'#fffcdf',ink,1.3)
    path([[-14,10],[-9,12],[-4,10],[1,12],[6,10],[11,12],[14,10]],null,sea,1.6)
    c.restore()
  }
  function isle(x,y){
    c.save();c.translate(x,y)
    const bank=[[-32,3],[-18,-6],[-15,-12],[7,-14],[14,-8],[23,-7],[31,1],[23,5],[21,10],[5,13],[-6,10],[-26,11]]
    path(bank,'#88cdba',sea,mini?5:8)
    path(bank,'#78ad60','#fff0b0',3.7)
    path(bank,null,ink,1.3)
    if(!mini){
      path([[-27,11],[-14,14],[6,18],[23,15],[30,10]],null,sea,1.3)
      for(const [x,y] of [[-23,1],[-19,3],[22,3],[17,7],[11,6],[-11,6]])dot(x,y,2.2,'#b8cb66','#476443',1.3)
    }
    c.restore()
  }
  function sponges(){
    isle(78,60)
    for(const [x,y,angle,k] of [[67,63,-.42,.82],[92,65,.34,.76],[79,66,0,1]]){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
      path([[-5,0],[-9,-31],[9,-31],[5,0],[0,3]],'#477aac','#273b63',2)
      path([[-4,-25],[-2,-5]],null,'#a6f4f1',2.7)
      if(!mini){
        for(const [a,b,r] of [[2,-20,1.8],[0,-13,1.2],[3,-9,1]])dot(a,b,r,'#274476','#659fc4',1)
      }
      c.scale(1,.53)
      dot(0,-59,10,'#86ece3',ink,3)
      dot(0,-59,6,'#284571')
      c.restore()
    }
    if(!mini)for(const [x,y] of [[61,28],[68,23],[94,30],[92,23],[102,35]])dot(x,y,1.5,'#fffad9',sea,1)
  }
  function kiln(){
    isle(205,57)
    path([[189,57],[191,38],[218,38],[221,57],[209,62],[196,61]],'#fff5d4',ink,2)
    path([[196,59],[196,48],[199,45],[204,45],[207,48],[207,60]],sea)
    path([[213,48],[214,51]],null,'#ffa935',4)
    path([[191,51],[191,56]],null,'#477aac',1.5)
    path([[209,34],[209,21],[217,21],[217,36]],'#ad532b')
    path([[183,41],[194,35],[200,28],[212,34],[226,37],[219,42],[203,40],[190,44]],'#e5602a',ink,2)
    path([[191,39],[200,34],[216,38]],null,'#ffd065',2)
    path([[206,20],[219,20]],null,ink,3)
    if(!mini){
      path([[209,56],[213,54],[216,56],[219,54]],null,'#245792',1.8)
      path([[209,44],[213,42],[216,44],[219,42]],null,'#245792',1.8)
      path([[211,51],[211,48],[213,46],[216,48],[216,51]],null,ink,1.3)
      path([[199,56],[199,49],[204,48]],null,'#a0f2e3',1.6)
      path([[218,26],[225,25],[227,22],[237,23]],null,'#8b654e',1)
    }
  }
  function paper(bit){
    const outline=pieces[bit]
    const gold=c.createLinearGradient(0,2,0,127)
    gold.addColorStop(0,'#dd954c');gold.addColorStop(.1,'#ffe3a4')
    gold.addColorStop(.45,'#fff0bc');gold.addColorStop(.89,'#f4d185');gold.addColorStop(1,'#c7813d')
    path(outline,gold,mini?'#152232':'#462916',mini?10:3.5)
    c.save();c.clip()
    path(outline,null,'#ca772d',mini?5:3.4)
    if(!mini){
      // 水渍与纸边的高光随裂口延伸，两片接上后仍能分辨原始撕口。
      c.save();c.translate(0,2)
      path(outline,null,'#fff0bd',1.8)
      c.restore()
      for(let i=0;i<41;i++)dot((i*59)%300,(i*31)%120,i%7===0?6.2:1+(i%4)*.35,'#ad572516')
      // 褪色的经纬线、双线图框与航海刻度。
      for(let x=24;x<300;x+=36)path([[x,12],[x,130]],null,'#a371383b',.9)
      for(let y=26;y<125;y+=29)path([[12,y],[288,y]],null,'#a371383b',.9)
      for(const a of [11,15])path([[a,130],[a,a],[300-a,a],[300-a,130]],null,'#9d5a28',1.1)
      for(let x=20;x<284;x+=10)path([[x,11],[x,15]],null,ink,1.1)
      for(const [x,y] of [[21,58],[25,65],[76,85],[101,25],[113,59],[118,65],[158,85],[170,92],[233,34],[242,69],[203,104],[268,62]]){
        path([[x,y],[x+3,y-2],[x+6,y],[x+9,y-2],[x+12,y]],null,'#267c82aa',1.3)
      }
    }
    if(bit===1){sponges();if(!mini)compass(34,34)}
    if(bit===2){kiln();if(!mini)boat(264,36)}
    c.save()
    c.setLineDash?.(mini?[11,12]:[4,6])
    path(bearings,null,red,mini?6:3)
    c.restore()
    const x=bit===1?87:204,y=bit===1?101:91
    dot(x,y,mini?8:5,red,'#fff6d0',mini?3:2)
    dot(x,y,mini?3:1.8,'#fff4b7')
    c.restore()
  }
  if(showSlots)for(const bit of [1,2,4,8]){
    if(bits&bit)continue
    path(pieces[bit],'#102f41','#49737b',1.3)
    c.save();c.clip()
    for(let i=0;i<540;i+=10)path([[i,0],[i-240,240]],null,'#24475766',1)
    c.restore()
  }
  for(const bit of [1,2])if(bits&bit)paper(bit)
}
function drawFragment(c,bit,x,y,size){
  if(bit!==1&&bit!==2)return
  c.save();c.translate(x,y);c.scale(size/165,size/165);c.translate(bit===1?-79:-221,-64)
  chart(c,bit,size<70)
  c.restore()
}
function drawAlbum(c,ui,y,bits){
  const {box,label,gradient,plateButton}=ui
  const count=(bits&1)+((bits>>1)&1)
  label('神秘地图',195,y+88,23,'#ffe29b',true)
  box(34,y+112,322,264,16,gradient(y+112,264,'#071c32','#0a3550'),'#447990',1.5)
  c.save();c.translate(45,y+124);chart(c,bits,false,true);c.restore()
  const from=bits===3?'万籁海沟   ·   窑山':bits===1?'万籁海沟':'窑山'
  label(from,195,y+403,17,'#85f3da',true)
  label(count===2?'两道红线接上了，还在往南走。':'红线在纸边断了，另一头通向哪里？',195,y+439,15,'#fff3d2')
  plateButton('cabBack',32,y+481,326,45,'返回藏品柜')
}
module.exports={drawFragment,drawAlbum}
