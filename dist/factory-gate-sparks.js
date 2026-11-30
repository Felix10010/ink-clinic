// Painted short-circuit burst. Shared source cells keep the spark pivot stable.
export const FACTORY_GATE_SPARK_ASSET='assets/boss/factory-gate-sparks-v1.png';
let sparkArt=null;
export function setFactorySparkArt(image){sparkArt=image;}
export function drawFactorySpark(c,{x=0,y=0,size=48,frame=0,angle=0,alpha=1,warmOnly=false}={}){
 if(!sparkArt)return false;
 const index=((Math.floor(frame)%8)+8)%8,cw=sparkArt.naturalWidth/4,ch=sparkArt.naturalHeight/2,offset=warmOnly?.55:0;
 c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=alpha;c.translate(Math.round(x),Math.round(y));c.rotate(angle);
 c.drawImage(sparkArt,index%4*cw,Math.floor(index/4)*ch+ch*offset,cw,ch*(1-offset),-size/2,-size/2+size*offset,size,size*(1-offset));
 c.restore();return true;
}
function burst(c,point,phase,alpha=1){
 if(phase<0||phase>=.48)return;
 drawFactorySpark(c,{...point,frame:Math.min(7,Math.floor(phase/.06)),alpha});
}
export function drawFactoryGateSparks(c,w){
 const f=w.factory;if(!f||!sparkArt)return;
 const time=w.renderTime??w.time??0,t=f.stage==='breach'?f.timer:-1,broken=['combat','dying','defeated'].includes(f.stage)||t>=2.15;
 const points=broken?[
  {x:369,y:130,size:46,angle:-.35,seed:.6},
  {x:821,y:150,size:42,angle:.4,seed:2.7},
 ]:[
  {x:417,y:123,size:46,angle:-.35,seed:.1},
  {x:783,y:76,size:43,angle:.3,seed:2.0},
  {x:554,y:14,size:38,angle:0,seed:3.2},
 ];
 // Sparse local bursts only; there is no viewport flash or continuous strobe.
 const period=broken?6.3:4.7;
 for(const point of points)burst(c,point,(time+point.seed)%period,broken?.65:.84);
 if(t<0)return;
 for(const [at,x,y,angle]of [[1.2,443,68,-.3],[1.8,753,104,.35],[2.15,418,146,-.5],[2.15,789,137,.5]]){
  burst(c,{x,y,size:65,angle},t-at,.95);
 }
}
