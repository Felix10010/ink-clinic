// Movement Foley follows actual simulated monster displacement. These cues
// are deliberately absent from the water ambience and from the BGM preview.
const states=new WeakMap();
const clamp=(value,a=0,b=1)=>Math.max(a,Math.min(b,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const STEP='ink-sewer-footstep.wav',RUSH='ink-sewer-rush.wav',MURMUR='ink-sewer-monster-murmur-v3.wav';
export const SEWER_MOVEMENT_SOUNDS=Object.freeze({step:STEP,rush:RUSH,murmur:MURMUR});
export function sewerEnvironmentGain(world){return (world?.horde?.wave||0)>=6 ? .35 : 1;}
function murmurGap(state){state.voiceSerial++;return 8+(state.voiceSerial*1777%5001)/1000;}

function stopVoices(state){for(const voice of state.voices)voice.pause();state.voices.clear();}
function remember(state,e,now){
 let item=state.monsters.get(e);
 if(!item){const serial=++state.serial;item={x:e.x,y:e.y,at:now,travel:0,lastStep:now,period:.45+(serial*37%201)/1000,lastRush:-Infinity,running:false,charge:null};state.monsters.set(e,item);}
 return item;
}
function suspend(state,world){
 stopVoices(state);state.at=Number(world?.time)||0;state.wasAllowed=false;
 for(const e of world?.enemies||[]){const item=remember(state,e,state.at);item.x=e.x;item.y=e.y;item.at=state.at;item.travel=0;item.lastStep=state.at;item.running=false;item.charge=e.charge||null;}
}

export function syncSewerMovementAudio(audio,world,simulationActive){
 if(!audio||typeof audio.sample!=='function')return;
 let state=states.get(audio);const horde=world?.horde;
 if(!state||state.world!==world||state.owner!==horde){
  if(state)stopVoices(state);
  state={world,owner:horde,at:Number(world?.time)||0,monsters:new WeakMap(),serial:0,voiceSerial:0,nextMurmur:null,wasAllowed:false,lastStep:-Infinity,lastRush:-Infinity,voices:new Set()};states.set(audio,state);
 }
 const allowed=!!(audio.enabled&&simulationActive&&horde&&['wave','evac'].includes(horde.stage)&&!world.ended&&world.player?.hp>0&&!world.factory?.grabbed);
 if(!allowed){suspend(state,world);return;}
 const now=Number(world.time)||0,dt=now-state.at;state.at=now;
 // Hit stops, tab suspension and resumed/cutscene positions never accumulate
 // a delayed burst of fake footfalls. SimulationActive is supplied by app.
 if(!(dt>0)||dt>.2){suspend(state,world);return;}
 if(state.nextMurmur===null)state.nextMurmur=now+murmurGap(state);
 else if(!state.wasAllowed&&state.nextMurmur<=now)state.nextMurmur=now+3;
 state.wasAllowed=true;
 for(const voice of state.voices)if(voice.paused||voice.ended)state.voices.delete(voice);
 const steps=[],rushes=[],murmurs=[],environmentGain=sewerEnvironmentGain(world);
 for(const e of world.enemies||[]){
  const item=remember(state,e,now),moved=distance(e,item),elapsed=now-item.at;
  const speed=elapsed>0?moved/elapsed:0;
  item.x=e.x;item.y=e.y;item.at=now;
  const entering=e.hordeEntryUntil>now,charge=!!e.charge,d=distance(e,world.player);
  // A living creature may mutter while still. Calls do not imply fake movement
  // and do not come from corpses, airborne arrivals, recovery or charge poses.
  if(e.hp>0&&e.team==='enemy'&&e.tags?.includes('biological')&&d<360&&!entering&&!charge&&!(e.windup>0||e.recovery>0||e.hurtUntil>now||e.parryUntil>now||e.jumpHeight>1||e.status?.stun>0||e.status?.stagger>0))murmurs.push({e,d});
  const blocked=e.hp<=0||e.team!=='enemy'||!(e.hordeEnemy||e.tags?.includes('biological'))||entering||e.windup>0||e.hurtUntil>now||e.parryUntil>now||e.status?.stun>0||e.status?.stagger>0||(!charge&&(e.recovery>0||e.jumpHeight>1));
  if(blocked||moved>70||elapsed>.2){item.travel=0;item.running=false;item.charge=e.charge||null;continue;}
  const audible=d<570;
  const moving=speed>18&&moved>.08;
  if(!moving){item.travel=0;item.running=false;item.charge=e.charge||null;continue;}
  const fast=charge&&speed>85||e.role==='skitter'&&speed>58;
  const newCharge=charge&&item.charge!==e.charge;
  // Skitters have no special rush state: sound only the transition into an
  // actual nearby run, never a repeating ambience whoosh or a windup pose.
  if(audible&&d<330&&fast&&(newCharge||!item.running)&&now-item.lastRush>=1.6)rushes.push({e,item,d,speed});
  item.running=fast;item.charge=e.charge||null;
  // Actual lunges get a single pass sound, not repeated ground footfalls.
  if(charge){item.travel=0;continue;}
  item.travel=Math.min(80,item.travel+moved);
  if(audible&&item.travel>=13+(e.r||10)*.4&&now-item.lastStep>=item.period)steps.push({e,item,d,speed});
 }
 steps.sort((a,b)=>a.d-b.d);rushes.sort((a,b)=>a.d-b.d);
 if(rushes.length&&now-state.lastRush>=.48){
  const cue=rushes[0],near=clamp(1-cue.d/420),voice=audio.sample(RUSH,.96+clamp(cue.speed/440)*.10,.31*Math.pow(near,.8)*environmentGain,{voices:1,minGap:450});
  if(voice){state.voices.add(voice);state.lastRush=now;cue.item.lastRush=now;}
 }
 if(steps.length&&now-state.lastStep>=.15){
  const cue=steps[0],near=clamp(1-cue.d/570),rate=.93+(state.serial%5)*.035,voice=audio.sample(STEP,rate,.245*Math.pow(near,1.25)*environmentGain,{voices:3,minGap:135});
  if(voice){state.voices.add(voice);state.lastStep=now;cue.item.lastStep=now;cue.item.travel=0;}
 }
 if(now>=state.nextMurmur){
  murmurs.sort((a,b)=>a.d-b.d);
  const cue=murmurs[0];
  if(!cue){state.nextMurmur=now+3;return;}
  const near=clamp(1-cue.d/450),rate=.92+(state.voiceSerial%4)*.035,voice=audio.sample(MURMUR,rate,(.09+.12*near)*environmentGain,{voices:1,minGap:8000});
  // A blocked browser/pool retry never spins every animation frame.
  state.nextMurmur=now+(voice?murmurGap(state):2);
  if(voice)state.voices.add(voice);
 }
}
