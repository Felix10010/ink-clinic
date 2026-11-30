// Explicit skeletal keyframes. Angles are radians, offsets use source-image height.
const base={root:0,rootX:0,rootY:0,body:0,bodyY:0,head:0,headY:0,armL:0,armR:0,elbowL:0,elbowR:0,legL:0,legR:0,kneeL:0,kneeR:0,liftL:0,liftR:0,cloth:0,rotor:0,reach:0};
const pose=v=>({...base,...v});
function clip(name,duration,loop,keys,frames=keys.length){return {name,duration,loop,keys:keys.map(pose),frames};}
export const CLIPS={
 idle:clip('待机 / 呼吸',1.6,true,[{}, {bodyY:-.008,headY:-.004,armL:-.025,armR:.025,cloth:.03},{bodyY:-.014,headY:-.009,armL:-.04,armR:.04,cloth:.05},{bodyY:-.008,headY:-.004,armL:-.025,armR:.025},{}],8),
 walk:clip('行走 / 交替落脚',.64,true,[
 {legL:-.48,legR:.40,kneeL:.08,kneeR:.12,armL:.35,armR:-.35,cloth:.16},
 {legL:-.23,legR:.22,kneeL:.12,kneeR:.44,liftR:.025,bodyY:.018,armL:.22,armR:-.22,cloth:.10},
 {legL:.02,legR:-.02,kneeL:.06,kneeR:.74,liftR:.055,bodyY:-.01,armL:0,armR:0,cloth:-.05},
 {legL:.24,legR:-.28,kneeL:.04,kneeR:.45,liftR:.025,bodyY:-.025,armL:-.24,armR:.24,cloth:-.15},
 {legL:.40,legR:-.48,kneeL:.12,kneeR:.08,armL:-.35,armR:.35,cloth:-.16},
 {legL:.22,legR:-.23,kneeL:.44,kneeR:.12,liftL:.025,bodyY:.018,armL:-.22,armR:.22,cloth:-.10},
 {legL:-.02,legR:.02,kneeL:.74,kneeR:.06,liftL:.055,bodyY:-.01,armL:0,armR:0,cloth:.05},
 {legL:-.28,legR:.24,kneeL:.45,kneeR:.04,liftL:.025,bodyY:-.025,armL:.24,armR:-.24,cloth:.15}],12),
 sword:clip('挥砍 / 蓄势-出手-收招',.28,false,[{}, {body:-.10,head:.04,armR:-.9,armL:.25,legL:-.2,legR:.2},{body:-.17,armR:-1.35,armL:.4,cloth:-.2},{body:.16,armR:1.0,armL:-.5,head:-.1,legL:-.3,legR:.25,cloth:.3},{body:.09,armR:.7,armL:-.2,cloth:.2},{armR:.3,body:.03},{}],8),
 sword1:clip('轻斩一 / 右引-快切-收腕',.30,false,[{}, {body:-.08,head:.03,armR:-.8,armL:.25,legL:-.12,legR:.12},{body:-.16,armR:-1.3,elbowR:.25,cloth:-.15},{body:.15,armR:1.0,armL:-.4,head:-.06,legL:-.22,legR:.18,cloth:.25},{body:.08,armR:.6,cloth:.15},{armR:.18,body:.02},{}],32),
 sword2:clip('轻斩二 / 反手回切',.29,false,[{armR:.18,body:.02},{body:.08,armR:.85,armL:-.25,elbowR:.32,cloth:.12},{body:.14,armR:1.15,legR:-.1,head:-.04},{body:-.17,armR:-1.05,armL:.45,head:.04,legR:-.23,legL:.16,cloth:-.28},{body:-.08,armR:-.65,cloth:-.15},{body:-.02,armR:-.18},{}],32),
 sword3:clip('重斩三 / 双手高举-劈落-压身回收',.56,false,[{body:-.03,armR:-.25,armL:-.12},{body:-.12,armR:-1.15,armL:-.65,kneeL:.12,kneeR:.12,bodyY:.015},{body:-.24,armR:-1.75,armL:-1.2,head:-.12,kneeL:.23,kneeR:.23,cloth:-.3},{body:-.28,armR:-1.95,armL:-1.35,head:-.14,kneeL:.27,kneeR:.27,bodyY:.025},{body:.25,armR:1.15,armL:.65,head:.1,bodyY:.045,kneeL:.3,kneeR:.26,cloth:.4},{body:.19,armR:.9,armL:.4,bodyY:.035,kneeL:.25,kneeR:.23,cloth:.3},{body:.1,armR:.5,armL:.2,bodyY:.015},{body:.03,armR:.15},{}],40),
 hammer:clip('重击 / 高举-下砸-回正',.42,false,[{armL:-1.2,armR:-1.2,body:-.12},{armL:-1.6,armR:-1.6,body:-.20,bodyY:-.02,head:-.09},{armL:.9,armR:.9,body:.2,bodyY:.07,kneeL:.3,kneeR:.3,head:.12},{armL:.6,armR:.6,body:.14,bodyY:.05,kneeL:.25,kneeR:.25},{bodyY:.02,armL:.3,armR:.3},{}],9),
 charge:clip('蓄力 / 举臂压低重心',.7,true,[{armL:-.75,armR:-.75,body:-.06,kneeL:.12,kneeR:.12},{armL:-1.0,armR:-1.0,body:-.10,kneeL:.18,kneeR:.18,bodyY:.02,cloth:-.1},{armL:-1.2,armR:-1.2,body:-.12,kneeL:.22,kneeR:.22,bodyY:.015},{armL:-1.05,armR:-1.05,body:-.1,kneeL:.18,kneeR:.18,bodyY:.02}],8),
 spin:clip('圆锯 / 稳步运转',.4,true,[{armL:-.55,armR:-.65,body:-.03},{armL:-.65,armR:-.55,body:.03,kneeL:.08,cloth:.12},{armL:-.55,armR:-.7,body:-.04,kneeR:.08},{armL:-.7,armR:-.55,body:.02,cloth:-.12}],8),
 throw:clip('投掷 / 引臂-甩出-回收',.34,false,[{}, {armR:-1.3,body:-.14,armL:.4,cloth:-.2},{armR:1.3,body:.18,armL:-.5,legL:-.25,legR:.25,cloth:.3},{armR:.8,body:.09},{armR:.3,body:.03},{}],8),
 shoot:clip('射击 / 瞄准-后坐-复位',.26,false,[{armR:-.8,armL:-.5},{armR:-1.02,armL:-.7,body:-.09,rootX:-.025,head:-.04},{armR:-.9,armL:-.6,body:-.04},{armR:-.8,armL:-.5},{armR:-.6,armL:-.35},{}],7),
 reload:clip('换弹 / 取匣-装填-复瞄',1.5,false,[{armR:-.65,armL:-.45},{armR:-.6,armL:.6,head:.12,body:.04},{armR:-.5,armL:.9,head:.17,body:.06},{armR:-.6,armL:-.2,head:.1},{armR:-.8,armL:-.75,head:.04},{armR:-.9,armL:-.55,body:-.04},{armR:-.65,armL:-.45},{}],9),
 spit:clip('孢子 / 吸气-吐出-回弹',.35,false,[{head:-.07,body:-.08,armL:-.15,armR:.15},{head:-.16,body:-.13,bodyY:-.02,armL:-.3,armR:.3},{head:.2,body:.17,armL:.4,armR:-.4,bodyY:.025},{head:.09,body:.07},{head:-.03},{}],8),
 catch:clip('接回 / 伸手-接住-收臂',.26,false,[{armR:-.4,armL:-.2},{armR:-1,armL:-.5,body:.04},{armR:-.8,armL:-.3,body:-.06,head:-.04},{armR:-.4,armL:-.1},{}],7),
 interact:clip('交互 / 招手应答',1.2,true,[{}, {armR:-.5,head:-.04},{armR:-1.15,elbowR:.3,head:.04},{armR:-.9,elbowR:.1,head:-.03},{armR:-1.2,elbowR:.35},{armR:-.4},{}],10),
 aim:clip('瞄准 / 肩臂抬起',.8,true,[{armR:-.5,armL:-.3,head:.03},{armR:-.8,armL:-.5,head:.05,body:-.03},{armR:-.85,armL:-.55,head:.03,body:-.02},{armR:-.8,armL:-.5}],6),
 windup:clip('预备 / 蓄势警示',.85,false,[{}, {body:-.04,armL:-.3,armR:-.3,kneeL:.1,kneeR:.1},{body:-.10,armL:-.7,armR:-.7,kneeL:.25,kneeR:.25,head:-.08,bodyY:.025},{body:-.15,armL:-1,armR:-1,kneeL:.32,kneeR:.32,head:-.12,bodyY:.04}],7),
 rush:clip('冲撞 / 前倾奔袭',.5,true,[{body:.14,head:.08,armL:.55,armR:.4,legL:-.55,legR:.5,kneeR:.5,cloth:.35},{body:.18,head:.10,armL:.4,armR:.55,kneeL:.7,kneeR:.1,legL:.1,legR:-.1,liftL:.07,bodyY:-.02},{body:.14,head:.08,armL:.55,armR:.4,legL:.5,legR:-.55,kneeL:.5,cloth:.3},{body:.18,head:.1,armL:.4,armR:.55,kneeL:.1,kneeR:.7,legL:-.1,legR:.1,liftR:.07,bodyY:-.02}],8),
 recover:clip('收招 / 失衡-回正',.7,false,[{body:.17,head:.09,armL:.5,armR:.5,kneeL:.35,kneeR:.35,bodyY:.06},{body:.11,head:.06,armL:.3,armR:.3,kneeL:.23,kneeR:.23,bodyY:.04},{body:.06,armL:.15,armR:.15,kneeL:.1,kneeR:.1,bodyY:.02},{}],6),
 heal:clip('修复 / 展臂施法',.75,true,[{armL:-.3,armR:.3,head:-.03},{armL:-.85,armR:.85,bodyY:-.025,head:-.06,reach:.02},{armL:-1.1,armR:1.1,bodyY:-.04,head:.02,reach:.04},{armL:-.85,armR:.85,bodyY:-.025,head:-.04,reach:.02},{armL:-.3,armR:.3}],8),
 hurt:clip('受击 / 后仰缓冲',.26,false,[{}, {body:-.18,head:-.15,armL:-.45,armR:.45,rootX:-.04,kneeL:.18,legR:.15},{body:-.12,head:.08,armL:-.2,armR:.2,rootX:-.025,bodyY:.02},{body:.05,head:-.03,kneeR:.1},{}],6),
 dash:clip('闪避 / 压低-蹬地-回位',.28,false,[{body:.1,kneeL:.2,kneeR:.2,armL:.3,armR:.3},{body:.28,head:.1,legL:-.6,legR:.65,kneeR:.65,armL:.8,armR:.8,bodyY:.02,cloth:.55},{body:.23,head:.09,legL:-.3,legR:.5,kneeR:.5,armL:.7,armR:.7,cloth:.4},{body:.12,kneeL:.2,kneeR:.2,armL:.3,armR:.3},{}],7),
 clash:clip('相杀 / 架势-碰撞-震臂',.4,false,[{armL:-.7,armR:-.7,kneeL:.12,kneeR:.12},{armL:-1.0,armR:-1.2,body:-.08,head:-.03},{armL:-.8,armR:-.65,body:.08,head:.05,rootX:-.02},{armL:-.7,armR:-.8,body:-.04},{armL:-.3,armR:-.3},{}],8),
 foresight:clip('看破 / 侧身-双斩-复位',.4,false,[{body:-.22,armR:-1.0,legL:-.3,kneeR:.4,cloth:-.25},{body:.2,armR:1.0,armL:-.6,legR:.3,cloth:.35},{body:-.15,armR:-.9,armL:.4,head:-.06},{body:.24,armR:1.2,armL:-.7,legL:-.3,cloth:.4},{body:.08,armR:.5},{}],9),
 panic:clip('惊慌 / 扑火挥臂',.55,true,[{armL:-1.2,armR:.9,legL:-.3,legR:.3,head:-.12},{armL:.6,armR:-1.4,kneeL:.6,liftL:.04,head:.1},{armL:-1.3,armR:.7,legL:.3,legR:-.3,head:-.1},{armL:.7,armR:-1.1,kneeR:.6,liftR:.04,head:.1}],8),
 phase:clip('阶段转换 / 展臂重启',.8,false,[{}, {armL:-.6,armR:.6,head:-.08,bodyY:-.02},{armL:-1.2,armR:1.2,head:-.12,bodyY:-.035},{armL:-.9,armR:.9,bodyY:-.02,head:.04},{armL:-.4,armR:.4},{}],10),
 death:clip('倒地 / 失衡-屈膝-落地',.72,false,[{}, {root:.12,body:-.14,head:.1,armL:.5,armR:-.5,kneeL:.3,kneeR:.25},{root:.35,rootX:-.05,body:-.12,armL:.8,armR:-.3,kneeL:.65,kneeR:.6,bodyY:.05},{root:.8,rootX:-.2,head:.12,armL:.5,armR:.2,kneeL:.7,kneeR:.5},{root:1.35,rootX:-.4,armL:.25,armR:.1,kneeL:.5,kneeR:.3},{root:1.57,rootX:-.45,armL:.15,armR:.1,kneeL:.45,kneeR:.3},{root:1.53,rootX:-.45,kneeL:.4,kneeR:.3},{root:1.57,rootX:-.45,armL:.1,armR:.1,kneeL:.4,kneeR:.3}],10),
};
export function samplePose(action,elapsed=0,{duration,phase,weapon='sword'}={}){if(action==='attack')action=CLIPS[weapon]?weapon:'sword';if(action==='move')action='walk';if(!CLIPS[action])action='idle';const c=CLIPS[action],d=Number.isFinite(duration)&&duration>0?duration:c.duration;let p=Number.isFinite(phase)?phase:(Number.isFinite(elapsed)?elapsed:0)/d;p=c.loop?((p%1)+1)%1:Math.max(0,Math.min(1,p));const frame=Math.min(c.frames-1,Math.floor(p*c.frames)),u=frame/(c.loop?c.frames:c.frames-1),v=u*(c.loop?c.keys.length:c.keys.length-1),i=Math.floor(v),a=c.keys[Math.min(i,c.keys.length-1)],b=c.keys[(i+1)%c.keys.length],t=v-i,out={};for(const k of Object.keys(base))out[k]=a[k]+(b[k]-a[k])*t;return {...out,frame,clip:action,progress:p};}
export function heroAnimation(p,weapon,time){if(p.hp<=0)return {action:'death',elapsed:time-(p.deathAt??time)};if(p.counterUntil>time)return {action:p.counterKind,elapsed:time-(p.counterStarted??time),duration:.42};if(p.hurtUntil>time)return {action:'hurt',elapsed:time-(p.hurtStarted??time)};if(p.dashUntil>time)return {action:'dash',elapsed:time-(p.dashStarted??time)};if(p.charging)return {action:'charge'};if(p.swingUntil>time)return {action:p.swingType,elapsed:time-(p.swingStarted??time),duration:p.swingDuration};if(p.attack>0)return {action:weapon.type==='gun'?'shoot':weapon.type==='throw'?'throw':weapon.type==='spin'?'spin':weapon.type==='hammer'?'hammer':'sword',elapsed:(weapon.type==='hammer'?.38:.22)-p.attack,duration:weapon.type==='hammer'?.38:.22};if(p.catchUntil>time)return {action:'catch',elapsed:time-(p.catchStarted??time)};if(p.reload>0)return {action:'reload',elapsed:(p.reloadMax||1.5)-p.reload,duration:p.reloadMax||1.5};return {action:null};}
export function enemyAnimation(e,time){if(e.hp<=0)return {action:'death',elapsed:time-(e.deathAt??time)};if(e.hurtUntil>time)return {action:'hurt',elapsed:time-e.hurtStarted};if(e.status?.panic>0)return {action:'panic'};if(e.phaseUntil>time)return {action:'phase',elapsed:time-e.phaseStarted,duration:.8};if(e.charge)return {action:'rush'};if(e.windup>0)return {action:e.animAttackKind==='shot'?'aim':'windup',elapsed:time-(e.animStarted??time),duration:e.animDuration||.8};if(e.animUntil>time)return {action:e.animIntent,elapsed:time-e.animStarted,duration:e.animDuration};if(e.recovery>0)return {action:'recover',elapsed:(e.recoveryDuration||.7)-e.recovery,duration:e.recoveryDuration||.7};return {action:null};}
// The weapon points at its target on the same frame that resolves the hit.
function sampleAngle(keys,u){for(let i=1;i<keys.length;i++)if(u<=keys[i][0]){const a=keys[i-1],b=keys[i],v=Math.max(0,(u-a[0])/(b[0]-a[0]));return a[1]+(b[1]-a[1])*v;}return 0;}
export function weaponAngle(type,p,time){
 if(type==='gun'){if(p.reload>0){const u=1-p.reload/(p.reloadMax||1.5);return -.65*Math.sin(Math.PI*u);}return p.attack>0?-.12*Math.sin(Math.PI*Math.min(1,p.attack/.22)):0;}
 const face=p.swingUntil>time&&Number.isFinite(p.swingFace)?p.swingFace:(p.face||0),side=Math.cos(face)<-.001?-1:1;
 // Mirror the screen-space raise when aiming left. The head stays within the
 // forward half-plane; raising can no longer turn into a downward back swing.
 if(type==='hammer'&&p.charging)return -side*(.5+.85*Math.min(1,(p.charge||0)/(p.chargeMax||1)));
 if(!(p.swingUntil>time))return 0;
 const elapsed=Math.max(0,time-(p.swingStarted??time));
 if(type==='sword'&&p.swordComboStep){
  const step=p.swordComboStep,duration=p.swingDuration||(step===3?.56:step===2?.29:.30),u=elapsed/duration;
  const rows=step===3?[[0,-.1],[.214,-1],[.393,-1.35],[.4642857142857143,0],[.56,0],[.75,.55],[1,0]]:step===2?[[0,-.2],[.2413793103448276,1.25],[.41379310344827586,0],[.5,0],[.75,-1.15],[1,0]]:[[0,.35],[.4,-1.2],[.5,0],[.58,0],[.78,1.15],[1,0]];
  return side*sampleAngle(rows,u);
 }
 const keys=type==='sword'?[[0,.35],[.12,-1.2],[.15,0],[.19,0],[.24,1.15],[.30,0]]:type==='hammer'?[[0,-.65],[.11,-1.35],[.14,0],[.19,0],[.28,.45],[.42,0]]:[[0,-.2],[.1,-1],[.13,0],[.18,0],[.24,.8],[.34,0]];
 return side*sampleAngle(keys,elapsed);
}
export function meleeGroundContact(type,p,time){
 if(!(p.swingUntil>time)||!(type==='hammer'||type==='sword'&&p.swordComboStep===3))return 0;
 const duration=p.swingDuration||(type==='hammer'?.42:.56),impact=type==='hammer'?.14/.42:.26/.56,u=Math.max(0,(time-(p.swingStarted??time))/duration);
 return sampleAngle([[0,0],[Math.max(0,impact-.15),0],[impact,1],[impact+.12,1],[Math.min(1,impact+.4),0],[1,0]],u);
}
// Per-entity clocks: repeated render passes do not double-advance; blocked actors do not walk.
const clocks=new WeakMap();
export function animationClock(owner,time,x,y,height,moving,action,elapsed){owner=owner?.actorOwner||owner;time=Number.isFinite(time)?Math.max(0,time):0;elapsed=Number.isFinite(elapsed)?elapsed:undefined;if(!owner)return {elapsed:elapsed??time,phase:undefined,moving:!!moving};let c=clocks.get(owner);if(!c){c={time,x,y,distance:0,action,started:time,moving:false};clocks.set(owner,c);}if(c.time!==time){const d=Math.hypot(x-c.x,y-c.y);c.moving=Number.isFinite(d)&&d>.002&&d<height*3&&!!moving;if(c.moving)c.distance+=d;c.x=x;c.y=y;c.time=time;}if(action!=null&&c.action!==action){c.action=action;c.started=time;}return {elapsed:elapsed??Math.max(0,time-c.started),phase:action==='walk'?c.distance/(height*1.1):undefined,locomotionPhase:c.distance/(height*1.1),moving:c.moving};}
