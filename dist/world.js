import {SWORD_COMBO_STEPS,SWORD_COMBO_WINDOW,usesSwordCombo,swordComboKey} from './sword-combo.js';
import {factoryTargetInRadius} from './factory-targets.js';
import {setupFactory,tickFactory,factoryDamage,scavengeFactoryWreck} from './factory-boss.js';
import {isSewerHordeRoom,setupSewerHorde,tickSewerHorde,hordeCinematicLocked,hordeEnemyEntering,hordeEnemyAirborne} from './sewer-horde.js';
import {canWalkThroughExit} from './room-exit.js';
import {prepareDoudouRoom,beginDoudouEncounter,tickDoudouEncounter,finishDoudouEncounter,doudouCinematicLocked,doudouProgress,isDoudouQuest} from './doudou-encounter.js';
import {encounterCount,enemyDamageMultiplier} from './enemy-roster.js';
import {scatterLoot,tickLoot} from './loot-art.js';
import {registerGuardianReward} from './guardian-reward.js';
import {assignWeaponToSlot,droppedWeaponTargetSlot,weaponAtSlot} from './loadout.js';
import {recordElementImpact} from './element-fx.js';
import {nearbyGroundChips,exchangeGroundChip} from './chip-ground.js';
import {actorKind,ACTOR_HEIGHTS} from './actors.js';
import {configureEnemy,tickEnemyAI,tickTelegraphs} from './encounters.js';
import {World,dist} from './vendor/core.js';
import {forge,applyEffect,tickStatus,loot} from './model.js';
import {gear,initInventory,loadoutStats,createChip,uniqueId,setChipQuality,addChip,BAG_CAPACITY,WEAPON_UPGRADE_COSTS} from './gear.js';
import {journeyRoute,roomRoles,npcRoom,BOSS_ARENA} from './journey.js';
import {weaponDamage,receiveHit,flushHits,tryForesight} from './combat.js';
import {hasOwnedThrow} from './throw-sidearm.js';
export {BOSS_ARENA};
export class ClinicRun extends World{
 constructor(profile,event=()=>{},rng=Math.random){super('lab',gear(profile.equipped||forge('edge','steel')),event);this.enemies=[];this.dummy=null;this.profile=initInventory(profile);this.rng=rng;const doudou=doudouProgress(this.profile);this.route=journeyRoute(profile.routeChoice,rng,{includeDoudou:doudou.available});this.roomIndex=0;if(doudou.pending?.ready)this.queueQuestRoom(doudou.pending,2);this.chipProgression=true;this.threatSerial=0;this.pendingHits=[];this.counterEffects=[];this.corpses=[];this.chest=null;this.reward=null;this.applyLoadout();this.player.hp=this.player.maxHp;this.loadRoom();}
 applyLoadout(){if(this.queuedAttack||this.player.swingUntil>this.time)this.cancelAttack();const source=gear(this.profile.equipped),mods=loadoutStats(this.profile,source);this.weapon={...source,stats:{...source.stats}};Object.assign(this.player,mods.body);this.player.hp=Math.min(this.player.hp,this.player.maxHp);this.player.damage=mods.weapon.damage;this.player.haste=mods.weapon.haste;this.combatStats=mods.weapon;this.player.ammo=Math.min(this.player.ammo,this.weapon.stats.magazine||18);}
 equipWeapon(w){this.cancelAttack();super.equipWeapon(w);this.profile.equipped=w;this.applyLoadout();}
 cancelAttack(){this.queuedAttack=null;this.swordCombo=null;this.player.swordComboStep=0;this.player.swingUntil=0;this.player.swingFace=undefined;this.player.attack=0;}
 attack(charge=0){if(doudouCinematicLocked(this)||hordeCinematicLocked(this)||this.factory?.grabbed||['breach','dying'].includes(this.factory?.stage))return;const p=this.player;if(this.queuedAttack||p.cooldown>0||this.ended)return;const type=this.weapon.type;p.swingFace=p.face;if(type==='throw'&&hasOwnedThrow(this,this.weapon.uid))return;
 if(usesSwordCombo(this.weapon)){const key=swordComboKey(this.weapon),previous=this.swordCombo,next=previous?.committed&&previous.key===key&&this.time<=previous.expiresAt?previous.step%3+1:1,step=SWORD_COMBO_STEPS[next-1],haste=Math.max(.1,p.haste||1),duration=step.duration/haste;
  p.cooldown=Math.max(duration,this.weapon.stats.cooldown*step.cooldown/haste);p.attack=duration;p.swingStarted=this.time;p.swingUntil=this.time+duration;p.swingDuration=duration;p.swingType=step.clip;p.swordComboStep=next;
  this.swordCombo={key,step:next,expiresAt:this.time+p.cooldown+SWORD_COMBO_WINDOW,committed:false};this.queuedAttack={elapsed:0,delay:step.delay/haste,charge:0,weapon:this.weapon,crit:{...this.combatStats},swordCombo:step};return;}
 this.swordCombo=null;p.swordComboStep=0;
 if(['sword','hammer','throw'].includes(type)){const delay=type==='sword'?.15:type==='hammer'?.14:.13,duration=type==='sword'?.30:type==='hammer'?.42:.34;p.cooldown=type==='throw'?this.weapon.stats.cooldown:this.weapon.stats.cooldown/p.haste;p.attack=duration;p.swingStarted=this.time;p.swingUntil=this.time+duration;p.swingDuration=duration;p.swingType=type;this.queuedAttack={elapsed:0,delay,charge,weapon:this.weapon,crit:{...this.combatStats}};return;}this.strikeNow(charge);}
 targetInRadius(e,point,radius=0){if(hordeEnemyAirborne(e,this.time))return false;return factoryTargetInRadius(this,e,point,radius)??(dist(e,point)<e.r+radius);}
 strikeNow(charge=0,context=null){const prev=this.damageContext;this.damageContext=context||{weapon:this.weapon,crit:{...this.combatStats}};try{super.attack(charge);}finally{this.damageContext=prev;}}
 advanceAttack(dt){const q=this.queuedAttack;if(!q)return;q.elapsed+=dt;if(q.elapsed<q.delay)return;this.queuedAttack=null;this.player.swingStarted=this.time-q.delay;this.player.swingUntil=this.player.swingStarted+this.player.swingDuration;const cooldown=this.player.cooldown;this.player.cooldown=0;this.strikeNow(q.charge,{weapon:q.weapon,crit:q.crit,swordCombo:q.swordCombo});if(q.swordCombo&&this.swordCombo){this.swordCombo.committed=true;this.swordCombo.expiresAt=Math.max(this.player.swingUntil,this.time+cooldown)+SWORD_COMBO_WINDOW;}this.player.cooldown=cooldown;this.player.attack=Math.max(0,this.player.swingUntil-this.time);}
 dealWeaponHit(e,damage,a,context={}){const prev=this.damageContext;this.damageContext={weapon:context.weapon||this.weapon,crit:context.crit||this.combatStats,...context};try{this.hurt(e,damage,a);}finally{this.damageContext=prev;}}
 receivePlayerHit(damage,source){if(doudouCinematicLocked(this)||hordeCinematicLocked(this)||['breach','dying'].includes(this.factory?.stage)||this.factory?.grabbed)return false;return receiveHit(this,damage,source);}
 dash(){if(doudouCinematicLocked(this)||hordeCinematicLocked(this)||this.factory?.grabbed||['breach','dying'].includes(this.factory?.stage)||this.player.dash>0)return false;this.cancelAttack();const foresight=tryForesight(this),ok=super.dash();if(ok){this.player.dashStarted=this.time;this.player.dashUntil=this.time+.28;}if(foresight)this.player.invuln=Math.max(this.player.invuln,.55);return ok;}
 loadRoom(){this.factory=null;this.horde=null;this.doudouEncounter=null;this.inkReservoir=null;this.cancelAttack();this.cancelCharge();this.clear();this.corpses=[];this.lootDrops=[];this.lootPulses=[];this.roomChipDrops=0;this.pendingHits=[];this.counterEffects=[];this.telegraphs=[];this.healBeam=null;this.environmentClock=4;this.player.x=600;this.player.y=710;this.player.hordeFallProgress=undefined;this.chest=null;this.reward=null;this.room=this.route[this.roomIndex];this.inkReservoir=this.room.inkReservoir||this.room.npc?.inkReservoir||null;this.props=structuredClone(this.room.props);this.shopStock=null;prepareDoudouRoom(this);if(this.room.kind==='quest-reward')return;if(this.room.npc){if(this.room.kind==='merchant')this.prepareShop();return;}if(isSewerHordeRoom(this.room)){setupSewerHorde(this);return;}const roles=roomRoles(this.room),count=encounterCount(this.room);this.spawn('chaser',count);this.enemies.forEach((e,i)=>{configureEnemy(e,roles[i%roles.length],this.room);if(e.boss&&this.room.theme==='machine')e.actorKind='warden';else if(e.role==='stalker'&&this.room.chapter>=2)e.actorKind='classic';if(this.room.kind==='challenge'){e.hp=e.maxHp=Math.round(e.maxHp*1.35);}if(this.room.kind==='boss'){e.x=600;e.y=300;}else {e.x=220+(i%5)*185;e.y=220+Math.floor(i/5)*145;}this.placeEnemy(e,i);});if(this.room.kind==='boss'&&this.room.theme==='machine')setupFactory(this);}
 placeEnemy(e,index=0){if(this.obstacle(e.x,e.y,e.r)||this.enemies.some(o=>o!==e&&o.hp>0&&Math.hypot(o.x-e.x,o.y-e.y)<o.r+e.r+8)){for(let y=240;y<600;y+=60){let found=false;for(let x=220;x<1000;x+=75)if(!this.obstacle(x,y,e.r)&&!this.enemies.slice(0,index).some(o=>Math.hypot(o.x-x,o.y-y)<o.r+e.r+8)){e.x=x;e.y=y;found=true;break}if(found)break}}}
 spawnSupport(phase){if(this.enemies.filter(e=>!e.boss&&e.hp>0).length>=4)return;for(let i=0;i<2;i++){const n=this.enemies.length;this.spawn('chaser',1);const e=this.enemies[n];configureEnemy(e,this.room.theme==='biological'?(i?'charger':'stalker'):i===0&&phase===2?'medic':phase===3?'charger':'gunner',this.room);e.x=i?900:300;e.y=280;this.placeEnemy(e,n);}}
 updateEnemyAI(e,dt){if(e.factoryBoss||e.factoryPart||e.factoryGenerator||e.factoryEmergingUntil>this.time||hordeEnemyEntering(e,this.time))return;tickEnemyAI(this,e,dt);for(const other of this.enemies){if(other===e||other.hp<=0||hordeEnemyAirborne(other,this.time))continue;let dx=e.x-other.x,dy=e.y-other.y,d=Math.hypot(dx,dy),min=e.r+other.r+3;if(d<min){if(d<.01){dx=1;dy=0;d=1;}const push=Math.min(min-d,4)*.55;this.move(e,dx/d*push,dy/d*push,e.r);}}}
 recordCorpse(e,counted=false){if(e.hp>0||e.recorded||e.team==='ally')return;e.recorded=true;if(e.doudouHostile){finishDoudouEncounter(this,e);return;}if(!counted)this.kills++;this.corpses.push({id:uniqueId('corpse'),x:e.x,y:e.y,tags:[...e.tags],actorKind:e.actorKind||'biological',roleName:e.roleName||'遗留物',scavenged:false,boss:e.boss,elite:!!e.elite,deathAt:this.time,height:(ACTOR_HEIGHTS[actorKind(e)]||40)*(e.actorScale||1),face:e.face||0});for(const q of this.profile.quests)if(q.accepted&&!q.ready&&!q.claimed&&!q.retired&&(!isDoudouQuest(q)||!doudouProgress(this.profile).completed&&doudouProgress(this.profile).pending?.id===q.id)){q.progress++;if(q.progress>=q.goal){q.ready=true;q.rewardChapter=this.room.chapter;q.rewardDepth=this.room.depth;this.queueQuestRoom(q);this.event('quest-ready');}}}
 hurt(e,damage,a){if(factoryDamage(this,e,damage))return;if(e.team==='ally'||e.hp<=0||hordeEnemyAirborne(e,this.time))return;if(this.damageContext)damage*=enemyDamageMultiplier(e,a);const result=weaponDamage(this,e,damage,this.damageContext),before=this.kills;e.hurtStarted=this.time;e.hurtUntil=this.time+.26;e.lastImpact={tags:[...(e.tags||[])],critical:!!result.critical,damage:result.damage,material:e.tags?.includes('machine')?'metal':'flesh'};recordElementImpact(this,e,this.damageContext?.weapon,this.damageContext?.hitPoint);super.hurt(e,result.damage,a);if(result.critical){e.lastCritical=true;const f=this.effects.findLast(f=>f.type==='number');if(f)f.critical=true;this.event('critical');}if(e.hp>0&&this.damageContext)applyEffect(e,this.damageContext.weapon.effect);if(e.doudouHostile&&e.team==='ally')finishDoudouEncounter(this,e,{pacified:true});this.recordCorpse(e,this.kills>before);}
 holdFactoryCinematic(dt,advance=true){this.input.x=this.input.y=0;this.input.attack=false;this.cancelAttack();this.cancelCharge();this.player.invuln=Math.max(this.player.invuln,.1);this.pendingHits=[];this.bullets=[];this.time+=dt;if(advance)tickFactory(this,dt);}
 holdSewerCinematic(dt,advance=true){this.input.x=this.input.y=0;this.input.attack=false;this.cancelAttack();this.cancelCharge();this.player.moving=false;this.player.invuln=Math.max(this.player.invuln,.1);this.pendingHits=[];this.bullets=[];this.telegraphs=[];this.time+=dt;if(advance)tickSewerHorde(this,dt);}
 holdDoudouCinematic(dt){this.input.x=this.input.y=0;this.input.attack=false;this.cancelAttack();this.cancelCharge();this.player.moving=false;this.player.invuln=Math.max(this.player.invuln,.1);this.pendingHits=[];this.bullets=[];this.telegraphs=[];this.time+=dt;tickDoudouEncounter(this,dt);}
 update(dt){if(this.ended)return;if(doudouCinematicLocked(this)){this.holdDoudouCinematic(dt);return;}if(this.impactStop>0){this.impactStop=Math.max(0,this.impactStop-dt);return;}if(hordeCinematicLocked(this)){this.holdSewerCinematic(dt);return;}tickSewerHorde(this,dt);if(hordeCinematicLocked(this)){this.holdSewerCinematic(dt,false);return;}if(['breach','dying'].includes(this.factory?.stage)){this.holdFactoryCinematic(dt);return;}const factoryBoss=this.factory?.boss;if(factoryBoss){const tick=tickStatus(factoryBoss,dt);if(tick&&factoryBoss.hp>0)factoryDamage(this,factoryBoss,tick,{environmental:true,totalOnly:true});}tickFactory(this,dt);if(['breach','dying'].includes(this.factory?.stage)){this.holdFactoryCinematic(dt,false);return;}if(this.factory?.grabbed){this.input.x=this.input.y=0;this.input.attack=false;this.cancelAttack();this.cancelCharge();this.player.invuln=Math.max(this.player.invuln,dt+.1);}this.advanceAttack(dt);for(const f of this.counterEffects)f.time-=dt;this.counterEffects=this.counterEffects.filter(f=>f.time>0);tickTelegraphs(this,dt);if(this.ended)return;if(this.healBeam)this.healBeam.time-=dt;this.environmentClock-=dt;if(this.environmentClock<=0&&!this.chest&&!this.room.npc&&this.room.kind!=='boss'){this.environmentClock=6;this.telegraphs.push({owner:null,kind:'vent',x:this.room.theme==='biological'?450:600,y:550,r:46,remaining:1.3,duration:1.3,damage:12});}for(const e of this.enemies){if(e.factoryBoss||e.factoryPart||e.factoryGenerator||hordeEnemyEntering(e,this.time))continue;const tick=tickStatus(e,dt);if(tick&&e.hp>0){if(e.team==='ally')e.hp=Math.max(0,e.hp-tick);else if(e.hp<=tick){super.hurt(e,tick,0);this.recordCorpse(e,true);}else e.hp-=tick;}if(e.status.panic>0&&e.team==='enemy'){this.move(e,Math.cos(this.time*3+e.x*.02)*e.speed*dt,Math.sin(this.time*4+e.y*.02)*e.speed*dt,e.r);e.speed=0;}}
 const allies=this.enemies.filter(e=>e.team==='ally'&&e.hp>0);this.enemies=this.enemies.filter(e=>e.team!=='ally');super.update(dt);tickLoot(this,dt);flushHits(this);if(this.ended)return;for(const ally of allies){ally.friendlyCd=(ally.friendlyCd||0)-dt;const target=this.enemies.find(e=>e.hp>0&&!hordeEnemyAirborne(e,this.time));if(target){const a=Math.atan2(target.y-ally.y,target.x-ally.x);if(dist(ally,target)>90)this.move(ally,Math.cos(a)*ally.baseSpeed*dt,Math.sin(a)*ally.baseSpeed*dt,ally.r);ally.face=a;if(ally.friendlyCd<=0){ally.friendlyCd=.8;ally.animStarted=this.time;ally.animDuration=.3;ally.animUntil=this.time+.3;ally.animIntent=ally.tags.includes('machine')?'shoot':'hammer';this.hurt(target,12,a);this.recordCorpse(target,true);}}}this.enemies.push(...allies);if(!this.horde&&!this.doudouEncounter&&!this.room.npc&&!this.chest&&!this.enemies.some(e=>e.team==='enemy'&&e.hp>0)){this.prepareRoomChest();this.event('clear-room');}this.tryLeaveRoom();}
 nearestCorpse(){return this.corpses.filter(c=>!c.scavenged&&dist(c,this.player)<55).sort((a,b)=>dist(a,this.player)-dist(b,this.player))[0];}
 rollCorpseLoot(c){if(c.loot)return c.loot;const chance=c.boss?.95:c.elite?.7:this.room.kind==='challenge'?.65:.35,credits=8+this.room.chapter*3+Math.floor(this.rng()*8),chip=this.rng()<chance?createChip(this.room.depth,c.tags,this.rng):null;return c.loot={credits,chip};}
 scatterCorpseLoot(reward,x,y){const {credits,chip}=reward;for(let i=0;i<4;i++)scatterLoot(this,'coin',null,Math.floor(credits/4)+(i<credits%4?1:0),x,y);if(chip)scatterLoot(this,'chip',chip,0,x,y);}
 prepareRoomChest(){if(this.horde||this.doudouEncounter)return null;if(this.chest)return this.chest;const remaining=this.corpses.filter(c=>!c.scavenged),corpseLoot=remaining.map(c=>{const reward=this.rollCorpseLoot(c);c.scavenged=true;c.collectedIntoChest=true;return reward;});this.chest={x:600,y:450,opened:false,bossReward:this.room.kind==='boss',corpseLoot,corpseIds:remaining.map(c=>c.id),storedCredits:corpseLoot.reduce((n,r)=>n+r.credits,0),storedChips:corpseLoot.filter(r=>r.chip).length};return this.chest;}
 interactGroundChip(){const drop=nearbyGroundChips(this)[0];if(!drop||this.ended)return null;if(this.profile.backpack.length>=BAG_CAPACITY){this.event('chip-ground-open',{chipId:drop.item.id});return {chip:drop.item,selectionRequired:true};}const result=exchangeGroundChip(this,drop.item.id);this.event('pickup');return result;}
 scavenge(){const chip=this.interactGroundChip();if(chip)return chip;const wreck=scavengeFactoryWreck(this);if(wreck)return wreck;const c=this.nearestCorpse();if(!c)return null;const reward=this.rollCorpseLoot(c);c.scavenged=true;this.scatterCorpseLoot(reward,c.x,c.y);this.event('scavenge');return {corpse:c,...reward};}
 openChest(){
  if(!this.chest||dist(this.player,this.chest)>65)return null;
  if(this.chest.opened){
   const stored=this.chest.returnedWeapon;
   if(!stored)return null;
   this.reward=stored;this.rewardFromChest=true;
   return stored;
  }
  this.chest.opened=true;this.rewardFromChest=false;
  for(const reward of this.chest.corpseLoot||[])this.scatterCorpseLoot(reward,this.chest.x,this.chest.y);
  const pool={handles:[],heads:[],bodies:[],magazines:[],weapons:[]},weapon=loot(pool,this.rng,this.room.depth);
  this.chest.weaponUid=weapon.uid;
  if(this.room.kind==='boss'){
   gear(weapon,4);
   const chip=createChip(this.room.depth+3,[this.room.theme==='biological'?'biological':'machine'],this.rng);
   setChipQuality(chip,4);chip.bossGuaranteed=true;
   registerGuardianReward(this,weapon,chip,{groundIssued:true});
   scatterLoot(this,'chip',chip,0,this.chest.x+24,this.chest.y);
  }
  if(this.room.kind==='challenge'){
   gear(weapon,Math.max(2,weapon.quality));
   for(let i=0;i<5;i++)scatterLoot(this,'coin',null,8,this.chest.x,this.chest.y);
   for(const tag of ['machine','biological'])scatterLoot(this,'chip',createChip(this.room.depth+2,[tag],this.rng),0,this.chest.x,this.chest.y);
   this.event('challenge-reward');
  }
  scatterLoot(this,'weapon',weapon,0,this.chest.x,this.chest.y);
  return weapon;
 }
 // The app composes the image first, then mounts this same UID using its belt
 // state manager. The displaced instance stays in this chest until exchanged.
 assignDroppedWeapon(weapon=this.reward){
  if(!weapon||weapon.uid!==this.reward?.uid)return null;
  const slot=droppedWeaponTargetSlot(this.profile,weapon),previous=weaponAtSlot(this.profile,slot);
  const displaced=previous&&previous.uid!==weapon.uid?previous:null;
  const chest=this.chest;
  const fromChest=!!chest?.opened&&(chest.weaponUid===weapon.uid||chest.returnedWeapon?.uid===weapon.uid);
  assignWeaponToSlot(this.profile,weapon,slot);
  if(fromChest){
   chest.returnedWeapon=displaced;
   chest.exchangedAt=this.time;
  }
  this.reward=weapon;this.rewardFromChest=false;
  return {weapon,slot,displaced,stored:fromChest?displaced:null};
 }
 canExit(){if(this.horde)return false;if(this.room.kind==='quest-reward')return this.doudouEncounter?.stage==='defeated'||!!this.profile.quests.find(q=>q.id===this.room.questId)?.claimed;return !!this.room.npc||!!this.chest?.opened;}
 tryLeaveRoom(){if(!canWalkThroughExit(this))return false;this.cancelAttack();this.cancelCharge();const changed=this.nextRoom();if(changed){this.input.x=this.input.y=0;this.input.attack=false;if(!this.ended)this.event('room-entered');}return changed;}
 nextRoom(){if(!this.canExit())return false;if(this.roomIndex===this.route.length-1){this.ended=true;this.event('win');return true;}const entrySource=isSewerHordeRoom(this.route[this.roomIndex+1])?{room:structuredClone(this.room),x:this.player.x,y:this.player.y}:null;this.roomIndex++;this.loadRoom();if(this.horde)this.horde.entrySource=entrySource;return true;}
 queueQuestRoom(q,start=this.roomIndex+1){if(!q||q.claimed||q.retired||isDoudouQuest(q)&&doudouProgress(this.profile).completed||this.route.some(r=>r.kind==='quest-reward'&&(r.questId===q.id||isDoudouQuest(q))))return false;let index=this.route.findIndex((r,i)=>i>=start&&!r.npc&&!this.route[i-1]?.npc);if(index<0)index=Math.max(start,this.route.length-1);this.route.splice(index,0,npcRoom('quest-reward',q.rewardChapter||this.room?.chapter||1,this.profile.routeChoice,q.rewardDepth||this.room?.depth||1,q.id));return true;}
 nearInkReservoir(){return !!this.inkReservoir&&dist(this.player,this.inkReservoir)<65;}
 useInkReservoir(){const pot=this.inkReservoir;if(!this.nearInkReservoir()||pot.used||doudouCinematicLocked(this)||hordeCinematicLocked(this)||['breach','dying'].includes(this.factory?.stage))return null;this.player.hp=this.player.maxHp;this.player.hurtUntil=0;pot.used=true;pot.usedAt=this.time;this.event('ink-reservoir',{x:pot.x,y:pot.y});return pot;}
 nearNPC(){return this.room.npc&&dist(this.player,this.room.npc)<70;}
 acceptQuest(){if(!this.nearNPC()||this.room.npc.type!=='quest'||this.room.kind==='quest-reward')return null;const progress=doudouProgress(this.profile);if(progress.completed)return null;let q=progress.pending;if(!q){q={id:uniqueId('quest'),name:'战斗样本',goal:5,progress:0,accepted:true,ready:false,claimed:false,doudou:true};this.profile.quests.push(q);}q.doudou=true;q.goal=5;q.progress=Math.min(5,Math.max(0,q.progress||0));q.name='战斗样本';q.accepted=true;this.profile.doudouStarted=true;this.profile.doudouQuestId=q.id;this.doudouEncounter={stage:'collecting',timer:0,questId:q.id,npc:{...this.room.npc},damaged:true,hostile:false};return q;}
 claimQuest(){if(!this.nearNPC()||this.room.kind!=='quest-reward')return null;const q=this.profile.quests.find(q=>q.id===this.room.questId&&q.ready&&!q.claimed);return q?beginDoudouEncounter(this,q):null;}
 prepareShop(){this.shopStock=Array.from({length:3},()=>{const item=createChip(this.room.depth,['machine'],this.rng);return {kind:'chip',item,price:20*(item.quality+1),sold:false};});const p={handles:[],heads:[],bodies:[],magazines:[],weapons:[]};const item=loot(p,this.rng,this.room.depth);this.shopStock.push({kind:'weapon',item,price:45*(item.quality+1),sold:false});}
 upgradeWeaponQuality(uid=this.profile.equipped.uid){
  if(this.room.kind!=='merchant'||!this.nearNPC())throw Error('请靠近自动售货机');
  const weapon=[weaponAtSlot(this.profile,0),weaponAtSlot(this.profile,1)].find(item=>item?.uid===uid);
  if(!weapon)throw Error('只能升级当前携带的武器');
  const fromQuality=Math.max(0,Math.min(4,weapon.quality??0)),cost=WEAPON_UPGRADE_COSTS[fromQuality];
  if(fromQuality>=4)throw Error('武器已经是最高品质');
  if(this.profile.credits<cost)throw Error('零件币不足');
  this.profile.credits-=cost;gear(weapon,fromQuality+1);
  if(this.profile.equipped.uid===weapon.uid)this.applyLoadout();
  return {weapon,cost,fromQuality,toQuality:weapon.quality};
 }
 buy(index){if(!this.nearNPC()||this.room.kind!=='merchant')throw Error('请靠近商人');const offer=this.shopStock?.[index];if(!offer||offer.sold)throw Error('商品已售出');if(offer.kind==='chip'&&this.profile.backpack.length>=BAG_CAPACITY)throw Error('背包已满');if(this.profile.credits<offer.price)throw Error('零件币不足');this.profile.credits-=offer.price;offer.sold=true;if(offer.kind==='chip')addChip(this.profile,offer.item);else{const w=offer.item;this.profile.weapons.push(w);for(const[key,id]of[[w.type==='gun'?'bodies':'handles',w.handle],[w.type==='gun'?'magazines':'heads',w.head]])this.profile[key]=[...new Set([...this.profile[key],id])];}return offer;}
 sellChip(id){if(!this.nearNPC()||this.room.kind!=='merchant')throw Error('请靠近商人');const i=this.profile.backpack.findIndex(c=>c.id===id);if(i<0)throw Error('芯片不在背包');const[c]=this.profile.backpack.splice(i,1),price=5*(c.quality+1);this.profile.credits+=price;return price;}
}
