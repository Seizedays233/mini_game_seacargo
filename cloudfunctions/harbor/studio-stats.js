'use strict'
// 一套规格同时供管理后台、游戏、结算校验读取。编辑器只保存相对于出厂值的差异。
// 所有键都使用内部 ID，修改角色名称或交换装备位置不会串改其他参数。
const patch=require('./studio-data').stats||{}
const fields=[],index=new Map()
function spec(group,entity,icon,typeId,level,prefix){
 return (id,label,value,min,max,step=1,unit='',hint='')=>{
   const key=prefix+'.'+id
   const field={key,group,entity,icon,typeId,level,label,value,min,max,step,unit,hint}
   fields.push(field);index.set(key,field)
   return Object.prototype.hasOwnProperty.call(patch,key)?patch[key]:value
 }
}
function validate(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('参数配置必须是对象')
 for(const [key,value] of Object.entries(data)){
   // 旧草稿可能保留铆钉枪掉弹量，允许读取，但不再用于游戏或展示为参数。
   if(key==='weapon.0.salvage'&&Number.isInteger(value)&&value>=1&&value<=100)continue
   // 旧版创作台和试验场可直接指定慢速武器的开火间隔。
   if(/^weapon\.[2-6]\.interval$/.test(key)&&Number.isFinite(value)&&value>=.05&&value<=2&&Math.abs(value*100-Math.round(value*100))<1e-6)continue
   const f=index.get(key)
   if(!f)throw Error('不支持的参数 '+key)
   const n=(value-f.min)/f.step
   if(!Number.isFinite(value)||value<f.min||value>f.max||Math.abs(n-Math.round(n))>1e-6)
     throw Error(f.entity+' · '+f.label+' 应在 '+f.min+' 至 '+f.max+' 之间，步长 '+f.step)
 }
 return true
}
// 试玩优先打开能同时遇到相应持枪守卫的关卡。
const gunStages=[1,1,2,2,5,5,5]
const weapons=[
 // 名称、基础威力、弹匣、每秒发数、弹速、射程、敌人掉落弹数、基础装填秒数。
 ['铆钉枪',10,12,3,515,340,0,1.2],
 ['潮汐步枪',10,150,8,684,500,42,.9],
 ['穿甲枪',120,10,1.5,765,495,3,1.05],
 ['声爆炮',60,12,1.5,415,245,3,1.2],
 ['碎浪霰弹枪',15,20,1.6,720,362,6,1.2],
 ['潮压蓄能枪',14,24,1.69,715,500,8,1.2],
 ['回潮环刃',24,16,1.1,400,184,5,1.2]
].map(([name,damage,ammo,rate,v,range,salvage,reload],i)=>{
 const n=spec('武器',name,'weapon',i,gunStages[i],'weapon.'+i)
 const label=['单发伤害','单发伤害','贯穿伤害','爆心伤害','单颗伤害','连射伤害','去程伤害'][i]
 const w={name,damage:n('damage',label,damage,1,1000,1,'点'),
   ammo:n('ammo','弹匣容量',ammo,i?1:3,i?300:100,1,'发',i?'普通航程再捡同款武器箱存一匣备弹':'备弹无限，打空后自动装填')}
 // 保留射速倒数的完整精度，提前舍入开火间隔会多等一帧。
 w.rate=n('rate','每秒射速',rate,i<2?1:.5,20,i<2?1:.01,'发/秒','点射和长按连射共用冷却时间')
 w.interval=1/w.rate
 const old=patch['weapon.'+i+'.interval']
 if(old!=null&&patch['weapon.'+i+'.rate']==null){w.interval=old;w.rate=1/old}
 // 霰弹使用即时散射线，逐条检测掩体，飞行残影不参与判定。
 w.v=i===4?v:n('speed','弹速',v,150,800,1,'像素/秒')
 w.range=n('range',i===6?'折返点距离':'射程',range,50,500,1,'像素')
 w.salvage=i===0?0:n('salvage','拾取敌枪补弹',salvage,1,100,1,'发','普通航程同款武器的备弹可累积')
 w.reload=n('reload','换弹时间',reload,.2,3,.05,'秒')
 if(i===3)w.blast=n('blast','爆炸半径',78,25,180,1,'像素','从爆心向外分六档衰减')
 if(i===4){
   w.pellets=n('pellets','单次弹丸数',7,3,15,2,'颗','同一目标每次散射只增加一次连击')
   w.spread=n('spread','相邻弹丸夹角',3.5,1,12,.5,'度')
 }
 if(i===5){
   w.chargeTime=n('chargeTime','蓄满耗时',1.5,.2,4,.05,'秒','握枪停火时蓄力，切枪时保留')
   w.bonus=n('bonus','满蓄额外伤害',84,0,1000,1,'点','蓄满后的威力等于连射伤害加额外伤害')
 }
 if(i===6)w.back=n('back','回程伤害',36,1,1000,1,'点')
 return w
})
const guns=[
 [215,170,4,7,5,1.60],[225,195,4,5,3,2.10],[250,230,5,12,8,2.45],
 [220,155,7,9,6,2.80],[190,165,3,5,3,2.55],[245,245,6,12,8,2.20],[156,185,7,7,4,3.10]
].map(([range,v,r,damage,light,rest],i)=>{
 const n=spec('武器',weapons[i].name,'weapon',i,gunStages[i],'guard.'+i)
 const g={r,shots:1,
   damage:n('damage','敌枪 · 普通伤害',damage,1,50,1,'点','固定基础值，不继承玩家改装或插件'),
   light:n('light','敌枪 · 增援伤害',light,1,50,1,'点','仅在首领战持枪小兵手中生效'),
   range:n('range','敌枪 · 射程',range,60,350,1,'像素'),
   v:n('speed','敌枪 · 弹速',v,90,410,1,'像素/秒'),
   rest:n('rest','敌枪 · 攻击冷却',rest,.6,8,.05,'秒','增援兵额外停一秒，给首领的招式留出空档')}
 if(i===1){
   g.shots=n('shots','敌枪 · 每轮连发',3,1,8,1,'发')
   g.interval=n('interval','敌枪 · 连发间隔',.20,.1,1,.01,'秒')
 }
 if(i===4){
   g.pellets=n('pellets','敌枪 · 单次弹丸数',5,3,9,2,'颗')
   g.spread=n('spread','敌枪 · 相邻夹角',10,2,15,.5,'度')
 }
 if(i===5)g.windup=n('windup','敌枪 · 蓄力预警',.95,.2,3,.05,'秒','首次瞄准后锁定方向，玩家可以横移躲避')
 return g
})
const enemies=[
 // 名称、生命、碰撞半径、掉氧、接触伤害、追击速度、冲刺速度、冲刺后冷却
 ['机械蟹',40,14,3,8,49,235,1.22],['重甲蟹',120,18,6,14,34,205,1.22],
 ['棘刺水母',50,14,5,8],['闪电鳐',30,13,4,10,108,410,.72],['连珠乌贼',70,16,7,8],
 ['雪鳞鱼',21,11,3,7,76,274,1.15],['滤壳蚌',90,17,6],['剪线蠕虫',50,14,5,7],
 ['镜甲鱼',80,16,6,11,44,212,1.03],['拟声海绵',60,15,5,7],
 ['重载车鲎',145,25,8,12,36,252,1.9],['背炉石斑',185,26,8,9]
].map(([name,hp,r,air,touch,speed,rush,cool],i)=>{
 const level=[0,1,2,3,2,5,6,7,8,9,10,15][i]
 const n=spec('敌人',name,'enemy',i,level,'enemy.'+i)
 // 参考默认地图的出场数量分档，仅用于图鉴，不参与刷怪或掉落。
 const rarity=[4,7,9,10,11].includes(i)?'稀有':'普通'
 const e={name,level,rarity,hp:n('hp','生命值',hp,1,5000,1,'点',i===0?'教学靶仍保留独立生命值':''),
   r:n('radius','碰撞半径',r,8,i>=10?30:22,1,'像素','决定受击和地形碰撞范围'),
   air:n('oxygen','基础气泡补氧',air,1,20,1,'点','持枪额外补 1 点，首领增援额外补 9 点')}
 if(touch)e.touch=n('touch','接触伤害',touch,1,60,1,'点')
 if(rush){
   e.speed=n('speed','追击速度',speed,10,200,1,'像素/秒')
   e.rush=n('rush','冲刺速度',rush,60,550,1,'像素/秒')
   e.cool=n('cool','冲刺后冷却',cool,.2,5,.01,'秒')
 }
 if([2,4,6,9].includes(i)){
   e.projectile=n('bullet','弹丸伤害',i===4?8:i===9?11:10,1,60,1,'点')
   e.v=n('bulletSpeed','弹丸速度',i===4?200:i===9?340:i===6?142:178,60,420,1,'像素/秒')
 }
 if(i===2)e.cool=n('cool','攻击间隔',.85,.2,4,.05,'秒')
 if(i===4){
   e.interval=n('interval','六连发间隔',.1,.05,.5,.01,'秒')
   e.cool=n('cool','整轮冷却',1,.2,4,.05,'秒')
 }
 if(i===6){
   e.wind=n('wind','开壳到吐弹',.2,.05,1,.01,'秒')
   e.exposed=n('exposed','吐弹后开壳时间',1.35,.25,5,.05,'秒')
   e.cool=n('cool','闭壳休息',1.9,.3,6,.05,'秒')
   e.hold=n('hold','受击后闭壳保底',1.4,.3,4,.05,'秒')
   e.weak=n('weak','开壳受伤倍率',4.5,1,10,.1,'倍')
 }
 if(i===7){
   e.wire=n('wire','绷索伤害',10,1,60,1,'点')
   e.speed=n('speed','沿缆速度',95,20,190,1,'像素/秒')
 }
 if(i===8)e.armor=n('armor','正面承受伤害',35,1,100,1,'%','100% 表示正面不再减伤')/100
 if(i===9)e.cool=n('cool','回声间隔',1.29,.2,4,.01,'秒')
 if(i===10){
   e.wind=n('wind','起步前摇',.85,.45,2,.05,'秒')
   e.projectile=n('cargo','滑箱伤害',10,1,60,1,'点')
 }
 if(i===11){
   e.wind=n('wind','点炉前摇',1.05,.5,2,.05,'秒')
   e.projectile=n('cinder','落炭伤害',12,1,60,1,'点')
   e.vent=n('vent','蒸汽伤害',9,1,60,1,'点')
   e.cool=n('cool','卸压后冷却',1.85,.5,5,.05,'秒')
   e.weak=n('weak','散热时受伤倍率',1.5,1,4,.1,'倍')
 }
 return e
})
const bosses={}
for(const [i,name,hp] of [[2,'铁甲门神·蟹不让',2500],[4,'深渊灯母',3300],[7,'收线工·卷师傅',2800],[9,'吞声鮟鱇·万响',3900],[13,'行李认领员·甲有余',3400],[17,'茶壶房东·盖婶',4600]]){
 const n=spec('敌人',name,'boss',i,i,'boss.'+i),big=i===4||i===9||i===17
 const b=bosses[i]={hp:n('hp','首领生命值',hp,20,50000,1,'点','转阶段按当前最大生命值的比例结算'),damage:[0],spawn:[0]}
 for(let phase=1;phase<=(big?3:2);phase++){
   const phaseName=['','一阶段','二阶段','三阶段'][phase]
   b.damage.push(n('damage'+phase,phaseName+'伤害倍率',100,10,300,1,'%','缩放本阶段的攻击伤害，诱灯吞食不受影响')/100)
   b.spawn.push(n('spawn'+phase,phaseName+'增援间隔',big?[0,3.9,3.55,3.2][phase]:phase===2?3.45:4.1,1.1,10,.05,'秒'))
 }
}
const parts=[
 ['damage','铆钉枪',3],['tank','氧气瓶',2],['drain','潜水面罩',-1],
 ['critical','增压枪管',4],['combo','瞄准镜',6],['reload','快拆弹匣',-4],
 ['magnet','磁力手套',6],['bubble','气泡滤芯',2],['rifle','潮汐步枪',3],
 ['pierce','穿甲枪',3],['sonic','声爆炮',3],['speed','推进脚蹼',2],['armor','防护背心',-2],
 ['scatter','碎浪霰弹枪',3],['charged','潮压蓄能枪',3],['disc','回潮环刃',3]
].map(([key,name,base],i)=>{
 const n=spec('装备',name,'equipment',i,i>=13?5:0,'gear.'+key)
 const attr=['单发伤害','储氧量','自然耗氧','暴击伤害','连击间隔','换弹时间','拾取距离','气泡补氧','单发伤害','穿甲伤害','爆心伤害','基础游速','受击损耗','单颗伤害','蓄能伤害','往返伤害'][i]
 const step=n('step','每级'+attr,base,base<0?-12:0,base<0?0:20,1,'%','共 5 级，按基础值叠加。标准挑战不使用改装。')
 return {key,name,step}
})
const gearSteps=Object.fromEntries(parts.map(p=>[p.key,p.step]))
const price=spec('装备','改装定价','equipment',16,0,'cost')
const prices=[20,25,30,35,40].map((v,i)=>price('level'+(i+1),'升至 '+(i+1)+' 级',v,1,999,1,'津贴','所有装备共用。提高价格可能导致旧配装暂时超出津贴预算。'))
const reserve=spec('装备','应急氧气囊','equipment',17,2,'plugin.reserve')
const current=spec('装备','逆流推进器','equipment',18,2,'plugin.current')
const last=spec('装备','最后一单','equipment',19,4,'plugin.last')
const plugins={
 reserveAt:reserve('at','触发氧气线',10,1,40,1,'%','每局仅触发一次'),
 reserve:reserve('gain','补充氧气',8,1,50,1,'点'),
 current:current('reduce','水流减弱',50,0,100,1,'%','同时作用于闸门水流和盐湖横流'),
 lastAt:last('at','触发氧气线',20,1,70,1,'%'),
 last:last('boost','增伤',20,1,100,1,'%')
}
validate(patch)
module.exports={fields,validate,weapons,guns,enemies,bosses,parts,gearSteps,prices,plugins}
