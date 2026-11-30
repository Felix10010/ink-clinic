// A single painted warehouse, with a matching roof-torn state after the entry impact.
export const FACTORY_WAREHOUSE_ASSET='assets/boss/factory-warehouse-intact-v1.png';
export const FACTORY_WAREHOUSE_TORN_ASSET='assets/boss/factory-warehouse-torn-v1.png';
export const FACTORY_WAREHOUSE_ASSETS=[FACTORY_WAREHOUSE_ASSET,FACTORY_WAREHOUSE_TORN_ASSET];
const WIDTH=1200,HEIGHT=900,ROOF_BREAK_AT=2.15,ROOF_FADE_DURATION=.7;
let artwork=null,prepared=null;

function loadWarehouseImage(src){
 return new Promise((resolve,reject)=>{
  const image=new Image(),timer=setTimeout(()=>{image.onload=image.onerror=null;reject(Error('仓库背景读取超时：'+src));},15000);
  image.onload=()=>{clearTimeout(timer);if(Math.abs(image.naturalWidth/image.naturalHeight-WIDTH/HEIGHT)>.001){reject(Error('仓库背景需要4:3纵横比：'+src));return;}resolve(image);};
  image.onerror=()=>{clearTimeout(timer);reject(Error('仓库背景读取失败：'+src));};image.src=src;
 });
}
export function preloadFactoryWarehouse(){
 if(prepared)return prepared;
 prepared=Promise.all(FACTORY_WAREHOUSE_ASSETS.map(loadWarehouseImage)).then(([intact,torn])=>artwork={intact,torn}).catch(error=>{prepared=null;artwork=null;throw error;});
 return prepared;
}
export function drawFactoryWarehouse(c,w){
 const factory=w?.factory;if(!factory||!artwork)return false;
 const stage=factory.stage,progress=stage==='breach'?Math.max(0,Math.min(1,((factory.timer||0)-ROOF_BREAK_AT)/ROOF_FADE_DURATION)):['combat','dying','defeated'].includes(stage)?1:0;
 const fade=progress*progress*(3-2*progress);
 c.save();c.imageSmoothingEnabled=false;
 // Both PNGs are exactly 4:3 and share their painted floor and doorway coordinates.
 // Apply one uniform scale, so the scene and floor cannot squash between phases.
 const draw=image=>{const scale=WIDTH/image.naturalWidth;c.drawImage(image,0,0,WIDTH,image.naturalHeight*scale);};
 draw(artwork.intact);
 if(fade>0){c.globalAlpha*=fade;draw(artwork.torn);}
 c.restore();return true;
}

