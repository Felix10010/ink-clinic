// Visual-only layers: these rectangles never enter collision or navigation data.
export function drawStructure(ctx,o,room){const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)},x=o.x,y=o.y,z=o.z,w=o.w,h=o.h;
 if(room.theme==='biological'&&room.chapter===1){r(x+3,y+3,w,h,'#152b29');r(x+5,y-z*.5,w-10,h+z*.5,'#4d6251');r(x,y-z*.3,w,h+z*.3-4,'#596d57');r(x+8,y-z*.5+3,w-18,h-4,'#829175');r(x+w-12,y-z*.3+3,10,h+z*.3-6,'#3f554a');for(let i=0;i<w/12;i++){r(x+5+i*12,y-z*.5-4,7,7,'#55794b');r(x+7+i*12,y-z*.5-7,3,7,'#779c62');}r(x+12,y-z*.2,w-27,2,'#40564b');return;}
 r(x+4,y+5,w,h,'#05131c99');r(x,y-z,w,h+z,'#203541');r(x+2,y-z+2,w-4,h-2,'#526974');r(x+4,y-z+4,w-8,Math.max(3,h-6),'#2d4651');r(x+w-4,y-z,4,h+z,'#102734');r(x,y+h-3,w,3,'#091b28');
 if(room.id==='relay'){for(let k=0;k<Math.max(1,Math.floor(z/9));k++){r(x+6,y-z+h+4+k*7,Math.max(8,w-15),3,'#122633');r(x+w-10,y-z+h+4+k*7,3,2,k%2?'#c77ecb':'#80e4bc');}}
 else if(room.id==='surgery'){r(x+5,y-z+5,w-10,Math.max(4,h-10),'#819c92');r(x+8,y-z+8,Math.max(3,w*.3),Math.max(3,h-16),'#a9bbb0');r(x+5,y+6,w-12,2,'#548c80');}
 else if(room.id==='courtyard'){r(x+3,y-z+2,w-6,4,'#647c66');for(let i=0;i<w/12;i++){r(x+4+i*12,y-z-3-(i%2)*3,8,6,'#3b604a');}}
 else {for(let i=0;i<(w-8)/10;i++)r(x+5+i*10,y-z+5,3,Math.max(3,h-12),'#142f3d');r(x+6,y+h-9,Math.min(w-12,24),3,'#d39e66');}
}
export function drawDecor(ctx,world,time){const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)},theme=world.room?.id||'containers';
 for(let i=0;i<32;i++){const x=100+(i*157)%1000,y=130+(i*113)%640;r(x,y,12,1,'#42616a55');r(x+6,y+1,1,8,'#071824');r(x+7,y+9,7,1,'#42616a44')}
 // Perimeter galleries, structural pillars, pipework and inaccessible service bays.
 for(const x of [70,1095]){r(x,90,25,705,'#07121d');r(x+3,90,4,705,'#355266');for(let y=110;y<790;y+=90){r(x-3,y,32,9,'#3d5361');r(x+5,y+11,14,40,'#142d3b');r(x+7,y+15,2,32,'#406876');}}
 for(const y of [110,785]){r(110,y,980,5,'#233d4c');r(110,y+5,980,2,'#4e6c71');for(let x=120;x<1090;x+=65){r(x,y-4,8,12,'#6e7567');}}
 for(let x=170;x<1080;x+=180){r(x,136,45,30,'#0c1d2b');r(x+4,139,37,17,'#173b4a');r(x+8,141,29,2,'#578189');r(x+10,162,25,2,'#754c47');}
 // Recessed floor channels and grated drainage strips leave the routes readable.
 for(const y of [200,650]){r(150,y,880,9,'#0a1a25');for(let x=150;x<1030;x+=9)r(x,y+1,3,7,'#3c5260');}
 if(theme==='arena'){r(410,300,380,250,'#132a35');r(420,310,360,230,'#263744');for(let i=0;i<8;i++){r(430+i*43,310,20,3,'#ba745d');r(430+i*43,537,20,3,'#ba745d');}for(let y=340;y<520;y+=40){r(420,y,3,18,'#ba745d');r(777,y,3,18,'#ba745d');}r(575,385,50,85,'#6d4547');r(557,413,86,28,'#6d4547');for(const x of [145,1010])for(let y=220;y<680;y+=100){r(x,y,40,65,'#142b39');r(x+5,y+7,30,35,'#4f605e');r(x+10,y+12,20,22,'#a6c9b5');}}
 const accents={containers:'#bf805d',surgery:'#7acbb5',relay:'#a78be5',courtyard:'#609a77'},a=accents[theme];
 for(let i=0;i<8;i++){const x=160+i*120,y=i%2?735:175;r(x,y,22,3,a);r(x+6,y+4,14,1,'#28434f')}
 if(theme==='containers'){
  for(let i=0;i<5;i++){const x=170+i*175;r(x,230,60,28,'#152735');r(x,220,60,12,'#405564');for(let k=0;k<6;k++)r(x+5+k*9,222,3,8,'#1b2d3d');r(x+7,251,14,3,'#db9f63');}
  for(const p of world.props){r(p.x+8,p.y+p.h+5,14,5,'#584a3e');r(p.x+25,p.y+p.h+7,6,6,'#324e55');}
 }else if(theme==='surgery'){
  for(const x of [220,920]){r(x,270,35,65,'#172c37');r(x+4,258,27,23,'#95b2a6');r(x+8,263,19,13,'#213f46');r(x+8,291,4,12,'#6ddbba');r(x+25,286,2,39,'#485c64');}
  for(const p of world.props){r(p.x+8,p.y-5,p.w-18,3,'#a1b5a9');r(p.x+p.w-12,p.y-30,3,26,'#839790');r(p.x+p.w-25,p.y-32,20,5,'#77cfba');}
  for(let i=0;i<10;i++)r(200+i*77,700+(i%3)*5,6,3,'#4f303e');
 }else if(theme==='relay'){
  for(let i=0;i<5;i++){const x=170+i*180;r(x,260,45,55,'#182333');r(x+4,251,37,34,'#3d4c68');for(let j=0;j<4;j++){r(x+7,256+j*7,25,3,'#1a283d');r(x+32,256+j*7,3,2,Math.floor(time*2+i+j)%3?'#7ae5cd':'#df7b9f');}}
  for(let i=0;i<4;i++){r(210+i*220,440,100,2,'#57506b');r(310+i*220,440,2,100,'#57506b');}
 }else{
  for(let i=0;i<12;i++){const x=170+i*78,y=260+(i%3)*210;r(x,y,30,12,'#273e3b');for(let k=0;k<5;k++)r(x+k*6,y-4-k%2*3,5,8,k%2?'#466d52':'#63825f');}
  r(450,310,280,60,'#143341');for(let i=0;i<18;i++)r(458+i*15,325+(i%3)*9,10,1,'#5b9ba255');
 }
 // Light shafts, drifting ash and steam are animated without obscuring combat.
 for(let i=0;i<18;i++){const x=140+(i*73)%900+Math.sin(time*.5+i)*6,y=180+(i*47+time*7)%520;r(x,y,1,1,theme==='courtyard'?'#9cb88b66':'#89acba55');}
}
