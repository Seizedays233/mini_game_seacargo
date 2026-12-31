'use strict'
// 后台试跑和常规打包共用模板。试跑只在内存中组装 HTML，不写源文件、音频或发布页。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const base=path.resolve(__dirname,'..'),game=path.join(base,'minigame')
const preview=require('./preview-paths.cjs'),{dir}=preview
// 创作台可能连续运行多天。每次组装都从磁盘读取同一份有序清单，不缓存旧版模块名。
function readModules(){
 return JSON.parse(fs.readFileSync(path.join(__dirname,'game-modules.json'),'utf8'))
}
function packageGame(data,tones,previewOnly=false,use=id=>require('../minigame/'+id.slice(2))){
 const brand=use('./brand')
 if(!tones){
   tones={}
   for(const file of fs.readdirSync(path.join(game,'audio')).filter(x=>x.endsWith('.wav')&&x!=='foam.wav'))
     tones[path.basename(file,'.wav')]=fs.readFileSync(path.join(game,'audio',file)).toString('base64')
 }
const musicTracks=Object.fromEntries(['harbor','tide','battle','memory','trench','predator'].map(k=>[k,fs.readFileSync(path.join(game,'audio',k+'.mp3')).toString('base64')]))
let js='const musicTracks='+JSON.stringify(musicTracks)+',tones='+JSON.stringify(tones)+';\nconst localModules={};function requireLocal(id){return localModules[id]}\n'
const illustrations={}
const artFiles=[...Object.values(brand.files),...use('./coast').files,use('./deep-art').spongeFile,use('./secret-art').sheet,...use('./grotto-art').files,...Object.values(use('./cinema/files')),...Object.values(use('./atlas').files)]
for(const file of new Set(artFiles))illustrations[file]=fs.readFileSync(path.join(game,file)).toString('base64')
js+='const illustrations='+JSON.stringify(illustrations)+';\n'
// JSON 只作为字符串解析，避免台词中包含脚本结束标记时打断网页。
js+="localModules['./studio-data']=JSON.parse("+JSON.stringify(JSON.stringify(data)).replaceAll('<','\\u003c')+");\n"
for(const id of readModules()){
 const code=fs.readFileSync(path.join(game,id+'.js'),'utf8')
 if(!/module\.exports\s*=/.test(code))throw new Error('Missing export in '+id)
 // 将子目录依赖解析到同一模块表，保持浏览器和小游戏加载顺序一致。
 const resolved=id.includes('/')?code.replace(/require\((['"])(\.\.?\/[^'"]+)\1\)/g,(_,quote,key)=>
   "require('./"+path.posix.join(path.posix.dirname(id),key)+"')"):code
 js+="localModules['./"+id+"']=(function(module,require){\n"+resolved+"\nreturn module.exports;})({},requireLocal);\n"
}
const template=fs.readFileSync(path.join(__dirname,'player.html'),'utf8')
  .replaceAll('{{GAME_NAME}}',brand.name).replaceAll('{{SHORT_NAME}}',brand.shortName)
function bundle(local){
 const source=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
 const html=template.replace('/*ENTRY*/',()=>source('web-trials.js')+'\n'+source(local?'preview.js':'pages.js'))
   .replace('/*WEB_AUDIO*/',()=>source('web-audio.js'))
   .replace('/*DESKTOP*/',()=>local?source('desktop.js'):'')
   .replace('/*MOUNT_DESKTOP*/',local?'if(desktopTools)desk=createDesktop(port,surface,fit,illustrations,unlock)':'')
   .replace('/*GAME_BUNDLE*/',()=>js).replace(/\r\n/g,'\n')
 new vm.Script(html.split('<script>')[1].split('</script>')[0])
 return html
}
const web=previewOnly?'':bundle(false),html=bundle(true)
// 发布页允许临时全图鉴和首领战。其余开发工具仍只随本机试玩包提供。
if(!previewOnly&&/seacargo-upgrades|upgradeLab|function createDesktop|harbor-v1-open['"]:4|params\.get\(['"](?:preview|upgrades|practice|tutorial|range|desktop|unlock|reel)['"]\)/.test(web))throw Error('Local test mode included in Pages')
let desktop=html.replace('false/*OFFLINE_DESKTOP*/','true')
// 本机可选的升级测试工具只修改离线电脑版，不参与 Pages 打包。
if(fs.existsSync(path.join(__dirname,'upgrade-lab.cjs'))){
 desktop=require('./upgrade-lab.cjs')(desktop)
}
new vm.Script(desktop.split('<script>')[1].split('</script>')[0])
// 独立文件双击即进入第二章。明确的查询参数仍可返回主界面或直达首领。
const second=desktop.replace('new URLSearchParams(location.search)',"new URLSearchParams(location.search||'?preview=6')")
if(second===desktop)throw Error('第二章试玩入口未注入')
new vm.Script(second.split('<script>')[1].split('</script>')[0])
return {web,html,desktop,second}
}
function outputs(data,tones){
 const brand=require('../minigame/brand')
 const {web,html,desktop,second}=packageGame(data,tones)
 const cloud=path.join(base,'cloudfunctions/harbor')
 return new Map([
   ...['archive.js','clear-record.js','studio-stats.js'].map(file=>[path.join(cloud,file),fs.readFileSync(path.join(game,file))]),
   // 小游戏包只依赖 JS 模块，云函数在 Node 下从同名 JSON 仅读取结算所需的参数。
   [path.join(game,'studio-data.js'),"// 由创作台同步或构建生成，请在创作台修改。\nmodule.exports="+JSON.stringify(data,null,2)+'\n'],
   [path.join(cloud,'studio-data.json'),JSON.stringify(data.stats?{stats:data.stats}:{},null,2)+'\n'],
   [path.join(base,'index.html'),web],[preview.demo,html],[preview.desktop,desktop],
   [path.join(dir,brand.name+'_第二章试玩.html'),second],
   [path.join(dir,brand.name+'_第三章试玩.html'),desktop.replace('new URLSearchParams(location.search)',"new URLSearchParams(location.search||'?desktop=1&chapter=3')")],
   [path.join(dir,'盖婶首领战_24级.html'),desktop.replace('new URLSearchParams(location.search)',"new URLSearchParams(location.search||'?boss=18&kit=tea')")],
   [path.join(dir,'深海急送_Demo.html'),html],[path.join(dir,'一口气送到_电脑版.html'),desktop]
 ])
}
module.exports={outputs,packageGame,readModules}
