// Painted sewer arena and authored collapse / flare / rescue-aircraft frames.
// Gameplay, collision and timing remain in sewer-horde.js.
import {ROOM_EXIT} from './room-exit.js';
export const HORDE_ART_ASSETS=Object.freeze({
 room:'assets/boss/sewer-horde-room-v1.png',
 collapse:'assets/boss/sewer-collapse-frames-v1.png',
 flare:'assets/boss/sewer-flare-smoke-v2.png',
 aircraft:'assets/boss/sewer-aircraft-frames-v1.png',
 rubble:'assets/boss/sewer-rubble-walls-v1.png',
});
let art=null,prepared=null;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};

function image(src){return new Promise((resolve,reject)=>{
 const im=new Image(),timer=setTimeout(()=>{im.onload=im.onerror=null;reject(Error('尸潮素材读取超时：'+src));},15000);
 im.onload=()=>{clearTimeout(timer);resolve(im);};
 im.onerror=()=>{clearTimeout(timer);reject(Error('尸潮素材读取失败：'+src));};im.src=src;
});}
function fixedFrames(im,cols=4,rows=2){
 const cw=im.naturalWidth/cols,ch=im.naturalHeight/rows;
 return Array.from({length:cols*rows},(_,i)=>({image:im,x:i%cols*cw,y:Math.floor(i/cols)*ch,w:cw,h:ch}));
}
function rubbleFrames(im){
 const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height).data,tiles=[];
 for(let row=0;row<2;row++)for(let col=0;col<2;col++){
  const x0=Math.floor(col*c.width/2),y0=Math.floor(row*c.height/2),x1=Math.floor((col+1)*c.width/2),y1=Math.floor((row+1)*c.height/2);
  let left=x1,top=y1,right=x0,bottom=y0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(pixels[(y*c.width+x)*4+3]>48){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(left>=right||top>=bottom)throw Error('混凝土残骸图集缺失：'+tiles.length);
  tiles.push({image:im,x:left,y:top,w:right-left+1,h:bottom-top+1});
 }
 return tiles;
}
export function preloadHordeArt(){
 if(prepared)return prepared;
 prepared=Promise.all(Object.entries(HORDE_ART_ASSETS).map(async([key,src])=>[key,await image(src)]))
 .then(entries=>{
  const images=Object.fromEntries(entries);
  if(Math.abs(images.room.naturalWidth/images.room.naturalHeight-4/3)>.015)throw Error('下水道场景比例必须为4:3');
  art={room:images.room,collapse:fixedFrames(images.collapse),flare:fixedFrames(images.flare),aircraft:fixedFrames(images.aircraft),rubble:rubbleFrames(images.rubble)};
  return art;
 }).catch(error=>{prepared=null;throw error;});
 return prepared;
}
function frame(c,frames,index,{x,y,width,height,anchorX=.5,anchorY=.5,angle=0,alpha=1}={}){
 const a=frames?.[Math.max(0,Math.min(frames.length-1,Math.floor(index)))];if(!a)return false;
 height??=width*a.h/a.w;
 c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=clamp(alpha);c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle);
 c.drawImage(a.image,a.x,a.y,a.w,a.h,-width*anchorX,-height*anchorY,width,height);c.restore();return true;
}

export function drawHordeFloor(c,w){
 const h=w?.horde;if(!h||!art)return false;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(art.room,0,0,1200,900);
 // Lighting is deliberately restrained; all solid scenery is painted in the room PNG.
 if(h.flare?.lit){
  const p=h.flare,age=Math.max(0,(w.time||0)-(p.litAt||0)),strength=.065+Math.sin(age*5)*.004;
  const light=c.createRadialGradient(p.x,p.y,3,p.x,p.y,75);light.addColorStop(0,'rgba(220,55,61,'+strength+')');light.addColorStop(.45,'rgba(170,40,54,'+(strength*.5)+')');light.addColorStop(1,'rgba(130,35,45,0)');
  c.fillStyle=light;c.fillRect(p.x-76,p.y-76,152,152);
 }
 // Ground contacts stay below the existing airborne monster sprites.
 for(const drop of h.ceilingDrops||[]){const p=clamp(drop.progress),width=10+p*10;c.globalAlpha=.12+p*.14;c.fillStyle='#090d10';c.fillRect(Math.round(drop.x-width/2),Math.round(drop.y-2),Math.round(width),4);}
 c.restore();return true;
}
export function drawHordeProp(c,prop){
 if(!prop?.sewerRubble||!art)return false;
 const a=art.rubble[(prop.variant||0)%art.rubble.length],width=prop.w+12,height=width*a.h/a.w;
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(a.image,a.x,a.y,a.w,a.h,Math.round(prop.x+prop.w/2-width/2),Math.round(prop.y+prop.h+2-height),width,height);
 c.restore();return true;
}
export function drawHordeCollapse(c,{x=ROOM_EXIT.x,y=ROOM_EXIT.y,progress=0,width=168,alpha=1}={}){
 return frame(c,art?.collapse,Math.min(7,Math.floor(clamp(progress)*8)),{x,y,width,anchorY:.58,alpha});
}
export function drawHordeFlare(c,w){
 const h=w?.horde,p=h?.flare;if(!p||!art)return false;
 const t=w.time||0;let index=0;
 if(p.lit){const age=Math.max(0,t-(p.litAt??t));index=age<.6?1+Math.min(2,Math.floor(age/.2)):4+Math.floor(age*5)%4;}
 else if(h.stage==='intro'&&(h.timer||0)<1.55)return false;
 return frame(c,art.flare,index,{x:p.x,y:p.y,width:72,anchorX:.65,anchorY:.83});
}
export function drawHordeAircraft(c,w){
 const h=w?.horde,e=h?.extraction;if(!art||!e||!['extract','complete'].includes(h.stage))return false;
 const t=h.timer||0,p=e.aircraft||{x:1280,y:60};let index;
 if(e.phase==='approach')index=1+Math.floor(t*9)%2;
 else if(e.phase==='board')index=t<1.65?3:t<1.9?4:5;
 else index=t<2.45?6:7;
 const width=270,height=270;
 // The ground shadow is an alpha rendering of the same aircraft, not extra scenery.
 c.save();c.imageSmoothingEnabled=false;c.filter='brightness(0)';
 frame(c,art.aircraft,index,{x:p.x+12,y:p.y+70,width:width*.82,height:height*.18,alpha:.17,anchorY:.5});c.restore();
 return frame(c,art.aircraft,index,{x:p.x,y:p.y,width,height,anchorY:.55});
}
export function drawHordeOverlay(c,w,{entryView=null}={}){
 const h=w?.horde;if(!h||!art)return false;
 if(h.stage==='intro'){
  const t=h.timer||0;
  // The old room is a captured image during this interval. Use its own camera
  // for the hole, so a lower exit never produces a second crack at the north wall.
  if(t<1.15){
   const source=h.entrySource||ROOM_EXIT,progress=clamp(t/1.05),alpha=t<.7?1:1-clamp((t-.7)/.45);
   if(entryView?.camera){
    const z=entryView.zoom||1,W=entryView.width||c.canvas.width,H=entryView.height||c.canvas.height,
     x=(source.x-entryView.camera.x-W/2)*z+W/2,y=(source.y-entryView.camera.y-H/2)*z+H/2;
    c.save();c.setTransform(1,0,0,1,0,0);drawHordeCollapse(c,{x,y,progress,width:176*z,alpha});c.restore();
   }else drawHordeCollapse(c,{x:source.x,y:source.y,progress,width:176,alpha});
  }
 }
 drawHordeFlare(c,w);drawHordeAircraft(c,w);return true;
}
// Optional hook for the caller's existing hero renderer: no duplicate actor is painted here.
export function hordeHeroPresentation(w){
 const h=w?.horde;if(!h)return {hidden:false,offsetY:0,scale:1,tilt:0};
 if(h.stage==='complete'||h.stage==='extract'&&h.extraction?.boarded)return {hidden:true,offsetY:0,scale:1,tilt:0};
 if(h.stage==='intro'&&(h.timer||0)<1.15)return {hidden:true,offsetY:0,scale:1,tilt:0};
 if(h.stage==='intro'&&h.arrival?.phase==='fall'){
  const p=clamp(((h.timer||0)-1.15)/.4);return {hidden:false,offsetY:-110*(1-p*p),scale:1,tilt:Math.sin(p*Math.PI)*.14};
 }
 return {hidden:false,offsetY:0,scale:1,tilt:0};
}

// Screen-space encounter telemetry. This is deliberately separate from the
// painted arena and from the normal-game tutorial / toast system.
export function drawHordeHUD(c,w,renderer,{x,y}={}){
 const h=w?.horde;if(!h||h.stage==='intro')return false;
 const canvas=renderer?.canvas||c.canvas,W=canvas.width,width=232;
 x=Math.round(x??(W-width)/2);y=Math.round(y??108);
 const final=h.wave>=8,complete=h.stage==='complete',extracting=h.stage==='extract',
  live=(w.enemies||[]).filter(e=>e.hp>0&&e.team==='enemy').length,
  total=Number.isFinite(h.waveTotal)?h.waveTotal:0,
  cleared=total?Math.max(0,total-(Number(h.spawnRemaining)||0)-live):0,
  current=clamp(h.wave,0,8),height=final?83:56;
 c.save();c.imageSmoothingEnabled=false;c.textBaseline='alphabetic';
 c.fillStyle='#061017e8';c.fillRect(x,y,width,height);
 c.fillStyle='#3b5658';c.fillRect(x,y,width,2);
 c.fillStyle='#92c5b3';c.font='bold 11px monospace';
 c.fillText(current?`${current} / 8`:'0 / 8',x+12,y+18);
 c.textAlign='right';c.font='10px monospace';
 c.fillStyle=final?'#ffbc80':'#cfdfd2';
 c.fillText(complete?'已撤离':extracting?'接驳中':final?'∞':total?`${cleared} / ${total}`:'—',x+width-12,y+18);
 c.textAlign='left';
 // Eight evenly spaced status cells read at a glance even when no text is read.
 const cellWidth=22,gap=4,start=x+14;
 for(let i=0;i<8;i++){
  const xx=start+i*(cellWidth+gap),finished=i+1<current||complete,
   active=i+1===current,pulse=active&&!complete?.76+Math.sin((w.time||0)*4)*.16:1;
  c.globalAlpha=pulse;c.fillStyle=finished?'#92bca5':active?(i===7?'#ec855d':'#e2bd77'):'#263c40';
  c.fillRect(xx,y+29,cellWidth,11);c.fillStyle=finished?'#d4ead2':'#0e2028';
  c.fillRect(xx+3,y+32,cellWidth-6,2);
  if(active&&h.stage==='intermission'){c.fillStyle='#a6d5c6';c.fillRect(xx,y+43,cellWidth,2);}
 }
 c.globalAlpha=1;
 if(final){
  const required=Math.max(1,h.evacHoldRequired||5),held=complete||extracting?required:clamp(h.evacHold,0,required),
   inside=Math.hypot(w.player.x-h.flare.x,w.player.y-h.flare.y)<=h.flare.radius,
   progress=held/required;
  frame(c,art?.flare,4,{x:x+17,y:y+65,width:28,height:28,anchorX:.65,anchorY:.63});
  c.fillStyle='#263d40';c.fillRect(x+37,y+62,151,9);
  c.fillStyle=inside||extracting||complete?'#f6b56d':'#725a4a';c.fillRect(x+38,y+63,Math.round(149*progress),7);
  for(let i=1;i<5;i++){c.fillStyle='#0b1e26';c.fillRect(x+38+i*30,y+63,1,7);}
  c.textAlign='right';c.font='10px monospace';c.fillStyle='#e8d4b2';
  c.fillText((complete||extracting?'5.0':held.toFixed(1))+'s',x+width-10,y+71);c.textAlign='left';
 }
 c.restore();return true;
}
