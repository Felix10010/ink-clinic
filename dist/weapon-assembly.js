// All attachment points use the visible part, never the empty atlas cell.
export const SPRITE_SIZE=128;
export const PART_JOINTS={
 saw:{socket:[.73,.145],hand:[.47,.72]},edge:{socket:[.5,.04],hand:[.5,.77]},
 impact:{socket:[.5,.045],hand:[.5,.76]},gyro:{socket:[.5,.045],hand:[.5,.77]},lance:{socket:[.5,.045],hand:[.5,.75]},
 needle:{muzzle:[.48,.025],hand:[.62,.79],socket:[.52,.96]},rail:{muzzle:[.51,.025],hand:[.63,.79],socket:[.52,.96]},
 cinder:{muzzle:[.64,.035],hand:[.67,.79],socket:[.57,.96]},ghost:{muzzle:[.53,.025],hand:[.63,.79],socket:[.54,.96]},
 disc:{rotor:[.5,.46]},greatblade:{rotor:[.5,.88]},steel:{rotor:[.5,.89]},ember:{rotor:[.5,.89]},
 coil:{rotor:[.5,.90]},daemon:{rotor:[.5,.86]},anvil:{rotor:[.5,.88]},furnace:{rotor:[.5,.88]},
};
const point=(bounds,ratio)=>({x:bounds.x+bounds.w*ratio[0],y:bounds.y+bounds.h*ratio[1]});
export function alphaBounds({data,width,height},region={x:0,y:0,w:width,h:height}){
 let x0=width,y0=height,x1=-1,y1=-1;
 for(let y=Math.max(0,Math.floor(region.y));y<Math.min(height,Math.ceil(region.y+region.h));y++)for(let x=Math.max(0,Math.floor(region.x));x<Math.min(width,Math.ceil(region.x+region.w));x++)if(data[(y*width+x)*4+3]>128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 return x1<x0?{x:0,y:0,w:width,h:height}:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
// The generated handle atlas has uneven column spacing. Infer the blank gutters
// from alpha projection so a neighbouring guard cannot leak into the next grip.
export function atlasRegions(image,atlas){
 const {width,height,data}=image,cw=width/atlas.cols,ch=height/atlas.rows,regions=[];
 for(let row=0;row<atlas.rows;row++){
  const top=Math.floor(row*ch),bottom=Math.floor((row+1)*ch),threshold=Math.max(2,Math.floor(ch*.012)),groups=[];let start=-1,last=-1;
  for(let x=0;x<width;x++){let count=0;for(let y=top;y<bottom;y++)if(data[(y*width+x)*4+3]>128)count++;
   if(count>=threshold){if(start<0)start=x;last=x;}else if(start>=0&&x-last>Math.max(3,cw*.035)){groups.push({left:start,right:last+1});start=last=-1;}}
  if(start>=0)groups.push({left:start,right:last+1});
  for(let col=0;col<atlas.cols;col++){
   const inferred=groups.length===atlas.cols,left=inferred?(col?Math.floor((groups[col-1].right+groups[col].left)/2):0):Math.floor(col*cw),right=inferred?(col===atlas.cols-1?width:Math.floor((groups[col].right+groups[col+1].left)/2)):Math.floor((col+1)*cw);
   regions.push({x:left,y:top,w:right-left,h:bottom-top});
  }
 }
 return regions;
}
function stemCenter(pixels,bounds,edge){
 let sum=0,count=0;const first=edge==='top'?bounds.y:bounds.y+bounds.h-Math.max(2,Math.ceil(bounds.h*.055)),last=edge==='top'?bounds.y+Math.max(2,Math.ceil(bounds.h*.055)):bounds.y+bounds.h;
 for(let y=first;y<last;y++)for(let x=bounds.x;x<bounds.x+bounds.w;x++)if(pixels.data[(y*pixels.width+x)*4+3]>128){sum+=x+.5;count++;}
 return count?sum/count:bounds.x+bounds.w/2;
}
function frontPoint(pixels,bounds){
 // Sample the opaque cutting edge rather than the centre of an asymmetric blade.
 const depth=Math.max(2,Math.ceil(bounds.h*.045));let sumX=0,sumY=0,count=0;
 for(let y=bounds.y;y<bounds.y+depth;y++)for(let x=bounds.x;x<bounds.x+bounds.w;x++)if(pixels.data[(y*pixels.width+x)*4+3]>128){sumX+=x+.5;sumY+=y+.5;count++;}
 return count?{x:sumX/count,y:sumY/count}:{x:bounds.x+bounds.w/2,y:bounds.y};
}
export function partMetrics(id,pixels,slot,{custom=false}={}){
 const bounds=alphaBounds(pixels),joint=custom?{}:PART_JOINTS[id]||{},socket=joint.socket?point(bounds,joint.socket):{x:stemCenter(pixels,bounds,slot==='head'?'bottom':'top'),y:slot==='head'?bounds.y+bounds.h-2:bounds.y+2};
 return {bounds,socket,tip:frontPoint(pixels,bounds),externalMagazine:!!joint.externalMagazine,hand:point(bounds,joint.hand||[.5,.77]),muzzle:point(bounds,joint.muzzle||[.5,.025]),rotor:point(bounds,joint.rotor||[.5,.88])};
}
const union=rects=>{const x=Math.min(...rects.map(r=>r.x)),y=Math.min(...rects.map(r=>r.y));return {x,y,w:Math.max(...rects.map(r=>r.x+r.w))-x,h:Math.max(...rects.map(r=>r.y+r.h))-y};};
function placement(id,slot,metric,anchor,target,scale=1){
 const crop={...metric.bounds},x=target.x-(anchor.x-crop.x)*scale,y=target.y-(anchor.y-crop.y)*scale;
 return {id,slot,crop,rect:{x,y,w:crop.w*scale,h:crop.h*scale},scale,metric};
}
function mapped(part,p){return {x:part.rect.x+(p.x-part.crop.x)*part.rect.w/part.crop.w,y:part.rect.y+(p.y-part.crop.y)*part.rect.h/part.crop.h};}
export function assemblyPlan(weapon,first,second){
 const gun=weapon.type==='gun',spin=weapon.type==='spin';let a,b;
 if(gun){
  a=placement(weapon.handle,'body',first,first.muzzle,{x:64,y:12},1.30);
  b=placement(weapon.head,'magazine',second,{x:second.bounds.x+second.bounds.w/2,y:second.bounds.y+1},mapped(a,first.socket),weapon.head==='heavy'?.56:.52);
  // Current energy bodies have an internal magazine. Future bodies opt into an explicit socket.
  b.hidden=!first.externalMagazine;
 }else{
  const joint={x:64,y:spin?43:64};
  a=placement(weapon.handle,'handle',first,first.socket,joint,1.03);
  const pivot=spin?second.rotor:second.socket;
  b=placement(weapon.head,'head',second,pivot,joint,1.03);
  if(spin&&weapon.head==='disc'){b.crop.h=Math.max(1,Math.floor(second.bounds.h*.89));b.rect.h=Math.round(b.crop.h*b.scale);}
 }
 let bounds=union([a.rect,...(b.hidden?[]:[b.rect])]);
 // Wide imported images still fit the canvas without moving their shared joint.
 const fit=Math.min(1,116/bounds.w,116/bounds.h),shift={x:64-(bounds.x+bounds.w/2)*fit,y:64-(bounds.y+bounds.h/2)*fit};
 const transform=p=>({x:p.x*fit+shift.x,y:p.y*fit+shift.y});
 for(const p of [a,b]){const origin=transform(p.rect);p.rect={x:origin.x,y:origin.y,w:Math.max(1,p.rect.w*fit),h:Math.max(1,p.rect.h*fit)};p.scale*=fit;}
 bounds=union([a.rect,...(b.hidden?[]:[b.rect])]);const anchor=mapped(a,first.hand),tip=mapped(b,second.tip||{x:second.bounds.x+second.bounds.w/2,y:second.bounds.y}),muzzle=gun?mapped(a,first.muzzle):tip,joint=mapped(a,first.socket);
 const normalize=p=>({x:p.x/SPRITE_SIZE,y:p.y/SPRITE_SIZE});
 const vector=(from,to)=>{const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;return {x:dx/length,y:dy/length};};
 return {parts:[a,b],anchor:normalize(anchor),muzzle:normalize(muzzle),tip:normalize(tip),strikePoint:normalize(tip),headAnchor:normalize(joint),attackAxis:gun?{x:0,y:-1}:vector(anchor,tip),gripAxis:vector(anchor,joint),rotorAxis:vector(second.rotor,second.tip||{x:second.bounds.x+second.bounds.w/2,y:second.bounds.y}),spriteBounds:bounds,spriteSize:SPRITE_SIZE,bodyAnchor:normalize(anchor),magazineAnchor:normalize(anchor),gripAnchor:normalize(anchor),gripBounds:{...a.rect},rotorCenter:normalize(joint),rotorAnchor:{x:second.rotor.x/64,y:second.rotor.y/64},rotorBounds:{...b.crop}};
}
const images=new Map();
export function loadAssemblyImage(src){
 if(images.has(src))return images.get(src);
 const loading=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('配件图像无法读取'));im.src=src;if(im.complete&&im.naturalWidth>0)resolve(im);});
 images.set(src,loading);loading.catch(()=>images.delete(src));return loading;
}
export async function assembleWeapon(weapon,sources,{loadImage=loadAssemblyImage,createCanvas=()=>document.createElement('canvas')}={}){
 const gun=weapon.type==='gun',slots=gun?['body','magazine']:['handle','head'],ids=[weapon.handle,weapon.head],loaded=await Promise.all(slots.map(slot=>loadImage(sources[slot].src)));
 const metrics=loaded.map((im,index)=>{const c=createCanvas();c.width=c.height=64;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(im,0,0,64,64);return partMetrics(ids[index],{data:x.getImageData(0,0,64,64).data,width:64,height:64},slots[index],{custom:sources[slots[index]].custom});});
 const plan=assemblyPlan(weapon,...metrics),c=createCanvas();c.width=c.height=SPRITE_SIZE;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;const layers=[];
 for(const [index,part]of plan.parts.entries()){
  const layer=createCanvas();layer.width=layer.height=SPRITE_SIZE;const x=layer.getContext('2d');x.imageSmoothingEnabled=false;const {crop:s,rect:d}=part;if(!part.hidden)x.drawImage(loaded[index],s.x,s.y,s.w,s.h,d.x,d.y,d.w,d.h);layers.push(layer.toDataURL());ctx.drawImage(layer,0,0);
 }
 const {parts,...metadata}=plan;Object.assign(weapon,metadata,{image:c.toDataURL(),scale:weapon.stats.scale});
 if(gun)Object.assign(weapon,{bodyImage:layers[0],magazineImage:layers[1]});
 if(weapon.type==='spin')Object.assign(weapon,{grip:layers[0],rotor:sources.head.src});
 return weapon;
}
