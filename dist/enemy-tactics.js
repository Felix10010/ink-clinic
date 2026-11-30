import {clearLine,navigateToward} from './navigation.js';

function facePlayer(e,p){e.face=Math.atan2(p.y-e.y,p.x-e.x);}
function orbit(w,e,p,radius,speed,dt){
 const a=Math.atan2(e.y-p.y,e.x-p.x),side=e.orbitSign||(e.orbitSign=(Math.floor(e.x+e.y)%2?1:-1));
 const target={x:p.x+Math.cos(a+side*.5)*radius,y:p.y+Math.sin(a+side*.5)*radius};
 if(!w.obstacle(target.x,target.y,e.r))navigateToward(w,e,target,speed,dt);
 else navigateToward(w,e,p,speed,dt);
 facePlayer(e,p);
}

export function tickExtraEnemy(w,e,dt,{warn,moveToward}){
 const p=w.player,d=Math.hypot(p.x-e.x,p.y-e.y),visible=clearLine(w,e,p);
 switch(e.role){
  case 'bulwark':
   facePlayer(e,p);
   if(d>48||!visible)moveToward(w,e,p,e.speed,dt);
   else if(e.cd<=0){warn(w,e,'slam',{x:e.x,y:e.y,r:47,delay:.65,damage:16});e.cd=2.6;}
   return true;
  case 'breacher':
   if(!visible||d>155)moveToward(w,e,p,e.speed,dt);
   else if(d<90)moveToward(w,e,p,e.speed,dt,true);
   else if(e.cd>0)orbit(w,e,p,125,e.speed*.65,dt);
   if(visible&&d<205&&e.cd<=0){warn(w,e,'shot',{delay:.5,count:5,spread:.105,speed:195,damage:6,length:260});e.cd=2.5;}
   return true;
  case 'lobber':
   // A launcher can lob over cover, but it must move into a reachable range.
   if(d>285)moveToward(w,e,p,e.speed,dt);
   else if(d<125)moveToward(w,e,p,e.speed,dt,true);
   else if(e.cd>0)orbit(w,e,p,220,e.speed*.6,dt);
   if(d>=95&&d<310&&e.cd<=0){warn(w,e,'grenade',{delay:1.15,r:43,damage:17,length:310});e.cd=3.7;}
   return true;
  case 'suppressor':
   if(!visible||d>300)moveToward(w,e,p,e.speed,dt);
   else if(d<150)moveToward(w,e,p,e.speed,dt,true);
   else orbit(w,e,p,225,e.speed,dt);
   if(visible&&d<350&&e.cd<=0){warn(w,e,'shot',{delay:.8,count:7,spread:.065,speed:175,damage:5,length:400});e.cd=3.4;}
   return true;
  case 'scout':
   if(!visible||d>280)moveToward(w,e,p,e.speed,dt);
   else orbit(w,e,p,165,e.speed,dt);
   if(visible&&d<325&&e.cd<=0){warn(w,e,'shot',{delay:.42,count:1,speed:220,damage:7,length:360});e.cd=1.75;}
   return true;
  case 'leaper':
   if(d>200||!clearLine(w,e,p,e.r))moveToward(w,e,p,e.speed,dt);
   else if(e.cd<=0){warn(w,e,'leap',{delay:.62,damage:14,width:17,length:180});e.cd=3.0;}
   return true;
  case 'burstpod':
   if(d>130||!visible)moveToward(w,e,p,e.speed,dt);
   else if(e.cd<=0){warn(w,e,'nova',{x:e.x,y:e.y,r:120,delay:.92,count:8,speed:115,damage:8});e.cd=3.6;}
   return true;
  case 'weaver':{
   const children=w.enemies.filter(o=>o.hp>0&&o.parentSummoner===e);
   if((e.summonCount||0)<2&&children.length<2&&w.enemies.filter(o=>o.hp>0&&o.team==='enemy').length<24&&e.summonCd<=0){
    warn(w,e,'summon',{x:e.x,y:e.y,r:42,delay:1.05,damage:0});e.summonCd=6;e.cd=Math.max(e.cd,1.8);
   }else if(!visible||d>320)moveToward(w,e,p,e.speed,dt);
   else if(d<180)moveToward(w,e,p,e.speed,dt,true);
   else if(e.cd<=0){warn(w,e,'shot',{delay:.85,count:1,speed:125,damage:9,length:370});e.cd=3.1;}
   return true;
  }
  case 'skitter':
   if(d>e.r+14||!visible)moveToward(w,e,p,e.speed,dt);
   else if(e.cd<=0){warn(w,e,'slam',{x:e.x,y:e.y,r:25,delay:.32,damage:6});e.cd=1.5;}
   return true;
  default:return false;
 }
}

export function fireExtra(w,t,e,{hitPlayer,configureEnemy}){
 if(t.kind==='grenade'){
  w.effects.push({type:'shock',x:t.x,y:t.y,r:t.r,t:.4,max:.4});
  if(Math.hypot(w.player.x-t.x,w.player.y-t.y)<t.r+8&&clearLine(w,t,w.player,1))hitPlayer(w,t.damage*(e.damageMultiplier??1),{owner:e,kind:'shot'});
  w.event('hammer');return true;
 }
 if(t.kind==='nova'){
  const offset=t.angle*.35;
  for(let i=0;i<t.count;i++){const a=offset+i*Math.PI*2/t.count;w.bullets.push({x:e.x,y:e.y,vx:Math.cos(a)*t.speed,vy:Math.sin(a)*t.speed,t:3.5,enemy:true,owner:e,tint:'#d6d977',r:4,damage:t.damage*(e.damageMultiplier??1)});}
  w.effects.push({type:'shock',x:e.x,y:e.y,r:28,t:.3,max:.3});w.event('enemySpit');return true;
 }
 if(t.kind==='leap'){
  e.charge={angle:t.angle,time:.34,total:.34,damage:t.damage,speed:440,leap:true};return true;
 }
 if(t.kind==='summon'){
  if((e.summonCount||0)>=2||w.enemies.filter(o=>o.hp>0&&o.team==='enemy').length>=24)return true;
  const index=w.enemies.length;w.spawn('chaser',1);const child=w.enemies[index];if(!child)return true;
  configureEnemy(child,'skitter',w.room);child.parentSummoner=e;child.x=e.x+(e.summonCount%2?-38:38);child.y=e.y+22;child.cd=.8;
  w.placeEnemy?.(child,index);e.summonCount=(e.summonCount||0)+1;
  w.effects.push({type:'shock',x:child.x,y:child.y,r:20,t:.35,max:.35});w.event('enemySpit');return true;
 }
 return false;
}
