import {weaponPointAt} from './held-weapon.js';

// Small hand-drawn raster cels. Every animation is cached once at its native
// pixel resolution, then drawn with nearest-neighbour sampling in the arena.
export const ELEMENT_PALETTES={
 physical:['#253440','#647580','#dce5db','#fff8d8'],
 fire:['#4b282d','#bb5034','#f39d47','#ffe5a2'],
 electric:['#3f4155','#a39049','#efdb76','#f5fff2'],
 hack:['#193e3c','#367f6a','#87d5a4','#d2ffe0'],
};
const FIRE_CELS=[
 ['00000020000','00000220000','00000232000','00002232000','00022322000','00223322200','02234323200','02344433220','02344443320','00234433200','00023322000','00002200000'],
 ['00002000000','00002200000','00022302000','00023222000','00023322000','00223332000','02234322200','02344433220','02344443220','00234433200','00023322000','00002200000'],
 ['00000002000','00000222000','00000232000','00002233000','00022332000','00223322200','00234323200','02244433320','02344443220','00234433200','00023322000','00002200000'],
 ['00000200000','00002200000','00002320000','00002322000','00022332200','00223332200','02234323200','02344433220','02344443220','00234433200','00023322000','00002200000'],
 ['00020000000','00022000000','00023200000','00023320000','00023322000','00223322200','02234323200','02344433220','02344443320','00234433200','00023322000','00002200000'],
 ['00000020000','00000220000','00002230000','00002332000','00022332200','00223332200','00234323200','02244433220','02344443220','00234433200','00023322000','00002200000'],
 ['00000200000','00002200000','00002320000','00023320000','00023322000','00223322200','02234323200','02344433220','02344443220','00234433200','00023322000','00002200000'],
 ['00000002000','00000022000','00000232000','00002232000','00022322000','00223332200','02234323200','02344433220','02344443320','00234433200','00023322000','00002200000'],
];
const ELECTRIC_CELS=[
 ['000000030000000','000000034000000','000000340000000','000003400000000','000034000000000','000340000000000','003433333000000','000000034000000','000000340000000','000003400000000','000034000000000','000340000000000','003400000000000','003000000000000','000000000000000'],
 ['000000000030000','000000000340000','000000003400000','000000034000000','000000340000000','000003400000000','000034333000000','000000034000000','000000034000000','000000340000000','000003400000000','000034000000000','000030000000000','000000000000000','000000000000000'],
 ['000300000000000','000430000000000','000034000000000','000003400000000','000000340000000','000000034000000','000000003433000','000000034000000','000000340000000','000003400000000','000034000000000','000340000000000','003400000000000','000300000000000','000000000000000'],
 ['000000000000000','000000000030000','000000000340000','000000003400000','000000034000000','000000340000000','000003433300000','000000003400000','000000003400000','000000034000000','000000340000000','000003400000000','000003000000000','000000000000000','000000000000000'],
];
const HACK_CELS=[
 ['0333000003330','0340000000430','0300000000030','0000000000000','0000330300000','0000340400000','0000333300000','0000000000000','0300000000030','0340000000430','0333000003330'],
 ['0000000000000','0333000003330','0340000000430','0300000000030','0000000000000','0000034300000','0000340000000','0300000000030','0340000000430','0333000003330','0000000000000'],
 ['0333000003330','0340000000430','0300000000030','0000000000000','0000303300000','0000043400000','0000330000000','0000000000000','0300000000030','0340000000430','0333000003330'],
 ['0000000000000','0333000003330','0340000000430','0300000000030','0000000000000','0000334300000','0000000000000','0300000000030','0340000000430','0333000003330','0000000000000'],
];
const IMPACT_CELS=[
 ['0000000000000','0000004000000','0000034300000','0000344430000','0000344430000','0000034300000','0000004000000','0000000000000','0000000000000'],
 ['0004000004000','0000340030000','0000034300000','0043344433400','0000034300000','0000340430000','0004000040000','0000000000000','0000000000000'],
 ['0400000000040','0034000004300','0000340430000','0000004000000','0433000003340','0000040400000','0000300030000','0004000004000','0000000000000'],
 ['0300000000030','0003000003000','0000000000000','0000000000000','0300000000030','0000000000000','0000000000000','0003000003000','0000000000000'],
];
const rasterCache=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const frame=(time,count,offset=0)=>((Math.floor(time*10+offset)%count)+count)%count;
function raster(kind,index,impact=false){
 const cels=impact?IMPACT_CELS:kind==='fire'?FIRE_CELS:kind==='electric'?ELECTRIC_CELS:HACK_CELS,cel=cels[index%cels.length],key=`${kind}:${impact?'hit':'aura'}:${index%cels.length}`;
 if(rasterCache.has(key))return rasterCache.get(key);if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=cel[0].length;canvas.height=cel.length;const c=canvas.getContext('2d'),palette=ELEMENT_PALETTES[kind]||ELEMENT_PALETTES.physical;
 for(let y=0;y<cel.length;y++)for(let x=0;x<cel[y].length;x++){const color=Number(cel[y][x]);if(!color)continue;c.fillStyle=palette[color-1];c.fillRect(x,y,1,1);}
 rasterCache.set(key,canvas);return canvas;
}
function cel(c,kind,index,x,y,size,{angle=0,alpha=1,impact=false}={}){
 const image=raster(kind,index,impact);if(!image)return;c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=alpha;c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle);const height=size*image.height/image.width;c.drawImage(image,Math.round(-size/2),Math.round(-height/2),size,height);c.restore();
}
function square(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function pixelLine(c,x,y,xx,yy,color,width=1){const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=n;i++)square(c,x+(xx-x)*i/n,y+(yy-y)*i/n,width,width,color);}

export function drawWeaponElement(c,weapon,pose,time,{active=false,charging=false,tip=null}={}){
 const element=weapon?.effect;if(!ELEMENT_PALETTES[element]||!pose)return;
 const art=pose.art||weapon,end=tip||pose.contact||weaponPointAt(art,pose,art.muzzle||art.strikePoint||art.tip||{x:.5,y:.08}),joint=weaponPointAt(art,pose,art.headAnchor||{x:.5,y:.35});
 const size=active?13:charging?11:8,index=frame(time,8,end.x*.015);
 if(element==='physical'){
  if(!active||index>2)return;const a=pose.angle||0,nx=-Math.sin(a),ny=Math.cos(a);pixelLine(c,end.x-nx*3,end.y-ny*3,end.x+nx*3,end.y+ny*3,'#f0f2d5',1);square(c,end.x-1,end.y-1,3,2,'#fff9dd');return;
 }
 c.save();c.globalAlpha*=(active||charging) ? .92 : .68;
 // The aura follows the actual head attachment, including asymmetric imports.
 const count=weapon.type==='gun'?1:active?3:2;
 for(let i=0;i<count;i++){const u=count===1?1:.45+.55*i/(count-1),x=joint.x+(end.x-joint.x)*u,y=joint.y+(end.y-joint.y)*u;
  if(element==='electric'&&!active&&!charging&&index%4===3)continue;
  cel(c,element,index+i,x,y-(element==='fire'?size*.2:0),size,{angle:element==='electric'?(pose.angle||0)+Math.PI/2:0,alpha:i===count-1?1:.65});
 }
 c.restore();
}

export function drawRotorElement(c,weapon,center,radius,time,active){
 const kind=weapon?.effect;if(!ELEMENT_PALETTES[kind])return;const count=active?6:3,rr=radius*(active ? .88 : .7);
 if(kind==='physical'){if(active)for(let i=0;i<3;i++){const a=time*19+i*Math.PI*2/3;cel(c,kind,frame(time,4,i),center.x+Math.cos(a)*rr,center.y+Math.sin(a)*rr,8,{impact:true,alpha:.65});}return;}
 for(let i=0;i<count;i++){const a=time*(active?17:1.5)+i*Math.PI*2/count;cel(c,kind,frame(time,8,i),center.x+Math.cos(a)*rr,center.y+Math.sin(a)*rr,active?11:7,{alpha:active ? .85 : .45,angle:kind==='electric'?a:0});}
}

export function drawProjectileElement(c,bullet,time){
 if(bullet.enemy)return;const kind=bullet.weaponSnapshot?.effect||bullet.effect;if(!ELEMENT_PALETTES[kind])return;
 const angle=Math.atan2(bullet.vy||0,bullet.vx||0),dx=Math.cos(angle),dy=Math.sin(angle),y=bullet.y-(bullet.kind==='throw'?6:0),size=bullet.kind==='throw'?clamp((bullet.scale||1)*8,10,20):bullet.projectileKind==='rocket'?12:clamp(5+(bullet.r||2),7,12),steps=bullet.kind==='throw'?4:3;
 c.save();c.imageSmoothingEnabled=false;
 for(let i=steps;i>0;i--){const length=i*(bullet.kind==='throw'?8:6),x=bullet.x-dx*length,yy=y-dy*length;
  c.globalAlpha=(1-i/(steps+1))*(kind==='physical'?.5:.75);
  if(kind==='physical'){pixelLine(c,x,yy,x+dx*4,yy+dy*4,i%2?'#b8bfa7':'#e5dcc3',1);continue;}
  if(kind==='hack'){square(c,x-2,yy-1,4,2,'#87d5a4');square(c,x-2+dy*3,yy+dx*3,2,1,'#d2ffe0');}
  else cel(c,kind,frame(time,8,i),x,yy,size*(.8-i*.07),{angle:kind==='electric'?angle+Math.PI/2:0});
 }
 c.globalAlpha=1;
 if(kind==='physical'){if(bullet.kind==='throw')cel(c,kind,frame(time,4),bullet.x,y,size*.7,{impact:true,alpha:.7});}
 else cel(c,kind,frame(time,8),bullet.x,y,size,{alpha:.9,angle:kind==='electric'?angle+Math.PI/2:0});
 c.restore();
}

export function drawAttackElement(c,effect,time){
 const kind=effect.effect;if(!ELEMENT_PALETTES[kind]||kind==='physical')return;
 const age=clamp(1-effect.t/effect.max,0,1),radius=effect.r||20,originY=effect.y-(effect.type==='slash'&&!effect.trailOrigin?8:0);
 c.save();c.globalAlpha*=Math.min(1,effect.t/effect.max*1.7);
 if(effect.type==='slash'){
  const sweep=effect.comboStep===3?2.7:2.25,direction=effect.comboStep===2?-1:1;
  for(let i=0;i<8;i++){const a=(effect.a||0)+direction*(-sweep/2+i/7*sweep),r=radius-(i%2)*4;cel(c,kind,frame(time,8,i),effect.x+Math.cos(a)*r,originY+Math.sin(a)*r,kind==='fire'?11:9,{angle:kind==='electric'?a:0,alpha:.9});}
 }else if(effect.type==='hammer-impact'||effect.type==='shock'){
  const rr=radius*(1-Math.pow(1-age,2));for(let i=0;i<10;i++){const a=i*Math.PI/5+(effect.a||0)*.2;cel(c,kind,frame(time,8,i),effect.x+Math.cos(a)*rr,effect.y+Math.sin(a)*rr,kind==='fire'?13:10,{angle:kind==='electric'?a:0,alpha:1-age});}
 }else if(effect.type==='instant-shot'){
  const n=Math.max(1,Math.ceil(Math.hypot(effect.toX-effect.x,effect.toY-effect.y)/15));for(let i=0;i<=n;i++)cel(c,kind,frame(time,8,i),effect.x+(effect.toX-effect.x)*i/n,effect.y+(effect.toY-effect.y)*i/n,6,{alpha:.7});
 }else if(effect.type==='muzzle')cel(c,kind,frame(time,8),effect.x+Math.cos(effect.a||0)*6,effect.y+Math.sin(effect.a||0)*6,kind==='fire'?16:12,{angle:kind==='electric'?(effect.a||0)+Math.PI/2:0});
 else if(effect.type==='rocketExplosion'){
  const r=radius*(.3+.65*age);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;cel(c,kind,frame(time,8,i),effect.x+Math.cos(a)*r,effect.y+Math.sin(a)*r,18,{alpha:1-age});}
 }
 c.restore();
}

function contactPoint(target,point){
 if(target.hitCapsules?.length){let best=null,distance=Infinity;const from=point||{x:target.x,y:target.y};for(const q of target.hitCapsules){const dx=q.x2-q.x1,dy=q.y2-q.y1,u=clamp(((from.x-q.x1)*dx+(from.y-q.y1)*dy)/(dx*dx+dy*dy||1),0,1),x=q.x1+dx*u,y=q.y1+dy*u,d=Math.hypot(x-from.x,y-from.y);if(d<distance){best={x,y};distance=d;}}return best;}
 if(point&&Math.hypot(point.x-target.x,point.y-target.y)<(target.r||10)+12)return {x:point.x,y:point.y-8};
 return {x:target.x,y:target.y-Math.min(18,(target.r||10)*.8)};
}
export function recordElementImpact(world,target,weapon,point=null){
 const element=weapon?.effect;if(!ELEMENT_PALETTES[element]||!target||!world.effects)return;
 const position=contactPoint(target,point);world.effects.push({type:'element-impact',effect:element,...position,machine:target.tags?.includes('machine')||target.factoryPart||target.factoryGenerator,t:.34,max:.34});
 // Keep simultaneous saw/shot contacts bounded without suppressing other FX.
 const hits=world.effects.filter(f=>f.type==='element-impact');if(hits.length>36){const old=new Set(hits.slice(0,hits.length-36));world.effects=world.effects.filter(f=>!old.has(f));}
}
export function drawElementImpact(c,f,time){
 const kind=f.effect;if(!ELEMENT_PALETTES[kind])return;const age=clamp(1-f.t/f.max,0,1),index=Math.min(3,Math.floor(age*4));
 c.save();c.globalAlpha*=Math.min(1,f.t/f.max*1.8);
 cel(c,kind,index,f.x,f.y,kind==='physical'?25:23,{impact:true});
 if(kind==='fire')for(let i=0;i<3;i++)cel(c,kind,frame(time,8,i),f.x+(i-1)*(4+age*7),f.y-age*(6+i*2),12*(1-age*.35),{alpha:1-age});
 if(kind==='electric')for(let i=0;i<3;i++)cel(c,kind,frame(time,4,i),f.x,f.y,23,{angle:(i-1)*Math.PI/3,alpha:.8});
 if(kind==='hack')cel(c,kind,frame(time,4),f.x,f.y,24+age*11,{alpha:1-age});
 if(kind==='physical')for(let i=0;i<6;i++){const a=i*2.4+f.x*.01,d=4+age*19;const color=f.machine?'#d2bf85':'#c69f99';square(c,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d-age*7,2,1,color);}
 c.restore();
}

export function drawElementStatuses(c,enemy,time){
 if(enemy.hp<=0||!enemy.status||enemy.factoryPart||enemy.factoryGenerator)return;const s=enemy.status,r=clamp(enemy.r||12,8,45),y=enemy.y-(enemy.factoryBoss?65:12)-(enemy.jumpHeight||0),offset=enemy.x*.03;
 if(s.burn>0)for(let i=0;i<3;i++)cel(c,'fire',frame(time,8,offset+i*2),enemy.x+(i-1)*r*.65,y+(i%2?3:-5),enemy.factoryBoss?18:12,{alpha:.85});
 if(s.shock>0&&s.shockLock<=0){if(frame(time,8,offset)<3)cel(c,'electric',frame(time,4,offset),enemy.x,y-4,enemy.factoryBoss?35:24,{alpha:.45+s.shock/200});}
 if(s.shockLock>0)cel(c,'electric',frame(time,4,offset),enemy.x,y-4,enemy.factoryBoss?40:28,{alpha:.8});
 if(s.hack>0&&enemy.tags?.includes('machine'))cel(c,'hack',frame(time,4,offset),enemy.x,y-7,enemy.factoryBoss?42:27,{alpha:.45+s.hack/200});
}
