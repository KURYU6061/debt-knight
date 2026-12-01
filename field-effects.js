(function(root){
'use strict';
const Pose=typeof module!=='undefined'&&module.exports?require('./pose-choreography.js'):root.DebtKnightPose;
const TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
function fill(c,color){c.fillStyle=color;c.fill();}
function oval(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);fill(c,color);
}
function shadow(c,x,y,r,lift,opacity){
 const spread=r*(1+.009*lift);
 c.save();c.globalAlpha*=opacity;
 oval(c,x,y+14,spread,spread*.25,'#09131848');
 oval(c,x,y+14,spread*.69,spread*.145,'#06101572');
 c.restore();
}
// Each slash is one continuous brush mark. The claw opens from the wrist toward its target.
function claw(c,e){
 const q=e.attackTime/.52;
 if(q<.38||q>.82)return;
 const swing=Pose.easeOut((q-.38)/.23),fade=1-Pose.smooth((q-.60)/.22);
 c.save();c.translate(e.x,e.y-17);c.rotate(e.angle);c.globalAlpha*=fade;
 for(let i=0;i<3;i++){
  c.save();c.translate(12+i*5,-9+i*6);c.rotate(-.67+swing*.76);
  const length=(22-i*3)*swing;
  c.beginPath();c.moveTo(-4,-2);c.quadraticCurveTo(length*.47,-7,length,9);
  c.quadraticCurveTo(length*.56,-2,-4,-2);fill(c,i===1?'#ffe6bc':'#ef936e');
  c.restore();
 }c.restore();
}
function spell(c,e){
 const q=clamp(e.castTime/.62),aim=e.castAngle??e.angle;
 const charge=clamp(q/.52),release=clamp((q-.52)/.28),power=1-release;
 if(!power)return;
 const color=e.projectileColor||'#cf9aed',r=3+8*charge;
 c.save();c.translate(e.x,e.y-16);c.rotate(aim);c.globalAlpha*=power;
 // Three wisps converge on the actual muzzle before the core breaks outward.
 for(let i=0;i<3;i++){
  c.save();c.rotate(i*TAU/3+q*4);const gap=9+(1-charge)*18;
  c.beginPath();c.moveTo(gap,-1);c.bezierCurveTo(gap+8,-3,gap+10,-11,gap+8,-16);
  c.quadraticCurveTo(gap+10,-7,gap,-1);fill(c,color);c.restore();
 }
 oval(c,0,0,r*1.3,r*.95,color+'63');
 oval(c,release*10,0,r*(1+release),r*(.7-release*.32),'#fff7e8');
 c.restore();
}
function flame(c,x,y,h,w,bend,base,tip){
 c.save();c.translate(x,y);
 const grad=c.createLinearGradient(0,-h,0,1);
 grad.addColorStop(0,tip);grad.addColorStop(.7,base);grad.addColorStop(1,'#793840');
 c.beginPath();c.moveTo(-w,0);c.bezierCurveTo(-w*1.65,-h*.32,bend+w*.65,-h*.63,bend,-h);
 c.bezierCurveTo(bend+w*1.7,-h*.54,w*.5,-h*.38,w,0);c.quadraticCurveTo(0,4,-w,0);fill(c,grad);
 c.beginPath();c.moveTo(-w*.4,0);c.quadraticCurveTo(-w*.46,-h*.21,bend*.42,-h*.5);
 c.quadraticCurveTo(w*.68,-h*.17,w*.46,0);fill(c,'#ffdc8d');c.restore();
}
// The coal banks form a continuous ground mark. These offsets are in route space,
// so rotating or reversing the dash preserves the footprint of the burning lane.
const COALS=[[0,0],[.09,-3],[.18,2],[.32,-3],[.39,-1],[.47,4],[.62,1],[.74,-4],[.86,2],[1,0]];
const FLARES=[[.08,.70,-1],[.23,1.10,1],[.45,.60,1],[.57,.86,-1],[.78,1.03,1],[.94,.55,-1]];
function emberBed(c,dx,dy,length,age,seed){
 c.save();c.rotate(Math.atan2(dy,dx));
 const cross=t=>Math.sin(t*11+seed)*3;
 const hot=1-Pose.smooth((age-.18)/1.78);
 c.beginPath();
 for(const [t,offset] of COALS){
  const y=cross(t)+offset-(3+9*Math.sin(t*Math.PI));
  if(t===0)c.moveTo(0,y);else c.lineTo(t*length,y);
 }
 for(let i=COALS.length-1;i>=0;i--){
  const [t,offset]=COALS[i];c.lineTo(t*length,cross(t)+offset+2+7*Math.sin(t*Math.PI));
 }
 c.closePath();fill(c,'#321e26d9');
 c.lineCap='round';c.lineJoin='round';
 for(let i=1;i<COALS.length;i++){
  const [t,a]=COALS[i-1],[u,b]=COALS[i],x=t*length,y=cross(t)+a,z=cross(u)+b;
  c.beginPath();c.moveTo(x,y);c.lineTo(u*length,z);
  c.lineWidth=3+4*hot;c.strokeStyle=i%3?'#ad452b':'#7c3731';c.stroke();
  c.beginPath();c.moveTo(x+1,y);c.lineTo((t+(u-t)*(.45+.48*hot))*length,y+(z-y)*.65);
  c.lineWidth=1.4+hot*1.5;c.strokeStyle=i%3===1?'#ffe89a':'#ff9b4d';c.stroke();
  if(i%2){c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y-7);c.lineTo(x+12,y-9);c.lineWidth=1.4;c.strokeStyle='#e97946';c.stroke();}
 }
 c.restore();
}
function flareTongue(c,x,y,h,w,lean,split){
 c.save();c.translate(x,y);c.scale(w,h);
 const paint=c.createLinearGradient(0,0,0,-1);
 paint.addColorStop(0,'#ae362c');paint.addColorStop(.34,'#ed5527');paint.addColorStop(.72,'#ff973e');paint.addColorStop(1,'#ffe8a2');
 c.beginPath();c.moveTo(-1,0);
 c.bezierCurveTo(-1.37,-.18,-.65,-.31,-.75,-.47);
 c.quadraticCurveTo(-.24,-.4,-.31,-.29);
 c.bezierCurveTo(.27,-.47,lean-.70,-.70,lean,-1);
 c.bezierCurveTo(lean-.15,-.71,1.18,-.53,.72,-.33);
 if(split){c.quadraticCurveTo(1.14,-.39,1.32,-.59);c.bezierCurveTo(1.48,-.34,.88,-.25,1.05,-.17);}
 c.quadraticCurveTo(1.1,.05,-1,0);fill(c,paint);
 c.beginPath();c.moveTo(-.62,-.02);c.bezierCurveTo(-.68,-.17,.08,-.25,.12,-.55);
 c.quadraticCurveTo(.62,-.34,.34,-.18);c.quadraticCurveTo(.60,-.22,.69,-.34);
 c.quadraticCurveTo(.79,-.12,.53,-.02);c.closePath();fill(c,'#ffcb65');
 c.restore();
}
function fireTrail(c,f,reduced=false){
 const dx=f.to.x-f.from.x,dy=f.to.y-f.from.y,length=Math.hypot(dx,dy);
 const seed=f.from.x*.021+f.from.y*.011,age=f.age,rank=f.rank||1;
 c.save();c.translate(f.from.x,f.from.y+3);c.globalAlpha*=Pose.smooth(f.left/.45);
 if(length>=3)emberBed(c,dx,dy,length,age,seed);
 // Low heat during the delayed strokes gives the blade priority. At the end
 // only the bed glows, for precisely as long as the ground damage remains live.
 const sustain=(1-Pose.smooth((age-.28)/1.85))*.47;
 const count=Math.max(1,Math.round(Math.min(1,length/195)*FLARES.length));
 for(let j=0;j<count;j++){
  const i=dy<0?count-1-j:j;
  const [t,weight,hand]=FLARES[Math.min(5,Math.floor((i+.5)*6/count))];
  const phase=seed+i*4.3+(reduced?0:age*5.3);
  const front=age-t*.13,ignite=Pose.easeOut((front+.045)/.13)*(1-Pose.smooth((front-.11)/.23));
  const heat=Math.min(1.15,ignite+sustain),width=(10+weight*5)*(.5+.5*heat);
  const height=(70+7*(rank-1))*weight*heat*(.94+.09*Math.sin(phase));
  const x=t*dx+2*Math.sin(i+seed),y=t*dy+3*Math.cos(i*.8+seed);
  if(height>4){
   c.save();c.translate(x,y);c.scale(1,.34);
   const radius=width*2.3,glow=c.createRadialGradient(0,0,0,0,0,radius);
   glow.addColorStop(0,'#ffa04c75');glow.addColorStop(.5,'#e7732e3a');glow.addColorStop(1,'#e7732e00');
   oval(c,0,0,radius,radius,glow);c.restore();
   flareTongue(c,x,y,height,width,hand*(.60+.45*Math.sin(phase))-dx/(length||1)*.42,i%3!==1);
  }
  if(!reduced&&heat>.16&&i%3!==1){
   const drift=(age*(1.45+i*.07)+i*.38)%1;
   c.save();c.globalAlpha*=1-drift;
   oval(c,x+7*Math.sin(phase+drift*3),y-height*.65-27*drift,1.3,2.7,'#ffd786');c.restore();
  }
 }
 c.restore();
}
function burst(c,f,q){
 const grow=Pose.easeOut(q/.73),fade=1-Pose.smooth((q-.38)/.62);
 const radius=f.r*(.12+.88*grow),flare=1-Pose.smooth(q/.38);
 c.save();c.translate(f.x,f.y);c.globalAlpha*=fade;
 c.save();c.scale(1,.67);
 const light=c.createRadialGradient(0,0,0,0,0,radius);
 light.addColorStop(0,'#fff0a9bd');light.addColorStop(.48,'#ff8b2a86');light.addColorStop(1,'#e72b1700');
 oval(c,0,0,radius,radius,light);
 for(let i=0;i<7;i++){
  const start=i*TAU/7+.04,r=radius*(.98+.02*Math.sin(i*4));
  c.beginPath();c.arc(0,0,r,start,start+.68);
  c.strokeStyle=i%2?'#ff982f':'#ffe292';c.lineWidth=2+8*(1-q);c.stroke();
 }
 c.restore();
 // The hot gas rolls out from a common centre. Leave gaps between lobes as they cool.
 for(let i=0;i<7;i++){
  const a=i*TAU/7+.23,travel=radius*(.37+.08*Math.sin(i*5));
  const x=Math.cos(a)*travel,y=Math.sin(a)*travel*.6-17*grow;
  const size=(11+f.r*.17)*(1-.64*q)*(1+.2*Math.cos(i*4));
  const gas=c.createRadialGradient(x-size*.18,y+size*.24,0,x,y,size);
  gas.addColorStop(0,'#fff0a8');gas.addColorStop(.43,'#ffac33');gas.addColorStop(.76,'#eb5927d9');gas.addColorStop(1,'#842f2318');
  oval(c,x,y,size,size,gas);
 }
 for(let i=0;i<11;i++){
  const a=i*TAU/11+.17*Math.sin(i*3),distance=radius*(.5+(i%3)*.18);
  const x=Math.cos(a)*distance,y=Math.sin(a)*distance*.62;
  const plume=(1-q)*(23+37*Math.sin(Math.PI*grow)+i%3*8);
  flame(c,x,y,plume,4+9*(1-q),Math.cos(a)*(12+11*q),'#ee5525',i%2?'#ffb83e':'#ffda79');
  oval(c,x*1.17,y*1.17-40*q,2.6*(1-q),1.5*(1-q),'#ffe4a3');
 }
 if(flare>0){c.globalAlpha*=flare;oval(c,0,-5,8+24*flare,6+15*flare,'#fff0bf');}
 c.restore();
}
function wake(c,f,q,reduced=false){
 const elapsed=q*f.max,head=clamp(elapsed/(f.travelTime||.18)),tail=clamp((elapsed-.065)/.23);
 if(tail>=head)return;
 const dx=f.toX-f.x,dy=f.toY-f.y,length=Math.hypot(dx,dy);
 if(length<5)return;
 c.save();c.translate(f.x,f.y-16);c.rotate(Math.atan2(dy,dx));
 const a=tail*length,b=head*length,span=b-a,fade=(1-q);
 // A tapered hot seam opens behind the moving blade, then cools to copper.
 c.globalAlpha*=fade;
 c.beginPath();c.moveTo(a,2);c.quadraticCurveTo(a+span*.35,-6,b,-2);
 c.lineTo(b+2,1);c.quadraticCurveTo(a+span*.63,7,a,2);fill(c,'#d5572b');
 c.beginPath();c.moveTo(a+span*.15,1);c.quadraticCurveTo(a+span*.6,-3,b,0);
 c.quadraticCurveTo(a+span*.6,2,a+span*.15,1);fill(c,'#ffdd8b');
 for(let i=0;!reduced&&i<5;i++){
  const t=(i+.5)/5,x=a+span*t,drift=(1-t)*Math.sin(i*4+q*11)*13;
  oval(c,x,drift,2+5*t,1+t,i%3?'#ff9a36':'#fff0b3');
 }
 c.restore();
}
function dust(c,q){
 const life=clamp(q.life/q.max);
 c.save();c.translate(q.x,q.y);c.rotate(Math.atan2(q.vy,q.vx));
 c.globalAlpha*=life;c.beginPath();const w=q.size*(.45+.35*life),l=q.size*(1+1.7*life);
 c.moveTo(l,0);c.quadraticCurveTo(0,-w,-l*.75,0);c.quadraticCurveTo(0,w,l,0);fill(c,q.color);c.restore();
}
// Ground markers keep their hit-test footprint. The attack emerges inside that boundary.
function snare(c,h,mapId){
 const age=h.age-h.warning,grow=Pose.easeOut(age/.19),fade=1-Pose.smooth((age-h.left+.28)/.28);
 if(age<0||!fade)return;
 const wood=mapId==='jungle',seed=h.x*.031+h.y*.075;
 c.save();c.globalAlpha*=fade;
 for(let i=0;i<7;i++){
  const a=i*TAU/7+seed,r=h.r*(.38+(i%3)*.15),x=Math.cos(a)*r,y=Math.sin(a)*r;
  const sway=Math.sin(age*4.7+i)*2.5;
  c.save();c.translate(x,y);
  const height=(21+(i*7)%25)*grow,tip=-x*.34+sway;
  if(wood){
   oval(c,0,1,8,3,'#231e22b0');
   c.beginPath();c.moveTo(-7,2);c.bezierCurveTo(-5,-height*.32,tip+9,-height*.64,tip,-height);
   c.bezierCurveTo(tip+15,-height*.80,4,-height*.28,7,1);c.closePath();fill(c,'#574239');
   c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(tip+9,-height*.69,tip,-height);
   c.quadraticCurveTo(tip+13,-height*.76,1,0);fill(c,'#d5b682');
   c.beginPath();c.moveTo(2,-height*.34);c.quadraticCurveTo(-6,-height*.37,-9,-height*.62);
   c.quadraticCurveTo(1,-height*.53,2,-height*.34);fill(c,'#a68a51');
  }else if(i%2){flame(c,0,0,height,5+grow,tip*.35,'#dc783a','#febb81');}
  else{
   c.beginPath();c.moveTo(-6,2);c.bezierCurveTo(-9,-height*.55,tip+8,-height*.73,tip,-height);
   c.quadraticCurveTo(tip+17,-height*.58,6,1);fill(c,'#62c7dbca');
   oval(c,tip+sway,-height-4-grow*4,2.1,3,'#c7f3ef');
  }
  c.restore();
 }
 c.restore();
}
function bossCleave(c,h){
 const q=clamp((h.age-h.warning)/h.left),fade=1-Pose.smooth((q-.45)/.55),sweep=Pose.easeOut(q/.68);
 const a=-h.spread+sweep*.28,b=Math.min(h.spread,a+.26+sweep*2.2),r=h.r*(.71+.29*sweep);
 c.save();c.globalAlpha*=fade;
 c.beginPath();c.arc(0,0,r,a,b);
 c.quadraticCurveTo(Math.cos((a+b)/2)*r*.69,Math.sin((a+b)/2)*r*.69,Math.cos(a)*r,Math.sin(a)*r);
 c.closePath();fill(c,'#fbb97fc4');
 c.beginPath();c.arc(0,0,r,a+.035,b);c.strokeStyle='#ffdfb1';c.lineWidth=3;c.stroke();c.restore();
}
const api={shadow,claw,spell,fireTrail,burst,wake,dust,snare,bossCleave};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightFieldEffects=api;
})(typeof globalThis!=='undefined'?globalThis:this);
