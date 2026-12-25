'use strict'
// 片中每个名称只指向一份素材。首页只打包压缩后的游戏资源，原始分镜与 MP4 留在本机。
const files={title:'art/title.png'}
for(const k of ['shot0','shot2','shot3','shot4','shot5','shot7','shot8','airwaves','harbor','threshold'])files[k]='art/film/'+k+'.jpg'
for(const k of ['shot1','achi','signal'])files[k]='art/film/'+k+'.png'
module.exports=files
