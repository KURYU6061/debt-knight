(function(root){
'use strict';
const W={};
function weapon(id,name,tier,kind,damage,delay,range,targets,extra={}){W[id]={id,name,tier,kind,damage,delay,range,targets,...extra};}
weapon('sword','롱소드',1,'slash',24,.65,137,3,{color:'#b6eadb'});
weapon('blade','회전칼날',1,'orbit',12,.6,88,99,{blades:2,period:1.8,color:'#b7dce2'});
weapon('shield','방패',1,'shield',18,1.5,120,5,{knock:45,color:'#c2d9c8'});
weapon('axe','전투도끼',1,'axe',48,1.35,165,5,{knock:22,color:'#dfc18b'});
weapon('spear','장창',1,'thrust',30,.95,245,4,{color:'#a9dbe8'});
weapon('crossbow','석궁',1,'shot',18,1.1,620,1,{shots:2,color:'#e5cf9c'});
weapon('hammer','전쟁망치',1,'slam',44,1.8,155,7,{knock:34,color:'#d5b990'});
weapon('fire','화염검',1,'fire',14,1,130,4,{burn:8,color:'#efb36f'});
weapon('twin','쌍왕의 검술',2,'twin',41,.85,160,5,{color:'#dce8b5'});
weapon('storm','칼날폭풍',2,'orbit',20,.4,125,99,{blades:4,period:1.7,color:'#a0e2df'});
weapon('fortress','철벽요새',2,'shield',38,.95,165,8,{knock:48,radial:true,color:'#d5dec7'});
weapon('berserker','광전사의 도끼',2,'axe',70,1.5,190,8,{double:true,color:'#dfac83'});
weapon('phalanx','백창진',2,'thrust',48,.95,320,6,{spread:3,color:'#acdce6'});
weapon('repeater','연발쇠뇌',2,'shot',24,1.2,700,2,{shots:5,color:'#e9cd9a'});
weapon('quake','대지분쇄자',2,'slam',108,1.8,200,10,{ring:42,knock:38,color:'#e1c693'});
weapon('inferno','업화의 대검',2,'fire',40,.95,185,7,{burn:24,zone:true,color:'#f3b36d'});
weapon('king','천검의 왕',2,'king',40,.85,185,6,{color:'#c8e9c7'});
weapon('bastion','불굴의 철벽',2,'bastion',50,1.2,175,8,{wave:40,knock:42,color:'#c1dad5'});
weapon('hellaxe','지옥의 전투도끼',2,'fireaxe',80,1.4,195,8,{burn:22,zone:true,color:'#edb078'});
weapon('rain','왕국의 창우',2,'rain',46,1.2,740,4,{shots:2,color:'#b6dfdf'});
weapon('endblade','검의 종언',3,'king',108,.8,240,10,{double:true,blades:4,color:'#d8e9e1'});
weapon('citadel','불멸의 성채',3,'slam',190,1.5,265,14,{ring:100,knock:48,color:'#cadbd8'});
weapon('eternity','영겁의 업화',3,'fireaxe',190,1.4,255,12,{burn:52,zone:true,double:true,color:'#f4bf7d'});
weapon('dragon','용왕의 진군',3,'shot',72,1.3,820,5,{shots:5,fan:true,color:'#c0dedb'});
weapon('dawn','여명의 검황',3,'king',126,.9,250,12,{double:true,blades:5,color:'#e6d391'});
weapon('judgement','철왕의 심판',3,'bastion',140,1.2,230,12,{wave:110,knock:40,color:'#d0ded7'});
weapon('emberlord','잿불 군주의 도끼',3,'fireaxe',220,1.5,265,14,{burn:60,zone:true,radial:true,color:'#f1bc87'});
weapon('sky','천궁의 창진',3,'shot',62,1.2,840,6,{shots:7,fan:true,color:'#b9e0e9'});
// Presentation-only palettes. The outer hue carries identity; the pale core
// and dark rim retain its shape on both the dark ruins and the light temple.
const EFFECT_FAMILIES={
 steel:{color:'#62b8ff',core:'#d8f0ff',accent:'#3686f5',shade:'#15386c'},
 orbit:{color:'#ba7dff',core:'#efdaff',accent:'#e4a5ff',shade:'#49236e'},
 guard:{color:'#35e3a1',core:'#d4fff0',accent:'#00bba4',shade:'#0b4d41'},
 cleave:{color:'#ff629d',core:'#ffd6e8',accent:'#e43479',shade:'#70203e'},
 spear:{color:'#30dce8',core:'#d5ffff',accent:'#159ed5',shade:'#11505f'},
 shot:{color:'#ffce45',core:'#fff2ba',accent:'#ed9225',shade:'#70461c'},
 hammer:{color:'#858bff',core:'#e1e3ff',accent:'#5662f0',shade:'#2d326d'},
 fire:{color:'#ff853b',core:'#ffe0a4',accent:'#ffbd35',shade:'#75361d'}
};
const EFFECT_STYLES={};
for(const [family,ids]of Object.entries({steel:['sword','twin'],orbit:['blade','storm'],guard:['shield','fortress','bastion','citadel','judgement'],cleave:['axe','berserker'],spear:['spear','phalanx','rain','sky'],shot:['crossbow','repeater','dragon'],hammer:['hammer','quake'],fire:['fire','inferno','hellaxe','eternity','emberlord']}))for(const id of ids)EFFECT_STYLES[id]={family,...EFFECT_FAMILIES[family]};
Object.assign(EFFECT_STYLES,{
 twin:{...EFFECT_STYLES.twin,accent:'#bd84ff'},
 king:{family:'royal',color:'#a283ff',core:'#eee2ff',accent:'#5cc7ff',shade:'#3c286d'},
 endblade:{family:'royal',color:'#bd8dff',core:'#f2e4ff',accent:'#69d8ff',shade:'#44246d'},
 dawn:{family:'royal',color:'#ffdb70',core:'#fff4c5',accent:'#73bcff',shade:'#735422'},
 bastion:{...EFFECT_STYLES.bastion,accent:'#8c9aff'},
 hellaxe:{...EFFECT_STYLES.hellaxe,accent:'#ff61ab'},
 rain:{...EFFECT_STYLES.rain,accent:'#ffd45b'},
 citadel:{...EFFECT_STYLES.citadel,accent:'#9b9eff'},
 eternity:{...EFFECT_STYLES.eternity,accent:'#fa5ca2'},
 dragon:{...EFFECT_STYLES.dragon,accent:'#4bdfef'},
 judgement:{...EFFECT_STYLES.judgement,accent:'#75c7ff'},
 emberlord:{...EFFECT_STYLES.emberlord,accent:'#ff5267'},
 sky:{...EFFECT_STYLES.sky,accent:'#ffdc6a'}
});
for(const [id,style]of Object.entries(EFFECT_STYLES))W[id].color=style.color;
const effectStyle=id=>EFFECT_STYLES[id]||EFFECT_FAMILIES.steel;
const RECIPES=[
 ['sword','sword','twin'],['blade','blade','storm'],['shield','shield','fortress'],['axe','axe','berserker'],['spear','spear','phalanx'],['crossbow','crossbow','repeater'],['hammer','hammer','quake'],['fire','fire','inferno'],
 ['sword','blade','king'],['shield','hammer','bastion'],['axe','fire','hellaxe'],['spear','crossbow','rain'],
 ['twin','storm','endblade'],['fortress','quake','citadel'],['berserker','inferno','eternity'],['phalanx','repeater','dragon'],['king','king','dawn'],['bastion','bastion','judgement'],['hellaxe','hellaxe','emberlord'],['rain','rain','sky']
].map(([a,b,result],i)=>({id:i,a,b,result}));
const ATTACK_COPY={slash:'전방을 넓게 베기',orbit:'주변을 도는 칼날',shield:'다가오는 적 밀치기',axe:'넓고 강한 일격',thrust:'일직선 관통 찌르기',shot:'적을 향해 연속 사격',slam:'주변 지면 강타',fire:'검격과 지속 화상',twin:'엇갈리는 두 검격',king:'검격과 돌아오는 칼날',bastion:'방패와 관통 충격파',fireaxe:'폭발과 화염 지대',rain:'창탄과 근접 찌르기'};
const LEVEL=[0,1,1.18,1.38],STAT_NAMES={edge:'공격력',haste:'공격 속도',reach:'공격 범위',vital:'최대 체력',stride:'이동 속도',armor:'방어력',greed:'위험한 계약',mercy:'정산 유예',resolve:'체력 재생',siphon:'계약의 온기',magnet:'경험치 수집'};
const image=id=>'assets/weapons/'+id+'.png',statImage=id=>'assets/stats/'+id+'.svg';
function instance(g,id,level=1){return{uid:++g.weaponSerial,id,level,clock:0,readyAt:level===3?++g.armorySerial:0,hits:{}};}
function reset(g){g.weaponSerial=0;g.armorySerial=0;g.weapons=[instance(g,'sword')];g.unlockedWeapons=new Set();g.masteredBases=new Set();g.slotMaterials={};g.rerolls=3;g.nextReroll=90;g.offerCache=null;g.offerSerial=0;g.fusions=[];g.weaponActions=[];g.weaponZones=[];g.projectileSerial=0;}
function rewardLevel(g,id){return g.masteredBases.has(id)?3:1;}
function action(g,id){
 const d=W[id];if(!d||d.tier!==1)return null;
 const grantLevel=rewardLevel(g,id),found=g.weapons.filter(w=>w.id===id&&w.level<3).sort((a,b)=>b.level-a.level||a.uid-b.uid)[0];
 if(found)return{type:'upgrade',target:found,grantLevel};
 if(g.weapons.length<5)return{type:'acquire',grantLevel};
 if(grantLevel===3&&g.weapons.some(w=>w.id===id)){
  const virtual={uid:g.weaponSerial+1,id,level:3,readyAt:g.armorySerial+1};
  if(fusionCandidates([...g.weapons,virtual]).some(c=>c.a===virtual||c.b===virtual))return{type:'instant',grantLevel};
 }
 return null;
}
function fusionCandidates(list){const out=[];for(const r of RECIPES){const a=list.filter(w=>w.id===r.a&&w.level===3).sort((x,y)=>x.readyAt-y.readyAt||x.uid-y.uid);const b=r.a===r.b?a.slice(1):list.filter(w=>w.id===r.b&&w.level===3).sort((x,y)=>x.readyAt-y.readyAt||x.uid-y.uid);if(a.length&&b.length)out.push({r,a:a[0],b:b[0],ready:Math.max(a[0].readyAt,b[0].readyAt)});}return out.sort((a,b)=>a.ready-b.ready||a.r.id-b.r.id||a.a.uid-b.a.uid);}
function clearAttacks(g,uids){g.weaponActions=g.weaponActions.filter(a=>!uids.includes(a.uid));g.weaponZones=g.weaponZones.filter(z=>!uids.includes(z.uid));g.bullets=g.bullets.filter(b=>!b.friendly||!uids.includes(b.weaponUid));}
function awardFusion(g,r,pos){
 let next=g.weapons.filter(w=>w.id===r.result&&w.level<3).sort((a,b)=>b.level-a.level||a.uid-b.uid)[0],before=next?.level||0;
 if(next){next.level++;if(next.level===3)next.readyAt=++g.armorySerial;}
 else{next=instance(g,r.result);g.weapons.splice(Math.min(pos,g.weapons.length),0,next);}
 g.unlockedWeapons.add(next.id);
 for(const base of [r.a,r.b])if(W[base].tier===1)g.masteredBases.add(base);
 const data={a:r.a,b:r.b,result:next.id,uid:next.uid,tier:W[next.id].tier,before,level:next.level,upgraded:before>0};
 g.fusions.push({...data,time:g.time});g.event('fusion',data);return data;
}
function fuse(g){
 const results=[];
 for(let safety=0;safety<12;safety++){
  const c=fusionCandidates(g.weapons)[0];if(!c)break;
  const pos=Math.min(g.weapons.indexOf(c.a),g.weapons.indexOf(c.b));
  g.weapons=g.weapons.filter(w=>w.uid!==c.a.uid&&w.uid!==c.b.uid);clearAttacks(g,[c.a.uid,c.b.uid]);
  results.push(awardFusion(g,c.r,pos));
 }
 return results;
}
function previewDetails(g,id){
 const a=action(g,id);if(!a)return null;const list=g.weapons.map(w=>({...w}));
 if(a.target){const w=list.find(w=>w.uid===a.target.uid);w.level=Math.min(3,Math.max(w.level+1,a.grantLevel));if(w.level===3)w.readyAt=g.armorySerial+1;}
 else list.push({id,uid:g.weaponSerial+1,level:a.grantLevel,readyAt:a.grantLevel===3?g.armorySerial+1:0});
 const becameMax=(a.target?list.find(w=>w.uid===a.target.uid).level:a.grantLevel)===3;
 const sim={weapons:list,weaponSerial:g.weaponSerial+(a.target?0:1),armorySerial:g.armorySerial+(becameMax?1:0),unlockedWeapons:new Set(g.unlockedWeapons),masteredBases:new Set(g.masteredBases),weaponActions:[],weaponZones:[],bullets:[],fusions:[],time:g.time,event(){}};
 const chain=fuse(sim);if(!chain.length)return null;const last=chain[chain.length-1];
 return{result:last.result,before:last.before,level:last.level,chain};
}
function preview(g,id){return previewDetails(g,id)?.result||null;}
// A level-three ingredient costs three complete copies when the ingredient is itself crafted.
function baseIngredients(id){
 if(W[id].tier===1)return [id];
 const r=RECIPES.find(r=>r.result===id);
 const copy=[...baseIngredients(r.a),...baseIngredients(r.b)];
 return [...copy,...copy,...copy];
}
function slotRecipe(g,id){
 const progress=g.slotMaterials?.[id];
 if(g.weapons.length<5&&!progress)return null;
 const owned=g.weapons.filter(w=>w.id===id);
 if(!owned.length)return null;
 const base=W[id].tier===1;
 const target=base?owned.find(w=>w.level===3):owned.filter(w=>w.level<3).sort((a,b)=>b.level-a.level||a.uid-b.uid)[0];
 if(!target||base&&(owned.some(w=>w.level<3)||(!progress&&action(g,id))))return null;
 const recipe=base?RECIPES.find(r=>r.a===id&&r.b===id):RECIPES.find(r=>r.result===id);
 // For a maxed base, the equipped copy supplies the first half of its self-fusion.
 const materials=base?[id]:[...baseIngredients(recipe.a),...baseIngredients(recipe.b)];
 const index=progress?.index||0,material=materials[index],before=progress?.level||0;
 const after=Math.min(3,Math.max(before+1,rewardLevel(g,material)));
 return {recipe,target,material,index,count:materials.length,before,after,complete:after===3&&index+1===materials.length,base};
}
function slotCard(g,id,plan){
 const d=W[id],m=W[plan.material];
 const existing=plan.complete?Math.max(0,...g.weapons.filter(w=>w.id===plan.recipe.result&&w.level<3).map(w=>w.level)):0;
 return {id:'craft:'+id,category:'weapon',weaponId:id,tier:d.tier,name:d.name,image:image(m.id),
  craft:true,before:plan.before,after:plan.after,material:m.name,part:plan.index+1,parts:plan.count,
  desc:plan.base?'동일 무기 합성 재료':'재제작 재료',fusion:plan.complete?plan.recipe.result:null,
  fusionBefore:existing,fusionLevel:plan.complete?existing+1:null};
}
function pool(g,stats){
 const out=[];
 for(const d of Object.values(W)){
  const planAtCap=slotRecipe(g,d.id);
  if(planAtCap){out.push(slotCard(g,d.id,planAtCap));continue;}
  const a=action(g,d.id);if(!a)continue;
  const before=a.target?.level||0,after=a.target?Math.min(3,Math.max(before+1,a.grantLevel)):a.grantLevel,plan=previewDetails(g,d.id);
  out.push({id:'weapon:'+d.id,weaponId:d.id,category:'weapon',name:d.name,tier:1,max:3,before,after,grantLevel:a.grantLevel,mastered:a.grantLevel===3,targetUid:a.target?.uid||null,image:image(d.id),fusion:plan?.result||null,fusionLevel:plan?.level||null,fusionBefore:plan?.before||0,tag:a.grantLevel===3?'숙련 재료':before?'무기 강화':'무기 장착',desc:a.grantLevel===3?'완성 재료 · Lv.3':before?'무기 피해 +'+Math.round((LEVEL[after]/LEVEL[before]-1)*100)+'%':ATTACK_COPY[d.kind]});
 }
 const ids=Object.keys(g.upgrades).filter(k=>g.upgrades[k]>0);
 for(const u of stats)if((g.upgrades[u.id]||0)<u.max&&(ids.includes(u.id)||ids.length<5))out.push({...u,category:'stat',before:g.upgrades[u.id]||0,after:(g.upgrades[u.id]||0)+1,image:statImage(u.id)});
 return out;
}
function roll(g,stats,previous=[]){const all=pool(g,stats),old=new Set(previous.map(x=>x.id)),fresh=all.filter(x=>!old.has(x.id));let candidates=fresh.concat(all.filter(x=>old.has(x.id))),picks=[];
const take=predicate=>{let a=candidates.filter(predicate);if(!a.length)return false;const weights=a.map(x=>{let v=1;if(x.category==='weapon'){if(x.before)v*=1.5;if(x.fusion)v*=g.time>=150?4:2.5;else if(g.weapons.some(w=>w.level===3&&RECIPES.some(r=>(r.a===w.id&&r.b===x.weaponId)||(r.b===w.id&&r.a===x.weaponId))))v*=1.6;if(x.tier===2)v*=1.25;}return v*(fresh.some(y=>y.id===x.id)?4:1);});let n=g.random()*weights.reduce((s,v)=>s+v,0),chosen=a[a.length-1];for(let i=0;i<a.length;i++){n-=weights[i];if(n<0){chosen=a[i];break;}}picks.push(chosen);candidates=candidates.filter(x=>x.id!==chosen.id);return true;};
const weaponCount=()=>picks.filter(x=>x.category==='weapon').length;
take(x=>x.category==='weapon'&&x.fusionBefore>0);
if(weaponCount()<3)take(x=>x.category==='weapon'&&x.before>0);
if(weaponCount()<3)take(x=>x.category==='weapon'&&x.mastered);
while(weaponCount()<3&&take(x=>x.category==='weapon')){}
take(x=>x.category==='stat');take(x=>x.category==='stat');while(picks.length<5&&take(()=>true)){}return picks;}
function choices(g,stats){if(!g.offerCache)g.offerCache=roll(g,stats);return g.offerCache;}
function canReroll(g,stats){const old=new Set(choices(g,stats).map(x=>x.id));return g.pendingLevels>0&&g.rerolls>0&&pool(g,stats).some(x=>!old.has(x.id));}
function reroll(g,stats){if(!canReroll(g,stats))return false;g.offerCache=roll(g,stats,choices(g,stats));g.rerolls--;g.event('reroll');return true;}
function choose(g,id,stats){if(g.pendingLevels<=0)return false;if(id==='skip'){if(pool(g,stats).length)return false;g.pendingLevels--;g.offerCache=null;return true;}
if(id.startsWith('craft:')){
 const wid=id.slice(6),plan=slotRecipe(g,wid);if(!plan)return false;
 if(plan.complete){
  delete g.slotMaterials[wid];
  const pos=g.weapons.indexOf(plan.target);
  if(plan.base){g.weapons.splice(pos,1);clearAttacks(g,[plan.target.uid]);}
  awardFusion(g,plan.recipe,pos);fuse(g);
 }else{
  g.slotMaterials[wid]=plan.after===3?{index:plan.index+1,level:0}:{index:plan.index,level:plan.after};
 }
 g.event('upgrade',{id,category:'weapon'});
}else if(id.startsWith('weapon:')){
 const wid=id.slice(7),a=action(g,wid);if(!a)return false;
 if(a.target){a.target.level=Math.min(3,Math.max(a.target.level+1,a.grantLevel));if(a.target.level===3)a.target.readyAt=++g.armorySerial;}
 else g.weapons.push(instance(g,wid,a.grantLevel));
 fuse(g);g.event('upgrade',{id,category:'weapon'});
}else{
 const u=stats.find(x=>x.id===id);if(!u||!pool(g,stats).some(x=>x.category==='stat'&&x.id===id))return false;
 u.apply(g.player);g.upgrades[id]=(g.upgrades[id]||0)+1;g.event('upgrade',{id,category:'stat'});
}
g.pendingLevels--;g.offerCache=null;g.offerSerial++;return true;}

function discard(g,uid){if(!g.paused||g.weapons.length<=1)return false;const w=g.weapons.find(x=>x.uid===uid);if(!w)return false;g.weapons=g.weapons.filter(x=>x!==w);g.weaponActions=g.weaponActions.filter(x=>x.uid!==uid);g.weaponZones=g.weaponZones.filter(x=>x.uid!==uid);g.bullets=g.bullets.filter(b=>!b.friendly||b.weaponUid!==uid);g.offerCache=null;g.event('discard',{id:w.id});return true;}
function tick(g){while(g.time>=g.nextReroll){g.nextReroll+=90;g.rerolls=Math.min(3,g.rerolls+1);}}
const api={WEAPONS:W,RECIPES,LEVEL,STAT_NAMES,EFFECT_FAMILIES,EFFECT_STYLES,effectStyle,image,statImage,instance,reset,rewardLevel,action,pool,choices,choose,reroll,canReroll,discard,tick,fuse,preview,previewDetails};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightArmory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
