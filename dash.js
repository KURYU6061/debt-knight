(function(root){
'use strict';
const Rules=typeof module!=='undefined'&&module.exports?require('./animation-rules.js'):root.DebtKnightAnimationRules;
const World=typeof module!=='undefined'&&module.exports?require('./world.js'):root.DebtKnightWorld;
const ABILITIES=[
 {id:'eruption',name:'기폭 계약',desc:'출발 지점 폭발',detail:'뒤에 남긴 적을 밀쳐냅니다.',color:'#ff733b',icon:'✦'},
 {id:'trail',name:'잿불 계약',desc:'이동 경로에 불길',detail:'추격하는 적을 불길로 유도합니다.',color:'#ff943f',icon:'♨'},
 {id:'cleave',name:'참멸 계약',desc:'연타 뒤 거대한 일격',detail:'도착 방향을 크게 베어냅니다.',color:'#ffd174',icon:'╱'}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function segment(e,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,q=l?clamp(((e.x-a.x)*dx+(e.y-a.y)*dy)/l,0,1):0;return Math.hypot(e.x-a.x-dx*q,e.y-a.y-dy*q);}
function reset(g){g.dashUpgrades={eruption:0,trail:0,cleave:0};g.dashRewards=0;g.dashCombos=[];g.dashFires=[];g.dashCount=0;g.lastMove={x:1,y:0};g.player.burstDelay=3;g.player.dashDamage=1;g.player.dash=null;}
function options(g){const rank=Object.values(g.dashUpgrades).some(n=>n===0)?0:1;return ABILITIES.filter(a=>g.dashUpgrades[a.id]===rank).map(a=>({...a,level:rank+1}));}
function choose(g,id){if(!g.dashRewards||!options(g).some(a=>a.id===id))return false;g.dashUpgrades[id]++;g.dashRewards--;g.event('dashUpgrade',{id,level:g.dashUpgrades[id]});return true;}
function slash(g,job,heavy=false){
 const p=g.player,range=245+(p.range-137)*.55,spread=1.4,width=38+(p.range-137)*.2;let hit=0;
 for(const e of g.enemies){if(e.hp<=0||e.spawn>0)continue;
  const dx=e.x-job.x,dy=e.y-job.y,a=Math.atan2(dy,dx)-job.angle;
  const touches=heavy?Math.hypot(dx,dy)<range+e.r&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<spread:segment(e,job.from,job.to)<e.r+width;
  if(touches){g.damageEnemy(e,p.damage*p.dashDamage*(heavy?(3+(g.dashUpgrades.cleave-1)*1.5):.4),heavy?22:0,job.angle);hit++;}
 }
 if(heavy)g.fx.push({type:'dashFlameCleave',rank:g.dashUpgrades.cleave,x:job.x,y:job.y-8,angle:job.angle,r:range,life:.42,max:.42});
 else for(let i=0;i<3;i++){const q=(i+.5)/3;g.fx.push({type:'dashCut',section:i,beat:job.strike,span:Math.hypot(job.to.x-job.from.x,job.to.y-job.from.y),x:job.from.x+(job.to.x-job.from.x)*q,y:job.from.y+(job.to.y-job.from.y)*q-12,angle:job.angle+(job.strike%2?-.28:.28),radius:61,width:width,life:.22,max:.22,variant:job.strike%2});}
 // Spectral cuts stay on the recorded route. They never change the player's basic-attack pose or aim.
 g.event('dashBlade',{heavy,x:job.x,y:job.y});g.event('weaponHit',{dash:true,kind:heavy?'slam':'slash',hit,x:job.x,y:job.y});if(heavy)g.shake=Math.max(g.shake,4);
}
function borrow(g,input){
 const p=g.player;if(g.status!=='playing'||g.paused||g.pendingLevels||g.dashRewards||g.burstCooldown>1e-8||p.dash)return false;
 let x=input?.x||0,y=input?.y||0,l=Math.hypot(x,y);if(l<.05){x=g.lastMove.x;y=g.lastMove.y;l=Math.hypot(x,y)||1;}x/=l;y/=l;
 const angle=Math.atan2(y,x);p.attackAngle=p.angle=angle;p.facing=x<0?-1:1;
 p.pendingAttack=p.pendingBurst=false;g.weaponActions=[];g.burstCooldown=3;p.burstDelay=3;g.lastBorrow=g.time;g.dashCount++;g.tutorial.dashed=true;
 g.debt=Math.min(7,g.debt+p.debtCost);g.totalDebt+=p.debtCost;g.maxDebt=Math.max(g.maxDebt,g.debt);p.hp=Math.min(p.maxHp,p.hp+p.borrowHeal);
 const start={x:p.x,y:p.y};p.dash={age:0,duration:.18,angle,from:start,to:{x:clamp(p.x+x*215,World.MARGIN,World.W-World.MARGIN),y:clamp(p.y+y*215,174,World.H-112)},hits:new Set()};
 g.setAction('skill',.18,Rules.directionFor(x,y,p.direction));
 g.fx.push({type:'dashTrail',x:p.x,y:p.y,toX:p.dash.to.x,toY:p.dash.to.y,angle,direction:p.animDirection,travelTime:p.dash.duration,life:.38,max:.38});
 if(g.dashUpgrades.eruption){g.event('dashEruption',{x:p.x,y:p.y});g.shake=Math.max(g.shake,8+2*(g.dashUpgrades.eruption-1));const r=120+30*(g.dashUpgrades.eruption-1);for(const e of g.enemies)if(e.hp>0&&e.spawn<=0&&Math.hypot(e.x-p.x,e.y-p.y)<r+e.r)g.damageEnemy(e,p.damage*p.dashDamage*(1.4+.6*(g.dashUpgrades.eruption-1)),28);g.fx.push({type:'dashExplosion',x:p.x,y:p.y,r,life:.4,max:.4});}
 if(g.final){const debt=g.debt,count=g.extraCount();g.queueDebt(count);g.settledDebt+=debt;g.debt=0;g.event('settle',{debt,count,immediate:true});}
 g.event('dashStart',{x:p.x,y:p.y,angle});return true;
}
function move(g,dt){const p=g.player,d=p.dash;if(!d)return false;const before={x:p.x,y:p.y};d.age+=dt;const q=clamp(d.age/d.duration,0,1);p.x=d.from.x+(d.to.x-d.from.x)*q;p.y=d.from.y+(d.to.y-d.from.y)*q;
 for(const e of g.enemies)if(e.hp>0&&e.spawn<=0&&!d.hits.has(e.id)&&segment(e,before,p)<e.r+p.r){d.hits.add(e.id);g.damageEnemy(e,p.damage*p.dashDamage,0,d.angle);}
 p.vx=p.vy=0;p.moving=true;p.moveSpeed=215/.18;
 if(d.age>=d.duration){g.dashCombos.push({x:p.x,y:p.y,from:{...d.from},to:{x:p.x,y:p.y},angle:d.angle,age:0,strike:0});if(g.dashUpgrades.trail){g.dashFires.push({from:d.from,to:{x:p.x,y:p.y},age:0,left:2.5,clock:.25,rank:g.dashUpgrades.trail});if(g.dashFires.length>5)g.dashFires.shift();}p.dash=null;p.anim='idle';p.animTime=0;p.animDuration=0;g.event('dashLand',{x:p.x,y:p.y});}return true;
}
function update(g,dt){
 for(const job of g.dashCombos){job.age+=dt;while(job.strike<3&&job.age+1e-8>=.3+job.strike*.1){slash(g,job);job.strike++;}if(g.dashUpgrades.cleave&&job.age>=.65&&!job.heavy){job.heavy=true;slash(g,job,true);}}
 g.dashCombos=g.dashCombos.filter(j=>j.age<.9);
 for(const f of g.dashFires){f.age+=dt;f.left-=dt;f.clock-=dt;if(f.clock<=0){f.clock+=.25;for(const e of g.enemies)if(e.hp>0&&e.spawn<=0&&segment(e,f.from,f.to)<e.r+26)g.damageEnemy(e,g.player.damage*g.player.dashDamage*(.15+.075*(f.rank-1)),0);}}
 g.dashFires=g.dashFires.filter(f=>f.left>0);
}
const api={ABILITIES,reset,options,choose,borrow,move,update,segment};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightDash=api;
})(typeof globalThis!=='undefined'?globalThis:this);
