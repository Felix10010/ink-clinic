// Ordinary scene loops retain their continuous transports. The sewer's second
// phase starts on entry: a one-time opening then a middle-only repeat, without
// replaying the opening accent or the original ending on subsequent cycles.
const BASE_LEVELS={exploration:.12,combat:.085,factoryAmbient:.072,factory:.04,sewerDesperate:.035};
const MUSIC_FILES={exploration:'ink-rest-loop.wav',combat:'ink-combat-loop.wav',factoryAmbient:'ink-factory-phase1-loop.wav',factory:'ink-factory-ep16-cable-loop.wav',sewerDesperate:'ink-sewer-ep15-intro-loop-v3.wav'};
const PHASE2_LOOP={start:339323/48000,end:1017968/48000};
const PHASE_BRIDGE_FILE='ink-sewer-phase-change-v1.wav';
const PHASE_HANDOFF={fadeOut:.75,bridgeAt:.20,startAt:1.35,deClick:.006,bridgeGain:.06};
const FADE_OUT=.55,SILENT_GAP=.30,FADE_IN=.75;

export class MusicDirector{
 constructor(){
  this.enabled=true;this.mode='exploration';this.quiet=false;this.isLoading=false;
  this.context=null;this.tracks={};this.loading=null;this.retryAfter=0;this.transitionEnds=0;this.duckHold=null;
  this.horde=null;this.bridge=null;this.bridgeBuffer=null;this.pauseSync=null;
 }
 unlock(){
  if(!this.context){
   const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
   this.context=new AudioContext();this.master=this.context.createGain();
   this.master.gain.value=this.masterLevel();this.master.connect(this.context.destination);
   this.quietBus=this.context.createGain();this.quietBus.gain.value=this.quiet?.4:1;
   this.quietBus.connect(this.master);
  }
  if(!this.phaseClockShouldPause())this.context.resume().catch(()=>{});
  if(!this.loading&&!Object.keys(this.tracks).length&&Date.now()>=this.retryAfter){
   this.loading=this.load().catch(()=>{this.retryAfter=Date.now()+5000;}).finally(()=>{this.loading=null;});
  }
  return this.loading;
 }
 async load(){
  const ctx=this.context,names=Object.keys(MUSIC_FILES),files=[...names.map(name=>MUSIC_FILES[name]),PHASE_BRIDGE_FILE];
  const buffers=await Promise.all(files.map(async file=>{
   const response=await fetch('assets/audio/'+file);
   if(!response.ok)throw Error('Music unavailable');
   return ctx.decodeAudioData(await response.arrayBuffer());
  }));
  const start=ctx.currentTime+.04;
  names.forEach((name,i)=>{
   const gain=ctx.createGain(),duck=ctx.createGain();gain.gain.value=0;duck.gain.value=1;gain.connect(duck);duck.connect(this.quietBus);
   const track={buffer:buffers[i],source:null,gain,duck,started:false};this.tracks[name]=track;
   if(name!=='sewerDesperate'){
    const source=ctx.createBufferSource();source.buffer=track.buffer;source.loop=true;source.loopStart=0;source.loopEnd=track.buffer.duration;
    source.connect(gain);source.start(start);track.source=source;track.started=true;
   }
  });
  this.bridgeBuffer=buffers.at(-1);
  // The initial audible track also enters softly; loading may keep master at 0.
  if(this.mode==='sewerDesperate')this.transition();
  else{
   for(const[name,track]of Object.entries(this.tracks)){const selected=track.gain.gain;selected.setValueAtTime(0,start);selected.linearRampToValueAtTime(this.trackLevel(name),start+FADE_IN);}
   this.transitionEnds=start+FADE_IN;
  }
  this.syncPhaseClock();
 }
 masterLevel(){return this.enabled&&!this.isLoading?1:0;}
 trackLevel(name){return name===this.mode?BASE_LEVELS[name]:0;}
 level(name){return this.trackLevel(name)*(this.quiet?.4:1);}
 hold(param,at){
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(at);
  else{const value=param.value;param.cancelScheduledValues(at);param.setValueAtTime(value,at);}
 }
 ramp(param,value,seconds){const at=this.context.currentTime;this.hold(param,at);param.linearRampToValueAtTime(value,at+seconds);}
 phaseClockShouldPause(){return this.mode==='sewerDesperate'&&(this.quiet||this.isLoading);}
 syncPhaseClock(){
  const ctx=this.context;if(!ctx||ctx.state==='closed'||this.pauseSync)return;
  const pause=this.phaseClockShouldPause();if(pause?ctx.state==='suspended':ctx.state==='running')return;
  // Suspending the audio clock also freezes scheduled entry cues. Muting alone
  // would consume the opening/bridge while a pause menu was being inspected.
  let completed=false;
  this.pauseSync=Promise.resolve(pause?ctx.suspend():ctx.resume()).then(()=>{completed=true;}).catch(()=>{}).finally(()=>{
   this.pauseSync=null;
   if(completed&&ctx.state!=='closed'&&(this.phaseClockShouldPause()?ctx.state==='running':ctx.state==='suspended'))this.syncPhaseClock();
  });
 }
 resetPhase2(){
  const track=this.tracks.sewerDesperate,ctx=this.context;if(!track||!ctx)return;
  const at=ctx.currentTime;
  if(track.source){const source=track.source;this.hold(track.gain.gain,at);track.gain.gain.linearRampToValueAtTime(0,at+.18);try{source.stop(at+.20);}catch{}track.source=null;}
  track.started=false;
  if(this.bridge){const {source,gain}=this.bridge;this.hold(gain.gain,at);gain.gain.linearRampToValueAtTime(0,at+.15);try{source.stop(at+.18);}catch{}this.bridge=null;}
 }
 beginPhase2(at){
  const track=this.tracks.sewerDesperate,ctx=this.context;if(!track||track.started)return;
  const start=at+PHASE_HANDOFF.startAt,source=ctx.createBufferSource();
  source.buffer=track.buffer;source.loop=true;source.loopStart=PHASE2_LOOP.start;source.loopEnd=Math.min(PHASE2_LOOP.end,track.buffer.duration);
  source.connect(track.gain);source.onended=()=>{source.disconnect();if(track.source===source)track.source=null;};
  track.source=source;track.started=true;
  this.hold(track.duck.gain,at);track.duck.gain.setValueAtTime(1,at);
  source.start(start,0);
  const p=track.gain.gain;this.hold(p,at);p.setValueAtTime(0,at);p.setValueAtTime(0,start);p.linearRampToValueAtTime(BASE_LEVELS.sewerDesperate,start+PHASE_HANDOFF.deClick);
  if(this.bridgeBuffer){
   const bridge=ctx.createBufferSource(),gain=ctx.createGain();bridge.buffer=this.bridgeBuffer;gain.gain.value=PHASE_HANDOFF.bridgeGain;
   bridge.connect(gain);gain.connect(track.duck);const cue={source:bridge,gain};this.bridge=cue;
   bridge.onended=()=>{bridge.disconnect();gain.disconnect();if(this.bridge===cue)this.bridge=null;};bridge.start(at+PHASE_HANDOFF.bridgeAt);
  }
  this.transitionEnds=start+PHASE_HANDOFF.deClick;
 }
 transition(){
  if(this.mode==='sewerDesperate'&&!this.tracks.sewerDesperate?.started){
   const at=this.context.currentTime;
   for(const[name,track]of Object.entries(this.tracks))if(name!=='sewerDesperate'){const p=track.gain.gain;this.hold(p,at);p.linearRampToValueAtTime(0,at+PHASE_HANDOFF.fadeOut);}
   this.beginPhase2(at);return;
  }
  const at=this.context.currentTime,fadeOutEnd=at+FADE_OUT,fadeInStart=fadeOutEnd+SILENT_GAP;
  this.transitionEnds=fadeInStart+FADE_IN;
  for(const[name,track]of Object.entries(this.tracks)){
   const p=track.gain.gain;this.hold(p,at);
   p.linearRampToValueAtTime(0,fadeOutEnd);p.setValueAtTime(0,fadeInStart);
   const target=this.trackLevel(name);if(target)p.linearRampToValueAtTime(target,this.transitionEnds);
  }
 }
 setEncounter(world){
  const horde=world?.horde||null,newEncounter=horde!==this.horde,oldMode=this.mode;
  if(newEncounter)this.resetPhase2();this.horde=horde;
  this.setScene(!!(world&&!world.room?.npc),this.quiet,world?.factory?.stage||false);
  if(newEncounter&&oldMode===this.mode&&this.mode==='sewerDesperate'&&this.tracks.sewerDesperate)this.transition();
 }
 setScene(combat,quiet=false,factory=false){
  const factoryMode=['sealed','breach'].includes(factory)?'factoryAmbient':factory===true||['combat','dying','defeated'].includes(factory)?'factory':null;
  const hordeMode=this.horde?(this.horde.wave>=6?'sewerDesperate':'combat'):null;
  const mode=hordeMode||factoryMode||(combat?'combat':'exploration'),changed=mode!==this.mode,quietChanged=!!quiet!==this.quiet;
  this.mode=mode;this.quiet=!!quiet;if(!this.context)return;
  // Menu attenuation is a separate bus, so it cannot cancel a scene transition.
  if(quietChanged)this.ramp(this.quietBus.gain,this.quiet?.4:1,.18);
  if(changed&&Object.keys(this.tracks).length)this.transition();
  this.syncPhaseClock();
 }
 setLoading(loading){
  loading=!!loading;if(loading===this.isLoading)return;this.isLoading=loading;
  if(this.context)this.ramp(this.master.gain,this.masterLevel(),loading?.10:.25);
  this.syncPhaseClock();
 }
 toggle(){this.enabled=!this.enabled;if(this.context)this.ramp(this.master.gain,this.masterLevel(),.2);return this.enabled;}
 duckFor(seconds,level=.18){
  const track=this.tracks[this.mode];if(!this.context||!track)return;
  const at=this.context.currentTime,p=track.duck.gain,until=Math.max(at+Math.max(0,seconds),this.duckHold?.track===track?this.duckHold.until:0);
  this.hold(p,at);p.linearRampToValueAtTime(Math.max(0,Math.min(1,level)),at+.06);
  p.setValueAtTime(Math.max(0,Math.min(1,level)),until);p.linearRampToValueAtTime(1,until+.25);this.duckHold={track,until};
 }
 duck(){
  const track=this.tracks[this.mode];
  if(!this.context||!['combat','factoryAmbient','factory','sewerDesperate'].includes(this.mode)||!track||this.context.currentTime<this.transitionEnds)return;
  if(this.duckHold?.track===track&&this.context.currentTime<this.duckHold.until)return;
  // Ducking never writes to the gain used by the fade/gap/fade sequence.
  const p=track.duck.gain,at=this.context.currentTime;this.hold(p,at);
  p.linearRampToValueAtTime(.5,at+.018);p.linearRampToValueAtTime(1,at+.24);
 }
}
