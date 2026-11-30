import {weaponAngle,meleeGroundContact} from './animation.js';

// The renderer and the shot simulation share this exact pixel-space transform.
// Each sprite declares its grip, cutting point and local attack axis. All callers
// use this transform: a new head never silently changes which end faces forward.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function weaponSpriteGeometry(weapon={}){
 const size=weapon.spriteSize||128,b=weapon.spriteBounds||{x:0,y:0,w:size,h:size},anchor=weapon.anchor||weapon.gripAnchor||{x:.5,y:.84};
 return {size,bounds:b,anchor:{x:clamp(anchor.x*size,b.x,b.x+b.w),y:clamp(anchor.y*size,b.y,b.y+b.h)},factor:30*(weapon.scale||weapon.stats?.scale||1)/Math.max(1,b.w,b.h)};
}
export function weaponLocalRotation(weapon,angle=0){
 const axis=weapon?.attackAxis;return angle-(axis&&Math.hypot(axis.x,axis.y)>.001?Math.atan2(axis.y,axis.x):-Math.PI/2);
}
export function weaponPointAt(weapon,pose,point){
 const g=weaponSpriteGeometry(weapon),a=weaponLocalRotation(weapon,pose.angle),dx=(point.x*g.size-g.anchor.x)*g.factor,dy=(point.y*g.size-g.anchor.y)*g.factor;
 return {x:pose.x+dx*Math.cos(a)-dy*Math.sin(a),y:pose.y+dx*Math.sin(a)+dy*Math.cos(a)};
}
export function meleeFacing(player,time=0){return player.swingUntil>time&&Number.isFinite(player.swingFace)?player.swingFace:(player.face||0);}
export function heldMeleePose(player,weapon,time=0,{impact=false,combo=null}={}){
 const face=meleeFacing(player,time),offset=impact?0:weaponAngle(weapon.type,player,time),heavy=weapon.type==='hammer'||weapon.type==='sword'&&(combo?.step||player.swordComboStep)===3;
 const ground=heavy?(impact?1:meleeGroundContact(weapon.type,player,time)):0,tip=weapon.strikePoint||weapon.tip||{x:.5,y:.08},g=weaponSpriteGeometry(weapon);
 const nativeTip=Math.hypot(tip.x*g.size-g.anchor.x,tip.y*g.size-g.anchor.y)*g.factor;
 // Sword reach and the drawn cutting edge share one radius. Keep hammer mass
 // fixed while its shockwave gains range from charge.
 const comboRange=combo?.range||(player.swordComboStep===3?1.10:player.swordComboStep===2?1.03:1),desired=weapon.type==='sword'?Math.max(12,(weapon.stats?.range||nativeTip)*comboRange-11):nativeTip;
 const scale=(weapon.scale||weapon.stats?.scale||1)*(nativeTip>.001?desired/nativeTip:1),art={...weapon,scale};
 const lift=heavy&&!impact?Math.min(1,Math.abs(offset)/1.35)*12:0;
 const pose={x:player.x+Math.cos(face)*11,y:player.y+Math.sin(face)*11-9*(1-ground)-lift,angle:face+offset,face,ground,art};
 pose.contact=weaponPointAt(art,pose,tip);pose.radius=Math.hypot(pose.contact.x-pose.x,pose.contact.y-pose.y);return pose;
}
export function meleeImpactGeometry(player,weapon,time=0,{combo=null}={}){
 const pose=heldMeleePose(player,weapon,time,{impact:true,combo});
 return {pose,face:pose.face,contact:pose.contact,trailOrigin:{x:pose.x,y:pose.y},visualRadius:pose.radius};
}
export function heldGunPose(player,weapon,time=0){
 const angle=(player.face||0)+weaponAngle('gun',player,time),recoil=player.attack>0?4*Math.sin(Math.PI*Math.min(1,player.attack/.22)):0;
 return {x:Math.round(player.x+Math.cos(angle)*(11-recoil)),y:Math.round(player.y-9+Math.sin(angle)*(8-recoil)),angle};
}
export function gunMuzzle(player,weapon,time=0){
 const pose=heldGunPose(player,weapon,time),point=weaponPointAt(weapon,pose,weapon.muzzle||{x:.5,y:.08});
 return {...point,angle:pose.angle};
}
export function clearShotLine(world,from,to,radius=1){
 const distance=Math.hypot(to.x-from.x,to.y-from.y),steps=Math.max(1,Math.ceil(distance/2));
 for(let i=0;i<=steps;i++){const u=i/steps;if(world.obstacle?.(from.x+(to.x-from.x)*u,from.y+(to.y-from.y)*u,radius))return false;}return true;
}
export function safeMuzzleOrigin(world,radius=1){
 const p=world.player,muzzle=gunMuzzle(p,world.weapon,world.time),start={x:p.x,y:p.y-9},distance=Math.hypot(muzzle.x-start.x,muzzle.y-start.y),steps=Math.max(1,Math.ceil(distance/2));
 let previous=start;
 for(let i=0;i<=steps;i++){
  const u=i/steps,point={x:start.x+(muzzle.x-start.x)*u,y:start.y+(muzzle.y-start.y)*u};
  if(world.obstacle?.(point.x,point.y,radius))return {...previous,muzzle,blocked:true};
  const enemy=world.enemies?.find(e=>e.hp>0&&e.team!=='ally'&&Math.hypot(point.x-e.x,point.y-e.y)<(e.r||8)+radius);
  // A target inside the visible barrel must not be skipped by the spawn offset.
  if(enemy)return {...point,muzzle,blocked:false,intercept:enemy};
  previous=point;
 }
 return {...muzzle,muzzle,blocked:false};
}
export function addMuzzleFlash(world,origin=gunMuzzle(world.player,world.weapon,world.time)){
 world.effects.push({type:'muzzle',x:origin.x,y:origin.y,a:world.player.face,t:.065,max:.065,effect:world.weapon.effect,body:world.weapon.body||world.weapon.handle});
}
export function heldSpinPose(player,weapon){
 const angle=player.face||0,hand={x:Math.round(player.x),y:Math.round(player.y-9)},grip={image:weapon.grip,scale:1.3,anchor:weapon.gripAnchor||{x:.5,y:.9},attackAxis:weapon.gripAxis||{x:0,y:-1},spriteBounds:weapon.gripBounds,spriteSize:weapon.spriteSize||128};
 let center={x:hand.x+Math.cos(angle)*22,y:hand.y+Math.sin(angle)*22};
 if(weapon.rotorCenter&&weapon.gripBounds)center=weaponPointAt(grip,{...hand,angle},weapon.rotorCenter);
 return {hand,center,angle,grip};
}
