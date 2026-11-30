// Fill a scenery rectangle by cropping an image at ONE uniform scale.
const clamp01=value=>Math.max(0,Math.min(1,Number.isFinite(value)?value:.5));
export function aspectCoverPlan(source,destination,{alignX=.5,alignY=.5}={}){
 const {x=0,y=0,w,h}=source,{x:dx=0,y:dy=0,w:dw,h:dh}=destination;
 if(!(w>0&&h>0&&dw>0&&dh>0))return null;
 const scale=Math.max(dw/w,dh/h),cropW=dw/scale,cropH=dh/scale;
 return {sx:x+(w-cropW)*clamp01(alignX),sy:y+(h-cropH)*clamp01(alignY),sw:cropW,sh:cropH,dx,dy,dw,dh,scale};
}
export function drawSceneCover(ctx,image,source,destination,alignment){
 const plan=aspectCoverPlan(source,destination,alignment);if(!image||!plan)return false;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,plan.sx,plan.sy,plan.sw,plan.sh,plan.dx,plan.dy,plan.dw,plan.dh);
 ctx.restore();return true;
}
