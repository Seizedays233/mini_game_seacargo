import {loadPlan,field,diffLab,maxGold,number} from './lab-model.js'

const pages={weapons:'基础参数',perks:'升星加成',routes:'进阶路线'}
const sequence=['一','二','三']
const glyphs=[
 'M12 2l2.8 6.8L22 9.5l-5.5 4.9 1.6 7.1-6.1-3.8-6.1 3.8 1.6-7.1L2 9.5l7.2-.7z',
 'M3 5l7 7-7 7M12 5l7 7-7 7',
 'M5 19V8l2-4 2 4v11m3 0V8l2-4 2 4v11M3 20h17',
 'M4 10a8 8 0 1 1 1 7M3 4v7h7M12 8v5l3 1',
 'M3 12h18M12 3v18M5 5l14 14M5 19L19 5',
 'M5 19h14M6 15h12l-2-9H8zM9 11h6',
 'M4 7h16l-4-4M20 17H4l4 4',
 'M14 2 4 14h7l-1 8 10-13h-7z',
 'M3 5v14m18-14v14M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3'
]
const glyph=j=>`<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[j]}"/></svg>`
const colors=['#ffa773','#67dbc9','#84bbff','#bcabff','#ffcd6b','#ff99ae','#83dff4','#aae77b','#66d6ff']
export function createLab({$,esc,btn,icon,ui,inputs,api,edit,clone,clean,showDialog,close,toast,fail,render,getState,getDraft}){
 let scenario='normal',distance=60,comparison='bare',timer,serial=0
 const decks=()=>getState().decks
 const active=()=>ui.tab==='武器'&&['perks','routes'].includes(ui.weaponPage)
 const plan=()=>loadPlan(decks()[inputs()[0].typeId],getDraft())
 const changed=id=>Object.keys(getDraft().lab||{}).some(k=>k.startsWith(id+'.'))
 function matches(entity,q){
   const d=decks().find(d=>d.name===entity)
   if(!d)return false
   const p=loadPlan(d,getDraft())
   return [p.note,d.derived?.name,d.derived?.condition,d.derived?.desc,...d.perks.map(v=>v.name+v.label),...d.routes.flatMap((row,i)=>row.map((v,j)=>
     p.get('name.'+i+'.'+j,v.name)+p.get('desc.'+i+'.'+j,v.desc)))].join(' ').toLowerCase().includes(q.toLowerCase())
 }
 function bar(){
   const page=ui.weaponPage||'weapons'
   $('bar').innerHTML=`<div class="lab-tabs">${Object.entries(pages).map(([k,v])=>
     `<button data-lab="page:${k}" aria-pressed="${page===k}">${v}</button>`).join('')}</div>
     <a class="push" style="color:var(--aqua);white-space:nowrap;text-decoration:none;font-size:13px" href="http://127.0.0.1:8788/?weapon=${inputs()[0]?.typeId??0}" target="_blank" rel="noopener" title="打开独立靶场，试验参数和创作台草稿分开保存">实弹靶场 ${icon('external',14)}</a>
     <div class="tools">${btn('undo','undo','','撤销 Ctrl + Z','quiet')}${btn('redo','redo','','重做 Ctrl + Y','quiet')}</div>`+
     (active()?'<button class="quiet" data-lab="note">'+icon('file')+'笔记</button>':btn('preview','play','试跑','预览基础参数','primary'))
 }
 function set(entries,redraw=true){
   const {id,expansion}=plan(),next=clone(getDraft())
   next.lab??={}
   for(const [k,value] of Object.entries(entries)){
     const key=id+'.'+k,original=k==='value.2'?expansion:field(decks(),key)[1]
     if(value===original||value===null)delete next.lab[key]
     else next.lab[key]=value
   }
   if(!Object.keys(next.lab).length)delete next.lab
   edit(next)
   if(redraw)return render(false)
 }
 function counter(action,v,max,title,canDown=true){
   return `<div class="lab-counter">
     <button data-lab="${action}:-1" aria-label="减少${esc(title)}" ${v&&canDown?'':'disabled'}>${icon('minus',14)}</button>
     <b>${v}</b>
     <button data-lab="${action}:1" aria-label="增加${esc(title)}" ${v<max?'':'disabled'}>${icon('plus',14)}</button></div>`
 }
 function hero(p){
   const {deck:d,stars,spent,can,id}=p
   const empty=!spent&&!stars&&!p.legacy
   return `<div class="lab-hero">
    <div class="lab-gun"><img src="/art/weapon${id}.png" alt=""></div>
    <div class="grow"><div class="flex"><h2>${esc(d.name)}</h2><span class="chip">${id<4?'第一章':'第二章'}</span></div>
     <div class="lab-meter"><span>${Array.from({length:9},(_,j)=>`<i class="${j<stars?'lit':''}">★</i>`).join('')}</span>
     <b>${stars} / 9 星</b></div>
     <div class="lab-spent ${spent>can?'amber':''}">${spent>can?'单独试算 · 实战还差 '+(spent*3-stars)+' 星':'进阶已选 '+spent+' / 3　·　可再选 '+(can-spent)+' 次'}</div>
    </div>
    <div class="lab-quick">${empty?'<button data-lab="example">'+icon('play',13)+'试一套</button>':'<button data-lab="clear">'+icon('restore',14)+'清空配装</button>'}
     <small>${p.note?'已记笔记':'仅本机试算'}</small>
    </div></div>`
 }
 function perksPanel(p){
   const d=p.deck
   return `<div class="lab-intro"><div><h3>升星加成</h3>
   <small>每项最多 3 层，每 3 星进阶一次。数值仅用于本枪试算。</small></div>
   <button data-lab="page:routes" class="link">进阶路线 ${icon('right',14)}</button></div>
   <div class="lab-rows">
    <div class="lab-columns lab-head"><span>属性与触发条件</span><span>每层加成</span><span>叠加层数</span><span>合计</span></div>
    ${d.perks.map((a,j)=>{
      const v=p.values[j],lvl=p.layers[j],base=j===2?p.expansion:a.value
      const legacy=lvl-p.levels[j]
      const dirty=getDraft().lab?.[d.id+'.value.'+j]!==undefined
      return `<div class="lab-columns lab-perk ${lvl?'picked':''}" style="--tone:${colors[j]}">
       <div class="lab-kind"><i>${glyph(j)}</i><div><b>${a.name}</b><small>${a.hint}</small>
        ${legacy?`<small>含旧稿保留的 ${legacy} 层，不计入星数。</small>`:''}</div></div>
       <div class="lab-value"><label><input type="number" data-rate="${j}" aria-label="${a.name}单层加成" min="0" max="${j===2?100:300}" step="${j===2?1:0.1}" value="${v}"><span>${a.unit}</span></label>
       ${dirty?`<button class="link" data-lab="base:${j}" title="恢复原值">还原 ${base}${a.unit}</button>`:''}</div>
       ${counter('level:'+j,lvl,p.stars<9?3:0,a.name+'层数')}
       <strong>${lvl?'+'+number(lvl*v)+a.unit:'—'}</strong></div>`
    }).join('')}</div>
    <div class="lab-gold"><div><b>✦　烫金双效</b><small>两项不同属性可以合为一星。已选属性允许合并 ${maxGold(p.levels)} 次。</small></div>
    ${counter('gold:0',p.gold,maxGold(p.levels),'烫金卡',p.stars<9)}</div>
    <button data-lab="resetValues" class="link">${icon('restore',13)} 还原本枪加成数值</button>`
 }
 function routePanel(p){
   const derived=p.deck.derived,perk=derived?.requirePerk
   const unlock=perk==null?'先拿前置，再从后续进阶中随机抽取。可在实弹靶场试射。':
     (p.layers[perk]?'已满足远投条件。':'先在升星加成中选择远投。')+'从 3 星起就有机会抽到。'
   const rows=(start,end)=>p.deck.routes.slice(start,end).map((route,n)=>{
     const j=n+start,r=p.ranks[j]
     return `<section class="lab-route" style="--tone:${colors[[0,5,6,4,1,3,2][j]]}">
      <div class="row"><div class="flex"><i>${glyph([1,0,7,4,6,3,1][j])}</i><b>${esc(p.get('name.'+j+'.0',route[0].name))}</b><small>${r?'已选 '+r+' 阶':'未选择'}</small></div>
       <button class="link" data-lab="edit:${j}">${icon('file',14)} 编辑文案</button></div>
      <div class="lab-steps">${route.map((a,k)=>{
        const title=esc(p.get('name.'+j+'.'+k,a.name)),desc=esc(p.get('desc.'+j+'.'+k,a.desc))
        const changed=title!==esc(a.name)||desc!==esc(a.desc)
        return `<button class="lab-step" data-lab="rank:${j}:${k+1}" aria-pressed="${k<r}" title="${k+1===r?'再点一次撤回此阶':'试算至第'+sequence[k]+'阶'}">
          <span><em>${sequence[k]}阶</em>${changed?'<i class="dot"></i>':''}${k<r?icon('check',14):''}</span>
          <b>${title}</b><small>${desc}</small></button>`
      }).join('')}</div></section>`
   }).join('')
   return `<div class="lab-intro"><div><h3>专属分支</h3><small>点击阶数试算整条路径，再点可撤回。三次进阶可专精或混搭。</small></div>
     <button data-lab="page:perks" class="link">升星加成 ${icon('right',14)}</button></div>
     ${rows(0,3)}
     ${derived?`<div class="lab-intro"><h3>衍生进阶</h3><small>${unlock}</small></div>
       <div class="lab-route" style="--tone:#ffcd76"><b>${esc(derived.name)}　·　${esc(derived.condition)}</b>
       <p>${esc(derived.desc)}</p></div>`:''}
     <div class="lab-intro"><h3>通用进阶</h3></div>${rows(3,4)}
     <div class="lab-intro"><div><h3>双枪联动</h3><small>同时携带，双方改装 Lv.2，主枪 6 星、搭档 3 星。到实弹靶场试配。</small></div></div>
     ${(p.deck.links||[]).map(o=>`<div class="lab-route" style="--tone:#65e1c9"><b>${esc(o.name)}　·　${esc(o.tag)}</b><p>${esc(o.desc)}</p></div>`).join('')}`
 }
 function panel(p){
   const ranges=Object.fromEntries(p.deck.distances.map(n=>[n,(n===60?'近靶':'远靶')+' · '+n]))
   if(!p.deck.distances.includes(distance))distance=180
   const select=(name,key,value,options)=>`<label>${name}<select data-scene="${key}" aria-label="${name}">${Object.entries(options).map(([k,v])=>`<option value="${k}" ${String(value)===k?'selected':''}>${v}</option>`).join('')}</select></label>`
   const picks=p.ranks.flatMap((r,j)=>r?[p.get('name.'+j+'.'+(r-1),p.deck.routes[j][r-1].name)]:[])
   return `<div class="heading">${icon('wave')}单靶试算<span class="chip push">本机</span></div>
    <div class="lab-right"><div class="lab-scene">
    ${select('目标距离','distance',distance,ranges)}
    ${select('开火条件','condition',scenario,{normal:'直接开火',swap:'换枪首发',dash:'冲刺首发',both:'冲刺＋换枪'})}
    </div>
    <div class="lab-compare">${select('对照组','comparison',comparison,{bare:'游戏裸枪',equal:'相同配装 · 游戏原值'})}</div>
    <div id="labNumbers" aria-live="polite"><small>正在试射…</small></div>
    <div class="lab-now"><h4>进阶组合</h4>${picks.length?picks.map(t=>`<b>${esc(t)}</b>`).join(''):'<small>还没有选择进阶</small>'}
     <button class="link" data-lab="page:routes">查看进阶与联动 ${icon('right',13)}</button></div>
    ${p.note?`<div class="lab-now"><h4>分析笔记</h4><p>${esc(p.note)}</p></div>`:''}
    </div>`
 }
 function result({current:c,baseline:b}){
   const row=(k,label,unit='')=>`<div class="lab-stat"><span>${label}</span><span>${number(b[k])}${unit}</span><b class="${c[k]===b[k]?'':'aqua'}">${number(c[k])}${unit}</b></div>`
   const plus=b.dps?100*(c.dps/b.dps-1):null
   return `<div class="lab-dps"><small>持续秒伤 · 含换弹</small><div><strong>${number(c.dps)}</strong>
     ${plus===null?'':`<b class="${plus<0?'amber':'aqua'}">${plus>0?'+':''}${number(plus)}%</b>`}</div></div>
    <div class="lab-stat lab-stat-head"><span>指标</span><span>对照</span><span>当前方案</span></div>
    ${row('first','首发伤害')}${c.outbound==null?'':row('outbound','去程长度',' px')}${row('total','整匣伤害')}${row('dps','持续秒伤')}${row('rate','每秒射速')}${row('magazine','弹匣',' 发')}${row('reload','装填',' s')}${row('seconds','每轮耗时',' s')}
    <div class="lab-caveat">${c.notes.map(esc).join('')} 数字按游戏机制计算，编辑文案不改变弹道。</div>`
 }
 function measure(){
   const ticket=++serial
   clearTimeout(timer)
   timer=setTimeout(async()=>{
     if(!active()||ticket!==serial)return
     const node=$('labNumbers')
     try{
       const {lab,stats}=getDraft()
       const data=await api('sample',{lab,stats,id:plan().id,distance,condition:scenario,comparison})
       if(node.isConnected&&ticket===serial)node.innerHTML=result(data)
     }catch(e){if(node.isConnected&&ticket===serial)node.innerHTML=`<div class="bad">${esc(e.message)}</div>`}
   },90)
 }
 function draw(keep){
   const p=plan(),el=$('form'),side=$('inspector')
   const y=keep?el.scrollTop:0,ry=keep?side.scrollTop:0
   el.innerHTML=`<div class="lab-body">${hero(p)}${ui.weaponPage==='perks'?perksPanel(p):routePanel(p)}</div>`
   el.scrollTop=y
   const old=keep?$('labNumbers')?.innerHTML:''
   side.innerHTML=panel(p)
   if(old)$('labNumbers').innerHTML=old
   side.scrollTop=ry
   measure()
 }
 function routeEditor(p,j){
   const draft=p.deck.routes[j]
   showDialog('编辑路线文案 · '+p.deck.name,`<div class="subtle">名称和说明只用于本机分析，不会修改技能逻辑或试算数值。</div>`+
    draft.map((a,k)=>`<div class="lab-edit"><label>第${sequence[k]}阶<input id="name${k}" maxlength="24" value="${esc(p.get('name.'+j+'.'+k,a.name))}"></label><textarea aria-label="第${sequence[k]}阶说明" id="desc${k}" maxlength="240" rows="2">${esc(p.get('desc.'+j+'.'+k,a.desc))}</textarea><small>原版 · ${esc(a.name)}　${esc(a.desc)}</small></div>`).join(''),
    `<button class="quiet" data-lab="restore:${j}">填回原文</button>`+btn('close','','取消','','push')+`<button class="primary" data-lab="write:${j}">保存到草稿</button>`)
 }
 async function action(code){
   const [op,x,y]=code.split(':'),i=Number(x)
   if(op==='page'){
     ui.weaponPage=x
     return render()
   }
   if(!active())return
   const p=plan()
   if(op==='example')return set({'level.0':2,'level.1':1,'rank.0':1})
   if(op==='clear'||op==='resetValues'){
     const patch={}
     if(op==='clear')patch.gold=0
     p.values.forEach((_,j)=>patch[(op==='clear'?'level.':'value.')+j]=null)
     if(op==='clear')p.ranks.forEach((_,j)=>patch['rank.'+j]=0)
     if(op==='clear'&&p.legacy)patch['rank.'+p.deck.legacyFar.branch]=0
     return set(patch)
   }
   if(op==='base')return set({['value.'+i]:null})
   if(op==='gold')return set({gold:p.gold+Number(y)})
   if(op==='level'){
     const list=p.levels.slice()
     if(i===p.deck.legacyFar?.perk&&p.legacy&&!list[i]&&Number(y)<0)
       return set({['rank.'+p.deck.legacyFar.branch]:p.legacy-1})
     list[i]+=Number(y)
     return set({['level.'+i]:list[i],gold:Math.min(p.gold,maxGold(list))})
   }
   if(op==='rank'){
     const next=p.ranks[i]===+y?+y-1:+y
     if(p.spent+next-p.ranks[i]>3){toast('每把枪最多进阶三次，请先撤回其他分支的阶数。',true);return}
     return set({['rank.'+i]:next})
   }
   if(op==='edit')return routeEditor(p,i)
   if(op==='restore')return p.deck.routes[i].forEach((a,k)=>{$('name'+k).value=a.name;$('desc'+k).value=a.desc})
   if(op==='write'){
     const patch={}
     for(let k=0;k<3;k++)for(const key of ['name','desc']){
       const value=$(key+k).value.trim()
       if(!value){$(key+k).focus();throw Error('请填写每一阶的名称和说明')}
       patch[key+'.'+i+'.'+k]=value
     }
     close();return set(patch)
   }
   if(op==='note')return showDialog('分析笔记 · '+p.deck.name,
      `<textarea rows="8" maxlength="1200" id="labNote" placeholder="记录想尝试的搭配和数值调整…">${esc(p.note)}</textarea>`,
      btn('close','','取消')+'<button class="primary" data-lab="memo">保存笔记</button>')
   if(op==='memo'){const note=$('labNote').value.trim();close();return set({note})}
 }
 document.addEventListener('change',e=>{
   const t=e.target
   if(!active())return
   if(t.dataset.scene){
     if(t.dataset.scene==='distance')distance=Number(t.value)
     if(t.dataset.scene==='condition')scenario=t.value
     if(t.dataset.scene==='comparison')comparison=t.value
     measure();return
   }
   if(!t.hasAttribute('data-rate'))return
   const j=+t.dataset.rate,v=t.valueAsNumber
   if(!t.validity.valid||!Number.isFinite(v)){
     t.value=plan().values[j]
     toast(j===2?'弹匣每层可增加 0 至 100 发，请输入整数':'请输入 0 至 300 的数值，最多保留一位小数',true)
     return
   }
   // 在点击其他控件导致失焦时保留该次点击。只更新数值、计数和对照结果。
   set({['value.'+j]:v},false)
   const p=plan(),row=t.closest('.lab-perk'),slot=row.querySelector('.lab-value')
   const base=j===2?p.expansion:p.deck.perks[j].value
   const unit=p.deck.perks[j].unit
   row.querySelector('strong').textContent=p.layers[j]?'+'+number(v*p.layers[j])+unit:'—'
   if(!slot.querySelector('button')&&v!==base)slot.insertAdjacentHTML('beforeend',`<button class="link" data-lab="base:${j}">还原 ${base}${unit}</button>`)
   if(v===base)slot.querySelector('button')?.remove()
   const current=document.querySelector('.entity.active')
   if(current&&!current.querySelector('.dot')&&changed(p.id))current.insertAdjacentHTML('beforeend','<i class="dot push"></i>')
   measure()
 })
 document.addEventListener('keydown',e=>{
   if(e.target.hasAttribute?.('data-rate')&&(e.key==='Enter'||(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'))e.target.blur()
 },true)
 return {active,bar,draw,action,matches,changed,diff:(a,b)=>diffLab(decks(),a,b)}
}
