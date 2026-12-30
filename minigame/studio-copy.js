'use strict'
// 只有稳定的文本键进入配置。事件索引、角色、解锁条件、动画时间仍由游戏代码决定。
// 直接从现有数据登记文案。没有对应改动时原数组原样返回，保留对话与语音缓存的引用。
const overrides=require('./studio-data').copy||{}
const fields=[],known=new Map()
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
const stop=/[，。！？：；、….,?!\s]/
function read(f,value){
 const why=message=>{throw Error('「'+f.entity+' · '+f.label+'」'+message)}
 if(typeof value!=='string'||!value.trim())why('不能为空')
 if(value.length>f.max)why('最多 '+f.max+' 个字符')
 if(/[\x00-\x09\x0b-\x1f\x7f\u2028\u2029]/.test(value))why('含有无法显示的控制字符')
 const lines=[]
 for(const line of value.split('\n')){
   if(!line.trim())why('请删除空行')
   if(!f.multiline&&line.length>f.lineMax)why('最多 '+f.lineMax+' 字')
   const chars=Array.from(line)
   let i=0
   while(i<chars.length){
     let j=Math.min(i+f.lineMax,chars.length)
     if(j<chars.length){
       // 手动换行优先。长句尽量在标点处折行，末尾预留足够的行数。
       const min=Math.max(i+Math.floor(f.lineMax*.55),chars.length-(f.maxLines-lines.length-1)*f.lineMax)
       for(let k=j;k>=min;k--)if(stop.test(chars[k-1])){j=k;break}
     }
     lines.push(chars.slice(i,j).join(''));i=j
   }
 }
 if(lines.length<f.minLines||lines.length>f.maxLines)why('需要 '+f.minLines+(f.minLines===f.maxLines?'':' 至 '+f.maxLines)+' 行，每行最多 '+f.lineMax+' 字')
 return f.multiline?lines:value
}
function validate(copy){
 if(!copy||typeof copy!=='object'||Array.isArray(copy))throw Error('文案配置必须是对象')
 for(const key of Object.keys(copy)){
   // 旧快照中的独立图鉴提示只做格式校验，展示内容一律取两行 tip。
   if(/^book\.enemy\.\d+\.response$/.test(key)&&known.has(key.replace(/response$/,'tip'))){
     read({entity:'敌人图鉴',label:'旧应对提示',lineMax:29,max:29,minLines:1,maxLines:1},copy[key])
     continue
   }
   if(!known.has(key))throw Error('未识别的文案编号 '+key)
   read(known.get(key),copy[key])
 }
 return true
}
function editor(group,entity,icon,typeId,prefix,level,extra={}){
 return function field(id,label,source,lineMax,options={}){
   const key=prefix+'.'+id,multiline=Array.isArray(source)
   const value=multiline?source.join('\n'):source
   const minLines=options.minLines||1,maxLines=multiline?(options.maxLines||source.length):1
   const max=options.max||lineMax*maxLines+maxLines-1
   const hint=multiline?(minLines===maxLines?'固定 '+maxLines+' 行':'最多 '+maxLines+' 行')+'，每行 '+lineMax+' 字以内。可手动换行。':'最多 '+lineMax+' 字。'
   const f={key,group,entity,icon,typeId,level,label,value,multiline,minLines,maxLines,lineMax,max,
     section:'正文',...extra,...options,hint:(options.hint?options.hint+' ':'')+hint}
   if(known.has(key))throw Error('文案编号重复 '+key)
   fields.push(f);known.set(key,f)
   return has(overrides,key)?read(f,overrides[key]):source
 }
}
const bossNames={2:'蟹不让',4:'深渊灯母',7:'卷师傅',9:'万响',13:'甲有余',17:'盖婶'}
const bossEditor=(group,level)=>editor(group,bossNames[level],'boss',level,(group==='台词'?'talk':'book')+'.boss.'+level,level)
const fixedTitles={enter:'登场',phase2:'转入二阶段',phase3:'转入三阶段',defeat:'落败',laser:'释放激光',miss:'激光落空'}
const situations={
 4:['齐射 · 夸亮 1','齐射 · 夸亮 2','齐射 · 夸亮 3','齐射 · 叮嘱 1','齐射 · 叮嘱 2','齐射 · 叮嘱 3',
    '雷击 1','雷击 2','雷击 3','玩家绕到身后','玩家冲刺','受到攻击'],
 7:{rivet:'被铆钉打中',enough:'接连中弹',anchor:'抛锚牵引',crash:'冲撞扑空',slam:'跳砸落地',knot:'绳套落空',gap:'穿过拖网',cargo:'被网套住',near:'玩家靠近',dash:'玩家冲刺',beard:'近身受击',stars:'眩晕',swing:'摆荡',rebound:'折返冲撞',twin:'双绳套',replace:'第二张网',hole:'两网扑空',leave:'低血量'},
 9:{near:'玩家靠近',far:'玩家远离',bag:'玩家连续开火',breath:'张口吸气',rock:'躲进掩体',empty:'扑空',sonar:'声浪',bubble:'气泡',yesterday:'低声试探',hunt:'潜猎',heard:'听见枪声',quiet:'玩家停火',answer:'玩家继续沉默',miss:'潜猎扑空',tough:'接连受击',fork:'双灯夹咬',jet:'岩柱回喷',dash:'玩家冲刺',trio:'三灯围猎',decoy:'打中分身',found:'找到真身',sign:'打碎灯芯',closed:'破灯后续',echo:'潜猎追咬',table:'跟随气泡',cold:'接连落空',business:'低血量'}
}
function combat(level,lines,banter){
 const edit=bossEditor('台词',level)
 for(const key of Object.keys(lines)){
   const title=key==='rage'?(level===2?'转入二阶段':'转入三阶段'):fixedTitles[key]
   lines[key]=edit('line.'+key,title,lines[key],12,{maxLines:2,section:'固定对白',
     hint:level===9&&key==='defeat'?'快门响过后再说。':''})
 }
 for(const [id,value] of Object.entries(banter)){
   const label=situations[level]?.[id]||'战斗闲聊 '+String(Number(id)+1).padStart(2,'0')
   let hint=''
   if(level===2)hint='攻击间歇随机说一句，每局不重复。'
   if(level===4&&Number(id)<3)hint='仅在一、二阶段出现。'
   if(level===7&&id==='hole')hint='接在「第二张网」后，玩家躲过两张网才会说。'
   if(level===9){
     const phase=['near','far','bag','breath','rock','empty','sonar','bubble','yesterday'].includes(id)?'一':
       ['hunt','heard','quiet','answer','miss','tough','fork','jet','dash'].includes(id)?'二':'三'
     hint='第'+phase+'阶段。'
     if(id==='answer')hint+='接在「玩家停火」后，玩家继续停火才会说。'
     if(id==='closed')hint+='接在「打碎灯芯」后。'
   }
   banter[id]=edit('chat.'+id,label,value,12,{maxLines:2,section:'战斗闲聊',hint})
 }
}
function scenes(routes,home){
 routes.forEach((r,level)=>{
   const stage=r.chapter.id+'-'+r.number
   const edit=editor('台词',stage+' '+r.name,'scene',level,'talk.route.'+level,level)
   r.call=edit('call','阿波 · 呼叫',r.call,18,{maxLines:3,section:'出发电台',speaker:'阿波'})
   r.reply=edit('reply','投递员 · 回复',r.reply,18,{maxLines:3,section:'出发电台',speaker:'投递员'})
   r.ending=edit('ending','送达文案',r.ending,23,{section:'过关结算'})
 })
 const edit=editor('台词','第一章 · 回港','scene',4,'talk.home',4)
 for(const [key,section] of Object.entries({gate:'灯母让路',tower:'点灯',pier:'码头'})){
   home[key].forEach((turn,i)=>{
     const lines=edit(key+'.'+i,section+' '+(i+1)+' · '+turn[0],turn.slice(1),18,
       {maxLines:key==='pier'?1:3,section,speaker:turn[0],index:i})
     turn.splice(1,turn.length-1,...lines)
   })
 }
 home.caption=edit('caption','回港字幕',home.caption,20,{section:'码头'})
}
function cinema(intro,finale){
 const start=editor('台词','第二章 · 打捞委托','scene',5,'talk.intro',5)
 intro.forEach((shot,i)=>{
   shot.lines=start(i,'镜头 '+(i+1)+' · '+shot.who,shot.lines,20,
     {section:'开场动画',maxLines:i===intro.length-1?1:3,index:i,speaker:shot.who,
       hint:shot.seconds?'镜头时长 '+shot.seconds+' 秒。':'点击后继续。'})
 })
 const end=editor('台词','第二章 · 联合摄影师','scene',9,'talk.finale',9)
 finale.forEach((turn,i)=>{
   const meta={index:i,section:'结尾相册',speaker:turn[1]}
   turn[0]=end(i+'.caption','镜头 '+(i+1)+' · 标题',turn[0],18,meta)
   turn.splice(2,turn.length-2,...end(i+'.text','镜头 '+(i+1)+' · '+turn[1],turn.slice(2),19,{...meta,maxLines:3}))
 })
}
function profile(edit,file,boss){
 const originalCount=file.story.length
 file.story=edit('story','小传',file.story,22,{section:'小传',maxLines:boss?30:6,hint:boss?'长文可在游戏里滚动查看。':''})
 if(boss){
   if(file.story.length!==originalCount)file.emphasis=file.emphasis.map(i=>i===originalCount-1?file.story.length-1:i)
   file.note=edit('note','后记',file.note,20,{section:'小传',maxLines:24,hint:'击败首领后解锁。'})
   file.role=edit('role','身份',file.role,7,{section:'名片'})
 }else{
   file.subtitle=edit('subtitle','副标题',file.subtitle,14,{section:'名片'})
   file.style=edit('style','攻击方式',file.style,10,{section:'名片'})
   file.tip=edit('tip','特点与应对',file.tip,10,{section:'名片',minLines:2,hint:'初遇卡和图鉴共用。第一行写特点，第二行写应对。'})
 }
 const tags=boss?'tags':'traits',count=file[tags].length
 file[tags]=edit('tags','性格标签',file[tags],boss?3:5,{section:'名片',minLines:count,hint:'每行一个标签。'})
 file.facts.forEach((pair,i)=>{
   pair[0]=edit('fact.'+i+'.key','档案 '+(i+1)+' · 项目',pair[0],7,{section:'档案'})
   pair[1]=edit('fact.'+i+'.text','档案 '+(i+1)+' · 回答',pair[1],16,{section:'档案'})
 })
}
function bosses(files,letter,queen){
 for(const id of Object.keys(files))profile(bossEditor('图鉴',+id),files[id],true)
 for(const key of ['story','note','tags','role'])queen[key]=files[4][key]
 const crab=bossEditor('图鉴',2)
 for(const [key,label,max] of [['title','标题',13],['to','收信人',14],['from','署名',9]])letter[key]=crab('mail.'+key,label,letter[key],max,{section:'未送达的信'})
 letter.lines=crab('mail.text','通知正文',letter.lines,17,{section:'未送达的信',minLines:4})
 const edit=bossEditor('图鉴',4),section='熄灭的夜灯'
 queen.lamp=edit('lamp','藏品描述',queen.lamp,21,{section,minLines:3})
 const repair=queen.repair
 for(const [key,label,max] of [['office','单位',9],['title','单据名',8],['facility','设施',7],['fault','故障',7],
   ['duration','持续时间',5],['lighting','影响照明',2],['priority','加急章',4],['applicant','申请人',11],
   ['question','港务局批复',21],['reply','补充说明',10]]){
   repair[key]=edit('repair.'+key,label,repair[key],max,{section})
 }
}
function enemies(entries,units,armed){
 entries.forEach((file,i)=>{
   const level=require('./studio-stats').enemies[i].level
   const edit=editor('图鉴',units[i][0],'enemy',i,'book.enemy.'+i,level)
   profile(edit,file,false)
 })
 const shared=editor('初遇','持枪小怪','enemy',0,'book.armed',0)
 armed.prefix=shared('prefix','特点前缀',armed.prefix,4,{hint:'后面自动接上武器名。'})
 // 保留已有草稿的存储键。
 armed.response=shared('weakness','应对',armed.response,10)
}
function relics(albums){
 albums.forEach((items,level)=>items.forEach(a=>{
   const edit=editor('图鉴',a.name,'relic',a.id,'book.relic.'+a.key,level,{badge:a.icon})
   a.rows=edit('story','藏品故事',a.rows,20,{maxLines:6,section:'藏品故事',hint:'同步显示在藏品柜、图鉴和分享卡上。'})
   a.story=a.rows.join('')
   if(a.dropHint)a.dropHint=edit('hint','获取提示',a.dropHint,21,{section:'藏品故事'})
 }))
}
// 配装详情沿用创作台旧稿的 pickup 键。按枪型登记，加载本次试玩的参数后才展开数值。
function weaponPickups(weapons){
 const rows=[null,
   ['高速连射','右摇杆推到底，按住连续射击。','每秒 {射速} 发，连续命中同一目标，第三发暴击。','移动鼠标瞄准，按住左键连续射击。'],
   ['穿透重甲','轻推右摇杆瞄准，推到外圈持续连射。','一发能打穿重甲，也能贯穿一排敌人。','轻点左键打一发，按住连射。'],
   ['范围震晕','推满右摇杆连射，爆心伤害 {伤害} 点。','越靠边伤害越低，震晕时间也越短。','按住左键连射，爆心伤害 {伤害} 点。'],
   ['近身散射','每发射出{弹数}颗弹丸，距离越远越分散。','靠近目标再开火，{弹数}颗全中可打出 {全中} 点。'],
   ['停火蓄力','握枪停火 {蓄满} 秒，单发伤害升至 {满蓄伤害} 点。','持续开火每发 {伤害} 点，切走保留蓄力。'],
   ['折返切割','飞出造成 {伤害} 点伤害，碰墙或到达射程折返。','横移引导回程，能再打出 {回程} 点伤害。']
 ]
 const guns=rows.map((row,id)=>{
   if(!row)return null
   const w=weapons[id],tokens={'{伤害}':w.damage,'{射速}':w.rate}
   if(id===4){tokens['{弹数}']=w.pellets===9?'九':w.pellets;tokens['{全中}']=w.damage*w.pellets}
   if(id===5){tokens['{蓄满}']=w.chargeTime;tokens['{满蓄伤害}']=w.damage+w.bonus}
   if(id===6)tokens['{回程}']=w.back
   const edit=editor('初遇',w.name,'weapon',id,'pickup.'+id,[0,0,1,1,5,5,5][id],{section:'配装说明'})
   const hint='自动取值 '+Object.keys(tokens).join('、')+'。'
   function line(key,label,source){
     const text=edit(key,label,source,30,{tokens,hint}).replace(/\{[^{}]+\}/g,k=>has(tokens,k)?tokens[k]:k)
     if(/[{}]/.test(text))throw Error('「'+w.name+' · '+label+'」请检查数值占位符。'+hint)
     return text
   }
   const trait=edit('trait','特点',row[0],7)
   const line1=line('line1',row[3]?'第一行 · 触控':'第一行',row[1])
   const desktop=row[3]?line('desktop','第一行 · 键鼠',row[3]):line1
   return {trait,line1,desktop,line2:line('line2','第二行',row[2])}
 })
 const common=editor('初遇','武器通用','weapon',0,'pickup.common',0,{section:'武器通用'})
 return {guns,title:common('title','顶部标题','武器说明',18),
   reload:common('reload','弹匣提示 · 普通航程','打空自动换弹',8),
   fixed:common('fixed','弹匣提示 · 标准挑战','打空自动换弹',8),
   confirm:common('confirm','确认按钮','知道了',10),
   touch:common('touch','底部提示 · 触控','备弹无限，点「换弹」可提前装填',25),
   desktop:common('desktop','底部提示 · 键鼠','备弹无限，按 R 可提前装填',25),
   classic:common('classic','底部提示 · 标准挑战','备弹无限，随时可以提前换弹',25)}
}
module.exports={fields,validate,editor,combat,cinema,scenes,bosses,enemies,relics,weaponPickups}
