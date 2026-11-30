import {encounterRoles} from './enemy-roster.js';
import {drawChapterBackdrop} from './scene-art.js';
import {ROOMS} from './model.js';
export const BOSS_ARENA={id:'arena',name:'终末诊疗厅',props:[{x:300,y:270,w:45,h:60,z:65},{x:855,y:270,w:45,h:60,z:65},{x:300,y:550,w:45,h:60,z:65},{x:855,y:550,w:45,h:60,z:65},{x:180,y:420,w:90,h:25,z:26},{x:930,y:420,w:90,h:25,z:26},{x:440,y:180,w:100,h:25,z:26},{x:660,y:180,w:100,h:25,z:26}]};
export function npcRoom(kind,chapter,theme,depth=0,questId){const inkReservoir=kind==='merchant'?{x:735,y:390,used:false}:{x:1060,y:735,used:false};return {id:kind+'-'+chapter,kind,chapter,theme,depth,questId,name:kind==='merchant'?(chapter===3?'守关前 · 自动售货站':'章节交接 · 自动售货站'):kind==='quest-reward'?'维修蜂 · 样本交付站':'故障维修蜂的营地',props:[{x:250,y:300,w:100,h:35,z:25},{x:850,y:300,w:100,h:35,z:25},{x:200,y:550,w:75,h:35,z:20},{x:925,y:550,w:75,h:35,z:20}],inkReservoir,npc:{x:600,y:360,type:kind==='merchant'?'merchant':'quest',inkReservoir}};}
export function journeyRoute(theme='machine',rng=Math.random,{includeDoudou=true}={}){
 const route=[];let depth=0,last='';
 for(let chapter=1;chapter<=3;chapter++){
  for(let i=0;i<3;i++){
   const choices=ROOMS.filter(r=>r.id!==last),base=choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))];last=base.id;
   const challenge=chapter===2&&i===1,prefix=theme==='biological'?['','苔原边境','温室围场','生物试验层'][chapter]:['','旧城仓区','霓虹办公层','云端大厦'][chapter];
   if(chapter===3&&i===2){route.push(npcRoom('merchant',chapter,theme,depth));route.push({...structuredClone(BOSS_ARENA),kind:'boss',sewerHorde:theme==='biological',name:theme==='machine'?'上城守关 · 三箭头重工':'温室守关 · 深渠尸潮',chapter,theme,depth:depth++});}
   else route.push({...structuredClone(base),kind:challenge?'challenge':'combat',tactic:theme==='biological'?'观察近战红圈与冲撞预警；侧闪看破或重型相杀。':'观察瞄准线，绕掩体接近射手；优先处理维修蜂。',name:prefix+' · '+(challenge?'特殊怪物箱庭':base.name),chapter,theme,depth:depth++});
   if(includeDoudou&&chapter===1&&i===1)route.push(npcRoom('npc',chapter,theme,depth));
  }
  if(chapter<3)route.push(npcRoom('merchant',chapter,theme,depth));
 }
 return route;
}
export function roomRoles(room){return encounterRoles(room);}
export function drawJourneyBase(ctx,w){return drawChapterBackdrop(ctx,w);}
// Wall/floor decoration now belongs to the painting. Collision props remain
// independent so no scenery detail creates an invisible obstacle.
export function drawJourneyDetails(){}
export function drawWildDecor(ctx,w,time){const r=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),a,b)};for(let i=0;i<26;i++){const x=25+(i*127)%1140,y=i%2?820+(i%3)*18:25+(i%4)*12;r(x+8,y+12,7,35,'#3a392d');r(x-2,y+2,27,24,'#1d4139');r(x+3,y-7,17,35,'#285542');r(x+5,y-4,6,8,'#587951');}for(let i=0;i<80;i++){const x=130+(i*173)%950,y=140+(i*97)%610;r(x,y,2,7,'#52734a');r(x-2,y+2,6,2,'#648152');if(i%5===0){r(x+9,y-1,5,4,'#d0b67b');r(x+10,y+3,3,3,'#8c9768');}if(i%9===0){r(x+16,y+4,8,4,'#597065');r(x+18,y+3,4,1,'#9caa8c');}}for(const p of w.props){for(let i=0;i<Math.max(1,p.w/20);i++){r(p.x+5+i*18,p.y+p.h+4,5,4,'#263f34');r(p.x+6+i*18,p.y+p.h+2,2,3,'#9ba06c');}}r(110,200,28,40,'#473f32');r(112,202,24,18,'#b5aa79');r(118,208,12,2,'#324f43');r(1030,665,38,12,'#5d5c48');r(1036,660,26,5,'#95aa7b');for(let i=0;i<9;i++){const x=160+i*103,y=795+Math.sin(i)*8;r(x,y,13,3,'#718760');r(x+2,y+3,9,2,'#354c3b');}}
