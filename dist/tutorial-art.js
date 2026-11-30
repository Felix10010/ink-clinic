export const TRAINING_TERMINAL_ASSET='assets/boss/clinic-training-terminal-v1.png';
let terminal=null,pending=null;
export function preloadTrainingTerminal(){
 if(!pending&&typeof Image!=='undefined')pending=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{terminal=im;resolve(im);};im.onerror=()=>{pending=null;reject(Error('训练终端素材读取失败'));};im.src=TRAINING_TERMINAL_ASSET;});
 return pending||Promise.resolve(null);
}
export function drawTrainingTerminal(c,{x,y,size,time=0,near=false}){
 if(!terminal){preloadTrainingTerminal()?.catch(()=>{});return false;}
 const cw=terminal.naturalWidth/2,ch=terminal.naturalHeight,frame=near?1:Math.floor(time*.7)%2,width=size*.12,height=width*ch/cw;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(terminal,frame*cw,0,cw,ch,Math.round(x-width/2),Math.round(y-height),Math.round(width),Math.round(height));c.restore();return true;
}
// Training targets use the same world positions as their physical hitboxes.
export function drawTutorialMarkers(c,session,renderer){
 if(!session)return;const w=session.world,step=session.current(),cam=renderer.camera,z=renderer.zoom||1,W=renderer.canvas.width,H=renderer.canvas.height;
 const point=p=>({x:(p.x-cam.x-W/2)*z+W/2,y:(p.y-cam.y-H/2)*z+H/2});
 c.save();c.imageSmoothingEnabled=false;
 for(const e of w.enemies||[]){if(!e.tutorialTarget||e.hp<=0)continue;const p=point(e);c.globalAlpha=.45+.15*Math.sin(w.time*4);c.strokeStyle='#94d8c9';c.lineWidth=1;c.strokeRect(Math.round(p.x-18*z),Math.round(p.y+3),36*z,5*z);}
 const warning=(w.telegraphs||[]).find(t=>t.owner?.tutorialCounter&&!t.cancelled);
 if(warning&&['clash','foresight'].includes(step.id)){const p=point(warning.owner),ready=warning.remaining<.24;c.globalAlpha=1;c.fillStyle='#09151de8';c.fillRect(p.x-30,p.y-66,60,8);c.fillStyle=ready?'#ffe0a1':'#cd6c64';c.fillRect(p.x-28,p.y-64,56*Math.max(0,Math.min(1,1-warning.remaining/warning.duration)),4);}
 c.restore();
}
