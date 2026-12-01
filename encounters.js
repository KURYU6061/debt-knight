(function(root){
'use strict';
const A=typeof module!=='undefined'&&module.exports?require('./armory.js'):root.DebtKnightArmory;
const World=typeof module!=='undefined'&&module.exports?require('./world.js'):root.DebtKnightWorld;
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const STYLES={
 assault:{name:'돌파 검술',color:'#88c9ff',rule:'대시 직후 1.2초 · 검격 피해 +15%',ids:['sword','blade','axe','fire','twin','storm','berserker','inferno','king','hellaxe','endblade','eternity','dawn','emberlord']},
 ward:{name:'수성 검술',color:'#77dcb2',rule:'방패·망치 적중 · 2초간 받는 피해 −20%',ids:['shield','hammer','fortress','quake','bastion','citadel','judgement']},
 precision:{name:'관통 검술',color:'#f1cc78',rule:'200 이상 거리 · 창·사격 피해 +20%',ids:['spear','crossbow','phalanx','repeater','rain','dragon','sky']}
};
const MAP_RULES={
 fortress:{name:'수호 인장',effect:'확보한 인장 안에서 받는 피해 −20%',color:'#d7b67b'},
 jungle:{name:'뿌리 인장',effect:'확보한 인장 안에서 일반 적 이동 속도 −35%',color:'#a6d585'},
 abyss:{name:'해류 인장',effect:'확보한 인장 안에서 이동 속도 +20%',color:'#85dae4'},
 confluence:{name:'쌍류 인장',effect:'확보한 인장 안에서 무기 피해 +12%',color:'#a5dcd5'}
};
function reset(g){
 g.encounter={mode:'approach',label:'첫 교전',intensity:.5,releaseUntil:0,nextMode:'',contracts:[],contractSerial:0,warningAt:-1,cleared:0};
 g.seals=[{id:0,x:1300,y:1190,reward:'회복',icon:'✚'},{id:1,x:650,y:1480,reward:'증강',icon:'✦'},{id:2,x:2800,y:460,reward:'새로고침',icon:'↻'}].map(s=>({...s,r:89,progress:0,done:false}));
 g.buildStyle=null;g.buildKey='';g.guardUntil=0;g.guardReady=0;g.lastHarm=null;g.damageTaken=0;g.tutorial={moved:false,attacked:false,dashed:false};g.aim=null;g.targetId=null;g.feedbackSerial=0;
}
function family(id){return Object.keys(STYLES).find(k=>STYLES[k].ids.includes(id));}
const patrols=[
 {at:9,offsets:[[205,-37],[224,13],[246,56]]},
 {at:23,offsets:[[215,50],[232,0],[249,-53],[278,-91]]},
 {at:32,offsets:[[225,-63],[245,-21],[265,23]]}
];
function insideArena(p){return p.x>=World.MARGIN&&p.x<=World.W-World.MARGIN&&p.y>=174&&p.y<=World.H-112;}
function openingPatrol(g,cap){
 if(g.mapId!=='fortress'||g.time>=39)return;
 const index=g.encounter.patrolIndex||0,beat=patrols[index];
 if(!beat||g.time<beat.at)return;
 g.encounter.patrolIndex=index+1;
 const a=Math.atan2(g.lastMove.y,g.lastMove.x),p=g.player;
 for(const turn of [0,1,-1,2,-2,3,-3,4].map(step=>step*Math.PI/4)){
  const c=Math.cos(a+turn),s=Math.sin(a+turn);
  const points=beat.offsets.map(([ahead,side])=>({x:p.x+ahead*c-side*s,y:p.y+ahead*s+side*c}));
  if(!points.every(insideArena))continue;
  for(const point of points){
   if(g.enemies.filter(e=>e.hp>0).length>=cap)break;
   g.spawn('imp',false,null,point,1.15);
  }
  g.spawnClock=Math.max(g.spawnClock,2.5);
  break;
 }
}
function firstGates(g){
 if(g.encounter.gates)return g.encounter.gates;
 const p=g.player;
 const offset=p.x<World.W/2?125:-125;
 g.encounter.gates=[[offset,-225],[offset,225],[-300,0],[300,0]].map(([x,y])=>({x:p.x+x,y:p.y+y})).filter(insideArena).slice(0,2);
 return g.encounter.gates;
}
function punish(g,d,e){
 if(!e.opening||e.phase!=='bossRecover')return '';
 const dx=g.player.x-e.x,dy=g.player.y-e.y,dist=Math.hypot(dx,dy),f=family(d.id);
 if(f==='assault'&&g.time-g.lastBorrow<1.38&&dx*Math.cos(e.aim)+dy*Math.sin(e.aim)<-dist*.25)return '배후 일격';
 if(f==='precision'&&dist>=200)return '거리 관통';
 if(f==='ward'&&dist<=160&&!e.staggered)return '자세 붕괴';
 return '';
}
function build(g){
 const key=g.weapons.map(w=>w.id).join(':');if(key===g.buildKey)return g.buildStyle;g.buildKey=key;
 const scores={assault:0,ward:0,precision:0};for(const w of g.weapons)scores[family(w.id)]+=A.WEAPONS[w.id].tier;
 const order=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]);g.buildStyle=scores[order[0]]>=2?order[0]:null;return g.buildStyle;
}
function inSeal(g,p=g.player){return g.seals?.some(s=>s.done&&Math.hypot(s.x-p.x,s.y-p.y)<s.r)||false;}
function weaponDamage(g,d,e,amount){
 const style=build(g),f=family(d.id);let mult=1;
 if(style==='assault'&&f==='assault'&&g.time-g.lastBorrow<1.38)mult*=1.15;
 if(style==='precision'&&f==='precision'&&Math.hypot(e.x-g.player.x,e.y-g.player.y)>=200)mult*=1.2;
 if(g.mapId==='confluence'&&inSeal(g))mult*=1.12;
 if(e.boss&&e.phase==='bossRecover'&&e.rank>=3)mult*=1.18;
 const counter=punish(g,d,e);
 if(counter==='배후 일격')mult*=1.35;
 if(counter==='거리 관통')mult*=1.22;
 return amount*mult;
}
function weaponHit(g,d,e){if(build(g)==='ward'&&family(d.id)==='ward'&&g.time>=g.guardReady){g.guardUntil=g.time+2;g.guardReady=g.time+5;g.event('guardReady');}
 const counter=punish(g,d,e);
 if(counter){
  e.counterLabel=counter;e.counterAt=g.time;
  if(counter==='자세 붕괴'){e.clock+=.5;e.recoveryDuration+=.5;e.staggered=true;}
 }
 if(!e.boss&&e.phase!=='charge')e.impactUntil=Math.max(e.impactUntil||0,g.time+.035);
}
function reduction(g){return(build(g)==='ward'&&g.time<g.guardUntil?.8:1)*(g.mapId==='fortress'&&inSeal(g)?.8:1);}
function speed(g){return g.mapId==='abyss'&&inSeal(g)?1.2:1;}
function enemySpeed(g,e){return g.mapId==='jungle'&&inSeal(g,e)?.65:1;}
function aim(g,x,y){g.aim={x,y,at:g.time};const p=g.player,angle=Math.atan2(y-p.y,x-p.x),c=Math.cos(angle),s=Math.sin(angle);
 const reach=Math.max(g.player.range,...g.weapons.map(w=>A.WEAPONS[w.id].range+g.player.range-137));
 const candidates=g.enemies.filter(e=>e.hp>0&&e.spawn<=0).map(e=>{const dx=e.x-p.x,dy=e.y-p.y,along=dx*c+dy*s,off=Math.abs(-dx*s+dy*c);return{e,along,off};}).filter(t=>t.along>=0&&t.along<reach+t.e.r&&t.off<t.e.r+28).sort((a,b)=>a.along-b.along);
 g.targetId=candidates[0]?.e.id||null;
}
function pacing(g){
 const e=g.encounter,boss=g.enemies.some(e=>e.boss&&e.hp>0),remaining=g.nextBoss-g.time;
 let mode,label,mult;
 if(g.final){mode='final';label='마지막 계약';mult=0;}
 else if(boss){mode='boss';label='보스 교전';mult=.46;}
 else if(g.time<e.releaseUntil){mode='release';label='전열 회복';mult=.30;}
 else if(remaining>0&&remaining<=7){mode='omen';label='보스 접근';mult=.25;}
 else if(g.time<18){mode='approach';label='첫 교전';mult=.65;}
 else{const cycle=(g.time-18)%42;if(cycle<14){mode='build';label='접근하는 공세';mult=.85;}else if(cycle<27){mode='peak';label='집중 공세';mult=1.25;}else if(cycle<34){mode='sustain';label='전선 유지';mult=1;}else{mode='release';label='전열 회복';mult=.32;}}
 if(mode!==e.mode){e.mode=mode;e.label=label;g.event('pace',{mode,label});}e.intensity=mult;
 return mult;
}
function queueContract(g,count){
 if(!count)return null;const id=++g.encounter.contractSerial,axis=(id%2)*2,warning=1.05;
 const contract={id,count,left:count,cleared:false,at:g.time};g.encounter.contracts.push(contract);
 if(g.mapId==='fortress'&&g.settlements===1&&!g.final)contract.gates=firstGates(g);
 // Two entry lanes leave the other axis open. Spawn invulnerability is the visible warning.
 for(let i=0;i<count;i++){
  const gate=contract.gates?.[i%2],spread=Math.floor(i/2)*2.4;
  const point=gate?{x:clamp(gate.x+18*Math.cos(spread),World.MARGIN,World.W-World.MARGIN),y:clamp(gate.y+12*Math.sin(spread),174,World.H-112)}:null;
  g.debtQueue.push({kind:World.pickKind(g.phase,g.random,g.enemies.filter(e=>e.type===2&&e.hp>0).length),side:axis+i%2,point,contractId:id,warning,delay:Math.floor(i/2)*.16});
 }
 g.event('contractIncoming',{count,axis});return contract;
}
function kill(g,e){if(!e.contractId)return;const contract=g.encounter.contracts.find(c=>c.id===e.contractId);if(!contract||contract.cleared)return;contract.left=Math.max(0,contract.left-1);
 if(!contract.left){contract.cleared=true;g.encounter.cleared++;g.encounter.releaseUntil=Math.max(g.encounter.releaseUntil,g.time+4);if(!g.final){g.player.hp=Math.min(g.player.maxHp,g.player.hp+6);g.gainXp(3);}g.event('contractClear',{count:contract.count,heal:g.final?0:6});}
}
function update(g,dt){
 build(g);pacing(g);const p=g.player;
 if(g.mapId==='fortress'&&!g.settlements&&g.time>=41&&g.debt)firstGates(g);
 if(Math.hypot(p.vx,p.vy)>20)g.tutorial.moved=true;
 if(g.time>=g.nextSettlement-4&&g.time<g.nextSettlement&&g.debt>0&&g.encounter.warningAt!==g.nextSettlement){g.encounter.warningAt=g.nextSettlement;g.event('contractWarning',{count:g.extraCount()});}
 for(const s of g.seals){if(s.done)continue;const inside=Math.hypot(p.x-s.x,p.y-s.y)<s.r-12;
  s.progress=clamp(s.progress+dt*(inside?1:-.65),0,4);
  if(s.progress>=4){s.done=true;if(s.reward==='증강'){g.pendingLevels++;g.offerCache=null;}else if(s.reward==='회복')p.hp=Math.min(p.maxHp,p.hp+25);else{g.rerolls=Math.min(3,g.rerolls+1);p.hp=Math.min(p.maxHp,p.hp+12);}g.event('seal',{id:s.id,reward:s.reward,name:MAP_RULES[g.mapId].name});}
 }
 // Prune completed accounting; never lose a queued or living settlement enemy.
 if(g.encounter.contracts.length>24)g.encounter.contracts=g.encounter.contracts.filter(c=>!c.cleared).concat(g.encounter.contracts.filter(c=>c.cleared).slice(-8));
}
function damageText(g,e,amount){
 const existing=g.texts.find(t=>t.enemyId===e.id&&t.mergeUntil>=g.time);
 if(existing){existing.amount+=amount;existing.text=String(Math.round(existing.amount));existing.life=.6;existing.x=e.x;return;}
 g.texts.push({enemyId:e.id,amount,mergeUntil:g.time+.13,x:e.x,y:e.y-30,text:String(Math.round(amount)),color:amount>55?'#f1d297':'#e6edee',life:.6,max:.6});
 if(g.texts.length>48){const i=g.texts.findIndex(t=>t.enemyId!==undefined);if(i>=0)g.texts.splice(i,1);}
}
function tutorial(g){if(g.time>90)return'';if(!g.tutorial.moved)return'WASD로 이동';if(!g.tutorial.attacked)return'왼쪽 버튼을 누른 채 공격';if(!g.tutorial.dashed)return'SPACE로 적진을 돌파';return'';}
const api={openingPatrol,STYLES,MAP_RULES,reset,family,build,inSeal,weaponDamage,weaponHit,reduction,speed,enemySpeed,aim,pacing,queueContract,kill,update,damageText,tutorial};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightEncounters=api;
})(typeof globalThis!=='undefined'?globalThis:this);
