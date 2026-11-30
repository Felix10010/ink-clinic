// Later chapters mix duties rather than only adding health to the same enemy.
// Every role maps to an existing approved animated silhouette.
export const EXTRA_ROLES={
 bulwark:{name:'折板盾卫',tag:'machine',hp:170,speed:25,r:13,art:'machine',mark:'shield',color:'#8cd8e6'},
 breacher:{name:'破门散弹兵',tag:'machine',hp:100,speed:39,r:11,art:'machine',mark:'shotgun',color:'#f6bc77'},
 lobber:{name:'抛投清洁机',tag:'machine',hp:85,speed:31,r:11,art:'machine',mark:'grenade',color:'#edbd69'},
 suppressor:{name:'巡弋压制机',tag:'machine',hp:105,speed:43,r:11,art:'machine',mark:'burst',color:'#b6a1f4'},
 scout:{name:'巡针飞蜂',tag:'machine',hp:45,speed:62,r:8,art:'drone',mark:'scout',color:'#f6b878',scale:.88},
 leaper:{name:'弹簧墨团',tag:'biological',hp:70,speed:43,r:10,art:'biological',mark:'leap',color:'#7de4c7',scale:.9},
 burstpod:{name:'鼓腹喷囊',tag:'biological',hp:115,speed:29,r:12,art:'biological',mark:'nova',color:'#e4cd7b',scale:1.12},
 weaver:{name:'孢子织者',tag:'biological',hp:90,speed:27,r:11,art:'classic',mark:'summon',color:'#c9a5e9'},
 skitter:{name:'跳脚墨螨',tag:'biological',hp:32,speed:73,r:7,art:'biological',mark:'skitter',color:'#a5dd89',scale:.66},
};

export function encounterRoles(room){
 if(room.kind==='boss')return ['boss'];
 if(room.theme==='biological'){
  if(room.kind==='challenge')return ['charger','leaper','burstpod','weaver','gardener','skitter'];
  if(room.chapter===1)return ['stalker','skitter','spitter','leaper','charger'];
  if(room.chapter===2)return ['leaper','burstpod','gardener','stalker','weaver','skitter'];
  return ['charger','weaver','burstpod','gardener','leaper','skitter','spitter'];
 }
 if(room.kind==='challenge')return ['bulwark','breacher','lobber','suppressor','scout','medic','sniper'];
 if(room.chapter===1)return ['gunner','stalker','scout','breacher','medic'];
 if(room.chapter===2)return ['bulwark','sniper','lobber','medic','suppressor','scout'];
 return ['suppressor','bulwark','lobber','scout','sniper','breacher','medic'];
}

export function encounterCount(room){
 if(room.kind==='boss')return 1;
 return room.kind==='challenge'?Math.min(16,10+room.chapter):Math.min(15,6+room.chapter*2+Math.floor((room.depth||0)/3));
}

export function enemyDamageMultiplier(e,incomingAngle){
 if(e.role!=='bulwark'||e.windup>0||e.recovery>0||e.status?.panic>0)return 1;
 const facing=e.face||0,angle=incomingAngle+Math.PI-facing;
 return Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<.95?.4:1;
}
