// 只把规则写入本机草稿。种子、批量体检和预览物件属于本次工作视图。
const dice=()=>100000+Math.floor(Math.random()*900000)
const cycle=(seed,i)=>100000+(seed-100000+i)%900000
const id=()=>'zone-'+crypto.randomUUID().slice(0,8)
const amount=(n,a,b)=>Math.min(b,Math.max(a,Math.round(n)))
const supplies={tank:'氧气瓶',gun:'武器箱',barrel:'炸药桶'}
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
   $('shelf').innerHTML='<div class="routeMetrics">'+[['航程',Math.round(m.length)+' px'],['敌人',v.enemies],['雪鳞鱼',v.fish+' 条 / '+v.schools+' 群'],['氧气瓶',v.tanks],['武器箱',v.guns]].map(([n,k])=>'<div><small>'+n+'</small><b>'+k+'</b></div>').join('')+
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
   const v=settings().objects?.[p.id]||{},gun=p.kind==='gun'||p.kind==='enemy'&&p.gun>=0
   if(p.locked||p.fixedKind||!['enemy','barrel','tank','gun'].includes(p.kind))return ''
   const random=p.canRoll
   const label=p.kind==='gun'?155:p.kind==='tank'?93:0
   return '<div class="section routeFields"><h4>随机航线</h4>'+
    (random?'<div class="pair">'+field('出现概率 %',number('data-rule="chance"',v.chance,0,100,'100'))+field('沿路浮动 ±px',number('data-rule="spread"',v.spread,0,500,String(label)))+'</div>':
    '<p class="fine">关联机关或守卫，保留固定触发条件。</p>')+
    (gun?toggle('data-rule="fixedGun"','锁定当前武器槽',v.fixedGun)+'<p class="fine">'+
      (v.fixedGun?'按开局配装中的同一枪位取武器。':'未锁定时，按本局配装随机选择武器。')+'</p>':'')+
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
       (r.kind==='gun'?field('补给武器槽',select(attr('gun'),opt('','随机选择',r.gun??'')+[1,2,3].map(k=>opt(k,k+' · '+namedGun(k),r.gun)).join(''))):'')+'</div>'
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
     (p.gun>=0?'<p class="fine">武器 · '+esc(namedGun(p.gun))+'</p>':'')+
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
