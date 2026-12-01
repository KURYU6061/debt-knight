(function(root){
'use strict';
const Armory=typeof module!=='undefined'&&module.exports?require('./armory.js'):root.DebtKnightArmory;
const {PLAYER_SCALE}=typeof module!=='undefined'&&module.exports?require('./pose-choreography.js'):root.DebtKnightPose;
const TAU=Math.PI*2;
const clamp=value=>Math.max(0,Math.min(1,value));
const settle=t=>1-(1-clamp(t))**3;
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
const styleFor=id=>Armory.effectStyle(id);

function fill(c,paint,alpha=1){
 const opacity=c.globalAlpha;
 c.globalAlpha*=alpha;c.fillStyle=paint;c.fill();c.globalAlpha=opacity;
}
function polygon(c,points,paint,alpha=1){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();fill(c,paint,alpha);
}
// Double-ended brush stroke following a circular path. An exact outer arc
// gives a clean edge even on large final-tier weapons; the belly is hand-shaped.
function ribbon(c,r,width,start,end,color,alpha=1){
 if(width<=0||r<=1||end-start<.018||alpha<=.006)return;
 const span=end-start;
 c.beginPath();c.arc(0,0,r,start,end);
 for(let i=11;i>=0;i--){
  const t=i/12,a=start+span*t;
  const belly=4*t*(1-t)*(.55+.9*t);
  const inner=Math.max(1,r-width*belly);
  c.lineTo(Math.cos(a)*inner,Math.sin(a)*inner);
 }
 c.closePath();fill(c,color,alpha);
}
function glint(c,x,y,angle,length,width,color,alpha=1){
 if(length<.2||width<.15)return;
 const dx=Math.cos(angle),dy=Math.sin(angle),nx=-dy*width,ny=dx*width;
 polygon(c,[x-dx*length*.72,y-dy*length*.72,x+nx,y+ny,x+dx*length*.28,y+dy*length*.28,x-nx,y-ny],color,alpha);
}
function ember(c,x,y,height,width,sway,style,alpha){
 if(height<=.5)return;
 c.save();c.translate(x,y);
 c.beginPath();c.moveTo(-width,0);
 c.bezierCurveTo(-width*1.5,-height*.3,sway+width*.5,-height*.58,sway,-height);
 c.bezierCurveTo(sway+width*1.5,-height*.53,width*1.3,-height*.27,width,0);
 c.quadraticCurveTo(0,width*.45,-width,0);fill(c,style.color,alpha);
 c.beginPath();c.moveTo(-width*.55,0);c.quadraticCurveTo(-width*.45,-height*.23,sway*.48,-height*.57);
 c.quadraticCurveTo(width*.65,-height*.22,width*.48,0);fill(c,style.core,alpha*.9);
 c.restore();
}

function slash(c,f,q,fade,style){
 const sweep=settle(q/.52),shed=smooth((q-.36)/.64);
 const tip=62*PLAYER_SCALE,reach=Math.max(tip,f.r-8),radius=tip+(reach-tip)*settle(q/.72);
 // The weapon starts at the inked sword tip. The leading edge runs ahead of
 // the trailing edge and both tips meet again during the last exposure.
 const start=-1.37+.38*sweep+1.45*shed;
 const end=.18+1.18*sweep+.14*shed;
 const bulk=(f.heavy?34:f.tier===3?27:19)*(1-.68*shed);
 const color=f.variant?style.accent:style.color;
 c.save();
 if((Math.cos(f.angle)<-.01)!==Boolean(f.variant))c.scale(1,-1);
 c.scale(1,.9);
 const sheen=c.createLinearGradient(0,-radius,0,radius);
 sheen.addColorStop(0,style.shade);sheen.addColorStop(.43,color);sheen.addColorStop(.82,style.core);sheen.addColorStop(1,color);
 ribbon(c,radius+3,bulk+9,start-.05,end+.04,style.shade,.42*fade);
 ribbon(c,radius,bulk,start,end,sheen,.98*fade);
 ribbon(c,radius-1,2.5+f.tier*.45,start+.14,end-.02,style.core,.99*fade);
 ribbon(c,radius-bulk*.61,bulk*.26,start+.23,end-.16,style.accent,.64*fade);
 // Separated dry-brush notches appear behind the stroke, never across its edge.
 if(q>.035){
  ribbon(c,radius+7,2.3,start-.12,end-.4,color,.64*fade);
  ribbon(c,radius-bulk-3,3.3,start+.21,end-.44,style.core,.52*fade);
 }
 // Close to contact, a vanishing triangular exposure joins blade and wave.
 if(q<.39){
  const bridge=1-q/.39;
  c.beginPath();c.moveTo(32*PLAYER_SCALE,-2);c.quadraticCurveTo(48*PLAYER_SCALE,-3,radius-2,-8);
  c.quadraticCurveTo(radius+5,-2,radius-3,5);c.quadraticCurveTo(61*PLAYER_SCALE,2,32*PLAYER_SCALE,-2);
  fill(c,color,.34*bridge);
 }
 if(f.type==='fireSlash'){
  for(let i=0;i<6;i++){
   const t=(i+.5)/6,angle=start+(end-start)*t;
   const rr=radius-bulk*(1-t)*.72;
   c.save();c.rotate(angle);c.translate(rr,0);c.rotate(-.7);
   ember(c,0,0,(11+(i%3)*6)*(1-.65*q),4+(i%2)*2,-7+q*9,style,.87*fade);c.restore();
  }
 }
 if(f.heavy||f.tier===3){
  for(let i=0;i<4;i++){
   const a=start+(end-start)*(.28+i*.18),r=radius+5+(i%2)*7+q*17;
   glint(c,Math.cos(a)*r,Math.sin(a)*r,a+1.35,7+(i%3)*5,1.2+i%2,style.accent,fade*.85);
  }
 }
 if(f.radial)ribbon(c,radius*.95,bulk*.52,end+.12,start+TAU-.1,style.accent,.60*fade);
 c.restore();
}

function ward(c,f,q,fade,style){
 const progress=settle(q/.82),r=36+(f.r-36)*progress;
 const sectors=f.radial?9:5,span=f.radial?TAU:2.95,start=-span/2;
 const depth=10+13*Math.sin(Math.PI*(.12+.79*q));
 for(let i=0;i<sectors;i++){
  const mid=start+span*(i+.5)/sectors,half=span/sectors*.47;
  c.save();c.rotate(mid);
  const front=r*Math.cos(half),wing=r*Math.sin(half);
  const ridge=r+3-(i%2)*1.7;
  polygon(c,[front,-wing,ridge,0,front,wing,front-depth,wing*.62,front-depth*1.4,0,front-depth,-wing*.62],style.shade,.57*fade);
  polygon(c,[front,-wing,ridge,0,front-depth*1.4,0,front-depth,-wing*.62],style.color,.79*fade);
  polygon(c,[ridge,0,front,wing,front-depth,wing*.62,front-depth*1.4,0],style.accent,.47*fade);
  polygon(c,[front,-wing,ridge,0,front,wing,ridge-3,0],style.core,.95*fade);
  if(f.tier>=2&&i%2===0)glint(c,front-depth*.7,0,0,depth*.6,2,style.core,.76*fade);
  c.restore();
 }
 ribbon(c,r-depth-4,3.5,start+.08,start+span-.08,style.color,.50*fade);
}

function quake(c,f,q,fade,style){
 const front=f.r*(.13+.87*settle(q/.58));
 c.save();c.scale(1,.84);
 const spokes=f.tier===3?11:8;
 for(let i=0;i<spokes;i++){
  const angle=i/spokes*TAU+Math.sin(i*3.2)*.10,stretch=.72+((i*5)%7)*.045;
  const length=f.r*stretch*settle(q/.51),kink=(i%2?1:-1)*(8+i%3*3);
  c.save();c.rotate(angle);
  polygon(c,[13,0,length*.44,kink-2,length*.68,kink*.3-2,length,-1,length*.71,kink*.3+2,length*.47,kink+4],style.shade,.9*fade);
  polygon(c,[15,1,length*.46,kink,length*.7,kink*.3,length,-1,length*.68,kink*.3+2,length*.45,kink+2],i%3?style.color:style.core,.88*fade);
  if(i%2===0)polygon(c,[length*.5,kink,length*.63,kink*2.1,length*.78,kink*2.46,length*.62,kink*2.35],style.accent,.85*fade);
  c.restore();
  const a=angle+.07,b=angle+TAU/spokes*.77;
  ribbon(c,front*(.98+.025*Math.cos(i)),6+3*(i%2),a,b,i%3?style.color:style.core,.8*fade);
 }
 c.restore();
 // Chunks rise vertically in screen space and land on the spreading fault.
 for(let i=0;i<spokes;i++){
  const a=i/spokes*TAU+.15,r=front*(.68+(i%3)*.09);
  const x=Math.cos(a)*r,y=Math.sin(a)*r*.84,lift=Math.sin(Math.PI*q)*(11+i%4*7),w=3+i%4;
  polygon(c,[x-w,y-lift,x,y-lift-2*w,x+w,y-lift-w,x+w*.6,y-lift+w],style.shade,fade);
  polygon(c,[x-w,y-lift,x,y-lift-2*w,x+w,y-lift-w],style.accent,fade);
 }
}

function impact(c,f,q,fade,style){
 const burst=settle(q),length=f.r*(1+.8*burst);
 const seed=f.seed||0,heavy=style.family==='hammer'||style.family==='cleave';
 // A pressure flash lives for the first few frames; sparks then separate with
 // their own travel distances. Seeded geometry is stable through pause/replay.
 if(q<.46){
  const flash=1-q/.46;
  glint(c,0,0,-.33,32*flash+4,4.8*flash,style.core);
  glint(c,0,0,1.38,19*flash+4,3*flash,style.core);
 }
 for(let i=0;i<(heavy?8:6);i++){
  const a=(i*.618034+seed*.041)%1*TAU,travel=length*(.13+burst*(.45+(i%3)*.27));
  const dx=Math.cos(a),dy=Math.sin(a);
  glint(c,dx*travel+burst*8,dy*travel+q*q*7,a,3+(1-q)*(7+(i%3)*5),.8+(1-q)*1.7,i%3?style.color:style.core,fade);
 }
}

function lance(c,f,q,fade,style){
 const tip=55*PLAYER_SCALE,grip=31*PLAYER_SCALE,reach=f.r,head=tip+(reach-tip)*settle(q/.36),tail=grip+(head-grip)*smooth((q-.24)/.76);
 const width=(f.tier===3?12:8)*(1-.45*q),span=head-tail;
 c.beginPath();c.moveTo(tail,0);c.quadraticCurveTo(tail+span*.55,-width*.05,head-span*.20,-width);
 c.lineTo(head,0);c.lineTo(head-span*.25,width*.57);c.quadraticCurveTo(tail+span*.45,width*.1,tail,0);
 fill(c,style.color,.96*fade);
 polygon(c,[tail,0,head-span*.22,-width*.56,head,0,head-span*.26,1.2],style.core,.95*fade);
 const cork=Math.sin(q*Math.PI)*8;
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(tail+span*.1,side*3);
  c.bezierCurveTo(tail+span*.32,side*(9+cork),head-span*.32,side*(5+cork),head-span*.07,side*2);
  c.quadraticCurveTo(head-span*.44,side*(6+cork),tail+span*.1,side*3);
  fill(c,style.accent,.72*fade);
 }
}

function crescentBlade(c,size,style){
 c.beginPath();c.moveTo(size*.75,-size*.91);c.bezierCurveTo(size*.61,-size*.24,size*.35,size*.52,-size*.84,size);
 c.quadraticCurveTo(-size*.28,size*.49,-size*.08,size*.08);c.lineTo(-size*.45,size*.11);
 c.quadraticCurveTo(size*.3,-size*.24,size*.75,-size*.91);fill(c,style.shade);
 c.beginPath();c.moveTo(size*.72,-size*.85);c.quadraticCurveTo(size*.41,size*.52,-size*.79,size*.94);
 c.quadraticCurveTo(size*.03,size*.38,size*.13,-size*.05);c.closePath();fill(c,style.color);
 c.beginPath();c.moveTo(size*.72,-size*.85);c.quadraticCurveTo(size*.45,size*.44,-size*.79,size*.94);
 c.quadraticCurveTo(size*.39,size*.38,size*.72,-size*.85);fill(c,style.core);
 glint(c,0,0,-.65,size*.64,size*.09,style.accent);
}

function orbit(c,g,back){
 for(const w of g.weapons||[]){
  const d=Armory.WEAPONS[w.id];if(d.kind!=='orbit'||!w.active)continue;
  const style=styleFor(w.id),radius=d.range+g.player.range-137;
  const base=g.time/(d.period/(.65/g.player.attackDelay))*TAU;
  for(let i=0;i<d.blades;i++){
   const reverse=d.id==='storm'&&i%2,dir=reverse?-1:1;
   const angle=base*dir+i/d.blades*TAU;if((Math.sin(angle)<0)!==back)continue;
   const r=reverse?radius*.73:radius;
   c.save();c.translate(g.player.x,g.player.y-13);c.rotate(angle);c.scale(1,dir);
   const fade=clamp(w.active/.09);
   ribbon(c,r+4,8,-.98,.035,style.accent,.38*fade);
   ribbon(c,r,3,-.67,0,style.core,.82*fade);
   c.translate(r,0);c.rotate(-.52);c.globalAlpha*=fade;
   crescentBlade(c,d.tier===1?19:22,style);c.restore();
  }
 }
}

function projectile(c,b,g){
 const style=styleFor(b.weaponId),d=Armory.WEAPONS[b.weaponId];
 c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));
 if(b.boomerang){
  c.rotate(g.visualTime*10);ribbon(c,23,6,-2.2,.5,style.accent,.58);
  crescentBlade(c,21,style);
 }else{
  const length=b.spear?39:d?.tier===3?31:23;
  const wobble=Math.sin(g.visualTime*18+(b.id||0)*2);
  polygon(c,[-length*1.6,wobble*2,-5,-3,7,0,-6,3],style.accent,.30);
  polygon(c,[-length,0,-5,-2.2,8,0,-5,2.2],style.shade);
  polygon(c,[-length,0,0,-1,8,0],style.core);
  // Two planes and a notched heel keep the silhouette legible over terrain.
  polygon(c,[-4,-1,-9,-5,13,0,-9,5,-4,1],style.color);
  polygon(c,[-9,-5,13,0,-4,0],style.core);
  if(!b.spear)polygon(c,[-length+1,0,-length-4,-4,-length*.65,-1,-length*.58,0,-length*.69,2,-length-4,4],style.color);
  if(d?.tier===3)glint(c,-length*.65,wobble*3,-.13,15,1.1,style.accent,.75);
 }
 c.restore();
}

function muzzle(c,q,fade,style){
 const k=settle(q),x=39+18*k;
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(x-12,side*2);
  c.quadraticCurveTo(x,side*(3+7*k),x+12,side*(1+9*k));c.lineTo(x+3,side*2);c.closePath();fill(c,style.accent,.72*fade);
 }
 glint(c,x+4,0,0,27*(1-q),3.6*(1-q),style.core,fade);
}
function ground(c,g){
 for(const z of g.weaponZones||[]){
  const style=styleFor(z.id),fade=clamp(z.left/.4);
  c.save();c.translate(z.x,z.y);
  c.save();c.scale(1,.74);
  const char=c.createRadialGradient(0,0,1,0,0,z.r);
  char.addColorStop(0,style.shade+'75');char.addColorStop(.66,style.color+'32');char.addColorStop(1,style.shade+'00');
  c.fillStyle=char;c.globalAlpha*=fade;c.fillRect(-z.r,-z.r,z.r*2,z.r*2);
  for(let i=0;i<5;i++)ribbon(c,z.r*(.87+.055*Math.cos(i)),3,i*TAU/5,i*TAU/5+.88,style.color,.52);
  c.restore();
  // Back-to-front ordering keeps each tongue attached to its hot coal.
  for(let i=0;i<9;i++){
   const a=-Math.PI/2+(i%2?1:-1)*Math.ceil(i/2)*TAU/9;
   const r=z.r*(.24+((i*3)%5)*.12),x=Math.cos(a)*r,y=Math.sin(a)*r*.74;
   const t=(g.visualTime*(1.5+(i%3)*.27)+i*.413)%1,rise=Math.sin(t*Math.PI);
   ember(c,x,y,8+rise*(11+i%3*5),3.6+rise*2,Math.sin(t*4+i)*6,style,fade*(.45+.47*rise));
  }
  c.restore();
 }
}
function anticipation(c,g){
 const p=g.player;
 for(const a of g.weaponActions||[]){
  if(a.secondary||a.done||a.age>=a.contact||a.uid!==p.primaryWeaponUid)continue;
  const d=a.data,q=clamp(a.age/a.contact);
  if(q<.31)continue;
  const wind=smooth((q-.31)/.69),style=styleFor(d.id);
  c.save();c.translate(p.x,p.y+14-38*PLAYER_SCALE);c.rotate(a.angle);c.scale(PLAYER_SCALE,PLAYER_SCALE);
  if(['slash','axe','fireaxe','twin','king','fire'].includes(d.kind)){
   if(Math.cos(a.angle)<0)c.scale(1,-1);
   const r=38+wind*21;
   ribbon(c,r,2+wind*3,-1.6,-1.17+wind*1.16,style.color,.23+.38*wind);
   ribbon(c,r+1,1.35,-1.33,-1.22+wind*1.2,style.core,.5*wind);
  }else if(d.kind==='slam'){
   for(let i=0;i<3;i++){const angle=i/3*TAU+.27,r=34-15*wind;
    glint(c,Math.cos(angle)*r,Math.sin(angle)*r*.58,angle,7,1.4,style.color,.64*wind);}
  }else{
   glint(c,33+wind*10,0,0,4+12*wind,1.1+wind*1.1,style.core,.69*wind);
  }
  c.restore();
 }
}

function draw(c,g,images,back=false){
 orbit(c,g,back);
 if(back)ground(c,g);else anticipation(c,g);
 for(const f of g.fx||[]){
  if(!f.weaponId||(f.type==='groundSlam')!==back)continue;
  const q=1-clamp(f.life/f.max),fade=1-smooth((q-.31)/.69),style=styleFor(f.weaponId);
  if(fade<=.006)continue;
  const edged=f.type==='weaponSlash'||f.type==='fireSlash';
  c.save();// Melee effects originate 8px above the actor; the sprite pivots 14px below it.
  const bladeY=f.y+22-36*PLAYER_SCALE;
  c.translate(f.x,edged||f.type==='thrust'?bladeY:f.y);
  // Fissures and falling fragments obey the screen-space floor/horizon.
  if(f.type!=='groundSlam')c.rotate(f.angle||0);
  switch(f.type){
   case 'weaponSlash':case 'fireSlash':slash(c,f,q,fade,style);break;
   case 'shieldWave':ward(c,f,q,fade,style);break;
   case 'groundSlam':quake(c,f,q,fade,style);break;
   case 'thrust':lance(c,f,q,fade,style);break;
   case 'weaponImpact':impact(c,f,q,fade,style);break;
   case 'muzzle':muzzle(c,q,fade,style);break;
  }
  c.restore();
 }
 if(back)return;
 const fire=styleFor('fire');
 for(const e of g.enemies||[]){
  if(!e.burn||e.hp<=0)continue;
  for(let i=0;i<2;i++){
   const t=(g.visualTime*2+i*.53+(e.id||0)*.17)%1,pulse=Math.sin(t*Math.PI);
   ember(c,e.x+(i?5:-5),e.y-9-t*9,7+13*pulse,2.8+1.6*pulse,Math.sin(t*5+i)*5,fire,.35+.45*pulse);
  }
 }
}
const api={draw,projectile};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightWeaponMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
