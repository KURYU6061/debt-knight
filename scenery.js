(function(root){
'use strict';
const World=typeof module!=='undefined'&&module.exports?require('./world.js'):root.DebtKnightWorld;
const Maps=typeof module!=='undefined'&&module.exports?require('./maps.js'):root.DebtKnightMaps;
const TAU=Math.PI*2;
function polygon(c,points,fill,stroke=null){c.beginPath();for(let i=0;i<points.length;i++)i?c.lineTo(...points[i]):c.moveTo(...points[i]);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
function leaf(c,x,y,r,angle,color){c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.6,-r*.4,r,0);c.quadraticCurveTo(r*.6,r*.4,0,0);c.fill();c.restore();}
function paintFloor(canvas,mapId='fortress'){
 const c=canvas.getContext('2d'),map=Maps.mapById(mapId),p=map.palette,{W,H}=World;let seed=4821+Maps.MAPS.indexOf(map)*19871;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 canvas.width=W;canvas.height=H;c.fillStyle=p.edge;c.fillRect(0,0,W,H);
 const tw=mapId==='jungle'?92:mapId==='abyss'?56:mapId==='confluence'?84:72,th=mapId==='jungle'?58:mapId==='abyss'?42:40;
 for(let y=36;y<H-36;y+=th)for(let x=-tw;x<W;x+=tw){const ox=x+(Math.floor(y/th)%2)*tw/2,v=Math.floor(rand()*9);c.fillStyle=`rgb(${p.floor[0]+v},${p.floor[1]+v},${p.floor[2]+v})`;
  if(mapId==='jungle'){polygon(c,[[ox+4,y+3],[ox+tw-5,y+1],[ox+tw-1,y+th-4],[ox+2,y+th-1]],c.fillStyle);}
  else c.fillRect(ox+1,y+1,tw-2,th-2);
  c.fillStyle=p.grout;c.fillRect(ox+1,y+th-3,tw-2,2);c.fillStyle='#ffffff07';c.fillRect(ox+3,y+2,tw-6,1);
  if(rand()<.11){c.strokeStyle=p.grout;c.lineWidth=1;c.beginPath();c.moveTo(ox+tw*.3,y+3);c.lineTo(ox+tw*.38,y+th*.5);c.lineTo(ox+tw*.29,y+th*.8);c.stroke();}
  if(mapId==='abyss'&&rand()<.1){c.strokeStyle='#8ac4cf25';c.strokeRect(ox+8,y+7,tw-16,th-14);}
 }
 c.fillStyle=p.path;c.fillRect(60,H/2-68,W-120,136);c.fillRect(W/2-68,60,136,H-120);c.strokeStyle=p.line;c.lineWidth=2;
 for(const d of [-68,68]){c.beginPath();c.moveTo(60,H/2+d);c.lineTo(W-60,H/2+d);c.moveTo(W/2+d,60);c.lineTo(W/2+d,H-60);c.stroke();}
 if(mapId==='confluence'){
  for(const d of [-91,91]){c.fillStyle='#164c5b';c.fillRect(60,H/2+d-8,W-120,16);c.fillRect(W/2+d-8,60,16,H-120);c.strokeStyle='#9bc3c059';c.lineWidth=2;c.strokeRect(60,H/2+d-9,W-120,18);c.strokeRect(W/2+d-9,60,18,H-120);}
 }
 for(const [index,q]of World.LANDMARKS.entries()){
  c.save();c.translate(q.x,q.y);c.strokeStyle=index===0?map.accent+'77':p.line;c.fillStyle=p.edge+'33';c.lineWidth=4;c.beginPath();c.arc(0,0,q.r,0,TAU);c.fill();c.stroke();c.lineWidth=1;c.beginPath();c.arc(0,0,q.r-15,0,TAU);c.stroke();
  for(let j=0;j<8;j++){c.save();c.rotate(j*TAU/8);polygon(c,[[q.r-32,0],[q.r-21,-7],[q.r-9,0],[q.r-21,7]],null,p.line);c.restore();}
  c.strokeStyle=map.accent+'66';c.lineWidth=2;
  if(mapId==='jungle'){polygon(c,[[0,-q.r*.53],[q.r*.46,q.r*.3],[-q.r*.46,q.r*.3]],null,c.strokeStyle);for(let j=0;j<6;j++)leaf(c,0,0,q.r*.45,j*TAU/6,'#9fbd6828');}
  else if(mapId==='abyss'){for(let j=0;j<3;j++){c.beginPath();c.ellipse(0,0,q.r*.5,q.r*.18,j*Math.PI/3,0,TAU);c.stroke();}c.beginPath();c.arc(0,0,15,0,TAU);c.stroke();}
  else if(mapId==='confluence'){c.beginPath();c.arc(0,0,q.r*.5,0,TAU);c.stroke();c.strokeStyle='#bfa66d77';c.beginPath();c.arc(0,-q.r*.25,q.r*.25,-Math.PI/2,Math.PI/2);c.stroke();c.strokeStyle='#8fcccc88';c.beginPath();c.arc(0,q.r*.25,q.r*.25,Math.PI/2,Math.PI*1.5);c.stroke();for(const d of [-1,1]){c.fillStyle=d===1?'#9bcfcc77':'#c3a87577';c.beginPath();c.arc(0,d*q.r*.25,6,0,TAU);c.fill();}}
  else polygon(c,[[0,-q.r*.5],[q.r*.42,0],[0,q.r*.5],[-q.r*.42,0]],null,c.strokeStyle);
  c.restore();c.font="13px 'Malgun Gothic',sans-serif";c.textAlign='center';c.fillStyle=map.accent+'55';c.fillText(map.landmarks[index],q.x,q.y+q.r+27);
 }
 // Baked material wear and lighting have no per-frame cost.
 for(const q of World.LANDMARKS){const light=c.createRadialGradient(q.x,q.y,20,q.x,q.y,q.r*2.5);light.addColorStop(0,map.accent+'16');light.addColorStop(1,map.accent+'00');c.fillStyle=light;c.fillRect(q.x-q.r*2.5,q.y-q.r*2.5,q.r*5,q.r*5);}
 for(let i=0;i<85;i++){const x=100+rand()*(W-200),y=180+rand()*(H-350),r=18+rand()*75;c.fillStyle=p.edge+'18';c.beginPath();c.ellipse(x,y,r,r*.28,rand()*.5,0,TAU);c.fill();c.strokeStyle=map.accent+'0b';c.lineWidth=1;c.beginPath();c.moveTo(x-r*.6,y);c.lineTo(x+r*.7,y-2);c.stroke();}
 for(let i=0;i<1000;i++){const x=rand()*W,y=rand()*H;c.fillStyle=rand()<.5?map.accent+'12':p.edge+'55';c.fillRect(x,y,2+rand()*7,2+rand()*4);}
 if(mapId==='jungle'){
  // Low foliage and moss sit on the floor, keeping all routes traversable.
  for(let i=0;i<180;i++){const x=90+rand()*(W-180),y=100+rand()*(H-200);if(Math.abs(x-W/2)<125||Math.abs(y-H/2)<95)continue;c.fillStyle='#78934b13';c.beginPath();c.ellipse(x,y,18+rand()*42,8+rand()*20,rand()*TAU,0,TAU);c.fill();for(let j=0;j<4;j++)leaf(c,x,y,9+rand()*20,rand()*TAU,'#8caa5426');}
  for(const q of World.LANDMARKS)for(const side of [-1,1]){const x=q.x+side*(q.r+60),y=q.y-90;c.strokeStyle='#314b2c88';c.lineWidth=2;c.beginPath();c.moveTo(x,y+15);c.quadraticCurveTo(x-4,y,x+side*7,y-23);c.stroke();for(let j=0;j<7;j++)leaf(c,x,y+7-j*4,15+j*1.5,side*.3-j*.5,'#718e4c60');}
  for(let i=0;i<150;i++){let x=rand()*W,y=rand()*H;if(x>430&&x<W-430&&y>260&&y<H-260)continue;for(let j=0;j<5;j++)leaf(c,x,y,12+rand()*20,rand()*TAU,['#73945235','#87934a35','#1e3a2759'][j%3]);}
  for(let i=0;i<22;i++){const x=50+rand()*(W-100),top=i%2===0;c.lineCap='round';c.lineWidth=5+rand()*5;c.strokeStyle='#192c1caa';c.beginPath();c.moveTo(x,top?40:H-40);c.bezierCurveTo(x+80,top?120:H-120,x-80,top?160:H-160,x+30,top?240:H-240);c.stroke();c.lineWidth=2;c.strokeStyle='#61724c66';c.stroke();}
 }
 if(mapId==='abyss'){
  for(const q of World.LANDMARKS)for(const side of [-1,1]){const x=q.x+side*(q.r+75),y=q.y+65;c.lineCap='round';c.lineWidth=3;for(let j=0;j<5;j++){c.strokeStyle=j%2?'#819ab85c':'#a99eb34a';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(j-2)*6,y-15,x+(j-2)*12,y-25-Math.abs(j-2)*3);c.stroke();c.beginPath();c.moveTo(x+(j-2)*7,y-13);c.lineTo(x+(j-2)*13+6,y-20);c.stroke();}}
  for(let i=0;i<40;i++){const x=i%2?70:W-70,y=150+rand()*(H-300);c.strokeStyle=i%3?'#789fb865':'#af9ec56b';c.lineWidth=4;c.lineCap='round';for(let j=0;j<4;j++){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+(j-1.5)*6,y-15,x+(j-1.5)*18,y-18,x+(j-1.5)*20,y-35-j*5);c.stroke();}}
 }
 c.fillStyle=p.edge;c.fillRect(0,0,W,52);c.fillRect(0,H-52,W,52);c.fillRect(0,0,44,H);c.fillRect(W-44,0,44,H);
 for(let x=44;x<W-44;x+=76)for(const y of [8,H-46]){c.fillStyle=p.wall;c.fillRect(x,y,73,35);c.fillStyle=map.accent+'44';c.fillRect(x,y,73,3);}
 for(let y=54;y<H-54;y+=52)for(const x of [4,W-40]){c.fillStyle=p.wall;c.fillRect(x,y,36,49);c.fillStyle=map.accent+'44';c.fillRect(x,y,36,3);}
 for(let x=160;x<W-80;x+=560)for(const y of [40,H-64]){c.fillStyle='#09191c80';c.fillRect(x-23,y+10,46,24);c.fillStyle=p.wall;c.fillRect(x-18,y-15,36,37);c.fillStyle=map.accent+'66';c.fillRect(x-23,y+14,46,6);}
 const shade=c.createRadialGradient(W/2,H/2,200,W/2,H/2,2100);shade.addColorStop(0,'#00000000');shade.addColorStop(1,p.edge+'55');c.fillStyle=shade;c.fillRect(0,0,W,H);
}
function drawAmbient(c,g,cam){
 const map=Maps.mapById(g.mapId),id=map.id,t=g.visualTime,seen=(x,y,pad=100)=>World.visible(x,y,cam,pad);
 const veil=c.createLinearGradient(cam.x,cam.y,cam.x+1280,cam.y+720);veil.addColorStop(0,map.accent+'08');veil.addColorStop(.5+Math.sin(t*.13)*.2,map.secondary+'08');veil.addColorStop(1,'#121c2100');c.fillStyle=veil;c.fillRect(cam.x,cam.y,1280,720);
 if(id==='abyss'){
  c.save();c.lineWidth=2;c.strokeStyle='#9fe0eb0d';
  for(let x=Math.floor(cam.x/155)*155-100;x<cam.x+1400;x+=155)for(let y=Math.floor(cam.y/120)*120-80;y<cam.y+820;y+=120){c.beginPath();const a=Math.sin(t*.65+x*.01)*17,b=Math.cos(t*.5+y*.01)*12;c.moveTo(x+a,y);c.quadraticCurveTo(x+53,y-30+b,x+98+a,y+20);c.quadraticCurveTo(x+123,y+65,x+70,y+85+b);c.quadraticCurveTo(x+15+a,y+110,x+a,y);c.stroke();}c.restore();
 }
 if(id==='confluence'){
  c.save();for(const d of [-91,91])for(let i=0;i<24;i++){let x=(i*151+t*34)%World.W,y=World.H/2+d;if(seen(x,y,20)){c.fillStyle='#b2e4dc44';c.fillRect(x,y-3,11,2);}x=World.W/2+d;y=(i*93+t*28)%World.H;if(seen(x,y,20)){c.fillStyle='#b2e4dc44';c.fillRect(x-3,y,2,9);}}c.restore();
 }
 for(const [torchIndex,[x,y]]of World.TORCHES.entries()){if(!seen(x,y))continue;
  const pulse=Math.sin(t*4+x)*.15+.85,color=map.palette.light,glow=c.createRadialGradient(x,y,2,x,y,80);glow.addColorStop(0,color+'30');glow.addColorStop(1,color+'00');c.fillStyle=glow;c.fillRect(x-85,y-85,170,170);c.fillStyle=map.palette.wall;c.fillRect(x-8,y-2,16,11);
  if(id==='jungle'){c.strokeStyle='#759759';c.lineWidth=3;c.beginPath();c.moveTo(x,y+5);c.quadraticCurveTo(x-9,y-12,x,y-20);c.stroke();leaf(c,x,y-8,12,-2.6,'#8baa60');leaf(c,x,y-8,12,-.5,'#688d55');c.fillStyle='#c9e68d';c.beginPath();c.arc(x,y-23,4*pulse,0,TAU);c.fill();}
  else if(id==='abyss'){polygon(c,[[x,y-30],[x+7,y-18],[x+4,y],[x-5,y],[x-7,y-18]],'#80c6db','#d1f5e3');}
  else{const warm=id==='fortress'||torchIndex%2===0,fl=Math.sin(t*9+x);c.fillStyle=warm?'#b69155':'#6cb7bd';c.beginPath();c.moveTo(x-7,y+2);c.quadraticCurveTo(x-7,y-12,x+fl*3,y-27);c.quadraticCurveTo(x+1,y-13,x+7,y+2);c.fill();c.fillStyle=warm?'#efcc83':'#b8e6dd';c.beginPath();c.moveTo(x-3,y);c.quadraticCurveTo(x+fl*2,y-8,x+1,y-18);c.quadraticCurveTo(x+4,y-7,x+3,y);c.fill();}
 }
 const startX=Math.floor(cam.x/180)*180,startY=Math.floor(cam.y/180)*180;
 for(let i=0;i<25;i++){
  const x=startX+(i*193)%1440+Math.sin(t*.25+i)*16,y=startY+((i*113+(id==='abyss'?-t*9:t*5))%900+900)%900;
  if(!seen(x,y,5))continue;c.save();c.globalAlpha=.2+Math.sin(t*1.5+i)*.13;c.strokeStyle=map.palette.ambient;c.fillStyle=map.palette.ambient;
  if(id==='abyss'){c.lineWidth=.8;c.beginPath();c.arc(x,y,2+i%3,0,TAU);c.stroke();}
  else if(id==='jungle'){c.translate(x,y);c.rotate(t*.4+i);c.fillRect(-2,-1,4,2);}
  else c.fillRect(x,y,1.5,2);c.restore();
 }
}
const api={paintFloor,drawAmbient};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightScenery=api;
})(typeof globalThis!=='undefined'?globalThis:this);
