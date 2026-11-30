// Original stepped pixel shock fronts, ground fissures and ballistic rubble.
// Every front and fragment remains within the real impact radius.
const clamp=n=>Math.max(0,Math.min(1,n));
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
export function hammerImpactState(f){
 const age=Math.max(0,f.max-f.t),power=clamp(f.power||0),radius=Math.max(1,f.r||1);
 return {age,power,radius,fronts:[0,.065,.13].map((delay,i)=>({progress:clamp((age-delay)/(.3+power*.09)),radius:radius*(1-i*.16)}))};
}
function steppedRing(c,x,y,r,width,color,alpha=1){
 const previous=c.globalAlpha;c.globalAlpha*=alpha;
 const count=Math.max(20,Math.ceil(r*.95));
 for(let i=0;i<count;i++){const a=i/count*Math.PI*2;box(c,x+Math.cos(a)*r-2,y+Math.sin(a)*r-1,Math.min(6,width+1),Math.max(2,width*.55),color);}c.globalAlpha=previous;
}
export function drawHammerImpact(c,f){
 const {age,power:q,radius:r,fronts}=hammerImpactState(f),fade=clamp(f.t/f.max*1.8),base=f.effect==='fire'?'#eb954d':f.effect==='electric'?'#e7c66d':f.effect==='hack'?'#72d7bb':'#bea07b';
 c.save();c.imageSmoothingEnabled=false;
 // Impact flash settles into a dark, jagged crater and six stepped fissures.
 const core=clamp(age/.075),crackFade=clamp((f.max-age)/.35);c.globalAlpha*=crackFade;
 for(let i=0;i<8;i++){const a=i*Math.PI/4+(f.a||0)*.2,len=r*(.36+(i%3)*.11)*Math.min(1,age/.12);
  for(let d=4;d<len;d+=3){const bend=Math.sin(Math.floor(d/8)*2.3+i)*3;box(c,f.x+Math.cos(a)*d-Math.sin(a)*bend,f.y+Math.sin(a)*d+Math.cos(a)*bend,3,2,'#07121c');if(i%2===0)box(c,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d-1,2,1,base);}}
 c.globalAlpha=fade;steppedRing(c,f.x,f.y,5+core*(9+q*8),3,age<.07?'#fff0c4':'#333536',age<.12?1:.65);
 for(let i=0;i<fronts.length;i++){const front=fronts[i];if(front.progress<=0||front.progress>=1)continue;const rr=front.radius*(1-Math.pow(1-front.progress,1.5)),opacity=(1-front.progress)*(i? .6:1);
  steppedRing(c,f.x,f.y,rr,4+q*3,'#17242a',opacity);steppedRing(c,f.x,f.y,rr-2,2+i*.3,base,opacity);if(!i)steppedRing(c,f.x,f.y,rr-4,1,'#ffe1a0',opacity*.65);}
 // Three low eruptions fan forward in sequence, like a traveling earth tremor.
 for(let row=0;row<3;row++)for(let lane=-1;lane<=1;lane++){
  const u=(age-(.035+row*.055))/(.16+q*.05);if(u<=0||u>=1)continue;
  const a=(f.a||0)+lane*.4,d=r*(.23+row*.22),lift=Math.sin(u*Math.PI)*(4+q*8),x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d;
  c.globalAlpha=fade*(1-u);box(c,x-5,y-2,10,3,'#152025');box(c,x-4,y-lift,8,lift+2,base);box(c,x-3,y-lift,5,2,'#efcc98');box(c,x+2,y-lift+3,2,lift-1,'#786c58');}
 // Deterministic rubble follows arcs, without frame-to-frame random flicker.
 const u=clamp(age/(.48+q*.12));
 for(let i=0;i<18+Math.round(q*10);i++){const a=i*2.399963+f.x*.013,d=r*(.17+(i%7)*.065)*u,z=Math.sin(u*Math.PI)*(7+(i%4)*3+q*6);c.globalAlpha=fade*(1-u);box(c,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d-z,2+i%2,2+i%3,i%3===0?'#d5b78a':i%3===1?'#7c7666':'#3a4b4b');}
 c.restore();
}
export function drawMuzzleFlash(c,f){
 const p=1-f.t/f.max,length=12*(1-p)+3;c.save();c.translate(Math.round(f.x),Math.round(f.y));c.rotate(f.a||0);
 box(c,-2,-2,5,4,'#fff3cb');box(c,2,-3,length,6,'#efb879');box(c,4,-1,length+3,2,'#fff8dd');box(c,3,-5,3,2,'#c68f58');box(c,3,3,3,2,'#c68f58');c.restore();
}
