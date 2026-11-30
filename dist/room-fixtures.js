import {ROOM_EXIT,roomExitAvailable} from './room-exit.js';

export const GREEN_NAVIGATION_ASSET='assets/ui/evac-flare-marker-v1.png';
let greenMarker=null,retryAt=0;
function greenMarkerImage(){
 if(!greenMarker&&typeof Image!=='undefined'&&Date.now()>=retryAt){
  const image=new Image();greenMarker=image;
  image.onerror=()=>{if(greenMarker===image){greenMarker=null;retryAt=Date.now()+5000;}};
  image.src=GREEN_NAVIGATION_ASSET;
 }
 return greenMarker?.complete&&greenMarker.naturalWidth?greenMarker:null;
}
// The same painted pixel sprite marks ordinary exits and the active flare.
export function drawPaintedGreenMarker(c,position,angle,size=44,alpha=1){
 const image=greenMarkerImage();if(!image)return false;
 const scale=size/Math.max(image.naturalWidth,image.naturalHeight),width=image.naturalWidth*scale,height=image.naturalHeight*scale;
 c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=alpha;
 c.translate(Math.round(position.x),Math.round(position.y));c.rotate(angle+Math.PI/2);
 c.drawImage(image,-width/2,-height/2,width,height);c.restore();return true;
}
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
function playfieldBounds(r){
 const W=r.canvas.width,H=r.canvas.height,bounds={left:26,right:W-26,top:92,bottom:Math.max(93,H-80)};
 if(typeof document==='undefined')return bounds;
 const scene=r.canvas.getBoundingClientRect?.();if(!scene?.height)return bounds;
 // Use the actual equipment panels so a narrow or tall viewport keeps its
 // navigation marker above the bottom controls rather than behind them.
 for(const element of document.querySelectorAll('#hud:not([hidden]) #weapon-belt,#hud:not([hidden]) #creation-belt')){
  const box=element.getBoundingClientRect();if(!box.height||!box.width)continue;
  const top=(box.top-scene.top)*H/scene.height;
  if(top>bounds.top&&top<H)bounds.bottom=Math.min(bounds.bottom,top-30);
 }
 return bounds;
}
function exitScreenPoint(r){
 const z=r.zoom||1,W=r.canvas.width,H=r.canvas.height;
 return {x:(ROOM_EXIT.x-r.camera.x-W/2)*z+W/2,y:(ROOM_EXIT.y-r.camera.y-H/2)*z+H/2};
}
export function drawRoomExitIndicator(c,w,r){
 if(!roomExitAvailable(w))return false;
 const goal=exitScreenPoint(r),W=r.canvas.width,H=r.canvas.height,z=r.zoom||1,bounds=playfieldBounds(r),
  player={x:(w.player.x-r.camera.x-W/2)*z+W/2,y:(w.player.y-r.camera.y-H/2)*z+H/2},
  near={x:goal.x,y:goal.y-24};
 const visible=near.x>=bounds.left&&near.x<=bounds.right&&near.y>=bounds.top&&near.y<=bounds.bottom;
 let position,angle;
 if(visible){position=near;angle=Math.PI/2;}
 else{
  const start={x:clamp(player.x,bounds.left,bounds.right),y:clamp(player.y,bounds.top,bounds.bottom)},dx=goal.x-start.x,dy=goal.y-start.y;
  const sx=dx>0?(bounds.right-start.x)/dx:dx<0?(bounds.left-start.x)/dx:Infinity,
   sy=dy>0?(bounds.bottom-start.y)/dy:dy<0?(bounds.top-start.y)/dy:Infinity,t=Math.max(0,Math.min(sx,sy));
  position={x:clamp(start.x+dx*t,bounds.left,bounds.right),y:clamp(start.y+dy*t,bounds.top,bounds.bottom)};
  angle=Math.atan2(goal.y-position.y,goal.x-position.x);
 }
 return drawPaintedGreenMarker(c,position,angle,48,.9+Math.sin((w.time||0)*3)*.1);
}
