(function(root){
'use strict';
const Rules=typeof module!=='undefined'&&module.exports?require('./animation-rules.js'):root.DebtKnightAnimationRules;
const World=typeof module!=='undefined'&&module.exports?require('./world.js'):root.DebtKnightWorld;
const Maps=typeof module!=='undefined'&&module.exports?require('./maps.js'):root.DebtKnightMaps;
const Armory=typeof module!=='undefined'&&module.exports?require('./armory.js'):root.DebtKnightArmory;
const Weapons=typeof module!=='undefined'&&module.exports?require('./weapons.js'):root.DebtKnightWeapons;
const Dash=typeof module!=='undefined'&&module.exports?require('./dash.js'):root.DebtKnightDash;
const Bosses=typeof module!=='undefined'&&module.exports?require('./bosses.js'):root.DebtKnightBosses;
const Encounters=typeof module!=='undefined'&&module.exports?require('./encounters.js'):root.DebtKnightEncounters;
const {W,H,VIEW_W,VIEW_H,MARGIN,MAX_ENEMIES}=World,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const UPGRADES=[
{id:'edge',name:'벼린 칼날',icon:'⌁',tag:'공격',desc:'기본 공격 피해량 +25%. 특수 공격 피해량도 함께 증가합니다.',max:4,apply:p=>{p.damage*=1.25}},
{id:'haste',name:'빠른 검격',icon:'»',tag:'공격',desc:'기본 공격 간격 15% 감소. 더 빠르게 빈틈을 만듭니다.',max:4,apply:p=>p.attackDelay*=.85},
{id:'reach',name:'긴 칼날',icon:'⟋',tag:'범위',desc:'기본 공격 범위 +22, 동시에 공격할 수 있는 적 +1.',max:3,apply:p=>{p.range+=22;p.cleave++}},
{id:'vital',name:'기사의 맹세',icon:'♜',tag:'생존',desc:'최대 체력 +25, 체력 35 회복. 위태로운 전선을 다시 세웁니다.',max:3,apply:p=>{p.maxHp+=25;p.hp=Math.min(p.maxHp,p.hp+35)}},
{id:'stride',name:'가벼운 발걸음',icon:'⌁',tag:'이동',desc:'이동 속도 +12%, 경험치 획득 범위 +25.',max:3,apply:p=>{p.speed*=1.12;p.magnet+=25}},
{id:'armor',name:'성채의 갑옷',icon:'◇',tag:'방어',desc:'받는 피해 15% 감소. 피해를 받은 뒤 무적 시간 +0.15초.',max:3,apply:p=>{p.armor*=.85;p.invulnDuration+=.15}},
{id:'greed',name:'위험한 계약',icon:'✦',tag:'계약',desc:'대시 경로와 연속 검격의 피해 +25%. 사용할 때 빚이 2 쌓입니다.',max:2,apply:p=>{p.dashDamage*=1.25;p.debtCost=2}},
{id:'mercy',name:'정산 유예',icon:'◈',tag:'계약',desc:'정산 때 빚으로 나타나는 추가 적 25% 감소. 정산 직후 체력 8 회복.',max:3,apply:p=>{p.debtRate*=.75;p.settleHeal+=8}},
{id:'resolve',name:'다시 일어서는 힘',icon:'✚',tag:'회복',desc:'체력이 낮을 때 더 든든하게. 5초마다 체력을 2씩 회복합니다.',max:3,apply:p=>p.regen+=.4},
{id:'siphon',name:'계약의 온기',icon:'♡',tag:'계약',desc:'계약 대시 사용 시 체력 3 회복. 대시의 재사용 대기시간은 3초입니다.',max:3,apply:p=>{p.borrowHeal+=3}},
{id:'magnet',name:'수집가의 인장',icon:'◎',tag:'성장',desc:'경험치 획득 범위 +55, 경험치 획득량 +15%.',max:2,apply:p=>{p.magnet+=55;p.xpRate+=.15}}
];
for(const u of UPGRADES)u.name=Armory.STAT_NAMES[u.id]||u.name;
class Engine{
 constructor(opts={}){this.emit=opts.emit||(()=>{});this.random=opts.random||Math.random;this.map=Maps.mapById(opts.mapId);this.mode=Maps.modeById(opts.modeId);this.mapId=this.map.id;this.modeId=this.mode.id;this.duration=this.mode.duration;this.reset()}
 reset(){this.time=0;this.status='playing';this.paused=false;this.kills=0;this.debt=0;this.totalDebt=0;this.settledDebt=0;this.settlements=0;this.maxDebt=0;this.nextSettlement=45;this.spawnClock=.2;this.spawnQueue=[];this.debtQueue=[];this.nextPack=24;this.packSerial=0;this.breathUntil=0;this.attackClock=.3;this.burstCooldown=0;this.pendingLevels=0;this.level=1;this.xp=0;this.xpNeed=7;this.upgrades={};this.enemies=[];this.bullets=[];this.orbs=[];this.fx=[];this.texts=[];this.corpses=[];this.visualTime=0;this.hitstop=0;this.final=false;this.phase=0;this.id=0;this.shake=0;this.lastBorrow=-10;this.player={x:W/2,y:H/2,r:16,hp:100,maxHp:100,speed:205,damage:24,attackDelay:.65,range:137,cleave:3,armor:1,invuln:0,invulnDuration:.85,magnet:120,xpRate:1,burstDamage:72,burstRange:285,burstDelay:4.5,debtCost:1,debtRate:1,settleHeal:0,borrowHeal:0,regen:0,angle:0,walk:0,moving:false,vx:0,vy:0,moveSpeed:0,direction:'right',moveDirection:'right',animDirection:'right',poseSerial:0,facing:1,anim:'idle',animTime:0,animDuration:0,attackAngle:0,pendingAttack:false,pendingBurst:false,attackHitAt:0,burstHitAt:Rules.SKILL_DURATION*Rules.SKILL_CONTACT};this.camera=World.cameraAt(this.player);Armory.reset(this);Dash.reset(this);Bosses.reset(this);Encounters.reset(this);}
 rand(a,b){return a+(b-a)*this.random()}
 event(type,data={}){this.emit(type,data)}
 extraCount(debt=this.debt){return Math.min(14,Math.ceil(debt*2*this.player.debtRate))}
 spawn(type=null,debt=false,side=null,entry=null,grace=.7){
  if(this.enemies.filter(e=>e.hp>0).length>=MAX_ENEMIES)return null;
  const stage=World.STAGES[this.phase],ranged=this.enemies.filter(e=>e.hp>0&&e.type===2).length;
  let kind=typeof type==='string'?type:type===0?'imp':type===1?'charger':type===2?'mage':World.pickKind(this.phase,this.random,ranged);
  if(!World.KINDS[kind])return null;
  if(World.KINDS[kind].type===2&&ranged>=stage.ranged)kind=World.pickKind(this.phase,this.random,ranged);
  const point=entry||World.spawnPoint(this.player,this.camera,this.random,side);if(!point)return null;
  const {x,y}=point,k=World.KINDS[kind];
  const e={...k,...Maps.enemySkin(this.mapId,kind,k),id:++this.id,x,y,kind,r:(k.type===1?23:16)*k.scale,maxHp:k.hp,debt,hit:0,age:0,farTime:0,phase:'move',clock:this.rand(1.7,3.8),dirX:0,dirY:0,shoot:this.rand(1.7,3),spawn:grace,angle:0,lastX:x,lastY:y,moveSpeed:0,moving:false,facing:1,walk:0,attackCooldown:.5,attackTime:0,strikeDone:false,castTime:0,castDone:false};
  this.enemies.push(e);this.fx.push({type:'summon',x,y,life:grace,max:grace,color:debt?'#d38b6c':k.color,r:30});return e;
 }
 queueDebt(n){Encounters.queueContract(this,n);this.flushDebt();}
 flushDebt(){while(this.debtQueue.length&&this.enemies.filter(e=>e.hp>0).length<MAX_ENEMIES){const q=this.debtQueue[0],e=this.spawn(typeof q==='string'?q:q.kind,true,q.side??null,q.point,q.warning);if(!e)break;if(typeof q==='object'){e.contractId=q.contractId;e.spawn=q.warning+q.delay;}e.xp=0;this.debtQueue.shift();}}
 relocate(e){
  const point=World.spawnPoint(this.player,this.camera,this.random);if(!point)return;
  e.x=point.x;e.y=point.y;e.lastX=e.x;e.lastY=e.y;e.spawn=.8;e.phase='move';e.farTime=0;e.clock=this.rand(1.8,3);e.shoot=this.rand(1.8,3);e.attackCooldown=.7;
  this.fx.push({type:'summon',x:e.x,y:e.y,life:.7,max:.7,color:e.color,r:30});
 }
 updateDirector(dt){
  const phase=World.stageAt(this.time);
  if(phase!==this.phase){this.phase=phase;const stage=World.STAGES[phase];this.event('phase',{phase,...Maps.phaseInfo(this.mapId,phase)});
   const intro={1:['charger'],2:['mage'],3:['raider','raider'],4:['veteran'],5:['stalker','warlock'],6:['reaper','bulwark','oracle']}[phase]||[];
   for(const kind of intro)this.spawnQueue.push({delay:.3+this.spawnQueue.length*.3,kind});
  }
  if(this.time>=this.nextSettlement&&this.nextSettlement<=this.duration)this.settle();
  Bosses.director(this);
  if(this.time>=this.duration&&!this.final){this.final=true;this.spawnQueue=[];this.event('final');}
  this.flushDebt();if(this.final)return;
  const stage=World.STAGES[this.phase],normal=()=>this.enemies.filter(e=>e.hp>0&&!e.debt).length;
  Encounters.openingPatrol(this,stage.cap);
  if(this.mapId==='fortress'&&this.time<39)this.nextPack=Math.max(this.nextPack,51);
  for(const q of this.spawnQueue)q.delay-=dt;
  for(const q of this.spawnQueue)if(q.delay<=0){if(normal()<stage.cap)this.spawn(q.kind||null,false,q.side??null);q.done=true;}
  this.spawnQueue=this.spawnQueue.filter(q=>!q.done);
  if(this.time>=this.nextPack&&this.encounter.intensity>=.7){this.nextPack=Math.max(this.nextPack+26,this.time+18);this.packSerial++;const side=this.packSerial%2?2:3,flank=this.packSerial%4<2?0:1;
   for(let i=0;i<stage.pack;i++)this.spawnQueue.push({delay:i*.24,side:i%3===0?flank:side});
   this.breathUntil=this.time+2.3;this.event('wave',{count:stage.pack});
  }
  this.spawnClock-=dt;
  if(this.spawnClock<=0){const nearby=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.player.x,e.y-this.player.y)<650).length;
   this.spawnClock=stage.interval/Math.max(.2,this.encounter.intensity)*(nearby<5?.75:1)*(this.time<this.breathUntil?2.6:1);
   if(normal()<stage.cap&&!(this.mapId==='fortress'&&this.encounter.contracts.some(c=>c.gates&&this.time-c.at<3)))this.spawn();
  }
 }
 harm(amount,source={}){const p=this.player;if(p.dash||p.invuln>0||this.status!=='playing')return;const n=Math.max(1,Math.round(amount*p.armor*Encounters.reduction(this)));p.hp=Math.max(0,p.hp-n);this.damageTaken+=n;this.lastHarm={time:this.time,amount:n,kind:source.kind||'접촉',name:source.name||'적',x:source.x??p.x,y:source.y??p.y};p.invuln=p.invulnDuration;this.shake=7;this.texts.push({x:p.x,y:p.y-45,text:'−'+n,color:'#ff8e8e',life:.8,max:.8});if(p.anim!=='skill'&&p.anim!=='attack')this.setAction('hurt',.3);this.event('hurt',{x:p.x,y:p.y});if(p.hp<=0){p.pendingAttack=false;p.pendingBurst=false;this.setAction('death',.7);this.finish(false)}}
 damageEnemy(e,amount,knock=0,impactAngle=null){if(e.hp<=0)return;e.hp-=amount;e.hit=.13;if(e.boss)knock*=.12;const dx=e.x-this.player.x,dy=e.y-this.player.y,d=Math.hypot(dx,dy)||1;e.impactAngle=impactAngle??Math.atan2(dy,dx);e.x=clamp(e.x+dx/d*knock,MARGIN,W-MARGIN);e.y=clamp(e.y+dy/d*knock,MARGIN,H-MARGIN);Encounters.damageText(this,e,amount);if(e.hp<=0){if(e.boss)Bosses.killed(this,e);Encounters.kill(this,e);this.kills++;if(e.xp>0&&!e.debt)this.orbs.push({x:e.x,y:e.y,val:e.xp,heal:false,age:0});if(!e.debt&&!e.boss&&this.random()<.055)this.orbs.push({x:e.x+8,y:e.y+5,val:9,heal:true,age:0});this.fx.push({type:'death',x:e.x,y:e.y,life:.35,max:.35,color:e.color,r:22});const duration=e.boss?.82:.46;this.corpses.push({x:e.x,y:e.y,actor:{...e},age:0,duration,life:duration});this.hitstop=Math.max(this.hitstop,.006);this.event('kill',{x:e.x,y:e.y,type:e.type})}}
 setAction(name,duration,direction=null){const p=this.player;p.animDirection=direction||p.direction;p.direction=p.animDirection;p.poseSerial++;p.anim=name;p.animTime=0;p.animDuration=duration;}
 attack(x,y){if(this.status!=='playing'||this.paused||this.pendingLevels||this.dashRewards||this.player.dash||!Number.isFinite(x)||!Number.isFinite(y))return false;Encounters.aim(this,x,y);const fired=Weapons.manual(this,x,y);if(fired)this.tutorial.attacked=true;return fired;}
 dashChoices(){return Dash.options(this)}
 chooseDash(id){return Dash.choose(this,id)}
 resolveAttack(){const p=this.player;p.pendingAttack=false;let hit=0;for(const e of this.enemies){if(e.hp<=0||e.spawn>0||Math.hypot(e.x-p.x,e.y-p.y)>p.range+e.r)continue;const a=Math.atan2(e.y-p.y,e.x-p.x),diff=Math.atan2(Math.sin(a-p.attackAngle),Math.cos(a-p.attackAngle));if(Math.abs(diff)<1.35&&hit<p.cleave){this.damageEnemy(e,p.damage,13);hit++;}}
  this.fx.push({type:'slash',x:p.x,y:p.y,angle:p.attackAngle,r:p.range,life:.24,max:.24,color:'#9ce4d7'});if(hit){this.hitstop=Math.max(this.hitstop,.035);this.shake=Math.max(this.shake,2.5);}
  this.event('attack',{x:p.x,y:p.y,angle:p.attackAngle,hit});
 }
 borrow(input){return Dash.borrow(this,input)}
 advanceVisual(dt){this.visualTime+=dt;const p=this.player;p.animTime+=dt;for(const c of this.corpses){c.age+=dt;c.life-=dt;}this.corpses=this.corpses.filter(c=>c.life>0);if(this.status!=='playing'){for(const f of this.fx)f.life-=dt;this.fx=this.fx.filter(f=>f.life>0);}}
 settle(){const d=this.debt,n=this.extraCount();this.settlements++;this.settledDebt+=d;this.debt=0;this.nextSettlement+=45;this.player.hp=Math.min(this.player.maxHp,this.player.hp+this.player.settleHeal);this.queueDebt(n);this.event('settle',{debt:d,count:n});this.fx.push({type:'settle',x:this.player.x,y:this.player.y,r:650,life:.8,max:.8,color:'#dfab68'})}
 gainXp(n){this.xp+=n*this.player.xpRate;while(this.xp>=this.xpNeed){this.xp-=this.xpNeed;this.level++;this.pendingLevels++;this.xpNeed=7+Math.floor((this.level-1)*3.5+.16*Math.max(0,this.level-10)**2)}}
 choices(){return Armory.choices(this,UPGRADES)}
 choose(id){return Armory.choose(this,id,UPGRADES)}
 reroll(){return Armory.reroll(this,UPGRADES)}
 canReroll(){return Armory.canReroll(this,UPGRADES)}
 discardWeapon(uid){return Armory.discard(this,uid)}
 finish(win){if(this.status!=='playing')return;this.status=win?'won':'lost';this.event('end',{win})}
 update(dt,input={x:0,y:0}){if(this.status!=='playing'||this.paused||this.pendingLevels>0||this.dashRewards>0)return;if(this.final&&this.bossesSpawned===this.duration/120&&!this.enemies.some(e=>e.boss&&e.hp>0)&&!this.pendingLevels&&!this.dashRewards&&this.status==='playing'){this.finish(true);return;}dt=clamp(dt,0,.05);this.advanceVisual(dt);this.time+=dt;Armory.tick(this);const p=this.player;if(p.pendingAttack&&p.animTime>=p.attackHitAt)this.resolveAttack();if(p.animDuration>0&&p.animTime>=p.animDuration){p.anim='idle';p.animTime=0;p.animDuration=0;p.poseSerial++;p.direction=p.moving?p.moveDirection:p.animDirection;}p.invuln=Math.max(0,p.invuln-dt);this.burstCooldown=Math.max(0,this.burstCooldown-dt);this.shake=Math.max(0,this.shake-dt*24);p.hp=Math.min(p.maxHp,p.hp+p.regen*dt);
 let ix=input.x||0,iy=input.y||0;const il=Math.hypot(ix,iy);if(il>1){ix/=il;iy/=il;}
 const moveScale=p.anim==='skill'?.4:p.anim==='attack'?.88:1;
 const tx=ix*p.speed*moveScale*Encounters.speed(this),ty=iy*p.speed*moveScale*Encounters.speed(this),smooth=1-Math.exp(-dt*(il>.05?25:35));
 p.vx+=(tx-p.vx)*smooth;p.vy+=(ty-p.vy)*smooth;if(il<.05&&Math.hypot(p.vx,p.vy)<2){p.vx=0;p.vy=0;}
 const oldX=p.x,oldY=p.y;const dashing=Dash.move(this,dt);if(!dashing){p.x=clamp(p.x+p.vx*dt,MARGIN,W-MARGIN);p.y=clamp(p.y+p.vy*dt,174,H-112);}
 if(p.x===MARGIN||p.x===W-MARGIN)p.vx=0;if(p.y===174||p.y===H-112)p.vy=0;
 const distance=Math.hypot(p.x-oldX,p.y-oldY);p.moveSpeed=distance/(dt||1);p.moving=p.moveSpeed>7;p.walk+=distance/205;
 if(il>.05){this.lastMove={x:ix,y:iy};p.moveDirection=Rules.directionFor(ix,iy,p.moveDirection);if(p.anim==='idle'){p.direction=p.moveDirection;p.angle=Math.atan2(iy,ix);p.facing=p.direction==='left'?-1:1;}}

 this.camera=World.cameraAt(p);
 Encounters.update(this,dt);
 this.updateDirector(dt);
 Weapons.update(this,dt);
 if(!dashing)Dash.update(this,dt);
 if(this.pendingLevels||this.dashRewards){this.enemies=this.enemies.filter(e=>e.hp>0);return;}
 Bosses.tick(this,dt);
 for(const e of this.enemies){if(e.hp<=0)continue;e.age+=dt;e.attackCooldown=Math.max(0,e.attackCooldown-dt);e.lastX=e.x;e.lastY=e.y;e.hit=Math.max(0,e.hit-dt);e.spawn-=dt;if(e.spawn>0)continue;
  if(e.boss){Bosses.update(this,e,dt);continue;}if((e.impactUntil||0)>this.time)continue;
  const far=!World.visible(e.x,e.y,this.camera,200)&&Math.hypot(e.x-p.x,e.y-p.y)>950;e.farTime=far?(e.farTime||0)+dt:0;if(e.farTime>(this.final?.8:2.5)){this.relocate(e);continue;}
  let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;const terrain=Encounters.enemySpeed(this,e);e.angle=Math.atan2(dy,dx);e.facing=dx<0?-1:1;
  if(e.type===1){e.clock-=dt;if(e.phase==='move'&&e.clock<=0&&d<520){e.phase='windup';e.clock=.85;e.dirX=dx/d;e.dirY=dy/d;this.event('chargeWarning',{x:e.x,y:e.y})}
  if(e.phase==='windup'){if(e.clock<=0){e.phase='charge';e.clock=.68;this.event('charge',{x:e.x,y:e.y})}}
  else if(e.phase==='charge'){e.x+=e.dirX*e.chargeSpeed*dt;e.y+=e.dirY*e.chargeSpeed*dt;if(e.clock<=0||e.x<MARGIN||e.x>W-MARGIN||e.y<MARGIN||e.y>H-MARGIN){e.phase='recover';e.clock=.75}}
  else if(e.phase==='recover'){if(e.clock<=0){e.phase='move';e.clock=this.rand(2.6,4)}}
  else{e.x+=dx/d*e.speed*terrain*dt;e.y+=dy/d*e.speed*terrain*dt}}
  else if(e.type===2){
   if(e.phase==='cast'){e.castTime+=dt;if(e.castTime>=Rules.TIMES.cast6[3]*.62&&!e.castDone){e.castDone=true;const aim=e.castAngle??Math.atan2(p.y-e.y,p.x-e.x);for(let j=0;j<e.shots;j++){const a=aim+(j-(e.shots-1)/2)*.28;this.bullets.push({x:e.x,y:e.y-16,vx:Math.cos(a)*e.shotSpeed,vy:Math.sin(a)*e.shotSpeed,r:7,damage:e.damage,life:5,sourceName:e.name,friendly:false,color:e.projectileColor});}this.event('shot',{x:e.x,y:e.y});}if(e.castTime>=.62){e.phase='move';e.shoot=this.rand(2.4,3.5);}}
   else{if(d>(this.final?100:265)){e.x+=dx/d*e.speed*terrain*dt;e.y+=dy/d*e.speed*terrain*dt;}else if(!this.final&&d<170){e.x-=dx/d*e.speed*.7*terrain*dt;e.y-=dy/d*e.speed*.7*terrain*dt;}e.shoot-=dt;if(e.shoot<=0&&d<590){e.phase='cast';e.castTime=0;e.castDone=false;e.castAngle=Math.atan2(p.y-e.y,p.x-e.x);this.event('enemyCast',{x:e.x,y:e.y});}}
  }
  else{
   if(e.phase==='strike'){e.attackTime+=dt;if(e.attackTime>=Rules.TIMES.claw6[3]*.52&&!e.strikeDone){e.strikeDone=true;if(d<e.r+p.r+23){this.harm(e.damage,{name:e.name,kind:e.phase==='charge'?'돌진':e.phase==='strike'?'근접 공격':'접촉',x:e.x,y:e.y});this.event('claw',{x:e.x,y:e.y});}}if(e.attackTime>=.52){e.phase='move';e.attackCooldown=.55;}}
   else if(d<e.r+p.r+18&&e.attackCooldown<=0){e.phase='strike';e.attackTime=0;e.strikeDone=false;}
   else{const flank=['stalker','reaper'].includes(e.kind)&&d>140&&d<410?(e.id%2?1:-1)*.62:0,pace=1/Math.hypot(1,flank);e.x+=(dx/d-dy/d*flank)*e.speed*terrain*pace*dt;e.y+=(dy/d+dx/d*flank)*e.speed*terrain*pace*dt;}
  }
  e.x=clamp(e.x,MARGIN,W-MARGIN);e.y=clamp(e.y,MARGIN,H-MARGIN);if(Math.hypot(e.x-p.x,e.y-p.y)<e.r+p.r)this.harm(e.damage,{name:e.name,kind:e.phase==='charge'?'돌진':e.phase==='strike'?'근접 공격':'접촉',x:e.x,y:e.y});if(this.status!=='playing')break;
 }
 for(const e of this.enemies){const distance=Math.hypot(e.x-e.lastX,e.y-e.lastY);e.moveSpeed=distance/(dt||1);e.moving=e.moveSpeed>2;e.walk+=distance/55;}
 // Soft separation keeps enemy groups readable without rigid-body physics.
 for(let i=0;i<this.enemies.length;i++){const a=this.enemies[i];if(a.hp<=0||a.phase==='charge'||a.boss)continue;for(let j=i+1;j<this.enemies.length;j++){const b=this.enemies[j];if(b.hp<=0||b.phase==='charge'||b.boss)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,limit=(a.r+b.r)*.82;if(d<limit){const push=(limit-d)*.14;dx/=d;dy/=d;a.x-=dx*push;a.y-=dy*push;b.x+=dx*push;b.y+=dy*push}}}
 for(const e of this.enemies){e.x=clamp(e.x,MARGIN,W-MARGIN);e.y=clamp(e.y,MARGIN,H-MARGIN);}
 for(const b of this.bullets){if(b.friendly){Weapons.projectile(this,b,dt);}else{const old={x:b.x,y:b.y};b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(Dash.segment(p,old,b)<p.r+b.r){this.harm(b.damage,{name:b.sourceName||'사격수',kind:'탄환',x:b.x,y:b.y});b.life=0}}}

 this.bullets=this.bullets.filter(b=>b.life>0&&b.x>20&&b.x<W-20&&b.y>20&&b.y<H-20);
 for(const o of this.orbs){o.age=(o.age||0)+dt;const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy)||1;if(!o.heal&&o.age>9&&d>p.magnet+35)o.returning=true;if(d<p.magnet||this.final||o.returning){const v=this.final?760:o.returning?430:clamp(200+(p.magnet-d)*3,120,650);o.x+=dx/d*v*dt;o.y+=dy/d*v*dt}if(d<23){o.used=true;if(o.heal){p.hp=Math.min(p.maxHp,p.hp+o.val);this.texts.push({x:p.x,y:p.y-45,text:'+'+o.val,color:'#8bdba0',life:.8,max:.8})}else this.gainXp(o.val);this.event(o.heal?'heal':'pickup')}}
 this.orbs=this.orbs.filter(o=>!o.used);while(this.orbs.length>350){const i=this.orbs.findIndex(o=>!o.heal),j=this.orbs.findIndex((o,n)=>n>i&&!o.heal);if(i<0||j<0)break;this.orbs[i].val+=this.orbs[j].val;this.orbs.splice(j,1);}
 this.enemies=this.enemies.filter(e=>e.hp>0);for(const a of this.fx)a.life-=dt;this.fx=this.fx.filter(a=>a.life>0);for(const t of this.texts){t.life-=dt;t.y-=dt*28}this.texts=this.texts.filter(t=>t.life>0);
 if(this.final&&this.bossesSpawned===this.duration/120&&!this.enemies.some(e=>e.boss&&e.hp>0)&&!this.pendingLevels&&!this.dashRewards&&this.status==='playing')this.finish(true)
 }
}
const api={Engine,UPGRADES,W,H,VIEW_W,VIEW_H,clamp,Armory,Weapons};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

