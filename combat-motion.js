(function(root){
'use strict';
const Bosses=typeof module!=='undefined'&&module.exports?require('./bosses.js'):root.DebtKnightBosses,TAU=Math.PI*2;
const Encounters=typeof module!=='undefined'&&module.exports?require('./encounters.js'):root.DebtKnightEncounters;
function ellipse(c,x,y,rx,ry,fill,stroke=null,width=3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function path(c,points,fill,stroke='#10202b',width=4){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke();}}
function stroke(c,points,color,width){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke();}
const Pose=typeof module!=='undefined'&&module.exports?require('./pose-choreography.js'):root.DebtKnightPose;
const Field=typeof module!=='undefined'&&module.exports?require('./field-effects.js'):root.DebtKnightFieldEffects;
function paintedBoss(c,e,g,image){
 const wind=e.phase==='bossWindup',rush=e.phase==='bossRush',recover=e.phase==='bossRecover',fallen=e.phase==='fallen';
 const windup=wind?Pose.smooth(1-e.clock/.95):0,elapsed=recover?Math.max(0,(e.recoveryDuration||.8)-e.clock):0;
 const pulse=e.enragePulse>0,cast=['fan','roots','tide'].includes(e.attackPattern);
 const facing=(wind||rush||recover)&&Number.isFinite(e.aim)?(Math.cos(e.aim)<0?-1:1):e.facing||1;
 let frame=0,lean=0,travel=0,squash=1,lift=0;
 if(fallen){frame=3;}
 else if(pulse){frame=1;lift=2+Math.sin(e.age*7)*1.3;}
 else if(wind){
  frame=windup>.09?1:0;lean=-.11*windup;travel=-5*windup;squash-=.045*windup;
  if(cast)lift=3*windup;
 }else if(rush){frame=2;lean=.14;travel=3;squash=.95;}
 else if(recover){
  const release=1-Pose.smooth(elapsed/(cast?.31:.39));
  frame=elapsed<.18?2:elapsed<(e.recoveryDuration||.8)-.12?3:0;
  lean=.13*release;travel=10*release;squash-=.047*release;
 }else if(e.moving){frame=4+Math.floor((e.walk*1.3%1)*8);lean=.028;}
 else {squash+=.008*Math.sin(e.age*3);}
 if(e.hit>0)lean+=.029*Math.sin((1-e.hit/.13)*Math.PI)*Math.cos(e.impactAngle||0)*facing;
 const side=image.width/4,size=340,alpha=Math.max(0,Math.min(1,1-e.spawn/1.4));
 c.save();c.globalAlpha*=alpha;
 if(!fallen)Field.shadow(c,e.x,e.y,47,lift,1);
 c.translate(e.x+facing*travel,e.y+14-lift);c.scale(facing,1);c.rotate(lean);c.scale(1,squash);
 if(e.hit>.075&&!fallen)c.filter='brightness(1.34)';
 c.drawImage(image,frame%4*side,Math.floor(frame/4)*side,side,side,-size*.5,-size*.81,size,size);
 c.restore();
}
function boss(c,e,g,images){
 const sheet=images?.bosses?.[e.mapId];
 if(sheet){paintedBoss(c,e,g,sheet);return;}
 const theme=Bosses.THEMES[e.mapId],warn=e.phase==='bossWindup',rush=e.phase==='bossRush',q=warn?Math.min(1,1-e.clock/.95):0,bob=e.moving?Math.sin(e.walk*7)*3:Math.sin(e.age*2)*1.6,step=e.moving?Math.sin(e.walk*7)*8:0;
 c.save();c.translate(e.x,e.y);c.globalAlpha=Math.max(0,Math.min(1,1-e.spawn/1.4));ellipse(c,0,13,53,13,'#07131ba8');
 // Grounded, jointed silhouettes, with a different crown and body for every biome.
 c.translate(0,bob);if(rush)c.transform(1,0,.16*e.dirX,1,0,0);if(e.hit>0)c.filter='brightness(1.45)';
 const abyss=e.mapId==='abyss',wood=e.mapId==='jungle',dual=e.mapId==='confluence';
 if(abyss){for(let i=0;i<5;i++){const x=(i-2)*17,shift=Math.sin(e.age*3+i)*8;stroke(c,[[x,-35],[x+shift,-9],[x-shift*.6,8]],'#182d46',11);stroke(c,[[x,-35],[x+shift,-9],[x-shift*.6,8]],i%2?'#5aa7b9':'#7c91be',5);}}
 else{for(const side of [-1,1]){const x=side*23,walk=side*step;path(c,[[x-15,-37],[x+14,-37],[x+17,-9+walk*.4],[x+20,7],[x-18,7],[x-15,-9+walk*.4]],theme.dark);stroke(c,[[x-9,-25],[x+6,-23]],theme.color,3);}}
 path(c,[[-39,-110],[-62,-83],[-50,-19],[-25,-29],[0,-20],[26,-29],[50,-19],[62,-83],[38,-110]],wood?'#293f2e':'#382d40');
 const gradient=c.createLinearGradient(-40,-108,40,-28);gradient.addColorStop(0,theme.body);gradient.addColorStop(.55,dual?'#d4d6c6':wood?'#70935b':abyss?'#83b1bd':'#788a98');gradient.addColorStop(1,theme.dark);
 path(c,[[-35,-106],[35,-106],[43,-80],[31,-33],[0,-24],[-31,-33],[-43,-80]],gradient);
 for(const side of [-1,1]){
  const lift=warn?-q*20:Math.sin(e.age*2+side)*2,armX=side*49;
  path(c,[[armX-side*15,-104+lift],[armX+side*14,-98+lift],[armX+side*18,-70+lift],[armX-side*9,-66+lift]],dual?(side<0?'#518d9d':'#aa805a'):theme.body);
  ellipse(c,armX+side*3,-53+lift,13,19,theme.dark,'#10202b');stroke(c,[[armX-side*8,-97+lift],[armX+side*5,-92+lift]],theme.color,3);
  if(wood){stroke(c,[[armX,-81+lift],[armX+side*18,-96+lift],[armX+side*24,-110+lift]],'#9cb66e',5);}
 }
 // Chest inset and the readable contract seal.
 path(c,[[-25,-94],[25,-94],[20,-54],[0,-42],[-20,-54]],theme.dark,'#9fb8bd',2);
 const glow=e.enraged?'#ffb26f':theme.color;path(c,[[0,-85],[12,-71],[0,-54],[-12,-71]],glow,'#132634',3);ellipse(c,0,-70,4,6,'#f4fff1');
 for(let i=0;i<Math.min(3,e.rank);i++)stroke(c,[[-18+i*18,-36],[-14+i*14,-25]],theme.color,3);
 // Mask and biome ornaments.
 path(c,[[-27,-137],[-16,-151],[17,-151],[28,-137],[23,-106],[0,-97],[-23,-106]],theme.dark);
 path(c,[[-23,-135],[0,-143],[23,-135],[16,-113],[0,-103],[-16,-113]],wood?'#adc78d':dual?'#d5dbd2':abyss?'#98b9c9':'#99a9b4');
 stroke(c,[[-17,-125],[-6,-121]],glow,5);stroke(c,[[6,-121],[17,-125]],glow,5);stroke(c,[[0,-116],[0,-108]],theme.dark,3);
 if(wood){for(const side of [-1,1]){stroke(c,[[side*16,-145],[side*32,-164],[side*35,-183]],'#172d23',9);stroke(c,[[side*16,-145],[side*32,-164],[side*35,-183]],'#b0bc7e',5);stroke(c,[[side*31,-163],[side*48,-171]],'#b0bc7e',5);ellipse(c,side*36,-159,7,4,'#79be87');}}
 else if(abyss){for(let i=0;i<5;i++)path(c,[[-28+i*14,-143],[-30+i*15,-168-(i%2)*8],[-18+i*14,-146]],i%2?'#b7a1d5':theme.color);}
 else if(dual){c.save();c.translate(0,-139);c.rotate(e.age*.35);c.lineWidth=4;c.strokeStyle='#72d5df';c.beginPath();c.arc(0,0,39,0,Math.PI);c.stroke();c.strokeStyle='#efa45e';c.beginPath();c.arc(0,0,39,Math.PI,TAU);c.stroke();c.restore();}
 else path(c,[[-30,-143],[-34,-165],[-15,-155],[0,-177],[15,-155],[34,-165],[30,-143]],theme.color);
 // A real held weapon with a jointed arm, not an inventory icon.
 if(!abyss&&!wood){const side=e.facing||1;c.save();c.translate(side*55,-58-(warn?q*22:0));c.rotate(side*(warn?-1.1*q:rush?-.8:.12));
  stroke(c,[[0,-11],[0,33]],'#1c2835',10);stroke(c,[[0,-11],[0,33]],'#ac9674',5);
  path(c,[[-10,-10],[-12,-66],[0,-91],[12,-66],[10,-10]],dual?'#a3e7e5':'#c8d5da');stroke(c,[[0,-75],[0,-16]],'#f1fbf2',3);stroke(c,[[-18,-9],[18,-9]],theme.color,7);c.restore();}
 c.filter='none';c.restore();
}
function hazards(c,g,front){for(const h of g.bossHazards||[]){const ready=h.age>=h.warning,q=Math.min(1,h.age/h.warning),active=Math.max(0,1-(h.age-h.warning)/h.left);c.save();c.translate(h.x,h.y);c.rotate(h.kind==='circle'?0:(h.angle||0));
 c.lineWidth=front?3:1;c.strokeStyle=ready?'#fff1c8':'#ffba6b';c.fillStyle=ready?'#ef793b38':'#d7653a22';c.globalAlpha=front?.95:ready?active:.7;
 const shape=()=>{c.beginPath();if(h.kind==='circle')c.arc(0,0,h.r,0,TAU);else if(h.kind==='lane')c.rect(0,-h.width/2,h.length,h.width);else if(h.kind==='ring'){c.arc(0,0,h.r,h.gap+.43,h.gap+TAU-.43);}else{c.moveTo(0,0);c.arc(0,0,h.r,-(h.spread||.65),h.spread||.65);c.closePath();}};
 shape();if(!front)c.fill();else{c.strokeStyle='#251b18';c.lineWidth=7;c.stroke();shape();c.strokeStyle=ready?'#fff1c8':'#ffba6b';c.lineWidth=2.5;c.stroke();}
 if(front&&!ready){c.setLineDash([8,7]);c.globalAlpha=.85*q;shape();c.stroke();c.setLineDash([]);if(h.kind==='circle'){ellipse(c,0,0,h.r*q,h.r*q,null,'#ffb46b',2);}else if(h.kind==='lane'){for(const x of [70,170,270])stroke(c,[[x-10,-8],[x,0],[x-10,8]],'#ffcf8b',3);}}
 if(!front&&ready){
  if(h.kind==='circle')Field.snare(c,h,g.mapId);
  if(h.kind==='cone')Field.bossCleave(c,h);
 }
 c.restore();}}
// A tapered, filled crescent: both tips meet; the middle carries the blade's weight.
function moon(c,r,width,start,end,color,alpha=1){
 c.save();c.globalAlpha*=alpha;c.beginPath();
 for(let i=0;i<=24;i++){const t=i/24,a=start+(end-start)*t,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}
 for(let i=24;i>=0;i--){const t=i/24,a=start+(end-start)*t,inner=r-width*Math.pow(Math.sin(Math.PI*t),.72);c.lineTo(Math.cos(a)*inner,Math.sin(a)*inner);}
 c.closePath();c.fillStyle=color;c.fill();c.restore();
}
// Tongues peel away on the inside of the cut, leaving the cutting edge continuous.
function bladeFlames(c,r,width,start,end,q,count){
 for(let i=0;i<count;i++){
  const t=(i+.65)/count,a=start+(end-start)*t,weight=Math.sin(Math.PI*t);
  const root=r-width*.64*weight;
  const length=width*(.45+.23*Math.sin(6*q+i*3))*weight;
  c.save();c.rotate(a);c.translate(root,0);c.beginPath();c.moveTo(3,4);
  c.bezierCurveTo(-length*.4,1,-length*.8,-3,-length,-length*.7);
  c.quadraticCurveTo(-length*.15,-4,4,-5);c.closePath();c.fillStyle=i%2?'#ff822b':'#f45422';c.fill();c.restore();
 }
}
function dashCrescent(c,f,q,reduced=false){
 const section=f.section??1,beat=f.beat??0,back=beat===1;
 if(f.span<65&&section!==1)return;
 const order=back?2-section:section,lagTime=order*.12;
 q=(q-lagTime)/(1-lagTime);if(q<0)return;
 const sweep=Pose.easeOut(q/.53),shed=Pose.smooth((q-.34)/.66),fade=1-Pose.smooth((q-.23)/.77);
 const r=(f.radius||61)*(.84+section*.08+beat*.05)*(.88+.12*sweep);
 const start=-1.72+1.45*shed,end=-.46+1.93*sweep;
 const color=back?'#f47743':beat===2?'#ffb044':'#ff942b',core='#fff1b4';
 // The brightest stroke crosses the centre, answers at the far end, then
 // lands near the origin. Smaller echoes connect all three parts of the route.
 const lead=section===[1,2,0][beat],belly=(lead?(beat===2?25:21):12)*(1-.59*shed);
 c.save();c.translate(f.x,f.y);c.rotate(f.angle+(section-1)*.42+(beat-1)*.26);
 const tilt=lead?.85:.67;
 c.scale(1,back?-tilt:tilt);c.rotate(-1.02+sweep*1.63);
 c.globalAlpha*=fade*(lead?1:.53);
 if(lead&&!reduced){
  c.save();c.rotate(-.21);moon(c,r-7,5,start+.13,end-.19,'#ff8854',.35);c.restore();
 }
 moon(c,r+2,belly+4,start-.03,end+.035,'#752d28',.88);
 moon(c,r,belly,start,end,color);
 moon(c,r-1.2,lead?3:1.8,start+.07,end-.025,core);
 if(lead){
   bladeFlames(c,r,belly,start,end,q,5);
   if(!reduced)for(let j=0;j<2;j++){const a=end-.3-j*.3,rr=r+7+q*12;ellipse(c,Math.cos(a)*rr,Math.sin(a)*rr,2.5*(1-q),1.3*(1-q),core);}
 }
 c.restore();
}
function flameCleave(c,f,q){
 const sweep=Pose.easeOut(q/.62),shed=Pose.smooth((q-.48)/.52),fade=1-shed;
 const head=-1.38+2.78*sweep,tail=-1.46+1.88*shed;
 const r=f.r*(.78+.22*sweep),width=(f.rank>1?53:45)*(1-.67*shed);
 c.save();c.translate(f.x,f.y-7);c.rotate(f.angle);c.globalAlpha*=fade;
 const heat=c.createLinearGradient(0,-r,0,r);
 heat.addColorStop(0,'#ba351f');heat.addColorStop(.46,'#ff7122');heat.addColorStop(1,'#ffd66c');
 moon(c,r+3,width+9,tail,head,'#9d341e',.66);
 moon(c,r,width,tail,head,heat);
 moon(c,r-2,4.5,tail+.02,head,'#fff5c5');
 bladeFlames(c,r,width,tail,head,q,9);
 // The leading blade turns with the arc and burns away before the residual embers.
 c.save();c.rotate(head);c.globalAlpha*=1-Pose.smooth((q-.36)/.40);
 path(c,[[13,0],[41,-6],[r*.65,-9],[r*.87,-17],[r,0],[r*.79,9],[45,5]],'#ff912d','#a23b1e',2);
 path(c,[[24,1],[r*.79,-3],[r*.92,-9],[r,0],[r*.79,5]],'#fff1aa',null);
 stroke(c,[[35,-10],[40,0],[34,11]],'#ffcf65',3);c.restore();
 for(let i=0;i<8;i++){
  const t=(i+.5)/8,a=tail+(head-tail)*t,rr=r+3+q*(10+i%3*7);
  ellipse(c,Math.cos(a)*rr,Math.sin(a)*rr-6*q,1.1+i%3,1.2,i%2?'#ffc453':'#ff8541');
 }
 c.restore();
}
function effects(c,g,back){
 if(back){
  for(const fire of g.dashFires||[])Field.fireTrail(c,fire,g.reducedMotion);
  for(const f of g.fx||[])if(f.type==='dashTrail')Field.wake(c,f,1-f.life/f.max,g.reducedMotion);
  return;
 }
 for(const f of g.fx||[]){
  const q=1-f.life/f.max;
  if(f.type==='dashCut')dashCrescent(c,f,q,g.reducedMotion);
  if(f.type==='dashFlameCleave')flameCleave(c,f,q);
  if(f.type==='dashExplosion')Field.burst(c,f,q);
 }
}

function markedContract(g){
 const last=g.encounter.contracts.at(-1);
 if(last?.gates&&g.time-last.at<2.4)return {gates:last.gates,count:last.count,age:g.time-last.at,arrived:true};
 if(!g.settlements&&g.debt&&g.encounter.gates)return {gates:g.encounter.gates,count:g.extraCount(),age:g.time-41,arrived:false};
 return null;
}
function contractGate(c,point,mark){
 const charge=mark.arrived?1:Math.min(1,Math.max(0,mark.age/4));
 c.save();c.translate(point.x,point.y+9);
 c.globalAlpha=mark.arrived?Math.min(1,2.4-mark.age):.68+.32*charge;
 ellipse(c,0,0,44,16,'#1d101acc','#fac185',2);
 ellipse(c,0,0,35,11,null,'#ae7046',1);
 for(const side of [-1,1]){
  const h=13+charge*16;
  path(c,[[side*38,4],[side*38,-h],[side*28,-h-7],[side*28,-4]],'#52372b','#d4a165',2);
 }
 for(let i=-1;i<=1;i++){
  const x=i*11,y=-3-Math.abs(i)*2;
  path(c,[[x-4,y],[x,y-10-9*charge],[x+4,y],[x,y+3]],'#ffce82','#3a2325',1);
 }
 c.restore();
}
function world(c,g,front=false){
 const E=Encounters;if(!E)return;const rule=E.MAP_RULES[g.mapId],p=g.player;
 if(!front){for(const seal of g.seals||[]){const near=Math.hypot(p.x-seal.x,p.y-seal.y),pulse=.5+.5*Math.sin(g.visualTime*2);c.save();c.translate(seal.x,seal.y);
  ellipse(c,0,7,seal.r,seal.r*.65,seal.done?rule.color+'12':'#0b171b72',seal.done?rule.color+'80':'#89968b55',2);
  for(let i=0;i<6;i++){const a=i*TAU/6,rr=seal.r-8;path(c,[[Math.cos(a)*rr,Math.sin(a)*rr*.65],[Math.cos(a+.13)*(rr-12),Math.sin(a+.13)*(rr-12)*.65],[Math.cos(a+.2)*rr,Math.sin(a+.2)*rr*.65]],seal.done?rule.color:'#738782','#17252c',1);}
  path(c,[[0,-24],[27,0],[0,22],[-27,0]],seal.done?rule.color+'70':'#34454b','#a7b7ae',2);c.fillStyle=seal.done?'#ecf8e4':rule.color;c.font="bold 24px 'Malgun Gothic',sans-serif";c.textAlign='center';c.fillText(seal.icon,0,8);
  if(seal.progress>0&&!seal.done){c.strokeStyle=rule.color;c.lineWidth=5;c.beginPath();c.ellipse(0,7,seal.r,seal.r*.65,0,-Math.PI/2,-Math.PI/2+TAU*seal.progress/4);c.stroke();}
  if(near<210){c.fillStyle='#e0e9d9';c.font="bold 16px 'Malgun Gothic',sans-serif";c.fillText(seal.done?'인장 확보':seal.reward+' 인장',0,seal.r*.65+28);if(!seal.done){c.font="14px 'Malgun Gothic',sans-serif";c.fillStyle='#c5d6c7';c.fillText('안에서 4초',0,seal.r*.65+48);}}
  c.restore();
 }}
 else{
  const mark=markedContract(g);
  if(mark)for(const point of mark.gates)contractGate(c,point,mark);
  for(const boss of g.enemies){
   if(!boss.opening||boss.hp<=0)continue;
   c.save();c.translate(boss.x,boss.y+9);c.scale(1,.6);
   c.beginPath();c.arc(0,0,55,boss.aim+Math.PI*.68,boss.aim+Math.PI*1.32);
   c.strokeStyle='#17272a';c.lineWidth=8;c.stroke();c.strokeStyle='#a9f2d4';c.lineWidth=4;c.stroke();c.restore();
  }
  const target=g.enemies.find(e=>e.id===g.targetId&&e.hp>0);if(target&&g.aim&&g.time-g.aim.at<.16){c.save();c.translate(target.x,target.y-26);c.strokeStyle='#e9f3dca0';c.lineWidth=2;for(const side of [-1,1]){stroke(c,[[side*26,-19],[side*34,-19],[side*34,-11]],'#eef6e6',2);stroke(c,[[side*26,19],[side*34,19],[side*34,11]],'#eef6e6',2);}c.restore();}
  if(g.guardUntil>g.time){c.save();c.translate(p.x,p.y);ellipse(c,0,0,27,32,null,'#8ce8b49f',2.5);c.restore();}
  for(const enemy of g.enemies)if(enemy.debt&&enemy.hp>0){const y=enemy.y-(enemy.type===1?104:85)*(enemy.scale||1);path(c,[[enemy.x,y-5],[enemy.x+5,y],[enemy.x,y+5],[enemy.x-5,y]],'#e9ba7a','#37291c',1.5);}
 }
}
function overlay(c,g){
 const e=g.encounter;if(!e)return;const until=g.nextSettlement-g.time,latest=e.contracts[e.contracts.length-1],incoming=g.debt>0&&until>0&&until<4,arriving=latest&&g.time-latest.at<1.35;
 const mark=markedContract(g);
 if(mark){
  c.save();
  for(const gate of mark.gates){
   const gx=gate.x-g.camera.x,gy=gate.y-g.camera.y;
   const x=Math.max(28,Math.min(1252,gx)),y=Math.max(170,Math.min(625,gy));
   if(Math.hypot(x-gx,y-gy)<12)continue;
   c.save();c.translate(x,y);c.rotate(Math.atan2(gy-y,gx-x));path(c,[[10,0],[-7,-6],[-4,0],[-7,6]],'#ffd494','#40261d',2);c.restore();
  }
  const label=mark.arrived?'징수병 '+mark.count+'명 도착':'빚 '+g.debt+'  →  징수병 '+mark.count+'명';
  c.font="bold 18px 'Malgun Gothic',sans-serif";c.textAlign='center';c.fillStyle='#191b1deb';c.fillRect(528,163,224,34);
  c.fillStyle='#f6ce94';c.fillText(label,640,186);c.restore();
 }else if(incoming||arriving){const axis=incoming?((e.contractSerial+1)%2)*2:e.contractSerial%2*2;c.save();c.strokeStyle='#efb36a';c.fillStyle='#151f29db';c.lineWidth=2;const beat=.7+.3*Math.sin(g.visualTime*8);c.globalAlpha=beat;
  for(const side of [axis,axis+1]){const x=side===0?22:side===1?1258:640,y=side===2?172:side===3?630:360;c.save();c.translate(x,y);c.rotate(side===0?0:side===1?Math.PI:side===2?Math.PI/2:-Math.PI/2);for(const q of [0,11,22])stroke(c,[[q-7,-12],[q+2,0],[q-7,12]],'#efb36a',2.8);c.restore();}
  c.globalAlpha=1;c.fillRect(547,165,186,32);c.font="bold 17px 'Malgun Gothic',sans-serif";c.fillStyle='#ecc18a';c.textAlign='center';c.fillText(incoming?'정산 '+Math.ceil(until)+'초':'정산 습격',640,188);c.restore();
 }
 const h=g.lastHarm;if(h&&g.time-h.time<.45){const p=g.player,a=Math.atan2(h.y-p.y,h.x-p.x),cam=g.camera;c.save();c.translate(p.x-cam.x,p.y-cam.y);c.globalAlpha=(1-(g.time-h.time)/.45)*.85;c.strokeStyle='#ffb09b';c.lineWidth=4;c.beginPath();c.arc(0,0,43,a-.45,a+.45);c.stroke();c.restore();}
}
function hud(c,g){const bosses=g.enemies.filter(e=>e.boss&&e.hp>0).sort((a,b)=>b.rank-a.rank);if(!bosses.length)return;const e=bosses[0],w=340,x=640-w/2,y=119;
 c.save();c.fillStyle='#0c1723ed';c.fillRect(x-14,y-25,w+28,59);c.strokeStyle='#ba936a';c.lineWidth=1;c.strokeRect(x-14,y-25,w+28,59);c.fillStyle='#f0d5ac';c.textAlign='center';c.font="bold 17px 'Malgun Gothic',sans-serif";c.fillText(e.name,640,y-4);c.fillStyle='#3f3035';c.fillRect(x,y+7,w,9);c.fillStyle=e.enraged?'#e79069':e.color;c.fillRect(x,y+7,w*Math.max(0,e.hp/e.maxHp),9);
 c.font="12px 'Malgun Gothic',sans-serif";c.fillStyle='#d7dee1';c.fillText(Math.ceil(e.hp)+' / '+e.maxHp+(bosses.length>1?' · 보스 '+bosses.length+'체':''),640,y+30);
 if(e.opening){
  c.fillStyle='#132529';c.fillRect(x,y+18,w,18);c.fillStyle='#acedd6';c.fillRect(x,y+34,w*Math.min(1,e.clock/e.recoveryDuration),2);
  const family=Encounters.family(g.player.primaryWeapon||g.weapons[0]?.id);
  const hint={assault:'배후를 베어라',precision:'거리를 두고 관통',ward:'근접 타격으로 자세 붕괴'}[family]||'반격 기회';
  c.font="bold 14px 'Malgun Gothic',sans-serif";c.fillText(e.counterLabel&&g.time-e.counterAt<.65?e.counterLabel:hint,640,y+31);
 }
 const cam=g.camera,ex=e.x-cam.x,ey=e.y-cam.y;if(ex<60||ex>1220||ey<180||ey>640){const dx=e.x-g.player.x,dy=e.y-g.player.y,a=Math.atan2(dy,dx),x=Math.max(48,Math.min(1232,640+Math.cos(a)*520)),y=Math.max(190,Math.min(605,360+Math.sin(a)*245));c.translate(x,y);c.rotate(a);path(c,[[17,0],[-9,-10],[-4,0],[-9,10]],e.color,'#13212d',3);}
 c.restore();
}
const api={boss,hazards,effects,hud,world,overlay};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightCombatMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
