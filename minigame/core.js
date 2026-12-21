'use strict'
const armed=require('./armed')
const createEncounter=require('./boss')
const createExploration=require('./exploration')
const {sonic,blastDamage}=require('./sonic')
const {cutView}=require('./channels')
const {loadAlbum,placeRelics,progress}=require('./collection')
const {routes,layout,units,inside,base}=require('./voyage')
function createDive(env){
  const W=390,endY=112,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hypot=Math.hypot
  const weapons=['铆钉枪','潮汐步枪','穿甲枪','声爆炮'],colors=['#ffbf50','#6effcf','#88dbff','#da9dff']
  const tips=['点换弹补满，打空自动装填','推住连射，每秒 12 发','可贯穿重甲和多个目标','一推一发，爆心伤害最高']
  const capacity=[12,100,10,8],save=(k,v)=>env.write('harbor-v1-'+k,v),load=k=>env.read('harbor-v1-'+k)
  const cadence=[1/5,1/12,.36,.88],salvage=[12,42,3,3]
  const bestKey=i=>(i===2||i===4?'bestBoss':i?'bestB':'best')+i
  const s={W,endY,bubbleGain:2,battleGain:12,sonic,cadence,weapons,colors,tips,capacity,routes,units,clock:0,sound:env.read('port-sound')!=='off',
    music:load('music')!=='off',guide:load('guide')!=='off',guideCheck:true,optedOut:load("skip")==="yes",
    taught:+load('taught')||0,intros:+load('intros')||0,album:loadAlbum(load),
    hints:+load('hints')||0,
    unlocked:clamp(Math.floor(+load('open')||0),0,routes.length-1),
    bests:routes.map((_,i)=>+load(bestKey(i))||0),stamps:routes.map((_,i)=>+load('stamps'+i)||0)}
  const sound=k=>{if(s.sound&&env.sound)env.sound(k)}
  function music(){if(env.music)env.music(s.music&&s.mode==='play',s.boss&&s.boss.active?'battle':'tide')}
  const notice=(msg,sec=1.6)=>{s.notice=msg;s.noticeTime=sec}
  const effect=(type,x,y,color,life,size,more={})=>s.effects.push({type,x,y,color,life,max:life,size,...more})
  const encounter=createEncounter(s,{sound,music,notice,hurt,controlsOff,effect})
  function next(){
    if(s.mode!=='win'||s.level+1>s.unlocked)return
    reset(s.level+1)
    s.mode='transit';s.transit=0
  }
  function skipTransit(){
    if(s.mode==='transit'){s.transit=1;s.mode='ready';s.screenStart=s.clock}
  }
  function reset(level=s.level,replay=false){
    if(s.adBusy||!Number.isInteger(level)||level<0||level>s.unlocked)return
    if(s.exploration)s.exploration.flush()
    const route=routes[level],startY=endY+route.length
    Object.assign(s,{findLeft:0,findName:'',lesson:'',replay,catchup:level===0&&!replay&&s.guide&&s.taught<11,tipKey:'',tipLeft:0,mode:'ready',level,route,startY,best:s.bests[level],elapsed:0,air:100,revives:0,protected:true,adBusy:false,adStatus:'',rewardType:env.reward?env.reward.type:'demo',darts:[],screenStart:s.clock,hits:0,kills:0,bonus:0,arrivalAir:0,
      weapon:0,salvaged:0,ammo:[12,0,0,0],owned:[true,false,false,false],reload:0,cd:[0,0,0,0],nets:0,bubbles:0,tanks:0,fired:0,
      p:{x:195,y:startY,r:13,angle:-Math.PI/2,face:-Math.PI/2,inv:0,dash:0,boost:0},goal:{x:195,y:endY},
      shots:[],effects:[],enemies:[],items:[],walls:[],pumps:[],notice:'',noticeTime:0,seen:{},medals:[],record:false,
      timeLow:11,flash:0,aimLock:false,knock:0,hint:null,lastGun:-1,pickupTime:0,attackDelay:0})
    layout(s);placeRelics(s);encounter.setup()
    s.home.station=level;s.home.name=route.from
    s.goal.station=level+1;s.goal.name=route.to
    s.transit=1;s.previewBoss=!!(s.boss&&env.bossPreview===level+1)
    if(s.previewBoss)encounter.enter(true)
    s.exploration=createExploration(s,load,save);s.lookX=s.home.ux;s.lookY=s.home.uy;controlsOff();music()
    if(!level&&(!s.chosen&&!load('guide')&&!s.unlocked&&!replay||env.tutorial&&replay&&!s.chosen)){s.mode='intro';s.guideCheck=true}
    else if(!level&&(replay||s.guide&&!s.taught))lesson('move')
    if(!replay)save('last',s.level)
  }
  function optIn(yes){
    if(s.mode!=='intro')return
    s.mode='ready';s.chosen=true;sound('click')
    s.optedOut=!yes
    if(!s.replay){save('skip',yes?'no':'yes');s.guide=yes;s.catchup=yes;save('guide',yes?'on':'off')}
    if(yes)lesson('move')
    else s.catchup=false
  }
  function understood(){
    if(s.mode!=='weapon')return
    controlsOff();s.mode='play';music();sound('click')
  }
  function off(){s.shooting=false;s.aiming=false;s.aimLock=false}
  function controlsOff(){s.mx=s.my=0;off();s.left=s.right=null}
  function begin(){if(s.mode==='ready'){s.mode='play';s.noticeTime=0;sound(s.previewBoss?'bossCall':'start');music()}}
  function pause(quiet=false){
    if(s.exploration)s.exploration.flush()
    if(s.mode==='play'||s.mode==='ready'){s.before=s.mode;s.mode='pause';controlsOff();music();if(!quiet)sound('click')}
  }
  function resume(){if(s.mode==='pause'){s.mode=s.before;controlsOff();sound('click');music()}}
  function toggle(k){
    if(k==='sound'){s.sound=!s.sound;env.write('port-sound',s.sound?'on':'off')}
    if(k==='music'){s[k]=!s[k];save(k,s[k]?'on':'off');if(k==='music')music()}
    sound('click')
  }
  function skip(){
    if(!s.lesson&&!s.catchup)return
    if(!s.replay){s.optedOut=true;save('skip','yes')}
    s.catchup=false;s.lesson='';s.guide=false
    if(!s.replay)save('guide','off')
    controlsOff();sound('click')
  }
  function training(){s.click();s.chosen=true;reset(0,true)}
  function lesson(step){
    s.lesson=step
    const n=lessonHint().step
    if(!s.replay&&s.taught<n){s.taught=n;save('taught',n)}
    if(!s.replay&&n===6&&step==='dash'){s.hints|=1;save('hints',s.hints)}
    if(!s.replay&&n===11){s.hints|=2;save('hints',s.hints)}
    s.noticeTime=0;s.notice=''
    if(['aim','reload','equip','dash'].includes(step)){off();sound('click')}
    if(step==='aim')s.p.angle=s.p.face=-Math.PI/2
  }
  function canReload(){
    return s.weapon===0&&s.ammo[0]<12&&!s.reload&&(!s.lesson||['reload','fight','tank','exit'].includes(s.lesson))
  }
  function reloadGun(auto=false){
    if(s.mode!=='play'||s.weapon!==0||s.reload>0||s.ammo[0]===capacity[0])return false
    if(!auto&&!canReload())return false
    s.reload=1.2;sound('load')
    if(!auto&&s.lesson==='reload')lesson('loading')
    return true
  }
  function move(x,y){
    if(s.mode!=='ready'&&s.mode!=='play')return
    const d=hypot(x,y);if(d>.025)begin()
    const scale=Math.max(1,d);s.mx=x/scale;s.my=y/scale
    if(d>.025&&!s.p.dash&&!waiting()){s.p.face=Math.atan2(y,x);if(!s.aiming)s.p.angle=s.p.face}
  }
  function aim(x,y,d){
    if(s.mode!=='play'&&s.mode!=='ready')return
    if(s.lesson&&!['aim','fire','practice','burst','fight','tank','exit'].includes(s.lesson))return
    if(d<=18){s.shooting=false;s.aimLock=false}
    s.aiming=d>=8
    if(s.aiming)s.p.angle=Math.atan2(y,x)
    if(s.aiming&&(s.lesson==='aim'||s.lesson==='fire')){
      const target=s.enemies.find(e=>e.training)
      if(target){
        const a=Math.atan2(target.y-s.p.y,target.x-s.p.x)
        if(Math.cos(s.p.angle-a)>.93){s.p.angle=a;if(s.lesson==='aim')lesson('fire')}
      }
    }
    if(d>=30&&!s.aimLock&&!s.shooting&&!s.p.dash){begin();s.shooting=true;shoot()}
  }
  function choose(k){
    if(s.lesson&&!['fight','tank','exit'].includes(s.lesson)){
      if(s.lesson==='equip'&&k===1&&s.ammo[1]){off();s.weapon=1;lesson('burst');sound('click')}
      return
    }
    if(s.right||s.shooting||!Number.isInteger(k)||k<0||k>3||!['ready','play'].includes(s.mode))return
    if(k&&!s.ammo[k]){
      sound('empty');notice(weapons[k]+(s.owned[k]?'弹药已耗尽':'需要在途中拾取'),1.55);return
    }
    off();s.weapon=k;sound('click');notice(weapons[k]+' · '+tips[k],1.6)
  }
  function nearNet(){
    const p=s.p
    return s.walls.find(b=>{
      if(b.k!=='net'||b.gone)return false
      if(!b.axis)return p.x>b.x-5&&p.x<b.x+b.w+5&&p.y>=b.y+b.h&&p.y-b.y-b.h<=106
      const {ux,uy}=b.axis,x=b.x-p.x,y=b.y-p.y
      if(Math.abs(x*uy-y*ux)>=b.half+4||Math.abs(x*ux+y*uy)>=105)return false
      return b.axis.kind!=='cut'||s.sea.locate(p).edge===b.axis
    })
  }
  function dash(){
    const p=s.p
    if(!['ready','play'].includes(s.mode))return
    if(s.lesson&&!['dash','fight','tank','exit'].includes(s.lesson))return
    if(s.boss&&s.boss.active&&s.boss.state!=='fight')return
    if(p.boost>0||s.air<=2){sound('empty');notice(s.air<=2?'氧气不足，冲刺需要 2%':'冲刺冷却中',.8);return}
    begin();s.air-=2;p.dash=.22;p.boost=3;p.inv=Math.max(.34,p.inv)
    // 教学网前停住或斜着推摇杆，都能顺利向前破网。
    const b=nearNet()
    p.dir=s.lesson==='dash'||b&&!b.axis&&s.my<=0?-Math.PI/2:p.face
    if(b&&b.axis){
      const e=b.axis,sign=Math.sign((b.x-p.x)*e.ux+(b.y-p.y)*e.uy)
      if(!s.mx&&!s.my||sign*(s.mx*e.ux+s.my*e.uy)>-.1)p.dir=e.angle+(sign<0?Math.PI:0)
    }
    sound('dash');effect('pop',p.x,p.y,'#82f8ff',.36,41)
  }
  function collide(a,b){
    if(b.axis){
      const {ux,uy}=b.axis,x=a.x-b.x,y=a.y-b.y
      return Math.abs(x*ux+y*uy)<a.r+b.thick&&Math.abs(x*uy-y*ux)<b.half+a.r
    }
    return hypot(a.x-clamp(a.x,b.x,b.x+b.w),a.y-clamp(a.y,b.y,b.y+b.h))<a.r}
  function slide(a,dx,dy,pass=false){
    let hit=false
    for(const axis of ['x','y']){
      const old=a[axis];a[axis]+=axis==='x'?dx:dy
      if(!base(s,a.x,a.y,a.r,a===s.p?'player':'enemy')){a[axis]=old;hit=true;continue}
      for(const b of s.walls){
        if(b.gone||!collide(a,b))continue
        if(pass&&b.k==='net'){
          b.gone=true;s.nets++;if(s.lesson==='dash')lesson('cache');sound('net');effect('pop',a.x,a.y,'#ffdc70',.44,55)
          for(let i=0;i<16;i++)effect('spark',b.axis?b.x-b.axis.uy*(i-7.5)*b.half/8:b.x+(i+.5)*b.w/16,b.axis?b.y+b.axis.ux*(i-7.5)*b.half/8:b.y+6,'#ffc35a',.45,3,{a:i*2.4,v:80})
          notice('突破拦网！',1.1);continue
        }
        a[axis]=old;hit=true;break
      }
    }
    return hit
  }
  // 捷径里的驻守者、弹道和掉落共享水道视野。藏在雾后的敌人不会隔墙索敌。
  function visible(a){
    if(!a.inCut)return true
    if(Math.abs(s.p.x-a.x)>260||Math.abs(s.p.y-a.y)>260)return false
    const dest=s.sea.locate(a),route=dest.edge.cut
    if(!route)return true
    const loc=s.sea.locate(s.p)
    return cutView(s,route,loc).some(([lo,hi])=>dest.along>=lo&&dest.along<=hi)
  }
  function damage(e,n){
    if(e.hp<=0)return
    e.hp-=n;e.flash=.09
    if(e.hp<=0){
      if(e.training&&(s.lesson||s.catchup)){
        if(s.lesson||s.taught<4)lesson(s.reload>0||s.ammo[0]===12?'practice':'reload')
        else if(s.taught<5)lesson('drop')
      }
      s.kills++
      if(e.group>=0&&!s.enemies.some(a=>a.hp>0&&a.group===e.group)){
        for(const item of s.items)if(item.hidden&&item.group===e.group){item.hidden=false;notice('前方发现满氧瓶',1.6)}
      }
      sound('pop')
      s.items.push({kind:'bubble',x:e.x,y:e.y,age:0,inCut:e.inCut,reinforcement:e.reinforcement})
      if(e.gun!=null){
        s.items.push({kind:'gun',gun:e.gun,x:e.x,y:e.y,amount:salvage[e.gun],age:0,dropped:true,
          inCut:e.inCut,reinforcement:e.reinforcement})
      }
      for(let i=0;i<10;i++)effect('spark',e.x,e.y,i%2?'#ffca62':'#aaffef',.37+(i%4)*.06,2+i%3,{a:i*2.4,v:60+i*6})
    }
  }
  function stopPump(m){
    if(m.rest>0)return
    m.rest=6;sound('net');notice('阀门已关闭 · 水流暂停 6 秒',1.5)
    effect('pop',m.x,m.y,'#5fffeb',.5,68)
  }
  function shock(x,y){
    effect('wave',x,y,colors[3],.4,sonic.radius);effect('wave',x,y,'#f6d9ff',.27,sonic.radius*.64)
    for(const e of s.enemies){
      const power=blastDamage(hypot(e.x-x,e.y-y))
      if(!power||!visible(e))continue
      damage(e,power);e.rounds=0;e.freeze=Math.max(e.freeze,.3+power*.15);e.state='rest';e.wait=.4
    }
    const boss=s.boss
    if(boss&&boss.active)encounter.hit(blastDamage(Math.max(0,hypot(boss.x-x,boss.y-y)-boss.r)))
    for(const m of s.pumps)if(hypot(m.x-x,m.y-y)<sonic.radius)stopPump(m)
  }
  function shoot(){
    const {p,weapon:k}=s
    if(s.boss&&s.boss.active&&s.boss.state!=='fight')return
    if(p.dash||s.aimLock||!s.ammo[k]||(!k&&s.reload>0)||s.cd[k]>0)return
    const a=p.angle
    s.ammo[k]--;s.flash=.068;s.fired++;sound(['nail','rifle','spear','wave'][k])
    s.cd[k]=cadence[k]
    if(!k&&!s.ammo[0])reloadGun(true)
    if(s.lesson==='practice'&&s.ammo[0])lesson('reload')
    if(s.lesson==='burst'&&k===1)lesson('fight')
    s.shots.push({x:p.x+Math.cos(a)*10,y:p.y+Math.sin(a)*10,r:[4,4,6,8][k],k,a,v:[515,630,765,415][k],
      distance:0,len:[340,395,495,245][k],hit:[]})
    if(k>=2||k&&!s.ammo[k]){s.aimLock=true;s.shooting=false}
    if(k&&!s.ammo[k]){s.weapon=0;notice(weapons[k]+'耗尽，已切回铆钉枪',1.7)}
  }
  function bulletStep(dt){
    for(const b of s.shots){
      const j=b.v*dt;b.x+=Math.cos(b.a)*j;b.y+=Math.sin(b.a)*j;b.distance+=j
      b.done=!base(s,b.x,b.y,b.r)||b.distance>b.len||s.walls.some(w=>!w.gone&&w.k!=='net'&&collide(b,w))
      if(!b.done)for(const m of s.pumps)if(!m.rest&&hypot(m.x-b.x,m.y-b.y)<m.r+b.r){stopPump(m);b.done=true;break}
      if(!b.done)for(const e of s.enemies){
        const r=e.r+b.r,dx=b.x-e.x,dy=b.y-e.y
        if(e.hp<=0||Math.abs(dx)>r||Math.abs(dy)>r||dx*dx+dy*dy>r*r||b.hit.includes(e.id)||!visible(e))continue
        b.hit.push(e.id)
        if(b.k!==3)damage(e,[1,1,12][b.k])
        effect('pop',b.x,b.y,colors[b.k],.13,12)
        if(b.k!==2){
          // 直接击中时以目标中心起爆，擦到的相邻单位按距离衰减。
          if(b.k===3){b.x=e.x;b.y=e.y}
          b.done=true;break
        }
      }
      const target=s.boss
      if(!b.done&&target&&target.active&&!b.hit.includes('boss')&&hypot(b.x-target.x,b.y-target.y)<=b.r+target.r){
        b.hit.push('boss')
        if(b.k!==3)encounter.hit(b.k===2?12:1)
        effect('pop',b.x,b.y,colors[b.k],.13,12)
        b.done=b.k!==2
      }
      if(b.done&&b.k===3)shock(b.x,b.y)
      if(target&&target.active&&target.state!=='fight')return
    }
    s.shots=s.shots.filter(b=>!b.done)
  }
  function hurt(amount){
    const p=s.p
    if(p.inv||s.protected)return
    s.air=Math.max(0,s.air-amount);s.hits++;p.inv=1.18;s.knock=.27
    sound('hurt');notice('受击漏氧  −'+amount+'%',1.15)
    effect('pop',p.x,p.y,'#ff795a',.35,47);if(env.vibrate)env.vibrate()
  }
  function blocked(b){
    return !base(s,b.x,b.y,b.r)||s.walls.some(w=>!w.gone&&collide(b,w))
  }
  function enemyShot(b,dt){
    const step=Math.min(b.range,b.v*dt)
    b.x+=Math.cos(b.a)*step;b.y+=Math.sin(b.a)*step;b.life-=dt;b.range-=step
    if(!visible(b)){b.life=0;return}
    const p=s.p,dist=hypot(p.x-b.x,p.y-b.y),wall=blocked(b),hit=!wall&&dist<p.r+b.r
    if(!wall&&!hit&&b.range>0&&b.life>0)return
    b.life=0
    if(b.gun===3){
      effect('wave',b.x,b.y,'#ff816e',.34,44);effect('wave',b.x,b.y,'#ffcef6',.22,32)
      if(dist>44+p.r)return
      // 声爆碰壁后只伤及爆点这一侧的玩家。
      for(let i=1;i<6;i++)if(blocked({x:b.x+(p.x-b.x)*i/6,y:b.y+(p.y-b.y)*i/6,r:1}))return
      hurt(Math.max(1,Math.ceil(b.damage*(1-Math.max(0,dist-p.r-b.r)/44))))
    }else if(hit)hurt(b.damage)
    else effect('pop',b.x,b.y,'#ffaf67',.13,8)
  }
  function dartStep(dt){
    for(const b of s.darts){
      if(b.gun!=null){enemyShot(b,dt);continue}
      const speed=b.burst?200:178
      b.x+=Math.cos(b.a)*dt*speed;b.y+=Math.sin(b.a)*dt*speed;b.life-=dt
      if(blocked(b)||!visible(b))b.life=0
      if(b.life>0&&hypot(b.x-s.p.x,b.y-s.p.y)<b.r+s.p.r){hurt(b.burst?8:10);b.life=0}
    }
    s.darts=s.darts.filter(b=>b.life>0)
  }
  // 从蓄力开始锁定直线，全轮不再跟踪。警戒线和实弹都在货箱、岩壁或完整的网上停止。
  function squidStep(e,dist,dx,dy){
    if(e.state==='rest'){
      if(e.wait<=1e-8)e.state='patrol'
      return
    }
    if(e.state==='patrol'){
      e.angle=Math.atan2(dy,dx)
      if(dist>205||Math.abs(dx+40*s.lookX)>178)return
      const ux=Math.cos(e.angle),uy=Math.sin(e.angle)
      const probe={x:e.x,y:e.y,r:5}
      let len=0
      for(let j=4;j<=300;j+=4){
        probe.x=e.x+ux*j;probe.y=e.y+uy*j
        if(blocked(probe))break
        len=j
      }
      if(len<dist-4)return
      e.state='wind';e.wait=.8;e.rounds=3;e.lane=len
      return
    }
    if(e.wait>1e-8)return
    s.darts.push({x:e.x,y:e.y,a:e.angle,r:5,life:1.5,burst:true,inCut:e.inCut})
    sound('sting');e.rounds--
    e.state=e.rounds?'burst':'rest';e.wait=e.rounds?.3:2.2
  }
  const hostileActions={blocked,slide,sound}
  function enemyStep(e,dt){
    if(e.hp<=0)return
    e.flash=Math.max(0,e.flash-dt)
    if(e.fireFlash)e.fireFlash=Math.max(0,e.fireFlash-dt)
    if(e.training||s.protected)return
    if(e.freeze>0){e.freeze-=dt;return}
    const p=s.p,dx=p.x-e.x,dy=p.y-e.y
    if(dx*dx+dy*dy>430*430||!visible(e)){
      if((e.inCut||e.type===4||e.gun!=null)&&(e.state==='wind'||e.state==='burst')){e.state='patrol';e.rounds=0}
      return
    }
    const dist=hypot(dx,dy),range=e.type===2,fast=e.type===3
    e.wait-=dt;e.phase+=dt
    if(e.gun!=null)armed(e,s,dt,hostileActions)
    else if(e.type===4)squidStep(e,dist,dx,dy)
    else if(e.state==='wind'){
      if(e.wait<=0){
        if(range){
          s.darts.push({x:e.x,y:e.y,a:e.angle,r:6,life:2.24,inCut:e.inCut})
          e.state='rest';e.wait=1.66;sound('sting')
        }else{
          e.state='rush';e.wait=fast?.46:.61
          if(s.attackDelay<=0){sound('attack');s.attackDelay=.19}
        }
      }
    }else if(e.state==='rush'){
      const v=fast?410:e.elite?205:235
      if(slide(e,v*Math.cos(e.angle)*dt,v*Math.sin(e.angle)*dt)||e.wait<=0){e.state='rest';e.wait=fast?.72:1.22}
    }else if(e.state==='rest'){
      if(e.wait<=0)e.state='patrol'
    }else{
      e.angle=Math.atan2(dy,dx)
      let sight=e.reinforcement||Math.abs(dx)<(s.sea?215:290)&&dist<(range?298:fast?238:213)
      if(sight)for(let i=1;i<18;i++){
        const x=e.x+dx*i/18,y=e.y+dy*i/18
        if(!base(s,x,y,3)||s.walls.some(w=>!w.gone&&collide({x,y,r:4},w))){sight=false;break}
      }
      if(sight&&(range||dist<(fast?178:156))){e.state='wind';e.wait=range?.93:fast?.42:s.level===0?1.08:e.elite?.86:.74}
      else {
        const tx=sight?p.x:e.ox+Math.sin(e.phase*1.55+e.id)*(range?19:33),ty=sight?p.y:e.oy
        const sx=tx-e.x,sy=ty-e.y,l=Math.max(1,hypot(sx,sy)),v=(sight?(fast?108:e.elite?34:49):25)*dt
        slide(e,sx/l*v,sy/l*v)
      }
    }
    if(dist<p.r+e.r&&!p.inv){
      hurt(e.elite?14:fast?10:8)
      if(e.type===4)return
      e.state='rest';e.wait=1.55;e.rounds=0
      const away=Math.atan2(-dy,-dx)
      for(let j=0;j<13;j++)if(slide(e,Math.cos(away)*3.5,Math.sin(away)*3.5))break
    }
  }
  function revive(){
    if(s.mode!=='lost'||s.revives>=2||s.adBusy||s.rewardType==='none')return
    const player=s.p
    s.adBusy=true;s.adStatus='';sound('click')
    function done(ok,failed){
      if(!s.adBusy||s.mode!=='lost'||s.p!==player)return
      s.adBusy=false
      if(!ok){s.adStatus=failed?'视频暂不可用，次数未扣除':'未看完，次数未扣除';return}
      s.revives++;s.air=100;s.darts=[];s.p.inv=3;s.p.dash=0;s.p.boost=0
      s.mode='play';s.knock=0;controlsOff();music();sound('oxygen')
      effect('pop',s.p.x,s.p.y,'#72f8df',.55,70);notice('原地复活 · 满氧护盾已开启',2)
    }
    if(s.rewardType==='demo'){s.demoDone=done;s.demoTime=3}
    else {try{env.reward.play(done)}catch(_){done(false,true)}}
  }
  function closeDemo(){if(s.adBusy&&s.demoDone){const grant=s.demoTime<=0;s.demoDone(grant,false);s.demoDone=null}}
  function collect(item,dt){
    if(item.gone||item.hidden||item.inCut&&!visible(item))return
    const p=s.p,dist=hypot(p.x-item.x,p.y-item.y)
    if(item.kind==='relic'){
      if(dist<=34){
        item.gone=true;s.cacheMask|=item.bit
        const q=progress(s,s.level,true)
        s.findName=item.name;s.findLeft=2.25;s.findNumber=q.found
        sound('pickup');effect('pop',item.x,item.y,'#ffde78',.55,55)
      }
      return
    }
    if(item.dropped){
      item.age+=dt
      const k=item.gun
      if(item.age<.24||s.ammo[k]>=capacity[k])return
      if(dist>28){
        if(dist<(item.reinforcement?110:66)){
          item.x+=(p.x-item.x)*dt*7;item.y+=(p.y-item.y)*dt*7
        }
        return
      }
      const gain=Math.min(item.amount,capacity[k]-s.ammo[k])
      item.gone=true;s.salvaged++;s.ammo[k]+=gain;s.owned[k]=true
      if(!k)s.reload=0
      if(k&&!item.reinforcement&&!(s.intros&(1<<k))){
        s.lastGun=k;s.intros|=1<<k;save('intros',s.intros)
        s.mode='weapon';controlsOff();music()
      }
      sound('pickup');effect('pop',p.x,p.y,colors[k],.3,37)
      notice(weapons[k]+'  +'+gain+' 发',1.25)
      return
    }
    if(item.kind==='gun'){
      if(dist>44)return
      const k=item.gun;item.gone=true;s.owned[k]=true;s.ammo[k]=capacity[k];s.lastGun=k;s.pickupTime=3.3
      // 连射时只入袋，避免已按下的扳机误耗刚捡的弹药。
      const equip=!s.right&&!s.shooting&&!s.aiming&&!s.aimLock
      if((s.lesson==='cache'||s.catchup&&s.taught<8)&&k===1)lesson('equip')
      else if(equip)s.weapon=k
      if(s.catchup&&s.taught===8&&k===1&&s.weapon===1)lesson('burst')
      if(!(s.intros&(1<<k))){
        s.intros|=1<<k;save('intros',s.intros)
        s.mode='weapon';controlsOff();s.noticeTime=0;music()
      }
      sound('pickup');effect('pop',p.x,p.y,colors[k],.43,53);return
    }
    const bubble=item.kind==='bubble'
    if(bubble){
      item.age+=dt
      if(item.age<.23)return
      if(dist>27&&dist<(item.reinforcement?110:66)){item.x+=(p.x-item.x)*dt*7;item.y+=(p.y-item.y)*dt*7}
    }
    const teaching=bubble?s.lesson==='drop':s.lesson==='tank'
    if(dist>(bubble?27:32)||s.air>=99.95&&!teaching)return
    const value=item.reinforcement?s.battleGain:s.bubbleGain
    const gain=Math.min(100-s.air,bubble?value:100)
    item.gone=true;s.air+=gain;s.bonus+=gain
    if(bubble)s.bubbles++;else s.tanks++
    if(teaching)lesson(bubble?'approach':'exit')
    sound('oxygen');effect('pop',p.x,p.y,'#6efbf2',.5,55)
    s.effects=s.effects.filter(f=>f.type!=='text')
    effect('text',p.x,p.y,'#a4ffec',1.2,14,{text:bubble?(s.air>=99.95?'气泡 · 满氧':'气泡 +'+value+'%'):'氧气瓶 · 满氧'})
  }
  function finish(win){
    if(s.exploration)s.exploration.flush()
    controlsOff();s.mode=win?'win':'lost';s.screenStart=s.clock;music()
    if(win){
      s.berth={x:s.p.x,y:s.p.y};s.p.dash=0;sound('oxygen')
      s.arrivalAir=s.air;s.air=100;s.protected=true
      s.medals=[true,s.elapsed<=s.route.par&&!s.revives,!s.hits&&!s.revives];s.record=!s.best||s.elapsed<s.best
      if(s.record){s.bests[s.level]=s.best=s.elapsed;save(bestKey(s.level),s.best)}
      s.stamps[s.level]|=1|(s.medals[1]?2:0)|(s.medals[2]?4:0)
      save('stamps'+s.level,s.stamps[s.level])
      // 进舱结算，收藏和三枚邮戳分别累计，重玩不会抹掉已取得的成绩。
      s.album[s.level]|=s.cacheMask;save('album'+s.level,s.album[s.level])
      s.unlocked=Math.max(s.unlocked,Math.min(s.level+1,routes.length-1))
      save('open',s.unlocked);if(!s.replay||(+load('last')||0)===0)save('last',Math.min(s.level+1,s.unlocked))
      s.lesson=''
      if(s.level===0&&s.guide&&!s.replay){s.guide=false;save('guide','off')}
    }
    sound(win?(s.level===routes.length-1?'horn':'clear'):'lose')
  }
  // 训练按动作推进。等待时仍推进弹道与装填，避免整局暂停卡住下一步。
  function waiting(){return ['aim','fire','practice','reload','loading','dash','equip','burst'].includes(s.lesson)}
  function lessonStep(){
    const p=s.p,run=s.startY-p.y
    if(s.catchup&&!s.lesson){
      if(run>=240&&s.taught<3&&s.enemies.some(e=>e.training))lesson(s.taught<2?'aim':'fire')
      else if(run>=487&&s.taught<6)lesson('approach')
      else if(run>=760&&s.taught<7)lesson('cache')
      else if(run>=1040&&s.taught<9&&s.weapon===1)lesson('burst')
      else if(run>=1680&&s.taught<10&&!s.tanks)lesson('tank')
      else if(run>=1915&&s.taught<11)lesson('exit')
    }
    if(!s.lesson)return
    if(s.lesson==='move'&&run>=240)lesson('aim')
    if(s.lesson==='drop'&&run>=407)p.y=s.startY-407
    if(s.lesson==='approach'&&run>=654)lesson('dash')
    if(s.lesson==='cache'&&run>=1008)p.y=s.startY-1008
    if(s.lesson==='fight'&&run>=1680)lesson(s.tanks?'exit':'tank')
    if(s.lesson==='tank'&&run>=1900)p.y=s.startY-1900
  }
  function lessonHint(){
    const crab=s.enemies.find(e=>e.training),item=kind=>s.items.find(a=>a.kind===kind&&!a.gone)
    const hint=(step,key,text,control,target)=>({step,key,text,control,target})
    switch(s.lesson){
      case 'move':return hint(1,'move','向上拖动左摇杆','left')
      case 'aim':return hint(2,'aim','轻推右摇杆，瞄准机械蟹','right',crab)
      case 'fire':return hint(3,'fire','推到外圈，按住开火','right',crab)
      case 'practice':return hint(3,'fire',s.reload?'自动装填中':'推右摇杆，试射一发','right')
      case 'reload':return hint(4,'reload','点换弹，补满弹匣','reload')
      case 'loading':return hint(4,'loading','装填中，等待进度环转满','loading')
      case 'drop':return hint(5,'drop','拖动左摇杆，靠近氧气泡','left',item('bubble'))
      case 'approach':return hint(6,'approach','向前游到橙色拦网','left',{x:195,y:s.startY-731})
      case 'dash':return hint(6,'dash','点冲刺，撞破拦网','dash',{x:195,y:s.startY-731})
      case 'cache':return hint(7,'cache','游近武器箱，拾取步枪','left',item('gun'))
      case 'equip':return hint(8,'equip','点亮起的枪格，切换步枪','gun1')
      case 'burst':return hint(9,'fire','推住右摇杆，步枪连射','right',s.enemies.find(e=>e.hp>0))
      case 'fight':return hint(9,'fight','边游边射，避开红色冲撞线','both')
      case 'tank':return hint(10,'tank','靠近蓝色氧气瓶，回满氧气','left',item('tank'))
      case 'exit':return hint(11,'exit','游进中途补给舱，完成投递','left',s.goal)
    }
  }
  function nav(){
    const p=s.p
    if(s.sea)return s.sea.locate(p)
    const d=clamp(s.startY-p.y,0,s.route.length)
    return {d,remain:s.route.length-d}
  }
  function current(m){
    const {ux,uy}=m.axis,x=m.x-s.p.x,y=m.y-s.p.y,d=x*ux+y*uy
    return !m.rest&&d>0&&d<255&&Math.abs(x*uy-y*ux)<76
  }
  function optionalTip(){
    if(s.lesson||s.optedOut)return null
    const {d,remain}=nav()
    if(nearNet()&&!s.p.dash)return {bit:1,key:'dash',text:'点橙色冲刺键，撞破拦网'}
    if(remain<228)return {bit:2,key:'exit',text:'游进绿色舱门，补满氧气并存档'}
    if(s.pumps.some(current))return {bit:4,key:'fire',text:'瞄准橙色阀门开火，暂时关掉水流'}
    if(!(s.hints&16)||s.tipLeft>0&&s.tipKey==='loot'){
      if(s.items.some(a=>a.dropped&&!a.gone&&hypot(a.x-s.p.x,a.y-s.p.y)<166&&visible(a)))return {bit:16,key:'loot',text:'靠近掉落的枪，补充同款弹药'}
    }
    if(s.level===1&&d>96&&d<240&&!s.owned[2])return {bit:8,key:'cache',text:'靠近亮起的武器箱，拾取穿甲枪'}
    return null
  }
  function getHint(){
    if(s.boss&&s.boss.active)return null
    if(s.lesson&&['ready','play'].includes(s.mode))return lessonHint()
    if(s.mode!=='play')return null
    const h=optionalTip()
    if(!h)return null
    if(s.hints&h.bit)return s.tipLeft>0&&s.tipKey===h.key?h:null
    s.tipLeft=2.8;s.tipKey=h.key;s.hints|=h.bit;save('hints',s.hints)
    return h
  }
  function tick(dt){
    s.clock+=dt
    if(s.mode==='transit'){
      s.transit+=dt/(s.level===3?4:1.2)
      if(s.transit>=1-1e-8)skipTransit()
      return
    }
    if(s.adBusy&&s.demoDone)s.demoTime=Math.max(0,s.demoTime-dt)
    if(s.mode==='win'){
      const k=clamp((s.clock-s.screenStart)/.62,0,1),q=1-(1-k)**2
      s.p.x=s.berth.x+(s.goal.x-s.berth.x)*q;s.p.y=s.berth.y+(s.goal.y-s.berth.y)*q
    }
    if(s.mode==='ready')s.noticeTime=Math.max(0,s.noticeTime-dt)
    if(s.mode!=='play')return
    for(const k of ['findLeft','tipLeft','noticeTime','attackDelay','pickupTime','flash','knock'])s[k]=Math.max(0,s[k]-dt)
    const p=s.p
    const boss=s.boss
    if(boss&&boss.active){
      if(!encounter.step(dt))return
      if(s.air<=0){finish(false);return}
    }
    const hold=waiting(),free=hold||s.lesson&&!['fight','tank','exit'].includes(s.lesson)&&!s.mx&&!s.my&&!p.dash
    if(!free)s.elapsed+=dt
    s.protected=inside(s.home,p.x,p.y)
    s.air=s.protected?100:Math.max(0,s.air-(free?0:dt*s.route.drain))
    if(!s.air){finish(false);return}
    if(s.air<=10&&Math.ceil(s.air)<s.timeLow){sound('low');s.timeLow=Math.ceil(s.air)}
    if(s.air>10)s.timeLow=11
    p.inv=Math.max(0,p.inv-dt);p.boost=Math.max(0,p.boost-dt)
    for(let k=0;k<4;k++)s.cd[k]=Math.max(0,s.cd[k]-dt-1e-10)
    if(s.reload>0){s.reload=Math.max(0,s.reload-dt-1e-10);if(s.reload===0){s.ammo[0]=12;sound('ready');if(s.lesson==='loading')lesson('drop')}}
    for(const m of s.pumps){
      m.rest=Math.max(0,m.rest-dt)
      if(m.rest)continue
      m.phase+=dt
      if(!p.dash&&current(m)){
        const d=-dt*(m.force+7*Math.sin(m.phase*4))
        slide(p,d*m.axis.ux,d*m.axis.uy)
      }
    }
    if(p.dash>0){
      const d=500*Math.min(dt,p.dash)
      slide(p,Math.cos(p.dir)*d,Math.sin(p.dir)*d,true);p.dash=Math.max(0,p.dash-dt)
    }else{
      const v=96*dt
      if(!hold){
        slide(p,s.mx*v,s.my*v)
        if(s.lesson==='move'&&Math.abs(p.x-195)>49)p.x=clamp(p.x,146,244)
      }
      if(s.shooting)shoot()
    }
    if(s.sea&&(s.mx||s.my)){
      s.lookX+=(s.mx-s.lookX)*dt*4.1;s.lookY+=(s.my-s.lookY)*dt*4.1
    }
    if(s.exploration){
      s.exploration.visit()
      for(const b of s.sea.branches)if(!b.visited&&hypot(b.room.x-p.x,b.room.y-p.y)<70){
        b.visited=true
        if(b.reserve)b.reserve.hidden=false
      }
    }
    if(boss&&boss.state==='waiting'&&nav().remain<=535){encounter.enter();return}
    if((!boss||boss.state==='dead')&&inside(s.goal,p.x,p.y)){finish(true);return}
    s.protected=inside(s.home,p.x,p.y);if(s.protected)s.air=100
    lessonStep()
    for(const item of s.items){collect(item,dt);if(s.mode==='weapon')return}
    if(boss&&boss.active)s.items=s.items.filter(a=>!a.gone&&a.age<15)
    bulletStep(dt)
    if(boss&&boss.active&&boss.state!=='fight')return
    if(!hold){dartStep(dt);for(const e of s.enemies)enemyStep(e,dt)}
    s.enemies=s.enemies.filter(e=>e.hp>0)
    s.effects=s.effects.filter(f=>(f.life-=dt)>0)
    if(s.air<=0){finish(false);return}

  }
  if(env.tutorial)reset(0,!!load('guide')||!!s.unlocked)
  else reset(clamp(Math.floor(+load('last')||0),0,s.unlocked))
  return Object.assign(s,{next,skipTransit,visible,progress:(i=s.level,live=true)=>progress(s,i,live),reset,begin,aim,off,move,choose,optIn,understood,nav,canReload,nearNet,dash,tick,pause,resume,controlsOff,notice,toggle,skip,training,reloadGun:()=>reloadGun(false),getHint,revive,closeDemo,click:()=>sound('click')})
}
module.exports=createDive
