(function(root){
'use strict';
const A=typeof module!=='undefined'&&module.exports?require('./armory.js'):root.DebtKnightArmory,Rules=typeof module!=='undefined'&&module.exports?require('./animation-rules.js'):root.DebtKnightAnimationRules;
const E=typeof module!=='undefined'&&module.exports?require('./encounters.js'):root.DebtKnightEncounters;
const TAU=Math.PI*2,distance=(p,e)=>Math.hypot(p.x-e.x,p.y-e.y),angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function profile(g,w){const d=A.WEAPONS[w.id],level=A.LEVEL[w.level],rate=.65/g.player.attackDelay;return{...d,uid:w.uid,damage:d.damage*level*g.player.damage/24,delay:d.delay/rate,range:d.range+(g.player.range-137),targets:d.targets===99?99:d.targets+g.player.cleave-3,burn:(d.burn||0)*level*g.player.damage/24,ring:(d.ring||0)*level*g.player.damage/24,wave:(d.wave||0)*level*g.player.damage/24,level};}
function targets(g,p,r){return g.enemies.filter(e=>e.hp>0&&e.spawn<=0&&distance(p,e)<r+e.r).sort((a,b)=>distance(p,a)-distance(p,b));}
function applyBurn(e,dps){if(!dps)return;const old=e.burn;e.burn={dps:Math.max(old?.dps||0,dps),left:2,clock:old?.clock||.5};}
function hit(g,list,d,amount=d.damage,knock=d.knock||13){let count=0;for(const e of list){if(count>=d.targets)break;g.damageEnemy(e,E.weaponDamage(g,d,e,amount),knock);E.weaponHit(g,d,e);applyBurn(e,d.burn);g.fx.push({type:'weaponImpact',weaponId:d.id,x:e.x,y:e.y-22,r:13+(d.tier||1)*4,angle:Math.atan2(e.y-g.player.y,e.x-g.player.x),seed:e.id,color:d.color,tier:d.tier,life:.22,max:.22});count++;}return count;}
function cone(g,d,angle,spread=1.35,radial=false){const p=g.player;return targets(g,p,d.range).filter(e=>radial||Math.abs(angleDiff(Math.atan2(e.y-p.y,e.x-p.x),angle))<spread);}
function line(g,d,angle,range=d.range,width=36){const p=g.player,c=Math.cos(angle),s=Math.sin(angle);return targets(g,p,range).filter(e=>{const dx=e.x-p.x,dy=e.y-p.y,along=dx*c+dy*s,across=Math.abs(-dx*s+dy*c);return along>=-e.r&&along<=range+e.r&&across<width/2+e.r;});}
function fx(g,d,type,angle,extra={}){g.fx.push({type,x:g.player.x,y:g.player.y-8,angle,r:d.range,life:.28,max:.28,color:d.color,weaponId:d.id,tier:d.tier,...extra});}
function shoot(g,d,angle,index=0){const p=g.player;fx(g,d,'muzzle',angle,{r:30,life:.16,max:.16});const speed=d.kind==='rain'?600:650,b={id:++g.projectileSerial,x:p.x,y:p.y-15,previousX:p.x,previousY:p.y-15,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:d.tier===3?8:5,damage:d.damage,friendly:true,life:d.range/speed,weaponUid:d.uid,weaponId:d.id,pierce:d.targets,hitIds:[],color:d.color,spear:d.kind==='rain'||d.id==='sky'||d.id==='dragon'};if(g.bullets.filter(x=>x.friendly&&x.life>0).length>=80){projectile(g,b,d.range/speed);fx(g,{...d,range:d.range},'thrust',angle,{life:.08,max:.08});return null;}else{g.bullets.push(b);return b;}}
function zone(g,d,x,y){const same=g.weaponZones.filter(z=>z.uid===d.uid);if(same.length>=(d.tier===3?1:2))g.weaponZones.splice(g.weaponZones.indexOf(same[0]),1);while(g.weaponZones.length>=8)g.weaponZones.shift();g.weaponZones.push({uid:d.uid,id:d.id,x,y,r:Math.min(120,d.range*.55),left:2.1,max:2.1,clock:.15,burn:d.burn,color:d.color});}
function perform(g,a){const d=a.data,ang=a.angle,p=g.player;let count=0;
if(a.kind==='bolt'){shoot(g,d,ang,a.shotIndex||0);return;}
if(d.kind==='slash'||d.kind==='fire'||d.kind==='axe'||d.kind==='fireaxe'||d.kind==='twin'||d.kind==='king'){
 const spread=d.kind==='axe'||d.kind==='fireaxe'?1.14:1.35;count=hit(g,cone(g,d,ang,spread,d.radial),d);fx(g,d,d.kind==='fire'||d.kind==='fireaxe'?'fireSlash':'weaponSlash',ang,{radial:!!d.radial,heavy:d.kind==='axe'||d.kind==='fireaxe',variant:a.secondary?1:0});
 if(d.zone)zone(g,d,p.x+Math.cos(ang)*d.range*.65,p.y+Math.sin(ang)*d.range*.65);
 if(d.double||d.kind==='twin'){const back=d.kind==='twin'?ang+.28:ang+.6;g.weaponActions.push({uid:d.uid,id:d.id,kind:'follow',age:0,contact:.12,duration:.38,angle:back,data:{...d,double:false,kind:'slash',damage:d.damage*(d.kind==='twin'?1:.8)},done:false,secondary:true});}
 if(d.kind==='king'){const n=d.blades||2;for(let i=0;i<n;i++){const aa=ang+(i-(n-1)/2)*.23;const blade=shoot(g,{...d,damage:d.damage*.32,targets:2,range:Math.max(380,d.range*1.8),fan:true},aa);if(blade){blade.boomerang=true;blade.age=0;blade.life=Math.max(blade.life,1.25);}}}
}else if(d.kind==='shield'){
 count=hit(g,cone(g,d,ang,1.75,d.radial),d,d.damage,d.knock||45);fx(g,d,'shieldWave',ang,{radial:!!d.radial,life:.4,max:.4});
}else if(d.kind==='slam'){
 count=hit(g,targets(g,p,d.range),d,d.damage,d.knock||34);fx(g,d,'groundSlam',ang,{life:.55,max:.55});if(d.ring)g.weaponActions.push({uid:d.uid,id:d.id,kind:'ring',age:0,contact:.2,duration:.5,angle:ang,data:{...d,kind:'ring',damage:d.ring,range:d.range*1.3},done:false,secondary:true});
}else if(d.kind==='ring'){
 count=hit(g,targets(g,p,d.range),d,d.damage,8);fx(g,d,'shieldWave',ang,{radial:true,life:.4,max:.4});
}else if(d.kind==='thrust'){
 const angles=d.spread?[-.32,0,.32]:[0],hits=new Map();for(const off of angles){for(const e of line(g,d,ang+off).slice(0,d.targets)){const n=hits.get(e.id)||0;if(n<2){hit(g,[e],d);hits.set(e.id,n+1);count++;}}fx(g,d,'thrust',ang+off,{life:.24,max:.24});}
}else if(d.kind==='shot'||d.kind==='rain'){
 const shots=d.shots||1;for(let i=0;i<shots;i++){const aa=ang+(d.fan?(i-(shots-1)/2)*.15:0);if(i===0)shoot(g,d,aa,i);else g.weaponActions.push({uid:d.uid,id:d.id,kind:'bolt',age:0,contact:i*.065,duration:i*.065+.18,angle:aa,data:d,shotIndex:i,done:false,secondary:true});}
 if(d.kind==='rain'){hit(g,line(g,{...d,range:230},ang),d,d.damage*.55,12);fx(g,{...d,range:230},'thrust',ang);}
}else if(d.kind==='bastion'){
 count=hit(g,cone(g,d,ang,1.7),d,d.damage,d.knock);fx(g,d,'shieldWave',ang,{life:.4,max:.4});shoot(g,{...d,damage:d.wave,range:500,targets:d.targets,fan:true,kind:'rain'},ang);
}else if(d.kind==='bolt')shoot(g,d,ang,a.shotIndex||0);
if(count&&d.tier>=2){g.shake=Math.max(g.shake,d.tier===3?3:1.5);}g.event('weaponHit',{id:d.id,kind:d.kind,hit:count,x:p.x,y:p.y,angle:ang});
}
function start(g,w,d,target){
 const p=g.player,angle=Math.atan2(target.y-p.y,target.x-p.x),heavy=['axe','fireaxe','slam'].includes(d.kind);
 const duration=Math.max(.30,Math.min(heavy?.58:Rules.ATTACK_DURATION,d.delay*.92)),contact=duration*Rules.ATTACK_CONTACT;
 const a={uid:w.uid,id:w.id,kind:d.kind,age:0,contact,duration,angle,data:d,done:false};g.weaponActions.push(a);
 if(!['attack','skill','hurt','death'].includes(p.anim)){
  p.attackAngle=angle;p.angle=angle;p.primaryWeapon=w.id;p.primaryWeaponUid=w.uid;p.facing=Math.cos(angle)<0?-1:1;
  g.setAction('attack',duration,Rules.directionFor(target.x-p.x,target.y-p.y,p.direction));
 }
 g.event('weaponStart',{id:w.id,kind:d.kind,x:p.x,y:p.y,contact});
}
function update(g,dt){
for(const e of g.enemies)if(e.hp>0&&e.burn){const b=e.burn;b.left-=dt;b.clock-=dt;if(b.clock<=0){b.clock+=.5;g.damageEnemy(e,b.dps*.5,0);}if(b.left<=0)e.burn=null;}
for(const z of g.weaponZones){z.left-=dt;z.clock-=dt;if(z.clock<=0){z.clock+=.5;for(const e of targets(g,z,z.r))applyBurn(e,z.burn);}}g.weaponZones=g.weaponZones.filter(z=>z.left>0&&g.weapons.some(w=>w.uid===z.uid));
for(const a of [...g.weaponActions]){a.age+=dt;if(!a.done&&a.age>=a.contact){a.done=true;perform(g,a);}}g.weaponActions=g.weaponActions.filter(a=>a.age<a.duration&&g.weapons.some(w=>w.uid===a.uid));
// The controller requests attacks while the pointer is held. No input means no new attack.
for(const w of g.weapons){w.clock=Math.max(0,w.clock-dt);w.active=Math.max(0,(w.active||0)-dt);const d=profile(g,w);
 if(d.kind!=='orbit'||!w.active)continue;const angle=g.time/((d.period||1.8)/(.65/g.player.attackDelay))*TAU;
 for(const e of targets(g,g.player,d.range+40)){if((w.hits[e.id]??-99)>g.time)continue;let touching=false;
  for(let i=0;i<d.blades;i++){const r=d.id==='storm'&&i%2?d.range*.73:d.range,a=(i%2&&d.id==='storm'?-angle:angle)+i/d.blades*TAU;if(Math.hypot(e.x-(g.player.x+Math.cos(a)*r),e.y-(g.player.y+Math.sin(a)*r))<e.r+22){touching=true;break;}}
  if(touching){g.damageEnemy(e,E.weaponDamage(g,d,e,d.damage),5);E.weaponHit(g,d,e);w.hits[e.id]=g.time+d.delay;g.event('weaponHit',{kind:'orbit',hit:1});}}
 for(const id of Object.keys(w.hits))if(w.hits[id]<g.time-1)delete w.hits[id];
}
if(g.fx.length>220){const main=g.fx.filter(f=>f.type!=='weaponImpact'),sparks=g.fx.filter(f=>f.type==='weaponImpact');g.fx=main.concat(sparks.slice(-Math.max(0,220-main.length)));}if(g.weaponActions.length>80)g.weaponActions=g.weaponActions.slice(-80);if(g.texts.length>75)g.texts.splice(0,g.texts.length-75);
}
function manual(g,x,y){
 const p=g.player;if(!Number.isFinite(x)||!Number.isFinite(y)||p.dash||p.anim==='skill')return false;
 const angle=Math.atan2(y-p.y,x-p.x),target={x:p.x+Math.cos(angle)*500,y:p.y+Math.sin(angle)*500};let started=0;
 for(const w of g.weapons){if(w.clock>1e-6)continue;const d=profile(g,w);if(d.kind==='orbit'){w.active=d.id==='storm'?.8:.62;g.event('weaponStart',{id:w.id,kind:d.kind,x:p.x,y:p.y});}
 else start(g,w,d,target);w.clock=d.delay;started++;}
 return started>0;
}
function projectile(g,b,dt){const x=b.x,y=b.y;if(b.boomerang){b.age=(b.age||0)+dt;if(b.age>.28){const dx=g.player.x-b.x,dy=g.player.y-15-b.y,d=Math.hypot(dx,dy)||1;if(d<20){b.life=0;return;}b.vx=dx/d*650;b.vy=dy/d*650;}}b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;const dx=b.x-x,dy=b.y-y,len2=dx*dx+dy*dy;const candidates=[];for(const e of g.enemies){if(e.hp<=0||e.spawn>0||b.hitIds?.includes(e.id))continue;const q=len2?Math.max(0,Math.min(1,((e.x-x)*dx+(e.y-y)*dy)/len2)):0;if(Math.hypot(e.x-x-dx*q,e.y-y-dy*q)<e.r+b.r)candidates.push({e,q});}candidates.sort((a,b)=>a.q-b.q);for(const {e}of candidates){g.damageEnemy(e,E.weaponDamage(g,A.WEAPONS[b.weaponId]||{},e,b.damage),4,Math.atan2(b.vy,b.vx));E.weaponHit(g,A.WEAPONS[b.weaponId]||{},e);g.fx.push({type:'weaponImpact',weaponId:b.weaponId,x:e.x,y:e.y-18,r:b.spear?18:13,angle:Math.atan2(b.vy,b.vx),seed:e.id,life:.18,max:.18});g.event('weaponHit',{id:b.weaponId,kind:'shot',hit:1,x:e.x,y:e.y});(b.hitIds||(b.hitIds=[])).push(e.id);b.pierce=(b.pierce??1)-1;if(b.pierce<=0){b.life=0;break;}}}
const api={profile,manual,update,projectile,applyBurn,perform};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightWeapons=api;
})(typeof globalThis!=='undefined'?globalThis:this);
