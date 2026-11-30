// One explosion owns the whole hit. Direct contact never adds a second damage packet.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function blastTargetPoint(target,origin){
 if(!target.hitCapsules?.length)return {x:target.x,y:target.y};
 let best=null,distance=Infinity;
 for(const capsule of target.hitCapsules){
  const dx=capsule.x2-capsule.x1,dy=capsule.y2-capsule.y1,t=clamp(((origin.x-capsule.x1)*dx+(origin.y-capsule.y1)*dy)/(dx*dx+dy*dy||1),0,1),p={x:capsule.x1+dx*t,y:capsule.y1+dy*t},d=Math.hypot(origin.x-p.x,origin.y-p.y)-(capsule.r||0);
  if(d<distance){distance=d;best=p;}
 }
 return best||{x:target.x,y:target.y};
}
function blastLineClear(world,from,to,target){
 const distance=Math.hypot(to.x-from.x,to.y-from.y),steps=Math.max(1,Math.ceil(distance/3));
 for(let i=0;i<steps;i++){
  const u=i/steps,x=from.x+(to.x-from.x)*u,y=from.y+(to.y-from.y)*u;
  for(const prop of world.props||[]){
   if(prop.factoryBarracksBlock&&prop.stationId===target.id)continue;
   if(Math.hypot(x-clamp(x,prop.x,prop.x+prop.w),y-clamp(y,prop.y,prop.y+prop.h))<.7)return false;
  }
  if((world.walls||[]).some(wall=>wall.hp>0&&Math.hypot(x-wall.x,y-wall.y)<6.7))return false;
 }
 return true;
}
export function detonateRocket(world,bullet,directTarget=null){
 if(bullet.exploded)return false;bullet.exploded=true;bullet.t=0;
 const radius=Math.max(1,Number(bullet.blastRadius)||80),point={x:bullet.x,y:bullet.y},direction=Math.atan2(bullet.vy||0,bullet.vx||0),owners=new Set();
 world.effects.push({type:'rocketExplosion',x:point.x,y:point.y,r:radius,a:direction,effect:bullet.weaponSnapshot?.effect||bullet.effect,t:.72,max:.72});
 world.impactShake=Math.max(world.impactShake||0,4);world.event?.('rocket-impact',{x:point.x,y:point.y});
 for(const enemy of world.enemies||[]){
  if(enemy.hp<=0||enemy.team==='ally')continue;
  const owner=enemy.factoryOwner||enemy;if(owners.has(owner))continue;
  if(!(world.targetInRadius?world.targetInRadius(enemy,point,radius):Math.hypot(enemy.x-point.x,enemy.y-point.y)<radius+(enemy.r||0)))continue;
  const target=enemy.factoryBoss&&world.factory?.parts?world.factory.parts.filter(p=>p.hp>0&&!p.destroyed).sort((a,b)=>Math.hypot(blastTargetPoint(a,point).x-point.x,blastTargetPoint(a,point).y-point.y)-Math.hypot(blastTargetPoint(b,point).x-point.x,blastTargetPoint(b,point).y-point.y))[0]||enemy:enemy;
  if(enemy!==directTarget&&owner!==(directTarget?.factoryOwner||directTarget)&&!blastLineClear(world,point,blastTargetPoint(target,point),target))continue;
  owners.add(owner);
  const angle=Math.atan2((target.y??enemy.y)-point.y,(target.x??enemy.x)-point.x);
  if(world.dealWeaponHit)world.dealWeaponHit(enemy,bullet.damage,angle,{weapon:bullet.weaponSnapshot||world.weapon,crit:bullet.critSnapshot||world.combatStats,hitPoint:point,projectileKind:'rocket',explosion:true});
  else world.hurt(enemy,bullet.damage,angle);
 }
 return true;
}
