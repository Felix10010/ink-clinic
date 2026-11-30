import {drawActor} from './actors.js';
import {drawTrainingTerminal} from './tutorial-art.js';
const clinicImage=new Image();clinicImage.src='assets/scenes/clinic-imagenation.png';
export function drawClinic(canvas,time,walker,character){const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;c.imageSmoothingEnabled=false;const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};r(0,0,W,H,'#0a1720');
 if(clinicImage.complete&&clinicImage.naturalWidth){const size=Math.min(H-32,W*.70),x=W-size-16,y=(H-size)/2;c.drawImage(clinicImage,x,y,size,size);
 const px=x+walker.x*size,py=y+walker.y*size,im=character,scale=44,bob=walker.moving?Math.abs(Math.sin(time*12))*2:0;
 const terminal=()=>drawTrainingTerminal(c,{x:x+.73*size,y:y+.68*size,size,time,near:walker.nearest()?.id==='tutorial'});
 if(walker.y>=.68)terminal();
 c.fillStyle='#051016aa';c.fillRect(px-scale*.25,py-2,scale*.5,4);
 drawActor(c,'hero',{x:px,y:py,height:Math.round(scale),face:walker.face,time,moving:walker.moving,slots:character?.armSlots,owner:walker});
 if(walker.y<.68)terminal();
 const station=walker.nearest();if(station){c.fillStyle='#83ead3';c.fillRect(px-3,py+4,6,2);}
 return;}

 for(let y=140;y<H;y+=24)for(let x=0;x<W;x+=32){r(x,y,31,23,(x/32+y/24)%3<1?'#233039':'#1b2932');r(x+2,y+22,28,1,'#10232b')}
 r(20,55,728,96,'#26343b');r(20,55,728,5,'#455b60');r(20,133,728,9,'#43555b');for(let x=40;x<750;x+=80){r(x,62,3,70,'#15272f');r(x,78,52,2,'#5e777b')}
 // Wall conduits, medicine refrigerator, welding furnace and surgical chair.
 r(52,100,210,4,'#64828a');r(55,101,3,180,'#708486');r(560,82,4,99,'#856750');r(565,80,150,4,'#866b53');
 r(633,136,84,150,'#101d28');r(638,141,74,140,'#526a70');r(644,150,60,101,'#213a46');r(650,156,48,86,'#386365');for(let y=169;y<239;y+=22){r(651,y,45,2,'#8ab5ac');r(660,y-12,7,10,'#adccaf');r(678,y-12,9,10,'#d4bd8e')}r(699,193,3,19,'#c6b392');r(645,263,20,5,'#7ee8da');
 r(230,217,168,57,'#112029');r(236,208,155,47,'#4c5659');r(242,211,140,5,'#9a9280');r(247,225,120,22,'#253741');r(244,273,10,47,'#4b5d60');r(375,272,9,48,'#4b5d60');r(265,219,35,15,'#e39d63');r(310,214,4,29,'#a7b4ab');r(301,222,26,5,'#879b95');
 r(198,169,45,87,'#3e4547');r(202,174,36,55,'#1b242b');r(206,182,28,34,'#bd7147');r(211,185,18,28,Math.floor(time*6)%2?'#ffd194':'#f7a568');r(204,229,32,4,'#99836a');r(200,156,36,12,'#5a6160');r(205,143,9,19,'#74807b');
 const spark=Math.floor(time*10)%4;for(let i=0;i<8;i++)r(295+Math.sin(i*7+spark)*18,205-Math.abs(Math.cos(i+spark))*20,2,2,i%2?'#ffce8e':'#d3fff1');
 r(473,224,57,80,'#17252d');r(461,237,82,44,'#78847b');r(468,221,68,32,'#b1b7a4');r(475,227,54,22,'#586e68');r(476,255,50,20,'#759a8e');r(484,278,34,30,'#324b4d');r(478,309,46,9,'#1a3036');r(455,247,10,5,'#d9b08a');r(539,247,10,5,'#d9b08a');r(493,202,12,15,'#9bd9c6');
 r(560,182,36,31,'#15262c');r(564,186,28,21,'#6cbaad');for(let i=0;i<12;i++)r(565+i*2,197+Math.sin(i)*5,2,1,'#14352f');r(574,213,4,36,'#6c7d73');
 r(75,302,95,36,'#695e52');r(80,307,86,22,'#243c43');r(85,309,28,16,'#cb9a76');r(123,309,36,3,'#90d4c5');r(87,339,6,29,'#827364');r(155,339,6,29,'#827364');
 r(409,334,51,82,'#111e27');r(413,339,43,75,'#263d44');r(419,345,31,58,'#0c1c26');r(446,370,3,9,'#efc18e');r(420,345,28,2,'#73cfc0');
 for(let x=110;x<700;x+=180){r(x,55,63,4,'#b0cec1');r(x+5,59,53,2,'#719790')}
 r(300,92,135,29,'#14252e');c.fillStyle='#f5c58c';c.font='12px monospace';c.fillText('INK / CYBER CLINIC',309,111);
 for(let i=0;i<12;i++)r(35+i*61,143,22,2,'#78917d');
}

