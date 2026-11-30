// A painted trading machine replaces the humanoid merchant and its added hat.
export const NPC_VENDING_ASSET='assets/boss/npc-vending-frames-v1.png';
export const VENDING_ASSET=NPC_VENDING_ASSET;
export const NPC_VENDING_HEIGHT=100;
let atlas=null,prepared=null;

function splitAtlas(image){
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
 const pixels=context.getImageData(0,0,canvas.width,canvas.height).data,cw=Math.floor(canvas.width/2),ch=Math.floor(canvas.height/2);
 let left=cw,top=ch,right=0,bottom=0;
 for(let index=0;index<4;index++){
  const ox=index%2*cw,oy=Math.floor(index/2)*ch;let visible=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(pixels[((oy+y)*canvas.width+ox+x)*4+3]>48){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);visible++;}
  if(visible<100)throw Error('售货机图集缺少第'+(index+1)+'个状态');
 }
 if(right<=left||bottom<=top)throw Error('售货机图集透明轮廓无效');
 // All four states use the same local rectangle, not four independently scaled
 // alpha boxes. Opening a hatch therefore never grows or shifts the cabinet.
 const w=right-left+1,h=bottom-top+1;
 return Array.from({length:4},(_,index)=>({image,x:index%2*cw+left,y:Math.floor(index/2)*ch+top,w,h}));
}

export function preloadVendingArt(){
 if(prepared)return prepared;
 prepared=new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>{image.onload=image.onerror=null;reject(Error('售货机素材读取超时'));},15000);
  image.onload=()=>{clearTimeout(timer);try{atlas=splitAtlas(image);resolve(atlas);}catch(error){reject(error);}};
  image.onerror=()=>{clearTimeout(timer);reject(Error('售货机素材读取失败'));};image.src=NPC_VENDING_ASSET;
 }).catch(error=>{prepared=null;throw error;});
 return prepared;
}

export function vendingFrame(npc,time=0,active=false){
 const state=npc.vendingState||npc.vendingAction,started=Number.isFinite(npc.vendingStarted)?npc.vendingStarted:npc.vendingAt;
 const elapsed=Number.isFinite(started)?Math.max(0,time-started):0;
 if((state==='dispense'||state==='vend')&&elapsed<.95)return 2;
 if(state==='recycle'&&elapsed<1.1)return 3;
 if(state==='select'||state==='selected')return 1;
 if(state==='idle')return 0;
 return active?1:0;
}

export function drawVendingMachine(context,npc,time=0,active=false){
 if(!atlas)return false;
 const sprite=atlas[vendingFrame(npc,time,active)],height=NPC_VENDING_HEIGHT,width=height*sprite.w/sprite.h;
 context.save();context.imageSmoothingEnabled=false;
 context.drawImage(sprite.image,sprite.x,sprite.y,sprite.w,sprite.h,Math.round(npc.x-width/2),Math.round(npc.y-height),width,height);
 context.restore();return true;
}
