'use strict'
// 仅在内存构建试玩页，不启动服务或读写玩家的创作台目录。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {project,trial}=require('./studio/project.cjs')
const draft={copy:{'talk.tea.intro.0':'白瓷货站。茶具呢？\n怎么就剩块布了？',
  'book.enemy.10.story':'一车三家。'},stats:{'enemy.11.hp':333}}
const original=project(),p=project(draft)
assert.deepEqual(p.use('./tea-story').intro[0].slice(1),draft.copy['talk.tea.intro.0'].split('\n'))
assert.deepEqual(p.use('./enemy-file').entries[10].story,['一车三家。'])
assert.notDeepEqual(p.use('./tea-story').intro,original.use('./tea-story').intro)
assert.notDeepEqual(p.use('./enemy-file').entries[10].story,original.use('./enemy-file').entries[10].story)
assert.equal(p.inspect(15,123462).units[11].hp,333)
assert.notEqual(original.inspect(15,123462).units[11].hp,333)
const chapter=p.stages.filter(s=>s.chapterId===3)
assert.deepEqual(chapter.map(s=>s.number),[1,2,3,4,5,6,7,8])
assert.deepEqual(chapter.map(s=>s.phases),[0,0,0,2,0,0,0,3])
for(const {level,phases} of chapter){
  for(const seed of [null,123462]){
    const m=p.inspect(level,seed)
    assert.equal(m.level,level)
    assert.equal(m.seed??null,seed)
    assert(m.objects.length)
  }
  if(phases)for(const key of ['book.boss.'+level+'.story','book.boss.'+level+'.note',
   'boss.'+level+'.damage'+phases,'talk.boss.'+level+'.line.defeat'])assert(p.fields.some(f=>f.key===key),key)
}
const art=new Set()
for(const f of p.fields.filter(f=>f.level>=10)){
  if(f.icon==='relic')art.add('relic'+f.badge.toLowerCase())
  if(f.icon==='enemy'||f.icon==='boss')art.add(f.icon+f.typeId)
}
assert.equal(art.size,14)
for(const icon of art)assert(fs.statSync(path.join(__dirname,'studio/art',icon+'.png')).size>128)
const page=trial(draft),script=page.match(/<script>([\s\S]*?)<\/script>/)[1]
new Function(script)
const preview=script.slice(script.indexOf('const studioSeed='),script.indexOf('const snapshot=params.get'))
const configure=new Function('params','review','bossPreview','previewLevel','trial','playerOptions',preview)
for(const seed of [null,123462]){
  const options={rogueStart:{mode:'stage',level:10,seed:654321}}
  configure(new URLSearchParams('preview=11'+(seed?'&seed='+seed:'')),true,0,11,{},options)
  assert.deepEqual(options.rogueStart,seed?{mode:'stage',level:10,seed}:undefined)
}
console.log('PASS 创作台第三章 8 关定点及种子预览、2 位首领、14 张图、草稿参数及文案隔离')
