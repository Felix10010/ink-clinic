import {EFFECTS} from './model.js';
import {RARITIES,loadoutStats} from './gear.js';
import {renderStatGrid} from './stat-icons.js';
import {gunSpreadDegrees} from './gun-ballistics.js';
import {throwMotionStats} from './throw-sidearm.js';

const ACTIONS={sword:'挥砍',hammer:'重锤',throw:'回旋投掷',spin:'旋转',gun:'枪械'};
const number=(value,digits=1)=>Number.isFinite(value)?String(Number(value.toFixed(digits))):'—';

export function forgeStatEntries(weapon,profile=null){
 const s=weapon.stats,mods=loadoutStats(profile||{armSlots:[]},weapon).weapon;
 const damage=s.damage*mods.damage,rate=(weapon.type==='throw'?1:mods.haste)/s.cooldown;
 const entries=[{icon:'damage',label:'伤害',value:number(damage)},{icon:'rate',label:'攻速',value:number(rate),unit:'次/秒'}];
 if(weapon.type==='gun')entries.push(
  {icon:'ammo',label:'弹匣容量',value:number(s.magazine,0)},
  {icon:'spread',label:'散布全角',value:number(gunSpreadDegrees(s,mods.damage,mods.haste)),unit:'°'},
  {icon:'spread',label:'枪体稳定角',value:number(s.baseSpread??s.spread),unit:'°'},
  {icon:'reload',label:'换弹',value:number(s.reloadTime),unit:'秒'},
  {icon:'bullet',label:'弹丸直径',value:number(s.bulletRadius*2)},
 );
 if(weapon.type==='gun'&&s.projectileKind==='rocket')entries.push({icon:'speed',label:'弹丸速度',value:number(s.projectileSpeed,0),unit:'像素/秒'},{icon:'range',label:'爆炸半径',value:number(s.blastRadius,0)});
 if(weapon.type==='throw'){const motion=throwMotionStats(weapon,mods.haste);entries.push({icon:'speed',label:'出程速度',value:number(motion.velocity,0),unit:'像素/秒'},{icon:'speed',label:'返程速度',value:number(motion.returnSpeed,0),unit:'像素/秒'});}
 entries.push({icon:'range',label:'攻击范围',value:number(s.range,0)});
 if(weapon.type==='hammer')entries.push(
  {icon:'charge',label:'满蓄伤害',value:number(damage*2.75)},
  {icon:'range',label:'满蓄范围',value:number(s.range*1.9,0)},
  {icon:'charge',label:'蓄力时长',value:2,unit:'秒'},
 );
 entries.push(
  {icon:'crit',label:'暴击率',value:number(mods.critChance*100),unit:'%'},
  {icon:'critDamage',label:'暴击伤害',value:number(mods.critMultiplier*100),unit:'%'},
  {icon:'slots',label:'扩展槽',value:weapon.sockets?.length??RARITIES[weapon.quality??0].slots},
 );
 return entries;
}

export function renderForgeStats(container,weapon,profile=null){
 const doc=container.ownerDocument||document,color=RARITIES[weapon.quality??0].color;
 const heading=doc.createElement('h3');heading.className='forge-weapon-name';heading.textContent=weapon.name;
 const traits=doc.createElement('div');traits.className='forge-traits';
 const effect=EFFECTS[weapon.effect];
 const counter=weapon.type==='throw'?'追踪回收':weapon.type==='gun'?'看破':weapon.headTag==='heavy'?'相杀':'看破 · 双击';
 for(const [text,kind]of[[ACTIONS[weapon.type]||weapon.type,'action'],[effect?.name||'物理','effect'],[counter,'counter']]){
  const tag=doc.createElement('span');tag.className='forge-trait forge-trait-'+kind;tag.textContent=text;
  if(kind==='effect')tag.style.setProperty('--effect-color',effect?.color||color);
  traits.append(tag);
 }
 const grid=doc.createElement('div');grid.className='forge-stat-grid';
 container.style.setProperty('--weapon-color',color);container.closest?.('#forge')?.style.setProperty('--weapon-color',color);
 container.replaceChildren(heading,traits,grid);
 renderStatGrid(grid,forgeStatEntries(weapon,profile),'forge-stats');
 return grid;
}
