import {DOUDOU_CONFIRMATION,doudouCollectingLine} from './doudou-encounter.js';
import {RARITIES,CHIP_TYPES,chipLabel,installChip,removeChip,gear,loadoutStats,BAG_CAPACITY,chipSize,addChip,WEAPON_UPGRADE_COSTS} from './gear.js';
import {statIcon,renderStatGrid} from './stat-icons.js';
import {throwMotionStats} from './throw-sidearm.js';
import {nearbyGroundChips,dropBackpackChip,exchangeGroundChip} from './chip-ground.js';
import {weaponAtSlot} from './loadout.js';
const CHIP_SYMBOLS={vital:'+',stride:'»',ink:'●',shell:'◆',power:'ϟ',cycle:'↻',focus:'◎',fatal:'✦'};
const CHIP_ICONS={maxHp:'health',speed:'speed',regen:'ink',armor:'armor',damage:'damage',haste:'rate',critChance:'crit',critMultiplier:'critDamage'};
const CHIP_DESTRUCTION_CONFIRMATION='此举将销毁该槽位的芯片，是否继续';
export function chipStatEntry(c){const d=CHIP_TYPES[c.kind],percent=['damage','haste','critChance','critMultiplier','armor'].includes(d.stat);return {icon:CHIP_ICONS[d.stat],label:d.name,value:'+'+(percent?Math.round(c.value*100):Number(c.value.toFixed(1))),unit:percent?'%':d.unit};}
export function renderChipDetails(container,c,target,installed=false){
 container.replaceChildren();container.classList.remove('chip-mismatch');
 if(!c){const empty=document.createElement('span');empty.className='chip-detail-empty';empty.innerHTML=statIcon('slots');const label=document.createElement('b');label.textContent='选择芯片';empty.append(label);container.append(empty);return;}
 const title=document.createElement('div');title.className='chip-detail-heading';title.style.setProperty('--item-color',RARITIES[c.quality].color);const name=document.createElement('b');name.textContent=CHIP_TYPES[c.kind].name;const targetLabel=document.createElement('span');targetLabel.textContent='通用';title.append(name,targetLabel);container.append(title);
 const grid=document.createElement('div');renderStatGrid(grid,[chipStatEntry(c)]);container.append(grid);
 const foot=document.createElement('div');foot.className='chip-detail-foot';const slots=document.createElement('span');slots.className='chip-slot-pips';slots.setAttribute('aria-label',`连续占用 ${chipSize(c)} 槽`);for(let i=0;i<chipSize(c);i++){const pip=document.createElement('i');pip.style.setProperty('--item-color',RARITIES[c.quality].color);slots.append(pip);}const rule=document.createElement('small');rule.textContent=installed?(target==='body'?'拔出可回收':'拆除会销毁'):'连续占槽';foot.append(slots,rule);container.append(foot);
}
export function renderInventoryStats(container,p,w){
 const stats=loadoutStats(p,w);container.replaceChildren();const heading=document.createElement('div');heading.className='active-weapon-heading';const caption=document.createElement('small');caption.textContent='当前武器';const name=document.createElement('b');name.style.color=RARITIES[w.quality].color;name.textContent=w.name;heading.append(caption,name);container.append(heading);const grid=document.createElement('div');
 const cadence=w.type==='throw'?{icon:'speed',label:'飞行速度',value:Math.round(throwMotionStats(w,stats.weapon.haste).velocity),unit:'像素/秒'}:{icon:'rate',label:'攻速',value:(stats.weapon.haste/w.stats.cooldown).toFixed(2),unit:'/秒'};
 renderStatGrid(grid,[{icon:'coin',label:'零件币',value:p.credits},{icon:'slots',label:'武器接口',value:w.sockets.filter(Boolean).length,unit:'/ '+w.sockets.length},{icon:'damage',label:'伤害',value:Number((w.stats.damage*stats.weapon.damage).toFixed(1))},cadence,{icon:'crit',label:'暴击率',value:Math.round(stats.weapon.critChance*100),unit:'%'},{icon:'critDamage',label:'暴击伤害',value:Math.round(stats.weapon.critMultiplier*100),unit:'%'}]);container.append(grid);
}
export function mountProgressionUI(api){const $=id=>document.getElementById(id);let selected=null,selectedSocket=null,selectedGround=null,groundNotice='',upgradeNotice='',busy=false;
 const groundPanel=document.createElement('section');groundPanel.id='chip-ground-panel';groundPanel.className='chip-ground-panel';groundPanel.hidden=true;groundPanel.setAttribute('aria-label','地面芯片与背包交换');$('chip-selection').after(groundPanel);
 const changed=()=>{const p=api.profile(),i=p.weapons.findIndex(w=>w.uid===p.equipped.uid);if(i>=0)p.weapons[i]=p.equipped;api.world()?.applyLoadout();api.persist();renderInventory();};
 const slotsFor=(p,target)=>target==='body'?p.armSlots:gear(p.equipped).sockets;
 function chipArt(c){const board=document.createElement('span');board.className='circuit-board';board.style.setProperty('--chip-color',RARITIES[c.quality].color);const pins=document.createElement('i');pins.className='circuit-pins';const core=document.createElement('b');core.className='circuit-core';core.textContent=CHIP_SYMBOLS[c.kind]||'◇';const led=document.createElement('i');led.className='circuit-led';board.append(pins,core,led);return board;}
 function boardLabel(c){const e=chipStatEntry(c);return `${e.label} ${e.value}${e.unit} · 通用 · 占 ${chipSize(c)} 槽`;}
 function safeRect(el){return el?.getBoundingClientRect();}
 async function flyChip(c,from,to,discard=false){if(!from||!to)return;const ghost=chipArt(c);ghost.classList.add('chip-flight');ghost.style.cssText+=`;position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;z-index:2147483647;pointer-events:none;`;$('inventory').append(ghost);const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top+to.height/2-from.top-from.height/2;try{const animation=ghost.animate?.([{transform:'translate(0,0) scale(1)',opacity:1},{offset:.35,transform:`translate(${dx*.3}px,${dy*.3-25}px) scale(1.12)`,opacity:1},{transform:`translate(${dx}px,${dy}px) scale(${discard ? .15 : .78})`,opacity:discard?0:1}],{duration:discard?480:560,easing:'cubic-bezier(.25,.8,.3,1)',fill:'forwards'});if(animation)await animation.finished.catch(()=>{});}finally{ghost.remove();}}
 async function plug(index,id=selected){
  if(busy||!id)return;
  const p=api.profile(),target=$('chip-target').value,c=p.backpack.find(c=>c.id===id);if(!c)return;
  const slots=p.equipped.sockets||[],size=chipSize(c),overlaps=target==='weapon'&&Number.isInteger(index)&&index>=0&&index+size<=slots.length&&slots.slice(index,index+size).some(Boolean);
  if(overlaps&&!window.confirm(CHIP_DESTRUCTION_CONFIRMATION))return;
  let connected=false;const from=safeRect([...$('chip-bag').querySelectorAll('.bag-chip')].find(b=>b.dataset.chip===id));
  try{const result=installChip(p,target,index,id);connected=true;busy=true;selected=null;selectedSocket=index;changed();const socket=$('chip-slots').querySelector(`[data-slot="${index}"]`);socket?.classList.add('is-installing');await flyChip(c,from,safeRect(socket));socket?.classList.remove('is-installing');api.toast(result.destroyed?'接口接通，旧武器芯片已销毁':result.returned?'接口接通，旧身体芯片已放回背包':'芯片已锁入接口');}catch(e){api.toast(e.message);}finally{busy=false;renderInventory();if(connected)$('chip-slots').querySelector(`[data-slot="${index}"]`)?.classList.add('is-connected');}
 }
 async function unplug(target=$('chip-target').value,index=selectedSocket){
  if(busy||index===null)return;
  const p=api.profile(),slots=target==='body'?p.armSlots:(p.equipped.sockets||[]),c=slots[index];if(!c)return;
  if(target==='weapon'&&!window.confirm(CHIP_DESTRUCTION_CONFIRMATION))return;
  const from=safeRect($('chip-slots').querySelector(`[data-slot="${slots.findIndex(v=>v?.id===c.id)}"]`));
  try{removeChip(p,target,index);busy=true;selectedSocket=null;changed();const destination=target==='body'?[...$('chip-bag').querySelectorAll('.bag-chip')].find(b=>b.dataset.chip===c.id):$('backpack-shell');destination?.classList.add('is-arriving');await flyChip(c,from,safeRect(destination),target==='weapon');destination?.classList.remove('is-arriving');api.toast(target==='body'?'已拔出，芯片放回背包':'已拆除，武器芯片已销毁');}catch(e){api.toast(e.message);}finally{busy=false;renderInventory();}
 }
 async function putDownSelected(){
  if(busy||!selected)return;const world=api.world(),id=selected,from=safeRect([...$('chip-bag').querySelectorAll('.bag-chip')].find(button=>button.dataset.chip===id));
  try{const {chip}=dropBackpackChip(world,id);busy=true;selected=null;selectedSocket=null;selectedGround=id;groundNotice='';changed();const destination=groundPanel.querySelector(`[data-ground-chip="${id}"]`);await flyChip(chip,from,safeRect(destination));}
  catch(error){groundNotice=error.message;}finally{busy=false;renderInventory();}
 }
 async function takeGroundChip(id){
  if(busy)return;const world=api.world(),profile=api.profile(),bagChip=profile.backpack.find(chip=>chip.id===selected);
  selectedGround=id;selectedSocket=null;
  if(!bagChip&&profile.backpack.length>=BAG_CAPACITY){groundNotice='选择背包芯片交换';renderInventory();return;}
  const from=safeRect([...groundPanel.querySelectorAll('[data-ground-chip]')].find(button=>button.dataset.groundChip===id));
  try{const result=exchangeGroundChip(world,id,bagChip?.id||null);busy=true;selected=result.chip.id;selectedGround=result.returned?.id||null;groundNotice='';changed();const destination=[...$('chip-bag').querySelectorAll('.bag-chip')].find(button=>button.dataset.chip===result.chip.id);await flyChip(result.chip,from,safeRect(destination));}
  catch(error){groundNotice=error.message;}finally{busy=false;renderInventory();}
 }
 function renderGroundChips(){
  const world=api.world(),p=api.profile();groundPanel.replaceChildren();groundPanel.hidden=!world||world.ended;if(groundPanel.hidden){selectedGround=null;groundNotice='';return;}
  const drops=nearbyGroundChips(world);if(selectedGround&&!drops.some(drop=>drop.item.id===selectedGround))selectedGround=null;
  const heading=document.createElement('div');heading.className='ground-chip-heading';const label=document.createElement('b');label.textContent='脚边';const count=document.createElement('span');count.textContent=String(drops.length).padStart(2,'0');heading.append(label,count);
  const putDown=document.createElement('button');putDown.type='button';putDown.className='chip-put-down';putDown.innerHTML=statIcon('slots');const putDownLabel=document.createElement('span');putDownLabel.textContent='放到脚边';putDown.append(putDownLabel);putDown.disabled=busy||!selected;putDown.onclick=putDownSelected;heading.append(putDown);groundPanel.append(heading);
  const grid=document.createElement('div');grid.className='ground-chip-grid';
  for(const drop of drops){
   const chip=drop.item,entry=chipStatEntry(chip),button=document.createElement('button');button.type='button';button.className='ground-chip-card'+(selectedGround===chip.id?' ground-chip-selected':'');button.dataset.groundChip=chip.id;button.style.setProperty('--chip-color',RARITIES[chip.quality].color);button.title=boardLabel(chip);button.disabled=busy;
   const art=chipArt(chip),copy=document.createElement('span');copy.className='ground-chip-copy';const name=document.createElement('b');name.textContent=CHIP_TYPES[chip.kind].name;const stat=document.createElement('span');stat.className='ground-chip-stat';stat.innerHTML=statIcon(entry.icon);stat.append(document.createTextNode(`${entry.value}${entry.unit}`));const slots=document.createElement('small');slots.innerHTML=statIcon('slots');slots.append(document.createTextNode(String(chipSize(chip))));stat.append(slots);copy.append(name,stat);
   const action=document.createElement('span');action.className='ground-chip-action';action.textContent=selected?'交换':p.backpack.length<BAG_CAPACITY?'拾取':'选择交换';button.setAttribute('aria-label',action.textContent+' '+boardLabel(chip));button.append(art,copy,action);button.onclick=()=>takeGroundChip(chip.id);grid.append(button);
  }
  if(!drops.length){const empty=document.createElement('span');empty.className='ground-chip-empty';empty.textContent='—';grid.append(empty);}groundPanel.append(grid);
  const notice=document.createElement('span');notice.className='ground-chip-notice';notice.setAttribute('role','status');notice.textContent=groundNotice;notice.hidden=!groundNotice;groundPanel.append(notice);
 }
function renderDevice(){
 const p=api.profile(),w=gear(p.equipped),target=$('chip-target').value,slots=slotsFor(p,target),rail=$('chip-slots'),chosen=p.backpack.find(c=>c.id===selected);
 $('chip-target').disabled=busy;$('implant-device').classList.toggle('weapon-device',target==='weapon');$('implant-device').classList.toggle('maintenance-busy',busy);$('device-label').textContent=target==='body'?'ARM / 04':`WEAPON / 0${slots.length}`;rail.style.setProperty('--slot-count',slots.length);rail.replaceChildren();
 if(selectedSocket!==null&&!slots[selectedSocket])selectedSocket=null;
 for(let i=0;i<slots.length;i++){
  const c=slots[i],button=document.createElement('button'),anchor=c?slots.findIndex(v=>v?.id===c.id):i;
  button.type='button';button.dataset.slot=String(i);button.className='physical-socket'+(c?' occupied':'')+(selectedSocket!==null&&c&&slots[selectedSocket]?.id===c.id?' socket-selected':'');
  button.style.setProperty('--chip-color',c?RARITIES[c.quality].color:'#71aaa3');button.setAttribute('aria-label',`接口 ${i+1}，${c?boardLabel(c):'空槽'}`);button.title=c?boardLabel(c):`空接口 ${i+1}`;
  const contacts=document.createElement('i');contacts.className='socket-contacts';button.append(contacts);
  if(c&&i===anchor){
   const card=chipArt(c);card.classList.add('installed-board');card.style.setProperty('--occupied-slots',chipSize(c));card.style.height=`calc(${chipSize(c)*100}% + ${(chipSize(c)-1)*12}px)`;button.append(card);button.classList.add('chip-anchor');button.draggable=true;
   button.ondragstart=e=>{if(busy){e.preventDefault();return;}e.dataTransfer.setData('application/x-ink-installed',JSON.stringify({target,index:anchor}));e.dataTransfer.effectAllowed=target==='body'?'move':'none';};
  }else if(c)button.classList.add('chip-continuation');
  const n=document.createElement('span');n.className='socket-number';n.textContent=String(i+1).padStart(2,'0');button.append(n);
  button.onclick=()=>{if(busy)return;if(selected){plug(i);return;}selectedSocket=c?anchor:null;renderInventory();};
  button.ondragover=e=>{if(busy)return;if(e.dataTransfer.types.includes('application/x-ink-chip')){e.preventDefault();e.dataTransfer.dropEffect='move';button.classList.add('socket-drop');}};
  button.ondragleave=()=>button.classList.remove('socket-drop');
  button.ondrop=e=>{e.preventDefault();button.classList.remove('socket-drop');const id=e.dataTransfer.getData('application/x-ink-chip');if(id)plug(i,id);};rail.append(button);
 }
 const c=selectedSocket!==null?slots[selectedSocket]:null;$('chip-unplug').disabled=busy||!c;$('chip-unplug').textContent=target==='body'?'拔出芯片':'拆除芯片';
 $('slot-rule').textContent=target==='body'?'4 个接口 · 拔出可回收':`${w.sockets.length} 个接口 · 拆除会销毁`;
}
function renderInventory(){
 const p=api.profile(),w=gear(p.equipped),target=$('chip-target').value;if(selected&&!p.backpack.some(c=>c.id===selected))selected=null;
 renderDevice();$('bag-capacity').textContent=`${p.backpack.length} / ${BAG_CAPACITY}`;$('bag-capacity').classList.toggle('bag-full',p.backpack.length>=BAG_CAPACITY);
 const bag=$('chip-bag');bag.replaceChildren();
 for(let i=0;i<BAG_CAPACITY;i++){
  const c=p.backpack[i],pocket=document.createElement('div');pocket.className='bag-pocket'+(c?' filled':'');const stitch=document.createElement('span');stitch.className='pocket-number';stitch.textContent=String(i+1).padStart(2,'0');pocket.append(stitch);
  if(c){
   const b=document.createElement('button');b.type='button';b.className='bag-chip'+(selected===c.id?' selected':'');b.dataset.chip=c.id;b.setAttribute('aria-label',boardLabel(c));b.title=boardLabel(c);b.style.setProperty('--chip-color',RARITIES[c.quality].color);b.append(chipArt(c));
   const type=document.createElement('span');type.className='chip-target-badge';type.textContent='芯';b.append(type);
   if(chipSize(c)>1){const size=document.createElement('span');size.className='chip-size-badge';size.textContent=`${chipSize(c)}槽`;b.append(size);}
   b.disabled=busy;b.onclick=()=>{selected=selected===c.id?null:c.id;selectedSocket=null;groundNotice='';renderInventory();};
   b.draggable=true;b.ondragstart=e=>{if(busy){e.preventDefault();return;}selected=c.id;selectedSocket=null;renderDevice();renderChipDetails($('chip-selection'),c,target);e.dataTransfer.setData('application/x-ink-chip',c.id);e.dataTransfer.effectAllowed='move';};pocket.append(b);
  }else{const empty=document.createElement('span');empty.className='empty-pocket-mark';empty.textContent='·';pocket.append(empty);}
  bag.append(pocket);
 }
 bag.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-ink-installed')){e.preventDefault();e.dataTransfer.dropEffect='move';$('backpack-shell').classList.add('bag-drop');}};
 bag.ondragleave=()=>$('backpack-shell').classList.remove('bag-drop');
 bag.ondrop=e=>{e.preventDefault();$('backpack-shell').classList.remove('bag-drop');try{const data=JSON.parse(e.dataTransfer.getData('application/x-ink-installed')||'null');if(data?.target==='body')unplug(data.target,data.index);else if(data)api.toast('武器芯片拆除会销毁，请使用拆除按钮');}catch{api.toast('无法识别该芯片');}};
 const chosen=p.backpack.find(c=>c.id===selected),installed=selectedSocket!==null?slotsFor(p,target)[selectedSocket]:null;
 const groundChip=nearbyGroundChips(api.world()).find(drop=>drop.item.id===selectedGround)?.item;
 renderChipDetails($('chip-selection'),chosen||installed||groundChip,target,!!installed);renderGroundChips();renderInventoryStats($('inventory-status'),p,w);
 $('quest-progress').textContent=p.quests.filter(q=>!q.claimed).map(q=>`${q.name} ${q.progress}/${q.goal}${q.ready?' · 可领取':''}`).join(String.fromCharCode(10));
 const legacy=$('legacy-chip-storage');legacy.replaceChildren();legacy.hidden=!p.legacyChips?.length;
 if(p.legacyChips?.length){
  const note=document.createElement('p');note.textContent=`寄存 ${p.legacyChips.length} 枚${api.world()?' · 诊所领取':''}`;legacy.append(note);
  if(!api.world()){const take=document.createElement('button');take.type='button';take.textContent='取回一枚芯片';take.disabled=busy||p.backpack.length>=BAG_CAPACITY;take.onclick=()=>{const c=p.legacyChips[0];if(c&&addChip(p,c)){p.legacyChips.shift();changed();}};legacy.append(take);}
 }
}
 $('chip-target').onchange=()=>{if(busy)return;selected=null;selectedSocket=null;renderInventory();};$('chip-unplug').onclick=()=>unplug();
 function renderWeaponUpgrades(box,w,p){
  const section=document.createElement('section');section.className='vending-upgrades';const title=document.createElement('h3');title.textContent='武器接口扩展';section.append(title);
  for(const index of [0,1]){
   const weapon=weaponAtSlot(p,index);if(!weapon)continue;
   const quality=weapon.quality??0,next=RARITIES[Math.min(4,quality+1)],price=WEAPON_UPGRADE_COSTS[quality];
   const row=document.createElement('div');row.className='vending-upgrade-row';row.style.setProperty('--quality-color',RARITIES[quality].color);
   const mount=document.createElement('span');mount.className='upgrade-mount';mount.textContent=String(index+1);
   const copy=document.createElement('span');copy.className='upgrade-copy';const name=document.createElement('b');name.textContent=weapon.name;const preview=document.createElement('span');preview.className='upgrade-preview';
   for(const [i,rarity] of (quality>=4?[RARITIES[quality]]:[RARITIES[quality],next]).entries()){
    if(i){const arrow=document.createElement('span');arrow.textContent='→';preview.append(arrow);}
    const sockets=document.createElement('span');sockets.className='upgrade-quality-slots';sockets.style.color=rarity.color;sockets.innerHTML=statIcon('slots');sockets.append(document.createTextNode(String(rarity.slots)));sockets.title=`${rarity.name} · ${rarity.slots} 个接口`;preview.append(sockets);
   }
   copy.append(name,preview);const upgrade=document.createElement('button');upgrade.type='button';upgrade.disabled=busy||quality>=4||p.credits<price;upgrade.innerHTML=statIcon('coin');upgrade.append(document.createTextNode(quality>=4?'—':String(price)));upgrade.title=quality>=4?'最高品质':`升级到${next.name}，${price} 零件币`;upgrade.setAttribute('aria-label',`武器 ${index+1}：${upgrade.title}`);
   upgrade.onclick=()=>{try{const result=w.upgradeWeaponQuality(weapon.uid);upgradeNotice='';changed();api.onWeaponUpgrade?.(result);renderNPC();}catch(error){upgradeNotice=error.message;renderNPC();}};
   row.append(mount,copy,upgrade);section.append(row);
  }
  const notice=document.createElement('span');notice.className='upgrade-notice';notice.setAttribute('role','status');notice.textContent=upgradeNotice;notice.hidden=!upgradeNotice;section.append(notice);box.append(section);
 }
 function renderNPC(){
  const w=api.world(),p=api.profile();if(!w?.nearNPC())return;
  const box=$('npc-content'),merchant=w.room.kind==='merchant';box.replaceChildren();
  $('npc-title').textContent=merchant?'算盘 · 自动售货机':'维修蜂';
  $('npc-wallet').hidden=!merchant;$('npc-wallet').textContent=merchant?'零件币 '+p.credits:'';
  const close=$('npc-dialog').querySelector('[data-close="npc-dialog"]');if(close)close.textContent=merchant?'结束交易':'结束对话';
  if(merchant){
   renderWeaponUpgrades(box,w,p);
   for(const [i,o]of w.shopStock.entries()){
    const b=document.createElement('button');b.className='weapon-entry';b.textContent=o.sold?'已售出':(o.kind==='chip'?chipLabel(o.item):RARITIES[o.item.quality].name+' · '+o.item.name+' / '+o.item.sockets.length+' 槽')+' — '+o.price+' 币';b.disabled=o.sold;
    b.onclick=()=>{try{w.buy(i);Object.assign(w.room.npc,{vendingState:'dispense',vendingStarted:w.time});api.persist();renderNPC();api.toast('已放入背包/武器仓库')}catch(e){api.toast(e.message)}};box.append(b);
   }
   const title=document.createElement('p');title.textContent='回收背包芯片（已安装芯片不会被出售）';box.append(title);
   for(const c of p.backpack){const b=document.createElement('button');b.textContent='出售 '+chipLabel(c)+' +'+(5*(c.quality+1))+' 币';b.onclick=()=>{try{w.sellChip(c.id);Object.assign(w.room.npc,{vendingState:'recycle',vendingStarted:w.time});api.persist();renderNPC()}catch(e){api.toast(e.message)}};box.append(b);}
   return;
  }
  const line=document.createElement('p');
  if(w.room.kind==='quest-reward'){
   line.textContent=DOUDOU_CONFIRMATION;box.append(line);
   if(w.claimQuest())api.persist();
  }else{
   const quest=w.acceptQuest()||p.quests.find(q=>!q.claimed);line.textContent=doudouCollectingLine(quest);box.append(line);if(quest)api.persist();
  }
 }
 function selectGroundChip(id){selectedGround=id;selected=null;selectedSocket=null;groundNotice='';renderInventory();}
 return {renderInventory,renderNPC,selectGroundChip};}
