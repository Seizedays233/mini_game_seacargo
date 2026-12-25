'use strict'
// 关卡、战斗、图鉴与击破记录共用同一个门卫身份。
const title='铁甲门神',name='蟹不让'
const lines={
  enter:'站住！谁允许你从这里过去的？',
  rage:'好好好，非得让我两只钳子一起上是吧！',
  defeat:'我可没让路……是你自己过去的……'
}
// 每条对应气泡的上下两行。开场、暴怒和落败始终使用上方的固定台词。
const banter=[
  ['别挤！','一个一个不许过！'],
  ['来访事由……','殴打门卫？！'],
  ['有预约吗？','有也不行。'],
  ['请走后门。','哦，我给焊上了。'],
  ['上回放了只虾，','我写了三页检讨！'],
  ['等我下了班，','换我弟拦你。'],
  ['门坏了我赔，','我坏了谁赔？！'],
  ['敲门用手！','谁教你用枪的？'],
  ['退回原址！','我说的是你！'],
  ['你也横着走？','你哪家的蟹？'],
  ['别打右钳！','盖章全靠它了！'],
  ['通行证带了？','交上来，没收！']
]
const words={}
for(const [key,index] of Object.entries({enter:3,rage:8,defeat:7})){
 const line=lines[key]
 words[key]=[line.slice(0,index),line.slice(index)]
}
require('./studio-copy').combat(2,words,banter)
for(const key of Object.keys(words))lines[key]=words[key].join('')
const spans={enter:2.7,rage:3.3,banter:2.45}
module.exports={level:2,title,name,fullName:title+'·'+name,lines,words,banter,spans}
