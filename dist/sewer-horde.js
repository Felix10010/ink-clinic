import {configureEnemy} from './encounters.js';
import {canWalkThroughExit} from './room-exit.js';

export const SEWER_HORDE_CONFIG=Object.freeze({
 maxWaves:8,waveCounts:[10,14,18,23,29,36,44],introDuration:3.2,
 crackEnd:.7,fallEnd:1.55,flareAt:2.2,intermission:2.2,
 ceilingDropDuration:.82,pipeEntryDuration:.72,evacRadius:65,evacHold:5,
 extractionDuration:4.8,aircraftBoardAt:1.4,aircraftDepartAt:2.2,
});
export const SEWER_PIPES=Object.freeze([
 {id:'left-north',x:100,y:300,side:1},{id:'left-south',x:100,y:650,side:1},
 {id:'right-north',x:1100,y:300,side:-1},{id:'right-south',x:1100,y:650,side:-1},
]);
export const SEWER_RUBBLE=Object.freeze([
 {x:220,y:230,w:110,h:40,z:30,variant:0},{x:840,y:225,w:115,h:45,z:34,variant:1},
 {x:300,y:575,w:95,h:40,z:30,variant:2},{x:825,y:565,w:105,h:50,z:37,variant:3},
 {x:460,y:735,w:110,h:35,z:28,variant:0},{x:155,y:430,w:70,h:55,z:35,variant:1},
 {x:1030,y:435,w:60,h:60,z:35,variant:2},
]);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
const point=(x,y)=>({x,y});
export function isSewerHordeRoom(room){return room?.theme==='biological'&&room.kind==='boss'&&room.sewerHorde===true;}
export function hordeCinematicLocked(w){return !!w?.horde&&['intro','extract','complete'].includes(w.horde.stage);}
export function hordeEnemyEntering(e,time){return !!e?.hordeEntry&&e.hordeEntryUntil>time;}
export function hordeEnemyAirborne(e,time){return hordeEnemyEntering(e,time)&&e.hordeEntry.source==='ceiling'&&e.jumpHeight>45;}
export function setupSewerHorde(w,{entrySource=null}={}){
 const c=SEWER_HORDE_CONFIG;
 w.factory=null;w.enemies=[];w.chest=null;w.reward=null;
 w.props=SEWER_RUBBLE.map((p,i)=>({...p,id:'sewer-rubble-'+i,sewerRubble:true}));
 // The source-room collapse is projected from entrySource separately. In the
 // sewer, keep the landing position fixed and animate the vertical fall only.
 w.player.x=600;w.player.y=470;w.player.moving=false;w.player.invuln=Math.max(w.player.invuln,.2);
 w.horde={stage:'intro',timer:0,elapsed:0,wave:0,maxWaves:c.maxWaves,waveTotal:0,
  spawnRemaining:0,spawnClock:0,spawnSerial:0,pipeSerial:0,liveCount:0,entrySource,
  flare:{x:600,y:470,radius:c.evacRadius,lit:false,litAt:null},
  evacHold:0,evacHoldRequired:c.evacHold,pipes:SEWER_PIPES.map(p=>({...p,active:false,lastSpawnAt:-Infinity})),
  arrival:{duration:c.introDuration,phase:'crack',progress:0,fallProgress:0},
  extraction:null,ceilingDrops:[],waveStartedAt:null,nextWave:1};
 w.event('sewer-collapse');
 return w.horde;
}
function enterStage(h,stage){h.stage=stage;h.timer=0;}
function updateIntro(w,h){
 const c=SEWER_HORDE_CONFIG,t=h.timer,a=h.arrival;
 a.progress=clamp(t/c.introDuration);a.fallProgress=clamp((t-c.crackEnd)/(c.fallEnd-c.crackEnd));
 a.phase=t<c.crackEnd?'crack':t<c.fallEnd?'fall':'flare';
 w.player.x=h.flare.x;w.player.y=h.flare.y;
 w.player.hordeFallProgress=a.fallProgress;
 if(!h.flare.lit&&t>=c.flareAt){h.flare.lit=true;h.flare.litAt=w.time;w.event('sewer-flare');}
 if(t<c.introDuration)return;
 w.player.x=h.flare.x;w.player.y=h.flare.y;w.player.hordeFallProgress=undefined;
 enterStage(h,'intermission');
}
function beginWave(w,h){
 const c=SEWER_HORDE_CONFIG;
 h.wave++;h.nextWave=Math.min(c.maxWaves,h.wave+1);h.waveStartedAt=w.time;
 h.waveTotal=h.wave<c.maxWaves?c.waveCounts[h.wave-1]:Infinity;
 h.spawnRemaining=h.waveTotal;h.spawnClock=.35;h.evacHold=0;
 for(const pipe of h.pipes)pipe.active=h.wave>=6;
 enterStage(h,h.wave===c.maxWaves?'evac':'wave');
 w.event('horde-wave',{wave:h.wave,maxWaves:c.maxWaves,infinite:h.wave===c.maxWaves});
}
function liveEnemies(w){return w.enemies.filter(e=>e.hp>0&&e.team==='enemy');}
function roleFor(w,h){
 const pools=[['stalker','skitter','stalker'],['stalker','skitter','leaper','spitter'],
  ['stalker','skitter','leaper','spitter','gardener'],['stalker','leaper','burstpod','spitter','skitter'],
  ['stalker','skitter','leaper','burstpod','charger','spitter']];
 const pool=pools[Math.min(pools.length-1,h.wave-1)];
 return pool[Math.min(pool.length-1,Math.floor(w.rng()*pool.length))];
}
function landingPoint(w,h){
 const cells=[point(250,225),point(390,230),point(570,225),point(740,225),point(950,235),
  point(250,350),point(425,325),point(775,330),point(975,370),point(245,680),
  point(420,655),point(640,690),point(780,690),point(975,730)];
 const start=Math.floor(w.rng()*cells.length);
 for(let i=0;i<cells.length;i++){
  const p=cells[(start+i)%cells.length],candidate={x:p.x+(w.rng()-.5)*30,y:p.y+(w.rng()-.5)*24};
  if(!w.obstacle(candidate.x,candidate.y,17)&&Math.hypot(candidate.x-w.player.x,candidate.y-w.player.y)>100&&
   !w.enemies.some(e=>e.hp>0&&Math.hypot(e.x-candidate.x,e.y-candidate.y)<26))return candidate;
 }
 // A fixed open landing lane is preferable to spawning inside a wall.
 return {x:h.spawnSerial%2?520:680,y:250};
}
function spawnHordeEnemy(w,h){
 const c=SEWER_HORDE_CONFIG,serial=++h.spawnSerial;
 const fromPipe=h.wave>=6&&(h.wave===8?serial%3!==0:serial%2===0);
 const pipe=fromPipe?h.pipes[h.pipeSerial++%h.pipes.length]:null;
 const to=pipe?{x:pipe.x+pipe.side*96,y:pipe.y}:landingPoint(w,h);
 const from=pipe?{x:pipe.x+pipe.side*12,y:pipe.y}:to;
 const n=w.enemies.length;w.spawn('chaser',1);const e=w.enemies[n];if(!e)return false;
 // The guardian uses its own wave counts and monster mix, without route HP inflation.
 configureEnemy(e,roleFor(w,h),{...w.room,sewerHorde:true});
 const duration=pipe?c.pipeEntryDuration:c.ceilingDropDuration;
 Object.assign(e,{x:from.x,y:from.y,hordeEnemy:true,hordeWave:h.wave,face:pipe?pipe.side>0?0:Math.PI:Math.PI/2,
  hordeEntry:{source:pipe?'pipe':'ceiling',pipeId:pipe?.id,startedAt:w.time,duration,from:{...from},to:{...to},progress:0},
  hordeEntryUntil:w.time+duration,jumpHeight:pipe?0:150,cd:duration+.45,
  animIntent:'rush',animStarted:w.time,animDuration:duration,animUntil:w.time+duration});
 if(pipe)pipe.lastSpawnAt=w.time;
 return true;
}
function updateArrivals(w,h){
 h.ceilingDrops=[];
 for(const e of w.enemies){
  if(!e.hordeEntry||e.hp<=0)continue;
  const a=e.hordeEntry;if(a.landed)continue;const p=clamp((w.time-a.startedAt)/a.duration);a.progress=p;
  if(a.source==='pipe'){
   e.x=mix(a.from.x,a.to.x,ease(p));e.y=mix(a.from.y,a.to.y,p);e.moving=p<1;e.jumpHeight=0;
  }else{
   e.x=a.to.x;e.y=a.to.y;e.jumpHeight=(1-p*p)*150;e.moving=false;
   if(p<1)h.ceilingDrops.push({x:e.x,y:e.y,height:e.jumpHeight,progress:p,source:e});
  }
  if(p<1)continue;
  if(!a.landed){
   a.landed=true;e.hordeEntryUntil=0;e.jumpHeight=0;e.nav=null;
   e.animIntent='recover';e.animStarted=w.time;e.animDuration=.22;e.animUntil=w.time+.22;e.recovery=.22;e.recoveryDuration=.22;
   if(a.source==='ceiling'){w.event('horde-land',{x:e.x,y:e.y});w.particle?.(e.x,e.y,'#888176',5);}
  }
 }
}
function beginExtraction(w,h){
 enterStage(h,'extract');h.evacHold=SEWER_HORDE_CONFIG.evacHold;
 h.extraction={duration:SEWER_HORDE_CONFIG.extractionDuration,progress:0,phase:'approach',aircraft:{x:1280,y:60},boarded:false};
 w.player.x=h.flare.x;w.player.y=h.flare.y;w.player.moving=false;
 w.cancelAttack?.();w.cancelCharge?.();w.bullets=[];w.pendingHits=[];w.telegraphs=[];
 w.event('evac-aircraft');
}
function updateExtraction(w,h){
 const c=SEWER_HORDE_CONFIG,t=h.timer,e=h.extraction;
 e.progress=clamp(t/c.extractionDuration);
 if(t<c.aircraftBoardAt){
  e.phase='approach';const p=ease(t/c.aircraftBoardAt);e.aircraft={x:mix(1280,h.flare.x,p),y:mix(60,h.flare.y-36,p)};
 }else if(t<c.aircraftDepartAt){
  e.phase='board';const p=ease((t-c.aircraftBoardAt)/(c.aircraftDepartAt-c.aircraftBoardAt));
  e.aircraft={x:h.flare.x,y:h.flare.y-36};w.player.x=h.flare.x;w.player.y=mix(h.flare.y,h.flare.y-36,p);e.boarded=p>=.65;
 }else{
  e.phase='depart';e.boarded=true;const p=ease((t-c.aircraftDepartAt)/(c.extractionDuration-c.aircraftDepartAt));
  e.aircraft={x:mix(h.flare.x,1280,p),y:mix(h.flare.y-36,-130,p)};w.player.x=e.aircraft.x;w.player.y=e.aircraft.y;
 }
 if(t<c.extractionDuration)return;
 enterStage(h,'complete');h.completed=true;w.ended=true;w.event('evac-complete');w.event('win');
}
export function tickSewerHorde(w,dt){
 const h=w.horde;if(!h||w.ended)return;
 dt=Math.max(0,Math.min(.1,Number(dt)||0));h.timer+=dt;h.elapsed+=dt;
 if(h.stage==='intro'){updateIntro(w,h);return;}
 if(h.stage==='extract'){updateExtraction(w,h);return;}
 if(h.stage==='complete')return;
 updateArrivals(w,h);h.liveCount=liveEnemies(w).length;
 if(h.stage==='intermission'){if(h.timer>=SEWER_HORDE_CONFIG.intermission)beginWave(w,h);return;}
 if(h.stage!=='wave'&&h.stage!=='evac')return;
 const cap=h.wave<5?24:h.wave<7?32:40;
 h.spawnClock-=dt;
 if(h.spawnClock<=0&&h.spawnRemaining>0&&h.liveCount<cap){
  if(spawnHordeEnemy(w,h)){if(Number.isFinite(h.spawnRemaining))h.spawnRemaining--;h.liveCount++;}
  h.spawnClock=h.stage==='evac'?.30:Math.max(.34,.68-h.wave*.045);
 }
 if(h.stage==='evac'){
  const inside=Math.hypot(w.player.x-h.flare.x,w.player.y-h.flare.y)<=h.flare.radius;
  h.evacHold=inside?Math.min(SEWER_HORDE_CONFIG.evacHold,h.evacHold+dt):0;
  if(h.evacHold>=SEWER_HORDE_CONFIG.evacHold)beginExtraction(w,h);
 }else if(h.spawnRemaining===0&&liveEnemies(w).length===0)enterStage(h,'intermission');
}
export function tryEnterSewerHorde(w){
 if(w.horde||!canWalkThroughExit(w)||!isSewerHordeRoom(w.route?.[w.roomIndex+1]))return false;
 return w.nextRoom();
}
