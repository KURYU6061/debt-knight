(function(root){
'use strict';
const bank=root.DebtKnightSoundBank;
// Mix levels are relative to the mastered recordings; short cooldowns group a crowd's simultaneous hits.
const mix={
 swordSwing:[.64,.075],heavySwing:[.76,.11],hammer:[.82,.15],hit:[.60,.075],armorHit:[.67,.09],
 shot:[.62,.068],claw:[.54,.085],cast:[.6,.16],dash:[.87,.18],land:[.56,.14],
 explosion:[.80,.17],flameSlash:[.78,.050],finisher:[.96,.20],hurt:[.83,.15],kill:[.38,.12],
 pickup:[.34,.090],click:[.48,.05],heal:[.58,.18],upgrade:[.72,.2],warning:[.75,.35],
 settle:[.86,.40],fusion:[.82,.45],win:[.90,1],lose:[.84,1],guard:[.46,.20],
 bossWarning:[.90,.32],bossOpening:[.78,.34]
};
const signals=new Set(['bossWarning','bossOpening','warning','settle','win','lose']);
const foreground=new Set(['dash','land','flameSlash','finisher','explosion','hurt','fusion','upgrade','click']);
const cueSample={bossWarning:'warning',bossOpening:'guard'};
const clamp=value=>Math.max(0,Math.min(1,value));
class DebtKnightAudio{
 constructor(settings,url){
  this.settings=settings;this.url=url;
  this.ctx=null;this.wanted=null;this.track=null;this.loading=null;this.bankReady=null;this.samples=null;
  this.voices=new Set();this.last=new Map();this.variant=new Map();this.sceneGain=1;this.hidden=false;
 }
 init(gesture=true){
  if(!this.ctx){
   const Context=root.AudioContext||root.webkitAudioContext;if(!Context)return;
   try{this.ctx=new Context({latencyHint:'interactive'});}catch{return;}
   const c=this.ctx;
   this.master=c.createGain();this.music=c.createGain();this.sfx=c.createGain();this.duck=c.createGain();
   this.crowd=c.createGain();this.action=c.createGain();
   this.limiter=c.createDynamicsCompressor();this.limiter.threshold.value=-9;this.limiter.knee.value=8;
   this.limiter.ratio.value=4;this.limiter.attack.value=.005;this.limiter.release.value=.18;
   this.music.connect(this.duck);this.duck.connect(this.master);this.sfx.connect(this.master);
   this.crowd.connect(this.sfx);this.action.connect(this.sfx);
   this.master.connect(this.limiter);this.limiter.connect(c.destination);
   this.update(true);
  }
  if(gesture&&this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
  if(!this.bankReady){
   const bytes=Uint8Array.from(atob(bank.flac),ch=>ch.charCodeAt(0));
   this.bankReady=this.ctx.decodeAudioData(bytes.buffer).then(buffer=>{this.samples=buffer;return buffer;})
    .catch(()=>{this.bankReady=null;return null;});
  }
  if(this.wanted&&!this.track&&!this.loading)this.loadTrack(this.wanted);
  if(gesture&&this.track?.media?.paused)this.track.media.play().catch(()=>{});
 }
 update(immediate=false){
  if(!this.ctx)return;
  const p=this.settings(),now=this.ctx.currentTime;
  for(const [bus,value] of [[this.master,p.mute||this.hidden?0:.88],[this.music,p.music*this.sceneGain],[this.sfx,p.sfx]]){
   if(immediate)bus.gain.value=value;else bus.gain.setTargetAtTime(value,now,.035);
  }
  this.tick();
 }
 setActive(active){this.sceneGain=active?1:.3;this.update();}
 setHidden(hidden){this.hidden=hidden;this.update();}
 setTrack(id){
  const changed=this.wanted!==id;this.wanted=id;
  if(!changed&&(this.loading||this.track?.id===id))return;
  if(!this.ctx)return;
  if(!id){this.loading=null;this.fadeOut(this.track);this.track=null;return;}
  if(this.track?.id===id){this.loading=null;return;}
  this.loadTrack(id);
 }
 async loadTrack(id){
  const request={id};this.loading=request;
  const src=this.url('assets/audio/music/'+id+'.ogg');
  const local=root.location?.protocol==='file:'&&!src.startsWith('data:');
  let next;
  try{
   if(local){
    // Directly opening the source checkout bypasses file-origin fetch restrictions.
    const media=new Audio(src);media.loop=true;media.volume=0;
    next={id,media,born:performance.now()};await media.play();
   }else{
    const response=await fetch(src);if(!response.ok)throw Error('Music asset unavailable');
    const bytes=await response.arrayBuffer();if(this.loading!==request)return;
    const buffer=await this.ctx.decodeAudioData(bytes);
    if(this.loading!==request)return;
    const source=this.ctx.createBufferSource(),gain=this.ctx.createGain(),now=this.ctx.currentTime;
    source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(this.music);
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+.72);source.start(now);
    next={id,source,gain};
   }
   if(this.loading!==request){this.fadeOut(next);return;}
   this.fadeOut(this.track);this.track=next;this.tick();
  }catch(error){
   if(next?.media)next.media.pause();
   if(error.name!=='NotAllowedError')console.warn('Music could not start',id,error.message);
  }finally{if(this.loading===request)this.loading=null;}
 }
 fadeOut(track){
  if(!track)return;
  if(track.media){
   const volume=track.media.volume,start=performance.now();
   const timer=setInterval(()=>{
    const q=clamp((performance.now()-start)/480),prefs=this.settings();
    track.media.volume=prefs.mute||this.hidden?0:Math.min(volume,prefs.music*.88)*(1-q);
    if(q>=1){clearInterval(timer);track.media.pause();track.media.removeAttribute('src');track.media.load();}
   },25);return;
  }
  const now=this.ctx.currentTime,gain=track.gain.gain;
  gain.cancelAndHoldAtTime(now);gain.linearRampToValueAtTime(0,now+.55);
  track.source.onended=()=>{track.source.disconnect();track.gain.disconnect();};
  track.source.stop(now+.56);
 }
 tick(){
  const track=this.track;
  if(track?.media){
   const p=this.settings(),fade=clamp((performance.now()-track.born)/720);
   track.media.volume=p.mute||this.hidden?0:clamp(.88*p.music*this.sceneGain*fade*this.duck.gain.value);
  }
 }
 play(cue,pan=0,delay=0){
  const prefs=this.settings();
  if(!this.ctx||this.hidden||!mix[cue]||prefs.mute||prefs.sfx<=0)return;
  if(!this.samples){
   // Preserve the opening button click during the very first decode. Discard stale combat events.
   if(cue==='click'&&this.bankReady&&!this.openingClick){
    this.openingClick=true;this.bankReady.then(ok=>{this.openingClick=false;if(ok)this.play('click');});
   }return;
  }
  const c=this.ctx,now=c.currentTime,at=now+Math.max(0,delay);
  const [level,space]=mix[cue];if(now-(this.last.get(cue)??-10)<space)return;
  const priority=signals.has(cue)?2:foreground.has(cue)?1:0;
  // Leave headroom for the next route cut or warning even during a large multi-hit.
  const limit=priority===0?12:priority===1?18:22;
  if(this.voices.size>=limit){
   let low=null;
   for(const voice of this.voices)if(voice.priority<priority&&(!low||voice.priority<low.priority))low=voice;
   if(!low)return;
   low.gain.gain.cancelAndHoldAtTime(now);low.gain.gain.setTargetAtTime(0,now,.006);low.source.stop(now+.025);
   this.voices.delete(low);
  }
  const clips=bank.clips[cueSample[cue]||cue];if(!clips?.length)return;
  const prev=this.variant.get(cue)??-1;
  const index=clips.length===1?0:prev<0?Math.floor(Math.random()*clips.length):(prev+1+Math.floor(Math.random()*(clips.length-1)))%clips.length;
  this.variant.set(cue,index);this.last.set(cue,now);
  const [offset,duration]=clips[index],source=c.createBufferSource(),gain=c.createGain(),panner=c.createStereoPanner();
  source.buffer=this.samples;
  source.playbackRate.value=cue==='bossOpening'?1.49:cue==='bossWarning'?.9:clips.length>1?.975+Math.random()*.05:1;
  gain.gain.value=level;panner.pan.value=Math.max(-.65,Math.min(.65,pan));
  source.connect(gain);gain.connect(panner);panner.connect(priority===2?this.sfx:priority===1?this.action:this.crowd);
  const voice={cue,source,gain,priority};this.voices.add(voice);
  source.onended=()=>{source.disconnect();gain.disconnect();panner.disconnect();this.voices.delete(voice);};
  // Each spectral cut gets its attack transient; clear its tail before the third cut lands.
  const length=cue==='flameSlash'?Math.min(duration,.215):duration;
  if(length<duration){
   const end=at+length/source.playbackRate.value;
   gain.gain.setValueAtTime(level,end-.05);gain.gain.linearRampToValueAtTime(0,end);
  }
  source.start(at,offset,length);
  if(priority===2){
   this.makeRoom(this.crowd,.40,.30);this.makeRoom(this.action,.72,.17);this.makeRoom(this.duck,.77,.25);
  }else if(cue==='dash'||cue==='flameSlash'||cue==='explosion'||cue==='finisher'){
   this.makeRoom(this.crowd,.62,.11);
  }
 }
 makeRoom(bus,level,hold){
  const now=this.ctx.currentTime,gain=bus.gain;
  // A weaker cue during a held warning must not overwrite its scheduled envelope.
  if(now<(bus.holdUntil||0)&&level>bus.duckLevel)return;
  bus.holdUntil=now+hold;bus.duckLevel=level;
  gain.cancelAndHoldAtTime(now);gain.linearRampToValueAtTime(level,now+.015);
  gain.setTargetAtTime(1,bus.holdUntil,.095);
 }
 swing(kind,pan=0,delay=0){this.play(['slam','axe','fireaxe'].includes(kind)?'heavySwing':['shot','rain'].includes(kind)?'shot':'swordSwing',pan,delay);}
 impact(kind,pan=0){this.play(['shield','bastion','thrust','shot','orbit'].includes(kind)?'armorHit':'hit',pan);}
}
root.DebtKnightAudio=DebtKnightAudio;
})(globalThis);

