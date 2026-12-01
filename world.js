(function(root){
'use strict';
const VIEW_W=1280,VIEW_H=720,W=3360,H=1920,MARGIN=64,MAX_ENEMIES=96;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Each generation has fixed stats. Difficulty comes from composition and pressure.
const KINDS={
 imp:{name:'하급 마물',type:0,hp:24,speed:80,damage:8,xp:1,tier:0,scale:1,color:'#c97874'},
 charger:{name:'돌진수',type:1,hp:66,speed:66,damage:16,xp:3,tier:0,scale:1,color:'#d2a05e',chargeSpeed:390},
 mage:{name:'사격수',type:2,hp:42,speed:62,damage:10,xp:3,tier:0,scale:1,color:'#ac86cf',shotSpeed:145,shots:1},
 raider:{name:'붉은 추적자',type:0,hp:52,speed:101,damage:11,xp:2,tier:1,scale:1.12,color:'#f0ae67'},
 stalker:{name:'잿빛 사냥꾼',type:0,hp:88,speed:115,damage:13,xp:3,tier:2,scale:1.22,color:'#8fe1c8'},
 veteran:{name:'중갑 돌진수',type:1,hp:138,speed:76,damage:21,xp:5,tier:1,scale:1.12,color:'#f1d58d',chargeSpeed:425},
 reaper:{name:'계약의 집행자',type:0,hp:144,speed:122,damage:15,xp:5,tier:3,scale:1.3,color:'#e3d19c'},
 bulwark:{name:'성채의 파수장',type:1,hp:210,speed:76,damage:24,xp:7,tier:2,scale:1.23,color:'#b8d5e2',chargeSpeed:425},
 oracle:{name:'금서의 심판관',type:2,hp:144,speed:70,damage:14,xp:7,tier:2,scale:1.2,color:'#bce6cf',shotSpeed:160,shots:3},
 warlock:{name:'상급 사격수',type:2,hp:92,speed:70,damage:13,xp:5,tier:1,scale:1.12,color:'#e7a5ec',shotSpeed:160,shots:2}
};
const STAGES=[
 {at:0,title:'첫 번째 공세',sub:'하급 마물을 처치하고 경험치를 모으세요.',interval:1.05,cap:20,ranged:0,pack:3,weights:{imp:1}},
 {at:35,title:'돌진수의 접근',sub:'주황색 경고선을 보고 옆으로 피하세요.',interval:.82,cap:30,ranged:0,pack:4,weights:{imp:84,charger:16}},
 {at:75,title:'사격수가 합류했다',sub:'보라색 탄환을 피하며 전선을 바꾸세요.',interval:.67,cap:40,ranged:5,pack:4,weights:{imp:68,charger:16,mage:16}},
 {at:125,title:'붉은 추적자',sub:'금빛 표식의 추적자가 새로운 주력으로 합류합니다.',interval:.56,cap:48,ranged:6,pack:5,weights:{imp:42,raider:34,charger:12,mage:12}},
 {at:185,title:'중갑 부대의 전진',sub:'추적자가 주력이 되고 중갑 돌진수가 섞여 나옵니다.',interval:.48,cap:58,ranged:8,pack:6,weights:{imp:12,raider:52,charger:14,mage:16,veteran:6}},
 {at:245,title:'사냥꾼의 포위',sub:'청록색 사냥꾼과 두 발을 쏘는 상급 사격수에 주의하세요.',interval:.42,cap:68,ranged:10,pack:7,weights:{imp:5,raider:30,stalker:30,charger:8,veteran:12,mage:10,warlock:5}},
 {at:305,title:'계약의 수호자',sub:'상위 집행자와 수호장, 심판관이 합류합니다.',interval:.37,cap:76,ranged:12,pack:8,weights:{raider:12,stalker:35,veteran:22,warlock:12,reaper:10,bulwark:6,oracle:3}}
];
function stageAt(t){let i=0;while(i+1<STAGES.length&&t>=STAGES[i+1].at)i++;return i;}
function cameraAt(p){return{x:clamp(p.x-VIEW_W/2,0,W-VIEW_W),y:clamp(p.y-VIEW_H/2,0,H-VIEW_H),w:VIEW_W,h:VIEW_H};}
function visible(x,y,c,pad=0){return x>=c.x-pad&&x<=c.x+VIEW_W+pad&&y>=c.y-pad&&y<=c.y+VIEW_H+pad;}
function pickKind(stage,random,ranged=0){const s=STAGES[stage],pool=Object.entries(s.weights).filter(([k])=>KINDS[k].type!==2||ranged<s.ranged),total=pool.reduce((n,[,v])=>n+v,0);let r=random()*total;for(const[k,v]of pool){r-=v;if(r<=0)return k;}return pool[0][0];}
// A screen-edge rectangle, rather than world edges. More arrivals use the shorter
// top/bottom approach. Moving forward biases entries, with an open escape side.
function spawnPoint(p,c,random,sideHint=null){
 const moving=Math.hypot(p.vx||0,p.vy||0)>30;
 for(let i=0;i<32;i++){
  let side=i===0&&sideHint!==null?sideHint:null;
  if(side===null){const r=random();if(moving&&r<.42)side=Math.abs(p.vx)>Math.abs(p.vy)?(p.vx>0?1:0):(p.vy>0?3:2);else side=r<.16?0:r<.32?1:r<.66?2:3;}
  const gap=42+random()*42;let x,y;
  if(side<2){x=side===0?c.x-gap:c.x+VIEW_W+gap;y=clamp(p.y+(random()-.5)*440,c.y+40,c.y+VIEW_H-40);}
  else{x=clamp(p.x+(random()-.5)*700,c.x+40,c.x+VIEW_W-40);y=side===2?c.y-gap:c.y+VIEW_H+gap;}
  if(x>=MARGIN&&x<=W-MARGIN&&y>=MARGIN&&y<=H-MARGIN&&!visible(x,y,c,32)&&Math.hypot(x-p.x,y-p.y)>290)return{x,y,side};
 }
 // Deterministic fallback covers a constant random source and all four corners.
 for(const side of [2,3,0,1]){const x=side===0?c.x-48:side===1?c.x+VIEW_W+48:clamp(p.x,MARGIN,W-MARGIN),y=side===2?c.y-48:side===3?c.y+VIEW_H+48:clamp(p.y,MARGIN,H-MARGIN);if(x>=MARGIN&&x<=W-MARGIN&&y>=MARGIN&&y<=H-MARGIN)return{x,y,side};}
 return null;
}
const LANDMARKS=[{x:W/2,y:H/2,r:155,name:'계약의 광장'},{x:560,y:460,r:100,name:'서쪽 회랑'},{x:2800,y:460,r:100,name:'동쪽 회랑'},{x:650,y:1480,r:115,name:'부서진 인장'},{x:2700,y:1480,r:115,name:'탈출의 문'}];
const TORCHES=[];for(let x=180;x<W;x+=600){TORCHES.push([x,116],[x,H-112]);}for(let y=420;y<H-220;y+=540){TORCHES.push([72,y],[W-72,y]);}for(const q of LANDMARKS)TORCHES.push([q.x-q.r-35,q.y],[q.x+q.r+35,q.y]);
const api={W,H,VIEW_W,VIEW_H,MARGIN,MAX_ENEMIES,KINDS,STAGES,LANDMARKS,TORCHES,stageAt,cameraAt,visible,pickKind,spawnPoint};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightWorld=api;
})(typeof globalThis!=='undefined'?globalThis:this);
