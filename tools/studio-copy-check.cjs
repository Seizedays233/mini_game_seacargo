'use strict'
// 在内存中模拟草稿、同步和回滚。运行测试不会覆盖项目里的任何配置。
const assert=require('node:assert/strict')
const path=require('node:path')
const config=require.resolve('../minigame/studio-data')
const game=path.dirname(config)+path.sep
function load(copy,stats={}){
 for(const key of Object.keys(require.cache))if(key.startsWith(game))delete require.cache[key]
 require.cache[config]={id:config,filename:config,loaded:true,exports:{copy,stats}}
 require('../minigame/port')
 const names=['crab','queen','trench-dialogue','photo-story','voice','voyage','collection','crab-file','enemy-file','studio-notes']
 const modules=Object.fromEntries(names.map(name=>[name,require('../minigame/'+name)]))
 return {...modules,...require('../minigame/studio-copy')}
}
const base=load({})
const {fields,validate}=base
const defaults=Object.fromEntries(fields.map(f=>[f.key,f.value]))
assert.equal(fields.length,Object.keys(defaults).length)
assert(fields.every(f=>f.label&&f.entity&&f.icon&&f.section&&Number.isInteger(f.level)))
assert(validate(defaults))
for(let i=0;i<10;i++){
 assert(defaults['book.enemy.'+i+'.story'])
 assert(defaults['talk.route.'+i+'.call'])
}
for(const id of [2,4,7,9]){
 for(const key of ['story','note','role','tags'])assert(defaults['book.boss.'+id+'.'+key])
 for(const key of ['enter','defeat'])assert(defaults['talk.boss.'+id+'.line.'+key])
 assert(fields.some(f=>f.key.startsWith('talk.boss.'+id+'.chat.')))
}
assert.equal(fields.filter(f=>f.icon==='relic'&&f.key.endsWith('.story')).length,base.collection.albums.flat().length)
for(const copy of [
 null,[],false,{'talk.orphan':'x'},JSON.parse('{"__proto__":"x"}'),
 {'talk.intro.0':{}},{'talk.intro.0':' '},{'talk.intro.0':'句子\n\n第二句'},
 {'talk.intro.0':'呀'.repeat(61)},{'book.enemy.0.story':'控制\u0000字符'},
 {'book.boss.9.tags':'单个标签'},{'book.boss.2.mail.text':'缺行'},
 {'talk.boss.2.line.enter':'一\n二\n三'},{'talk.lure.safe':'一句\n两句'}
])assert.throws(()=>validate(copy))

const copy={
 'talk.boss.2.line.enter':'请问，\n有通行证吗？',
 'talk.boss.4.chat.0':'挺亮的吧！',
 'talk.boss.7.line.phase2':'再卷一次！',
 'talk.boss.9.chat.near':'别走呀！',
 'talk.intro.0':'可疑的快门。',
 'talk.intro.7':'快门又响了，'.repeat(9),
 'talk.finale.7.text':'寄到老地方。',
 'talk.home.gate.0':'给你让条路。',
 'talk.route.0.call':'你好！\n准备出发。',
 'talk.route.9.ending':'交接完毕。',
 'talk.lure.safe':'躲开了！',
 'book.enemy.0.story':'身上有个邮戳。\n问就是不记得。',
 'book.enemy.0.tip':'靠近就冲撞\n看准空隙反击',
 'book.enemy.0.response':'旧版图鉴提示',
 'book.boss.2.mail.text':'甲\n乙\n丙\n丁',
 'book.boss.4.repair.reply':'想早点下班。',
 'book.boss.4.story':'灯还亮着。',
 'book.boss.9.note':'第二天，灯又亮了。',
 'book.relic.echo-record.story':'请认真听。\n老师请假了。',
 'book.weapon.1.desktop':'按住左键。',
 'book.weapon.4.description':'一次发射{弹数}颗。',
 'book.item.2.description':'请尽快拾取。'
}
assert(validate(copy))
const draft=load(copy)
const photo=draft['photo-story'],deep=draft['trench-dialogue'],notes=draft['studio-notes']
assert.deepEqual(draft.fields,fields,'草稿不应改变模板默认值')
assert.deepEqual(draft.crab.words.enter,['请问，','有通行证吗？'])
assert.equal(draft.crab.lines.enter,'请问，有通行证吗？')
assert.deepEqual(draft.queen.banter[0],['挺亮的吧！'])
assert.deepEqual(deep.lines[7][1],['再卷一次！'])
assert.deepEqual(deep.banter[9].near,['别走呀！'])
assert.deepEqual(photo.intro[0].lines,['可疑的快门。'])
assert.deepEqual(photo.finale[7].slice(2),['寄到老地方。'])
const shot=photo.intro[7],timeline=draft.voice.intro(shot)
assert.equal(shot.seconds,base['photo-story'].intro[7].seconds)
assert.equal(shot.lines.join(''),copy['talk.intro.7'])
assert.equal(timeline.count(shot.seconds-.3),timeline.letters.length)
assert(timeline.beats.every((b,i)=>!i||b.at-timeline.beats[i-1].at>.09))
assert.deepEqual(draft.voyage.routes[0].call,['你好！','准备出发。'])
assert.equal(draft.voyage.routes[9].ending,copy['talk.route.9.ending'])
assert.deepEqual(draft.voyage.routes[4].finale.gate[0].slice(1),['给你让条路。'])
assert.equal(notes.telegram.safe,'躲开了！')
assert.deepEqual(draft['enemy-file'].entries[0].story,['身上有个邮戳。','问就是不记得。'])
assert.deepEqual(draft['enemy-file'].entries[0].tip,['靠近就冲撞','看准空隙反击'])
assert(!fields.some(f=>f.key.endsWith('.response')))
assert.throws(()=>validate({'book.enemy.888.response':'无此角色'}))
assert.deepEqual(draft['crab-file'].notice.lines,['甲','乙','丙','丁'])
assert.equal(draft.queen.file.repair.reply,'想早点下班。')
assert.deepEqual(draft['crab-file'].files[4].story,['灯还亮着。'])
assert.deepEqual(draft['crab-file'].files[9].note,['第二天，灯又亮了。'])
const relic=draft.collection.albums[9].find(a=>a.key==='echo-record')
assert.deepEqual(relic.rows,['请认真听。','老师请假了。'])
assert.equal(relic.story,'请认真听。老师请假了。')
assert.equal(notes.keyboard[1],'按住左键。')
const pellets=require('../minigame/studio-stats').weapons[4].pellets
assert.equal(notes.keyboard[4],'一次发射'+(pellets===9?'九':pellets)+'颗。')
assert.equal(notes.touch[4],notes.keyboard[4])
assert.equal(load(copy,{'weapon.4.pellets':9})['studio-notes'].keyboard[4],'一次发射九颗。')
assert.equal(notes.items[2],'请尽快拾取。')
// 配装页可查看武器说明，武器名、基础弹匣和按钮保持游戏原值。
function pickupCard(id,keyboard=false,rogue=true){
 const out=[],noop=()=>{},c={save:noop,translate:noop,scale:noop,restore:noop,measureText:v=>({width:v.length*12})}
 const s={keyboard,colors:[],weapons:require('../minigame/arsenal').weapons}
 require('../minigame/pilot')(c,s,{gun:noop},{},{box:noop,register:noop,label:t=>out.push(t)}).modal(0,id,!rogue)
 return out
}
const pickups=fields.filter(f=>f.group==='初遇'&&f.icon==='weapon')
for(let id=1;id<=6;id++){
 const each=pickups.filter(f=>f.typeId===id)
 assert(each.every(f=>f.section==='配装说明'));assert.equal(pickupCard(id)[0],'武器说明')
 assert.deepEqual(each.map(f=>f.key),['trait','line1',...(id<4?['desktop']:[]),'line2'].map(k=>'pickup.'+id+'.'+k))
 assert(pickupCard(id).every(t=>!/[{}]/.test(t)))
}
assert.equal(pickupCard(5)[3],'握枪停火 1.5 秒，单发伤害升至 98 点。')
load({'pickup.common.title':'新装备','pickup.common.touch':'点这里换弹','pickup.common.desktop':'键鼠换弹','pickup.common.classic':'固定关卡',
  'pickup.1.trait':'速射','pickup.1.line1':'推摇杆','pickup.1.desktop':'按左键','pickup.1.line2':'每秒 {射速} 发。',
  'pickup.4.line2':'{弹数}颗共 {全中} 点。','pickup.5.line1':'{蓄满} 秒后 {满蓄伤害} 点。','pickup.6.line2':'回程 {回程} 点。'},
  {'weapon.1.rate':9,'weapon.4.pellets':9,'weapon.4.damage':10,'weapon.5.chargeTime':2,'weapon.5.bonus':100,'weapon.6.back':40})
assert.deepEqual(pickupCard(1),['新装备','潮汐步枪','速射   ·   '+require('../minigame/studio-stats').weapons[1].ammo+' 发   ·   打空自动换弹','推摇杆','每秒 9 发。','知道了','点这里换弹'])
assert.equal(pickupCard(1,true)[3],'按左键')
assert.equal(pickupCard(1,true)[6],'键鼠换弹')
assert.equal(pickupCard(1,true,false)[6],'固定关卡')
assert.equal(pickupCard(4)[4],'九颗共 90 点。')
assert.equal(pickupCard(5)[3],'2 秒后 114 点。')
assert.equal(pickupCard(6)[4],'回程 40 点。')
load({'pickup.common.confirm':'明白','pickup.common.reload':'自动装填','pickup.common.fixed':'弹量有限'})
assert.equal(pickupCard(1)[5],'明白')
assert(pickupCard(1)[2].endsWith('自动装填'))
assert(pickupCard(1,true,false)[2].endsWith('弹量有限'))
assert.throws(()=>load({'pickup.1.line1':'错用 {回程} 点。'}),/占位符/)
const restored=load({})
assert.deepEqual(restored['crab-file'].files,base['crab-file'].files)
assert.deepEqual(restored['photo-story'].intro,base['photo-story'].intro)
assert.deepEqual(restored['trench-dialogue'].banter,base['trench-dialogue'].banter)
console.log('文案测试通过，共 '+fields.length+' 个字段。')
