(function(root){
'use strict';
const Armory=typeof module!=='undefined'&&module.exports?require('./armory.js'):root.DebtKnightArmory;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const easeOut=x=>1-(1-clamp(x))**3;
const TAU=Math.PI*2;

// World-space shifts describe the weight transfer. Rotation and squash pivot at the boots.
function neutral(){return {x:0,y:0,lift:0,lean:0,sx:1,sy:1};}
function shift(p,angle,amount){p.x+=Math.cos(angle)*amount;p.y+=Math.sin(angle)*amount;}
function technique(id){
 const kind=Armory.WEAPONS[id]?.kind;
 if(['axe','fireaxe','slam'].includes(kind))return 'heavy';
 if(['shield','bastion'].includes(kind))return 'brace';
 if(['shot','rain'].includes(kind))return 'release';
 if(kind==='thrust')return 'thrust';
 return 'cut';
}
function strokePose(p,time,angle,form){
 const heavy=form==='heavy',braced=form==='brace',shot=form==='release';
 const load=smooth(time/.34)*(1-smooth((time-.34)/.09));
 const push=easeOut((time-.335)/.115)*(1-smooth((time-.51)/.41));
 const catchWeight=Math.sin(Math.PI*clamp((time-.57)/.40));
 const weight=heavy?1.35:braced?.83:1;
 const travel=shot?-6:form==='thrust'?15:braced?6:10;
 shift(p,angle,travel*push-(shot?2:5)*weight*load-1.8*catchWeight);
 p.lean=Math.cos(angle)*weight*(-.095*load+(shot?-.055:.105)*push-.024*catchWeight);
 p.sy+=weight*(-.052*load+.023*push-.016*catchWeight);
 p.sx+=weight*(.023*load-.01*push);
}
function dashPose(age,angle){
 const p=neutral(),q=clamp(age/.18),launch=easeOut(q/.19);
 const hold=launch*(1-.45*smooth((q-.72)/.28));
 p.lean=Math.cos(angle)*.22*hold;
 p.sy=1-.12*hold;p.sx=1+.055*hold;
 p.lift=3.1*Math.sin(q*Math.PI);
 return p;
}
function player(p,g){
 if(p.dash)return dashPose(p.dash.age,p.dash.angle);
 const pose=neutral(),t=p.animDuration?clamp(p.animTime/p.animDuration):0;
 if(p.anim==='attack')strokePose(pose,t,p.attackAngle,technique(p.primaryWeapon));
 else if(p.anim==='hurt'&&g.lastHarm){
  const angle=Math.atan2(p.y-g.lastHarm.y,p.x-g.lastHarm.x);
  const hit=easeOut(t/.12)*(1-smooth((t-.12)/.81));
  shift(pose,angle,hit*6);pose.lean=Math.cos(angle)*hit*.095;pose.sy-=hit*.035;
 }else if(p.anim==='idle'){
  const pressure=clamp((p.moveSpeed||0)/205),step=p.walk/.64*TAU;
  pose.lift=(1-Math.cos(step*2))*.74*pressure;
  pose.lean=(p.vx||0)/205*.048+Math.sin(step)*.016*pressure;
  pose.sy+=.008*Math.sin(g.visualTime*3.8)*(1-pressure);
  const land=g.dashCombos?.at(-1);
  if(land&&land.age<.18){const settle=1-smooth(land.age/.18);pose.sy-=.09*settle;pose.sx+=.04*settle;pose.lean+=Math.cos(land.angle)*.115*settle;}
 }
 return pose;
}
function enemy(e){
 const p=neutral(),side=e.facing||1;
 if(e.phase==='strike'){
  const q=clamp(e.attackTime/.52),coil=smooth(q/.39)*(1-smooth((q-.40)/.14)),snap=easeOut((q-.42)/.14)*(1-smooth((q-.60)/.4));
  shift(p,e.angle,8*snap-3.5*coil);p.lean=side*(.13*snap-.09*coil);p.sy+=.04*snap-.07*coil;
 }else if(e.phase==='windup'){
  const q=smooth(1-e.clock/.85);shift(p,Math.atan2(e.dirY,e.dirX),-5*q);p.sy-=.11*q;p.sx+=.06*q;p.lean=side*.075*q;
 }else if(e.phase==='charge'){
  p.lean=.14*(e.dirX||0);p.sy-=.055;p.lift=1.6*Math.abs(Math.sin(e.walk*12));
 }else if(e.phase==='recover'){
  const brake=1-smooth((.75-e.clock)/.75);p.lean=-side*.14*brake;p.sy-=.055*brake;
 }else if(e.phase==='cast'){
  const q=clamp(e.castTime/.62),inhale=Math.sin(Math.PI*clamp(q/.52)),release=easeOut((q-.48)/.09)*(1-smooth((q-.57)/.43));
  p.lift=4.5*inhale;shift(p,e.castAngle??e.angle,-4*release);p.lean=-side*.095*release;p.sy+=.026*inhale;
 }else if(e.type===2){p.lift=2+1.9*Math.sin(e.age*4+e.id);}
 else if(e.moving){const stride=e.walk/(e.type===1?.68:.5)*TAU;p.lift=(1-Math.cos(stride))*(e.type===1?1:1.6);p.lean=Math.sin(stride)*.025*side;}
 if(e.hit>0){
  const hit=clamp(e.hit/.13),kick=Math.sin((1-hit)*Math.PI*.9+.22)*hit;
  const angle=e.impactAngle??(e.angle+Math.PI);
  shift(p,angle,(e.type===1?4:7)*kick);p.lean+=Math.cos(angle)*.13*kick;p.sy-=.035*kick;
 }
 return p;
}
function atFeet(c,x,y,p){
 c.translate(x+p.x,y+14+p.y-p.lift);c.rotate(p.lean);c.scale(p.sx,p.sy);c.translate(-x,-y-14);
}
const PLAYER_SCALE=.8;
const api={PLAYER_SCALE,technique,player,enemy,dashPose,atFeet,smooth,easeOut};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightPose=api;
})(typeof globalThis!=='undefined'?globalThis:this);
