import {preloadFactoryArt} from './factory-boss-art.js';
import {preloadFactoryWarehouse} from './factory-warehouse.js';
import {preloadExplosionArt} from './explosion-art.js';
import {preloadHordeArt} from './sewer-horde-art.js';
import {preloadOrdinarySceneArt} from './scene-art.js';
import {preloadVendingArt} from './npc-vending-art.js';
import {preloadInkReservoirArt} from './npc-ink-reservoir.js';
import {preloadFactoryBarracksArt} from './factory-barracks-art.js';
import {preloadFactoryScrapArt} from './factory-scrap-walls.js';
import {preloadBossChest} from './boss-chest.js';
import {ACTOR_ASSETS,ACTOR_WALK_ATLASES,ACTOR_ACTION_ATLASES,preloadActors,resetFailedActorLoads} from './actors.js';
import {WEAPON_ATLASES} from './weapon-raster.js';
import {preloadWeaponArt} from './weapon-art.js';
export const GAME_ASSET_URLS=[...new Set([...Object.values(ACTOR_ASSETS),...Object.values(ACTOR_WALK_ATLASES).map(a=>a.src),...Object.values(ACTOR_ACTION_ATLASES).map(a=>a.src),...WEAPON_ATLASES.map(a=>a.src),'assets/ui/tactical-markers-v1.png','assets/boss/factory-approved-body.png','assets/boss/factory-approved-logo-source.png','assets/scenes/clinic-imagenation.png','assets/scenes/chapters-v1.png'])];
let prepared=null,ready=false,attempt=0,lastProgress=null;
const subscribers=new Set();
export function warmImage(src){return new Promise((resolve,reject)=>{const im=new Image(),timer=setTimeout(()=>{im.onload=im.onerror=null;reject(Error('素材读取超时：'+src));},15000);im.onload=()=>{clearTimeout(timer);resolve(im);};im.onerror=()=>{clearTimeout(timer);reject(Error('素材读取失败：'+src));};im.src=src;});}
export function prepareGameAssets(progress=()=>{}){
 const total=GAME_ASSET_URLS.length+2;
 if(ready){progress({done:total,total,label:'素材已就绪',detail:'使用已缓存的动作与配件。'});return Promise.resolve();}
 subscribers.add(progress);
 if(lastProgress)progress(lastProgress);
 if(!prepared){
  resetFailedActorLoads();
  const serial=++attempt;
  const report=value=>{if(serial!==attempt)return;lastProgress=value;for(const callback of subscribers)callback(value);};
  prepared=(async()=>{
   let done=0;
   await Promise.all(GAME_ASSET_URLS.map(async src=>{await warmImage(src);report({done:++done,total,label:'读取像素素材',detail:src.split('/').pop()});}));
   report({done,total,label:'整理动作关键帧',detail:'正在处理角色和怪物图集。'});
   const actors=await preloadActors(),failed=actors.find(a=>a.error);
   if(failed)throw Error(failed.error);
   report({done:++done,total,label:'装配武器配件',detail:'正在对齐握柄、头部、枪体与弹夹。'});
   await preloadWeaponArt();await preloadFactoryArt();await Promise.all([preloadBossChest(),preloadFactoryBarracksArt(),preloadFactoryScrapArt(),preloadFactoryWarehouse(),preloadExplosionArt(),preloadHordeArt(),preloadVendingArt(),preloadInkReservoirArt(),preloadOrdinarySceneArt(),warmImage('assets/ui/evac-flare-marker-v1.png')]);ready=true;
   report({done:++done,total,label:'准备完成',detail:'即将进入箱庭。'});
  })().catch(error=>{if(serial===attempt){++attempt;prepared=null;lastProgress=null;}throw error;});
 }
 return prepared.finally(()=>subscribers.delete(progress));
}
export const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
