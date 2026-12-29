'use strict'
// 只使用内存关卡。比较自然布防和种子侧翼，生命预算按主路原兵种满血合计。
const assert=require('node:assert/strict')
const create=require('../minigame/core')
const {pos,base}=require('../minigame/channels')
const config=require('../minigame/studio-data')
const samples=Number(process.argv[2]||120)
assert(Number.isSafeInteger(samples)&&samples>0)
const seed=i=>100000+(i*7919)%900000
const spawn=(level,i)=>create({read:()=>null,write:()=>true,rogueStart:{mode:'stage',level,seed:i}})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// 校验原布防和侧翼预算。跟随鱼和守桶补兵单独核对。
const guards=s=>s.enemies.filter(e=>!e.schoolMate&&!e.powderMate)
const signature=s=>[guards(s).map(e=>[e.id,e.type,e.x,e.y,e.gun,e.group]),s.items.map(t=>[t.kind,t.x,t.y,t.gun,t.hidden])]
const hp=list=>list.reduce((v,e)=>v+e.hp,0)
const rows=[]
for(let level=0;level<10;level++){
 const row={stage:Math.floor(level/5)+1+'-'+(1+level%5),before:0,added:0,peak:0}
 let oldHP=0,newHP=0
 const classic=spawn(level,0),balance=config.maps?.[level]?.balance
 assert(!classic.enemies.some(e=>e.flank))
 for(let i=0;i<samples;i++){
   const s=spawn(level,seed(i)),{sea}=s
   const before=guards(s).filter(e=>!e.flank),wings=guards(s).filter(e=>e.flank)
   assert.equal(before.length,guards(classic).length)
   assert(wings.length<=[0,0,2,0,0,0,0,2,4,6][level])
   if(balance?.flank===false)assert.equal(wings.length,0)
   oldHP+=hp(before.filter(e=>sea.locate(e).edge.kind==='main'))
   newHP+=hp(wings)
   row.before+=before.length;row.added+=wings.length;row.peak=Math.max(row.peak,wings.length)
   for(const e of wings){
     assert(e.gun==null&&e.group===-1&&s.enemies[e.id]===e&&e.type===(level<5?0:5))
     const {edge,u,remain}=sea.locate(e)
     assert(edge.kind==='main'&&edge.r>=104&&remain>(s.boss?900:350))
     assert(!s.lure||dist(s.lure,e)>430)
     assert(!s.pluginPickup||dist(s.pluginPickup,e)>105)
     assert(s.items.every(t=>dist(t,e)>=62)&&s.barrels.every(b=>dist(b,e)>=88))
     assert(!sea.zones?.some(z=>dist(z,e)<150)&&s.pumps.every(t=>dist(t,e)>=105))
     assert(before.some(t=>t.type===e.type&&t.gun==null&&dist(t,e)<104))
     const side=Math.sign((e.y-edge.a.y)*edge.ux-(e.x-edge.a.x)*edge.uy)
     for(let v=-84;v<=84;v+=6){
       const p=pos(edge,u+v,-side*(edge.r-26))
       assert(base(s,p.x,p.y,s.p.r,'player'))
       assert(s.enemies.every(t=>dist(t,p)>t.r+s.p.r))
     }
   }
   if(i<8){
     const prev=signature(s)
     assert(s.reset(level,false,false,'ready','retry'))
     assert.deepEqual(signature(s),prev)
     if(wings.length&&balance?.oxygen!==false){
       // 同一处武器箱移动后，原有增援和补氧策略照常生效。只有显式关闭才回到原布防。
       const maps=config.maps
       try{
         const index=classic.items.findIndex(o=>o.kind==='gun'&&!o.hidden&&!o.trigger&&!o.inCut)
         assert(index>=0)
         const box=classic.items[index],id='i'+index,map=maps?.[level]
         const {edge}=classic.sea.locate(box)
         const objects={...map?.objects,[id]:{...map?.objects?.[id],x:box.x-195+8*edge.ux,y:box.y-classic.startY+8*edge.uy}}
         config.maps={...maps,[level]:{...map,objects}}
         const edited=spawn(level,seed(i))
         assert(edited.enemies.some(t=>t.flank))
         assert(dist(edited.items[index],s.items[index])>1)
         config.maps[level].balance={oxygen:false,flank:false}
         const manual=spawn(level,seed(i))
         assert(!manual.enemies.some(t=>t.flank))
         assert.deepEqual(signature(manual)[0],signature(edited)[0].slice(0,before.length))
         const tank=(g,o)=>o.kind==='tank'&&!o.hidden&&!o.gateSupply&&!o.trigger&&!o.extra&&!o.inCut&&g.sea.locate(o).edge.kind==='main'
         const fixed=g=>signature(g)[1].filter((_,k)=>!tank(g,g.items[k]))
         assert.deepEqual(fixed(manual),fixed(edited))
         const bottles=g=>g.items.filter(o=>tank(g,o))
         const [more,fewer]=level===2?[edited,manual]:[manual,edited]
         assert.equal(bottles(manual).length,bottles(classic).length)
         assert(bottles(fewer).every(o=>bottles(more).some(q=>dist(o,q)<.01)))
         assert(level===2?bottles(edited).length===bottles(manual).length+1:bottles(edited).length<bottles(manual).length)
       }finally{if(maps)config.maps=maps;else delete config.maps}
     }
   }
 }
 row.before/=samples;row.added=+(row.added/samples).toFixed(2)
 row.mainHP=oldHP?(newHP*100/oldHP).toFixed(1)+'%':'—'
 assert(newHP<=oldHP*.06)
 if(balance?.flank!==false&&[2,7,8,9].includes(level))assert(row.added>0)
 rows.push(row)
}
console.table(rows)
console.log('PASS '+samples*10+' 张种子航线，主路密度、侧向空位、原守卫与掉落、重试和手工布防')
