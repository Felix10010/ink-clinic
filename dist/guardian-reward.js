import {gear,createChip,setChipQuality,initInventory,addChip,BAG_CAPACITY,uniqueId} from './gear.js';
import {loot} from './model.js';

const isGuardian=w=>w?.room?.kind==='boss'&&!w.tutorial;
const inventoryChips=profile=>[
 ...(profile.backpack||[]),...(profile.armSlots||[]),...(profile.guardianStash||[]),
 ...(profile.legacyChips||[]),...(profile.equipped?.sockets||[]),
 ...(profile.weapons||[]).flatMap(weapon=>weapon.sockets||[]),
].filter(Boolean);
function unlockParts(profile,weapon){
 const gun=weapon.type==='gun';
 for(const [key,id] of [[gun?'bodies':'handles',weapon.handle],[gun?'magazines':'heads',weapon.head]])
  if(id)profile[key]=[...new Set([...(profile[key]||[]),id])];
}

// Called before the red chest scatters its guaranteed pair. The exact pair is
// retained, so walking out without collecting it never rerolls or duplicates it.
export function registerGuardianReward(world,weapon,chip,{groundIssued=true}={}){
 if(!isGuardian(world))return null;
 if(world.guardianReward)return world.guardianReward;
 const id=world.guardianRewardId||uniqueId('guardian-clear');
 gear(weapon,4);setChipQuality(chip,4);
 weapon.guardianRewardId=id;chip.guardianRewardId=id;chip.bossGuaranteed=true;
 world.guardianRewardId=id;
 return world.guardianReward={id,weapon,chip,groundIssued};
}

function prepareReward(world){
 if(world.guardianReward)return world.guardianReward;
 const drops=world.lootDrops||[];
 const weaponDrop=drops.find(drop=>drop.kind==='weapon'&&drop.item?.quality===4);
 const chipDrop=drops.find(drop=>drop.kind==='chip'&&drop.item?.bossGuaranteed);
 // Compatibility for an already-open chest in the current session.
 const collectedWeapon=world.reward?.quality===4?world.reward:null;
 const pool={handles:[],heads:[],bodies:[],magazines:[],weapons:[]};
 const weapon=weaponDrop?.item||collectedWeapon||loot(pool,world.rng||Math.random,world.room.depth);
 const chip=chipDrop?.item||createChip(world.room.depth,['machine','biological'].filter(tag=>tag===(world.room.theme||'machine')),world.rng||Math.random);
 return registerGuardianReward(world,weapon,chip,{groundIssued:!!chipDrop});
}

// Finish-room settlement is deliberately separate from pickup. Machine chest
// pickup and sewer-aircraft extraction both resolve to one permanent reward.
export function settleGuardianReward(profile,world){
 if(!isGuardian(world))return null;
 if(world.guardianSettlement)return {...world.guardianSettlement,settledNow:false};
 initInventory(profile);profile.weapons??=[];profile.guardianReceipts??=[];
 const reward=prepareReward(world);
 const previous=profile.guardianReceipts.find(receipt=>receipt.id===reward.id);
 if(previous){
  world.guardianSettlement={...previous,weapon:reward.weapon,chip:reward.chip,settledNow:false};
  return world.guardianSettlement;
 }
 let storedWeapon=profile.equipped?.uid===reward.weapon.uid?profile.equipped:profile.weapons.find(weapon=>weapon.uid===reward.weapon.uid);
 const weaponStored=!storedWeapon;
 if(!storedWeapon){storedWeapon=gear(reward.weapon,4);profile.weapons.push(storedWeapon);}
 else if(!profile.weapons.some(weapon=>weapon.uid===storedWeapon.uid))profile.weapons.push(storedWeapon);
 unlockParts(profile,storedWeapon);

 const chip=reward.chip,alreadyOwned=inventoryChips(profile).some(item=>item.id===chip.id);
 const onGround=(world.lootDrops||[]).some(drop=>drop.kind==='chip'&&drop.item?.id===chip.id&&!drop.collected);
 let chipDestination;
 if(alreadyOwned)chipDestination=profile.guardianStash.some(item=>item.id===chip.id)?'reserve':'owned';
 else if(reward.groundIssued&&!onGround)chipDestination='claimed'; // It may already be installed, sold, or consumed.
 else if(addChip(profile,chip))chipDestination='backpack';
 else{profile.guardianStash.push(chip);chipDestination='reserve';}

 // Ordinary boss-room chips reserve one of the two drops for this gold chip.
 if(!reward.groundIssued)world.roomChipDrops=Math.min(2,(world.roomChipDrops||0)+1);
 world.lootDrops=(world.lootDrops||[]).filter(drop=>
  !(drop.kind==='weapon'&&drop.item?.uid===reward.weapon.uid||drop.kind==='chip'&&drop.item?.id===chip.id));
 const receipt={id:reward.id,theme:world.room.theme||'machine',weaponUid:storedWeapon.uid,chipId:chip.id,chipDestination};
 profile.guardianReceipts.push(receipt);
 profile.guardianReceipts=profile.guardianReceipts.slice(-32);
 world.guardianSettlement={...receipt,weapon:storedWeapon,chip,weaponStored,settledNow:true};
 return world.guardianSettlement;
}

// The reserve is clinic storage, not an extra field bag. A full five-chip bag
// requires an explicit exchange; the returned chip is kept in the reserve.
export function claimGuardianChip(profile,chipId,swapChipId=null){
 initInventory(profile);
 const reserveIndex=profile.guardianStash.findIndex(chip=>chip.id===chipId);
 if(reserveIndex<0)throw Error('待领取芯片不存在');
 const chip=profile.guardianStash[reserveIndex];
 if(profile.backpack.length<BAG_CAPACITY){
  profile.guardianStash.splice(reserveIndex,1);profile.backpack.push(chip);
  return {chip,returned:null,swapped:false};
 }
 const bagIndex=profile.backpack.findIndex(item=>item.id===swapChipId);
 if(bagIndex<0)throw Error('背包已满，请选择一枚背包芯片交换');
 const returned=profile.backpack[bagIndex];
 profile.backpack[bagIndex]=chip;profile.guardianStash[reserveIndex]=returned;
 return {chip,returned,swapped:true};
}
