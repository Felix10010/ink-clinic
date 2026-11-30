// Small pixel effects are attached to the same world-space sockets as the rig.
import {drawPixelExplosion} from './explosion-art.js';
// The actual armour and detached limbs are painted sprites drawn by the caller.
const COLORS=['#ba543c','#ac8b51','#557f87','#282b32'];
const px=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const clamp=v=>Math.max(0,Math.min(1,v)),hash=n=>{const v=Math.sin(n*127.13+78.9)*43758.5453;return v-Math.floor(v);};
export function factoryBreakBurstState(part,time){
 const start=part.breakStartedAt;if(!Number.isFinite(start))return null;
 const hide=part.breakHideAt??start+.32,reveal=part.revealAt??start+.40,end=part.breakEndAt??start+.70,age=time-start;
 if(age<0||time>end)return null;
 const coverage=clamp(age/Math.max(.01,hide-start)),fade=time<=reveal?1:1-clamp((time-reveal)/Math.max(.01,end-reveal));
 return {age,coverage,opacity:fade,hide:time>=hide,revealed:time>=reveal};
}
function pieceCenter(piece){const pivot=piece.pivot||{x:piece.pivotX??.5,y:piece.pivotY??.5},dx=(.5-pivot.x)*piece.width,dy=(.5-pivot.y)*piece.height,a=piece.angle||0;return {x:piece.x+dx*Math.cos(a)-dy*Math.sin(a),y:piece.y+dx*Math.sin(a)+dy*Math.cos(a),r:Math.min(50,Math.max(12,Math.max(piece.width,piece.height)*.5))};}
export function drawFactoryBreakBursts(c,w,layout){
 const time=w.renderTime??w.time??0;
 for(const [index,part]of (w.factory?.parts||[]).entries()){
  const state=factoryBreakBurstState(part,time);if(!state)continue;
  const pose=part.detachedPose||layout?.[part.id]||part,pieces=pose.pieces?.length?pose.pieces.map(pieceCenter):[{x:pose.x,y:pose.y,r:Math.max(30,part.r||40)}];
  c.save();c.imageSmoothingEnabled=false;
  for(const [j,center]of pieces.entries()){
   if(drawPixelExplosion(c,{x:center.x,y:center.y,age:state.age,life:.7,size:center.r*2.7,alpha:state.opacity}))continue;
   const radius=center.r*(.3+.85*state.coverage),tile=8;
   c.save();c.translate(Math.round(center.x),Math.round(center.y));
   for(let yy=-Math.ceil(center.r/tile);yy<=Math.ceil(center.r/tile);yy++)for(let xx=-Math.ceil(center.r/tile);xx<=Math.ceil(center.r/tile);xx++){
    const seed=index*113+j*19+xx*13+yy*31,noise=hash(seed),distance=Math.hypot(xx*tile,yy*tile);
    if(distance>radius*(.9+.25*noise))continue;
    c.globalAlpha=state.opacity;
    const color=state.coverage<.65?(noise<.18?'#ffe9ae':noise<.6?'#ee923f':'#a94630'):(state.revealed?(noise<.6?'#24262d':'#444044'):(noise<.15?'#fff0bc':noise<.55?'#e9a14c':'#814330'));
    px(c,xx*tile-1,yy*tile-1,tile+2,tile+2,color);
   }
   // Armour shards spread outward while the body remains masked by the pixel cloud.
   for(let k=0;k<8;k++){const a=(k/8)*Math.PI*2+index*.2,d=center.r*.4+state.age*(45+k*5),size=k%2?3:5;c.globalAlpha=state.opacity;px(c,Math.cos(a)*d,Math.sin(a)*d+state.age*state.age*35,size,size,k%3?'#756d61':'#d2b68a');}
   c.restore();
  }
  c.restore();
 }
}
export function drawFactoryWearArt(c,w,rig){
 const time=w.renderTime??w.time??0,parts=w.factory?.parts||[],layout=rig?.parts||rig;
 for(const [index,part]of parts.entries()){
  if(part.destroyed)continue;const damage=clamp(1-part.hp/part.maxHp);if(damage<.2)continue;
  const pieces=rig?.drawPieces?.filter(piece=>piece.group===part.id)||[],fallback=layout?.[part.id];
  const anchors=pieces.length?pieces.map(piece=>({...pieceCenter(piece),angle:piece.angle||0})):fallback?[{...fallback,r:Math.max(15,part.r*.5)}]:[];
  for(const [j,a]of anchors.entries()){
   c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(a.x),Math.round(a.y));c.rotate(a.angle||0);
   const count=1+Math.floor(damage*5),spread=Math.min(24,a.r*.5);
   for(let k=0;k<count;k++){const seed=index*59+j*17+k*3,x=(hash(seed)-.5)*spread,y=(hash(seed+1)-.5)*spread;c.globalAlpha=.25+damage*.4;px(c,x-3,y-4,7,9,'#10131a');c.globalAlpha=1;px(c,x,y,2,5+Math.floor(damage*6),'#565155');px(c,x+2,y+4,3,2,'#94816b');}
   c.restore();
  }
  if(damage>=.75&&Math.floor(time*14+index)%9===0){const p=layout?.[part.id]?.socket||fallback;if(p){c.save();c.globalAlpha=.85;px(c,p.x-3,p.y-8,2,6,'#9ef4ec');px(c,p.x-6,p.y-5,8,2,'#e8f0cc');c.restore();}}
 }
}
function cables(c,time,seed=0){
 px(c,-10,-7,20,13,'#11141b');px(c,-8,-5,16,8,'#3c3b40');
 for(let i=0;i<4;i++){
  const start=-7+i*4,length=13+(i*7+seed*3)%17,sway=Math.sin(time*(1.5+i*.12)+i+seed)*2;
  for(let k=0;k<length;k+=2){const u=k/length,x=start+Math.sin(u*2.9+i)*3+sway*u;px(c,x,2+k,2,3,COLORS[i]);}
  px(c,start+Math.sin(2.9+i)*3+sway,2+length,2,2,i===2?'#c3f7ee':'#d5b57a');
 }
 px(c,-7,-4,3,5,'#b98654');px(c,4,-4,3,5,'#b98654');
}
function fire(c,time,seed=0,intensity=1){
 for(let i=0;i<7;i++){
  const phase=(time*(1.9+i*.06)+i*.173+seed*.11)%1,h=(1-phase)*(18+i%3*5)*intensity,x=-9+i*3+Math.sin(time*7+i)*2;
  px(c,x,-h,4,Math.max(3,Math.round(h*.6)),'#a8432c');
  px(c,x+1,-h+3,2,Math.max(2,Math.round(h*.42)),'#e78538');
  if(i%2===0)px(c,x+1,-h+5,2,3,'#f7d78b');
 }
}
function smoke(c,time,seed=0,intensity=1){
 const alpha=c.globalAlpha??1;
 for(let i=0;i<5;i++){
  const phase=(time*.42+i*.2+seed*.13)%1,size=5+Math.floor(phase*8),x=Math.sin(phase*4+seed+i)*9;
  c.globalAlpha=alpha*(1-phase)*.55*intensity;
  px(c,x-size/2,-12-phase*53,size,size,'#171b22');
  px(c,x-size/2+3,-10-phase*53,size-1,size-2,'#282b32');
 }
 c.globalAlpha=alpha;
}
export function drawFactoryDamageArt(c,w,layout){
 const f=w.factory;if(!f||!layout)return;
 const time=w.renderTime??w.time??0;
 for(const [index,p]of f.parts.entries()){
  if(!p.destroyed||time<(p.revealAt??-Infinity))continue;
  const posed=layout[p.id],socket=posed?.socket||posed||p.breakSocket;if(!socket)continue;
  c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(socket.x),Math.round(socket.y));c.save();c.rotate(socket.angle||0);
  cables(c,time,index);
  if(Math.floor(time*13+index)%7<2){px(c,-3,-7,2,5,'#baf7ed');px(c,-7,-4,4,2,'#66d5e2');px(c,4,-8,3,2,'#e5f9dc');}
  c.restore();fire(c,time,index,.75);smoke(c,time,index,.8);
  c.restore();
 }
 if(f.burn&&layout.torso){const p=layout.torso;c.save();c.translate(p.x,p.y);fire(c,time,9,1.4);smoke(c,time,9,1.2);c.restore();}
}
export function drawFactoryWreckEffects(c,w){
 const time=w.renderTime??w.time??0;
 for(const [index,r]of (w.factory?.wrecks||[]).entries()){
  if(time<(r.hiddenUntil??-Infinity))continue;
  // Scavenging only removes the supply prompt, not the detached machine debris.
  const age=Math.max(0,time-(r.brokenAt??time));
  c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(r.x),Math.round(r.y-(r.z||0)));c.save();c.rotate(r.angle||0);cables(c,time,index);c.restore();
  if(age<5)fire(c,time,index,.35*(1-age/5));
  if(age<12)smoke(c,time,index,.5*(1-age/12));
  c.restore();
 }
}
