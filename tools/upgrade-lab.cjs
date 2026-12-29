'use strict'
// 仅离线电脑版含创作工具和持久改装测试档。
function makeLab(){
 const unlockTrial=params.get('unlock')==='1',gallery=!unlockTrial&&params.get('gallery')==='1'
 if(location.hostname!=='127.0.0.1'||review||(!unlockTrial&&!gallery&&params.get('upgrades')!=='1'))return null
 const {profile,credit}=demoProgress(unlockTrial,gallery)
 const title=unlockTrial?'新武器解锁试玩':gallery?'全图鉴试玩':'升级测试档'
 return {
   gallery,unlockTrial,title,key:unlockTrial?'seacargo-unlock-':gallery?'seacargo-gallery-':'seacargo-upgrades-v1-',
   credit,
   setup(){
     document.title=requireLocal('./brand').name+' · '+title
     // 图鉴档和解锁档只在本页存在。游客、模拟账号和设备设置走同一份内存，刷新重置。
     const memory=gallery||unlockTrial?new Map():null
     // 临时图鉴只在本标签页记住打开过的首领藏品，刷新仍重置津贴及游戏进度。
     const seen=k=>gallery&&k.startsWith('harbor-account-bossSeen-')
     const read=memory?k=>{
       if(seen(k))try{return sessionStorage.getItem(this.key+k)??memory.get(k)}catch(_){}
       return memory.get(k)??null
     }:deviceRead
     const write=memory?(k,v)=>{
       memory.set(k,String(v))
       if(seen(k))try{sessionStorage.setItem(this.key+k,String(v))}catch(_){}
       return true
     }:deviceWrite
     Object.assign(playerOptions,{read,write,deviceRead:read,deviceWrite:write,trialCredit:credit})
     if(!read('harbor-account-demo'))write('harbor-account-demo',JSON.stringify(profile))
     for(const [key,v] of Object.entries({guide:'off',skip:'yes',intros:14,taught:11})){
       if(!read('harbor-account-demo-'+key))write('harbor-account-demo-'+key,v)
     }
   }
 }
}

function mountLab(){
 if(location.hostname!=='127.0.0.1')return
 const entry=document.querySelector('.desk [data-action="secondSave"]')
 if(entry)for(const [key,active,label,query] of [
   ['gallery',upgradeLab?.gallery,'全图鉴试玩 · 10 万津贴  ›','?gallery=1'],
   ['unlockPreview',upgradeLab?.unlockTrial,'新武器解锁试玩  ›','?unlock=1']
 ]){
   const button=document.createElement('button')
   button.dataset.action=key
   button.textContent=active?(key==='gallery'?'全图鉴试玩 · 返回普通档':'解锁试玩 · 返回普通档'):label
   if(active)button.className='strong'
   button.addEventListener('click',e=>{
     e.stopPropagation()
     location.search=active?'':query
   })
   entry.after(button)
 }
 const foot=document.querySelector('.desk .foot')
 if(upgradeLab&&foot){
   foot.textContent=upgradeLab.title+'　'
   const a=document.createElement('a')
   a.textContent='返回普通档 ›';a.href='/';a.style.color='#76fbe0';foot.appendChild(a)
 }
}

async function signIn(){
 if(!upgradeLab||!a.demo||!env.lobby)return false
 // 演练账号没有任何微信身份。退出后保持退出，不写入隐私授权记录。
 if(a.get('owner')&&!a.get('auto'))return false
 if(!await a.login())return false
 // 指定全图鉴档的首领页起始章节。小怪和藏品默认按出现顺序浏览。
 if(upgradeLab.gallery)s.reset(5)
 open('home')
 if(upgradeLab.unlockTrial)return true
 const stage=Number(params.get('practice'))
 if(Number.isInteger(stage)&&stage>=1&&stage<=s.routes.length){
   const boss=params.get('fight')==='1'&&requireLocal('./archive').bossLevels.includes(stage-1)
   if(boss)env.bossPreview=stage
   go(stage-1,false)
   if(boss){
     s.gear=shop.loadout(s,false)
     env.bossPreview=0
   }
 }
 return true
}

module.exports=function addUpgradeLab(html){
 // 只替换打包锚点，缺失时构建失败，避免测试进度误写进普通档。
 function replace(needle,value){
   if(html.indexOf(needle)<0||html.indexOf(needle)!==html.lastIndexOf(needle))throw Error('Local preview anchor: '+needle)
   html=html.replace(needle,()=>value)
 }
 replace('const sandboxKey=desktopTools?', 'const upgradeLab=('+makeLab.toString()+')()\nconst sandboxKey=upgradeLab?upgradeLab.key:desktopTools?')
 replace("const port=requireLocal('./port')(surface,{","upgradeLab?.setup()\nconst port=requireLocal('./port')(surface,{")
 replace('review(n,boss,gate,dock){',`review(n,boss,gate,dock){
   if(upgradeLab&&!upgradeLab.unlockTrial){location.search=(upgradeLab.gallery?'?gallery=1':'?upgrades=1')+'&practice='+(n+1)+(boss?'&fight=1':'');return}`)
 replace('desk=createDesktop(port,surface,fit,illustrations,unlock)','desk=createDesktop(port,surface,fit,illustrations,unlock);\n('+mountLab.toString()+')()')
 replace("'本机试玩 · 左侧为独立审关入口'","(upgradeLab?.unlockTrial?'解锁试玩 · 刷新重新体验解锁':upgradeLab?.gallery?'全图鉴试玩 · 刷新恢复 10 万津贴':upgradeLab?'升级测试档 · 普通航程使用当前改装':'本机试玩 · 左侧为独立审关入口')")
 replace('const user=a.get(\'auto\'),saved=a.get(\'consent\')',`if(await (${signIn.toString()})())return true
   const user=a.get('auto'),saved=a.get('consent')`)
 return html
}
