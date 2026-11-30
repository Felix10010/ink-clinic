// A held pose, local mechanical bursts, then a covered swap to the painted wreck.
import {drawPixelExplosion} from './explosion-art.js';
// The presentation never bends, scales or re-poses the dying machine.
export const FACTORY_DEATH_TIMING=Object.freeze({duration:3.2,burstEnd:1.2,whiteStart:1.1,fullWhite:2,swap:2.1,whiteRelease:2.2});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
const hash=n=>{const x=Math.sin(n*127.13+53.71)*43758.5453;return x-Math.floor(x);};

export function factoryDeathPresentation(w){
 const f=w?.factory,timing={...FACTORY_DEATH_TIMING,...f?.deathFxTiming};
 if(f?.stage!=='dying')return {active:false,time:0,whiteAlpha:0,coverage:0,swap:f?.stage==='defeated'||!!f?.corpseRevealed,timing};
 const time=Math.max(0,finite(f.timer)),fadeIn=ease((time-timing.whiteStart)/(timing.fullWhite-timing.whiteStart)),fadeOut=1-ease((time-timing.whiteRelease)/(timing.duration-timing.whiteRelease));
 return {active:time<timing.duration,time,whiteAlpha:time<timing.fullWhite?fadeIn:time<=timing.whiteRelease?1:fadeOut,coverage:time<timing.fullWhite?fadeIn:1,swap:time>=timing.swap,timing};
}

function pieceCenter(p){
 const x=(.5-(p.pivotX??.5))*p.width,y=(.5-(p.pivotY??.5))*p.height,a=p.angle||0;
 return {x:p.x+x*Math.cos(a)-y*Math.sin(a),y:p.y+x*Math.sin(a)+y*Math.cos(a),group:p.group};
}
function deathCenter(w){
 const f=w.factory,p=f.deathPose?.parts?.torso;
 return p?{x:p.x,y:p.y}:{x:f.boss?.x||600,y:(f.boss?.y||300)-40};
}
const burstCache=new WeakMap();
export function factoryDeathBurstAnchors(w){
 const f=w?.factory;if(!f)return [];
 const pose=f.deathPose;if(pose&&burstCache.has(pose))return burstCache.get(pose);
 const removed=new Set(f.deathDestroyedParts||[]),parts=(pose?.drawPieces||[]).filter(p=>!removed.has(p.group)&&p.sprite!=='chain_link'&&p.sprite!=='chain_tip');
 const centers=parts.map(pieceCenter),base=centers.length?centers:[deathCenter(w)],anchors=[];
 // A fixed shuffled order spreads the first puffs across the machine instead
 // of making every explosion appear at the same time or at the foot anchor.
 for(let i=0;i<14;i++){
  const p=base[(i*7+Math.floor(i/3))%base.length],offset=(i%3-1)*8;
  anchors.push({x:p.x+offset,y:p.y+(hash(i+17)-.5)*12,start:i*(1.2/14),radius:10+Math.floor(hash(i+5)*8),seed:i});
 }
 if(pose)burstCache.set(pose,anchors);return anchors;
}
export function drawFactoryDeathBursts(c,w){
 const state=factoryDeathPresentation(w);if(!state.active||state.swap)return;
 c.save();c.imageSmoothingEnabled=false;
 for(const b of factoryDeathBurstAnchors(w)){
  const age=state.time-b.start;if(age<0||age>.68)continue;
  if(drawPixelExplosion(c,{x:b.x,y:b.y-age*7,age,life:.68,size:b.radius*4.5}))continue;
  const hot=age<.30,radius=b.radius*(.35+ease(age/.17)*.85),opacity=age<.4?1:1-ease((age-.4)/.28),tile=4;
  c.save();c.translate(Math.round(b.x),Math.round(b.y-age*7));c.globalAlpha=opacity;
  for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){
   const n=hash(b.seed*71+x*13+y*31),distance=Math.hypot(x*tile,y*tile);
   if(distance>radius*(.8+n*.3))continue;
   c.fillStyle=hot?(distance<radius*.32?'#fff1bc':n<.48?'#eea057':n<.8?'#bd5d35':'#5d3530'):(n<.55?'#262a32':'#494644');
   c.fillRect(x*tile,y*tile,tile+1,tile+1);
  }
  for(let i=0;i<4;i++){const a=i*Math.PI/2+b.seed*.7,d=8+age*33;c.fillStyle=i%2?'#8a8277':'#ddbd88';c.fillRect(Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d+age*age*12),3,3);}
  c.restore();
 }
 c.restore();
}

export function factoryDeathScreenGeometry(w,renderer,viewport){
 const p=deathCenter(w),canvas=renderer.canvas,z=renderer.zoom||1,camera=renderer.camera||{x:0,y:0},screen={x:(p.x-camera.x-canvas.width/2)*z+canvas.width/2,y:(p.y-camera.y-canvas.height/2)*z+canvas.height/2};
 const width=viewport?.width??canvas.width,height=viewport?.height??canvas.height,center=viewport?.center||screen;
 const reach=Math.max(...[[0,0],[width,0],[0,height],[width,height]].map(([x,y])=>Math.hypot(x-center.x,y-center.y)));
 return {width,height,center,reach};
}
export function drawFactoryDeathScreen(c,w,renderer,viewport){
 const state=factoryDeathPresentation(w);if(!state.active||state.whiteAlpha<=0)return;
 const {width,height,center,reach}=factoryDeathScreenGeometry(w,renderer,viewport);c.save();c.imageSmoothingEnabled=false;
 if(state.coverage>=1){c.globalAlpha=state.whiteAlpha;c.fillStyle='#fff';c.fillRect(0,0,width,height);c.restore();return;}
 // Pixel tiles form one smooth, outward-growing veil. There is no periodic
 // flashing, and the swap window always uses a solid, fully opaque white fill.
 const tile=4,soft=Math.max(18,reach*.14),radius=state.coverage*(reach+soft*.5+tile);
 c.fillStyle='#fff';
 for(let y=0;y<height;y+=tile)for(let x=0;x<width;x+=tile){
  const d=Math.hypot(x+tile/2-center.x,y+tile/2-center.y),edge=clamp((radius-d)/soft+.5),alpha=state.whiteAlpha*ease(edge);
  if(alpha<.005)continue;c.globalAlpha=alpha;c.fillRect(x,y,tile,tile);
 }
 c.restore();
}

// Optional full-viewport layer covers HTML HUD as well as the game canvas.
// Call update(world) after ordinary rendering, including when world becomes null.
export function mountFactoryDeathOverlay(sceneCanvas,renderer){
 const doc=sceneCanvas.ownerDocument||(typeof document!=='undefined'?document:null);
 if(!doc)throw Error('The death overlay requires a document');
 const view=doc.defaultView||(typeof window!=='undefined'?window:null),overlay=doc.createElement('canvas');
 overlay.id='factory-death-veil';overlay.setAttribute('aria-hidden','true');
 Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'1500',background:'transparent',border:'0',imageRendering:'pixelated',display:'none'});
 overlay.hidden=true;doc.body.append(overlay);const context=overlay.getContext('2d',{alpha:true});
 return {element:overlay,update(w){
  const state=factoryDeathPresentation(w);if(!state.active||state.whiteAlpha<=0){overlay.hidden=true;overlay.style.display='none';return;}
  const rect=sceneCanvas.getBoundingClientRect(),vw=Math.max(1,Math.round(view?.innerWidth||rect.right)),vh=Math.max(1,Math.round(view?.innerHeight||rect.bottom)),scale=2,width=Math.ceil(vw/scale),height=Math.ceil(vh/scale);
  if(overlay.width!==width)overlay.width=width;if(overlay.height!==height)overlay.height=height;
  const normal=factoryDeathScreenGeometry(w,renderer),center={x:(rect.left+normal.center.x/sceneCanvas.width*rect.width)/scale,y:(rect.top+normal.center.y/sceneCanvas.height*rect.height)/scale};
  context.clearRect(0,0,width,height);drawFactoryDeathScreen(context,w,renderer,{width,height,center});overlay.hidden=false;overlay.style.display='block';
 },dispose(){overlay.remove();}};
}
