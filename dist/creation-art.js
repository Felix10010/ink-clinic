import {drawBossChest} from './boss-chest.js';
// Original code-native pixel props: living ink, brass fittings and cyan cores.
// Foot points and collision footprints stay identical to the simulation.
const P={ink:'#07151d',deep:'#0b202b',mid:'#153644',teal:'#275567',edge:'#497581',shine:'#76a6a7',copper:'#8b5532',brass:'#bb8150',gold:'#e6b16c',cream:'#ffe1a0',mint:'#6fe8d1',light:'#c1ffea',orange:'#ec8b38',shadow:'#030b10aa'};
const clamp01=n=>Math.max(0,Math.min(1,n));
function box(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function rivet(c,x,y){box(c,x,y,2,2,P.copper);box(c,x,y,1,1,P.cream);}
function shadow(c,x,y,width){box(c,x-width/2+3,y+2,width-6,4,P.shadow);box(c,x-width/2,y+3,width,2,P.shadow);}
function lifeRail(c,x,y,width,life,max){if(!Number.isFinite(life))return;box(c,x-width/2,y,width,2,P.ink);box(c,x-width/2,y,width*clamp01(life/max),1,P.mint);}

export function drawInkWall(c,w,time=0){
 c.save();c.imageSmoothingEnabled=false;const x=Math.round(w.x),y=Math.round(w.y),age=Number.isFinite(w.life)?22-w.life:1,growth=Math.max(.18,Math.ceil(clamp01(age/.18)*4)/4),height=Math.round(19*growth),top=y-height;
 shadow(c,x,y,12);box(c,x-5,top,10,height+3,P.ink);box(c,x-4,top+2,8,height-1,P.deep);box(c,x-4,top+3,5,height-3,P.mid);box(c,x+2,top+3,2,height-2,P.teal);
 // Copper cap and a luminous ink seam make neighbouring 10px tiles readable.
 box(c,x-5,top,10,3,P.copper);box(c,x-4,top,8,1,P.gold);box(c,x-4,top+3,3,1,P.edge);box(c,x-1,top+6,1,Math.max(1,height-9),P.mint);box(c,x-5,y,10,3,P.copper);box(c,x-4,y,8,1,P.brass);box(c,x-3,y+3,2,1,P.ink);
 if(height>12){rivet(c,x-4,top+2);rivet(c,x+2,y);box(c,x+1,top+5,1,2,P.shine);}
 const hp=Number.isFinite(w.hp)&&w.maxHp?clamp01(w.hp/w.maxHp):1;
 if(hp<.7){box(c,x-2,top+7,2,1,P.ink);box(c,x-1,top+8,1,3,P.ink);box(c,x,top+10,2,1,P.ink);}
 if(hp<.35){box(c,x+2,top+4,2,2,P.ink);box(c,x-4,y-4,3,2,P.ink);}
 if(hp<1){box(c,x-5,top-4,10,2,P.ink);box(c,x-5,top-4,10*hp,1,P.orange);}
 c.restore();
}

export function drawInkBomb(c,b,time=0){
 c.save();c.imageSmoothingEnabled=false;const x=Math.round(b.x),y=Math.round(b.y),urgent=b.fuse<.45,blink=Math.floor(time*(urgent?16:7))%2;
 shadow(c,x,y,17);box(c,x-5,y-14,10,2,P.ink);box(c,x-7,y-12,14,12,P.ink);box(c,x-5,y,10,2,P.ink);box(c,x-6,y-11,12,10,P.deep);box(c,x-5,y-10,8,8,P.mid);box(c,x-3,y-10,5,6,P.teal);box(c,x-4,y-9,2,3,P.shine);box(c,x+4,y-8,1,6,P.ink);
 // Brass crimp, pull ring and a visible charge vial.
 box(c,x-4,y-16,8,3,P.copper);box(c,x-3,y-16,6,1,P.gold);box(c,x-1,y-19,5,1,P.brass);box(c,x+3,y-18,1,3,P.brass);box(c,x-1,y-18,1,2,P.brass);box(c,x-6,y-7,12,3,P.copper);box(c,x-5,y-7,10,1,P.gold);box(c,x-2,y-8,4,5,P.ink);box(c,x-1,y-7,2,3,urgent?(blink?P.cream:P.orange):P.mint);box(c,x+2,y-4,2,1,P.brass);
 if(urgent&&blink){box(c,x-1,y-21,1,2,P.cream);box(c,x+5,y-18,2,1,P.orange);}
 c.restore();
}

export function drawInkTurret(c,turret,time=0){
 c.save();c.imageSmoothingEnabled=false;const x=Math.round(turret.x),y=Math.round(turret.y),age=Number.isFinite(turret.life)?25-turret.life:1,deployed=Math.min(3,Math.floor(Math.max(0,age)*16)),lift=deployed<2?3:0;
 shadow(c,x,y,28);box(c,x-12,y-2,24,5,P.ink);box(c,x-10,y+3,7,2,P.deep);box(c,x+4,y+3,7,2,P.deep);
 // Four short ink feet are pinned down with square brass pads.
 for(const s of [-1,1]){box(c,x+s*9-2,y-1,5,5,P.deep);box(c,x+s*10-2,y+1,4,2,P.brass);box(c,x+s*10-2,y+1,3,1,P.gold);}
 box(c,x-8,y-7,16,9,P.ink);box(c,x-7,y-6,14,7,P.mid);box(c,x-6,y-6,10,2,P.teal);box(c,x-4,y-5,8,1,P.shine);box(c,x-8,y-2,16,3,P.copper);box(c,x-6,y-2,12,1,P.brass);box(c,x-2,y-3,4,4,P.ink);box(c,x-1,y-2,2,2,P.mint);rivet(c,x-7,y-4);rivet(c,x+5,y-4);
 if(deployed>0){
  // A braced turntable and offset feed pod stay attached while the barrel aims.
  box(c,x-5,y-11+lift,10,6,P.ink);box(c,x-4,y-10+lift,8,3,P.brass);box(c,x-3,y-10+lift,6,1,P.gold);
  const angle=Number.isFinite(turret.angle)?turret.angle:0,recoil=clamp01(((turret.cd||0)-.49)/.16)*3;
  c.save();c.translate(x,y-10+lift);c.rotate(angle);
  box(c,-7,-6,12,12,P.ink);box(c,-6,-5,10,10,P.deep);box(c,-5,-4,9,3,P.teal);box(c,-4,-4,5,1,P.shine);box(c,-6,2,8,2,P.copper);box(c,-4,-2,3,3,P.brass);box(c,-3,-1,2,1,P.mint);
  box(c,2-recoil,-4,15,8,P.ink);box(c,3-recoil,-3,13,6,P.mid);box(c,4-recoil,-3,9,1,P.edge);box(c,5-recoil,-2,8,1,P.mint);box(c,10-recoil,-4,3,8,P.copper);box(c,10-recoil,-4,2,1,P.gold);box(c,15-recoil,-3,3,6,P.brass);box(c,17-recoil,-2,2,4,P.ink);box(c,17-recoil,-1,1,2,P.mint);
  box(c,-5,5,7,4,P.ink);box(c,-4,5,5,2,P.orange);box(c,-3,5,3,1,P.gold);
  if((turret.cd||0)>.61){box(c,20-recoil,-2,4,4,P.light);box(c,23-recoil,-1,3,2,P.mint);box(c,21-recoil,-4,2,2,P.gold);box(c,21-recoil,2,2,2,P.gold);}
  c.restore();
 }
 lifeRail(c,x,y+8,24,turret.life,25);c.restore();
}

export function drawInkSpike(c,trap,time=0){
 c.save();c.imageSmoothingEnabled=false;const x=Math.round(trap.x),y=Math.round(trap.y);c.globalAlpha*=.5+.5*clamp01((trap.life??14)/3);
 shadow(c,x,y,16);box(c,x-7,y-2,14,5,P.ink);box(c,x-5,y-3,11,5,P.deep);box(c,x-5,y+1,10,1,P.teal);box(c,x-7,y+1,2,1,P.mid);box(c,x+6,y,2,2,P.ink);
 for(const[dx,height]of[[-4,8],[0,13],[4,9]]){box(c,x+dx-2,y-height+3,4,height-1,P.ink);box(c,x+dx-1,y-height+1,2,height,P.mid);box(c,x+dx,y-height,1,3,P.light);box(c,x+dx,y-height+3,1,height-4,P.mint);box(c,x+dx-2,y-1,4,2,P.copper);box(c,x+dx-1,y-1,2,1,P.gold);}
 c.restore();
}

const chestMotion=new WeakMap();
export function drawInkChest(c,chest,{time=0,near=false}={}){
 if(chest.bossReward&&drawBossChest(c,chest,time))return;
 c.save();c.imageSmoothingEnabled=false;const x=Math.round(chest.x),y=Math.round(chest.y);let state=chestMotion.get(chest);if(!state){state={opened:!!chest.opened,changed:time-1};chestMotion.set(chest,state);}if(state.opened!==!!chest.opened){state.opened=!!chest.opened;state.changed=time;}const frame=chest.opened?Math.min(3,Math.floor(Math.max(0,time-state.changed)*12)):0,lift=chest.opened?[0,6,13,17][frame]:0;
 shadow(c,x,y,44);box(c,x-20,y-19,40,21,P.ink);box(c,x-18,y-17,36,17,P.deep);box(c,x-17,y-15,29,14,P.mid);box(c,x+12,y-16,5,16,P.teal);box(c,x-17,y-14,26,2,P.teal);box(c,x-15,y-12,11,1,P.edge);box(c,x+14,y-12,2,9,P.edge);
 // Copper corners, reinforced belt, rivets and small irregular ink drips.
 box(c,x-20,y-18,4,20,P.copper);box(c,x-20,y-18,2,17,P.brass);box(c,x+16,y-18,4,20,P.copper);box(c,x+17,y-18,2,17,P.gold);box(c,x-20,y-2,40,4,P.copper);box(c,x-17,y-2,33,1,P.brass);box(c,x-13,y+2,3,2,P.ink);box(c,x+9,y+2,5,1,P.ink);rivet(c,x-19,y-15);rivet(c,x+17,y-15);rivet(c,x-19,y-1);rivet(c,x+17,y-1);
 if(chest.opened){
  box(c,x-18,y-22,36,7,P.ink);box(c,x-15,y-21,30,4,P.mint);box(c,x-12,y-20,24,4,P.deep);box(c,x-10,y-19,6,2,P.brass);box(c,x+4,y-20,6,2,P.gold);box(c,x-3,y-21,4,3,P.light);box(c,x-16,y-16,32,2,P.edge);
  if(frame>1){const glint=Math.floor(time*4)%2;box(c,x-6,y-25-lift/3,2,3,P.mint);box(c,x+8,y-22-lift/4,2,2,glint?P.light:P.mint);}
 }
 // Hinged raised lid: four coarse key positions, with its own inner lining.
 const lidY=y-27-lift;box(c,x-20,lidY+2,40,10,P.ink);box(c,x-17,lidY,34,2,P.ink);box(c,x-18,lidY+2,36,7,chest.opened?P.mid:P.teal);box(c,x-16,lidY+3,31,2,chest.opened?P.deep:P.edge);box(c,x-20,lidY+8,40,4,P.copper);box(c,x-18,lidY+8,36,1,P.gold);box(c,x-16,lidY+1,3,8,P.copper);box(c,x+12,lidY+1,3,8,P.copper);box(c,x-15,lidY+1,1,7,P.gold);box(c,x+13,lidY+1,1,7,P.gold);rivet(c,x-18,lidY+4);rivet(c,x+16,lidY+4);
 if(chest.opened){box(c,x-14,lidY+4,26,2,P.mint);box(c,x-11,lidY+5,20,3,P.deep);box(c,x-16,y-25,3,7,P.brass);box(c,x+13,y-25,3,7,P.brass);}else{box(c,x-5,y-20,10,12,P.ink);box(c,x-4,y-19,8,10,P.brass);box(c,x-3,y-18,6,2,P.gold);box(c,x-2,y-15,4,4,P.deep);box(c,x-1,y-15,2,2,P.mint);box(c,x-1,y-13,1,2,P.ink);}
 if(near&&!chest.opened){c.font='8px monospace';c.fillStyle=P.cream;c.fillText('Q 开启宝箱',x-20,y-37);}
 c.restore();
}
