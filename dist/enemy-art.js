// Small physical attachments distinguish shared animated silhouettes.
// These are body-mounted props, never overhead nameplates.
export function drawEnemyRoleMark(ctx,e){
 if(!e.roleMark||e.hp<=0)return;
 const scale=e.actorScale||1,front=Math.cos(e.face||0)<0?-1:1;
 ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y-(e.jumpHeight||0)));ctx.scale(scale,scale);
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);},c=e.roleColor||'#a5c8cf',ink='#13232b',metal='#748c92';
 switch(e.roleMark){
  case 'shield':{
   const x=front>0?11:-24;r(x,-31,13,26,ink);r(x+2,-29,9,22,metal);r(x+3,-27,3,17,c);r(x+2,-17,9,3,'#31474d');
   if(!e.windup&&!e.recovery){r(x+1,-29,1,20,'#c3f0eb');r(x+11,-29,1,20,c);}break;
  }
  case 'shotgun':
   r(front>0?11:-28,-21,17,8,ink);r(front>0?12:-27,-20,15,2,metal);r(front>0?12:-27,-16,15,2,metal);r(front>0?25:-28,-20,3,6,c);break;
  case 'grenade':
   r(-19,-31,9,17,ink);r(-18,-29,7,13,'#9a744d');r(-17,-27,5,3,c);r(-17,-21,5,3,c);r(-15,-32,3,4,'#c7d4cc');break;
  case 'burst':
   r(-8,-46,2,9,ink);r(-9,-48,4,4,c);r(7,-31,4,13,ink);r(8,-30,2,3,c);r(8,-25,2,3,c);r(8,-20,2,2,c);break;
  case 'scout':
   r(-12,-19,3,12,ink);r(10,-19,3,12,ink);r(-11,-18,1,9,c);r(11,-18,1,9,c);r(-14,-10,7,2,'#c9d9d4');r(8,-10,7,2,'#c9d9d4');break;
  case 'leap':
   r(-10,-7,4,5,ink);r(6,-7,4,5,ink);for(let i=0;i<3;i++){r(-10+(i%2),-7+i*2,4,1,c);r(6-(i%2),-7+i*2,4,1,c);}break;
  case 'nova':
   r(-14,-25,7,12,ink);r(8,-25,7,12,ink);r(-13,-23,5,8,c);r(9,-23,5,8,c);r(-12,-21,2,3,'#eff2af');r(10,-21,2,3,'#eff2af');break;
  case 'summon':
   r(-16,-30,2,9,'#516b46');r(12,-31,2,9,'#516b46');r(-19,-33,8,4,ink);r(9,-34,8,4,ink);r(-18,-32,6,2,c);r(10,-33,6,2,c);break;
  case 'skitter':
   r(-10,-4,5,2,c);r(5,-4,5,2,c);r(-3,-33,2,4,c);r(2,-33,2,4,c);break;
 }
 ctx.restore();
}
