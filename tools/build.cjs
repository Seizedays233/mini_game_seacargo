'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const base=path.resolve(__dirname,'..'),game=path.join(base,'minigame')
const preview=require('./preview-paths.cjs'),{dir}=preview
const {soundBank}=require('./score.cjs')
const brand=require('../minigame/brand')
fs.copyFileSync(path.join(game,'archive.js'),path.join(base,'cloudfunctions/harbor/archive.js'))
fs.copyFileSync(path.join(game,'clear-record.js'),path.join(base,'cloudfunctions/harbor/clear-record.js'))
const tones={},bank=soundBank()
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(path.join(game,'audio'),{recursive:true})
for(const [key,wav] of Object.entries(bank)){
 fs.writeFileSync(path.join(game,'audio',key+'.wav'),wav)
 // 保留 WAV 头，缺少 Web Audio 时媒体元素也可直接使用同一份内嵌音效。
 tones[key]=wav.toString('base64')
}
console.log('Audio:',Object.keys(tones).length,'tracks',Object.values(bank).reduce((n,w)=>n+w.length,0),'bytes')
if(process.argv.includes('--audio-only'))process.exit(0)
const musicTracks=Object.fromEntries(['harbor','tide','battle','memory','trench','predator'].map(k=>[k,fs.readFileSync(path.join(game,'audio',k+'.mp3')).toString('base64')]))
let js='const musicTracks='+JSON.stringify(musicTracks)+',tones='+JSON.stringify(tones)+';\nconst localModules={};function requireLocal(id){return localModules[id]}\n'
const illustrations={}
for(const file of Object.values(brand.files))illustrations[file]=fs.readFileSync(path.join(game,file)).toString('base64')
js+='const illustrations='+JSON.stringify(illustrations)+';\n'
for(const id of ['arsenal','photo-story','voice','trench-dialogue','deep-battle','trench-actors','trench-fx','deep-art','photo-art','dive-memory','commission','trench','abyss-art','deep-dock','brand','crab','queen','channels','voyage','collection','lure','lure-art','sonic','exploration','armed','boss','docking','product','archive','workshop','identity','clear-record','clear-log','profile','powder','explosives','powder-art','oxygen','rescue-snapshot','rescue','impact','core','reef','sprites','guidance','seascape','cabin','submarine','pilot','transit','boss-art','crab-file','enemy-file','crab-mail','boss-view','collection-view','controls','cabinet','relic-share','equipment-art','handbook','settings','hit-view','harbor-ui','lobby','scatter-art','port']){
 const code=fs.readFileSync(path.join(game,id+'.js'),'utf8')
 if(!/module\.exports\s*=/.test(code))throw new Error('Missing export in '+id)
 js+="localModules['./"+id+"']=(function(module,require){\n"+code+"\nreturn module.exports;})({},requireLocal);\n"
}
const template=fs.readFileSync(path.join(__dirname,'player.html'),'utf8')
  .replaceAll('{{GAME_NAME}}',brand.name).replaceAll('{{SHORT_NAME}}',brand.shortName)
function bundle(local){
 const source=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
 const html=template.replace('/*ENTRY*/',()=>source(local?'preview.js':'pages.js'))
   .replace('/*WEB_AUDIO*/',()=>source('web-audio.js'))
   .replace('/*DESKTOP*/',()=>local?source('desktop.js'):'')
   .replace('/*MOUNT_DESKTOP*/',local?'if(desktopTools)desk=createDesktop(port,surface,fit,illustrations,unlock)':'')
   .replace('/*GAME_BUNDLE*/',()=>js).replace(/\r\n/g,'\n')
 new vm.Script(html.split('<script>')[1].split('</script>')[0])
 return html
}
const web=bundle(false),html=bundle(true)
if(/seacargo-upgrades|upgradeLab|function createDesktop|harbor-v1-open['"]:4|params\.get\(['"](?:boss|preview|upgrades|gallery|practice|tutorial)['"]\)/.test(web))throw Error('Local test mode included in Pages')
fs.writeFileSync(path.join(base,'index.html'),web)
fs.writeFileSync(preview.demo,html)
let desktop=html.replace('false/*OFFLINE_DESKTOP*/','true')
// 本机可选的升级测试工具只修改离线电脑版，不参与 Pages 打包。
if(fs.existsSync(path.join(__dirname,'upgrade-lab.cjs'))){
 desktop=require('./upgrade-lab.cjs')(desktop)
}
new vm.Script(desktop.split('<script>')[1].split('</script>')[0])
fs.writeFileSync(preview.desktop,desktop)
// 独立文件双击即进入第二章。明确的查询参数仍可返回主界面或直达首领。
const second=desktop.replace('new URLSearchParams(location.search)',"new URLSearchParams(location.search||'?preview=6')")
if(second===desktop)throw Error('第二章试玩入口未注入')
new vm.Script(second.split('<script>')[1].split('</script>')[0])
fs.writeFileSync(path.join(dir,brand.name+'_第二章试玩.html'),second)
// 保留旧文件路径，已有离线书签、按文件隔离的浏览器存档及本机升级测试仍能打开最新版本。
fs.writeFileSync(path.join(dir,'深海急送_Demo.html'),html)
fs.writeFileSync(path.join(dir,'一口气送到_电脑版.html'),desktop)
console.log('Built index.html:',Buffer.byteLength(web),'bytes')
