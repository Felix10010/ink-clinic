import {atlasRegions,alphaBounds} from './weapon-assembly.js';
export const WEAPON_ATLASES=[
 {src:'assets/weapons/handles-v6.png',cols:5,rows:1,ids:['saw','edge','impact','gyro','lance']},
 {src:'assets/weapons/heads-v6.png',cols:4,rows:2,ids:['disc','greatblade','steel','ember','coil','daemon','anvil','furnace']},
 {src:'assets/weapons/guns-v6.png',cols:4,rows:1,ids:['needle','rail','cinder','ghost']},
 {src:'assets/weapons/magazines-v6.png',cols:3,rows:1,ids:['micro','standard','heavy']},
 {src:'assets/boss/rocket-ammo-v1.png',cols:2,rows:1,ids:['rocket','rocket-projectile']},
];
// Runtime extraction only: retain the generated original PNGs and their alpha.
function extract(im,a){
 const source=document.createElement('canvas');source.width=im.naturalWidth;source.height=im.naturalHeight;const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);const pixels={data:ctx.getImageData(0,0,source.width,source.height).data,width:source.width,height:source.height},regions=atlasRegions(pixels,a),out={};
 for(let n=0;n<a.ids.length;n++){
  const region=regions[n],at=(x,y)=>pixels.data[(Math.min(source.height-1,Math.floor(y))*source.width+Math.min(source.width-1,Math.floor(x)))*4+3];
  if([[.01,.01],[.99,.01],[.01,.99],[.99,.99]].every(([x,y])=>at(region.x+region.w*x,region.y+region.h*y)>128))continue;
  const {x:left,y:top,w,h}=alphaBounds(pixels,region),scale=Math.min(56/w,54/h),c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.imageSmoothingEnabled=false;const dw=Math.max(1,Math.round(w*scale)),dh=Math.max(1,Math.round(h*scale));x.drawImage(im,left,top,w,h,Math.round((64-dw)/2),60-dh,dw,dh);out[a.ids[n]]=c.toDataURL('image/png');
 }
 return out;
}
export function loadWeaponSheet(a){return new Promise((resolve,reject)=>{if(typeof Image==='undefined'||typeof document==='undefined'){resolve({});return;}const im=new Image(),timer=setTimeout(()=>{im.onload=im.onerror=null;reject(Error('武器图集读取超时：'+a.src));},15000);im.onload=()=>{clearTimeout(timer);try{resolve(extract(im,a));}catch(error){reject(Error('武器图集处理失败：'+a.src,{cause:error}));}};im.onerror=()=>{clearTimeout(timer);reject(Error('武器图集读取失败：'+a.src));};im.src=a.src;});}
