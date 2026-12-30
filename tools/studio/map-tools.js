// 只把规则写入本机草稿。种子、批量体检和预览物件属于本次工作视图。
const dice=()=>100000+Math.floor(Math.random()*900000)
const cycle=(seed,i)=>100000+(seed-100000+i)%900000
const id=()=>'zone-'+crypto.randomUUID().slice(0,8)
const amount=(n,a,b)=>Math.min(b,Math.max(a,Math.round(n)))
const supplies={tank:'氧气瓶',gun:'增益宝箱',barrel:'炸药桶'}
const tally=m=>{
 const list=m.objects.filter(o=>o.kind==='enemy'),fish=list.filter(o=>o.type===5)
 return {enemies:list.length,fish:fish.length,schools:new Set(fish.map(o=>o.schoolId).filter(i=>i!=null)).size,
   tanks:m.objects.filter(o=>o.kind==='tank').length,guns:m.objects.filter(o=>o.kind==='gun').length}
}
export function createMapTools({ui,$,api,esc,icon,btn,field,opt,get,showDialog,close,toast,load,bar,map,changePoint,mapEdit,
 currentObject,cancelPlace,mapImage,pointNumber,inspector,rail}){
 ui.seed=dice()
 ui.generated=false
 const okSeed=()=>{const n=$('routeSeed').value.trim()
   if(!/^[1-9]\d{5}$/.test(n))throw Error('请输入 100000 至 999999 的六位种子')
   return +n
 }
 const settings=()=>get().draft.maps?.[ui.level]||{}
 const select=(attr,options)=>'<select '+attr+'>'+options+'</select>'
 const number=(attr,n,min,max,hint='')=>'<input type="number" step="1" '+attr+' min="'+min+'" max="'+max+'" value="'+(n??'')+'" placeholder="'+hint+'">'
 const toggle=(attr,name,on)=>'<label class="routeToggle"><span>'+name+'</span><input type="checkbox" '+attr+(on?' checked':'')+'></label>'
 const size=(attr,n)=>field('每群条数',select(attr,opt('','随机 5–8 条',n??'')+[5,6,7,8].map(k=>opt(k,k+' 条',n)).join('')))
 const small=(v,text,extra='')=>btn('route:'+v,'',text,'','quiet '+extra)
 const head=(name,i='sliders')=>'<div class="heading">'+icon(i)+name+'<span class="push">'+btn('unselect','close','','取消选择')+'</span></div>'
 const namedGun=k=>get().state.weapons[get().layout.guns[k]]
 function toolbar(){
   const view=ui.generated
   $('routeBar').innerHTML='<div class="routeModes">'+small('template','编辑模板',view?'':'on')+
    small('generate','种子预览',view?'on':'')+'</div><div class="routeNumber"><label for="routeSeed">种子</label>'+
    '<input id="routeSeed" inputmode="numeric" maxlength="6" value="'+ui.seed+'" aria-label="六位地图种子" title="输入种子，按回车预览">'+
    btn('route:generate','right','','按此种子生成预览')+'</div>'+btn('route:roll','rotate','换一张','随机生成一张新航线','quiet')+
    '<span class="push"></span>'+btn('route:compare','grid','四图对比','并排查看四个连续种子','quiet')+btn('route:audit','check','批量体检','检查本关最多 100 个种子','quiet')
   $('routeSeed').onchange=e=>{if(!ui.generated&&/^[1-9]\d{5}$/.test(e.target.value))ui.seed=+e.target.value}
   $('routeSeed').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('routeBar').querySelector('.routeNumber button').click()}}
 }
 function bind(m){
   m.areas=m.seed?[]:Object.entries(settings().zones||{}).map(([id,z],i)=>({...z,id,kind:'zone',name:'布防区 '+(i+1),canDelete:true}))
 }
 function shelf(){
   const {layout:m}=get(),v=tally(m)
   $('shelf').innerHTML='<div class="routeMetrics">'+[['航程',Math.round(m.length)+' px'],['敌人',v.enemies],['雪鳞鱼',v.fish+' 条 / '+v.schools+' 群'],['氧气瓶',v.tanks],['增益宝箱',v.guns]].map(([n,k])=>'<div><small>'+n+'</small><b>'+k+'</b></div>').join('')+
    '<span class="push"></span>'+btn('route:template','map','编辑模板','','')+'</div>'
 }
 function generationSettings(){
   const v=settings().balance||{},zones=get().layout.areas
   const flags=ui.level===0?'<p class="fine">1-1 首次教学沿用直道。普通重玩由种子重建弯道和墙体，按里程投放物件。</p>':
     toggle('data-balance="oxygen"','自动调节主路氧气瓶',v.oxygen!==false)+toggle('data-balance="flank"','自动增派侧翼敌人',v.flank!==false)+
     '<p class="fine">沿用本关的自动补给与增援规则。手动放置的氧气瓶会保留，关闭开关仅影响这一关。</p>'
   return '<div class="section routeFields"><h4>随机生成设置</h4>'+flags+
    '<p class="fine">在模板上设置敌人、补给和布防区。换种子只会改变预览，不会写入草稿。</p>'+
     btn('route:generate','play','查看生成结果','','routeWide')+'</div><div class="section routeFields"><h4>布防区 · '+zones.length+'</h4>'+
     zones.map(z=>btn('route:locate-'+z.id,'map',z.name+'　'+z.entries.length+' 条规则','','routeWide')).join('')+
     btn('route:zone','grid','框选布防','','routeWide')+'</div>'
 }
 function rules(p){
   const v=settings().objects?.[p.id]||{},gun=p.kind==='enemy'&&p.gun>=0
   if(p.locked||p.fixedKind||!['enemy','barrel','tank','gun'].includes(p.kind))return ''
   const random=p.canRoll
   const label=p.kind==='gun'?155:p.kind==='tank'?93:0
   return '<div class="section routeFields"><h4>随机航线</h4>'+
    (random?'<div class="pair">'+field('出现概率 %',number('data-rule="chance"',v.chance,0,100,'100'))+field('沿路浮动 ±px',number('data-rule="spread"',v.spread,0,500,String(label)))+'</div>':
    '<p class="fine">关联机关或守卫，保留固定触发条件。</p>')+
    (gun?toggle('data-rule="fixedGun"','锁定当前武器槽',v.fixedGun)+'<p class="fine">'+
      (v.fixedGun?'该敌人固定使用对应枪位的武器。':'未锁定时，按本局配装随机选择武器。')+'</p>':'')+
    (p.type===5?size('data-rule="schoolSize"',v.schoolSize)+'<p class="fine">相邻默认鱼点会合群。指定条数后，此点单独成群。持枪只作用于带队鱼。</p>':'')+
    (random?'<p class="fine">浮动填 0 保持相对位置，清空恢复默认。换图时跟随水道变形，遇障碍会避让。</p>':'')+'</div>'
 }
 function zoneForm(p){
   const rows=p.entries.map((r,j)=>{
     const attr=k=>'data-entry="'+k+'" data-row="'+j+'"'
     const choices=get().state.units.map(([name],i)=>opt('e'+i,name+(i===5?' · 群':'') ,r.type!=null?'e'+r.type:'')).join('')+
       Object.entries(supplies).map(([k,n])=>opt(k,n,r.kind)).join('')
     const fish=r.type===5,unit=fish?'群':'个',max=fish?4:20
     return '<div class="spawnRule"><div class="flex">'+select(attr('kind')+' aria-label="生成内容"',choices)+
       (p.entries.length>1?btn('route:drop-'+j,'trash','','移除此规则'):'')+'</div><div class="pair">'+
       field('最少（'+unit+'）',number(attr('min'),r.min,0,max))+field('最多（'+unit+'）',number(attr('max'),r.max,1,max))+'</div>'+
       (fish?size(attr('schoolSize'),r.schoolSize):'')+
       (r.kind==='enemy'&&r.type!==6&&r.type<10?field((fish?'带队鱼':'敌人')+'持枪概率 %',number(attr('armed'),r.armed??0,0,100)):'')+
       (r.kind==='gun'?'<p class="fine">射击后随机掉落一种增益或氧气。</p>':'')+'</div>'
   }).join('')
   return head(p.name,'map')+'<div class="section routeFields"><div class="pair">'+pointNumber(p,'x','中心 X')+pointNumber(p,'y','中心 Y')+'</div>'+
     '<div class="pair">'+pointNumber(p,'w','宽度')+pointNumber(p,'h','高度')+'</div>'+field('整区出现概率 %',number('data-point="chance"',p.chance??100,0,100))+
     '<p class="fine">框内只在可用水域取点，随航道一起变化。位置不足时会少放，并在预览和体检中提示。</p></div>'+
     '<div class="section routeFields"><h4>生成内容</h4>'+rows+(p.entries.length<12?btn('route:add','plus','添加规则','','routeWide'):'')+
     btn('route:generate','play','查看生成结果','','primary routeWide')+'<div class="bottomActions">'+btn('copy','copy','复制','','')+
     btn('delete','trash','删除','','danger')+'</div></div>'
 }
 function generated(p){
   const {layout:m}=get(),v=tally(m),group=p?.schoolId==null?null:m.objects.filter(t=>t.schoolId===p.schoolId)
   const origin=p?.areaId||p?.templateId
   const describe=!p?'点物件查看来源，选中后可以从附近试跑。未选中时从起点开始。':p.areaId?'来自布防区':p.templateId?'来自模板 · '+p.templateId:'由航线规则自动生成'
   return head('种子预览','map')+'<div class="pad"><div class="row"><h2># '+m.seed+'</h2><span class="routeBadge">只读</span></div>'+
    '<p class="fine">'+esc(describe)+'</p></div>'+(p?'<div class="section routeFields">'+
     (p.name?'<div class="picture"><img src="'+mapImage(p)+'" alt=""></div>':'')+
     '<div class="row"><h2>'+esc(p.name||'水道节点')+'</h2>'+btn('focus','fit','','放大定位')+'</div>'+
     '<div class="row fine">X '+Math.round(p.x)+'　Y '+Math.round(p.y)+(p.hp?'　生命 '+p.hp:'')+'</div>'+
     (group?'<p class="aqua">同群共 '+group.length+' 条　持枪 '+group.filter(t=>t.gun>=0).length+' 条</p>':'')+
     (p.kind==='enemy'&&p.gun>=0?'<p class="fine">武器 · '+esc(namedGun(p.gun))+'</p>':'')+
     (origin?btn('route:source','map','回模板调整','','routeWide'):'')+'</div>':'')+
     '<div class="section routeFields"><h4>航线概况</h4>'+
     [['敌人总数',v.enemies],['雪鳞鱼群',v.schools+' 群'],['补给点',v.guns+v.tanks],['剧情事件',m.event?.name||'—']].map(([k,n])=>'<div class="row fine">'+k+'<b>'+n+'</b></div>').join('')+
     (m.warnings.length?btn('warnings','alert',m.warnings.length+' 处提示','','link amber'):'')+btn('preview','play',p?'从附近试跑':'从起点试跑','','primary routeWide')+
     '<p class="fine">预览包含隐藏补给，武器按默认配装展示。记下种子，在相同草稿下可以复现航线。</p></div>'
 }
 function card(m){
   const pts=Object.fromEntries(m.nodes.map(n=>[n.id,n]))
   const bounds=k=>[Math.min(...m.nodes.map(n=>n[k])),Math.max(...m.nodes.map(n=>n[k]))]
   const [x,r]=bounds('x'),[y,b]=bounds('y'),v=tally(m),w=r-x+380,h=b-y+380
   const size=Math.max(w/310,h/128)
   const pill=(o,col,r=3)=>'<circle cx="'+o.x+'" cy="'+o.y+'" r="'+(r*size)+'" fill="'+col+'" stroke="#0b1924" stroke-width="'+size+'"/>'
   const found=new Set()
   const svg='<svg width="100%" height="144" viewBox="'+[x-190,y-190,w,h].join(' ')+'" aria-hidden="true">'+
    m.edges.map(e=>'<line x1="'+pts[e.a].x+'" x2="'+pts[e.b].x+'" y1="'+pts[e.a].y+'" y2="'+pts[e.b].y+'" stroke="'+({spur:'#a4a1fb',main:'#46c0b5',cut:'#d6a059'})[e.kind]+'" stroke-width="'+Math.max(e.r*1.55,size*4)+'" stroke-linecap="round"/>').join('')+
    m.objects.map(o=>{
      if(o.schoolId!=null&&!found.has(o.schoolId)){found.add(o.schoolId);return pill(o,'#ffe97d',4)}
      if(o.kind==='tank'&&!o.hidden)return pill(o,'#97faff')
      return ''
    }).join('')+pill(m.start,'white',5)+pill(m.goal,'#ff946e',5)+'</svg>'
   return '<button class="routeCard" data-act="route:open-'+m.seed+'"><span class="row"><b># '+m.seed+'</b><small class="'+(m.warnings.length?'amber':'aqua')+'">'+
    (m.warnings.length?m.warnings.length+' 处提示':'打开航线 ›')+'</small></span>'+svg+
    '<small>主路 '+Math.round(m.length)+' px　敌人 '+v.enemies+'　鱼群 '+v.schools+'　氧气瓶 '+v.tanks+'</small></button>'
 }
 async function compare(seed){
   showDialog('四图对比','<p id="routeLoading">正在生成四条航线…</p>')
   const target=$('routeLoading'),{draft}=get()
   const charts=await Promise.all([0,1,2,3].map(i=>api('map',{level:ui.level,layout:settings(),stats:draft.stats,seed:cycle(seed,i)})))
   if(!target.isConnected)return
   showDialog('四图对比 · '+charts[0].name,'<div class="routeKey"><span>白 · 起点</span><span>橙 · 终点</span><span>黄 · 鱼群</span><span>蓝 · 明示氧气瓶</span></div>'+
    '<div class="routeGrid">'+charts.map(card).join('')+'</div>',btn('route:more-'+cycle(seed,4),'rotate','再看四张','','')+btn('close','','关闭'),'routeDialog')
 }
 async function audit(seed,count){
   showDialog('批量体检','<p id="routeLoading">正在检查 '+count+' 个种子…</p>')
   const target=$('routeLoading')
   const r=await api('audit',{level:ui.level,seed,count,data:get().draft})
   if(!target.isConnected)return
   const weight={ok:2,warning:1,error:0},labels={ok:'通过',warning:'留意',error:'异常'}
   const list=r.rows.sort((a,b)=>weight[a.status]-weight[b.status]).map(t=>{
     const more=[...t.errors,...t.warnings].join(' · ')
     return '<button class="auditItem" data-act="route:open-'+t.seed+'"><b># '+t.seed+'</b><span class="audit-'+t.status+'">'+labels[t.status]+
      '</span><span>'+t.enemies+'</span><span>'+t.schools+'</span><span>'+t.tanks+'</span><span>'+Math.round(t.maxGap)+' px</span>'+icon('right')+
      (more?'<small>'+esc(more)+'</small>':'')+'</button>'
   }).join('')
   showDialog('批量体检 · '+get().layout.name,'<div class="routeKey"><b>共 '+r.count+' 张</b><b class="aqua">'+r.passed+' 通过</b><b class="amber">'+r.warnings+' 留意</b><b class="audit-error">'+r.errors+' 异常</b></div>'+
     '<p class="fine">异常优先，点击任意一行复现。补给间距按主路可见氧气瓶计算，包含起终点。静态检查按可冲刺破网处理，未模拟战斗耗氧。</p>'+
     '<div class="auditTitle"><span>种子</span><span>状态</span><span>敌人</span><span>鱼群</span><span>氧气瓶</span><span>最大间距</span></div>'+list,
     btn('route:batch-'+cycle(seed,count)+'-'+count,'rotate','下一批 '+count+' 张','','')+btn('close','','关闭'),'routeDialog')
 }
 async function switchView(generated,seed,focus){
   const old={id:ui.id,seed:ui.seed,generated:ui.generated}
   if($('dialog').open)close()
   cancelPlace()
   Object.assign(ui,{generated,seed,id:focus||null,tool:'select'})
   try{
     await load(true)
     $('inspector').scrollTop=0
     if(focus&&currentObject())map.center(currentObject())
   }catch(e){Object.assign(ui,old);throw e}
   finally{bar();rail()}
 }
 function zone(start,end,copy){
   if(ui.generated)return
   const key=id(),click=start.x===end.x&&start.y===end.y
   const z=copy?{...copy,x:copy.x+42,y:copy.y+42}:{
    x:Math.round((start.x+end.x)/2),y:Math.round((start.y+end.y)/2),
    w:click?420:amount(Math.abs(end.x-start.x),80,5000),h:click?420:amount(Math.abs(end.y-start.y),80,5000),chance:100,
    entries:[{kind:'enemy',type:ui.level<5?0:ui.level<10?5:ui.level<15?10:11,min:1,max:1}]}
   cancelPlace();ui.tool='select';bar()
   return mapEdit(d=>{(d.zones??={})[key]=z},key)
 }
 async function action(code){
   const [a,v,n]=code.split('-'),p=currentObject()
   if(a==='open')return switchView(true,+v)
   if(a==='source')return switchView(false,ui.seed,p?.areaId||p?.templateId)
   if(a==='generate'||a==='roll'||a==='template'){
     const seed=a==='roll'?cycle(ui.seed,1+Math.floor(Math.random()*899999)):a==='template'?ui.seed:okSeed()
     return switchView(a!=='template',seed)
   }
   if(a==='compare'||a==='more')return compare(v?+v:okSeed())
   if(a==='batch')return audit(+v,+n)
   if(a==='audit'){
     const seed=okSeed()
     return showDialog('批量体检 · '+get().layout.name,'<p>从种子 <b class="aqua"># '+seed+'</b> 开始，连续生成本关的多张地图，检查通行、剧情、鱼群、布点和主路补给间距。</p>'+
       '<p class="fine">不会修改草稿。可在结果中点击种子查看对应的地图。</p>',
       [10,30,100].map(n=>btn('route:batch-'+seed+'-'+n,'','检查 '+n+' 张','',n===100?'primary':'')).join(''))
   }
   if(ui.generated)return
   if(a==='zone'){
     const drawing=ui.tool==='zone'
     cancelPlace()
     ui.tool=drawing?'select':'zone'
     if(ui.tool==='zone'){
       $('placement').hidden=false
       $('placement').innerHTML='拖拽框选水域 · 单击可放置默认区域'+btn('cancel','close','','取消框选')
     }
     bar();map.draw();return
   }
   if(a==='locate'){
     ui.id=code.slice(7);ui.tool='select';cancelPlace();bar();inspector();map.center(currentObject());return
   }
   if(p?.kind==='zone'&&(a==='add'||a==='drop')){
     await mapEdit(d=>{
       const rows=d.zones[p.id].entries
       if(a==='add')rows.push({kind:'tank',min:1,max:1})
       else rows.splice(+v,1)
     },p.id)
     if(a==='add')$('inspector').scrollTop=$('inspector').scrollHeight
   }
 }
 function change(el){
   if(ui.generated||ui.tab!=='地图')return
   const {balance,rule,entry,row}=el.dataset,p=currentObject()
   if(balance)return mapEdit(d=>{
     if(el.checked){if(d.balance)delete d.balance[balance]}
     else (d.balance??={})[balance]=false
   },ui.id)
   if(!p||p.locked)return
   if(rule)return changePoint(p,{[rule]:el.type==='checkbox'?el.checked||undefined:el.value===''?undefined:+el.value})
   if(entry&&p.kind==='zone')return mapEdit(d=>{
     const rows=d.zones[p.id].entries,r=rows[+row]
     if(entry==='kind'){
       const k=el.value,fish=k==='e5',max=Math.min(r.max,fish?4:20)
       rows[+row]={...(k.startsWith('e')?{kind:'enemy',type:+k.slice(1)}:{kind:k}),min:Math.min(r.min,max),max}
     }else if(!el.value&&['gun','schoolSize','armed'].includes(entry))delete r[entry]
     else{
       r[entry]=+el.value
       if(entry==='min'&&r.min>r.max)r.max=r.min
       if(entry==='max'&&r.max<r.min)r.min=r.max
     }
   },p.id)
 }
 return {toolbar,bind,shelf,generationSettings,rules,zoneForm,generated,zone,action,change}
}

/* 世界地图 */
export function createWorld(root,esc,toStage){
 let model,current='',mode='',chosen=null,basin=''
 const chart=id=>model.charts.find(c=>c.id===id)
 const here=p=>model.stages.filter(t=>t.place===p.name)
 const sheet=id=>model.places.filter(p=>p.sheet===id)
 const order=id=>model.orders.find(o=>o.id===chart(id).chapter)
 const ink=id=>order(id)?.ink||'#83e6d5'
 const water=i=>model.bands[i]
 const depths=i=>water(i).min.toLocaleString('en-US')+(water(i+1)?'–'+water(i+1).min.toLocaleString('en-US')+' 米':' 米以下')
 const excess=p=>[...new Set(here(p).flatMap(t=>t.pool).filter(u=>!p.roster.includes(u)))]
 const face=(type,id='')=>`<img alt="" src="/art/${type}${id}.png">`
 const boss=t=>`<div class="at-boss">${face('boss',t.level)}<strong>${esc(t.boss)}</strong></div>`
 function matches(p){
   const id=+mode.slice(1)
   switch(mode[0]){
     case 'b':return p.band===id
     case 'e':return p.roster.includes(id)||excess(p).includes(id)
     case 's':return here(p).some(t=>t.level===id)
     case 'f':return model.places[id]===p
     case 'n':return !p.chapter
     default:return true
   }
 }
 function selectors(){
   const option=(key,name)=>`<option value="${key}" ${key===mode?'selected':''}>${esc(name)}</option>`
   const groups=[
     ['普通敌人',model.units.map((n,i)=>option('e'+i,n))],
     ['首领',model.stages.filter(t=>t.boss&&t.place).map(t=>option('s'+t.level,t.boss))],
     ['构想中的敌人',model.places.map((p,i)=>p.concept?option('f'+i,p.concept.name):'')]
   ]
   return `<select id="at-depth" aria-label="按水深查找海域"><option value="">按水深查海域</option>${model.bands.map((b,i)=>option('b'+i,b.name+' · '+depths(i))).join('')}</select>
   <select id="at-species" aria-label="按敌人查找海区"><option value="">按敌人查海区</option>${groups.map(([k,v])=>`<optgroup label="${k}">${v.join('')}</optgroup>`).join('')}</select>`
 }
 // current 是地点，basin 是它的上级海域。两者为空时显示世界海面。
 const ocean=id=>model.seas.find(a=>a.id===id)
 const parent=id=>model.seas.find(a=>a.sites.some(p=>p.id===id))
 const meters=n=>n.toLocaleString('en-US')+' 米'
 const point=([x,y])=>`left:${x}%;top:${y}%`
 const compass='<svg aria-hidden="true" viewBox="0 0 28 28" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="14" cy="14" r="11"/><path d="M14 0v5m0 18v5M0 14h5m18 0h5M21 7l-4 10-10 4 4-10Z"/><path d="m21 7-4 10-6-6Z" fill="currentColor"/></svg>'
 function toolbar(a,c){
   const crumb=(name,attr)=>attr?`<button ${attr}>${name}</button><span>›</span>`:`<h2>${name}</h2>`
   const art=`<button data-art><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 8V2h6m4 0h6v6M2 12v6h6m4 0h6v-6"/></svg>看原画</button>`
   return `<div class="at-title">${compass}${crumb('世界总图',a&&'data-world-home')}${a?crumb(a.name,c&&'data-parent-sea'):''}${c?crumb(c.name):''}
     <small>${c?c.range:a?'纵向剖面':'海面俯视'}</small></div>${a?selectors():''}${art}`
 }
 function surface(){
   // 整片海域都能点。文字独立于区域边界，也可用键盘操作。
   const boundaries=model.seas.map(a=>`<path data-zone="${a.id}" d="M${a.zone.join(' L')} Z"/>`).join('')
   return `<svg class="at-waters" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${boundaries}</svg>
     ${model.seas.map(a=>`<button class="at-seaname" style="${point(a.nameAt)}" data-sea="${a.id}" aria-label="查看${a.name}纵向剖面">${a.name}<small>最深 ${meters(a.maxDepth)}</small></button>`).join('')}
     <div class="at-north" aria-hidden="true">北<svg viewBox="0 0 30 40"><path d="M15 2 27 36 15 29 3 36Z" fill="#123453" stroke="#fff9df"/><path d="M15 2 15 29 3 36Z" fill="#fff9df"/></svg></div>`
 }
 function profile(a){
   const sites=a.sites.map(p=>({...p,c:chart(p.id),off:!sheet(p.id).some(matches)}))
   return `<svg class="at-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" aria-hidden="true">${sites.map(p=>{
     // 引线只到定位圈边缘，保留地标本身的轮廓。
     const [x,y]=p.mark,dx=p.label[0]-x,dy=p.label[1]-y
     const scale=1.22/Math.hypot(dx,dy*2/3)
     const d=`M${x+scale*dx} ${y+scale*dy} L${p.label}`
     return `<g opacity="${p.off ? .18 : 1}"><path d="${d}" stroke="#051c38" stroke-width="3"/><path d="${d}" stroke="${ink(p.id)}" stroke-width="1.3"/></g>`
   }).join('')}</svg>`+sites.map(p=>`<button class="at-locator ${p.off?'at-off':''}" data-sheet="${p.id}" style="${point(p.label)};--ink:${ink(p.id)}">
     <span>${p.c.name}</span><i style="left:calc(50% + ${p.mark[0]-p.label[0]}cqw);top:calc(50% + ${(p.mark[1]-p.label[1])*2/3}cqw)" aria-hidden="true"></i></button>`).join('')
 }
 function surfacePanel(){
   return `<div class="at-index"><h2>海域一览</h2><p>点海面看剖面，再点地名看详图。</p>
     <div class="at-colhead"><span>海域</span>最深处</div>
     ${model.seas.map(a=>`<button data-sea="${a.id}" class="at-entry"><strong>${a.name}</strong><small>${meters(a.maxDepth)}</small>›</button>`).join('')}
     <h4>水深图例</h4>
     <div class="at-scale">${model.bands.map((b,i)=>`<div><i></i>${b.name}<small>${depths(i)}</small></div>`).join('')}</div>
     <p class="at-footnote">颜色越深，海水越深。各海域最深处为暂定值。</p></div>`
 }
 function profilePanel(a){
   const row=({id})=>`<button data-destination="${id}" class="at-entry" style="--ink:${ink(id)}">
      <strong>${chart(id).name}</strong><small>${order(id)?.label||'待勘探'}</small>›</button>`
   return `<div class="at-index"><span class="at-kicker">纵向剖面　·　最深 ${meters(a.maxDepth)}</span><h2>${a.name}</h2>
      <p>${a.note}</p><h4>地点 <small>点选查看详图</small></h4>${a.sites.map(row).join('')}
      ${a.id==='qingyu'?'<p class="at-footnote">第一至三章的邮路都在这片海域。第四章在此预留，地点待定。</p>':''}
      <button class="at-link" data-world-home>‹ 返回世界总图</button></div>`
 }
 const markerKey=el=>el?.dataset.zone||el?.dataset.sea||el?.dataset.sheet||el?.dataset.destination
 const marker='[data-sea],[data-zone],[data-sheet],[data-destination]'
 function highlight(e){
   const item=e.target.closest(marker)
   if(!item||item===e.relatedTarget?.closest?.(marker))return
   const id=e.type==='pointerout'||e.type==='focusout'?'':markerKey(item)
   for(const el of root.querySelectorAll(marker))el.classList.toggle('at-hovered',id===markerKey(el))
 }
 for(const event of ['pointerover','pointerout','focusin','focusout'])root.addEventListener(event,highlight)
 function seal(p){
   const n=sheet(p.sheet).filter(r=>r.chapter).indexOf(p)+1
   return `<b class="at-seal">${n||'◇'}</b>`
 }
 // 同一张图上只画当地的路线，曲线依地貌绕开建筑、潜艇和主角。
 function route(places){
   const points=places.filter(p=>p.chapter)
   if(points.length<2)return ''
   const curve={
     harbor:[[23,21],[6,49],[48,60],[83,46]],
     trench:[[57,5],[47,32],[37,64],[42,76]],
     kiln:[[29,53],[62,22]]
   }[current]||[]
   const legs=points.slice(1).map((p,i)=>{
     const a=points[i],[x,y]=curve[i]||[(a.x+p.x)/2,(a.y+p.y)/2]
     const angle=Math.atan2((p.y-a.y)*2,(p.x-a.x)*3)*180/Math.PI
     const midX=(p.x+2*x+a.x)*15/4,midY=(p.y+2*y+a.y)*10/4
     const d=`M${a.x*15} ${a.y*10}Q${x*15} ${y*10} ${p.x*15} ${p.y*10}`
     return `<path d="${d}" stroke="#002337" stroke-width="4.5" opacity=".55"/><path d="${d}" stroke-dasharray="5 6" stroke-width="2.4"/><path d="M-10 -8 9 0-10 8Z" stroke-width="1.4" stroke="#062331" fill="${ink(current)}" transform="translate(${midX} ${midY}) rotate(${angle})"/>`
   }).join('')
   return `<svg viewBox="0 0 1500 1000" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke="${ink(current)}" opacity="${mode&&!chosen?.chapter ? 0.25 : 1}">${legs}</g></svg>`
 }
 // 勘探地点的文字让开画面主体，点插画本身与点标签都能打开记录。
 function landmarkHit(p){
   if(!p.hit)return ''
   const [x,y,w,h]=p.hit
   return `<i aria-hidden="true" class="at-art-hit" style="left:calc(50% + ${x-p.x}cqw);top:calc(50% + ${(y-p.y)*2/3}cqw);width:${w}cqw;height:${h*2/3}cqw"></i>`
 }
 function pins(places){
   return route(places)+(current==='harbor'?'<span class="at-crossing">潜艇横渡海沟</span>':'')+places.map(p=>`<button data-place="${model.places.indexOf(p)}" class="at-pin ${p.chapter?'':'at-next'} ${matches(p)?'':'at-off'}" aria-pressed="${chosen===p}" style="left:${p.x}%;top:${p.y}%;--ink:${p.chapter?ink(p.sheet):'#c2d9ee'}" title="${esc(p.note)}">${landmarkHit(p)}${seal(p)}${p.name}${excess(p).length?'<em>!</em>':''}</button>`).join('')
 }
 function stageRow(t){
   const highlight=mode.startsWith('e')&&t.pool.includes(+mode.slice(1))
   const depth=t.depth===0?'海面':t.depth!=null?(t.tentative?'约 ':'')+t.depth.toLocaleString('en-US')+' 米':''
   return `<button class="at-level ${highlight?'at-match':''}" data-level="${t.level}" title="打开地图编辑器"><b>${esc(t.code)}</b><strong>${esc(t.name)}</strong><small>${depth}</small>›</button>`
 }
 function cards(list,details=false){
   return list.map(p=>`<button class="at-place ${p.chapter?'':'at-next'}" data-place="${model.places.indexOf(p)}" style="--ink:${ink(p.sheet)}">${seal(p)}<strong>${p.name}</strong><small>${esc(details?p.concept?.name:water(p.band).name)}</small>›</button>`).join('')
 }
 const enemies=ids=>`<div class="at-units">${ids.map(i=>`<button data-mode="e${i}" title="查看分布">${face('enemy',i)}${esc(model.units[i])}</button>`).join('')}</div>`
 function trail(p){
   const path=model.trails?.find(row=>row.stops.includes(p.name))
   if(!path)return ''
   const stops=path.stops.map((name,step)=>{
     const i=model.places.findIndex(r=>r.name===name)
     const title=`<b>${step+1}</b>${esc(name)}`
     if(name===p.name)return `<strong aria-current="step">${title}</strong>`
     return `<button data-place="${i}" title="${esc(chart(model.places[i].sheet).name)}">${title}</button>`
   })
   return `<h4>${esc(path.name)}<small>候选邮路</small></h4><p class="at-edge">${esc(path.brief)}</p>
     <div role="group" aria-label="候选邮路" class="at-trail">${stops.join('')}</div>`
 }
 function region(p){
   const rows=here(p),extra=excess(p)
   return `<span class="at-kicker">${p.chapter?'第 '+p.chapter+' 章':'待开发'}　/　${water(p.band).name} · ${depths(p.band)}</span>
    <h2>${p.name}</h2><p>${p.note}</p>${trail(p)}
    ${rows.map(t=>`<div class="at-record">${stageRow(t)}<div class="at-pool">${t.pool.map(u=>`<span class="${p.roster.includes(u)?'':'at-warning'}">${esc(model.units[u])}</span>`).join('、')||'无普通敌人'}</div>${t.boss?boss(t):''}</div>`).join('')}
    ${p.roster.length?`<h4>${p.chapter?'区域敌人':'可复用敌人'}<small>点击查看分布</small></h4>${enemies(p.roster)}`:''}
    ${p.concept?`<h4>新敌人构想</h4><div class="at-idea"><b>${p.concept.name}</b><p>${p.concept.move}</p></div>`:''}
    ${extra.length?`<h4 class="at-warning">草稿新增了设定外的敌人</h4>${enemies(extra)}`:''}`
 }
 function results(){
   const list=model.places.filter(matches),id=+mode.slice(1)
   const locations=model.charts.map(c=>{
     const arr=list.filter(p=>p.sheet===c.id)
     if(!arr.length)return ''
     return `<h4><button class="at-link" data-destination="${c.id}">${c.name} ›</button><small>${esc(order(c.id)?.label||'待勘探')}</small></h4>${cards(arr,mode==='next')}`
   }).join('')
   if(mode==='next')return `<h2>待勘探海区</h2>${locations}`
   if(mode.startsWith('s')){
     const t=model.stages.find(t=>t.level===id)
     return boss(t)+locations+stageRow(t)
   }
   if(mode.startsWith('f')){
     const p=list[0]
     return `<span class="at-kicker">新敌人构想</span><h2>${p.concept.name}</h2><p>${p.concept.move}</p>${locations}`
   }
   if(mode.startsWith('b')){
     const b=water(id)
     return `<span class="at-kicker">${b.en}　/　${depths(id)}</span><h2>${b.name} · ${b.alias}</h2><p>${b.note}</p>${locations}`
   }
   const rows=model.stages.filter(t=>t.pool.includes(id))
   return `<div class="at-profile">${face('enemy',id)}<div><span class="at-kicker">敌人分布</span><h2>${esc(model.units[id])}</h2></div></div>
     ${locations||'暂无设定'}<h4>关卡布防 <small>${rows.length} 关</small></h4>${rows.map(stageRow).join('')||'暂无'}`
 }
 function home(c,places){
   const o=order(c.id),planned=places.filter(p=>!p.chapter)
   const exceptions=places.filter(p=>excess(p).length)
   const orphans=model.stages.filter(t=>!t.place)
   const localBands=[...new Set(places.map(p=>p.band))].sort()
   return `<span class="at-kicker">${o?esc(o.label)+'　/　'+places.flatMap(here).length+' 关':'远海手记　/　待勘探'}</span>
     <h2>${esc(o?.name||c.name)}</h2><p>${esc(o?.brief||c.brief)}</p>
     <div class="at-quick">${localBands.map(i=>`<button data-mode="b${i}">${water(i).name} ›</button>`).join('')}</div>
     ${exceptions.length?'<h4 class="at-warning">布防超出区域设定</h4>'+cards(exceptions):''}
     ${o?'<h4>邮路站点<small>点关卡进入编辑</small></h4>'+places.flatMap(here).map(t=>stageRow(t)+(t.boss?boss(t):'')).join(''):''}
     ${planned.length?'<h4>勘探记录<small>拟定敌人</small></h4>'+cards(planned,true):''}
     <h4>航线之外</h4><p class="at-edge">${c.edge}</p>
     <div class="at-quick">${c.links.map(key=>`<button data-destination="${key}">前往${chart(key).name} ›</button>`).join('')}</div>
     <button class="at-link" data-parent-sea>‹ 返回${ocean(basin).name}剖面</button>
     <button class="at-link" data-mode="next">查看所有待开发地点 ›</button>
     ${orphans.length?'<h4>待标注的关卡</h4>'+orphans.map(stageRow).join(''):''}`
 }
 function draw(){
   if(current)basin=parent(current).id
   const a=ocean(basin),c=chart(current)
   const page=current||basin
   const link=page?'#world/'+page:'#world'
   if(location.hash!==link)history.pushState(null,'',link)
   const sea=root.querySelector('.at-sea')
   root.querySelector('.at-toolbar').innerHTML=toolbar(a,c)
   sea.className='at-sea '+(c?'at-detail':a?'at-profile-map':'at-surface')
   sea.parentElement.style.setProperty('--seascape',`url('/art/${page||'surface'}.png')`)
   sea.setAttribute('aria-label',c?c.name+'详图':a?a.name+'纵向剖面':'海面俯视总图')
   sea.innerHTML=c?pins(sheet(current)):a?profile(a):surface()
   const notes=root.querySelector('.at-notes')
   notes.innerHTML=`${chosen?'<button class="at-link" data-up>‹ 返回'+(mode?'查询结果':c.name)+'</button>':mode?'<button class="at-link" data-mode="">‹ 返回海图</button>':''}
     ${chosen?region(chosen):mode?results():c?home(c,sheet(current)):a?profilePanel(a):surfacePanel()}
     <div class="at-source">各海图独立绘制，距离不按比例。<br><a target="_blank" rel="noopener" href="${model.source}">NOAA 水深划分 ↗</a>　<a href="https://aoc.ouc.edu.cn/2026/1201/c15171a542796/page.htm" target="_blank" rel="noopener">中文分层 ↗</a></div>`
   notes.scrollTop=0
 }
 function search(key){
   mode=key;chosen=null
   if(current&&!sheet(current).some(matches))current=model.places.find(matches)?.sheet||current
   draw()
 }
 root.addEventListener('click',event=>{
   const btn=event.target.closest('button,[data-zone]')
   if(!btn)return
   const d=btn.dataset
   if(d.level!=null)return toStage(+d.level)
   if(d.art!=null){
     const dlg=root.querySelector('.at-art')
     dlg.innerHTML=`<img src="/art/${current||basin||'surface'}.png" alt="${chart(current)?.name||ocean(basin)?.name||'世界总图'}原画"><button data-close-art aria-label="关闭原画">×</button>`
     dlg.showModal()
     return
   }
   if(d.closeArt!=null)return
   if(d.mode!=null)return search(d.mode)
   if(d.zone||d.sea||d.parentSea!=null||d.worldHome!=null){
     basin=d.zone||d.sea||(d.parentSea!=null?basin:'')
     current='';mode='';chosen=null
   }
   else if(d.destination||d.sheet){current=d.destination||d.sheet;mode='';chosen=null}
   else if(d.place!=null){
     const to=model.places[+d.place]
     chosen=to===chosen?null:to;current=to.sheet
     if(!matches(to))mode=''
   }else if(d.up!=null)chosen=null
   else return
   draw()
 })
 root.addEventListener('change',event=>{
   if(event.target.matches('#at-species,#at-depth'))search(event.target.value)
 })
 return {show(data,requested){
   model=data
   const c=chart(requested),a=c?parent(requested):ocean(requested)
   if(requested&&!a)history.replaceState(null,'','#world')
   if((requested||'')!==(current||basin)){
     current=c?.id||'';basin=a?.id||'';mode='';chosen=null
   }
   chosen=model.places.find(p=>p.name===chosen?.name)
   root.innerHTML=`<div class="at-toolbar"></div><div class="at-body"><div class="at-map"><div class="at-window"><div class="at-sea"></div></div></div><div class="at-notes"></div></div><dialog class="at-art" aria-label="海图原画"></dialog>`
   root.querySelector('.at-art').addEventListener('click',e=>e.currentTarget.close())
   draw()
 }}
}
