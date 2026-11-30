// Each carried throwing weapon owns one returning projectile and its own clock.
// Haste accelerates both flight directions; it never shortens the launch delay.
import {loadoutStats} from './gear.js';
import {weaponAtSlot} from './loadout.js';

const states=new WeakMap();
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
export function throwMotionStats(weapon,haste=1){
 const scale=Math.max(.1,Number(weapon?.stats?.scale)||1),factor=clamp(Number(haste)||1,.25,8);
 return {velocity:165/Math.pow(scale,.25)*factor,returnSpeed:200/Math.pow(scale,.2)*factor,cooldown:Math.max(.08,Number(weapon?.stats?.cooldown)||.65),haste:factor};
}
export function throwOwnerUID(projectile){return projectile.ownerUID||projectile.weaponSnapshot?.uid;}
export function hasOwnedThrow(world,uid){return (world.bullets||[]).some(b=>b.kind==='throw'&&!b.enemy&&b.t>0&&throwOwnerUID(b)===uid);}
function cinematic(world){
 return !!(world.factory?.grabbed||['breach','dying','defeated'].includes(world.factory?.stage)||['intro','extract','complete'].includes(world.horde?.stage)||['dialogue','shorting'].includes(world.doudouEncounter?.stage));
}
function visible(world,enemy){
 const player=world.player,dx=enemy.x-player.x,dy=enemy.y-player.y,distance=Math.hypot(dx,dy);
 // End at the target silhouette; a solid barracks' own collision must not hide
 // its door from the sidearm while a wall between player and door still does.
 const reach=Math.max(0,distance-Math.min(64,enemy.r||8)-3),steps=Math.max(1,Math.ceil(reach/5));
 for(let i=1;i<=steps;i++){const d=reach*i/steps,u=distance?d/distance:0;if(world.obstacle?.(player.x+dx*u,player.y+dy*u,2))return false;}
 const bounds=world.offhandViewBounds;
 if(bounds&&(enemy.x<bounds.x||enemy.x>bounds.x+bounds.w||enemy.y<bounds.y||enemy.y>bounds.y+bounds.h))return false;
 return true;
}
export function tickOffhandThrow(world,profile,dt){
 if(!world||!profile||!world.player||world.ended||world.player.hp<=0||cinematic(world)||world.room?.npc)return null;
 if(!Number.isFinite(dt)||dt<=0||!Array.isArray(profile.weaponSlots)||!Array.isArray(profile.weapons))return null;
 let state=states.get(world);if(!state){state={lastTime:world.time,cooldowns:new Map()};states.set(world,state);}
 const now=Number(world.time)||0,elapsed=Math.max(0,now-state.lastTime);state.lastTime=now;
 // A redraw during pause must not launch a projectile or consume a cooldown.
 if(elapsed<=0)return null;
 for(const[uid,left]of state.cooldowns)state.cooldowns.set(uid,Math.max(0,left-Math.min(elapsed,.08)));
 const source=weaponAtSlot(profile,profile.activeWeaponSlot===1?0:1);
 if(!source||source.type!=='throw'||!source.uid||hasOwnedThrow(world,source.uid)||(state.cooldowns.get(source.uid)||0)>0)return null;
 const range=Math.max(30,Number(source.stats?.range)||180),player=world.player;
 const targets=(world.enemies||[]).filter(enemy=>enemy.hp>0&&enemy.team!=='ally'&&!enemy.recorded&&(!enemy.factoryBoss&&!enemy.factoryPart||world.factory?.stage==='combat')&&(world.targetInRadius?world.targetInRadius(enemy,player,range):Math.hypot(enemy.x-player.x,enemy.y-player.y)<=range+(enemy.r||8))&&visible(world,enemy));
 const target=targets.sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];if(!target)return null;
 const mods=loadoutStats(profile,source).weapon,snapshot={...source,stats:{...source.stats},sockets:[...(source.sockets||[])]},motion=throwMotionStats(snapshot,mods.haste),angle=Math.atan2(target.y-player.y,target.x-player.x),scale=Number(snapshot.stats.scale)||1;
 const bullet={x:player.x+Math.cos(angle)*13,y:player.y+Math.sin(angle)*13,vx:Math.cos(angle)*motion.velocity,vy:Math.sin(angle)*motion.velocity,t:2,damage:snapshot.stats.damage*mods.damage,kind:'throw',offhand:true,ownerUID:source.uid,weaponSnapshot:snapshot,critSnapshot:{...mods},r:6*Math.sqrt(scale),bulletScale:1,scale,enemy:false,a:angle,image:snapshot.image,phase:'out',traveled:0,outDistance:Math.min(range,Math.max(35,Math.hypot(target.x-player.x,target.y-player.y)+(target.r||8)*.4)),returnSpeed:motion.returnSpeed,hitsOut:new Set(),hitsReturn:new Set()};
 (world.bullets??=[]).push(bullet);state.cooldowns.set(source.uid,motion.cooldown);
 world.event?.('throw',{offhand:true,ownerUID:source.uid,weapon:snapshot});return bullet;
}
