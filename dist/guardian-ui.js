import {RARITIES,CHIP_TYPES,BAG_CAPACITY} from './gear.js';
import {claimGuardianChip} from './guardian-reward.js';
import {chipStatEntry} from './progression-ui.js';
import {renderStatGrid} from './stat-icons.js';

function chipCard(chip){
 const card=document.createElement('article');card.className='guardian-chip';card.style.setProperty('--rarity',RARITIES[chip.quality].color);
 const name=document.createElement('b');name.textContent=CHIP_TYPES[chip.kind].name;name.style.color=RARITIES[chip.quality].color;
 const stats=document.createElement('div');renderStatGrid(stats,[chipStatEntry(chip)]);card.append(name,stats);return card;
}
export function renderGuardianReserve(container,{profile,persist,toast,onChange=()=>{}}){
 container.replaceChildren();const p=profile(),chips=p.guardianStash||[];container.hidden=!chips.length;if(!chips.length)return;
 const heading=document.createElement('h3');heading.textContent='守关奖励 · 芯片储备';container.append(heading);
 for(const chip of chips){
  const card=chipCard(chip),full=p.backpack.length>=BAG_CAPACITY,select=document.createElement('select');
  select.setAttribute('aria-label','选择换回储备的背包芯片');
  if(full)for(const bagChip of p.backpack){const option=document.createElement('option');option.value=bagChip.id;option.textContent=CHIP_TYPES[bagChip.kind].name;option.style.color=RARITIES[bagChip.quality].color;select.append(option);}
  const button=document.createElement('button');button.textContent=full?'交换入背包':'领取到背包';
  button.onclick=()=>{try{claimGuardianChip(p,chip.id,full?select.value:null);persist();renderGuardianReserve(container,{profile,persist,toast,onChange});onChange();}catch(error){toast(error.message);}};
  if(full)card.append(select);card.append(button);container.append(card);
 }
}
export function renderGuardianSettlement(container,settlement){
 container.replaceChildren();container.hidden=!settlement;if(!settlement)return;
 const weapon=document.createElement('b');weapon.className='guardian-weapon';weapon.style.color=RARITIES[4].color;weapon.textContent=settlement.weapon.name;
 const chip=chipCard(settlement.chip),caption=document.createElement('small');
 caption.textContent=settlement.chipDestination==='reserve'?'已存入诊所芯片储备':settlement.chipDestination==='claimed'?'芯片已领取':'芯片已保留';chip.append(caption);container.append(weapon,chip);
}
