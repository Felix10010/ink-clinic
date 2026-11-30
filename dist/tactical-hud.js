import {RARITIES,CHIP_TYPES} from './gear.js';
import {ROOM_EXIT,roomExitAvailable} from './room-exit.js';
import {GREEN_NAVIGATION_ASSET,drawPaintedGreenMarker,drawRoomExitIndicator} from './room-fixtures.js';
export const EVAC_FLARE_MARKER_ASSET=GREEN_NAVIGATION_ASSET;
let markers=null;
function markerImage(){if(!markers&&typeof Image!=='undefined'){markers=new Image();markers.src='assets/ui/tactical-markers-v1.png';}return markers?.complete&&markers.naturalWidth?markers:null;}
export function worldToScreen(p,r){const z=r.zoom||1,W=r.canvas.width,H=r.canvas.height;return {x:(p.x-r.camera.x-W/2)*z+W/2,y:(p.y-r.camera.y-H/2)*z+H/2};}
export function remainingTargets(w){return (w.enemies||[]).filter(e=>e.hp>0&&e.team==='enemy'&&!e.factoryPart&&!e.factoryGenerator&&(!e.factoryBoss||w.factory?.stage==='combat'));}
function marker(c,p,index,angle,size){const im=markerImage();if(!im)return;c.save();c.translate(p.x,p.y);c.rotate(angle+Math.PI/2);const cw=im.naturalWidth/2;c.drawImage(im,index*cw,0,cw,im.naturalHeight,-size/2,-size/2,size,size);c.restore();}
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function evacHudBounds(r){
 const W=r.canvas.width;let y=108;
 // Main game places its canvas HUD below the DOM room card. Standalone
 // review has no room card and uses the same default as drawHordeHUD.
 if(typeof document!=='undefined'){
  const room=document.querySelector('#hud:not([hidden]) .room'),scene=r.canvas.getBoundingClientRect?.(),box=room?.getBoundingClientRect();
  if(box?.height&&scene?.height)y=Math.max(y,(box.bottom-scene.top+10)*r.canvas.height/scene.height);
 }
 return {x:(W-232)/2,y,w:232,h:83};
}
function insideExpanded(point,rect,padding){return point.x>=rect.x-padding&&point.x<=rect.x+rect.w+padding&&point.y>=rect.y-padding&&point.y<=rect.y+rect.h+padding;}
function evacScreenAnchor(goal,origin,r,size){
 const W=r.canvas.width,H=r.canvas.height,left=24,right=W-24,top=92,bottom=Math.max(top,H-80),padding=size/2+7;
 const visible=goal.x>=left&&goal.x<=right&&goal.y>=top&&goal.y<=bottom;
 let p;
 if(visible)p={x:clamp(goal.x,left,right),y:clamp(goal.y-60,top,bottom)};
 else{
  const start={x:clamp(origin.x,left,right),y:clamp(origin.y,top,bottom)},dx=goal.x-start.x,dy=goal.y-start.y;
  const sx=dx>0?(right-start.x)/dx:dx<0?(left-start.x)/dx:Infinity,
   sy=dy>0?(bottom-start.y)/dy:dy<0?(top-start.y)/dy:Infinity,t=Math.max(0,Math.min(sx,sy));
  p={x:clamp(start.x+dx*t,left,right),y:clamp(start.y+dy*t,top,bottom)};
 }
 const hud=evacHudBounds(r);
 if(insideExpanded(p,hud,padding)){
  // Keep an onscreen marker above the flare while shifting it sideways out
  // of the five-second progress display. Its tip still aims at the flare.
  const candidates=[hud.x-padding,hud.x+hud.w+padding].filter(x=>x>=left&&x<=right);
  if(candidates.length)p.x=candidates.sort((a,b)=>Math.abs(a-goal.x)-Math.abs(b-goal.x))[0];
 }
 const map={x:W-137,y:139,w:128,h:98};
 if(insideExpanded(p,map,padding)){
  if(visible)p.x=clamp(map.x-padding,left,right);
  else p.y=clamp(map.y+map.h+padding,top,bottom);
 }
 return p;
}
export function drawEvacFlareIndicator(c,w,r){
 if(w.horde?.stage!=='evac'||!w.horde.flare||w.ended)return false;
 const goal=worldToScreen(w.horde.flare,r),origin=worldToScreen(w.player,r),size=42,p=evacScreenAnchor(goal,origin,r,size),
  angle=Math.atan2(goal.y-p.y,goal.x-p.x);
 return drawPaintedGreenMarker(c,p,angle,size);
}
export function drawTacticalHUD(c,w,r){
 drawTacticalHUDBase(c,w,r);
 if(roomExitAvailable(w)){
  const point={x:r.canvas.width-134+ROOM_EXIT.x/1200*122,y:142+ROOM_EXIT.y/900*92};
  drawPaintedGreenMarker(c,point,Math.PI/2,13);
 }
 if(w.horde?.stage==='evac'&&w.horde.flare&&!w.ended){
  const x=Math.round(r.canvas.width-134+w.horde.flare.x/1200*122),y=Math.round(142+w.horde.flare.y/900*92);
  c.save();c.fillStyle='#7bffad';
  // A small green rim remains readable when the player is on the flare.
  c.fillRect(x-4,y-4,8,1);c.fillRect(x-4,y+3,8,1);c.fillRect(x-4,y-3,1,6);c.fillRect(x+3,y-3,1,6);c.fillRect(x-1,y-1,2,2);c.restore();
 }
}
function drawTacticalHUDBase(c,w,r){const W=r.canvas.width,H=r.canvas.height,targets=remainingTargets(w),origin=worldToScreen(w.player,r);c.save();c.imageSmoothingEnabled=false;
 if(targets.length>0&&targets.length<=3)for(const e of targets){const p=worldToScreen(e,r);if(p.x>=16&&p.x<W-16&&p.y>=75&&p.y<H-55)continue;const dx=p.x-origin.x,dy=p.y-origin.y,s=Math.min(dx>0?(W-24-origin.x)/dx:dx<0?(24-origin.x)/dx:Infinity,dy>0?(H-80-origin.y)/dy:dy<0?(92-origin.y)/dy:Infinity);marker(c,{x:origin.x+dx*s,y:origin.y+dy*s},0,Math.atan2(dy,dx),38);}
 drawRoomExitIndicator(c,w,r);
 drawEvacFlareIndicator(c,w,r);
 const mx=W-134,my=142,mw=122,mh=92;c.fillStyle='#07131ce8';c.fillRect(mx-3,my-3,mw+6,mh+6);c.strokeStyle='#537b7e';c.lineWidth=1;c.strokeRect(mx-3,my-3,mw+6,mh+6);const point=p=>({x:mx+p.x/1200*mw,y:my+p.y/900*mh});c.fillStyle='#4c6470';for(const p of w.props||[])c.fillRect(mx+p.x/1200*mw,my+p.y/900*mh,Math.max(2,p.w/1200*mw),Math.max(2,p.h/900*mh));for(const e of targets){const p=point(e);c.fillStyle=e.boss?'#ffa45e':'#ec6079';c.fillRect(p.x-1,p.y-1,e.boss?4:2,e.boss?4:2);}for(const g of w.factory?.generators||[]){if(g.hp<=0)continue;const p=point(g);c.fillStyle='#f6bc65';c.fillRect(p.x-2,p.y-2,4,4);}if(w.chest){const p=point(w.chest);c.fillStyle='#f8d16a';c.fillRect(p.x-2,p.y-1,4,3);}const p=point(w.player);c.fillStyle='#b1fff0';c.fillRect(p.x-2,p.y-2,4,4);c.strokeStyle='#9fcac844';const z=r.zoom||1;c.strokeRect(mx+(r.camera.x+(W-W/z)/2)/1200*mw,my+(r.camera.y+(H-H/z)/2)/900*mh,W/z/1200*mw,H/z/900*mh);c.restore();}
export function drawChipOverlay(c,w,r){c.save();c.imageSmoothingEnabled=false;for(const d of w.lootDrops||[]){if(d.kind!=='chip')continue;const p=worldToScreen({x:d.x,y:d.y-d.z},r),color=RARITIES[d.item.quality]?.color||'#d7dce4';c.fillStyle='#050f18';c.fillRect(p.x-10,p.y-8,20,16);c.fillStyle=color;c.fillRect(p.x-7,p.y-5,14,10);c.fillRect(p.x-9,p.y+9,18,2);for(let i=0;i<3;i++){c.fillRect(p.x-5+i*5,p.y-10,2,3);c.fillRect(p.x-5+i*5,p.y+7,2,2);}c.fillStyle='#264b4d';c.fillRect(p.x-4,p.y-3,8,6);const lift=3+Math.sin((w.time||0)*4)*2;c.fillStyle=color;c.fillRect(p.x-2,p.y-17-lift,4,3);const aim=w.input.aim;if(aim&&Math.hypot(aim.x-d.x,aim.y-(d.y-d.z))<22){const info=CHIP_TYPES[d.item.kind],name=info?.name||'芯片',x=Math.max(8,Math.min(r.canvas.width-181,p.x+15)),y=Math.max(88,p.y-48);c.fillStyle='#06111aef';c.fillRect(x,y,172,48);c.strokeStyle=color;c.strokeRect(x,y,172,48);c.font='bold 11px monospace';c.fillStyle=color;c.fillText(name,x+8,y+15);c.font='10px monospace';c.fillStyle='#d5e9de';const percent=['damage','haste','critChance','critMultiplier','armor'].includes(info?.stat),value=d.item.value??info?.value??0;c.fillText(({vital:'+',stride:'»',ink:'●',shell:'◆',power:'ϟ',cycle:'↻',focus:'◎',fatal:'✦'}[d.item.kind]||'◇')+' +'+(percent?Math.round(value*100)+'%':Number(value.toFixed(2)))+' '+(info?.unit||'')+'   ▣ '+(d.item.slotCost||1),x+8,y+34);}}c.restore();}
