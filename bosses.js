(function(root){
'use strict';
const World=typeof module!=='undefined'&&module.exports?require('./world.js'):root.DebtKnightWorld;
const Dash=typeof module!=='undefined'&&module.exports?require('./dash.js'):root.DebtKnightDash;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const THEMES={
 fortress:{names:['철문을 지키는 집행관','금서의 징수관','잿빛 계약왕'],color:'#e5ba73',body:'#536475',dark:'#202c3b',motif:'crown',patterns:['rush','cleave','fan']},
 jungle:{names:['뿌리 제단의 파수꾼','독화의 대주술사','녹음의 고대왕'],color:'#b8e477',body:'#527b58',dark:'#243b2d',motif:'antler',patterns:['roots','fan','cleave']},
 abyss:{names:['산호 왕도의 수문장','잔광의 심해사제','심연의 왕'],color:'#84dcec',body:'#567a9e',dark:'#233750',motif:'coral',patterns:['fan','tide','rush']},
 confluence:{names:['쌍류의 문지기','불꽃과 물결의 사제','균형의 신전왕'],color:'#96e5dd',body:'#a0aeae',dark:'#394c58',motif:'halo',patterns:['roots','rush','tide']}
};
const HEALTH=[1250,3900,11500,17500,23500,31000];
function reset(g){g.nextBoss=120;g.bossesSpawned=0;g.bossKills=0;g.bossHazards=[];g.bossHistory=[];}
function spawn(g){
 if(g.enemies.filter(e=>e.hp>0).length>=World.MAX_ENEMIES)return false;
 const rank=++g.bossesSpawned,t=THEMES[g.mapId],p=g.player,a=(rank*.7+g.random())*TAU;
 const x=clamp(p.x+Math.cos(a)*350,100,World.W-100),y=clamp(p.y+Math.sin(a)*300,190,World.H-130),hp=HEALTH[rank-1];
 const e={id:++g.id,kind:'boss',boss:true,mapId:g.mapId,name:t.names[Math.min(2,rank-1)]+(rank>3?' · 각성':''),rank,type:0,hp,maxHp:hp,r:39,scale:1.85,tier:0,color:t.color,damage:14+rank*2,xp:0,speed:83+rank*2,x,y,lastX:x,lastY:y,age:0,spawn:1.4,hit:0,walk:0,attackCooldown:1,phase:'move',clock:1.3,cycle:0,angle:0,facing:1,farTime:0};
 g.enemies.push(e);g.nextBoss+=120;g.bossHistory.push({id:e.id,name:e.name,rank,at:g.time,hp});
 g.fx.push({type:'summon',x,y,r:70,life:1.4,max:1.4,color:t.color});g.event('bossSpawn',{name:e.name,rank,final:g.time>=g.duration});return true;
}
function director(g){if(g.time+1e-7>=g.nextBoss&&g.nextBoss<=g.duration)spawn(g);}
function hazard(g,e,kind,extra={}){const h={owner:e.id,sourceName:e.name,kind,x:e.x,y:e.y,angle:e.angle,age:0,warning:.9,left:.25,damage:e.damage,color:e.color,...extra};g.bossHazards.push(h);return h;}
function fan(g,e,a,n=5,spread=1.1){for(let i=0;i<n;i++){const angle=a+(i-(n-1)/2)*(spread/Math.max(1,n-1));g.bullets.push({x:e.x+Math.cos(angle)*45,y:e.y+Math.sin(angle)*45,r:8,vx:Math.cos(angle)*185,vy:Math.sin(angle)*185,damage:e.damage,life:4.5,bossOwner:e.id,sourceName:e.name,friendly:false,color:e.color});}}
function recover(g,e,duration){
 e.phase='bossRecover';
 e.opening=g.mapId==='fortress';
 e.staggered=false;e.counterLabel='';
 e.clock=e.recoveryDuration=duration+(e.opening?(e.attackPattern==='rush'?.55:.4):0);
 if(e.opening)g.event('bossOpening',{x:e.x,y:e.y});
}
function begin(g,e){
 const p=g.player,t=THEMES[g.mapId],patterns=g.mapId==='fortress'&&e.rank===2?['fan','cleave','rush']:t.patterns,pattern=patterns[e.cycle++%(e.rank===1?2:patterns.length)],rank=Math.min(3,e.rank);e.phase='bossWindup';e.clock=.95;e.attackPattern=pattern;e.aim=Math.atan2(p.y-e.y,p.x-e.x);
 if(pattern==='rush'){e.dirX=Math.cos(e.aim);e.dirY=Math.sin(e.aim);hazard(g,e,'lane',{angle:e.aim,length:390,width:86,warning:.95,left:.02,visualOnly:true});}
 if(pattern==='cleave')hazard(g,e,'cone',{angle:e.aim,r:210,spread:1.32,warning:.95});
 if(pattern==='fan')hazard(g,e,'fan',{angle:e.aim,r:260,spread:1.15,warning:.95,left:.02,visualOnly:true});
 if(pattern==='tide')hazard(g,e,'ring',{angle:0,r:225,gap:e.aim,warning:.95,left:.02,visualOnly:true});
 if(pattern==='roots')for(let i=0;i<2+rank;i++){const a=i*2.399,r=i===0?0:105+18*i;hazard(g,e,'circle',{x:clamp(p.x+Math.cos(a)*r,80,World.W-80),y:clamp(p.y+Math.sin(a)*r,180,World.H-115),r:61+(g.mapId==='confluence'?8:0),warning:1.05,left:1.25});}
 g.event('bossWarning',{name:e.name,pattern,x:e.x,y:e.y});
}
function update(g,e,dt){
 const p=g.player;e.lastX=e.x;e.lastY=e.y;e.angle=Math.atan2(p.y-e.y,p.x-e.x);e.facing=p.x<e.x?-1:1;e.clock-=dt;
 const d=Math.hypot(p.x-e.x,p.y-e.y)||1;if(e.hp/e.maxHp<.5&&!e.enraged){e.enraged=true;if(e.rank>=3){e.opening=false;g.bossHazards=g.bossHazards.filter(h=>h.owner!==e.id);e.phase='bossRecover';e.clock=e.recoveryDuration=1.7;e.enragePulse=1.2;e.pulseAim=e.angle;hazard(g,e,'ring',{angle:0,r:225,gap:e.pulseAim,warning:1.2,left:.02,visualOnly:true});}g.event('bossEnrage',{name:e.name});}
 if(e.enragePulse>0){e.enragePulse-=dt;if(e.enragePulse<=0){for(let i=0;i<18;i++){const a=i/18*TAU,diff=Math.atan2(Math.sin(a-e.pulseAim),Math.cos(a-e.pulseAim));if(Math.abs(diff)>.48)fan(g,e,a,1,0);}}}
 if(d>1100&&e.phase==='move'){const a=e.angle;e.x=clamp(p.x-Math.cos(a)*420,90,World.W-90);e.y=clamp(p.y-Math.sin(a)*330,190,World.H-130);e.spawn=1.2;e.clock=1.4;return;}
 if(e.phase==='move'){
  if(d>155){e.x+=(p.x-e.x)/d*e.speed*dt;e.y+=(p.y-e.y)/d*e.speed*dt;}
  if(e.clock<=0&&d<650)begin(g,e);
 }else if(e.phase==='bossWindup'&&e.clock<=0){
  if(e.attackPattern==='rush'){e.phase='bossRush';e.clock=.42;g.event('charge',{x:e.x,y:e.y});}
  else{if(e.attackPattern==='fan')fan(g,e,e.aim,5+Math.min(3,e.rank)*2,1.25);
   if(e.attackPattern==='tide'){const n=12+Math.min(3,e.rank)*2;for(let i=0;i<n;i++){const a=i/n*TAU;const diff=Math.atan2(Math.sin(a-e.aim),Math.cos(a-e.aim));if(Math.abs(diff)<.42)continue;fan(g,e,a,1,0);}}
   recover(g,e,e.rank>=3?1.25:.8);
  }
 }else if(e.phase==='bossRush'){
  const from={x:e.x,y:e.y};e.x=clamp(e.x+e.dirX*890*dt,85,World.W-85);e.y=clamp(e.y+e.dirY*890*dt,185,World.H-120);
  if(Dash.segment(p,from,e)<p.r+e.r)g.harm(e.damage+4,{name:e.name,kind:'보스 돌진',x:e.x,y:e.y});if(e.clock<=0)recover(g,e,e.rank>=3?1.35:.95);
 }else if(e.phase==='bossRecover'&&e.clock<=0){e.opening=false;e.phase='move';e.clock=(e.enraged?1.55:2.05)-Math.min(3,e.rank)*.12;}
 if(!e.opening&&e.spawn<=0&&Math.hypot(e.x-p.x,e.y-p.y)<e.r+p.r)g.harm(e.damage,{name:e.name,kind:'보스 접촉',x:e.x,y:e.y});
 e.moving=Math.hypot(e.x-e.lastX,e.y-e.lastY)>1;e.walk+=Math.hypot(e.x-e.lastX,e.y-e.lastY)/55;
}
function tick(g,dt){
 for(const h of g.bossHazards){h.age+=dt;if(!g.enemies.some(e=>e.id===h.owner&&e.hp>0)){h.done=true;continue;}if(h.age<h.warning)continue;
  if(!h.triggered){h.triggered=true;g.event('bossImpact',{x:h.x,y:h.y});}if(h.visualOnly)continue;
  const p=g.player,dx=p.x-h.x,dy=p.y-h.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-h.angle;
  if(h.kind==='circle'&&d<h.r+p.r||h.kind==='cone'&&d<h.r+p.r&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<h.spread)g.harm(h.damage,{name:h.sourceName||'보스',kind:h.kind==='circle'?'보스 장판':'보스 검격',x:h.x,y:h.y});
 }g.bossHazards=g.bossHazards.filter(h=>!h.done&&h.age<h.warning+h.left);
}
function killed(g,e){g.bossKills++;g.pendingLevels++;g.offerCache=null;if(Object.values(g.dashUpgrades).some(n=>n<2))g.dashRewards++;
 g.encounter.releaseUntil=g.time+7;g.bullets=g.bullets.filter(b=>b.bossOwner!==e.id);
 const h=g.bossHistory.find(h=>h.id===e.id);if(h)h.defeatedAt=g.time;g.bossHazards=g.bossHazards.filter(h=>h.owner!==e.id);
 g.player.hp=Math.min(g.player.maxHp,g.player.hp+18);g.event('bossDefeated',{name:e.name,rank:e.rank});
}
const api={THEMES,HEALTH,reset,director,spawn,update,tick,killed};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightBosses=api;
})(typeof globalThis!=='undefined'?globalThis:this);
