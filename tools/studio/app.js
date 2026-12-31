import {createLab} from './lab.js'
import {icon} from './icons.js'
import {createMapTools,createWorld} from './map-tools.js'
import {chart} from './chart.js'
const $=id=>document.getElementById(id), $all=sel=>[...document.querySelectorAll(sel)]
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(act,i,text='',title='',cls='quiet')=>'<button class="'+cls+(text?'':' i')+'" data-act="'+act+'" title="'+esc(title||text)+'" aria-label="'+esc(title||text)+'">'+(i?icon(i):'')+text+'</button>'
const clone=structuredClone,encode=x=>JSON.stringify(x),equal=(x,y)=>encode(x)===encode(y)
const opt=(n,text,v)=>'<option value="'+esc(n)+'" '+(n===v?'selected':'')+'>'+esc(text)+'</option>'
const art=n=>'/art/'+n+'.png',img=(file,alt='')=>'<img draggable="false" src="'+file+'" alt="'+esc(alt)+'">'
const nums=n=>Math.round(n*10)/10,stageName=i=>state.stages[i].chapterId+'-'+state.stages[i].number,isNode=o=>o&&['main','spur','cut'].includes(o.kind)
const chapters=()=>state.stages.filter(s=>s.number===1)
// 本机服务可能比页面启动得早。旧接口仅提供章名和关卡序号，不能按每章固定关数分组。
function completeStageMeta({stages,fields}){
 if(stages.every(s=>s.chapterId&&s.chapterLabel&&s.phases!=null))return
 const phases=new Map()
 for(const f of fields){
   const match=/^boss\.(\d+)\.damage(\d+)$/.exec(f.key)
   if(match)phases.set(+match[1],Math.max(phases.get(+match[1])||0,+match[2]))
 }
 let chapter=0
 for(const stage of stages){
   if(stage.number===1)chapter++
   stage.chapterId??=chapter
   stage.chapterLabel||='第'+('一二三四五六七八九十'[stage.chapterId-1]||stage.chapterId)+'章'
   stage.phases??=phases.get(stage.level)||0
 }
}
const specialFoe=type=>type===6||type>=10
const kindName={zone:'布防区',enemy:'敌人',wall:'墙体',tank:'氧气瓶',gun:'增益宝箱',relic:'藏品',net:'拦网',pump:'风扇',barrel:'炸药桶',main:'主路节点',spur:'支路节点',cut:'捷径节点',vents:'热泉',currents:'横流',cables:'绷索'}
const tabs={'地图':'map','世界地图':'globe','台词':'chat','图鉴':'book','初遇':'cards','武器':'gun','敌人':'enemy','装备':'armor'}
const ui={tab:'地图',level:1,id:'e14',tool:'select',snap:false,palette:'敌人',entity:{台词:'万响',图鉴:'万响'},filter:'',collapsed:new Set()}
const undo=[],redo=[]
let pendingMap=Promise.resolve()
let state,draft,layout,put=null,saving=Promise.resolve(),delay,toastTimer,dirty=false,saveError='',request=0,stamp=0,editKey='',busy=false
const fieldValue=(f,d=draft)=>d[f.area]?.[f.key]??f.value
const currentObject=()=>layout?.objects.concat(layout.nodes,layout.areas||[]).find(o=>o.id===ui.id)
const inputs=()=>state.fields.filter(f=>f.group===ui.tab&&f.entity===ui.entity[ui.tab])
// 游戏里的藏品编号每关从 0 重新计算。地图和图鉴都按同一枚 badge 取图。
const relicField=o=>state.fields.find(f=>f.icon==='relic'&&f.level===layout.level&&f.entity===o.name)
const mapImage=o=>o.kind==='relic'?avatar(relicField(o)):art(o.kind==='enemy'?'enemy'+o.type:o.kind==='gun'?'chest':o.kind)
function avatar(f){
 if(!f)return '/diver.jpg'
 const n=f.typeId
 if(f.icon==='equipment'){
   if([0,8,9,10,13,14,15].includes(n))return art('weapon'+[0,8,9,10,13,14,15].indexOf(n))
   if(n>=16)return art(n>16?'plugin'+n:'relic')
 }
 if(f.icon==='scene'&&state.stages[f.level]?.phases)return art('boss'+f.level)
 if(['weapon','enemy','boss','equipment'].includes(f.icon)&&Number.isInteger(n))return art(f.icon+n)
 if(f.icon==='relic')return art('relic'+f.badge.toLowerCase())
 if(f.icon==='item')return art(['tank','bubble','dropbubble','barrel'][n]??'tank')
 return '/diver.jpg'
}
function picture(src,name,relic,info=''){
 const image=img(src,name)
 if(!relic)return '<div class="picture">'+image+info+'</div>'
 return '<div class="picture relicPicture"><button data-act="viewRelic" title="放大查看" aria-label="放大查看'+esc(name)+'">'+
   image+'<span>'+icon('search',14)+'放大</span></button>'+info+'</div>'
}
function toast(message,bad=false){
 const el=$('toast');el.textContent=message;el.hidden=false;el.classList.toggle('bad',bad)
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,bad?6200:2800)
}
async function api(op,body={}){
 const res=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body:encode(body)})
 const value=await res.json()
 if(!res.ok)throw Error(value.error||'操作失败')
 return value
}
const diff=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>!equal(a?.[k],b?.[k]))
const lab=createLab({$,esc,btn,icon,ui,inputs,api,edit,clone,clean,showDialog,close,toast,fail,render,
 getState:()=>state,getDraft:()=>draft})
function changes(a,b){
 const list=[]
 for(const i of diff(a.maps,b.maps)){
   for(const k of diff(a.maps?.[i]?.balance,b.maps?.[i]?.balance)){
     const flag=d=>d.maps?.[i]?.balance?.[k]===false?'关闭':'随关卡自动调节'
     list.push([stageName(+i)+' · '+(k==='flank'?'侧翼增援':'主路补氧'),flag(b),flag(a)])
   }
   for(const kind of ['nodes','objects','zones'])for(const key of diff(a.maps?.[i]?.[kind],b.maps?.[i]?.[kind])){
     const val=a.maps?.[i]?.[kind]?.[key],old=b.maps?.[i]?.[kind]?.[key]
     const show=v=>v===null?'已删除':v===undefined?'原始布置':Object.entries(v).filter(([k])=>v.kind!=='gun'||!['gun','fixedGun'].includes(k)).map(([k,n])=>
       ({chance:'出现 '+n+'%',spread:'沿路浮动 ±'+n,fixedGun:n?'固定枪位':'随机枪位',schoolSize:'每群 '+n+' 条',
         entries:k==='entries'?n.map(r=>(r.kind==='enemy'?state.units[r.type][0]:kindName[r.kind])+' × '+r.min+'–'+r.max+
          (r.type===5?' 群（每群 '+(r.schoolSize||'5–8')+' 条）':'')+(r.armed?' 持枪 '+r.armed+'%':'')).join('、'):'',
         kind:kindName[n],trigger:'击败 '+n+' 后出现',type:state.units[n]?.[0],gun:n<0?'不持枪':state.weapons[(+i<5?[0,1,2,3]:[0,4,5,6])[n]],x:'X '+n,y:'Y '+n,r:'半宽 '+n,w:'宽 '+n,h:'高 '+n})[k]||n).join(' · ')
     list.push([stageName(+i)+' '+state.stages[i].name+' · '+(kind==='nodes'?'节点 ':kind==='zones'?'布防区 ':'物件 ')+key,show(old),show(val)])
   }
 }
 for(const area of ['stats','copy'])for(const key of diff(a[area],b[area])){
   const f=state.fields.find(f=>f.area===area&&f.key===key)
   if(f)list.push([f.group+' / '+f.entity+' · '+f.label,fieldValue(f,b),fieldValue(f,a)])
 }
 return list.concat(lab.diff(a,b))
}
function status(){
 const n=changes(draft,state.live).length
 $('saved').innerHTML=icon(saveError?'alert':dirty?'save':'check',15)+(saveError?'保存失败':dirty?'保存草稿':'草稿已保存')
 $('saved').title=saveError||'立即保存草稿 Ctrl + S'
 $('snapshot').innerHTML=icon('save')+'保存版本'
 $('saved').classList.toggle('bad',!!saveError)
 $('foot').innerHTML='<span class="flex"><i class="dot"></i>本机草稿</span><span class="'+(n?'amber':'')+'">'+(saveError?esc(saveError):n?n+' 项本机差异':'与游戏版本一致')+'</span><span class="push"></span>'+
  (ui.tab==='世界地图'?'<span>点海域看剖面　点地点看详图　点关卡进入编辑</span>':ui.tab==='地图'?ui.generated?'<span>种子预览只读　滚轮缩放　空格平移</span>':'<span>N 编辑水道　V 选择物件　滚轮缩放　空格平移</span>':'<span>Ctrl + Z 撤销　Ctrl + S 保存草稿</span>')+btn('help','help','操作指南')
 for(const [k,x] of [['undo',undo],['redo',redo]]){const b=document.querySelector('[data-act="'+k+'"]');if(b)b.disabled=!x.length||ui.tab==='地图'&&ui.generated}
}
function flush(){
 clearTimeout(delay)
 saving=saving.catch(()=>{}).then(async()=>{
   if(!dirty)return
   const now=stamp
   try{
     const r=await api('save',{data:draft,revision:state.revision})
     state.revision=r.revision
     if(stamp===now){dirty=false;saveError=''}
   }catch(e){saveError=e.message;throw e}finally{status()}
 })
 return saving
}
function edit(next,key=''){
 if(equal(next,draft))return
 if(!key||key!==editKey){undo.push(draft);if(undo.length>100)undo.shift()}
 redo.length=0;editKey=key
 update(next)
}
function update(next){
 draft=next;stamp++;dirty=true;saveError='';status()
 clearTimeout(delay);delay=setTimeout(()=>flush().catch(e=>toast(e.message,true)),520)
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
function clean(data){
 for(const [k,v] of Object.entries(data)){
   if(v&&typeof v==='object'&&!Object.keys(clean(v)).length)delete data[k]
 }
 return data
}
const map=chart($('chart'),{
 selected:()=>ui.id,tool:()=>ui.tool,round:n=>Math.round(n/(ui.snap?10:1))*(ui.snap?10:1),
 image:mapImage,select:id=>{ui.id=id;inspector();$('inspector').scrollTop=0;map.draw()},move:(p,next)=>changePoint(p,next),
 placement:()=>put,place:addPoint,zone:(a,b)=>routes.zone(a,b),
 zoom:z=>$('pct')&&($('pct').textContent=z+'%'),
 coords:(p,drag)=>{$('coords').textContent='X '+Math.round(p.x)+'  ·  Y '+Math.round(p.y);if(drag)for(const k of ['x','y']){const el=$('point-'+k);if(el&&document.activeElement!==el)el.value=nums(p[k])}}
})
const routes=createMapTools({ui,$,api,esc,icon,btn,field:(...args)=>field(...args),opt,get:()=>({draft,state,layout}),showDialog,close,toast,load,bar,map,changePoint,mapEdit,
 currentObject,cancelPlace,mapImage,pointNumber:(...args)=>pointNumber(...args),inspector,rail})
function mapRequest(level=ui.level,data=draft){
 return api('map',{level,layout:data.maps?.[level],stats:data.stats,seed:ui.generated?ui.seed:undefined})
}
async function load(reset=true){
 const token=++request
 const m=await mapRequest()
 if(token!==request||ui.tab!=='地图')return
 if(!ui.generated&&m.level!==layout?.level&&!m.objects.some(o=>o.id===ui.id))ui.id=m.objects.find(o=>o.kind==='enemy'&&!o.locked)?.id
 layout=m
 drawMap(reset)
}
function drawMap(reset){
 routes.bind(layout);routes.toolbar()
 // 预览链接可以直接复现该关。回到编辑模板后刷新时不再强制打开只读模式。
 const url=new URL(location.href)
 if(layout.seed){
   url.searchParams.set('stage',stageName(layout.level));url.searchParams.set('seed',layout.seed)
 }else if(url.searchParams.has('stage')){
   url.searchParams.delete('stage');url.searchParams.delete('seed')
 }
 if(location.href!==url.href)window.history.replaceState(null,'',url.href)
 const warnings=layout.warnings
 $('warning').hidden=!warnings.length
 $('warning').innerHTML=btn('warnings','alert',warnings.length+' 处提示')
 map.set(layout,reset)
 inspector();shelf()
}
function mapEdit(fn,id,level=ui.level){
 pendingMap=pendingMap.catch(fail).then(()=>applyMapEdit(fn,id,level))
 return pendingMap
}
async function applyMapEdit(fn,id,level){
 if(ui.generated||busy||!layout||layout.seed||level!==layout.level)return
 const next=clone(draft),d=(next.maps??={})[level]??={}
 fn(d);clean(next)
 const token=++request
 try{
   const m=await mapRequest(level,next)
   if(token!==request)return
   const moved=ui.id!==id
   layout=m;ui.id=id;edit(next)
   if(moved)$('inspector').scrollTop=0
   drawMap(false);rail()
 }catch(e){toast(e.message,true);inspector();map.draw()}
}
function changePoint(p,values){
 if(!p||p.locked)return
 const part=p.kind==='zone'?'zones':isNode(p)?'nodes':'objects'
 mapEdit(d=>{
   const record=(d[part]??={})[p.id]??={}
   for(const [k,v] of Object.entries(values)){
     if(v===undefined){delete record[k];continue}
     if(p['lock'+k.toUpperCase()]||p[k]===v)continue
     if(k==='trigger'&&!v)delete record[k]
     else record[k]=v
   }
 },p.id)
}
function addPoint(p,encoded=''){
 const a=encoded?palette().find(o=>o.key===encoded):put
 if(ui.generated||!a)return
 const v={kind:a.kind,x:Math.round(p.x),y:Math.round(p.y)}
 for(const k of ['type','gun','w','h','trigger','spread','chance','schoolSize','fixedGun'])if(a[k]!=null)v[k]=a[k]
 const id='new-'+crypto.randomUUID().slice(0,8)
 cancelPlace()
 mapEdit(d=>{(d.objects??={})[id]=v},id)
}
function duplicate(){
 const p=currentObject()
 if(!p?.canDelete)return
 if(p.kind==='zone')return routes.zone(p,p,draft.maps[ui.level].zones[p.id])
 put={...p,...draft.maps?.[ui.level]?.objects?.[p.id]};addPoint({x:p.x+26,y:p.y+26})
}
function remove(){
 const p=currentObject()
 if(!p?.canDelete)return
 mapEdit(d=>{
   if(p.kind==='zone'){delete d.zones[p.id];return}
   const objects=d.objects??={}
   if(p.id.startsWith('new-'))delete objects[p.id]
   else objects[p.id]=null
   for(const item of Object.values(objects))if(item?.trigger===p.id)delete item.trigger
 },null)
}
function palette(){
 if(ui.palette==='敌人')return state.units.map(([label],type)=>({key:'e'+type,label,type,kind:'enemy',gun:-1}))
 if(ui.palette==='道具')return [{key:'t',kind:'tank',label:'氧气瓶'},{key:'g0',kind:'gun',gun:1,label:'增益宝箱'}]
 return [{key:'b',kind:'barrel',label:'炸药桶'},{key:'w',kind:'wall',label:'货箱',w:50,h:56}]
}
function cancelPlace(){if(ui.tool==='zone')ui.tool='select';put=null;$('placement').hidden=true;$all('.asset.on').forEach(e=>e.classList.remove('on'));map.draw()}
function shelf(){
 if(!layout)return
 if(ui.generated)return routes.shelf()
 const list=chapters()
 if(!list[ui.shelfChapter])ui.shelfChapter=Math.max(0,list.findIndex(s=>s.chapterId===state.stages[ui.level].chapterId))
 const options=palette().filter(o=>o.kind!=='enemy'||state.enemyChapters.get(o.type)===list[ui.shelfChapter]?.chapterId)
 $('shelf').innerHTML='<div class="row"><div class="tabs"><b class="flex">'+icon('layer')+'素材库</b><i class="divider"></i>'+
  ['敌人','道具','机关'].map(name=>btn('shelf:'+name,'',name,'','quiet '+(name===ui.palette?'on':''))).join('')+
  (ui.palette==='敌人'&&list.length?'<i class="divider"></i>'+btn('shelfChapter','',list[ui.shelfChapter].chapterLabel+icon('rotate',13),'切换素材章节'):'')+
  '</div><div class="zoneActions">'+btn('route:zone','grid','框选布防','拖拽画框设置刷怪和补给规则','zoneButton')+btn('unselect','sliders','生成设置','补氧、增援和布防区清单','quiet')+'</div></div><div class="assets">'+
  options.map(o=>'<button draggable="true" data-asset="'+o.key+'" class="asset '+(put?.key===o.key?'on':'')+'" title="'+esc(o.label)+'">'+img(mapImage(o))+esc(o.label)+'</button>').join('')+'</div>'
}
$('shelf').addEventListener('dragstart',e=>{
 const a=e.target.closest('[data-asset]')
 if(a){e.dataTransfer.setData('text/plain',a.dataset.asset);e.dataTransfer.effectAllowed='copy'}
})
function rail(){
 const r=$('rail'),y=r.scrollTop
 if(ui.tab==='地图'){
   const tree=chapters().map(({chapter,chapterLabel,chapterId},c)=>{
     const rows=state.stages.filter(s=>s.chapterId===chapterId),closed=ui.collapsed.has(c)
     return btn('chapter:'+c,closed?'right':'down',chapterLabel+' · '+chapter,'','chapter')+
       (closed?'':rows.map(({level:i,name})=>'<button data-act="stage:'+i+'" class="stage '+(ui.level===i?'active':'')+'"><code>'+stageName(i)+'</code><span class="cut">'+esc(name)+'</span>'+
        (!equal(draft.maps?.[i],state.live.maps?.[i])?'<i class="dot"></i>':'')+(state.stages[i].phases?icon('crown',15):'')+'</button>').join(''))
   }).join('')
   r.innerHTML='<div class="heading">'+icon('map')+'关卡列表 <span class="count push">'+state.stages.length+'</span></div><div class="tree">'+tree+'</div><div class="railend">'+btn('objects','layer','物件清单','搜索与定位当前关卡的物件','')+'</div>'
 }else entities()
 r.scrollTop=y
}
function bar(){
 if(ui.tab==='武器'){lab.bar();status();return}
 const name=ui.tab==='地图'?'<span>'+stageName(ui.level)+'</span>'+esc(state.stages[ui.level].name):esc(ui.entity[ui.tab])
 const tool=(act,i,title,selected)=>btn(act,i,'',title,'quiet'+(selected?' on':''))
 const sep='<i class="divider"></i>'
 $('bar').innerHTML='<b class="stageTitle cut">'+name+'</b><div class="tools push">'+
 (ui.tab==='地图'?tool('tool:select','pointer','选择与移动物件 V',ui.tool==='select')+tool('tool:hand','hand','平移画布 H',ui.tool==='hand')+(ui.generated?'':btn('tool:nodes','nodes','编辑水道','编辑水道节点 N','quiet waterway'+(ui.tool==='nodes'?' on':''))+sep+tool('snap','grid','吸附到 10 单位网格',ui.snap)+sep):'')+
 tool('undo','undo','撤销 Ctrl + Z')+tool('redo','redo','重做 Ctrl + Y')+'</div>'+btn('preview','play',ui.tab==='地图'&&ui.generated?'同图试跑':'试跑',ui.tab==='地图'&&!ui.generated?'固定模板试跑，随机模式请先点种子预览':'在实际游戏中预览草稿','primary')
 status()
}
const field=(label,body)=>'<label class="field"><span>'+label+'</span>'+body+'</label>'
const pointNumber=(p,k,label,off)=>field(label,'<input type="number" id="point-'+k+'" data-point="'+k+'" step="1" value="'+nums(p[k])+'" '+(off?'disabled':'')+'>')
function inspector(){
 const el=$('inspector'),p=currentObject()
 if(ui.generated){el.innerHTML=routes.generated(p);return}
 if(p?.kind==='zone'){el.innerHTML=routes.zoneForm(p);return}
 const w=layout.warnings.length
 let body=''
 if(!p){
   const count=k=>layout.objects.filter(o=>o.kind===k).length
   body=routes.generationSettings()+'<div class="pad"><h2>'+layout.name+'</h2><p class="fine">'+state.stages[ui.level].chapter+'</p></div><div class="section"><h4>关卡概况</h4>'+
   [['主路长度',Math.round(layout.length)],['地图节点',layout.nodes.length],['敌人',count('enemy')],['补给点',count('tank')+count('gun')],['藏品',count('relic')]].map(([k,v])=>'<div class="row fine" style="margin:10px 0">'+k+'<b>'+v+'</b></div>').join('')+
   '</div><div class="section"><p class="subtle">'+(ui.level?'选中水道节点调整形状与半宽。拖动物件改变位置，滚轮放大密集区域。':'教学直道通过移动和缩放两侧墙体来调整通路。')+'</p></div>'
 }else{
   const node=isNode(p),enemy=p.kind==='enemy',supply=['tank','gun'].includes(p.kind)
   const locks=p.locked||false
   const name=node?kindName[p.kind]:p.name
   const title='<div class="row detailTitle"><h2>'+esc(name)+'</h2>'+(locks?icon('lock'):btn('focus','fit','','定位到此处'))+'</div>'
   body='<div class="pad">'+(node?'<span class="chip">'+p.id+'</span>':picture(mapImage(p),p.name,p.kind==='relic','<small># '+p.id.toUpperCase()+'</small><span class="chip">'+kindName[p.kind]+'</span>'))+title+
    (enemy?'<div class="details"><span>生命 <b>'+p.hp+'</b></span><span>半径 <b>'+p.r+'</b></span>'+btn('toEnemy','external','参数','','link push')+'</div>':'')+'</div>'+
    '<div class="section"><h4>位置坐标</h4><div class="pair">'+pointNumber(p,'x','X',locks||p.lockX)+pointNumber(p,'y','Y',locks||p.lockY)+'</div>'+
    (node&&p.widthEditable?'<div style="margin-top:12px">'+pointNumber(p,'r','水道半宽 · '+p.rMin+' – '+p.rMax,false)+'</div>':'')+
    (p.kind==='wall'?'<div class="pair" style="margin-top:10px">'+pointNumber(p,'w','宽度')+pointNumber(p,'h','高度')+'</div>':'')+
    (ui.level===8&&['m1','m2'].includes(p.id)?'<p class="fine">万响的诱灯需要竖直水道。移动上端节点可以一起横移整段。</p>':'')+
    (!ui.level&&p.kind==='wall'&&!p.id.startsWith('new-')?'<p class="fine">这面墙只在教学直道使用。重玩会生成新的墙体，手动新增的货箱随航线保留。</p>':'')+
    (locks?'<p class="fine">此处关联教学或剧情，位置已锁定。</p>':node?'<p class="fine">拖动方形节点调整水道，原始物件随水道移动。灰色坐标需与舱门对齐。</p>':'')+'</div>'
   if(!locks&&(enemy||supply)){
     const kinds=enemy?state.units.map(([n],i)=>opt(i,n,p.type)).join(''):opt('tank','满氧瓶',p.kind)+opt('gun','增益宝箱',p.kind)
     const sel=(key,values,off=false)=>'<select data-point="'+key+'" '+(off?'disabled':'')+'>'+values+'</select>'
     const guns=(enemy?opt(-1,'不持枪',p.gun):'')+layout.guns.map((id,i)=>i||enemy?opt(i,state.weapons[id],p.gun):'').join('')
     const enemies=layout.objects.filter(t=>t.kind==='enemy'&&!t.locked)
     const distance=t=>Math.round(Math.hypot(t.x-p.x,t.y-p.y))
     const trigger=supply&&p.canDelete?field('出现条件',sel('trigger',opt('','开局出现',p.trigger||'')+enemies.sort((a,b)=>distance(a)-distance(b)).map(t=>opt(t.id,'击败 '+t.name+' · '+t.id+' 后',p.trigger)).join('')))+
       '<p class="fine">'+(p.trigger?'黄色虚线指向守卫。击败它后，补给会出现在选定位置。删除守卫会解除绑定。':'可绑定指定守卫，按与补给点的距离由近到远排列。')+'</p>':p.hidden?'<p class="fine">消灭对应区域的敌人后出现。</p>':''
     body+='<div class="section">'+field(enemy?'敌人类型':'物件类型',sel(enemy?'type':'kind',kinds,p.fixedKind||(!enemy&&!p.canDelete)))+
      (enemy?field('携带武器',sel('gun',guns,specialFoe(p.type)||p.fixedKind)):p.kind==='gun'?'<p class="fine">射击开箱，游近拾取移速、射速、伤害、射程、护盾或氧气补给。</p>':'')+
      trigger+(enemy?'<p class="fine">'+(p.type===6?'滤壳蚌保留开壳吐弹机制。':p.type>=10?'精英敌人使用专属招式，建议放在宽阔水域。':p.gun===0?'击败后只掉落氧气泡。':p.gun>0?'击败后掉落增益宝箱和氧气泡。敌枪使用初级参数。':'使用自身招式，击败后掉落氧气泡。')+'</p>':'')+'</div>'
   }
   body+=routes.rules(p)
   if(!locks)body+='<div class="section"><div class="bottomActions">'+(p.canDelete?btn('copy','copy','复制','','')+btn('delete','trash','删除','','danger'):btn('resetPoint','restore','还原此处','',''))+'</div></div>'
 }
 el.innerHTML='<div class="heading">'+icon('sliders')+'属性面板'+(p?'<span class="push">'+btn('unselect','close','','取消选择')+'</span>':'')+'</div>'+body+
  '<div class="section"><div class="row">'+btn('resetMap','restore','还原本关','','link')+(w?btn('warnings','alert',w+' 处提示','','link amber'):'<span class="flex aqua" style="font-size:12px">'+icon('check',14)+'布点正常</span>')+'</div></div>'
}
function entities(){
 const groups=new Map(),labels={boss:'首领',scene:'关卡与剧情',enemy:'普通敌人',weapon:'武器',equipment:'装备改装',item:'道具',relic:'藏品'}
 const fs=state.fields.filter(f=>f.group===ui.tab)
 if(!fs.some(f=>f.entity===ui.entity[ui.tab]))ui.entity[ui.tab]=fs[0]?.entity
 const keys=new Set()
 for(const f of fs){
   if(keys.has(f.entity))continue
   keys.add(f.entity)
   const title=f.icon==='enemy'&&f.typeId>=10?'精英敌人':labels[f.icon]||ui.tab
   if(!groups.has(title))groups.set(title,[])
   groups.get(title).push(f)
 }
 const rows=[...groups].sort((a,b)=>Number(b[0]==='首领')-Number(a[0]==='首领')).map(([name,list])=>
  '<div class="entityGroup"><h4>'+name+'</h4>'+list.map(f=>{
   const changes=fs.some(t=>t.entity===f.entity&&fieldValue(t)!==fieldValue(t,state.live))||ui.tab==='武器'&&lab.changed(f.typeId)
   return '<button data-entity="'+esc(f.entity)+'" class="entity '+(ui.entity[ui.tab]===f.entity?'active':'')+'">'+img(avatar(f))+'<span class="cut">'+esc(f.entity)+'</span>'+(changes?'<i class="dot push"></i>':'')+'</button>'
  }).join('')+'</div>').join('')
 $('rail').innerHTML='<div class="heading">'+icon(tabs[ui.tab])+ui.tab+'列表 <span class="count push">'+keys.size+'</span></div><div class="search">'+icon('search',15)+'<input id="filter" value="'+esc(ui.filter)+'" placeholder="搜索名称或内容"></div><div class="tree" id="entities">'+rows+'</div>'
 filter()
}
function filter(){
 for(const el of $all('.entity')){
   el.hidden=!!ui.filter&&!(ui.tab==='武器'&&lab.matches(el.dataset.entity,ui.filter))&&!state.fields.some(f=>f.group===ui.tab&&f.entity===el.dataset.entity&&[f.entity,f.label,fieldValue(f)].join(' ').toLowerCase().includes(ui.filter.toLowerCase()))
 }
 for(const el of $all('.entityGroup'))el.hidden=!el.querySelector('button:not([hidden])')
}
function form(keep=false){
 if(lab.active()){lab.draw(keep);return}
 const fs=inputs(),panel=$('form'),y=keep?panel.scrollTop:0
 if(!fs.length)return
 const groups=new Map()
 for(const f of fs){
   const name=f.section||(f.key.startsWith('guard.')?'小兵持枪参数':ui.tab==='武器'?'玩家武器参数':'基础参数')
   if(!groups.has(name))groups.set(name,[])
   groups.get(name).push(f)
 }
 const stats=fs[0].area==='stats'
 panel.innerHTML='<div class="formBody">'+[...groups].map(([section,list])=>'<div class="row formHead"><h3>'+esc(section)+'</h3><small>'+list.length+' 项</small></div>'+
 '<div class="editorList '+(stats?'numeric':'')+'">'+list.map(f=>{
   const index=state.fields.indexOf(f),v=fieldValue(f),title=esc(f.label)
   let entry
   if(stats){
     const attrs=' min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+v+'"'
     entry='<div class="numericLine"><input type="range" aria-label="'+title+'范围" data-range="'+index+'"'+attrs+'><input id="f'+index+'" aria-label="'+title+'" data-field="'+index+'" type="number"'+attrs+'><small>'+esc(f.unit)+'</small></div>'
   }else{
     const rows=Math.min(12,Math.max(2,String(v).split('\n').length+1))
     entry=f.multiline?'<textarea id="f'+index+'" aria-label="'+title+'" data-field="'+index+'" rows="'+rows+'" maxlength="'+f.max+'">'+esc(v)+'</textarea>':
      '<input id="f'+index+'" aria-label="'+title+'" data-field="'+index+'" value="'+esc(v)+'" maxlength="'+f.max+'">'
   }
   return '<article class="editRow" data-row="'+index+'"><div class="row"><label for="f'+index+'">'+title+'</label>'+btn('resetField:'+index,'restore','','恢复初始值')+'</div>'+entry+
   '<div class="row"><small>'+esc(f.hint||(stats?'范围 '+f.min+' – '+f.max:''))+'</small><small class="length"></small></div></article>'
 }).join('')+'</div>').join('')+'</div>'
 panel.scrollTop=y
 if(!keep||!fs.includes(ui.focus))ui.focus=fs[0]
 renderReadout()
}
function renderReadout(){
 const fs=inputs(),f=ui.focus||fs[0]
 if(!f)return
 for(const row of $all('[data-row]')){
   const v=state.fields[row.dataset.row],text=fieldValue(v)
   row.classList.toggle('changed',fieldValue(v,state.live)!==text)
   row.classList.toggle('focused',v===f)
   row.querySelector('.length').textContent=v.area==='stats'?'默认 '+v.value:String(text).length+' / '+v.max
   row.querySelector('button').disabled=text===v.value
 }
 const items=fs.filter(x=>fieldValue(x)!==fieldValue(x,state.live))
 const notes=f.area==='copy'
 const content=notes?'<div class="section"><h4>'+esc(f.label)+'</h4><div class="reading '+(ui.tab==='图鉴'?'paper':'')+'">'+esc(fieldValue(f))+'</div></div>':
 '<div class="section"><h4>参数概览</h4>'+fs.slice(0,8).map(t=>'<div class="row stat"><small>'+esc(t.label)+'</small><b class="'+(fieldValue(t)!==fieldValue(t,state.live)?'amber':'')+'">'+esc(fieldValue(t))+' '+esc(t.unit)+'</b></div>').join('')+'</div>'
 $('inspector').innerHTML='<div class="heading">'+icon('book')+(f.icon==='relic'?'藏品预览':notes?'文字预览':'当前配置')+'</div>'+
  '<div class="pad">'+picture(avatar(f),f.entity,f.icon==='relic')+'<div class="row detailTitle"><h3>'+esc(f.entity)+'</h3><span class="chip">'+esc(f.group)+'</span></div></div>'+content+
  '<div class="section"><div class="row"><b>本页变更</b><span class="count">'+items.length+'</span></div>'+
  (items.length?items.map(t=>'<p class="fine cut">'+esc(t.label)+'　<span class="amber">'+esc(fieldValue(t))+'</span></p>').join(''):'<p class="fine">本页与游戏版本一致。</p>')+'</div>'+
  '<div class="section">'+btn('resetEntity','restore','还原本页','','link')+'</div>'
}
function setValue(f,v,key){
 const d=clone(draft);(d[f.area]??={})[f.key]=v
 if(v===f.value)delete d[f.area][f.key]
 edit(clean(d),key)
}
function showDialog(title,body,actions='',className=''){
 const dlg=$('dialog')
 dlg.className=className
 dlg.innerHTML='<div class="dialogTitle row"><h2>'+esc(title)+'</h2>'+btn('close','close','','关闭')+'</div><div class="dialogBody">'+body+'</div>'+(actions?'<div class="dialogFoot flex">'+actions+'</div>':'')
 if(!dlg.open)dlg.showModal()
}
function close(){const dlg=$('dialog');dlg.close();dlg.innerHTML=''}
$('dialog').addEventListener('cancel',e=>{e.preventDefault();close()})
const fmt=t=>new Date(t).toLocaleString('zh-CN',{hour12:false})
const diffHTML=(a,b)=>{const list=changes(a,b)
 return '<div class="changeList">'+list.map(([k,old,v])=>'<div class="change"><b>'+esc(k)+'</b><small>'+esc(old)+'　→　<span class="aqua">'+esc(v)+'</span></small></div>').join('')+'</div>'
}
const warnHTML=warnings=>warnings.length?'<div class="notice">'+warnings.map(w=>'<div>'+esc(w.message||w)+'</div>').join('')+'</div>':''
async function snapshot(){
 await flush()
 const n=changes(draft,state.live).length
 showDialog('保存本机版本','<p class="fine">为当前草稿保留一份快照，之后可在版本记录中载入。'+(n?'与游戏配置有 '+n+' 项差异。':'')+'</p>'+
   '<label class="field"><span>版本名称</span><input id="versionNote" maxlength="60" placeholder="例如　贴脸霰弹与快换"></label>'+
   (n?diffHTML(draft,state.live):''),btn('close','','取消')+btn('applySnapshot','save','保存版本','','primary'))
 $('versionNote').focus()
}
function versions(){
 const list=state.versions
 showDialog('版本记录','<p class="fine">历史版本只能载入本机草稿。用 Ctrl + Z 可以撤销载入。</p><div class="historyList">'+
 list.map(v=>'<div class="row version"><div class="grow"><div class="flex"><strong class="cut">'+esc(v.label)+'</strong><span class="chip">'+(v.draftOnly?'本机草稿':'游戏记录')+'</span></div><small>'+fmt(v.time)+'</small></div>'+
  btn('load:'+v.id,'','载入草稿','','')+'</div>').join('')+'</div>',
 btn('export','download','导出草稿 JSON')+btn('import','upload','导入草稿')+'<input hidden id="import" type="file" accept=".json,application/json">'+btn('close','','关闭','','push'))
}
async function versionAction(id){
 const v=await api('version',{id})
 showDialog('载入历史草稿','<h3>'+esc(v.label)+'</h3><small>'+fmt(v.time)+'</small><p class="fine">只替换本机草稿，可撤销。以下是与当前草稿的差异。</p>'+diffHTML(v.data,draft),
   btn('history','','返回')+btn('applyLoad:'+id,'history','载入草稿','','primary'))
}
async function saveSnapshot(){
 if(busy)return
 busy=true
 try{
   const label=$('versionNote')?.value
   await flush()
   const next=await api('snapshot',{revision:state.revision,label})
   Object.assign(state,next)
   close();toast('已保存本机版本，可在版本记录中载入')
 }finally{busy=false}
}
function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='深海投递员-创作台草稿-'+Date.now()+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
async function preview(){
 await flush()
 const f=ui.tab==='地图'?null:ui.focus
 const seed=ui.tab==='地图'&&ui.generated?layout.seed:null
 const p=ui.tab==='地图'&&currentObject()?.kind!=='zone'?currentObject():null
 const {id,warnings}=await api('preview',{data:draft})
 const level=f?.level??ui.level
 let mode=f?.icon==='boss'&&ui.tab!=='图鉴'?'boss':ui.tab==='图鉴'||ui.tab==='装备'?'gallery':ui.tab==='台词'?'preview':p?'point':'quick'
 if(f?.key.startsWith('talk.lure.'))mode='lure'
 const modes={point:'选中位置附近',quick:'直接开打',preview:'关卡开场',lure:'2-4 诱灯伏击',boss:'首领战',gallery:'全图鉴与改装'}
 showDialog('草稿试跑'+(seed?' · 种子 '+seed:''),'<div class="play"><div id="screen"></div><div class="playCtrl">'+
 field('试跑入口','<select id="mode">'+Object.entries(modes).filter(([k])=>k!=='point'||p).map(([k,v])=>opt(k,v,mode)).join('')+'</select>')+
 field('关卡','<select id="playLevel">'+state.stages.map(o=>opt(o.level,stageName(o.level)+' '+o.name,level)).join('')+'</select>')+
 field('首领阶段','<select id="phase"></select>')+
 field('起始武器','<select id="playGun"></select>')+
 '<button id="reloadTrial" class="primary">'+icon('play')+'重新试跑</button><div class="subtle">试跑采用地图、文案和基础参数草稿。武器强化方案仅供单靶试算。</div><p class="fine">WASD 移动 · 鼠标瞄准<br>左键开火 · 右键冲刺<br>数字键 1–4 切枪 · R 换弹<br>Esc 暂停</p>'+warnHTML(warnings)+'</div></div>','','trial')
 function start(){
   const v=$('mode').value,sel=$('playLevel'),boss=v==='boss',fast=['point','quick'].includes(v)
   if(v==='point')sel.value=ui.level
   if(v==='lure')sel.value='8'
   for(const o of sel.options)o.disabled=boss&&!state.stages[+o.value].phases
   if(boss&&sel.selectedOptions[0].disabled)sel.value=state.stages.find(s=>s.phases&&s.level>=+sel.value).level
   const l=+sel.value
   sel.parentElement.hidden=['lure','gallery','point'].includes(v)
   const ph=$('phase'),gu=$('playGun')
   ph.parentElement.hidden=!boss;gu.parentElement.hidden=!fast
   ph.innerHTML=['完整开场','第一阶段','第二阶段','第三阶段'].slice(0,1+state.stages[l].phases).map((n,i)=>opt(i,n,ph.value?+ph.value:0)).join('')
   gu.innerHTML=(l<5?[0,1,2,3]:[0,4,5,6]).map(i=>opt(i,state.weapons[i],gu.value?+gu.value:f?.icon==='weapon'?f.typeId:0)).join('')
   const q=new URLSearchParams({id})
   if(seed&&!boss&&v!=='gallery')q.set('seed',seed)
   if(v==='gallery')q.set('gallery','1')
   else{
     q.set(boss?'boss':'preview',l+1)
     if(v==='lure')q.set('lure','1')
     if(boss&&+ph.value)q.set('phase',ph.value)
     if(fast){q.set('start','quick');q.set('gun',gu.value)}
     if(v==='point'){
       const spot=nearPoint(p)
       q.set('x',spot.x);q.set('y',spot.y)
     }
   }
   $('screen').innerHTML='<iframe title="游戏试玩" allow="autoplay" src="/play?'+q.toString()+'"></iframe>'
 }
 for(const el of $all('.play select'))el.onchange=start
 $('reloadTrial').onclick=start
 start()
}
function nearPoint(p){
 let best=Infinity,result=p
 for(const edge of layout.edges){
   const a=layout.nodes.find(n=>n.id===edge.a),b=layout.nodes.find(n=>n.id===edge.b)
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
   if(!len)continue
   const d=Math.max(0,Math.min(len,((p.x-a.x)*dx+(p.y-a.y)*dy)/len))
   const dist=Math.hypot(p.x-a.x-d*dx/len,p.y-a.y-d*dy/len)
   if(dist<best){best=dist;const t=Math.max(0,d-125)/len;result={x:a.x+t*dx,y:a.y+t*dy}}
 }
 return result
}
function objects(){
 const list=[...layout.areas,...layout.objects]
 showDialog('物件清单 · '+list.length,'<input id="objSearch" placeholder="搜索名称或编号"><div class="objectList">'+list.map(o=>
  '<button class="objectRow" data-act="find:'+o.id+'">'+(o.kind==='zone'?icon('grid'):img(mapImage(o)))+'<span>'+esc(o.name)+'　<small>'+o.id+'</small></span><small class="push">'+nums(o.x)+' , '+nums(o.y)+'</small>'+icon('right')+'</button>').join('')+'</div>')
 $('objSearch').oninput=e=>$all('.objectRow').forEach(b=>b.hidden=!b.textContent.includes(e.target.value))
 $('objSearch').focus()
}
function help(){
 showDialog('操作指南','<div class="guide"><h3>随机航线</h3><p>编辑模板时，框选布防可在水域内随机放敌人和补给。雪鳞鱼按群设置，未指定条数的相邻鱼点会合群。生成设置中可单独关闭补氧调节与侧翼增援。普通模式采用规则，首次教学沿用直道。</p><p>输入六位种子并回车查看生成结果。四图对比和批量体检可直接打开对应种子，同图试跑能在这一张图上实测。要修改布局，先回到模板。模板下的试跑用于检查固定布点。</p><h3>编辑地图</h3><p>点物件改属性或直接拖动。按 N 只选择水道节点，按 V 恢复选择，按 H 平移。空格拖拽可以临时平移，滚轮围绕指针缩放。画布会自动横放，坐标始终相对关卡起点，X 向右，Y 向下。开启网格吸附后每步 10 单位。</p><p>从素材库拖入敌人、道具或机关。设置氧气瓶和增益宝箱的出现条件，可以指定击败哪个守卫后才显示。方向键微调，Shift 加速，Delete 删除，Ctrl + D 复制。左下角物件清单可以定位重叠的目标。</p><h3>草稿与试跑</h3><p>改动自动保存在本机草稿中，Ctrl + Z 撤销，Ctrl + Y 重做。试跑可以从选中点附近开始，也能查看关卡开场、首领各阶段和全图鉴。</p><p>「武器」页可编辑基础参数，试算升星和进阶组合。强化方案只在单靶试算中使用。关卡试跑使用地图、文案和基础参数草稿。</p><h3>备份</h3><p>通过「保存版本」保留当前方案，在版本记录中载入或导入导出草稿。创作台只写入本机草稿目录。</p></div>')
}
const weaponLinks=['#perks','#routes','#weapons']
let atlas
const worldLink=/^#world(?:\/([a-z]+))?$/
function toStage(level){
 ui.level=level;ui.id=null;ui.tool='select';ui.shelfChapter=null;ui.generated=false
 ui.collapsed.delete(chapters().findIndex(ch=>ch.chapterId===state.stages[level].chapterId))
 act('tab:地图').catch(fail)
}
const encounterLinks=['#encounters','#pickups']
let encounters
function openEncounter(page,name){
 if(name){ui.entity[page]=name;return act('tab:'+page).catch(fail)}
 ui.introPage=page
 return (ui.tab==='初遇'?render():act('tab:初遇')).catch(fail)
}
async function render(reset=true){
 const isMap=ui.tab==='地图'
 const isWorld=ui.tab==='世界地图'
 const sea=worldLink.exec(location.hash)
 const hash=isWorld?(sea?.[0]||'#world'):ui.tab==='初遇'?'#'+(ui.introPage||'encounters'):ui.tab==='武器'?'#'+(ui.weaponPage||'weapons'):''
 if(hash!==location.hash&&(hash||sea||weaponLinks.includes(location.hash)||encounterLinks.includes(location.hash)))
   window.history.replaceState(null,'',location.pathname+location.search+hash)
 document.body.classList.toggle('lab-active',lab.active())
 document.body.classList.toggle('atlas-active',isWorld)
 $('atlas').hidden=!isWorld
 $('work').hidden=!isMap;$('form').hidden=isMap
 $('nav').innerHTML=Object.entries(tabs).map(([t,i])=>btn('tab:'+t,i,t,'',ui.tab===t?'active':'')).join('')
 if(isWorld){
   const id=++request
   const model=await api('map',{level:'world',data:draft})
   if(id!==request||ui.tab!=='世界地图')return
   atlas??=createWorld($('atlas'),esc,toStage)
   atlas.show(model,sea?.[1]);status();return
 }
 if(ui.tab==='初遇'){
   if(!encounters){
     const {createEncounters}=await import('./encounters.js')
     encounters??=createEncounters({$,esc,icon,btn,art,img,getState:()=>state,fieldValue,setValue,toast,go:openEncounter})
     if(ui.tab!=='初遇')return
   }
   encounters.open(ui.introPage)
   encounters.draw(!reset);status();return
 }
 rail();bar()
 if(isMap)await load(reset)
 else form(!reset)
}
function restoreHistory(back){
 const src=back?undo:redo,dest=back?redo:undo
 if(!src.length)return
 editKey='';dest.push(draft);update(src.pop());return render(false)
}
async function act(value){
 const [a,v]=value.split(':')
 if(['route','save','tab','stage','snapshot','preview','history','undo','redo'].includes(a)){
   if(document.activeElement?.dataset?.point)document.activeElement.blur()
   await pendingMap
 }
 const p=currentObject()
 if(busy&&a!=='close')return
 if(ui.tab==='地图'&&ui.generated&&(a==='tool'&&v==='nodes'||['undo','redo','place','copy','delete','resetPoint','clearMap','resetMap'].includes(a)))return
 switch(a){
   case 'route':return routes.action(v)
   case 'tab':
     if(v==='世界地图'&&ui.tab===v&&location.hash!=='#world'){location.hash='world';return}
     if(v===ui.tab)return
     cancelPlace();request++;ui.tab=v;ui.filter='';$('rail').scrollTop=0;return render()
   case 'chapter':
     if(ui.collapsed.has(+v))ui.collapsed.delete(+v);else ui.collapsed.add(+v)
     return rail()
   case 'stage':
     cancelPlace();ui.level=+v;ui.id=null;ui.shelfChapter=null;ui.tool='select';return render()
   case 'shelf':cancelPlace();ui.palette=v;return shelf()
   case 'shelfChapter':cancelPlace();ui.shelfChapter=(ui.shelfChapter+1)%chapters().length;return shelf()
   case 'place':
     if(put?.key===v){cancelPlace();return}
     put=palette().find(t=>t.key===v);ui.tool='select';bar();shelf()
     $('placement').hidden=false;$('placement').innerHTML='点击放置 '+esc(put.label)+btn('cancel','close','','取消放置')
     return
   case 'cancel':cancelPlace();ui.tool='select';bar();return
   case 'snap':ui.snap=!ui.snap;return bar()
   case 'tool':
     cancelPlace()
     if(v==='nodes'&&ui.level===0){
       ui.tool='select';bar();map.draw();toast('教学直道的起终点固定，拖动两侧货箱并调整宽高即可改变通路。');return
     }
     ui.tool=v===ui.tool?'select':v
     if(ui.tool==='nodes'){
       ui.id=layout.nodes.find(t=>!t.locked)?.id
       inspector()
     }
     bar();map.draw();return
   case 'fit':return map.fit()
   case 'rotate':return map.rotate()
   case 'in':return map.zoom(1.25)
   case 'out':return map.zoom(.8)
   case 'hide':document.querySelector('[data-act="hide:'+v+'"]').classList.toggle('off',map.hide(v));return
   case 'focus':map.center(p);return
   case 'unselect':ui.id=null;ui.tool='select';cancelPlace();bar();inspector();$('inspector').scrollTop=0;map.draw();return
   case 'delete':return remove()
   case 'copy':return duplicate()
   case 'resetPoint':
     return mapEdit(d=>{if(d[isNode(p)?'nodes':'objects'])delete d[isNode(p)?'nodes':'objects'][p.id]},p.id)
   case 'resetMap':
     return showDialog('还原本关','<p>将 '+esc(layout.name)+' 的水道和布点恢复为初始设计，仅修改草稿。可通过撤销找回。</p>',btn('close','','取消')+btn('clearMap','restore','确认还原','','primary'))
   case 'clearMap':{
     const next=clone(draft);if(next.maps)delete next.maps[ui.level]
     edit(clean(next));ui.id=null;close();return render()
   }
   case 'warnings':return showDialog('布点提示',warnHTML(layout.warnings),btn('close','','继续编辑','','primary'))
   case 'objects':return objects()
   case 'viewRelic':{
     const f=ui.tab==='地图'?relicField(p):inputs()[0]
     if(f?.icon!=='relic')return
     return showDialog(f.entity+' · '+stageName(f.level)+' '+state.stages[f.level].name,
       '<div class="picture">'+img(avatar(f),f.entity)+'</div>','','relicZoom')
   }
   case 'find':close();ui.id=v;ui.tool='select';bar();inspector();map.center(currentObject());return
   case 'toEnemy':ui.entity['敌人']=state.units[p.type][0];return act('tab:敌人')
   case 'resetField':{
     const f=state.fields[+v];setValue(f,f.value);form(true);rail();return
   }
   case 'resetEntity':{
     const next=clone(draft)
     for(const f of inputs())if(next[f.area])delete next[f.area][f.key]
     edit(clean(next));form(true);rail();return
   }
   case 'undo':return restoreHistory(true)
   case 'redo':return restoreHistory(false)
   case 'save':await flush();toast('已保存到本机草稿');return
   case 'snapshot':return snapshot()
   case 'applySnapshot':return saveSnapshot()
   case 'history':return versions()
   case 'load':return versionAction(v)
   case 'applyLoad':edit((await api('version',{id:v})).data);close();return render(false)
   case 'preview':return preview()
   case 'close':return close()
   case 'export':return download()
   case 'import':return $('import').click()
   case 'help':return help()
 }
}
function fail(e){
 if($('dialog').open){
   const body=$('dialog').querySelector('.dialogBody')
   if(body){body.querySelector('.error')?.remove();body.insertAdjacentHTML('afterbegin','<p class="notice error">'+esc(e.message)+'</p>');body.scrollTop=0;return}
 }
 toast(e.message,true)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(b.dataset.lab){lab.action(b.dataset.lab).catch(fail);return}
 if(b.dataset.entity){
   ui.entity[ui.tab]=b.dataset.entity;rail();bar();form();return
 }
 const op=b.dataset.act||(b.dataset.asset?'place:'+b.dataset.asset:null)
 if(op)act(op).catch(fail)
})
document.addEventListener('change',async e=>{
 const el=e.target
 if(el.id==='import'){
   try{
     if(!el.files.length)return
     const data=JSON.parse(await el.files[0].text())
     await api('check',{data});edit(data);close();await render();toast('已导入草稿，可以撤销。')
   }catch(err){fail(err)}
   return
 }
 if(el.matches('[data-rule],[data-balance],[data-entry]')){try{await routes.change(el)}catch(err){fail(err)}return}
 if(el.dataset.point){
   const p=currentObject(),k=el.dataset.point,v=['kind','trigger'].includes(k)?el.value:+el.value
   if(!p||el.value===''&&k!=='trigger'){inspector();return}
   const changes={[k]:v}
   if(k==='type'&&v!==5)changes.schoolSize=undefined
   if(k==='type'&&specialFoe(v))changes.gun=-1
   if(k==='gun'&&v<0||k==='kind'||k==='type'&&specialFoe(v))changes.fixedGun=undefined
   if(k==='kind')changes.gun=v==='tank'?0:1
   changePoint(p,changes)
 }
 if(el.dataset.field||el.dataset.range){
   const b=document.querySelector('.entity.active')
   if(b){
     const changed=inputs().some(f=>fieldValue(f)!==fieldValue(f,state.live))||ui.tab==='武器'&&lab.changed(inputs()[0].typeId)
     if(changed&&!b.querySelector('.dot'))b.insertAdjacentHTML('beforeend','<i class="dot push"></i>')
     if(!changed)b.querySelector('.dot')?.remove()
   }
 }
})
document.addEventListener('focusin',e=>{
 const i=e.target.dataset?.field??e.target.dataset?.range
 if(i!=null){ui.focus=state.fields[i];renderReadout()}
})
document.addEventListener('focusout',()=>{editKey=''})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='filter'){ui.filter=el.value;filter();return}
 const i=el.dataset.field??el.dataset.range
 if(i==null)return
 const f=state.fields[i],n=f.area==='stats',v=n&&el.value!==''?Number(el.value):el.value
 if(el.dataset.range)$('f'+i).value=v
 else if(n)document.querySelector('[data-range="'+i+'"]').value=v
 ui.focus=f;setValue(f,v,f.key);renderReadout()
})
document.addEventListener('keydown',e=>{
 if($('dialog').open)return
 const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 if(ctrl&&key==='s'){e.preventDefault();act('save').catch(fail);return}
 if(e.target.closest('input,textarea,select'))return
 if(ctrl&&['z','y'].includes(key)){
   e.preventDefault();act(key==='y'||e.shiftKey?'redo':'undo').catch(fail);return
 }
 if(ui.tab!=='地图')return
 if(ctrl&&key==='d'){e.preventDefault();duplicate();return}
 if(ctrl||e.altKey)return
 const action={escape:put||ui.tool==='zone'?'cancel':'unselect',v:'tool:select',h:'tool:hand',n:'tool:nodes',delete:'delete',f:'fit'}[key]
 if(action){e.preventDefault();act(action).catch(fail);return}
 const dir={arrowdown:[0,1],arrowup:[0,-1],arrowleft:[-1,0],arrowright:[1,0]}[key],p=currentObject()
 if(dir&&p&&!p.locked){e.preventDefault();const step=e.shiftKey||ui.snap?10:1
   const delta=map.delta(dir[0]*step,dir[1]*step)
   changePoint(p,{x:p.x+delta.x,y:p.y+delta.y})}
})
async function init(){
 state=await api('state')
 completeStageMeta(state)
 // 素材所属章节取自小怪首次出现的关卡，各章可以有不同数量的敌人。
 state.enemyChapters=new Map(state.fields.filter(f=>/^book\.enemy\.\d+\.tip$/.test(f.key))
   .map(f=>[f.typeId,state.stages[f.level]?.chapterId??state.stages[0].chapterId]))
 draft=state.draft
 const query=new URLSearchParams(location.search),stage=state.stages.find(s=>stageName(s.level)===query.get('stage'))
 if(stage&&/^[1-9]\d{5}$/.test(query.get('seed'))){
   ui.level=stage.level
   ui.seed=+query.get('seed');ui.generated=true;ui.id=null
 }
 if(worldLink.test(location.hash))ui.tab='世界地图'
 else if(encounterLinks.includes(location.hash)){
   ui.tab='初遇';ui.introPage=location.hash.slice(1)
 }else if(weaponLinks.includes(location.hash)){
   ui.tab='武器';ui.weaponPage=location.hash.slice(1)
 }
 $('history').innerHTML=icon('history')+'版本记录'
 $('legend').innerHTML=[['main','主路','#57ded2'],['spur','支路','#9d99fc'],['cut','捷径','#ecb85d']].map(([k,t,color])=>btn('hide:'+k,'','<i style="color:'+color+'"></i>'+t,'显示或隐藏'+t)).join('')+
 btn('hide:enemy','enemy','','显示或隐藏敌人')+btn('hide:item','layer','','显示或隐藏道具与机关')
 $('zoom').innerHTML=btn('out','minus','','缩小')+'<b id="pct">100%</b>'+btn('in','plus','','放大')+'<i class="divider"></i>'+btn('fit','fit','','全图 F')+btn('rotate','rotate','','旋转视图')
 $('coords').textContent='X 0  ·  Y 0'
 await render()
 window.addEventListener('hashchange',()=>{
   if(worldLink.test(location.hash))return (ui.tab==='世界地图'?render():act('tab:世界地图')).catch(fail)
   if(encounterLinks.includes(location.hash))return openEncounter(location.hash.slice(1))
   if(!weaponLinks.includes(location.hash))return
   ui.weaponPage=location.hash.slice(1)
   if(ui.tab==='武器')render().catch(fail)
   else act('tab:武器').catch(fail)
 })
}
init().catch(e=>{console.error(e);$('rail').innerHTML='<div class="pad bad">'+esc(e.message)+'</div>';fail(e)})
