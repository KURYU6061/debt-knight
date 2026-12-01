(function(root){
'use strict';
const Rules=typeof module!=='undefined'&&module.exports?require('./animation-rules.js'):root.DebtKnightAnimationRules;
const World=typeof module!=='undefined'&&module.exports?require('./world.js'):root.DebtKnightWorld;
const Scenery=typeof module!=='undefined'&&module.exports?require('./scenery.js'):root.DebtKnightScenery;
const Maps=typeof module!=='undefined'&&module.exports?require('./maps.js'):root.DebtKnightMaps;
const WeaponMotion=typeof module!=='undefined'&&module.exports?require('./weapon-motion.js'):root.DebtKnightWeaponMotion;
const Combat=typeof module!=='undefined'&&module.exports?require('./combat-motion.js'):root.DebtKnightCombatMotion;
const Pose=typeof module!=='undefined'&&module.exports?require('./pose-choreography.js'):root.DebtKnightPose;
const Field=typeof module!=='undefined'&&module.exports?require('./field-effects.js'):root.DebtKnightFieldEffects;
const KNIGHT_SIZE=144*Pose.PLAYER_SCALE;
const CLIPS={
 'knight-idle':{duration:1.2,loop:true,frames:6},'knight-walk':{duration:.64,loop:true,frames:8,times:Rules.TIMES.walk8},'knight-attack':{duration:Rules.ATTACK_DURATION,frames:8,times:Rules.TIMES.attack8},'knight-skill':{duration:Rules.SKILL_DURATION,frames:6,times:Rules.TIMES.skill6},'knight-hurt':{duration:.3,frames:6,times:Rules.TIMES.hurt6},'knight-death':{duration:.7,frames:6,times:Rules.TIMES.death6},
 'imp-walk':{duration:.5,loop:true,frames:6},'imp-attack':{duration:.52,frames:6,times:Rules.TIMES.claw6},'charger-walk':{duration:.68,loop:true,frames:6},'charger-charge':{duration:1.2,frames:6},'mage-walk':{duration:1.05,loop:true,frames:6},'mage-cast':{duration:.62,frames:6,times:Rules.TIMES.cast6}
};
for(const d of ['up','down']){CLIPS['knight-idle-'+d]={...CLIPS['knight-idle']};CLIPS['knight-walk-'+d]={...CLIPS['knight-walk']};CLIPS['knight-attack-'+d]={...CLIPS['knight-attack']};CLIPS['knight-skill-'+d]={duration:Rules.SKILL_DURATION,frames:8,times:Rules.TIMES.skill8};CLIPS['knight-death-'+d]={...CLIPS['knight-death']};}
for(const suffix of ['','-up','-down'])CLIPS['knight-heavy'+suffix]={duration:.58,frames:6,times:[0,.11,.28,.43,.58,.83,1]};
for(const direction of ['up','down'])CLIPS['knight-hurt-'+direction]={...CLIPS['knight-hurt']};
for(const theme of ['jungle','abyss','confluence'])for(const name of ['imp-walk','imp-attack','charger-walk','charger-charge','mage-walk','mage-cast'])CLIPS[theme+'-'+name]={...CLIPS[name]};
function frameAt(time,duration,count=6,loop=false,times=null){return Rules.weightedFrame(time,duration,count,loop,times);}
function dashClip(direction, progress){
 const name='knight-skill'+(['up','down'].includes(direction)?'-'+direction:'');
 const rule=CLIPS[name];
 return {...rule,name,direction,action:'skill',frame:frameAt(progress,1,rule.frames,false,rule.times)};
}
function playerClip(p){
 if(p.dash)return {...dashClip(p.animDirection,p.dash.age/p.dash.duration),serial:p.poseSerial};
 const action=['attack','skill','hurt','death'].includes(p.anim)?p.anim:p.moving?'walk':'idle';
 const direction=action==='walk'||action==='idle'?(p.direction||'right'):(p.animDirection||p.direction||'right');
 const suffix=direction==='up'||direction==='down'?'-'+direction:'';
 const technique=action==='attack'&&Pose.technique(p.primaryWeapon)==='heavy'?'heavy':action;
 const name='knight-'+technique+suffix,rule=CLIPS[name];
 return {name,time:action==='walk'?p.walk:p.animTime,duration:['attack','skill','hurt','death'].includes(action)?(p.animDuration||rule.duration):rule.duration,loop:rule.loop,frames:rule.frames,times:rule.times,direction,action,serial:p.poseSerial||0};
}
function enemyClip(e){let clip;
 if(e.type===0)clip=e.phase==='strike'?{name:'imp-attack',time:e.attackTime,duration:.52}:{name:'imp-walk',time:e.walk,duration:.5,loop:true};
 else if(e.type===1){if(e.phase==='windup')clip={name:'charger-charge',frame:Math.min(1,Math.floor((.85-e.clock)/.85*2))};else if(e.phase==='charge')clip={name:'charger-charge',frame:2+Math.floor(e.age*18)%2};else if(e.phase==='recover')clip={name:'charger-charge',frame:4+Math.min(1,Math.floor((.75-e.clock)/.75*2))};else clip={name:'charger-walk',time:e.walk,duration:.68,loop:true};}
 else clip=e.phase==='cast'?{name:'mage-cast',time:e.castTime,duration:.62}:{name:'mage-walk',time:e.age,duration:1.05,loop:true};
 if(e.skin)clip.name=e.skin+'-'+clip.name.split('-').at(-1);
 return {...CLIPS[clip.name],...clip};
}
class MotionRenderer{
 constructor(ctx,floor,images,sheets){this.ctx=ctx;this.floor=floor;this.images=images;this.sheets=sheets;this.particles=[];this.trails=[];this.lastTime=0;this.lastFoot=-1;this.lastEnemyDust=0;this.flash=0;this.loadErrors=[];this.poseStates=new Map();this.helmetFrames=new Map();this.coverCanvas=null;}
 reset(){this.particles=[];this.trails=[];this.lastTime=0;this.lastFoot=-1;this.flash=0;this.poseStates.clear();}
 particle(x,y,n,color,speed=90,life=.45){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=speed*(.3+Math.random()*.7);this.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,life,max:life,color,size:1+Math.random()*3});}if(this.particles.length>220)this.particles.splice(0,this.particles.length-220);}
 event(type,d,g){const p=g?.player;if(!p)return;const x=d.x??p.x,y=d.y??p.y;
  if(type==='dashLand'||type==='dashStart'){this.particle(x,y+11,type==='dashLand'?7:4,type==='dashLand'?'#ffd285':'#ff8c37',96,.27);}
  else if(type==='contractClear'){this.particle(p.x,p.y-18,18,'#dfbd81',110,.4);}
  else if(type==='seal'){this.particle(p.x,p.y-8,24,'#bde8b6',90,.6);}
  else if(type==='attack'){this.particle(x+Math.cos(d.angle)*52,y+Math.sin(d.angle)*40-12,d.hit?16:5,'#a9e8d9',145,.24);if(d.hit)this.flash=.045;}
  else if(type==='borrow'){this.particle(x,y-18,65,'#d3a3f0',230,.7);this.flash=.15;}
  else if(type==='castStart')this.particle(x,y-15,18,'#ab78d4',40,.4);
  else if(type==='hurt'){this.particle(x,y-15,14,'#e5a398',150,.4);this.flash=.08;}
  else if(type==='kill')this.particle(x,y-12,14,['#ba6765','#c68f57','#b087d2'][d.type]||'#b57e73',95,.42);
  else if(type==='shot')this.particle(x+12,y-25,7,'#c295e7',65,.3);
  else if(type==='charge')this.particle(x,y+14,14,'#b9a481',95,.45);
  else if(type==='upgrade')this.particle(p.x,p.y-18,22,'#e6c985',95,.65);
  else if(type==='heal')this.particle(p.x,p.y,7,'#9acf9d',40,.6);
 }
 tick(g){const now=g.visualTime,dt=Math.min(.1,Math.max(0,now-this.lastTime));this.lastTime=now;this.flash=Math.max(0,this.flash-dt);for(const q of this.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.pow(.12,dt);q.vy+=65*dt;q.life-=dt;}this.particles=this.particles.filter(q=>q.life>0);const alive=new Set(['player',...g.enemies.map(e=>'e'+e.id)]);for(const key of this.poseStates.keys())if(!alive.has(key))this.poseStates.delete(key);for(const q of this.trails)q.life-=dt;this.trails=this.trails.filter(q=>q.life>0);
  const p=g.player,foot=Math.floor(p.walk/.64*8);if(p.moving&&foot!==this.lastFoot&&(foot%4===0)){this.particle(p.x,p.y+12,3,'#9c9b8140',27,.25);this.lastFoot=foot;}
  if(now-this.lastEnemyDust>.065){this.lastEnemyDust=now;for(const e of g.enemies)if(e.phase==='charge'){this.trails.push({x:e.x,y:e.y,facing:e.facing,frame:2+Math.floor(e.age*18)%2,skin:e.skin,scale:e.scale,life:.18});this.particle(e.x-e.dirX*20,e.y+13,2,'#bd9b6b70',32,.23);}if(this.trails.length>24)this.trails.splice(0,this.trails.length-24);}
 }
 drawClip(name,frame,x,y,size,facing=1,alpha=1,bright=false,c=this.ctx){
  const meta=globalThis.DebtKnightAnimationData?.[name]||{},im=this.sheets[name];
  size=meta.size?meta.size*(size/({knight:144,imp:96,charger:156,mage:134}[name.split('-').find(s=>['knight','imp','charger','mage'].includes(s))]||size)):size;const columns=meta.columns||3,rows=meta.rows||2;
  frame=Math.max(0,Math.min((meta.frames||CLIPS[name]?.frames||6)-1,frame));
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(facing,1);c.globalAlpha*=alpha;if(bright)c.filter='brightness(1.6)';
  if(im){const cw=im.width/columns,ch=im.height/rows;c.drawImage(im,(frame%columns)*cw,Math.floor(frame/columns)*ch,cw,ch,-size*(meta.anchorX??.5),14-size*(meta.anchorY??.8),size,size);}
  else{const fallback=this.images[name.split('-').find(s=>['knight','imp','charger','mage'].includes(s))];if(fallback){const h=size*.55,w=h*fallback.width/fallback.height;c.drawImage(fallback,-w/2,-h+14,w,h);}}
  c.restore();
 }
 pose(clip,size,a,g){
  const fr=clip.frame??frameAt(clip.time,clip.duration,clip.frames||6,clip.loop,clip.times);
  let facing=clip.direction?clip.direction==='left'?-1:1:a.facing||1;
  if(a.phase==='charge'||a.phase==='windup')facing=a.dirX<0?-1:1;
  if(a.phase==='cast')facing=Math.cos(a.castAngle??a.angle)<0?-1:1;
  const current={name:clip.name,frame:fr,size,facing},key=clip.name+':'+facing+':'+(clip.serial||0);
  const id=a.enemy?'e'+a.id:'player';let state=this.poseStates.get(id);
  if(!state){state={key,current,previous:null,start:g.visualTime};this.poseStates.set(id,state);}
  else if(state.key!==key){state.previous=state.current;state.key=key;state.start=g.visualTime;}
  state.current=current;
  const mix=state.previous?Rules.blendAmount(g.visualTime-state.start,clip.action==='attack'?.045:clip.action==='death'?.06:.075):1;
  if(mix>=1)state.previous=null;
  return {current,previous:state.previous,mix};
 }
 actor(a,g){
  if(a.boss){Combat.boss(this.ctx,a,g,this.images);return;}
  const c=this.ctx,p=g.player,enemy=a.enemy,clip=enemy?enemyClip(a):playerClip(a),size=enemy?(a.type===0?96:a.type===1?156:134)*(a.scale||1):KNIGHT_SIZE;
  const pose=this.pose(clip,size,a,g),spawn=enemy?Math.max(0,Math.min(1,1-a.spawn/.7)):1;
  const body=enemy?Pose.enemy(a):Pose.player(a,g);
  c.save();c.globalAlpha=spawn;Field.shadow(c,a.x,a.y,enemy?(a.type===1?29:19):24*Pose.PLAYER_SCALE,body.lift,1);
  if(enemy&&a.tier>0){c.strokeStyle=a.color;c.lineWidth=a.tier+1;c.globalAlpha*=.8;c.beginPath();c.ellipse(a.x,a.y+12,a.r+5,8,0,0,Math.PI*2);c.stroke();c.globalAlpha=spawn;c.filter=a.mapId!=='fortress'?(a.tier>=2?'brightness(1.1) saturate(.85)':'brightness(1.06)'):a.kind==='stalker'?'hue-rotate(135deg) saturate(.8)':a.kind==='raider'?'sepia(.3) saturate(1.4)':'brightness(1.15)';}
  const hurt=enemy?a.hit>0:p.anim==='hurt',invuln=!enemy&&p.invuln>0&&p.anim!=='skill';
  c.save();Pose.atFeet(c,a.x,a.y,body);
  const q=pose.current;
  // Use a clean exposure through an attack. Overlaying opposing sword poses makes a second blade.
  const blend=pose.previous&&clip.action!=='attack'&&!a.dash&&!(enemy&&a.phase!=='move');
  if(blend){const prev=pose.previous;this.drawClip(prev.name,prev.frame,a.x,a.y,prev.size,prev.facing,1-pose.mix,hurt);}
  this.drawClip(q.name,q.frame,a.x,a.y,q.size,q.facing,(blend?pose.mix:1)*(invuln&&Math.floor(g.visualTime*14)%2===0?.72:1),hurt);
  c.restore();
  if(enemy&&a.phase==='strike')Field.claw(c,a);
  if(enemy&&a.phase==='cast')Field.spell(c,a);
  c.filter='none';if(enemy&&a.debt){c.strokeStyle='#d29e76aa';c.lineWidth=1;c.beginPath();c.ellipse(a.x,a.y+13,a.r+5,7,0,0,Math.PI*2);c.stroke();}
  if(enemy&&(a.hp<a.maxHp||a.tier>0)&&a.hp>0){const top=a.y-(a.type===1?92:a.type===2?87:73)*(a.scale||1);c.fillStyle='#151c1d';c.fillRect(a.x-19,top,38,4);c.fillStyle=a.color||'#b66f76';c.fillRect(a.x-18,top+1,36*Math.max(0,a.hp/a.maxHp),2);}
  if(enemy&&a.tier>0){c.fillStyle=a.color;const top=a.y-(a.type===1?92:a.type===2?87:73)*(a.scale||1)-10;for(let i=0;i<a.tier;i++){const x=a.x+(i-(a.tier-1)/2)*7;c.beginPath();c.moveTo(x,top-3);c.lineTo(x+2,top);c.lineTo(x,top+3);c.lineTo(x-2,top);c.closePath();c.fill();}}

  c.restore();
 }
 echoes(f,g){
  const elapsed=f.max-f.life,c=this.ctx;
  const direction=f.direction;
  for(const capture of [.024,.072,.12]){
   const age=elapsed-capture;if(age<0||age>.15)continue;
   const t=capture/f.travelTime,x=f.x+(f.toX-f.x)*t,y=f.y+(f.toY-f.y)*t;
   const clip=dashClip(direction,t);
   c.save();Pose.atFeet(c,x,y,Pose.dashPose(capture,f.angle));
   this.drawClip(clip.name,clip.frame,x,y,KNIGHT_SIZE,direction==='left'?-1:1,.24*(1-age/.15));c.restore();
  }
 }
 makeSurface(width,height){
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
  if(typeof document==='undefined')return new this.floor.constructor(width,height);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas;
 }
 helmetFrame(pose){
  const key=pose.name+':'+pose.frame;
  if(this.helmetFrames.has(key))return this.helmetFrames.get(key);
  // World-sized art with its origin at (48,84); facing and body lean are applied at draw time.
  const frame=this.makeSurface(96,96),c=frame.getContext('2d');
  const paint=(dx,dy)=>this.drawClip(pose.name,pose.frame,48+dx,84+dy,KNIGHT_SIZE,1,1,false,c);
  for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]])paint(dx,dy);
  c.globalCompositeOperation='source-in';c.fillStyle='#b8ffe5';c.fillRect(0,0,96,96);
  c.globalCompositeOperation='destination-out';paint(0,0);
  c.globalCompositeOperation='source-over';c.globalAlpha=.83;paint(0,0);c.globalAlpha=1;
  // Taper across the pauldrons so the knight still reads as standing behind the crowd.
  c.globalCompositeOperation='destination-in';
  const fade=c.createLinearGradient(0,48,0,69);fade.addColorStop(0,'#fff');fade.addColorStop(1,'transparent');
  c.fillStyle=fade;c.fillRect(0,0,96,96);
  this.helmetFrames.set(key,frame);return frame;
 }
 revealCoveredKnight(g,actors){
  const p=g.player;
  if(p.hp<=0)return;
  let mask=null,layer;
  const left=Math.round(p.x)-72,top=Math.round(p.y)-100;
  for(const e of actors){
   if(!e.enemy||e.y<=p.y||e.spawn>=(e.boss?1.4:.7))continue;
   const extent=e.boss?210:110*e.scale;
   if(e.y-p.y>extent||Math.abs(e.x-p.x)>extent)continue;
   if(!mask){
    layer=this.coverCanvas||(this.coverCanvas=this.makeSurface(144,128));
    mask=layer.getContext('2d');mask.clearRect(0,0,144,128);
    mask.save();mask.translate(-left,-top);
   }
   if(e.boss){Combat.boss(mask,e,g,this.images);continue;}
   const pose=this.poseStates.get('e'+e.id).current;
   mask.save();Pose.atFeet(mask,e.x,e.y,Pose.enemy(e));
   this.drawClip(pose.name,pose.frame,e.x,e.y,pose.size,pose.facing,Math.min(1,1-e.spawn/.7),false,mask);
   mask.restore();
  }
  if(!mask)return;
  const pose=this.poseStates.get('player').current;
  mask.globalCompositeOperation='source-in';
  Pose.atFeet(mask,p.x,p.y,Pose.player(p,g));
  mask.translate(Math.round(p.x),Math.round(p.y));mask.scale(pose.facing,1);
  mask.drawImage(this.helmetFrame(pose),-48,-84);mask.restore();
  this.ctx.drawImage(layer,left,top);
 }
 fallen(corpse,g){
  const c=this.ctx,actor=corpse.actor,t=corpse.age/corpse.duration,fall=Pose.easeOut(t/.75);
  const dx=Math.cos(actor.impactAngle),dy=Math.sin(actor.impactAngle),mass=actor.boss?1.7:1;
  const x=corpse.x+dx*fall*14/mass,y=corpse.y+dy*fall*9/mass;
  const alpha=1-Pose.smooth((t-.38)/.62);
  Field.shadow(c,x,y,(actor.boss?46:actor.type===1?25:17)*alpha,0,alpha);
  c.save();c.globalAlpha*=alpha;c.translate(x,y+14);c.rotate(dx*fall*(actor.boss?.42:.78));
  c.translate(0,-14-Math.sin(t*Math.PI)*7+fall*6);
  if(actor.boss)Combat.boss(c,{...actor,x:0,y:0,phase:'fallen',spawn:0},g,this.images);
  else{
   const clip=enemyClip(actor),fr=clip.frame??frameAt(clip.time,clip.duration,clip.frames,clip.loop,clip.times);
   this.drawClip(clip.name,fr,0,0,(actor.type===1?156:actor.type===2?134:96)*actor.scale,actor.facing,1,t<.09);
  }
  c.restore();
 }
 hazardEdges(g,seen){const c=this.ctx;for(const e of g.enemies){if(e.type!==2||e.phase!=='cast'||e.castDone||e.spawn>0||e.hp<=0)continue;const a=e.castAngle??e.angle;c.save();c.translate(e.x,e.y-16);c.rotate(a);c.setLineDash([9,9]);c.strokeStyle='#ffce85ab';c.lineWidth=2;c.beginPath();c.moveTo(20,0);c.lineTo(205,0);c.stroke();c.setLineDash([]);c.restore();}for(const e of g.enemies){if(e.hp<=0||e.type!==1||e.phase!=='windup'||!seen(e,400))continue;c.save();c.translate(e.x,e.y);c.rotate(Math.atan2(e.dirY,e.dirX));c.globalAlpha=.96;c.strokeStyle='#241b12';c.lineWidth=6;c.strokeRect(0,-23,300,46);c.strokeStyle='#ffb64f';c.lineWidth=2.5;c.strokeRect(0,-23,300,46);c.beginPath();for(const x of [55,140,225]){c.moveTo(x-10,-7);c.lineTo(x,0);c.lineTo(x-10,7);}c.lineJoin='round';c.strokeStyle='#241b12';c.lineWidth=6;c.stroke();c.strokeStyle='#ffbf62';c.lineWidth=2.5;c.stroke();c.restore();}}
 render(g){const c=this.ctx,p=g.player,t=g.visualTime,cam=g.camera||World.cameraAt(p),seen=(a,pad=110)=>World.visible(a.x,a.y,cam,pad);this.tick(g);c.save();c.fillStyle='#202a2a';c.fillRect(0,0,1280,720);if(g.shake>0&&!g.reducedMotion)c.translate(Math.sin(t*173.8)*g.shake*.5,Math.cos(t*239.1)*g.shake*.5);c.translate(-cam.x,-cam.y);c.drawImage(this.floor,cam.x,cam.y,1280,720,cam.x,cam.y,1280,720);
  Scenery.drawAmbient(c,g,cam);Combat.world(c,g,false);
  Combat.hazards(c,g,false);Combat.effects(c,g,true);
  for(const e of g.enemies){if(!seen(e,400)||e.phase!=='windup')continue;
   c.save();c.translate(e.x,e.y);c.rotate(Math.atan2(e.dirY,e.dirX));
   c.fillStyle='#f1a04c20';c.fillRect(0,-23,300,46);c.fillStyle='#efb06435';c.fillRect(0,-23,300*Pose.smooth(1-e.clock/.85),46);c.restore();
  }
  for(const o of g.orbs.filter(o=>seen(o,30))){const bob=Math.sin(t*4+o.x)*2;c.save();c.translate(o.x,o.y+bob);c.globalAlpha=.86+Math.sin(t*5+o.x)*.14;if(o.heal){c.fillStyle='#87c89f';c.fillRect(-2,-6,4,12);c.fillRect(-6,-2,12,4);}else{c.rotate(t*1.2);c.fillStyle='#574a2a55';c.fillRect(-7,-7,14,14);c.fillStyle='#e6bf70';c.fillRect(-3,-3,6,6);c.fillStyle='#fff1b3';c.fillRect(-1,-1,2,2);}c.restore();}
  for(const f of g.fx)if(f.type==='summon'){const a=f.life/f.max;c.save();c.globalAlpha=Math.min(1,a*2);c.strokeStyle=f.color;c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y,28*(1-a*.3),10,0,0,Math.PI*2);c.stroke();for(let i=0;i<5;i++){let ang=i/5*Math.PI*2;c.fillStyle=f.color;c.fillRect(f.x+Math.cos(ang)*20,f.y-30*(1-a)+Math.sin(ang)*8,2,8*a);}c.restore();}
  for(const tr of this.trails)this.drawClip(tr.skin?tr.skin+'-charge':'charger-charge',tr.frame,tr.x,tr.y,156*(tr.scale||1),tr.facing,tr.life/.18*.2);
  for(const corpse of g.corpses)if(seen(corpse,180))this.fallen(corpse,g);
  if(!g.reducedMotion)for(const f of g.fx)if(f.type==='dashTrail')this.echoes(f,g);
  c.save();c.globalAlpha=g.enemies.length>40?.72:.92;WeaponMotion.draw(c,g,this.images,true);c.restore();
  const actors=[...g.enemies.filter(e=>e.hp>0&&seen(e)).map(e=>({...e,enemy:true})),{...p,enemy:false}].sort((a,b)=>a.y-b.y);for(const a of actors)this.actor(a,g);
  c.save();c.globalAlpha=g.enemies.length>40?.72:.92;WeaponMotion.draw(c,g,this.images,false);c.restore();
  Combat.effects(c,g,false);Combat.world(c,g,true);
  for(const b of g.bullets)if(b.friendly)WeaponMotion.projectile(c,b,g);
  for(const f of g.fx){const a=f.life/f.max;c.save();if(f.type==='slash'){c.translate(f.x,f.y);c.rotate(f.angle);c.globalAlpha=a;c.strokeStyle='#b8f3df';c.lineWidth=2+8*a;c.beginPath();c.arc(0,0,f.r*(.85+.15*(1-a)),-1.1+(.5*(1-a)),1.1);c.stroke();c.strokeStyle='#f3fff4';c.lineWidth=2;c.beginPath();c.arc(0,0,f.r*.98,-.7,1);c.stroke();}else if(f.type==='burst'){const r=f.r*(1-a*.85);c.globalAlpha=a*.9;c.strokeStyle='#dcadf5';c.lineWidth=8*a+1;c.beginPath();c.ellipse(f.x,f.y,r,r*.76,0,0,Math.PI*2);c.stroke();c.fillStyle='#b575dd12';c.fill();c.strokeStyle='#b786e36f';c.lineWidth=2;c.beginPath();c.arc(f.x,f.y,r*.83,0,Math.PI*2);c.stroke();for(let i=0;i<18;i++){let ang=i/18*Math.PI*2;c.fillStyle='#e9c7ff';c.fillRect(f.x+Math.cos(ang)*r,f.y+Math.sin(ang)*r*.76,3,10*a+2);}}else if(f.type==='settle'){c.globalAlpha=a*.12;c.fillStyle='#e5a16b';c.fillRect(cam.x,cam.y,1280,720);}c.restore();}
  for(const q of this.particles)Field.dust(c,q);c.globalAlpha=1;
  c.textAlign='center';c.textBaseline='middle';for(const tx of g.texts){c.globalAlpha=Math.min(1,tx.life*3);c.font=`bold ${tx.text.length>5?14:16}px 'Malgun Gothic',sans-serif`;c.strokeStyle='#111b1d';c.lineWidth=3;c.strokeText(tx.text,tx.x,tx.y);c.fillStyle=tx.color;c.fillText(tx.text,tx.x,tx.y);}c.globalAlpha=1;
  c.globalAlpha=1;
  this.revealCoveredKnight(g,actors);
  this.hazardEdges(g,seen);Combat.hazards(c,g,true);
  for(const b of g.bullets){if(b.friendly)continue;c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.fillStyle=b.color?b.color+'66':'#bd81dd66';c.beginPath();c.moveTo(-23,0);c.lineTo(0,-5);c.lineTo(5,0);c.lineTo(0,5);c.closePath();c.fill();c.fillStyle=b.color||'#e3b4fa';c.beginPath();c.arc(0,0,b.r,0,Math.PI*2);c.fill();c.strokeStyle='#18232d';c.lineWidth=2.5;c.stroke();c.fillStyle='#fff0ff';c.fillRect(-2,-2,4,4);c.restore();}
  c.restore();
  Combat.hud(c,g);Combat.overlay(c,g);
  // A quiet minimap shows world position and nearby pressure without zooming out.
  c.save();const mx=1110,my=503,mw=142,mh=82;c.fillStyle='#111b1dd9';c.fillRect(mx-7,my-21,mw+14,mh+29);c.strokeStyle='#677c7355';c.lineWidth=1;c.strokeRect(mx,my,mw,mh);c.fillStyle='#bac6b2';c.font="10px 'Malgun Gothic',sans-serif";c.textAlign='left';c.fillText(Maps.mapById(g.mapId).short+' 지도',mx,my-7);
  for(const seal of g.seals||[]){c.fillStyle=seal.done?'#c5f1ca':'#e7c17e';c.fillRect(mx+seal.x/World.W*mw-2,my+seal.y/World.H*mh-2,4,4);}
  for(const q of World.LANDMARKS){c.fillStyle='#677e7155';c.beginPath();c.arc(mx+q.x/World.W*mw,my+q.y/World.H*mh,3,0,Math.PI*2);c.fill();}
  c.strokeStyle='#90c8b66b';c.strokeRect(mx+cam.x/World.W*mw,my+cam.y/World.H*mh,1280/World.W*mw,720/World.H*mh);
  for(const e of g.enemies){if(e.hp<=0)continue;c.fillStyle=e.debt?'#e8b974':'#bd7778';c.fillRect(mx+e.x/World.W*mw-1,my+e.y/World.H*mh-1,2,2);}
  c.fillStyle='#bcebd7';c.beginPath();c.arc(mx+p.x/World.W*mw,my+p.y/World.H*mh,2.6,0,Math.PI*2);c.fill();
  if(this.flash>0&&!g.reducedMotion){c.fillStyle=`rgba(${p.anim==='skill'?'215,168,248':'204,232,218'},${Math.min(.18,this.flash*.85)})`;c.fillRect(0,0,1280,720);}if(p.hp<25){c.strokeStyle=`rgba(190,61,64,${.14+Math.sin(t*4)*.07})`;c.lineWidth=25;c.strokeRect(0,0,1280,720);}c.restore();
 }
}
const api={CLIPS,frameAt,playerClip,enemyClip,MotionRenderer};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
