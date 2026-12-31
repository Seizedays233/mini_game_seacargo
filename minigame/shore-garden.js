'use strict'
// 关卡布置和岸线绘制共用同一份位置，受击判定不依赖镜头或贴图加载。
const trench=require('./trench-scene')
const kiln=require('./kiln-scene')
const sites=[
 // 各地的礁丛、沿岸地标、近岩罩色和水色。图集每行四格，前三行为礁丛。
 {reef:[0,1,2,1,0,6],marks:[12,13,15],stone:'#00476570',water:'#00ceaf24',lip:'#54d4de'},
 {reef:[1,9,6,0,9,2],marks:[14,15,16],stone:'#11376164',water:'#00a5a01c',lip:'#41b9d0'},
 {reef:[7,4,5,6,2,5],marks:[19,17,18],stone:'#111a5550',water:'#0091a914',lip:'#76c8ff'},
 {reef:[8,1,4,9,8,3],marks:[20,21,16],stone:'#06193080',water:'#04253c84',lip:'#53aec5'},
 {reef:[3,10,6,11,3,10],marks:[11,23,10],stone:'#11074766',water:'#200e5d4a',lip:'#899fff'},
 ...trench.sites,...kiln.sites
]
const tau=Math.PI*2
function noise(seed){
 const v=Math.sin(seed*41.53+18.3)*5214.345
 return v-Math.floor(v)
}
const pick=(list,n)=>list[Math.floor(noise(n)*list.length)]

const gardens=new WeakMap()
// 装饰沿真正露在水道外的岸线生长。岔口、重叠大厅和捷径交界处不放挡路的景物。
function garden(part,sea,i){
  if(gardens.has(part))return gardens.get(part)
  const site=sites[i],out=[]
  const seed=part.a?part.a.x*.63+part.a.y+part.angle:part.x-part.y
  function plant(u,x,y,dx,dy,n,mark){
    if(part.kind==='inlet'&&u<130)return
    // 热泉和绞索的端部要留给预警灯和机关本体。
    if(i>=5&&sea.zones?.some(z=>z.axis===part&&Math.abs((z.x-x)*part.ux+(z.y-y)*part.uy)<83))return
    // 茶街铺面沿水巷排开。两头的泊位给门和招牌让出一栋房子的距离。
    if(i>=10&&mark&&part.kind==='main'&&(part.a.d+u<180||part.a.d+u>sea.length-180))mark=false
    const size=mark?(i>=16?103:84)+noise(n+32)*33:42+noise(n+82)*32
    const d=size*(mark ? .39 : .24+noise(n+85)*.48)
    x+=dx*(part.r+d);y+=dy*(part.r+d)
    if(sea.water(x,y,4-d))return
    const siteIndex=Math.floor((part.a?.d||0)/435+u/512)+(dx+dy>0?1:0)
    const id=mark?site.marks[siteIndex%site.marks.length]:pick(site.reef,n+3)
    if(i>=10&&mark&&out.some(p=>p.id>=16&&Math.hypot(p.x-x,p.y-y)<size*1.2))return
    out.push({u,x,y,size,id,flip:noise(n+13)>.5})
    if(!mark&&noise(n*2)<.35){
      const offset=20+noise(n+7)*16
      const a=x+dy*offset+dx*9,b=y-dx*offset+dy*9
      if(!sea.water(a,b,-12))out.push({u,x:a,y:b,size:26+noise(n)*19,id:pick(site.reef,n+9)})
    }
  }
  if(part.a){
    for(const side of [-1,1]){
      let j=0
      for(let u=44+noise(seed+side)*55;u<part.len-24;j++){
        const n=seed+side*(j*41+7),mark=part.kind==='main'&&j%(i>=16?3:4)===Math.floor(noise(seed+side*7)*2)
        plant(u,part.a.x+part.ux*u,part.a.y+part.uy*u,-side*part.uy,side*part.ux,n,mark)
        u+=(mark?142:118)+noise(n+4)*96
      }
    }
  }else{
    const count=Math.floor(part.r*tau/138)
    for(let j=0;j<count;j++){
      const a=(j+noise(seed)*.77)*tau/count
      plant(0,part.x,part.y,Math.cos(a),Math.sin(a),seed+j*19,j%4===0)
    }
  }
  gardens.set(part,out)
  return out
}
module.exports={sites,tau,noise,pick,garden}
