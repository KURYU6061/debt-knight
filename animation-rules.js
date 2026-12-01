(function(root){
'use strict';
const ATTACK_DURATION=.48,ATTACK_CONTACT=.43,SKILL_DURATION=.76,SKILL_CONTACT=.48;
const TIMES={
 walk8:[0,.14,.28,.38,.50,.64,.78,.88,1],
 attack8:[0,.10,.25,.43,.49,.60,.76,.90,1],
 skill8:[0,.13,.25,.37,.48,.59,.73,.88,1],
 skill6:[0,.14,.30,.48,.61,.84,1],
 claw6:[0,.16,.36,.54,.65,.84,1],
 cast6:[0,.17,.35,.52,.66,.86,1],
 hurt6:[0,.08,.20,.37,.65,.84,1],
 death6:[0,.16,.32,.49,.67,.85,1]
};
function directionFor(x,y,previous='right'){
 if(Math.hypot(x,y)<.08)return previous;
 const ax=Math.abs(x),ay=Math.abs(y),horizontal=x<0?'left':'right',vertical=y<0?'up':'down';
 if(ay>ax*1.18)return vertical;
 if(ax>ay*1.18)return horizontal;
 if(previous===horizontal||previous===vertical)return previous;
 return ay>ax?vertical:horizontal;
}
function weightedFrame(time,duration,count=6,loop=false,times=null){
 if(!Number.isFinite(time)||!Number.isFinite(duration)||duration<=0)return 0;
 let q=Math.max(0,time)/duration;
 q=loop?q%1:Math.min(1,q);
 if(times){for(let n=count-1;n>=0;n--)if(q>=times[n])return n;return 0;}
 return Math.min(count-1,Math.floor(q*count));
}
function blendAmount(age,duration){return duration<=0?1:Math.min(1,Math.max(0,age/duration));}
const api={ATTACK_DURATION,ATTACK_CONTACT,SKILL_DURATION,SKILL_CONTACT,TIMES,directionFor,weightedFrame,blendAmount};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DebtKnightAnimationRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
