// Four painted poses share one source rectangle and ground line, so doors never resize the building.
export const FACTORY_BARRACKS_ASSET='assets/boss/factory-barracks-frames-v1.png';
export const FACTORY_BARRACKS_WIDTH=136;
let frames=null,prepared=null;

function splitBarracksAtlas(image){
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
 const rgba=c.getImageData(0,0,canvas.width,canvas.height).data,cw=Math.floor(canvas.width/2),ch=Math.floor(canvas.height/2);
 let left=cw,top=ch,right=0,bottom=0;
 for(let frame=0;frame<4;frame++){
  const ox=frame%2*cw,oy=Math.floor(frame/2)*ch;let opaque=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(rgba[((oy+y)*canvas.width+ox+x)*4+3]>48){
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);opaque++;
  }
  if(opaque<100)throw Error('兵站图集缺少第'+(frame+1)+'帧');
 }
 if(left>=right||top>=bottom)throw Error('兵站图集透明轮廓无效');
 // Use the union in local cell coordinates for all states, never a per-frame tight crop.
 const width=right-left+1,height=bottom-top+1;
 return Array.from({length:4},(_,frame)=>({image,x:frame%2*cw+left,y:Math.floor(frame/2)*ch+top,w:width,h:height}));
}

export function preloadFactoryBarracksArt(){
 if(prepared)return prepared;
 prepared=new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>{image.onload=image.onerror=null;reject(Error('机器人兵站素材加载超时'));},15000);
  image.onload=()=>{clearTimeout(timer);try{frames=splitBarracksAtlas(image);resolve(frames);}catch(error){reject(error);}};
  image.onerror=()=>{clearTimeout(timer);reject(Error('机器人兵站素材加载失败'));};image.src=FACTORY_BARRACKS_ASSET;
 }).catch(error=>{prepared=null;throw error;});
 return prepared;
}

export function drawFactoryBarracks(c,station,time=0){
 if(!frames)return false;
 const progress=Math.max(0,Math.min(1,Number(station.doorProgress)||0));
 const frame=station.hp<=0?3:progress<.16?0:progress<.72?1:2,sprite=frames[frame];
 const width=FACTORY_BARRACKS_WIDTH,height=width*sprite.h/sprite.w,x=Math.round(station.x-width/2),y=Math.round(station.y+30-height);
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(sprite.image,sprite.x,sprite.y,sprite.w,sprite.h,x,y,width,height);
 // Briefly brighten the same painted pixels on impact; there is no name or individual health bar.
 if(station.hp>0&&station.hurtUntil>time){c.globalCompositeOperation='screen';c.globalAlpha=.28;c.drawImage(sprite.image,sprite.x,sprite.y,sprite.w,sprite.h,x,y,width,height);}
 c.restore();return true;
}
