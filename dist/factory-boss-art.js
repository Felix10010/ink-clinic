import {drawFactoryDeathBursts} from './factory-death-fx.js';
import {FACTORY_GATE_SPARK_ASSET,setFactorySparkArt,drawFactoryGateSparks,drawFactorySpark} from './factory-gate-sparks.js';
// Production rig parts are painted separately. The original image supplies only its approved badge.
import {getFactoryRigPose,sampleFactoryControls,FACTORY_RIG_SPRITES} from './factory-rig.js';
import {drawFactoryDamageArt,drawFactoryWreckEffects,drawFactoryWearArt,drawFactoryBreakBursts} from './factory-damage-art.js';
const ASSETS={body:'assets/boss/factory-approved-body.png',parts:'assets/boss/factory-rig-parts-v2.png',attachments:'assets/boss/factory-rig-attachments-v2.png',wreck:'assets/boss/factory-final-wreck-v1.png',props:'assets/boss/factory-props-v1.png',gateSparks:FACTORY_GATE_SPARK_ASSET};
export const FACTORY_ARM_BASES=[{x:310,y:340,side:1},{x:540,y:500,side:-1},{x:780,y:340,side:1},{x:1010,y:500,side:-1}];
const AUX=['chain_link','chain_tip','chain_cuff','break_shoulder','break_hip','break_wing','cables','wreck_forearm'];
let factoryArt=null,prepared=null;
const smooth=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function badgeBounds(im){const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,rr=0,bb=0;for(let y=Math.floor(c.height*.23);y<c.height*.44;y++)for(let xx=Math.floor(c.width*.44);xx<c.width*.65;xx++){const i=(y*c.width+xx)*4;if(d[i+3]>128&&d[i+1]>135&&d[i+2]>135&&d[i]<d[i+1]*.65){l=Math.min(l,xx);rr=Math.max(rr,xx);t=Math.min(t,y);bb=Math.max(bb,y);}}return {x:l-8,y:t-8,w:rr-l+17,h:bb-t+17};}
function sprites(im,ids,cols,rows){const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data,cw=c.width/cols,ch=c.height/rows,result={};ids.forEach((id,i)=>{const left=Math.floor(i%cols*cw),top=Math.floor(Math.floor(i/cols)*ch),right=Math.floor(left+cw),bottom=Math.floor(top+ch);let l=right,t=bottom,rr=left,bb=top;for(let y=top;y<bottom;y++)for(let xx=left;xx<right;xx++)if(d[(y*c.width+xx)*4+3]>128){l=Math.min(l,xx);rr=Math.max(rr,xx);t=Math.min(t,y);bb=Math.max(bb,y);}if(rr<=l||bb<=t)throw Error('机甲分件缺失 '+id);result[id]={image:im,x:l,y:t,w:rr-l+1,h:bb-t+1};});return result;}
export function preloadFactoryArt(){if(prepared)return prepared;prepared=Promise.all(Object.entries(ASSETS).map(([id,src])=>new Promise((resolve,reject)=>{const im=new Image(),timer=setTimeout(()=>reject(Error('机甲素材加载超时 '+src)),15000);im.onload=()=>{clearTimeout(timer);resolve([id,im]);};im.onerror=()=>{clearTimeout(timer);reject(Error('机甲素材加载失败 '+src));};im.src=src;}))).then(entries=>{const images=Object.fromEntries(entries),atlas={...sprites(images.parts,FACTORY_RIG_SPRITES,4,4),...sprites(images.attachments,AUX,4,2)};setFactorySparkArt(images.gateSparks);return factoryArt={...images,sprites:atlas,corpse:calibrateCorpse(images.wreck,atlas.torso),logoBounds:badgeBounds(images.body)};}).catch(e=>{prepared=null;throw e;});return prepared;}
function cyanBox(im,region){const c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const p=x.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;for(let y=Math.floor(region.y*c.height);y<(region.y+region.h)*c.height;y++)for(let xx=Math.floor(region.x*c.width);xx<(region.x+region.w)*c.width;xx++){const i=(y*c.width+xx)*4;if(p[i+3]>128&&p[i+1]>125&&p[i+2]>125&&p[i]<p[i+1]*.65){l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,y);b=Math.max(b,y);}}return r>l?{x:l,y:t,w:r-l+1,h:b-t+1}:null;}
function calibrateCorpse(im,torso){const c=document.createElement('canvas');c.width=torso.w;c.height=torso.h;c.getContext('2d').drawImage(torso.image,torso.x,torso.y,torso.w,torso.h,0,0,torso.w,torso.h);const live=cyanBox(c,{x:.29,y:.27,w:.43,h:.52}),badge=cyanBox(im,{x:.38,y:.35,w:.28,h:.3})||{x:im.naturalWidth*.46,y:im.naturalHeight*.4,w:im.naturalWidth*.1,h:im.naturalHeight*.17},bounds=sprites(im,['core'],1,1).core,scale=(188*(live?.w||torso.w*.23)/torso.w)/badge.w;return {image:im,bounds,badge,scale};}
export function drawFactoryFinalWreck(c,w){const a=factoryArt?.corpse;if(!a)return;const root=w.factory.deathPose?.root||{x:w.factory.boss.x,y:w.factory.boss.y+155},b=a.bounds,mark=a.badge,x=root.x-(mark.x+mark.w/2-b.x)*a.scale,y=root.y-85-(mark.y+mark.h/2-b.y)*a.scale;c.save();c.imageSmoothingEnabled=false;c.drawImage(a.image,b.x,b.y,b.w,b.h,Math.round(x),Math.round(y),b.w*a.scale,b.h*a.scale);c.restore();}
export function getFactoryArtwork(){return factoryArt;}
export function drawCompanyMark(c,x,y,size=26){if(!factoryArt)return;const im=factoryArt.body,b=factoryArt.logoBounds,aspect=b.w/b.h;c.drawImage(im,b.x,b.y,b.w,b.h,x-size/2,y-size/aspect/2,size,size/aspect);}
export function isFactoryRoom(w){return w.room?.kind==='boss'&&w.room?.theme==='machine';}
export function factoryIntroCamera(w,width,height,settings={}){const f=w.factory;if(f?.stage!=='breach')return null;const t=f.timer||0,weight=t<.75?smooth(t/.75):t>3.3?1-smooth((t-3.3)/.9):1;return {weight,x:600-width/2,y:190-height/2,zoom:settings.bossZoom===false?1:1+.18*weight};}
export function factoryBreachPose(seconds){const p=sampleFactoryControls('breach',seconds/4.2);return [p.chainUpper,p.handUpper,p.drop,p.roll];}
export function factoryPose(action,time){if(action==='breach')return factoryBreachPose(time*4.2);const p=sampleFactoryControls(action,time);return [p.chainUpper,p.handUpper,p.drop,p.roll];}
export function factoryChainPose(action,elapsed,duration=1){const p=sampleFactoryControls(action==='combo'?'chain':action,Math.min(1,elapsed/(action==='breach'?4.2:duration)));return Array.from({length:8},(_,i)=>{const lock=smooth((p.chainLock-i*.055)/.58);return {x:.15+(1-lock)*Math.sin(i*.82+elapsed*2.6)*.08,y:.49+i*.055,angle:(1-lock)*.4,lock};});}
export function factoryPartLayout(b,state={},time=0){const rig=getFactoryRigPose(b,state,time);for(const [id,p]of Object.entries(rig.parts))p.pieces=rig.drawPieces.filter(piece=>piece.group===id).map(piece=>({...piece}));return rig.parts;}
function destroyed(f,id){return !!f.parts?.find(p=>p.id===id)?.destroyed;}
function piece(c,p){const s=factoryArt.sprites[p.sprite];if(!s)return;c.save();c.translate(p.x,p.y);c.rotate(p.angle||0);c.drawImage(s.image,s.x,s.y,s.w,s.h,-p.width*(p.pivotX??.5),-p.height*(p.pivotY??.1),p.width,p.height);c.restore();}
function rupture(c,p,id){const sprite=id==='thrusters'?'break_wing':id.includes('Leg')?'break_hip':'break_shoulder';piece(c,{sprite,x:p.socket.x,y:p.socket.y,angle:p.socket.angle,width:id==='torso'?61:39,height:id==='torso'?61:44,pivotX:.5,pivotY:.3});}
export function drawFactoryBoss(c,e,time,w){if(!factoryArt){preloadFactoryArt().catch(()=>{});return false;}const f=w.factory;if(f.corpseRevealed||f.stage==='defeated'){drawFactoryFinalWreck(c,w);return true;}const dying=f.stage==='dying',rig=dying&&f.deathPose?f.deathPose:getFactoryRigPose(e,f,time),hidden=f.stage==='sealed'||f.stage==='breach'&&f.timer<2.15;c.save();c.imageSmoothingEnabled=false;const snapshots=new Set();
 // The torso belongs to the dark exterior beyond the gate. Paint it behind
 // the real frame, then let the supporting arms reach out.
 if(hidden)drawFactoryDoorwayTorso(c,rig);
 const ordered=[...rig.drawPieces].sort((a,b)=>(a.sprite==='pelvis'?.5:a.layer)-(b.sprite==='pelvis'?.5:b.layer));for(const p of ordered){const damaged=f.parts.find(part=>part.id===p.group&&part.destroyed&&(!dying||f.deathDestroyedParts?.includes(part.id)));
  if(damaged){if(!snapshots.has(p.group)){snapshots.add(p.group);if(time<(damaged.breakHideAt??-Infinity)){for(const old of damaged.detachedPose?.pieces||[])piece(c,old);}else if(p.group==='torso'&&time>=(damaged.revealAt??0))piece(c,{sprite:'break_hip',x:rig.parts.torso.x,y:rig.parts.torso.y+22,angle:rig.root.angle,width:140,height:105,pivotX:.5,pivotY:.5});}continue;}
  if(hidden&&p.group!=='chain'&&p.group!=='hand')continue;
  if(hidden){c.save();c.beginPath();c.rect(340,-100,520,500);c.clip();piece(c,p);c.restore();}else piece(c,p);
 }
 if(hidden)drawFactoryGateSparks(c,w);
 if(!dying&&f.stage!=='defeated')for(const contact of rig.groundContacts||[]){const phase=(time*13+contact.link*.7)%5;if(phase<2)drawFactorySpark(c,{x:contact.x,y:contact.y-5,size:48+contact.intensity*14,frame:Math.floor(time*18+contact.link)%8,angle:contact.direction||0,alpha:.7+contact.intensity*.3,warmOnly:true});}
 if(!hidden){if(!destroyed(f,'torso')){const p=rig.drawPieces.find(p=>p.sprite==='pelvis'),a=factoryArt.sprites.pelvis;if(p&&a){c.save();c.translate(p.x,p.y);c.rotate(p.angle||0);c.beginPath();c.rect(-p.width*.18,p.height*(.25-p.pivotY),p.width*.36,p.height*.75);c.clip();c.drawImage(a.image,a.x,a.y,a.w,a.h,-p.width*p.pivotX,-p.height*p.pivotY,p.width,p.height);c.restore();}}drawFactoryWearArt(c,w,rig);for(const p of f.parts)if(p.destroyed&&time>=(p.revealAt??0)&&rig.parts[p.id])rupture(c,rig.parts[p.id],p.id);drawFactoryDamageArt(c,w,rig.parts);if(!dying)drawFactoryBreakBursts(c,w,rig.parts);}
 if((e.action==='boost'||e.charge)&&!destroyed(f,'thrusters'))for(const id of ['wing_l','wing_r']){const b=rig.bones[id];c.save();c.translate(b.x,b.y);c.rotate(b.angle);for(let i=0;i<4;i++)r(c,-5+i*2,1+i*4,4,15+Math.sin(time*33+i)*6,i%2?'#f8e3a8':'#e47c39');c.restore();}if(dying)drawFactoryDeathBursts(c,w);c.restore();return true;}
function drawFactoryDoorwayTorso(c,rig){const torso=rig.drawPieces.find(p=>p.sprite==='torso');if(!torso)return;c.save();c.beginPath();c.rect(477,48,246,138);c.clip();c.globalAlpha=.82;piece(c,torso);c.restore();
 // Only the frame's alpha-covered pixels sit in front of the torso; the dark
 // aperture is transparent in this painted sprite, so the chest remains visible.
 atlas(c,factoryArt.props,3,395,-5,410,190);
}
function drawRigWrecks(c,w){for(const wreck of w.factory.wrecks||[]){if((w.time||0)<(wreck.hiddenUntil??-Infinity))continue;c.save();c.translate(wreck.x,wreck.y-(wreck.z||0));c.rotate((wreck.angle||0)-(wreck.pose?.angle||0));const list=wreck.pose?.pieces;if(list?.length){for(const p of list)piece(c,{...p,x:p.x-wreck.pose.x,y:p.y-wreck.pose.y});}else piece(c,{sprite:'wreck_forearm',x:0,y:0,angle:0,width:65,height:34,pivotX:.5,pivotY:.5});c.restore();if(!wreck.scavenged&&Math.hypot(w.player.x-wreck.x,w.player.y-wreck.y)<70){r(c,wreck.x-12,wreck.y+12,24,2,'#77ded3');c.fillStyle='#e7eedc';c.font='9px monospace';c.fillText('Q',wreck.x-3,wreck.y-29);}}drawFactoryWreckEffects(c,w);}
export function drawFactoryFloor(c,w){if(isFactoryRoom(w)&&factoryArt?.props)drawFactoryRasterFloor(c,w);}
function atlas(c,im,index,x,y,w,h){const cw=im.naturalWidth/4,ch=im.naturalHeight/2;c.drawImage(im,index%4*cw,Math.floor(index/4)*ch,cw,ch,Math.round(x),Math.round(y),w,h);}
function drawFactoryGate(c,w,props){
 const f=w.factory,t=f?.stage==='breach'?f.timer:-1,broken=['combat','dying','defeated'].includes(f?.stage)||t>=2.15,cw=props.naturalWidth/4,ch=props.naturalHeight/2;
 r(c,405,-5,390,180,'#010308');
 if(!broken){atlas(c,props,3,395,-5,410,190);return;}
 const age=t>=2.15?Math.min(1.6,t-2.15):1.6;
 for(const side of [-1,1]){const px=side<0?395:723,source=side<0?0:.8;c.save();c.translate(px+side*age*30,Math.min(68,age*age*60));c.rotate(side*age*.1);c.drawImage(props,3*cw+source*cw,0,cw*.2,ch,0,-5,82,190);c.restore();}
}
function drawFactoryRasterFloor(c,w){
 const state=w.factory||{},props=factoryArt.props;c.save();c.imageSmoothingEnabled=false;
 drawFactoryGate(c,w,props);
 if(state.stage!=='sealed'&&!(state.stage==='breach'&&state.timer<2.15))drawFactoryGateSparks(c,w);
 if(state.stage==='defeated')drawFactoryBoss(c,state.boss,w.renderTime??w.time,w);drawRigWrecks(c,w);
 c.restore();
}
