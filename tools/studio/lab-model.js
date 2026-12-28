// 方案按武器编号存增量，不复制游戏字段或覆盖同名武器。
export const sum=a=>a.reduce((t,n)=>t+n,0)
export const number=x=>Number(x.toFixed(2)).toLocaleString('zh-CN',{maximumFractionDigits:2})
export const maxGold=levels=>Math.min(Math.floor(sum(levels)/2),sum(levels)-Math.max(...levels))
export function field(decks,key){
 const [id,type,j,k]=key.split('.'),deck=decks[id]
 if(!deck)return [key,'']
 const label=deck.name+' · '
 if(type==='note')return [label+'分析笔记','']
 if(type==='gold')return [label+'烫金卡',0]
 if(type==='level'||type==='value'){
   const p=deck.perks[j]
   return [label+p.name+(type==='level'?'层数':'单层加成'),type==='level'?0:p.value]
 }
 const route=deck.routes[j]||(deck.legacyFar&&j===String(deck.legacyFar.branch)&&deck.legacyFar.rows)
 if(!route)return [key,'']
 if(type==='rank')return [label+route[0].name+'阶数',0]
 return [label+route[k].name+(type==='name'?'名称':'效果'),route[k][type]]
}
export function loadPlan(deck,data){
 const {id,perks,routes}=deck
 const get=(key,v)=>data.lab?.[id+'.'+key]??v
 const mag=data.stats?.['weapon.'+id+'.ammo']??deck.capacity
 const expansion=id?Math.max(1,Math.round(mag/4)):4
 const values=perks.map((p,i)=>get('value.'+i,i===2?expansion:p.value))
 const levels=perks.map((p,i)=>get('level.'+i,0))
 const ranks=routes.map((p,i)=>get('rank.'+i,0))
 // 旧方案可能已用满九星。旧远投继承效果，不扣新星数，也不参与烫金合并。
 const legacy=deck.legacyFar?get('rank.'+deck.legacyFar.branch,0):0
 const layers=levels.map((v,i)=>i===deck.legacyFar?.perk?v+legacy:v)
 const gold=get('gold',0),stars=sum(levels)-gold,spent=sum(ranks)
 return {id,deck,get,mag,expansion,values,levels,layers,legacy,ranks,gold,stars,spent,can:Math.floor(stars/3),note:get('note','')}
}
export function diffLab(decks,a,b){
 const keys=new Set([...Object.keys(a.lab||{}),...Object.keys(b.lab||{})]),rows=[]
 for(const key of keys){
   const [name,original]=field(decks,key)
   const x=a.lab?.[key]??original,y=b.lab?.[key]??original
   if(x!==y)rows.push([name,y,x])
 }
 return rows
}
