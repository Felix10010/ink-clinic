import {drawLoot} from './loot-art.js';
import {drawActor} from './actors.js';
import {drawVendingMachine} from './npc-vending-art.js';
import {drawFactoryScrapWall} from './factory-scrap-walls.js';
import {drawInkReservoir} from './npc-ink-reservoir.js';
import {drawFactorySpark} from './factory-gate-sparks.js';
export function drawFieldObjects(ctx,w){
 ctx.save();ctx.imageSmoothingEnabled=false;
 for(const c of w.corpses||[]){if(c.boss&&w.factory)continue;ctx.save();ctx.globalAlpha=c.scavenged?.45:.85;ctx.filter='brightness(.42) saturate(.55)';drawActor(ctx,c.actorKind,{x:c.x,y:c.y,height:c.height||(c.boss?78:46),face:c.face||0,time:w.time,owner:c,action:'death',elapsed:Math.max(0,w.time-(c.deathAt??w.time))});ctx.restore();if(!c.scavenged&&Math.hypot(w.player.x-c.x,w.player.y-c.y)<55){ctx.fillStyle='#c7c6a5';ctx.font='8px monospace';ctx.fillText('Q',c.x-3,c.y-16);}}
 drawLoot(ctx,w);
 const npc=w.room?.npc,original=w.room?.doudouNpc;
 if(npc?.type==='merchant')drawVendingMachine(ctx,npc,w.time,!!w.nearNPC());
 else if(npc||original){const p=npc||original;drawFactoryScrapWall(ctx,{x:p.x-63,y:p.y+4,w:126,h:26,variant:2});if(npc){ctx.save();ctx.filter='brightness(.72) saturate(.65)';drawActor(ctx,'drone',{x:npc.x,y:npc.y-7+Math.sin(w.time*2.1)*2,height:31,face:Math.PI/2,time:w.time,owner:npc,action:w.nearNPC()?'interact':'idle'});ctx.restore();if((w.time%3.7)<.36)drawFactorySpark(ctx,{x:npc.x+9,y:npc.y-22,size:23,frame:Math.floor(w.time*20)%8,alpha:.7});}}
 if(npc&&w.nearNPC()){ctx.fillStyle='#fff1c9';ctx.font='10px monospace';ctx.fillText('Q',npc.x-3,npc.y-(npc.type==='merchant'?105:62));}
 if(w.inkReservoir){const tank=w.inkReservoir;drawInkReservoir(ctx,tank,w.time);if(!tank.used&&Math.hypot(w.player.x-tank.x,w.player.y-tank.y)<65){ctx.fillStyle='#a5e4d1';ctx.font='10px monospace';ctx.fillText('Q',tank.x-3,tank.y-81);}}
 ctx.restore();
}
