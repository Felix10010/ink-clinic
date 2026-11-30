import {configureEnemy} from './encounters.js';
import {createChip,setChipQuality,uniqueId} from './gear.js';
import {scatterLoot} from './loot-art.js';

export const DOUDOU_CONFIRMATION='... ...确认样本活性... ...（嘈杂的电流声）';
export const DOUDOU_TIMING=Object.freeze({dialogue:1.4,shorting:.8});
export function isDoudouQuest(quest){return !!quest&&(quest.doudou===true||quest.name==='战斗样本'||quest.name==='豆豆的实战样本'||quest.name==='维修蜂的实战样本'||quest.goal===5&&quest.id?.startsWith('quest-'));}
// This is a one-time encounter across both exploration routes. An unfinished
// appointment survives a failed run; a completed old quest is also authoritative.
export function doudouProgress(profile){
 const quests=(profile.quests||[]).filter(isDoudouQuest);
 const completed=!!profile.doudouCompleted||quests.some(quest=>quest.claimed);
 if(completed)profile.doudouCompleted=true;
 const pending=completed?null:quests.find(quest=>!quest.claimed&&!quest.retired)||null;
 return {completed,pending,available:!completed&&!pending&&!profile.doudouStarted};
}
export function doudouCollectingLine(quest){return '... ... 战斗样本... ...采集中'+Math.min(5,Math.max(0,quest?.progress||0))+'/5';}
export function doudouCinematicLocked(w){return ['dialogue','shorting'].includes(w?.doudouEncounter?.stage);}
export function prepareDoudouRoom(w){
 w.doudouEncounter=null;
 if(w.room.kind!=='quest-reward')return;
 const quest=w.profile.quests.find(q=>q.id===w.room.questId);
 const progress=doudouProgress(w.profile);
 w.room.doudouNpc??={...(w.room.npc||{x:600,y:360,type:'quest'})};
 if(progress.completed||!quest||quest.retired){
  w.room.npc=null;w.room.doudouHostile=false;
  w.doudouEncounter={stage:'defeated',timer:0,questId:quest?.id,rewardDropped:true,npc:{...w.room.doudouNpc}};
 }else{
  // A failed attempt never erases the unresolved appointment from the route.
  w.room.npc={...w.room.doudouNpc};w.room.doudouHostile=false;
 }
}
export function beginDoudouEncounter(w,quest){
 if(!quest||quest.claimed||!quest.ready||doudouProgress(w.profile).completed)return null;
 const previous=w.doudouEncounter;
 if(previous?.questId===quest.id&&['dialogue','shorting','hostile','defeated'].includes(previous.stage))return previous;
 const npc=w.room.npc||w.room.doudouNpc||{x:600,y:360,type:'quest'};
 w.doudouEncounter={stage:'dialogue',timer:0,questId:quest.id,npc:{...npc},enemyId:null,
  dialogue:DOUDOU_CONFIRMATION,damaged:true,hostile:false,rewardDropped:false};
 w.cancelAttack();w.cancelCharge();w.player.invuln=Math.max(w.player.invuln,.1);
 return w.doudouEncounter;
}
function turnHostile(w,state){
 const n=w.enemies.length;w.spawn('chaser',1);const enemy=w.enemies[n];if(!enemy)return;
 configureEnemy(enemy,'scout',w.room);
 const id=uniqueId('doudou-hostile');
 Object.assign(enemy,{id,x:state.npc.x,y:state.npc.y,elite:false,boss:false,doudouHostile:true,
  damagedShell:true,roleName:'故障维修蜂',cd:1,face:Math.PI/2});
 state.stage='hostile';state.timer=0;state.hostile=true;state.enemyId=id;state.hostileAt=w.time;
 w.room.npc=null;w.room.doudouHostile=true;
 w.event('npc-hostile',{questId:state.questId,enemyId:id});
}
export function tickDoudouEncounter(w,dt){
 const state=w.doudouEncounter;if(!state||!doudouCinematicLocked(w))return;
 state.timer+=Math.max(0,Math.min(.1,Number(dt)||0));
 if(state.stage==='dialogue'&&state.timer>=DOUDOU_TIMING.dialogue){
  state.stage='shorting';state.timer=0;w.event('npc-short-circuit',{x:state.npc.x,y:state.npc.y,questId:state.questId});
 }else if(state.stage==='shorting'&&state.timer>=DOUDOU_TIMING.shorting)turnHostile(w,state);
}
export function finishDoudouEncounter(w,enemy,{pacified=false}={}){
 const state=w.doudouEncounter;
 if(!enemy?.doudouHostile||enemy.hp>0&&!(pacified&&enemy.team==='ally')||!state||state.stage!=='hostile'||state.enemyId!==enemy.id)return false;
 const quest=w.profile.quests.find(q=>q.id===state.questId);
 if(!quest||quest.claimed||state.rewardDropped)return false;
 const chip=createChip(w.room.depth+3,['biological'],w.rng);
 setChipQuality(chip,3);
 chip.questReward=true;
 // The reward is a physical drop, so a full bag never blocks or deletes it.
 const drop=scatterLoot(w,'chip',chip,0,enemy.x+20,enemy.y);
 if(!drop)return false;
 for(let i=0;i<5;i++)scatterLoot(w,'coin',null,9,enemy.x,enemy.y);
 state.rewardDropped=true;state.stage='defeated';state.timer=0;state.hostile=false;state.defeatedAt=w.time;
 state.neutralizedBy=pacified?'hack':'combat';if(pacified)enemy.doudouHostile=false;
 w.room.doudouHostile=false;quest.claimed=true;w.profile.doudouCompleted=true;w.profile.doudouStarted=true;w.profile.doudouQuestId=quest.id;
 w.event('npc-defeated',{questId:quest.id,chipId:chip.id});
 return true;
}
