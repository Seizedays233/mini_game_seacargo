'use strict'
const path=require('node:path')
const {name}=require('../minigame/brand')
const dir=path.resolve(__dirname,'../试玩')
module.exports={dir,demo:path.join(dir,name+'_Demo.html'),desktop:path.join(dir,name+'_电脑版.html')}
