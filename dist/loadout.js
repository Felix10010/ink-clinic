// Carry two owned weapons; storage remains separate from the two active mounts.
export function rememberWeapon(profile,weapon){
 profile.weapons??=[];const at=profile.weapons.findIndex(w=>w.uid===weapon.uid);
 if(at<0)profile.weapons.push(weapon);else profile.weapons[at]=weapon;
 return weapon;
}
export function ensureLoadout(profile){
 rememberWeapon(profile,profile.equipped);
 const owned=new Map(profile.weapons.map(w=>[w.uid,w])),old=profile.weaponSlots;owned.set(profile.equipped.uid,profile.equipped);profile.weapons=[...owned.values()];
 const slots=Array.from({length:2},(_,i)=>typeof old?.[i]==='string'&&owned.has(old[i])?old[i]:null);
 if(slots[0]&&slots[0]===slots[1])slots[1]=null;
 if(!slots.some(Boolean))slots[0]=profile.equipped.uid;
 let active=profile.activeWeaponSlot===1?1:0;if(!slots[active])active=slots[0]?0:1;
 profile.weaponSlots=slots;profile.activeWeaponSlot=active;profile.equipped=owned.get(slots[active]);
 return profile;
}
export function weaponAtSlot(profile,index){
 const uid=profile.weaponSlots?.[index];return uid?(profile.equipped?.uid===uid?profile.equipped:profile.weapons.find(w=>w.uid===uid))||null:null;
}
// A found weapon fills the free second mount before replacing the active one.
// An already carried UID always stays in its existing mount instead of cloning.
export function droppedWeaponTargetSlot(profile,weapon=null){
 ensureLoadout(profile);
 const carried=weapon?.uid?profile.weaponSlots.indexOf(weapon.uid):-1;
 if(carried>=0)return carried;
 if(!profile.weaponSlots[1])return 1;
 if(!profile.weaponSlots[0])return 0;
 return profile.activeWeaponSlot;
}
export function assignWeaponToSlot(profile,weapon,index=profile.activeWeaponSlot){
 ensureLoadout(profile);index=index===1?1:0;rememberWeapon(profile,weapon);
 const other=1-index,previous=profile.weaponSlots[index];
 if(profile.weaponSlots[other]===weapon.uid)profile.weaponSlots[other]=previous===weapon.uid?null:previous;
 profile.weaponSlots[index]=weapon.uid;profile.activeWeaponSlot=index;profile.equipped=weapon;
 return weapon;
}
export function selectWeaponSlot(profile,index){
 if(index!==0&&index!==1)return null;ensureLoadout(profile);const weapon=weaponAtSlot(profile,index);
 if(!weapon)return null;profile.activeWeaponSlot=index;profile.equipped=weapon;return weapon;
}
export class WeaponBeltState{
 constructor(){this.states=new Map();}
 capture(world){const p=world.player;this.states.set(world.weapon.uid,{ammo:p.ammo,reload:p.reload,reloadMax:p.reloadMax,cooldown:p.cooldown});}
 equip(world,weapon){
  this.capture(world);world.cancelAttack?.();world.cancelCharge();world.equipWeapon(weapon);
  const p=world.player,s=this.states.get(weapon.uid),capacity=weapon.stats.magazine||18;
  p.ammo=s?Math.max(0,Math.min(capacity,s.ammo)):capacity;
  p.reload=s?.reload||0;p.reloadMax=s?.reloadMax||weapon.stats.reloadTime||1.5;p.cooldown=s?.cooldown||0;
  p.attack=0;p.swingUntil=0;return weapon;
 }
}
export const CREATIONS=[{id:'wall',name:'墨水墙',cost:4},{id:'spike',name:'墨刺',cost:6},{id:'bomb',name:'墨水炸弹',cost:24},{id:'turret',name:'自动炮台',cost:35}];
export function scrollCreation(current,delta){if(!Number.isFinite(delta)||!delta)return current;const i=Math.max(0,CREATIONS.findIndex(c=>c.id===current));return CREATIONS[(i+(delta>0?1:-1)+CREATIONS.length)%CREATIONS.length].id;}
