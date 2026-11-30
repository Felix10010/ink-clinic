// Pixel-only weapon trails: opposing light cuts, then a wider bright heavy cut.
export function drawSwordComboTrail(ctx,f){
 if(!f.comboStep)return false;
 const heavy=f.comboStep===3,direction=f.comboStep===2?-1:1,age=Math.max(0,Math.min(1,1-f.t/f.max)),radius=f.r;
 const palette=({fire:['#f39d47','#ffefd0','#bd5134'],electric:['#e5d66f','#f7ffe8','#a39049'],hack:['#87d5a4','#ddffe4','#367f6a'],physical:['#cbd8d6','#fff9dc','#728991']})[f.effect]||['#cbd8d6','#fff9dc','#728991'];
 const originY=f.y-(f.trailOrigin?0:8);
 ctx.save();ctx.imageSmoothingEnabled=false;
 const rect=(x,y,size,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x-size/2),Math.round(y-size/2),size,size);};
 const sweep=heavy?2.7:2.25,segments=heavy?38:26;
 for(let i=0;i<segments;i++){
  const p=i/(segments-1),angle=f.a+direction*(-sweep/2+p*sweep),r=radius-(heavy?4:2)*(1-p),end=Math.max(0,1-Math.abs(p-(.55+age*.35))*2);
  const x=f.x+Math.cos(angle)*r,y=originY+Math.sin(angle)*r;
  rect(x,y,heavy?5:3,palette[0]);
  if(end>.5)rect(x,y,heavy?3:2,palette[1]);
  if(heavy&&i%2===0)rect(f.x+Math.cos(angle)*(r-8),originY+Math.sin(angle)*(r-8),3,palette[2]);
 }
 if(heavy){for(let i=0;i<8;i++){const d=radius*.45+i*3;rect(f.x+Math.cos(f.a)*d,originY+Math.sin(f.a)*d,Math.max(2,5-i*.4),'#fff2c8');}
  if(f.strikePoint){const tip=f.strikePoint;for(let i=-2;i<=2;i++){const d=i*5;rect(tip.x-Math.sin(f.a)*d,tip.y+Math.cos(f.a)*d,Math.max(2,5-Math.abs(i)),'#fff2c8');}}
 }
 ctx.restore();return true;
}
