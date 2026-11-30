import {recordElementImpact} from './element-fx.js';
import {getFactoryGait,getFactoryRigPose} from './factory-rig.js';
import {closestFactoryPart} from './factory-targets.js';
import {factoryPartLayout} from './factory-boss-art.js';
import {factoryScrapWalls} from './factory-scrap-walls.js';
export const FACTORY_SEALED_BOSS_Y=75;
export function syncFactoryParts(w){const f=w.factory;if(!f)return;const layout=factoryPartLayout(f.boss,f,w.time);for(const p of f.parts)Object.assign(p,layout[p.id]);}
export function tickFactory(w,dt){const b=w.factory?.boss,x=b?.x,y=b?.y;try{finishFactoryMissiles(w);tickFactoryWrecks(w,dt);if(b)b.walkingThisTick=false;return tickFactoryStep(w,dt);}finally{if(b)b.moving=!b.prone&&Math.hypot(b.x-x,b.y-y)>.001;if(b?.moveIntent&&!b.walkingThisTick){b.gaitStoppedAt=w.time;b.gaitStoppedElapsed=w.time-b.gaitStartedAt;b.moveIntent=false;}syncFactoryParts(w);}}
import {configureEnemy,ROLES} from './encounters.js';
import {initEnemy,applyEffect} from './model.js';
import {weaponDamage,applyPlayerDamage} from './combat.js';
import {scatterLoot} from './loot-art.js';
export function tickFactoryProduction(w,dt){
 const f=w.factory,c=FACTORY_CONFIG;if(!f)return;
 // The former assembly transport is retired. Keep the export for existing callers.
 f.productionJobs=[];
 for(const e of w.enemies){if(!e.factoryEmergingUntil||e.hp<=0)continue;const from=e.factoryEmergingFrom,to=e.factoryEmergingTo,progress=Math.max(0,Math.min(1,(w.time-e.factoryEmergingStarted)/c.barracksDeployDuration));e.x=from.x+(to.x-from.x)*progress;e.y=from.y+(to.y-from.y)*progress;e.face=Math.PI/2;e.moving=progress<1;e.animUntil=0;if(progress>=1){e.factoryEmergingUntil=0;e.nav=null;}}
 if(f.stage!=='sealed'||f.productionHalted||f.generators.every(g=>g.hp<=0))return;
 const countLive=()=>w.enemies.filter(e=>e.hp>0&&e.team==='enemy'&&!e.factoryBoss&&!e.factoryPart&&!e.factoryGenerator).length;
 for(const station of f.barracks||f.generators){
  if(station.hp<=0){station.doorPhase='destroyed';station.doorProgress=0;continue;}
  station.spawnTimer=Math.max(0,station.spawnTimer-dt);
  if(station.doorPhase==='closed'){
   station.doorProgress=0;
   if(station.spawnTimer>0||countLive()>=c.productionCap)continue;
   station.doorPhase='opening';station.doorElapsed=0;station.spawnTimer=c.spawnInterval;station.cycleSpawned=false;w.event('factory-door');
  }
  station.doorElapsed+=dt;
  if(station.doorPhase==='opening'){
   station.doorProgress=Math.min(1,station.doorElapsed/c.barracksDoorOpen);
   if(station.doorProgress<1)continue;
   station.doorPhase='open';station.doorElapsed=0;
  }
  if(station.doorPhase==='open'){
   station.doorProgress=1;
   if(!station.cycleSpawned){station.cycleSpawned=true;if(countLive()<c.productionCap)deployFactoryRobot(w,station);}
   if(station.doorElapsed<c.barracksDoorHold)continue;
   station.doorPhase='closing';station.doorElapsed=0;w.event('factory-door');
  }
  if(station.doorPhase==='closing'){
   station.doorProgress=Math.max(0,1-station.doorElapsed/c.barracksDoorClose);
   if(station.doorProgress===0){station.doorPhase='closed';station.doorElapsed=0;}
  }
 }
}
function deployFactoryRobot(w,station){
 const n=w.enemies.length;w.spawn('chaser',1);const e=w.enemies[n];if(!e)return false;
 configureEnemy(e,'gunner',w.room);const serial=++w.factory.productionSerial;
 if(serial%2===0)Object.assign(e,{role:'factory-melee',roleName:'兵站近卫',speed:42,baseSpeed:42});
 const from={x:station.x,y:station.y+18},to={x:station.x,y:station.y+68};
 Object.assign(e,{x:from.x,y:from.y,face:Math.PI/2,elite:false,factoryManufactured:true,factoryBarracksId:station.id,factoryEmergingStarted:w.time,factoryEmergingUntil:w.time+FACTORY_CONFIG.barracksDeployDuration,factoryEmergingFrom:from,factoryEmergingTo:to,moving:true,cd:FACTORY_CONFIG.barracksDeployDuration+.4});
 station.spawnCount++;station.lastSpawnAt=w.time;w.event('factory-deploy');return true;
}
export const FACTORY_CONFIG={totalHp:6000,partHp:1800,generatorHp:Math.round(ROLES.bulwark.hp*1.4),wallDamage:90,turretDamage:14,spawnInterval:6,barracksDoorOpen:.35,barracksDoorHold:1.35,barracksDoorClose:.35,barracksDeployDuration:.85,breachDuration:4.2,breachWalkStart:2.4,breachWalkEnd:3.3,thrusterAttackSlow:1.35,breakStun:.48,breakCoverDuration:.32,breakRevealDelay:.40,breakBurstDuration:.70,sweepWindup:1.4,sweepRecovery:.35,deathDuration:3.2,deathExplosionEnd:1.2,deathWhiteStart:1.1,deathBodySwap:2.1,grabBreakDamage:150,grabRadius:48,grabWindup:1.2,grabHoldDuration:.45,grabThrowDuration:.35,grabDamage:35,grabThrowDistance:160,grabLift:24,grabArcHeight:48,boostDuration:.65,dashSpeed:260,productionCap:10};
const offsets={torso:[0,-20,43],chain:[-95,-10,27],hand:[92,-8,30],leftLeg:[-38,85,30],rightLeg:[38,85,30],thrusters:[0,-120,28]};
// Snapshot the exact animated attachment before its live rig slot is removed.
export function detachFactoryPart(w,p,snapshot){
 const f=w.factory;if(!f||f.wrecks.some(r=>r.part===p.id))return null;
 const posed=snapshot||factoryPartLayout(f.boss,f,w.time)[p.id]||p,index=f.parts.indexOf(p),pose={x:posed.x,y:posed.y,angle:posed.angle||0};
 if(posed.socket)pose.socket={...posed.socket};
 if(posed.pieces)pose.pieces=posed.pieces.map(piece=>({...piece}));
 p.brokenAt=w.time;p.breakStartedAt=w.time;p.breakHideAt=w.time+FACTORY_CONFIG.breakCoverDuration;p.revealAt=w.time+FACTORY_CONFIG.breakRevealDelay;p.breakEndAt=w.time+FACTORY_CONFIG.breakBurstDuration;p.detachedPose=pose;p.breakSocket=pose.socket?{...pose.socket}:{...pose};
 releaseFactoryGrab(w);cancelFactoryAttack(f,w.time);f.boss.stunnedUntil=Math.max(f.boss.stunnedUntil||0,w.time+FACTORY_CONFIG.breakStun);f.boss.breakStaggerStarted=w.time;f.boss.breakStaggerUntil=f.boss.stunnedUntil;w.pendingHits=w.pendingHits.filter(hit=>hit.owner!==f.boss);for(const warning of w.telegraphs)if(warning.owner===f.boss&&warning.melee!==false)warning.cancelled=true;
 const height=clamp(f.boss.y+155-pose.y,22,140),side=pose.x<f.boss.x?-1:1;
 const wreck={part:p.id,x:pose.x,y:pose.y+height,z:height,angle:pose.angle,pose,brokenAt:w.time,hiddenUntil:p.breakHideAt,releaseAt:p.breakHideAt,releaseDelay:FACTORY_CONFIG.breakCoverDuration,released:false,age:0,vx:side*(34+index*5),vy:16+index%3*5,vz:26,spin:side*(1.7+index*.08),bounces:0,settled:false,scavenged:false};
 f.wrecks.push(wreck);return wreck;
}
export function tickFactoryWrecks(w,dt){
 const wrecks=w.factory?.wrecks;if(!wrecks)return;
 let remaining=clamp(Number(dt)||0,0,10);
 while(remaining>1e-8){const step=Math.min(.04,remaining);remaining-=step;
  for(const r of wrecks){
   const previousAge=r.age||0;r.age=previousAge+step;const waiting=Math.max(0,(r.releaseDelay||0)-previousAge),activeStep=Math.max(0,step-waiting);if(activeStep<=0)continue;r.released=true;if(r.settled)continue;
   // Compatibility with saves or old fixtures that only stored a stationary wreck.
   if(!Number.isFinite(r.z)){Object.assign(r,{z:0,vx:0,vy:0,vz:0,spin:0,settled:true});continue;}
   r.x=clamp(r.x+r.vx*activeStep,65,1135);r.y=clamp(r.y+r.vy*activeStep,165,815);r.z+=r.vz*activeStep;r.vz-=300*activeStep;r.angle+=r.spin*activeStep;
   r.vx*=Math.exp(-activeStep*1.4);r.vy*=Math.exp(-activeStep*1.4);r.spin*=Math.exp(-activeStep*.8);
   if(r.z>0)continue;
   r.z=0;r.bounces++;
   if(r.bounces===1){r.landedAt=w.time;w.particle?.(r.x,r.y,'#8c8172',7);}
   if(Math.abs(r.vz)>35&&r.bounces<3){r.vz=-r.vz*.22;r.vx*=.45;r.vy*=.45;r.spin*=.45;}
   else Object.assign(r,{vx:0,vy:0,vz:0,spin:0,settled:true});
  }
 }
}
function statusSpeed(b){return Math.max(0,Math.min(1,Number.isFinite(b.speed)&&b.baseSpeed>0?b.speed/b.baseSpeed:1));}
function statusDamage(b){return b.damageMultiplier??1;}
function target(id,x,y,hp,r){return initEnemy({id,type:'chaser',role:id,x,y,hp,maxHp:hp,r,speed:0,baseSpeed:0,customAI:true,cd:0,trapCooldown:0,actorKind:'machine'},['machine']);}
export function setupFactory(w){const boss=w.enemies.find(e=>e.boss);if(!boss)return;Object.assign(boss,{factoryBoss:true,hp:FACTORY_CONFIG.totalHp,maxHp:FACTORY_CONFIG.totalHp,x:600,y:FACTORY_SEALED_BOSS_Y,r:42,phase:1,stunnedUntil:0});const parts=Object.entries(offsets).map(([id,[dx,dy,r]])=>Object.assign(target(id,boss.x+dx,boss.y+dy,FACTORY_CONFIG.partHp,r),{factoryPart:id,factoryOwner:boss,dx,dy,destroyed:false}));const generators=[[190,230],[1010,230],[190,700],[1010,700]].map(([x,y],i)=>Object.assign(target('barracks-'+i,x,y,FACTORY_CONFIG.generatorHp,58),{factoryGenerator:true,factoryBarracks:true,doorPhase:'closed',doorProgress:0,doorElapsed:0,spawnTimer:1.5+i*1.5,spawnCount:0,cycleSpawned:false,destroyedAt:null}));w.factory={stage:'sealed',timer:0,boss,parts,generators,barracks:generators,wrecks:[],gate:{x:600,y:140,open:true},sealedSequence:0,sweepCombo:0,sweepRecovery:0,grabbed:null,productionJobs:[],productionSerial:0,cd:{missile:2,chain:1,slam:3,grab:5,dash:6},pending:null};w.enemies=[boss,...parts,...generators];w.props=[...factoryScrapWalls(),...generators.map(g=>({x:g.x-39,y:g.y-12,w:78,h:42,z:70,factoryBarracksBlock:true,stationId:g.id}))];syncFactoryParts(w);}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function clearLanding(w,center,angle){
 const radius=8,free=p=>!w.obstacle(p.x,p.y,radius),clamped=p=>({x:clamp(p.x,70,1130),y:clamp(p.y,175,815)});
 for(const distance of [FACTORY_CONFIG.grabThrowDistance,130,100,65])for(const turn of [0,.35,-.35,.7,-.7,1.2,-1.2,Math.PI]){const p=clamped({x:center.x+Math.cos(angle+turn)*distance,y:center.y+Math.sin(angle+turn)*distance});if(free(p))return p;}
 const fallback=clamped(center);if(free(fallback))return fallback;
 for(let y=190;y<=800;y+=25)for(let x=80;x<=1120;x+=25){const p={x,y};if(free(p))return p;}
 return fallback;
}
export function releaseFactoryGrab(w){
 const f=w.factory,g=f?.grabbed;if(!g)return false;f.grabbed=null;
 const point=g.phase==='throw'?g.to:g.origin,landing=!w.obstacle(point.x,point.y,8)?point:clearLanding(w,point,g.angle);
 Object.assign(w.player,{x:landing.x,y:landing.y,moving:false});w.player.invuln=Math.max(w.player.invuln,.55);w.input.x=w.input.y=0;w.input.attack=false;return true;
}
function beginFactoryGrab(w,t){
 const f=w.factory,b=f.boss,p=w.player;if(f.stage!=='combat'||p.invuln>0||b.parryUntil>w.time||f.parts.find(part=>part.id==='hand')?.destroyed)return;
 const angle=Math.atan2(p.y-b.y,p.x-b.x);
 f.grabbed={phase:'hold',elapsed:0,origin:{x:p.x,y:p.y},angle,damage:t.damage};
 w.pendingHits=[];w.cancelAttack?.();w.cancelCharge?.();w.input.x=w.input.y=0;w.input.attack=false;p.invuln=Math.max(p.invuln,.1);p.moving=false;
 pose(w,'grab',FACTORY_CONFIG.grabHoldDuration+FACTORY_CONFIG.grabThrowDuration);
 const hand=factoryPartLayout(b,f,w.time).hand;p.x=hand.x;p.y=hand.y-FACTORY_CONFIG.grabLift;
}
function tickFactoryGrab(w,dt){
 const f=w.factory,b=f.boss,g=f.grabbed,p=w.player;if(!g)return;
 if(f.stage!=='combat'||b.hp<=0||b.parryUntil>w.time||b.stunnedUntil>w.time||f.parts.find(part=>part.id==='hand')?.destroyed){releaseFactoryGrab(w);return;}
 w.input.x=w.input.y=0;w.input.attack=false;p.moving=false;p.invuln=Math.max(p.invuln,dt+.1);g.elapsed+=dt;
 if(g.phase==='hold'){
  const hand=factoryPartLayout(b,f,w.time).hand;p.x=hand.x;p.y=hand.y-FACTORY_CONFIG.grabLift;
  if(g.elapsed<FACTORY_CONFIG.grabHoldDuration)return;
  g.elapsed-=FACTORY_CONFIG.grabHoldDuration;g.phase='throw';g.from={x:p.x,y:p.y};g.to=clearLanding(w,{x:hand.x,y:hand.y},g.angle);
 }
 const progress=clamp(g.elapsed/FACTORY_CONFIG.grabThrowDuration,0,1);
 p.x=g.from.x+(g.to.x-g.from.x)*progress;p.y=g.from.y+(g.to.y-g.from.y)*progress-Math.sin(progress*Math.PI)*FACTORY_CONFIG.grabArcHeight;
 if(progress<1)return;
 f.grabbed=null;p.x=g.to.x;p.y=g.to.y;p.invuln=0;
 applyPlayerDamage(w,g.damage*statusDamage(b));p.invuln=Math.max(p.invuln,.55);w.event('factory-slam',1);w.effects.push({type:'shock',x:p.x,y:p.y,r:35,t:.3,max:.3});
}

function clearFactoryCombo(f){f.combo=0;f.chainCombo=0;f.sweepCombo=0;f.sweepRecovery=0;}
function cancelFactoryAttack(f,time){if(f.pending?.warning)f.pending.warning.cancelled=true;if(f.boost?.warning)f.boost.warning.cancelled=true;f.pending=null;f.boost=null;clearFactoryCombo(f);Object.assign(f.boss,{charge:null,action:'idle',actionStarted:time,animUntil:time});}
function damageFactoryBarracks(w,station,damage){
 if(w.factory.stage!=='sealed'||station.hp<=0||damage<=0)return;
 recordElementImpact(w,station,w.damageContext?.weapon,w.damageContext?.hitPoint);station.hp=Math.max(0,station.hp-damage);station.hurtStarted=w.time;station.hurtUntil=w.time+.2;
 w.effects.push({type:'number',x:station.x,y:station.y-42,value:Math.ceil(damage),t:.45,max:.45});w.event('hit');
 if(station.hp>0)return;
 station.destroyedAt=w.time;station.doorPhase='destroyed';station.doorProgress=0;station.spawnTimer=Infinity;
 w.props=(w.props||[]).filter(prop=>!prop.factoryBarracksBlock||prop.stationId!==station.id);
 w.effects.push({type:'shock',x:station.x,y:station.y,r:58,t:.45,max:.45});w.particle?.(station.x,station.y,'#ffad65',22);w.event('part-break');
}
export function factoryDamage(w,e,damage,{environmental=false,totalOnly=false}={}){const f=w.factory;if(!f||!e.factoryBoss&&!e.factoryPart&&!e.factoryGenerator)return false;damage=Math.max(0,damage||0);if(e.factoryGenerator){damageFactoryBarracks(w,e,damage);return true;}if(f.stage!=='combat')return true;if(w.damageContext&&!environmental){w.damageContext.factoryHits??=new Set();if(w.damageContext.factoryHits.has(f.boss))return true;w.damageContext.factoryHits.add(f.boss);}const b=f.boss,result=weaponDamage(w,b,damage,environmental?null:w.damageContext);damage=result.damage;const lethalPose=damage>=b.hp?{rig:getFactoryRigPose(b,f,w.time),destroyedParts:f.parts.filter(part=>part.destroyed).map(part=>part.id)}:null;if(result.clash||!environmental&&w.damageContext?.counter){releaseFactoryGrab(w);for(const warning of w.telegraphs)if(warning.owner===b&&warning.melee!==false)warning.cancelled=true;w.pendingHits=w.pendingHits.filter(hit=>hit.owner!==b);cancelFactoryAttack(f,w.time);}if(result.critical)w.event('critical');if(!environmental&&w.damageContext?.weapon&&b.hp>damage)applyEffect(b,w.damageContext.weapon.effect);const p=totalOnly?null:e.factoryPart?e:closestFactoryPart(w,w.damageContext?.hitPoint||w.input.aim);if(!environmental&&!totalOnly)recordElementImpact(w,p||b,w.damageContext?.weapon,w.damageContext?.hitPoint);b.hp=Math.max(0,b.hp-damage);if(!totalOnly){w.effects.push({type:'number',x:p?.x??b.x,y:(p?.y??b.y)-20,value:Math.ceil(damage),critical:result.critical,t:.6,max:.6});w.event('hit');}if(f.pending?.kind==='grab')f.pending.damageTaken+=damage;if(p&&!p.destroyed){const detachedPose=damage>=p.hp?factoryPartLayout(b,f,w.time)[p.id]:null;p.hp=Math.max(0,p.hp-damage);p.damageRatio=1-p.hp/p.maxHp;p.wearStage=p.damageRatio>=.75?3:p.damageRatio>=.5?2:p.damageRatio>=.2?1:0;p.lastDamagedAt=w.time;if(!p.hp){if(!lethalPose)detachFactoryPart(w,p,detachedPose);p.destroyed=true;w.event('part-break');if(p.id==='hand')releaseFactoryGrab(w);if(p.id==='chain'&&(f.pending?.kind==='chain'||f.pending?.kind==='sweep'||f.chainCombo||f.sweepCombo||f.sweepRecovery))cancelFactoryAttack(f,w.time);if(p.id.includes('Leg')){b.prone=true;f.boost=null;}if(p.id==='thrusters'){b.charge=null;f.boost=null;}}}if(f.parts.filter(p=>p.destroyed).length>=2)f.burn=true;if(!b.hp){const snapshot=lethalPose||{rig:getFactoryRigPose(b,f,w.time),destroyedParts:f.parts.filter(part=>part.destroyed).map(part=>part.id)};f.deathPose=structuredClone(snapshot.rig);f.deathDestroyedParts=[...snapshot.destroyedParts];f.deathStartedAt=w.time;f.corpseRevealed=false;releaseFactoryGrab(w);b.hp=.001;f.stage='dying';f.timer=0;cancelFactoryAttack(f,w.time);b.gaitStoppedAt=w.time;b.gaitStoppedElapsed=w.time-(b.gaitStartedAt??w.time);b.moveIntent=false;b.moving=false;b.walkingThisTick=false;w.telegraphs=w.telegraphs.filter(t=>t.owner!==b);w.event('factory-death');}return true;}
export function scavengeFactoryWreck(w){
 // The removed doorway rubble is no longer an invisible interaction target.
 const candidates=(w.factory?.wrecks||[]).filter(r=>!r.scavenged&&((r.released??true)||w.time>=(r.releaseAt??0))).map(item=>({item,x:item.x,y:item.y-(item.z||0)}));
 const nearest=candidates.map(c=>({...c,d:Math.hypot(c.x-w.player.x,c.y-w.player.y)})).filter(c=>c.d<65).sort((a,b)=>a.d-b.d)[0];
 if(!nearest)return null;
 nearest.item.scavenged=true;nearest.item.scavengedAt=w.time;
 scatterLoot(w,'health',null,25,nearest.x,nearest.y);scatterLoot(w,'ink',null,30,nearest.x,nearest.y);
 return {wreck:nearest.item};
}
export function factoryCreationCollision(w,dt){const f=w.factory,b=f?.boss,c=b?.charge;if(!c)return false;const length=(c.speed||260)*statusSpeed(b)*dt,steps=Math.max(1,Math.ceil(length/5));for(let i=0;i<=steps;i++){const x=b.x+Math.cos(c.angle)*length*i/steps,y=b.y+Math.sin(c.angle)*length*i/steps;const wall=w.walls.find(o=>o.hp>0&&Math.hypot(o.x-x,o.y-y)<b.r+7);if(wall){wall.hp=0;cancelFactoryAttack(f,w.time);factoryDamage(w,b,(wall.damage||FACTORY_CONFIG.wallDamage)*w.player.damage);return true;}const turret=w.turrets.find(o=>o.life>0&&Math.hypot(o.x-x,o.y-y)<b.r+15);if(turret){cancelFactoryAttack(f,w.time);b.stunnedUntil=w.time+1;factoryDamage(w,b,(turret.damage||FACTORY_CONFIG.turretDamage)*w.player.damage);return true;}for(const trap of w.traps){if(trap.life<=0||c.traps?.has(trap)||Math.hypot(trap.x-x,trap.y-y)>=b.r+9)continue;c.traps??=new Set();c.traps.add(trap);b.trapCooldown=Math.max(b.trapCooldown||0,.7);c.speed*=.45;c.cancelFollowup=true;clearFactoryCombo(f);f.pending=null;factoryDamage(w,b,trap.damage*w.player.damage);}}return false;}
function pose(w,kind,duration){const b=w.factory.boss;if(kind==='boost')w.event('factory-boost');if(kind==='dash')w.event('factory-dash');if(kind==='chain'&&!(w.factory.chainCombo>0))w.event('factory-chain-form');Object.assign(b,{action:kind,actionStarted:w.time,actionDuration:duration,animIntent:kind,animStarted:w.time,animDuration:duration,animUntil:w.time+duration});}
function finishFactoryMissiles(w){const f=w.factory;if(!f)return;if(!['sealed','combat'].includes(f.stage)){f.missiles=[];w.bullets=w.bullets.filter(b=>b.owner!==f.boss);return;}const active=[];for(const rocket of f.missiles||[]){if(rocket.t>0&&w.bullets.includes(rocket)){active.push(rocket);continue;}w.effects.push({type:'shock',x:rocket.x,y:rocket.y,r:18,t:.25,max:.25});w.particle?.(rocket.x,rocket.y,'#efb15a',5);}f.missiles=active;}
function missile(w){const f=w.factory,b=f.boss;pose(w,'missile',.5);const base=Math.atan2(w.player.y-b.y,w.player.x-b.x);for(const offset of [-.3,-.15,0,.15,.3]){const a=base+offset,side=offset>0?1:-1,rocket={kind:'factory-missile',x:b.x+side*96,y:b.y-94,vx:Math.cos(a)*125,vy:Math.sin(a)*125,t:4,r:6,enemy:true,owner:b,damage:14*statusDamage(b)};w.bullets.push(rocket);(f.missiles??=[]).push(rocket);}w.event('factory-missile');}
function schedule(w,kind,delay,r,damage){const f=w.factory,b=f.boss;if(f.parts.find(p=>p.id==='thrusters')?.destroyed)delay*=FACTORY_CONFIG.thrusterAttackSlow;pose(w,kind,delay);f.pending={kind,time:delay,x:w.player.x,y:w.player.y,r,damage,damageTaken:0};const warning={owner:b,kind:'slam',melee:true,x:w.player.x,y:w.player.y,r,remaining:delay,duration:delay,origin:{x:b.x,y:b.y},angle:0,factoryWarning:true};w.telegraphs.push(warning);f.pending.warning=warning;}
function resolve(w,t){const f=w.factory,b=f.boss;if(['sweep','slash'].includes(t.kind))f.whipHistory={action:t.kind,startedAt:b.actionStarted,duration:b.actionDuration,chainCombo:f.chainCombo,sweepCombo:f.sweepCombo,at:w.time};if(t.kind==='grab'&&t.damageTaken>=FACTORY_CONFIG.grabBreakDamage){b.stunnedUntil=w.time+.8;return;}w.event(t.kind==='grab'?'factory-grab':t.kind==='chain'||t.kind==='sweep'?'factory-chain':'factory-slam',1);if(Math.hypot(w.player.x-t.x,w.player.y-t.y)<t.r){if(t.kind==='grab')beginFactoryGrab(w,t);else w.receivePlayerHit(t.damage*statusDamage(b),{owner:b,kind:'slam'});}w.effects.push({type:'shock',x:t.x,y:t.y,r:t.r,t:.4,max:.4});if(t.kind==='sweep'&&f.stage==='combat'&&b.prone&&f.sweepCombo){if(f.sweepCombo===1&&!f.parts.find(p=>p.id==='chain')?.destroyed){f.sweepCombo=2;f.sweepRecovery=FACTORY_CONFIG.sweepRecovery;pose(w,'idle',f.sweepRecovery);}else{f.sweepCombo=0;f.sweepRecovery=0;f.cd.chain=Math.max(f.cd.chain,3);}}if(t.kind==='triple'){f.combo=(f.combo||0)+1;if(f.combo<3)schedule(w,'triple',.65,80,24);else f.combo=0;}if(t.kind==='chain'&&!b.prone){f.chainCombo=(f.chainCombo||0)+1;if(f.chainCombo<3)schedule(w,'chain',f.chainCombo===2?1.2:.35,110,24);else f.chainCombo=0;}}
function tickFactoryStep(w,dt){const f=w.factory;if(!f)return;const b=f.boss;f.timer+=dt;syncFactoryParts(w);if(f.stage==='sealed'){if(f.generators.every(g=>g.hp<=0)){const enteringRig=getFactoryRigPose(b,f,w.time);f.breachStartControls={...enteringRig.controls};f.breachStartChainAngles=enteringRig.chain.bones.map(link=>link.angle-enteringRig.bones.chain_wrist.angle);f.stage='breach';f.productionJobs=[];f.productionHalted=true;f.timer=0;cancelFactoryAttack(f,w.time);w.telegraphs=[];w.pendingHits=[];w.bullets=[];w.cancelAttack?.();w.cancelCharge?.();w.player.invuln=Math.max(w.player.invuln,.1);pose(w,'breach',FACTORY_CONFIG.breachDuration);w.event('factory-breach');return;}tickFactoryProduction(w,dt);if(f.pending){if(f.pending.warning?.cancelled){cancelFactoryAttack(f,w.time);return;}f.pending.time-=dt;if(f.pending.time<=0){const t=f.pending;f.pending=null;resolve(w,t);}}f.cd.chain-=dt;if(f.cd.chain<=0&&!f.pending){schedule(w,['sweep','slam'][f.sealedSequence++%2],1.4,75,24);f.cd.chain=4;}f.cd.missile-=dt;if(f.cd.missile<=0){missile(w);f.cd.missile=3.8;}return;}if(f.stage==='breach'){const progress=Math.max(0,Math.min(1,(f.timer-FACTORY_CONFIG.breachWalkStart)/(FACTORY_CONFIG.breachWalkEnd-FACTORY_CONFIG.breachWalkStart)));b.y=FACTORY_SEALED_BOSS_Y+(320-FACTORY_SEALED_BOSS_Y)*progress;f.gate.open=true;w.player.invuln=Math.max(w.player.invuln,.1);if(f.timer>=FACTORY_CONFIG.breachDuration){f.stage='combat';f.timer=0;f.gate.open=true;b.y=320;w.event('factory-enter');}return;}if(f.stage==='dying'){if(f.timer>=FACTORY_CONFIG.deathBodySwap)f.corpseRevealed=true;if(f.timer>=FACTORY_CONFIG.deathDuration){f.stage='defeated';b.hp=0;for(const e of w.enemies)if(!e.factoryBoss)e.hp=0;w.recordCorpse(b);}return;}if(f.stage!=='combat')return;const gone=id=>f.parts.find(p=>p.id===id)?.destroyed;if(f.burn)factoryDamage(w,b,b.maxHp*.005*dt,{environmental:true,totalOnly:true});if(f.grabbed){tickFactoryGrab(w,dt);return;}if(f.stage!=='combat'||b.stunnedUntil>w.time)return;for(const k of Object.keys(f.cd))f.cd[k]-=dt;if(f.sweepRecovery>0){if(!b.prone||gone('chain')){cancelFactoryAttack(f,w.time);return;}f.sweepRecovery-=dt;if(f.sweepRecovery<=0){f.sweepRecovery=0;schedule(w,'sweep',FACTORY_CONFIG.sweepWindup,140,24);}return;}if(f.boost){if(gone('thrusters')||b.prone||f.boost.warning.cancelled){cancelFactoryAttack(f,w.time);return;}f.boost.time-=dt;if(f.boost.time<=0){const boost=f.boost;f.boost=null;pose(w,'dash',.8);b.charge={angle:boost.angle,time:.8,speed:FACTORY_CONFIG.dashSpeed,damage:24};}return;}if(b.charge){if(factoryCreationCollision(w,dt))return;const c=b.charge;w.move(b,Math.cos(c.angle)*c.speed*statusSpeed(b)*dt,Math.sin(c.angle)*c.speed*statusSpeed(b)*dt,b.r);c.time-=dt;if(Math.hypot(w.player.x-b.x,w.player.y-b.y)<b.r+10)w.receivePlayerHit((c.damage??24)*statusDamage(b),{owner:b,kind:'charge'});if(c.time<=0){b.charge=null;if(!c.cancelFollowup)schedule(w,gone('chain')?'slam':'chain',.7,90,25);}return;}if(f.pending){if(f.pending.warning?.cancelled||['chain','sweep'].includes(f.pending.kind)&&gone('chain')){cancelFactoryAttack(f,w.time);return;}f.pending.time-=dt;if(f.pending.time<=0){const t=f.pending;f.pending=null;resolve(w,t);}return;}if(f.cd.missile<=0){missile(w);f.cd.missile=b.prone||gone('thrusters')?2.4:5;return;}const distance=Math.hypot(w.player.x-b.x,w.player.y-b.y),a=Math.atan2(w.player.y-b.y,w.player.x-b.x);b.face=a;if(!gone('thrusters')&&!b.prone&&distance>160&&f.cd.dash<=0){pose(w,'boost',FACTORY_CONFIG.boostDuration);const warning={owner:b,kind:'charge',melee:true,origin:{x:b.x,y:b.y},x:b.x,y:b.y,angle:a,length:260,width:70,remaining:FACTORY_CONFIG.boostDuration,duration:FACTORY_CONFIG.boostDuration,factoryWarning:true};w.telegraphs.push(warning);f.boost={time:FACTORY_CONFIG.boostDuration,angle:a,warning};f.cd.dash=gone('chain')?3:7;return;}if(!gone('hand')&&distance<160&&f.cd.grab<=0){schedule(w,'grab',FACTORY_CONFIG.grabWindup,48,FACTORY_CONFIG.grabDamage);f.cd.grab=gone('chain')?4:8;return;}if(!gone('chain')&&f.cd.chain<=0&&distance<230){f.sweepCombo=b.prone?1:0;f.sweepRecovery=0;if(b.prone)f.chainCombo=0;schedule(w,b.prone?'sweep':'chain',b.prone?FACTORY_CONFIG.sweepWindup:.55,b.prone?140:110,24);f.cd.chain=3;return;}if(!gone('hand')&&f.cd.slam<=0&&distance<175){schedule(w,gone('chain')?'triple':'slam',1.3,90,28);f.cd.slam=5;return;}if(!b.prone){if(!gone('hand')&&b.action!=='guard')pose(w,'guard',1);if(!b.moveIntent){b.gaitStartedAt=w.time;b.lastHeavyStep=-1;}b.moveIntent=true;b.walkingThisTick=true;const gait=getFactoryGait(b,w.time),speed=(gone('thrusters')?18:35)*statusSpeed(b)*gait.gaitSpeedFactor;w.move(b,Math.cos(a)*speed*dt,Math.sin(a)*speed*dt,b.r);if(gait.strike&&b.lastHeavyStep!==gait.stepIndex){b.lastHeavyStep=gait.stepIndex;w.impactShake=Math.max(w.impactShake||0,2);w.event('factory-step');}}else if(!gone('hand')&&distance>160&&f.cd.dash<=0){const hand=f.parts.find(p=>p.id==='hand');factoryDamage(w,hand,60,{environmental:true});w.move(b,Math.cos(a)*70*statusSpeed(b),Math.sin(a)*70*statusSpeed(b),b.r);pose(w,'support-jump',.7);f.cd.dash=4;}}
