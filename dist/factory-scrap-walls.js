// Painted ordinary robot carcasses: low solid cover, independent of overhead scenery.
export const FACTORY_SCRAP_ASSET='assets/boss/factory-robot-scrap-walls-v1.png';
const PLACEMENTS=[
 {x:300,y:300,w:76,h:38,z:32,variant:0},
 {x:840,y:315,w:94,h:34,z:30,variant:1},
 {x:265,y:525,w:90,h:42,z:29,variant:2},
 {x:845,y:565,w:94,h:45,z:38,variant:3},
 {x:380,y:720,w:76,h:38,z:32,variant:0,mirror:true},
 {x:760,y:750,w:90,h:38,z:29,variant:2,mirror:true},
];
export function factoryScrapWalls(){return PLACEMENTS.map((p,index)=>({...p,id:'factory-scrap-'+index,factoryScrapWall:true}));}
let art=null,prepared=null;
function splitScrapAtlas(image){
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
 const data=c.getImageData(0,0,canvas.width,canvas.height).data,tiles=[];
 for(let row=0;row<2;row++)for(let col=0;col<2;col++){
  const x0=Math.floor(col*canvas.width/2),x1=Math.floor((col+1)*canvas.width/2),y0=Math.floor(row*canvas.height/2),y1=Math.floor((row+1)*canvas.height/2);
  let left=x1,top=y1,right=x0,bottom=y0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(data[(y*canvas.width+x)*4+3]>32){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(left>=right||top>=bottom)throw Error('机器人残体贴图缺少第'+(tiles.length+1)+'块');
  tiles.push({image,x:left,y:top,w:right-left+1,h:bottom-top+1});
 }
 return tiles;
}
export function preloadFactoryScrapArt(){
 if(prepared)return prepared;
 prepared=new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>{image.onload=image.onerror=null;reject(Error('机器人残体素材加载超时'));},15000);
  image.onload=()=>{clearTimeout(timer);try{art=splitScrapAtlas(image);resolve(art);}catch(error){reject(error);}};
  image.onerror=()=>{clearTimeout(timer);reject(Error('机器人残体素材加载失败'));};image.src=FACTORY_SCRAP_ASSET;
 }).catch(error=>{prepared=null;throw error;});
 return prepared;
}
export function drawFactoryScrapWall(c,wall){
 const sprite=art?.[wall.variant%4];if(!sprite)return false;
 const width=wall.w+12,height=width*sprite.h/sprite.w,center=wall.x+wall.w/2,bottom=wall.y+wall.h+2;
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(center),Math.round(bottom));if(wall.mirror)c.scale(-1,1);
 c.drawImage(sprite.image,sprite.x,sprite.y,sprite.w,sprite.h,-width/2,-height,width,height);c.restore();return true;
}
