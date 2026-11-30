import {MusicDirector} from './music.js';
import {playFactorySound,syncFactoryEntry} from './factory-audio.js';
import {playHordeSound,syncHordeAudio} from './sewer-horde-audio.js';
import {syncSewerMovementAudio} from './sewer-movement-audio.js';
export const AUDIO_FILES={
 pickup:'metalClick.ogg',spit:'slime_000.ogg',scavenge:'metalClick.ogg',enemyGun:'ink-enemy-shot.wav',enemySpit:'ink-enemy-spit.wav',spin:'ink-saw-loop.wav',
 sword:'ink-sword-swing-1-v2.wav',sword2:'ink-sword-swing-2-v2.wav',swordHeavy:'ink-sword-swing-3-v2.wav',
 hammer:'ink-hammer-impact-v2.wav',hammerHeavy:'ink-hammer-heavy-v2.wav',hammerFull:'ink-hammer-full-v2.wav',throw:'ink-throw-release-v2.wav',catch:'ink-throw-catch-v2.wav',
 gun:'ink-gun-needle-v2.wav',gunRail:'ink-gun-rail-v2.wav',gunCinder:'ink-gun-cinder-v2.wav',gunGhost:'ink-gun-ghost-v2.wav','rocket-launch':'ink-rocket-launch.wav','rocket-impact':'ink-rocket-impact.wav',
 clash:'ink-impact-metal-1.wav',foresight:'ink-sword-swing-2-v2.wav',physical:'ink-impact-metal-1.wav',fire:'ink-impact-body-1.wav',electric:'ink-impact-electric.wav',hack:'ink-impact-protocol.wav',hurt:'ink-player-hurt.wav',critical:'ink-impact-critical.wav',
 reload:'metalLatch.ogg',reloadDone:'metalClick.ogg',charge:'ink-hammer-charge-v2.wav',build:'slime_000.ogg',dash:'thrusterFire_000.ogg',
};
export const IMPACT_SOUNDS={flesh:['ink-impact-flesh-1.wav','ink-impact-flesh-2.wav','ink-impact-flesh-3.wav'],metal:['ink-impact-metal-1.wav','ink-impact-metal-2.wav','ink-impact-metal-3.wav'],body:['ink-impact-body-1.wav','ink-impact-body-2.wav']};
const GUN_SOUND={needle:{file:AUDIO_FILES.gun,level:.36},rail:{file:AUDIO_FILES.gunRail,level:.45},cinder:{file:AUDIO_FILES.gunCinder,level:.39},ghost:{file:AUDIO_FILES.gunGhost,level:.37}};
export class WeaponAudio{
 constructor(){this.enabled=false;this.music=new MusicDirector();this.pool=new Map();this.last=new Map();this.volume=.3;this.sawBuffer=null;this.sawPromise=null;this.sawSource=null;this.sawGain=null;this.sawFilter=null;this.sawOn=false;this.sawWanted=false;this.sawStopTimer=null;this.sawRetryAt=0;}
 unlock(){this.enabled=true;this.music.unlock();this.prepareSaw();}
 toggleMusic(){return this.music.toggle();}
 sample(file,rate=1,volume=1,{voices=3,minGap=65}={}){if(!this.enabled)return;const now=performance.now();if(now-(this.last.get(file)??-1000)<minGap)return;let pool=this.pool.get(file);if(!pool){pool=Array.from({length:voices},()=>new Audio('assets/audio/'+file));this.pool.set(file,pool)}const a=pool.find(a=>a.paused||a.ended);if(!a)return;this.last.set(file,now);a.currentTime=0;a.volume=Math.max(0,Math.min(1,this.volume*volume));a.playbackRate=rate;a.play().catch(()=>{});return a;}
 playImpact(weapon,payload){
  const now=performance.now(),impact=payload?.lastImpact||payload||{},critical=!!impact.critical;
  // Critical is sent before the ordinary hit by existing combat callers. One
  // impact is enough; avoid doubling it with a second sound in the same frame.
  if(now-(this.lastCriticalImpact??-1000)<55)return;
  if(!critical&&now-(this.lastImpactAt??-1000)<45)return;
  const tags=impact.tags||[],material=impact.material||(tags.includes('machine')?'metal':tags.includes('biological')?'flesh':this.soundWorld?.factory?'metal':'body');
  const choices=IMPACT_SOUNDS[material]||IMPACT_SOUNDS.body;
  this.lastImpactAt=now;
  if(critical){this.lastCriticalImpact=now;this.sample(AUDIO_FILES.critical,.97+Math.random()*.05,.78,{voices:2,minGap:65});return;}
  const file=choices[Math.floor(Math.random()*choices.length)];
  this.sample(file,.965+Math.random()*.07,material==='metal'?.59:.61,{voices:3,minGap:55});
 }
 play(event,weapon,payload){
  if(event==='npc-short-circuit'){this.sample('ink-impact-electric.wav',.82,.66,{voices:1,minGap:140});return;}
  if(playHordeSound(this,event)||playFactorySound(this,event))return;
  if(event==='spin')return;
  if(['hit','critical','hurt','sword','hammer','gun','clash','foresight'].includes(event))this.music.duck();
  if(event==='critical'){this.playImpact(weapon,{...(payload?.lastImpact||payload||{}),critical:true});return;}
  if(event==='hit'){this.playImpact(weapon,payload);return;}
  if(event==='clash'){this.sample(AUDIO_FILES.clash,.84,.91,{voices:2,minGap:85});this.sample('ink-impact-metal-3.wav',1.07,.26,{voices:2,minGap:85});return;}
  if(event==='foresight'){this.sample(AUDIO_FILES.foresight,1.18,.87,{voices:2,minGap:85});this.sample('ink-impact-electric.wav',1.15,.15,{voices:1,minGap:110});return;}
  if(event==='sword'){const step=payload?.comboStep||1,file=step===3?AUDIO_FILES.swordHeavy:step===2?AUDIO_FILES.sword2:AUDIO_FILES.sword;this.sample(file,.98+Math.random()*.04,step===3?.83:.61,{voices:2,minGap:65});return;}
  if(event==='sword-impact'){if(payload?.heavy)this.sample('ink-impact-metal-2.wav',.88,.20,{voices:2,minGap:90});return;}
  if(event==='hammer'){const raw=typeof payload==='number'?payload:payload?.q??payload?.charge??0,q=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0,file=q>=.78?AUDIO_FILES.hammerFull:q>=.35?AUDIO_FILES.hammerHeavy:AUDIO_FILES.hammer;this.sample(file,.99-q*.055+(Math.random()-.5)*.025,.80+q*.18,{voices:2,minGap:85});return;}
  if(event==='throw'){this.sample(AUDIO_FILES.throw,.97+Math.random()*.06,payload?.offhand ? .42 : .56,{voices:2,minGap:90});return;}
  if(event==='catch'){this.sample(AUDIO_FILES.catch,.97+Math.random()*.05,.46,{voices:2,minGap:90});return;}
  if(event==='rocket-launch'||event==='gun'&&(weapon?.magazine==='rocket'||weapon?.stats?.ammoType==='rocket'||weapon?.stats?.projectileKind==='rocket'||payload?.projectileKind==='rocket')){this.sample(AUDIO_FILES['rocket-launch'],1,.69,{voices:2,minGap:100});return;}
  if(event==='rocket-impact'){this.sample(AUDIO_FILES['rocket-impact'],.98+Math.random()*.03,.80,{voices:2,minGap:120});return;}
  if(event==='gun'){const sound=GUN_SOUND[weapon?.body||weapon?.handle]||GUN_SOUND.needle;this.sample(sound.file,.985+Math.random()*.03,sound.level,{voices:2,minGap:70});return;}
  if(event==='enemyGun'){this.sample(AUDIO_FILES.enemyGun,.96+Math.random()*.08,.45);return;}
  if(event==='enemySpit'){this.sample(AUDIO_FILES.enemySpit,.97+Math.random()*.06,.4);return;}
  if(AUDIO_FILES[event])this.sample(AUDIO_FILES[event],1,event==='charge'?.35:event==='hurt'?.68:1);
 }
 prepareSaw(){const ctx=this.music.context;if(!ctx||this.sawBuffer||this.sawPromise||performance.now()<this.sawRetryAt)return;this.sawPromise=fetch('assets/audio/'+AUDIO_FILES.spin).then(response=>{if(!response.ok)throw Error('Saw sound unavailable');return response.arrayBuffer();}).then(data=>ctx.decodeAudioData(data)).then(buffer=>{this.sawBuffer=buffer;}).catch(()=>{this.sawRetryAt=performance.now()+5000;}).finally(()=>{this.sawPromise=null;});}
 rampSound(param,target,duration){const ctx=this.music.context,at=ctx.currentTime;if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(at);else{const value=param.value;param.cancelScheduledValues(at);param.setValueAtTime(value,at);}param.linearRampToValueAtTime(target,at+duration);}
 startSaw(){const ctx=this.music.context;if(!ctx||!this.sawBuffer||!this.enabled)return;clearTimeout(this.sawStopTimer);this.sawStopTimer=null;if(!this.sawSource){const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=this.sawBuffer;source.loop=true;source.loopEnd=this.sawBuffer.duration;source.playbackRate.value=.84;filter.type='lowpass';filter.frequency.value=1550;filter.Q.value=.45;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);this.sawSource=source;this.sawFilter=filter;this.sawGain=gain;source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();if(this.sawSource===source){this.sawSource=null;this.sawFilter=null;this.sawGain=null;}};source.start();}this.sawOn=true;this.rampSound(this.sawSource.playbackRate,1,.18);this.rampSound(this.sawGain.gain,this.volume*.29,.11);}
 stopSaw(){this.sawOn=false;if(!this.sawSource)return;this.rampSound(this.sawGain.gain,0,.18);this.rampSound(this.sawSource.playbackRate,.80,.18);clearTimeout(this.sawStopTimer);const source=this.sawSource;this.sawStopTimer=setTimeout(()=>{this.sawStopTimer=null;if(!this.sawWanted&&this.sawSource===source){try{source.stop();}catch{}}},220);}
 updateWorld(world,active,dt,simulationActive=active){this.soundWorld=world;this.music.setEncounter(world);syncFactoryEntry(this,world);syncHordeAudio(this,world,simulationActive);syncSewerMovementAudio(this,world,simulationActive);this.sawWanted=!!(this.enabled&&active&&world&&!world.ended&&world.player.hp>0&&world.weapon.type==='spin'&&world.input.attack&&world.player.attack>0);if(this.sawWanted){this.prepareSaw();if(!this.sawOn||!this.sawSource)this.startSaw();}else if(this.sawOn)this.stopSaw();}
}
