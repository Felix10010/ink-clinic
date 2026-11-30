import {BAG_CAPACITY,initInventory,normalizeChip} from './gear.js';

export const CHIP_INTERACTION_RADIUS=80;
const separation=42;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const isChip=drop=>drop?.kind==='chip'&&drop.item&&!drop.collected;

export function nearbyGroundChips(world,radius=CHIP_INTERACTION_RADIUS){
 if(!world?.player)return [];
 return (world.lootDrops||[]).filter(drop=>isChip(drop)&&distance(drop,world.player)<=radius)
  .sort((a,b)=>distance(a,world.player)-distance(b,world.player));
}

// A discarded or exchanged chip stays down until the player deliberately leaves
// it, instead of being pulled straight back into the bag on the next frame.
export function canAutoPickupGroundChip(world,drop){
 if(!isChip(drop)||!drop.manualPickupLock)return true;
 if(distance(drop,world.player)<=60)return false;
 drop.manualPickupLock=false;return true;
}

function playable(world){
 if(!world?.player||!world.profile||world.ended)throw Error('探索中才可放下或交换芯片');
 return initInventory(world.profile);
}
function placement(world,origin,ignore=null){
 const occupied=(world.lootDrops||[]).filter(drop=>isChip(drop)&&drop!==ignore);
 const candidates=[];
 for(const radius of [0,42,60,78,102,130])for(let i=0;i<(radius?16:1);i++){
  const angle=Math.PI/8*i;
  candidates.push({x:Math.max(50,Math.min(1150,origin.x+Math.cos(angle)*radius)),y:Math.max(55,Math.min(845,origin.y+Math.sin(angle)*radius))});
 }
 const point=candidates.find(point=>distance(point,world.player)<CHIP_INTERACTION_RADIUS-2&&!world.obstacle?.(point.x,point.y,10)&&occupied.every(drop=>distance(drop,point)>=separation));
 if(!point)throw Error('附近没有可放置芯片的空地');
 return point;
}
function groundDrop(chip,point){
 return {kind:'chip',item:normalizeChip(chip),value:0,...point,vx:0,vy:0,z:0,vz:0,
  age:.5,rest:true,manualPickupLock:true,inventoryDropped:true};
}
function pulse(world,point){world.lootPulses||=[];world.lootPulses.push({x:point.x,y:point.y,t:.35});}

// This moves an already-owned chip. It is not a newly generated room drop and
// must never increment roomChipDrops or alter guardian reward identifiers.
export function dropBackpackChip(world,chipId){
 const profile=playable(world),index=profile.backpack.findIndex(chip=>chip.id===chipId);
 if(index<0)throw Error('芯片已不在背包中');
 const point=placement(world,{x:world.player.x+36,y:world.player.y+20});
 const [chip]=profile.backpack.splice(index,1),drop=groundDrop(chip,point);
 world.lootDrops||=[];world.lootDrops.push(drop);pulse(world,point);
 return {chip,drop};
}

// No chip is destroyed: the exact incoming object goes into the bag and the
// exact outgoing object takes its place on the floor, with both IDs intact.
export function exchangeGroundChip(world,groundChipId,backpackChipId=null){
 const profile=playable(world),drop=nearbyGroundChips(world).find(item=>item.item.id===groundChipId);
 if(!drop)throw Error('请靠近地面芯片');
 const bagIndex=backpackChipId===null?-1:profile.backpack.findIndex(chip=>chip.id===backpackChipId);
 if(backpackChipId!==null&&bagIndex<0)throw Error('选中的芯片已不在背包中');
 if(bagIndex<0&&profile.backpack.length>=BAG_CAPACITY)throw Error('选择一枚背包芯片进行交换');
 const chip=normalizeChip(drop.item);
 const owned=[...profile.backpack,...profile.armSlots,...profile.guardianStash,...(profile.legacyChips||[]),...(profile.equipped?.sockets||[]),...(profile.weapons||[]).flatMap(weapon=>weapon.sockets||[])];
 if(owned.some(item=>item?.id===chip.id))throw Error('该芯片已在库存中');
 const outgoing=bagIndex>=0?profile.backpack[bagIndex]:null;
 const point=outgoing?placement(world,drop,drop):null;
 if(bagIndex>=0)profile.backpack[bagIndex]=chip;else profile.backpack.push(chip);
 const dropIndex=world.lootDrops.indexOf(drop);
 if(outgoing)world.lootDrops[dropIndex]=groundDrop(outgoing,point);else world.lootDrops.splice(dropIndex,1);
 pulse(world,drop);
 return {chip,returned:outgoing,drop:outgoing?world.lootDrops[dropIndex]:null,swapped:!!outgoing};
}
