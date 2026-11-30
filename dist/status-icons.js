// Tiny distinct pixel silhouettes carry status; no combat text or colour alone.
const glyphs={
 burn:['000010000','000011000','001011000','001111100','011111110','011101110','001101100','000111000'],
 bleed:['000010000','000111000','000111000','001111100','011111110','011111110','001111100','000111000'],
 fracture:['110000011','111000111','011101110','000111000','000101000','001110100','111000111','110000011'],
 damage:['001101100','011111110','110010011','110110011','111000111','011101110','001111100','001101100'],
 shock:['000011100','000111000','001110000','011111110','000111100','000111000','001110000','001100000'],
 shockLock:['010011100','001111000','001110000','011111110','000111100','000111000','001110100','001100010'],
 hack:['010101010','111111111','010000010','110101011','010000010','110111011','010000010','111111111']
};
const colours={burn:'#ff9958',bleed:'#f47b9c',fracture:'#ead4a9',damage:'#d4ba81',shock:'#ffe77e',shockLock:'#93a4b5',hack:'#82efba'};
export function statusBadges(enemy){
 if(enemy.hp<=0)return [];const s=enemy.status||{},out=[];
 if(s.burn>0)out.push({id:'burn'});if(s.bleed>0&&!enemy.tags?.includes('machine'))out.push({id:'bleed'});
 if(s.fracture>0)out.push({id:enemy.tags?.includes('machine')?'damage':'fracture'});
 if(s.shockLock>0)out.push({id:'shockLock',fill:Math.min(1,s.shockLock/2)});else if(s.shock>0)out.push({id:'shock',fill:Math.min(1,s.shock/100)});
 if(s.hack>0&&enemy.tags?.includes('machine'))out.push({id:'hack',fill:Math.min(1,s.hack/100)});
 return out;
}
export function drawStatusIcons(ctx,enemy,{x=enemy.x,y=enemy.y,time=0}={}){
 const badges=statusBadges(enemy),width=badges.length*14-2;ctx.save();ctx.imageSmoothingEnabled=false;
 badges.forEach((b,i)=>{const xx=Math.round(x-width/2+i*14),yy=Math.round(y);ctx.fillStyle='#061118';ctx.fillRect(xx,yy,12,13);ctx.fillStyle='#354b54';ctx.fillRect(xx,yy,12,1);ctx.fillStyle=colours[b.id];glyphs[b.id].forEach((row,j)=>{for(let k=0;k<row.length;k++)if(row[k]==='1')ctx.fillRect(xx+2+k,yy+2+j,1,1);});if(b.fill!==undefined){ctx.fillStyle='#263a45';ctx.fillRect(xx+2,yy+11,9,1);ctx.fillStyle=colours[b.id];ctx.fillRect(xx+2,yy+11,Math.round(9*b.fill),1);}});ctx.restore();
}
